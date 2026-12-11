import { NextResponse } from 'next/server';
import { destroyTeamSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST() {
  try {
    await destroyTeamSession();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Team logout error:', error);
    return NextResponse.json({ error: 'Logout failed' }, { status: 500 });
  }
}

