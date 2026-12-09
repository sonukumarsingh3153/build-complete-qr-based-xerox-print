import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { randomBytes } from "node:crypto";
import { get, run } from "./db";
import { verifyPassword } from "./password";

export const SESSION_COOKIE = "pd_session";

export type SessionUser = {
  id: number;
  name: string;
  email: string;
  role: "owner" | "staff" | "super";
  shop_id: number | null;
  shop_name: string | null;
  shop_slug: string | null;
};

export async function createSession(userId: number) {
  const id = randomBytes(32).toString("hex");
  run("DELETE FROM sessions WHERE expires_at < datetime('now')");
  run(
    "INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, datetime('now', '+7 days'))",
    id, userId,
  );
  const jar = await cookies();
  jar.set(SESSION_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const id = jar.get(SESSION_COOKIE)?.value;
  if (id) run("DELETE FROM sessions WHERE id = ?", id);
  jar.delete(SESSION_COOKIE);
}

export async function getSession(): Promise<SessionUser | null> {
  const jar = await cookies();
  const id = jar.get(SESSION_COOKIE)?.value;
  if (!id) return null;
  const row = get<SessionUser & { expires_at: string }>(
    `SELECT u.id, u.name, u.email, u.role, u.shop_id, s.name AS shop_name, s.slug AS shop_slug, se.expires_at
       FROM sessions se
       JOIN users u ON u.id = se.user_id
       LEFT JOIN shops s ON s.id = u.shop_id
      WHERE se.id = ? AND se.expires_at > datetime('now') AND u.active = 1`,
    id,
  );
  if (!row) return null;
  const { expires_at: _ignored, ...user } = row;
  return user;
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getSession();
  if (!user) redirect("/admin/login");
  return user;
}

export async function requireShop(): Promise<SessionUser & { shop_id: number }> {
  const user = await requireUser();
  if (!user.shop_id) redirect("/admin/login");
  return user as SessionUser & { shop_id: number };
}

export async function login(email: string, password: string) {
  const user = get<{ id: number; password_hash: string; active: number }>(
    "SELECT id, password_hash, active FROM users WHERE lower(email) = lower(?)",
    email.trim(),
  );
  if (!user || !user.active) return { ok: false, error: "No active account with that email." };
  if (!verifyPassword(password, user.password_hash)) {
    return { ok: false, error: "That password does not match." };
  }
  await createSession(user.id);
  return { ok: true as const };
}
