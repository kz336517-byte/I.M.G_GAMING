// Receives SociaBuzz payment webhooks and credits coins to the player named in the message.
// Deploy:  supabase functions deploy sociabuzz-webhook --no-verify-jwt
// Secret:  supabase secrets set SOCIABUZZ_WEBHOOK_TOKEN=the_token_shown_by_sociabuzz
import { createClient } from 'npm:@supabase/supabase-js@2';

const reply = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

// Compare in constant time so the token cannot be guessed from response timing.
async function sameSecret(a: string, b: string) {
  const hash = async (s: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  const [x, y] = await Promise.all([hash(a), hash(b)]);
  return x.reduce((diff, byte, i) => diff | (byte ^ y[i]), 0) === 0;
}

function serverKey() {
  const named = Deno.env.get('SUPABASE_SECRET_KEYS');
  return (named && JSON.parse(named)['default']) || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
}

// Finds IMG-XXXXXX in the message, even typed as "img 7k3qxz".
export function findShortId(message: string) {
  const match = /IMG[\s\-_:]*([2-9A-HJ-KMNP-Z]{6})(?![A-Z0-9])/i.exec(message);
  return match ? `IMG-${match[1].toUpperCase()}` : null;
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return reply(405, { error: 'POST only' });

  const expected = Deno.env.get('SOCIABUZZ_WEBHOOK_TOKEN');
  if (!expected) return reply(500, { error: 'SOCIABUZZ_WEBHOOK_TOKEN is not set' });
  if (!(await sameSecret(req.headers.get('sb-webhook-token') ?? '', expected))) {
    // Only header names are logged, never their values. Useful if SociaBuzz sends the token differently.
    console.warn('Rejected webhook. Headers received:', [...req.headers.keys()].join(', '));
    return reply(401, { error: 'bad token' });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return reply(400, { error: 'body is not JSON' });
  }

  const orderId = String(body?.id ?? '').trim();
  const amount = Number(body?.amount);
  const currency = String(body?.currency ?? '').trim().toUpperCase();
  if (!orderId || !Number.isFinite(amount) || amount <= 0 || !/^[A-Z]{3}$/.test(currency)) {
    console.warn('Unexpected payload. Fields received:', Object.keys(body ?? {}).join(', '));
    return reply(400, { error: 'missing id, amount or currency' });
  }

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, serverKey(), { auth: { persistSession: false } });

  // Keep the donor's email out of the database: it is not needed to give coins.
  const { email_supporter: _email, ...stored } = body;
  const { data, error } = await admin.rpc('credit_donation', {
    p_order_id: orderId,
    p_short_id: findShortId(String(body.message ?? '')),
    p_amount: amount,
    p_currency: currency,
    p_payload: stored,
  });

  if (error) {
    console.error('credit_donation failed:', error.message);
    return reply(500, { error: 'could not record the payment' }); // non-200 so it can be resent
  }
  console.log('SociaBuzz order', orderId, JSON.stringify(data));
  return reply(200, { ok: true, ...data });
});
