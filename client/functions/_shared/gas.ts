import type { Env } from './env';

/** GAS doGet 을 호출하고 JSON 을 그대로 돌려준다 */
export async function callGas(
  env: Env,
  action: string,
  params: Record<string, string> = {}
): Promise<unknown> {
  const url = new URL(env.GAS_BASE_URL);
  url.searchParams.set('action', action);
  url.searchParams.set('token', env.GAS_TOKEN);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }

  // GAS 웹앱은 302 리다이렉트를 반환하므로 자동 추적에 의존한다
  const response = await fetch(url.toString(), { redirect: 'follow' });
  if (!response.ok) {
    throw new Error(`GAS ${response.status}`);
  }
  return response.json();
}
