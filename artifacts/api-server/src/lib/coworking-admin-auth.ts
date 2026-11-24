import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { Request, Response } from "express";

const COOKIE_NAME = "coworking_admin";
const SESSION_LIFETIME_SECONDS = 8 * 60 * 60;

function sessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET is not configured.");
  return secret;
}

function signature(payload: string): string {
  return createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
}

export function passwordMatches(password: string): boolean {
  const expected = process.env.COWORKING_ADMIN_PASSWORD;
  if (!expected) return false;
  const submittedHash = createHash("sha256").update(password).digest();
  const expectedHash = createHash("sha256").update(expected).digest();
  return timingSafeEqual(submittedHash, expectedHash);
}

export function setAdminSessionCookie(res: Response): void {
  const payload = Buffer.from(JSON.stringify({
    expiresAt: Math.floor(Date.now() / 1000) + SESSION_LIFETIME_SECONDS,
    nonce: randomBytes(12).toString("base64url"),
  })).toString("base64url");
  const value = `${payload}.${signature(payload)}`;
  const attributes = [
    `${COOKIE_NAME}=${value}`,
    "Path=/api/coworking/admin",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${SESSION_LIFETIME_SECONDS}`,
  ];
  if (process.env.NODE_ENV === "production") attributes.push("Secure");
  res.setHeader("Set-Cookie", attributes.join("; "));
}

export function clearAdminSessionCookie(res: Response): void {
  const attributes = [
    `${COOKIE_NAME}=`,
    "Path=/api/coworking/admin",
    "HttpOnly",
    "SameSite=Lax",
    "Max-Age=0",
  ];
  if (process.env.NODE_ENV === "production") attributes.push("Secure");
  res.setHeader("Set-Cookie", attributes.join("; "));
}

export function isAdminAuthenticated(req: Request): boolean {
  const rawCookie = req.headers.cookie;
  if (!rawCookie) return false;
  const cookie = rawCookie.split(";").map((part) => part.trim())
    .find((part) => part.startsWith(`${COOKIE_NAME}=`));
  const value = cookie?.slice(COOKIE_NAME.length + 1);
  if (!value) return false;

  const [payload, providedSignature] = value.split(".");
  if (!payload || !providedSignature) return false;

  try {
    const expectedSignature = signature(payload);
    const expected = Buffer.from(expectedSignature);
    const provided = Buffer.from(providedSignature);
    if (expected.length !== provided.length || !timingSafeEqual(expected, provided)) return false;
    const session = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { expiresAt?: unknown };
    return typeof session.expiresAt === "number" && session.expiresAt > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}
