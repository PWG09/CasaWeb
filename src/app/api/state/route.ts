import { after } from "next/server";
import { fail, forUser } from "@/lib/api";
import { change, getState, notifyOthers } from "@/lib/house";
import { isUserId, type Action } from "@/lib/users";

function parseAction(body: unknown): Action | null {
  const b = (body ?? {}) as Record<string, unknown>;
  if (b.type === "house" && typeof b.busy === "boolean") return { type: "house", busy: b.busy };
  if (!isUserId(b.list)) return null;
  if (b.type === "add" && typeof b.text === "string") {
    const text = b.text.trim();
    return text && text.length <= 120 ? { type: "add", list: b.list, text } : null;
  }
  if (b.type === "check" && Number.isInteger(b.id) && typeof b.done === "boolean") {
    return { type: "check", list: b.list, id: b.id as number, done: b.done };
  }
  return null;
}

export const GET = () => forUser(() => getState());

export const POST = (request: Request) =>
  forUser(async (userId) => {
    const action = parseAction(await request.json().catch(() => null));
    if (!action) return fail("Cambio no válido.", 400);
    const state = await change(action, userId);
    if (action.type === "house" && action.busy) {
      // Sent after the reply, so a slow phone network never delays the app.
      after(() => notifyOthers(userId).catch((error) => console.error("notify_failed", error)));
    }
    return state;
  });
