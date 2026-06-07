import { cookies } from "next/headers";
import { createHmac, randomBytes } from "crypto";
import { getRedis } from "./redis";
import { config } from "./config";
import type { UserSession } from "@/types";

const SESSION_COOKIE = "onedrive_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

function sessionKey(sessionId: string) {
  return `session:${sessionId}`;
}

function signSessionId(sessionId: string): string {
  const signature = createHmac("sha256", config.sessionSecret)
    .update(sessionId)
    .digest("hex");
  return `${sessionId}.${signature}`;
}

function verifySignedSessionId(signed: string): string | null {
  const [sessionId, signature] = signed.split(".");
  if (!sessionId || !signature) return null;

  const expected = createHmac("sha256", config.sessionSecret)
    .update(sessionId)
    .digest("hex");

  if (signature !== expected) return null;
  return sessionId;
}

export async function createSession(
  data: Omit<UserSession, "sessionId">,
): Promise<string> {
  const sessionId = randomBytes(32).toString("hex");
  const session: UserSession = { sessionId, ...data };

  await getRedis().setex(
    sessionKey(sessionId),
    SESSION_TTL_SECONDS,
    JSON.stringify(session),
  );

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, signSessionId(sessionId), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });

  return sessionId;
}

export async function getSession(): Promise<UserSession | null> {
  const cookieStore = await cookies();
  const signed = cookieStore.get(SESSION_COOKIE)?.value;
  if (!signed) return null;

  const sessionId = verifySignedSessionId(signed);
  if (!sessionId) return null;

  const raw = await getRedis().get(sessionKey(sessionId));
  if (!raw) return null;

  return JSON.parse(raw) as UserSession;
}

export async function getSessionById(
  sessionId: string,
): Promise<UserSession | null> {
  const raw = await getRedis().get(sessionKey(sessionId));
  if (!raw) return null;
  return JSON.parse(raw) as UserSession;
}

export async function updateSessionTokens(
  sessionId: string,
  tokens: Pick<UserSession, "accessToken" | "refreshToken" | "expiresAt">,
): Promise<void> {
  const session = await getSessionById(sessionId);
  if (!session) return;

  const updated: UserSession = { ...session, ...tokens };
  await getRedis().setex(
    sessionKey(sessionId),
    SESSION_TTL_SECONDS,
    JSON.stringify(updated),
  );
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const signed = cookieStore.get(SESSION_COOKIE)?.value;
  if (signed) {
    const sessionId = verifySignedSessionId(signed);
    if (sessionId) {
      await getRedis().del(sessionKey(sessionId));
    }
  }

  cookieStore.delete(SESSION_COOKIE);
}

export function isAdmin(email: string, adminHeader?: string | null): boolean {
  if (adminHeader && adminHeader === config.adminSecret) {
    return true;
  }
  return config.adminEmails.includes(email.toLowerCase());
}
