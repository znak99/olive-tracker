import { sendNotification, WebPushError, type PushSubscription } from 'web-push-neo';
import type { Env } from '../../_shared/env';
import { timingSafeEqual, json } from '../../_shared/auth';

interface NotificationPayload {
  title: string;
  body: string;
  url?: string;
}

interface StoredSubscription extends PushSubscription {
  createdAt: string;
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const token = request.headers.get('X-Olive-Push-Token') ?? '';
  if (!env.PUSH_SEND_TOKEN || !timingSafeEqual(token, env.PUSH_SEND_TOKEN)) {
    return json({ error: 'unauthorized' }, 401);
  }

  const notifications = await parseNotifications(request);
  if (!notifications) {
    return json({ error: 'Invalid notifications payload' }, 400);
  }

  const subscriptions = await listSubscriptions(env.OLIVE_KV);
  let sent = 0;
  let failed = 0;
  let removed = 0;

  for (const item of subscriptions) {
    const raw = await env.OLIVE_KV.get(item.name);
    if (!raw) continue;

    let subscription: StoredSubscription;
    try {
      subscription = JSON.parse(raw) as StoredSubscription;
      if (!isSubscription(subscription)) throw new Error('invalid subscription');
    } catch {
      failed += notifications.length;
      continue;
    }

    for (const notification of notifications) {
      try {
        await sendNotification(subscription, JSON.stringify(notification), {
          vapidDetails: {
            subject: env.VAPID_SUBJECT,
            publicKey: env.VAPID_PUBLIC_KEY,
            privateKey: env.VAPID_PRIVATE_KEY,
          },
          TTL: 3600,
        });
        sent++;
      } catch (error) {
        failed++;
        if (error instanceof WebPushError && (error.statusCode === 404 || error.statusCode === 410)) {
          await env.OLIVE_KV.delete(item.name);
          removed++;
          break;
        }
      }
    }
  }

  return json({ sent, failed, removed });
};

async function parseNotifications(request: Request): Promise<NotificationPayload[] | null> {
  try {
    const body = await request.json() as { notifications?: unknown };
    if (!Array.isArray(body.notifications)) return null;

    const notifications: NotificationPayload[] = [];
    for (const item of body.notifications) {
      if (!isNotification(item)) return null;
      notifications.push(item);
    }
    return notifications;
  } catch {
    return null;
  }
}

function isNotification(value: unknown): value is NotificationPayload {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return typeof item.title === 'string'
    && typeof item.body === 'string'
    && (item.url === undefined || typeof item.url === 'string');
}

function isSubscription(value: StoredSubscription): boolean {
  return typeof value.endpoint === 'string'
    && typeof value.keys?.p256dh === 'string'
    && typeof value.keys?.auth === 'string';
}

async function listSubscriptions(kv: KVNamespace): Promise<Array<{ name: string }>> {
  const keys: Array<{ name: string }> = [];
  let cursor: string | undefined;

  do {
    const page = await kv.list({ prefix: 'sub:', cursor });
    keys.push(...page.keys);
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);

  return keys;
}
