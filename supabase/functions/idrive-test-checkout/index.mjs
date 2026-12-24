import { createClient } from "npm:@supabase/supabase-js@2.121.0";
import { corsHeaders } from "npm:@supabase/supabase-js@2.121.0/cors";
import { sandboxConfig, uuid, getOrCreateSession, checkoutUrl } from "../_shared/stripe-test.mjs";

Deno.serve(async (req) => {
  const cfg = sandboxConfig(Deno.env.toObject());
  const origin = req.headers.get("origin") || "";
  const allowed = !!cfg?.origins.includes(origin);
  const headers = { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store",
    "Access-Control-Allow-Origin": allowed ? origin : "null", "Vary": "Origin",
    "Access-Control-Allow-Methods": "POST, OPTIONS" };
  const reply = (status, body) => new Response(JSON.stringify(body), { status, headers });
  if (!cfg || !allowed) return reply(403, { error: "sandbox_unavailable" });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "POST") return reply(405, { error: "method_not_allowed" });
  const auth = req.headers.get("authorization") || "";
  if (!/^Bearer [A-Za-z0-9._-]+$/.test(auth)) return reply(401, { error: "authentication_required" });
  try {
    const url = Deno.env.get("SUPABASE_URL"), secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"), anon = Deno.env.get("SUPABASE_ANON_KEY");
    if (!url || !secret || !anon) return reply(503, { error: "sandbox_unavailable" });
    // The verified user, never the request body, is the source of customer identity.
    const authClient = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: { user }, error: authError } = await authClient.auth.getUser(auth.slice(7));
    if (authError || !user?.email_confirmed_at) return reply(401, { error: "authentication_required" });
    if (Number(req.headers.get("content-length") || 0) > 1024) return reply(413, { error: "invalid_request" });
    const raw = await req.text();
    if (raw.length > 1024) return reply(413, { error: "invalid_request" });
    let body;
    try { body = JSON.parse(raw); } catch { return reply(400, { error: "invalid_request" }); }
    if (!body || Object.keys(body).length !== 1 || !uuid(body.reservationId)) return reply(400, { error: "invalid_request" });
    const service = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: p, error } = await service.rpc("prepare_test_payment", { p_customer_id: user.id, p_reservation_id: body.reservationId, p_percentage: cfg.percent, p_origin: origin });
    if (error || !p) return reply(error?.code === "42501" ? 403 : 409, { error: "checkout_unavailable" });
    if (p.return_origin !== origin) return reply(409, { error: "use_original_checkout_origin" });
    const session = await getOrCreateSession(cfg, p);
    const to = checkoutUrl(session.url);
    if (session.status !== "open" || session.payment_status !== "unpaid" || !to) return reply(409, { error: "checkout_unavailable" });
    const { data: bound, error: bindError } = await service.rpc("bind_test_checkout", { p_payment_id: p.id, p_session_id: session.id, p_amount_cents: session.amount_total, p_currency: session.currency });
    if (bindError || bound?.status !== "open") return reply(409, { error: "checkout_unavailable" });
    return reply(200, { url: to, test: true });
  } catch {
    // Never log provider responses, tokens, checkout URLs or user data.
    return reply(503, { error: "checkout_unavailable" });
  }
});
