import { cookies } from 'next/headers';
import prisma from '@/lib/prisma';
import {
  KitchenSessionPayload,
  verifySessionToken,
  createSessionToken,
} from '@/lib/auth-token';

const COOKIE_NAME = 'donde_mely_kitchen_session';

export async function getKitchenSession(): Promise<KitchenSessionPayload | null> {
  const cookieStore = cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value.trim();
  if (!token) return null;

  const session = await verifySessionToken(token);
  if (!session) return null;

  const user = await prisma.kitchenUser.findUnique({
    where: { id: session.userId },
    select: { username: true, role: true, updatedAt: true },
  });

  if (
    !user ||
    user.username !== session.username ||
    user.role !== 'KITCHEN' ||
    session.role !== 'KITCHEN' ||
    user.updatedAt.getTime() !== session.sessionVersion
  ) {
    return null;
  }

  return session;
}

export { COOKIE_NAME, createSessionToken };
