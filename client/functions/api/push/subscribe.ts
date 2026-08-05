import type { Env } from '../../_shared/env';
import { requireAppToken, json } from '../../_shared/auth';

interface SubscriptionBody {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const denied = requireAppToken(request, env.APP_TOKEN);
  if (denied) return denied;

  const subscription = await parseSubscription(request);
  if (!subscription) {
    return json({ error: 'Invalid push subscription' }, 400);
  }

  const key = await getSubscriptionKey(subscription.endpoint);
  await env.OLIVE_KV.put(key, JSON.stringify({
    endpoint: subscription.endpoint,
    keys: subscription.keys,
    createdAt: new Date().toISOString(),
  }));

  return json({ ok: true });
};

async function parseSubscription(request: Request): Promise<SubscriptionBody | null> {
  try {
    const body = await request.json() as Partial<SubscriptionBody>;
    if (
      typeof body.endpoint !== 'string' || !body.endpoint
      || typeof body.keys?.p256dh !== 'string' || !body.keys.p256dh
      || typeof body.keys?.auth !== 'string' || !body.keys.auth
    ) {
      return null;
    }

    return {
      endpoint: body.endpoint,
      keys: { p256dh: body.keys.p256dh, auth: body.keys.auth },
    };
  } catch {
    return null;
  }
}

async function getSubscriptionKey(endpoint: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint));
  const prefix = Array.from(new Uint8Array(digest).slice(0, 16))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
  return `sub:${prefix}`;
}
