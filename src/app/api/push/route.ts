import { fail, forUser } from "@/lib/api";
import { saveSubscription } from "@/lib/house";

// Real browsers only use these push services. Anything else could make our server call a stranger's address.
const PUSH_HOSTS = /(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/;

function isPushEndpoint(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 1000 || !URL.canParse(value)) return false;
  const url = new URL(value);
  return url.protocol === "https:" && PUSH_HOSTS.test(url.hostname);
}

export const POST = (request: Request) =>
  forUser(async (userId) => {
    const body = await request.json().catch(() => null);
    const { p256dh, auth } = body?.keys ?? {};
    if (!isPushEndpoint(body?.endpoint) || typeof p256dh !== "string" || typeof auth !== "string") {
      return fail("Suscripción no válida.", 400);
    }
    await saveSubscription(userId, { endpoint: body.endpoint, keys: { p256dh, auth } });
    return { ok: true };
  });
