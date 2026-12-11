import { NextRequest, NextResponse } from 'next/server';
import { getSession, hashPassword } from '@/lib/auth';
import prisma from '@/lib/prisma';
import * as XLSX from 'xlsx';

export const dynamic = 'force-dynamic';

function normalizeHeader(h: string): string {
  return h.toLowerCase().replace(/[\s_\-\/]+/g, '');
}

function matchColumn(headers: string[], candidates: string[]): string | undefined {
  return headers.find((h) => candidates.some((c) => normalizeHeader(h).includes(normalizeHeader(c))));
}

function generatePassword(length = 6): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let pass = '';
  for (let i = 0; i < length; i++) {
    pass += chars[Math.floor(Math.random() * chars.length)];
  }
  return pass;
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const contentType = req.headers.get('content-type') || '';

    // Step 2: Confirm & write preview rows
    if (contentType.includes('application/json')) {
      const { rows } = await req.json();
      if (!Array.isArray(rows) || rows.length === 0) {
        return NextResponse.json({ error: 'No rows to import' }, { status: 400 });
      }

      const existing = await prisma.team.findMany({ select: { teamCode: true, name: true } });
      const usedCodes = new Set(existing.map((e) => e.teamCode.toUpperCase()));
      const usedNames = new Set(existing.map((e) => e.name.toLowerCase()));

      let created = 0;
      let skipped = 0;
      const results = [];

      for (const r of rows) {
        if (r.status !== 'ready') {
          skipped++;
          results.push({ ...r, status: 'skipped' });
          continue;
        }
        const code = String(r.gameId || '').toUpperCase();
        if (!code || usedCodes.has(code) || usedNames.has(String(r.teamName).toLowerCase())) {
          skipped++;
          results.push({ ...r, status: 'skipped' });
          continue;
        }
        usedCodes.add(code);
        usedNames.add(String(r.teamName).toLowerCase());

        const rawPin = r.password || generatePassword(6);
        const hashedPin = await hashPassword(rawPin);

        await prisma.team.create({
          data: {
            teamCode: code,
            name: String(r.teamName).trim(),
            institution: r.college ? String(r.college).trim() : null,
            leaderName: r.leader ? String(r.leader).trim() : null,
            email: r.email ? String(r.email).trim() : null,
            phone: r.phone ? String(r.phone).trim() : null,
            pin: hashedPin,
            rawPin,
            status: 'registered',
          },
        });
        created++;
        results.push({ ...r, password: rawPin, status: 'created' });
      }

      return NextResponse.json({ success: true, created, skipped, results });
    }

    // Step 1: Parse uploaded Excel / CSV file
    const form = await req.formData();
    const file = form.get('file') as File | null;
    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const rawRows: Record<string, any>[] = XLSX.utils.sheet_to_json(sheet, { defval: '' });

    if (rawRows.length === 0) {
      return NextResponse.json({ error: 'Spreadsheet has no rows' }, { status: 400 });
    }

    const headers = Object.keys(rawRows[0]);
    const teamNameCol = matchColumn(headers, ['teamname', 'team', 'name']);
    const collegeCol = matchColumn(headers, ['college', 'institution', 'university', 'school', 'org']);
    const leaderCol = matchColumn(headers, ['leader', 'leadername', 'captain', 'contact']);
    const emailCol = matchColumn(headers, ['email', 'mail']);
    const phoneCol = matchColumn(headers, ['phone', 'mobile', 'contactno']);
    const codeCol = matchColumn(headers, ['teamcode', 'code', 'gameid', 'id']);
    const pinCol = matchColumn(headers, ['pin', 'passcode', 'password', 'accesscode']);

    const existingTeams = await prisma.team.findMany({ select: { teamCode: true, name: true } });
    const existingCodes = new Set(existingTeams.map((t) => t.teamCode.toUpperCase()));
    const existingNames = new Set(existingTeams.map((t) => t.name.toLowerCase()));

    let nextSeq = existingTeams.length + 1;
    let readyCnt = 0;
    let duplicateCnt = 0;
    let errorCnt = 0;

    const preview = rawRows.map((row, idx) => {
      const teamName = String(teamNameCol ? row[teamNameCol] : '').trim();
      const college = String(collegeCol ? row[collegeCol] : '').trim();
      const leader = String(leaderCol ? row[leaderCol] : '').trim();
      const email = String(emailCol ? row[emailCol] : '').trim();
      const phone = String(phoneCol ? row[phoneCol] : '').trim();

      if (!teamName) {
        errorCnt++;
        return {
          rowIndex: idx + 1,
          teamName: '(missing)',
          college,
          leader,
          email,
          phone,
          status: 'error',
          error: 'Missing team name',
        };
      }

      if (existingNames.has(teamName.toLowerCase())) {
        duplicateCnt++;
        return {
          rowIndex: idx + 1,
          teamName,
          college,
          leader,
          email,
          phone,
          status: 'already_imported',
          duplicate: true,
        };
      }

      let gameId = String(codeCol ? row[codeCol] : '').trim().toUpperCase();
      if (!gameId) {
        while (existingCodes.has(`CAB-${String(nextSeq).padStart(3, '0')}`)) {
          nextSeq++;
        }
        gameId = `CAB-${String(nextSeq).padStart(3, '0')}`;
        nextSeq++;
      }

      existingCodes.add(gameId);
      existingNames.add(teamName.toLowerCase());

      const password = String(pinCol ? row[pinCol] : '').trim() || generatePassword(6);
      readyCnt++;

      return {
        rowIndex: idx + 1,
        teamName,
        college,
        leader,
        email,
        phone,
        gameId,
        password,
        status: 'ready',
      };
    });

    return NextResponse.json({
      success: true,
      totalRows: rawRows.length,
      preview,
      readyCnt,
      duplicateCnt,
      errorCnt,
    });
  } catch (error) {
    console.error('Bulk import error:', error);
    return NextResponse.json({ error: 'Failed to process spreadsheet' }, { status: 500 });
  }
}

