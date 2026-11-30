import { SignJWT, jwtVerify } from 'jose';
import { z } from 'zod';

const SESSION_ISSUER = 'donde-mely';
const SESSION_AUDIENCE = 'kitchen';

const SessionClaimsSchema = z.object({
  userId: z.string().uuid(),
  username: z.string().min(3).max(50),
  role: z.literal('KITCHEN'),
  sessionVersion: z.number().int().nonnegative(),
});

export type KitchenSessionPayload = z.infer<typeof SessionClaimsSchema>;

function getSecretKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET?.trim();
  if (!secret || secret.length < 32) {
    throw new Error('AUTH_SECRET must be configured with at least 32 characters.');
  }
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(
  payload: KitchenSessionPayload
): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuer(SESSION_ISSUER)
    .setAudience(SESSION_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string
): Promise<KitchenSessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey(), {
      algorithms: ['HS256'],
      issuer: SESSION_ISSUER,
      audience: SESSION_AUDIENCE,
    });
    const parsed = SessionClaimsSchema.safeParse(payload);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
