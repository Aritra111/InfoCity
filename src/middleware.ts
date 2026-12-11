import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

const JWT_SECRET_STRING = process.env.JWT_SECRET || 'ctrl-alt-escape-optix-secret-2026';
const JWT_SECRET = new TextEncoder().encode(JWT_SECRET_STRING);

const publicPaths = ['/', '/login', '/login/admin', '/case-study', '/guidelines'];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith('/api/') ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/fonts') ||
    pathname.startsWith('/images') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  // Team game routes require team-token cookie
  if (pathname.startsWith('/game')) {
    const teamToken = request.cookies.get('cae-team-token')?.value;
    if (!teamToken) {
      return NextResponse.redirect(new URL('/', request.url));
    }
    try {
      const { payload } = await jwtVerify(teamToken, JWT_SECRET);
      if (payload.role !== 'TEAM') {
        return NextResponse.redirect(new URL('/', request.url));
      }
      return NextResponse.next();
    } catch {
      return NextResponse.redirect(new URL('/', request.url));
    }
  }

  // Hidden Admin routes require admin JWT session
  if (pathname.startsWith('/admin')) {
    const sessionToken = request.cookies.get('cae-admin-session')?.value;
    if (!sessionToken) {
      return NextResponse.redirect(new URL('/login/admin', request.url));
    }
    try {
      const { payload } = await jwtVerify(sessionToken, JWT_SECRET);
      if (payload.role !== 'ADMIN') {
        return NextResponse.redirect(new URL('/login/admin', request.url));
      }
      return NextResponse.next();
    } catch {
      return NextResponse.redirect(new URL('/login/admin', request.url));
    }
  }

  if (publicPaths.includes(pathname)) {
    return NextResponse.next();
  }

  return NextResponse.redirect(new URL('/', request.url));
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};

