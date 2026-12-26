import webpush from "web-push";
import { applyAction, users, type Action, type HouseState, type UserId } from "@/lib/users";

const DAY = 86_400_000;
type Row = HouseState & { id: string; updated_at: string };
type PushSubscription = { endpoint: string; keys: { p256dh: string; auth: string } };

async function supabase<T>(path: string, init?: RequestInit): Promise<T> {
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  const response = await fetch(`${url}/rest/v1/${path}`, {
    ...init,
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", ...init?.headers },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`Supabase ${response.status}: ${text}`);
  return (text ? JSON.parse(text) : null) as T;
}

async function readRow(): Promise<Row> {
  const [row] = await supabase<Row[]>("house_state?id=eq.main-home&select=*");
  if (!row) throw new Error("house_state has no main-home row. Run supabase/schema.sql.");
  return row;
}

/** Finished items disappear 24 hours after they are checked. */
function withoutExpired({ lists, occupiedBy }: HouseState): HouseState {
  const fresh = users.map(({ id }) => [
    id,
    (lists[id] ?? []).filter((item) => !item.done || !item.completedAt || Date.now() - Date.parse(item.completedAt) < DAY),
  ]);
  return { lists: Object.fromEntries(fresh), occupiedBy };
}

export const getState = async () => withoutExpired(await readRow());

/** Applies one change to the latest saved state. If someone else saved first, it retries on top of their version. */
export async function change(action: Action, userId: UserId): Promise<HouseState> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const row = await readRow();
    const next = applyAction(withoutExpired(row), action, userId);
    const saved = await supabase<Row[]>(
      `house_state?id=eq.main-home&updated_at=eq.${encodeURIComponent(row.updated_at)}`,
      {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({ ...next, updated_at: new Date().toISOString() }),
      },
    );
    if (saved.length) return next;
  }
  throw new Error("Could not save: too many simultaneous changes");
}

export const saveSubscription = (userId: UserId, { endpoint, keys }: PushSubscription) =>
  supabase("push_subscriptions?on_conflict=endpoint", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ user_id: userId, endpoint, subscription: { endpoint, keys } }),
  });

/** Tells the other people at home that someone needs the house. */
export async function notifyOthers(sender: UserId) {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!publicKey || !privateKey || !subject) return;

  webpush.setVapidDetails(subject, publicKey, privateKey);
  const name = users.find((user) => user.id === sender)?.name;
  const payload = JSON.stringify({ title: `${name} necesita la casa`, body: "Revisa Casa Común para ver el aviso." });
  const rows = await supabase<{ subscription: PushSubscription }[]>(`push_subscriptions?user_id=neq.${sender}&select=subscription`);

  await Promise.all(
    rows.map(async ({ subscription }) => {
      try {
        await webpush.sendNotification(subscription, payload, { timeout: 8000 });
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode;
        if (status !== 404 && status !== 410) return console.error("push_failed", status);
        // The phone removed the subscription, so forget it.
        await supabase(`push_subscriptions?endpoint=eq.${encodeURIComponent(subscription.endpoint)}`, { method: "DELETE" });
      }
    }),
  );
}
