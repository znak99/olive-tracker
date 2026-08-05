import type { Env } from '../../_shared/env';
import { requireAppToken, json } from '../../_shared/auth';

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const denied = requireAppToken(request, env.APP_TOKEN);
  if (denied) return denied;

  let endpoint: string;
  try {
    const body = await request.json() as { endpoint?: unknown };
    if (typeof body.endpoint !== 'string' || !body.endpoint) {
      return json({ error: 'Invalid push subscription endpoint' }, 400);
    }
    endpoint = body.endpoint;
  } catch {
    return json({ error: 'Invalid push subscription endpoint' }, 400);
  }

  await env.OLIVE_KV.delete(await getSubscriptionKey(endpoint));
  return json({ ok: true });
};

async function getSubscriptionKey(endpoint: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint));
  const prefix = Array.from(new Uint8Array(digest).slice(0, 16))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
  return `sub:${prefix}`;
}
