// First-party JSON endpoints owned by this site (mounted in worker.mjs).
// POST /api/_site/contact writes the owner's D1 inbox table shipsite_contact_messages.
// POST /api/_site/events stores the kit's anonymous aggregate events in shipsite_events.

import { fulfillStripeEvent } from "./stripe-fulfill.mjs";
import { recordEvent } from "./events.mjs";

/** Events only the Worker's own code may write (server-side, with evs_ ids). */
export const SERVER_ONLY_EVENTS = new Set([
  "purchase",
  "refund",
  "paid_task",
  "checkout_started",
  "checkout_completed",
  "checkout_expired",
  "payment_failed",
]);

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function clientKey(request) {
  return (
    request.headers.get("cf-connecting-ip") ||
    (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() ||
    "local"
  );
}

function referringPath(request) {
  const referer = request.headers.get("referer");
  if (!referer) return "/contact/";
  try {
    return new URL(referer).pathname || "/contact/";
  } catch {
    return "/contact/";
  }
}

async function sha256Hex(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function handleSiteApi(request, env) {
  let url;
  try {
    url = new URL(request.url);
  } catch {
    return json({ error: "not_found" }, 404);
  }
  const path = url.pathname.replace(/\/+$/, "");

  if (request.method === "OPTIONS" && (path === "/api/_site/contact" || path === "/api/_site/events")) {
    return new Response(null, {
      status: 204,
      headers: { Allow: "POST, OPTIONS" },
    });
  }

  if (path === "/api/_site/events") {
    if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "bad_request" }, 400);
    }
    const list = Array.isArray(body?.events) ? body.events : [body];
    for (const item of list) {
      const name = typeof item?.name === "string" ? item.name.trim() : "";
      if (!/^[a-z][a-z0-9_]{1,39}$/.test(name)) return json({ error: "bad_name" }, 400);
      if (SERVER_ONLY_EVENTS.has(name)) return json({ error: "server_only_event" }, 400);
    }
    try {
      await recordEvent(env, list);
    } catch {
      // A measurement write failure never breaks the visitor's page.
    }
    return new Response(null, { status: 204 });
  }

  // ---- Payments (this site sells nothing yet: public sales are paused) ----
  // GET /api/pay/status: whether checkout keys are bound and which mode a
  // checkout would charge in. No keys bound -> every paid action stays off.
  if (path === "/api/pay/status") {
    const live = /^sk_live_|^rk_live_/.test(String(env && (env.STRIPE_SECRET_KEY || env.PAYMENT_SECRET_KEY) || ""));
    const keysBound = Boolean(env && (env.STRIPE_SECRET_KEY || env.PAYMENT_SECRET_KEY));
    return json({ keysBound, mode: keysBound ? (live ? "live" : "test") : "setup", project: env && env.SHIPSITE_PROJECT_ID ? env.SHIPSITE_PROJECT_ID : null, sales: "closed" });
  }

  // POST /api/pay/webhook: Stripe events only. The signature is verified
  // here against STRIPE_WEBHOOK_SECRET; fulfillment itself is shared with
  // the platform relay through fulfillStripeEvent.
  if (path === "/api/pay/webhook") {
    if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
    const secret = env && env.STRIPE_WEBHOOK_SECRET;
    const payload = await request.text();
    if (!secret) return json({ error: "webhook_not_configured" }, 503);
    let ok = false;
    try {
      const sig = (request.headers.get("stripe-signature") || "").split(",").reduce((acc, part) => {
        const eq = part.indexOf("=");
        if (eq > 0) acc[part.slice(0, eq)] = part.slice(eq + 1);
        return acc;
      }, {});
      const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
      const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${sig.t || ""}.${payload}`));
      const expected = Array.from(new Uint8Array(mac)).map((b) => b.toString(16).padStart(2, "0")).join("");
      ok = Boolean(sig.v1) && sig.v1.length === expected.length && !expected.split("").some((c, i) => c !== sig.v1[i]);
    } catch {
      ok = false;
    }
    if (!ok) return json({ error: "invalid_signature" }, 400);
    let event;
    try {
      event = JSON.parse(payload);
    } catch {
      return json({ error: "invalid_payload" }, 400);
    }
    try {
      const granted = await fulfillStripeEvent(event, env);
      if (granted === false) return json({ error: "fulfillment_failed" }, 500);
      return json({ received: true });
    } catch {
      return json({ error: "fulfillment_failed" }, 500);
    }
  }

  // GET /api/pay/plan: the visitor's current tier, free while sales are
  // closed; an active entitlement from a subscription bought before the
  // pause is still honoured.
  if (path === "/api/pay/plan") {
    let tier = "free";
    const cookie = (request.headers.get("cookie") || "").match(/(?:^|;\s*)shipsite_session=([^;]+)/);
    if (cookie && env && env.DB) {
      try {
        const token = decodeURIComponent(cookie[1].trim());
        const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
        const tokenHash = Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
        const row = await env.DB.prepare("SELECT user_sub, expires_at FROM shipsite_sessions WHERE token_hash = ?").bind(tokenHash).first();
        if (row && (!row.expires_at || new Date(row.expires_at).getTime() > Date.now()) && row.user_sub) {
          const ent = await env.DB.prepare("SELECT tier FROM shipsite_entitlements WHERE user_sub = ? AND status = 'active' ORDER BY updated_at DESC LIMIT 1").bind(row.user_sub).first();
          if (ent && ent.tier) tier = ent.tier;
        }
      } catch { /* no session or table: free */ }
    }
    return json({ paid: tier !== "free", plan: tier, sales: "closed" });
  }

  // Checkout and portal stay closed: public sales are paused for this site.
  if (path === "/api/pay/checkout" || path === "/api/pay/portal") {
    if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
    return json({ error: "sales_paused", detail: "purchases are not available on this site yet" }, 403);
  }

  if (path !== "/api/_site/contact") {
    return json({ error: "not_found" }, 404);
  }
  if (request.method !== "POST") {
    return json({ error: "method_not_allowed" }, 405);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: "invalid_payload", detail: "body must be valid JSON" }, 400);
  }
  if (!body || typeof body !== "object") {
    return json({ ok: false, error: "invalid_payload", detail: "body must be an object" }, 400);
  }

  // Honeypot field: never rendered to people, so bots that fill it get a quiet no-op.
  if (typeof body.website === "string" && body.website.trim() !== "") {
    return json({ ok: true });
  }

  const message = typeof body.message === "string" ? body.message.trim().slice(0, 5000) : "";
  const email = typeof body.email === "string" ? body.email.trim().slice(0, 320) : "";
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 200) : "";
  if (!message) {
    return json({ ok: false, error: "invalid_payload", detail: "message is required" }, 400);
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ ok: false, error: "invalid_payload", detail: "email is invalid" }, 400);
  }

  const db = env && env.DB;
  if (!db) {
    return json({ error: "db_not_connected" }, 503);
  }

  const ipHash = await sha256Hex(clientKey(request));
  const now = new Date();
  const windowStart = new Date(now.getTime() - 10 * 60 * 1000).toISOString();
  try {
    const recent = await db
      .prepare("SELECT COUNT(*) AS n FROM shipsite_contact_messages WHERE ip_hash = ? AND created_at > ?")
      .bind(ipHash, windowStart)
      .first();
    if (recent && Number(recent.n) >= 5) {
      return json({ error: "rate_limited" }, 429);
    }

    const rand = new Uint8Array(8);
    crypto.getRandomValues(rand);
    const hex = Array.from(rand)
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
    const id = `msg_${hex}`;
    const createdAt = now.toISOString();
    const payloadObj = { name, email, message };
    for (const [key, value] of Object.entries(body)) {
      if (!(key in payloadObj) && key !== "website" && typeof value === "string") {
        payloadObj[key] = value.slice(0, 2000);
      }
    }
    await db
      .prepare(
        "INSERT INTO shipsite_contact_messages (id, path, payload, name, email, message, created_at, ip_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      )
      .bind(id, referringPath(request), JSON.stringify(payloadObj), name, email, message, createdAt, ipHash)
      .run();
    return json({ ok: true });
  } catch {
    return json({ error: "db_not_connected" }, 503);
  }
}
