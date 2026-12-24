import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { isUserId, type UserId } from "@/lib/users";

const COOKIE = "casa_session";
const DAYS = 90;
const MIN_PASSWORD = 12;

/** Passwords live only in the server settings: CASA_PASSWORD_CARLOS, CASA_PASSWORD_JORGE, CASA_PASSWORD_LUIS. */
function credentials(userId: UserId) {
  const secret = process.env.CASA_SESSION_SECRET;
  const password = process.env[`CASA_PASSWORD_${userId.toUpperCase()}`];
  return secret && secret.length >= 32 && password && password.length >= MIN_PASSWORD ? { secret, password } : null;
}

const hmac = (key: string, value: string) => createHmac("sha256", key).update(value).digest();

/** The password is part of the signature, so changing it signs that person out everywhere. */
const sign = (userId: UserId, expires: string, { secret, password }: { secret: string; password: string }) =>
  hmac(secret, `${userId}.${expires}.${password}`);

export type LoginResult = "ok" | "wrong" | "not-configured";

export async function login(userId: unknown, password: unknown): Promise<LoginResult> {
  if (!isUserId(userId) || typeof password !== "string") return "wrong";
  const saved = credentials(userId);
  if (!saved) return "not-configured";
  if (!timingSafeEqual(hmac(saved.secret, password), hmac(saved.secret, saved.password))) {
    await new Promise((resolve) => setTimeout(resolve, 800)); // slows down password guessing
    return "wrong";
  }

  const maxAge = DAYS * 86_400;
  const expires = String(Date.now() + maxAge * 1000);
  const token = `${userId}.${expires}.${sign(userId, expires, saved).toString("base64url")}`;
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge,
  });
  return "ok";
}

export async function logout() {
  (await cookies()).delete(COOKIE);
}

/** Who is signed in, or null. Every private page and API route must check this. */
export async function currentUser(): Promise<UserId | null> {
  const [userId, expires, signature] = (await cookies()).get(COOKIE)?.value.split(".") ?? [];
  if (!isUserId(userId) || !signature || !(Number(expires) > Date.now())) return null;
  const saved = credentials(userId);
  if (!saved) return null;
  const given = Buffer.from(signature, "base64url");
  const expected = sign(userId, expires, saved);
  return given.length === expected.length && timingSafeEqual(given, expected) ? userId : null;
}
