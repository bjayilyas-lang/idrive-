import { createClient } from "npm:@supabase/supabase-js@2.121.0";
import { sandboxConfig, verifyStripeSignature, stripeRequest, eventInput } from "../_shared/stripe-test.mjs";

Deno.serve(async (req) => {
  const cfg = sandboxConfig(Deno.env.toObject());
  const reply = (status, body) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
  if (!cfg) return reply(503, { error: "sandbox_unavailable" });
  if (req.method !== "POST") return reply(405, { error: "method_not_allowed" });
  if (Number(req.headers.get("content-length") || 0) > 262144) return reply(413, { error: "body_too_large" });
  try {
    const raw = new Uint8Array(await req.arrayBuffer());
    if (raw.length > 262144) return reply(413, { error: "body_too_large" });
    if (!(await verifyStripeSignature(raw, req.headers.get("stripe-signature") || "", cfg.webhookSecret))) return reply(400, { error: "invalid_signature" });
    const event = JSON.parse(new TextDecoder().decode(raw));
    if (event.livemode !== false) return reply(400, { error: "not_test_mode" });
    if (!["checkout.session.completed", "checkout.session.expired"].includes(event.type) || event.data?.object?.metadata?.idrive_mode !== "sandbox_v1") return reply(200, { ignored: true });
    const id = event.data?.object?.id;
    if (typeof id !== "string" || !/^cs_test_[A-Za-z0-9]+$/.test(id)) return reply(400, { error: "invalid_checkout" });
    const canonical = await stripeRequest(cfg, "/v1/checkout/sessions/" + id);
    const params = eventInput(event, canonical);
    if (!params) return reply(400, { error: "invalid_event" });
    const url = Deno.env.get("SUPABASE_URL"), secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !secret) return reply(503, { error: "sandbox_unavailable" });
    const service = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
    const { error } = await service.rpc("record_test_payment_event", params);
    // A non-2xx triggers Stripe retries; do not acknowledge an uncommitted event.
    if (error) return reply(503, { error: "event_not_committed" });
    return reply(200, { recorded: true });
  } catch {
    return reply(503, { error: "event_not_committed" });
  }
});
