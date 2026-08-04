import type { Env } from '../_shared/env';
import { requireAppToken, json } from '../_shared/auth';
import { callGas } from '../_shared/gas';

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const denied = requireAppToken(request, env.APP_TOKEN);
  if (denied) return denied;

  const month = new URL(request.url).searchParams.get('month');
  if (month !== null && !/^\d{6}$/.test(month)) {
    return json({ error: 'Invalid month format: ' + month }, 400);
  }

  try {
    return json(await callGas(env, 'transactions', month ? { month } : {}));
  } catch (error) {
    return json({ error: (error as Error).message }, 502);
  }
};
