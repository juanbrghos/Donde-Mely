import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { createSessionToken, COOKIE_NAME } from '@/lib/auth';
import { KitchenLoginSchema } from '@/lib/validations';

// A constant fallback hash to prevent timing attacks / user enumeration
const DUMMY_HASH = '$2a$10$y3W3ETQW4J/otE0bpQXV5uanvnjXuQa87joalVU1IOpPeb9Vzx842';
const LOGIN_ATTEMPT_LIMIT = 5;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function jsonResponse(body: unknown, init?: ResponseInit) {
  const response = NextResponse.json(body, init);
  response.headers.set('Cache-Control', 'no-store, max-age=0');
  return response;
}

function getAttemptKey(request: Request, username: string): string {
  const forwardedFor = request.headers.get('x-forwarded-for');
  const clientIp = forwardedFor?.split(',')[0]?.trim() || request.headers.get('x-real-ip') || 'unknown';
  return `${clientIp}:${username.toLowerCase()}`;
}

export async function POST(request: Request) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonResponse(
        { success: false, error: 'Cuerpo de la petición inválido.' },
        { status: 400 }
      );
    }

    const parseResult = KitchenLoginSchema.safeParse(body);
    if (!parseResult.success) {
      const firstIssue = parseResult.error.issues[0]?.message || 'Datos de inicio de sesión inválidos.';
      return jsonResponse(
        { success: false, error: firstIssue },
        { status: 400 }
      );
    }

    const username = parseResult.data.username.trim();
    const { password } = parseResult.data;

    const attemptKey = getAttemptKey(request, username);
    const now = Date.now();
    const attempts = loginAttempts.get(attemptKey);
    if (attempts && attempts.resetAt > now && attempts.count >= LOGIN_ATTEMPT_LIMIT) {
      return jsonResponse(
        { success: false, error: 'Usuario o contraseña incorrectos. Intenta más tarde.' },
        { status: 429, headers: { 'Retry-After': String(Math.ceil((attempts.resetAt - now) / 1000)) } }
      );
    }
    if (attempts && attempts.resetAt <= now) loginAttempts.delete(attemptKey);

    // Secure parameterized query with Prisma ORM (anti-SQLi)
    const user = await prisma.kitchenUser.findFirst({
      where: { username: { equals: username, mode: 'insensitive' } },
    });

    // Constant-time execution path to prevent timing attacks
    const hashToCompare = user ? user.passwordHash : DUMMY_HASH;
    const isValid = await bcrypt.compare(password, hashToCompare);

    if (!user || user.role !== 'KITCHEN' || !isValid) {
      const current = loginAttempts.get(attemptKey);
      loginAttempts.set(attemptKey, {
        count: current && current.resetAt > now ? current.count + 1 : 1,
        resetAt: current && current.resetAt > now ? current.resetAt : now + LOGIN_WINDOW_MS,
      });
      // Non-revealing generic error message
      return jsonResponse(
        { success: false, error: 'Usuario o contraseña incorrectos.' },
        { status: 401 }
      );
    }

    const token = await createSessionToken({
      userId: user.id,
      username: user.username,
      role: 'KITCHEN',
      sessionVersion: user.updatedAt.getTime(),
    });
    loginAttempts.delete(attemptKey);

    const response = jsonResponse({
      success: true,
      message: 'Inicio de sesión exitoso',
    });

    response.cookies.set({
      name: COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return response;
  } catch (error) {
    console.error('Login error:', error);
    return jsonResponse(
      { success: false, error: 'Error interno en autenticación. Intenta nuevamente.' },
      { status: 500 }
    );
  }
}
