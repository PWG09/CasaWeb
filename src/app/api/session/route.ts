import { NextResponse } from "next/server";
import { fail } from "@/lib/api";
import { login, logout } from "@/lib/session";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const username = typeof body?.username === "string" ? body.username.trim().toLowerCase() : "";
  const result = await login(username, body?.password);
  if (result === "ok") return NextResponse.json({ ok: true });
  return result === "wrong"
    ? fail("Usuario o contraseña incorrectos.", 401)
    : fail("Falta configurar las contraseñas en el servidor.", 503);
}

export async function DELETE() {
  await logout();
  return NextResponse.json({ ok: true });
}
