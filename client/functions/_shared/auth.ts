/** 타이밍 공격을 피하기 위한 상수 시간 문자열 비교 */
export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function requireAppToken(request: Request, expected: string): Response | null {
  const token = request.headers.get('X-Olive-Token') ?? '';
  if (!expected || !timingSafeEqual(token, expected)) {
    return json({ error: 'unauthorized' }, 401);
  }
  return null;
}

export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}
