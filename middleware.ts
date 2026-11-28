import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifySessionToken } from '@/lib/auth-token';

const COOKIE_NAME = 'donde_mely_kitchen_session';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Protect /cocina (except /cocina/login)
  if (pathname.startsWith('/cocina') && !pathname.startsWith('/cocina/login')) {
    const token = request.cookies.get(COOKIE_NAME)?.value;

    if (!token) {
      return NextResponse.redirect(new URL('/cocina/login', request.url));
    }

    try {
      const session = await verifySessionToken(token);
      if (session) {
        return NextResponse.next();
      }
      return NextResponse.redirect(new URL('/cocina/login', request.url));
    } catch {
      return NextResponse.redirect(new URL('/cocina/login', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/cocina/:path*'],
};
