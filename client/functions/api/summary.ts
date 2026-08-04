import type { Env } from '../_shared/env';
import { requireAppToken, json } from '../_shared/auth';
import { callGas } from '../_shared/gas';

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const denied = requireAppToken(request, env.APP_TOKEN);
  if (denied) return denied;

  try {
    return json(await callGas(env, 'summary'));
  } catch (error) {
    return json({ error: (error as Error).message }, 502);
  }
};
