import { NextResponse } from "next/server";
import { currentUser } from "@/lib/session";
import type { UserId } from "@/lib/users";

export const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

/** Runs a handler only for signed-in people. Details of a failure stay in the server log. */
export async function forUser(run: (userId: UserId) => Promise<unknown>) {
  const userId = await currentUser();
  if (!userId) return fail("Inicia sesión para continuar.", 401);
  try {
    const result = await run(userId);
    return result instanceof Response ? result : NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("casa_api_failed", error);
    return fail("El servidor no está disponible. Inténtalo en un momento.", 503);
  }
}
