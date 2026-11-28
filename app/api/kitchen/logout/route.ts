import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { COOKIE_NAME, getKitchenSession } from '@/lib/auth';

export async function POST() {
  try {
    const session = await getKitchenSession();
    if (session) {
      await prisma.kitchenUser.update({
        where: { id: session.userId },
        data: { updatedAt: new Date(Math.max(Date.now(), session.sessionVersion + 1)) },
      });
    }

    const response = NextResponse.json({
      success: true,
      message: 'Sesión cerrada',
    });

    response.cookies.set({
      name: COOKIE_NAME,
      value: '',
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 0,
    });

    return response;
  } catch (error) {
    console.error('Error closing kitchen session:', error);
    return NextResponse.json(
      { success: false, error: 'No se pudo cerrar la sesión.' },
      { status: 500 }
    );
  }
}
