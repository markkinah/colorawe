// Проксі між сайтом і n8n: справжня адреса вебхука лежить лише
// у змінних середовища Netlify й не потрапляє в код сторінки.
//
// Змінні середовища (Site configuration → Environment variables):
//   N8N_WEBHOOK_URL  — повний URL вебхука n8n
//   ALLOWED_ORIGIN   — адреса(и) сайту через кому, без слеша в кінці,
//                      напр.: https://colorawe.netlify.app,http://localhost:8888

const MAX_BODY_BYTES = 20_000; // обмеження розміру одного запиту
const UPSTREAM_TIMEOUT_MS = 25_000; // скільки чекаємо відповіді від n8n

const json = (data, status) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

export default async (req) => {
  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405);
  }

  const webhookUrl = Netlify.env.get('N8N_WEBHOOK_URL');
  if (!webhookUrl) {
    console.error('N8N_WEBHOOK_URL is not set');
    return json({ error: 'Server is not configured' }, 500);
  }

  // Перевірка Origin: пропускаємо лише запити з нашого сайту
  const allowedOrigins = (Netlify.env.get('ALLOWED_ORIGIN') || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  if (allowedOrigins.length > 0) {
    const origin = req.headers.get('origin') || '';
    if (!allowedOrigins.includes(origin)) {
      return json({ error: 'Forbidden' }, 403);
    }
  }

  // Читаємо тіло й обмежуємо розмір
  const body = await req.text();
  if (new TextEncoder().encode(body).length > MAX_BODY_BYTES) {
    return json({ error: 'Payload too large' }, 413);
  }

  try {
    const upstream = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': req.headers.get('content-type') || 'application/json',
        // потрібне лише поки n8n доступний через ngrok; для власного домену можна прибрати
        'ngrok-skip-browser-warning': 'true',
      },
      body,
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });

    return new Response(upstream.body, {
      status: upstream.status,
      headers: {
        'Content-Type':
          upstream.headers.get('content-type') || 'application/json',
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    const timedOut = err?.name === 'TimeoutError' || err?.name === 'AbortError';
    console.error('Upstream error:', err);
    return json(
      { error: timedOut ? 'Upstream timeout' : 'Bad gateway' },
      timedOut ? 504 : 502
    );
  }
};

export const config = { path: '/api/chat' };