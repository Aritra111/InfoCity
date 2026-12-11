import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { createTeamSession, hashPassword } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const name = String(body.name || '').trim();
    const rollNo = String(body.rollNo || '').trim().toUpperCase();
    const college = String(body.college || '').trim();
    const batch = String(body.batch || '').trim();
    const email = String(body.email || '').trim().toLowerCase();

    if (!name || !rollNo || !college || !batch || !email) {
      return NextResponse.json(
        { error: 'Please fill in Name, Roll No, College Name, Batch, and Email.' },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    const control = await prisma.gameControl.findFirst();

    // Check if this Roll No already exists
    let team = await prisma.team.findUnique({
      where: { teamCode: rollNo },
    });

    if (team) {
      // Prevent another student from hijacking an existing Roll No with a different email
      if (team.email && team.email.toLowerCase() !== email) {
        return NextResponse.json(
          {
            error: `Roll No ${rollNo} is already registered with another email. Check your Roll No or Email.`,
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

      // Resume existing active player session
      team = await prisma.team.update({
        where: { id: team.id },
        data: {
          name,
          leaderName: name,
          rollNo,
          institution: college,
          batch,
          email,
          status: team.status === 'registered' ? 'active' : team.status,
        },
      });
    } else {
      // Also check if email already registered under another Roll No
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
            batch,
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
        details: `${team.name} (${team.rollNo || team.teamCode}, ${team.institution}, ${team.batch}) entered game`,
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

