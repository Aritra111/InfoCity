import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { createTeamSession, hashPassword } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const GMAIL_REGEX = /^[a-z0-9](?:[a-z0-9._%+-]{0,62}[a-z0-9])?@gmail\.com$/i;

function isValidGmail(email: string): boolean {
  if (!GMAIL_REGEX.test(email)) return false;
  const local = email.split('@')[0] || '';
  if (local.includes('..') || local.length < 3) return false;
  return true;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const name = String(body.name || '').trim();
    const rollNo = String(body.rollNo || '').trim().toUpperCase();
    const college = String(body.college || '').trim();
    const email = String(body.email || '').trim().toLowerCase();

    if (!name || !rollNo || !college || !email) {
      return NextResponse.json(
        { error: 'Please fill in Name, Roll No, College Name, and Personal Email (Gmail).' },
        { status: 400 }
      );
    }

    if (!isValidGmail(email)) {
      return NextResponse.json(
        { error: 'Please enter a valid personal Gmail address (e.g. yourname@gmail.com).' },
        { status: 400 }
      );
    }

    const control = await prisma.gameControl.findFirst();

    let team = await prisma.team.findUnique({
      where: { teamCode: rollNo },
    });

    if (team) {
      if (team.email && team.email.toLowerCase() !== email) {
        return NextResponse.json(
          {
            error: `Roll No ${rollNo} is already registered with another Gmail address.`,
          },
          { status: 409 }
        );
      }

      if (team.status === 'completed' && !control?.allowReplay) {
        return NextResponse.json(
          {
            error: 'Shift already completed',
            code: 'GAME_COMPLETED',
            teamName: team.name,
            totalScore: team.totalScore,
            rankTitle: team.rankTitle,
          },
          { status: 403 }
        );
      }

      team = await prisma.team.update({
        where: { id: team.id },
        data: {
          name,
          leaderName: name,
          rollNo,
          institution: college,
          email,
          status: team.status === 'registered' ? 'active' : team.status,
        },
      });
    } else {
      const byEmail = await prisma.team.findFirst({ where: { email } });
      if (byEmail) {
        if (byEmail.status === 'completed' && !control?.allowReplay) {
          return NextResponse.json(
            {
              error: 'Shift already completed',
              code: 'GAME_COMPLETED',
              teamName: byEmail.name,
              totalScore: byEmail.totalScore,
              rankTitle: byEmail.rankTitle,
            },
            { status: 403 }
          );
        }
        team = byEmail;
      } else {
        const autoPin = Math.floor(100000 + Math.random() * 900000).toString();
        const hashedPin = await hashPassword(autoPin);
        team = await prisma.team.create({
          data: {
            teamCode: rollNo,
            rollNo,
            name,
            leaderName: name,
            institution: college,
            batch: null,
            email,
            pin: hashedPin,
            rawPin: autoPin,
            status: 'active',
          },
        });
      }
    }

    await createTeamSession(team.id);

    await prisma.auditLog.create({
      data: {
        teamId: team.id,
        action: 'PLAYER_ENTRY',
        details: `${team.name} (${team.rollNo || team.teamCode}, ${team.institution}, ${team.email}) entered game`,
      },
    });

    return NextResponse.json({
      success: true,
      team: {
        id: team.id,
        teamCode: team.teamCode,
        name: team.name,
      },
    });
  } catch (error) {
    console.error('Player entry error:', error);
    return NextResponse.json({ error: 'Unable to start shift. Please try again.' }, { status: 500 });
  }
}
