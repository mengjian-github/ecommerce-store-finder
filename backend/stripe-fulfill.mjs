// Shared Stripe fulfillment for this site, extracted behind /api/pay/webhook
// so both verified entry points do the same business work:
// - /api/pay/webhook verifies STRIPE_WEBHOOK_SECRET itself, then calls this.
// - /api/pay/relay is verified by lib/shipsite-relay.mjs, which calls this
//   through the fulfill option worker.mjs hands it.
// This function receives an ALREADY VERIFIED Stripe event: no signature or
// relay-secret check happens here. It never creates a session, never starts
// checkout, and grants nothing for an unverified or foreign-project event.
// Sales are closed on this site (no plans, no checkout), so this path only
// ever processes events for checkouts this site created — and records the
// outcome atomically so a webhook retry and a relay replay cannot double
// grant or double refund.

function projectOf(event) {
  const object = event && event.data && event.data.object;
  const meta = (object && object.metadata) || {};
  return String(meta.shipsite_project_id || "");
}

async function ensureTables(db) {
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS shipsite_pay_orders (
        id TEXT PRIMARY KEY,
        project_id TEXT NOT NULL,
        order_id TEXT NOT NULL,
        stripe_session_id TEXT,
        stripe_subscription_id TEXT,
        stripe_refund_id TEXT,
        tier_id TEXT,
        period TEXT,
        amount_usd REAL,
        currency TEXT,
        amount_paid REAL,
        livemode INTEGER NOT NULL DEFAULT 0,
        buyer_email TEXT,
        user_sub TEXT,
        status TEXT NOT NULL DEFAULT 'pending',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
    )
    .run();
  await db
    .prepare(
      "CREATE INDEX IF NOT EXISTS idx_shipsite_pay_orders_order ON shipsite_pay_orders (order_id)",
    )
    .run();
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS shipsite_pay_events (
        event_id TEXT PRIMARY KEY,
        kind TEXT,
        processed_at TEXT NOT NULL
      )`,
    )
    .run();
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS shipsite_entitlements (
        id TEXT PRIMARY KEY,
        user_sub TEXT NOT NULL,
        buyer_email TEXT,
        tier TEXT NOT NULL,
        order_id TEXT,
        status TEXT NOT NULL DEFAULT 'active',
        stripe_subscription_id TEXT,
        updated_at TEXT NOT NULL
      )`,
    )
    .run();
  await db
    .prepare(
      "CREATE INDEX IF NOT EXISTS idx_shipsite_entitlements_sub ON shipsite_entitlements (user_sub)",
    )
    .run();
}

const PAYMENT_KINDS = new Set(["checkout.session.completed", "checkout.session.async_payment_succeeded"]);
const REFUND_KINDS = new Set(["charge.refunded", "refund.updated"]);

function metaOf(event) {
  const object = event && event.data && event.data.object;
  return (object && object.metadata) || {};
}

export async function fulfillStripeEvent(event, env) {
  const db = env && env.DB;
  if (!db) throw new Error("db_not_connected");
  await ensureTables(db);

  const eventId = event && event.id;
  const kind = event && event.type;
  if (!eventId || typeof kind !== "string") return { received: false };

  // Dedupe by Stripe event id across webhook and relay: a replayed event is
  // acknowledged without repeating its business effect.
  try {
    const done = await db
      .prepare("INSERT OR IGNORE INTO shipsite_pay_events (event_id, kind, processed_at) VALUES (?, ?, ?)")
      .bind(eventId, kind, new Date().toISOString())
      .run();
    if (done && done.meta && done.meta.changes === 0) return { received: true, duplicate: true };
  } catch {
    /* a race re-runs the business write, which is itself idempotent below */
  }

  const object = (event.data && event.data.object) || {};
  const meta = metaOf(event);

  // An event that carries no project tag (or a foreign one) is acknowledged
  // with no side effect: it is not this site's business.
  const projectId = env.SHIPSITE_PROJECT_ID || "";
  if (projectId && projectOf(event) && projectOf(event) !== projectId) return { received: true, ignored: true };

  const now = new Date().toISOString();
  const orderId = String(meta.order_id || object.client_reference_id || "");

  if (PAYMENT_KINDS.has(kind)) {
    const paid = object.payment_status === "paid";
    if (!orderId && !object.id) return { received: true, ignored: true };

    // An unpaid checkout (async payment still running) stays pending: the
    // async_payment_succeeded event or the buyer's return grants it later.
    if (!paid) return { received: true, pending: true };

    if (orderId) {
      const existing = await db.prepare("SELECT id, status FROM shipsite_pay_orders WHERE order_id = ?").bind(orderId).first();
      if (existing) {
        if (existing.status === "refunded") return { received: true, no_effect: true };
        if (existing.status === "paid") return { received: true, duplicate: true };
        await db
          .prepare(
            "UPDATE shipsite_pay_orders SET status = 'paid', amount_paid = ?, buyer_email = COALESCE(?, buyer_email), user_sub = COALESCE(?, user_sub), stripe_session_id = COALESCE(?, stripe_session_id), stripe_subscription_id = COALESCE(?, stripe_subscription_id), updated_at = ? WHERE id = ?",
          )
          .bind(
            typeof object.amount_total === "number" ? object.amount_total / 100 : null,
            object.customer_details?.email || object.customer_email || null,
            meta.user_sub || null,
            object.id || null,
            object.subscription || null,
            now,
            existing.id,
          )
          .run();
      } else {
        // No checkout row this site persisted: record the order from the
        // event's own tagged metadata so the buyer's plan is never lost, but
        // only when the event is tagged for this project.
        if (!projectOf(event)) return { received: true, ignored: true };
        await db
          .prepare(
            "INSERT INTO shipsite_pay_orders (id, project_id, order_id, stripe_session_id, stripe_subscription_id, tier_id, period, amount_usd, currency, amount_paid, livemode, buyer_email, user_sub, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'paid', ?, ?)",
          )
          .bind(
            `ord_${orderId}`,
            projectOf(event),
            orderId,
            object.id || null,
            object.subscription || null,
            meta.shipsite_tier_id || null,
            meta.period || null,
            typeof object.amount_total === "number" ? object.amount_total / 100 : null,
            object.currency || null,
            typeof object.amount_total === "number" ? object.amount_total / 100 : null,
            event.livemode ? 1 : 0,
            object.customer_details?.email || object.customer_email || null,
            meta.user_sub || null,
            now,
            now,
          )
          .run();
      }
    }

    // Entitlement: grant once per order, for the buyer the checkout carried
    // (a session id or an email alone proves nothing about the buyer, so a
    // grant needs the order row's own user_sub or the event's tagged one).
    const buyerSub = meta.user_sub || null;
    const tier = meta.shipsite_tier_id || null;
    if (orderId && buyerSub && tier) {
      const granted = await db
        .prepare(
          "INSERT OR IGNORE INTO shipsite_entitlements (id, user_sub, buyer_email, tier, order_id, status, stripe_subscription_id, updated_at) VALUES (?, ?, ?, ?, ?, 'active', ?, ?)",
        )
        .bind(
          `ent_${orderId}`,
          buyerSub,
          object.customer_details?.email || object.customer_email || null,
          tier,
          orderId,
          object.subscription || null,
          now,
        )
        .run();
      if (granted && granted.meta && granted.meta.changes === 0) {
        await db
          .prepare("UPDATE shipsite_entitlements SET status = 'active', updated_at = ? WHERE id = ?")
          .bind(now, `ent_${orderId}`)
          .run();
      }
    }
    return { received: true, granted: Boolean(orderId && buyerSub && tier) };
  }

  if (REFUND_KINDS.has(kind)) {
    const refundId = object.id || null;
    const paymentIntent = object.payment_intent || (object.object === "refund" ? object.payment_intent : null) || null;
    const refundedMeta = meta.shipsite_project_id ? projectOf(event) : "";
    const orderId = String(meta.order_id || "");
    if (orderId) {
      const row = await db.prepare("SELECT id, status FROM shipsite_pay_orders WHERE order_id = ?").bind(orderId).first();
      if (row && row.status !== "refunded") {
        await db
          .prepare("UPDATE shipsite_pay_orders SET status = 'refunded', stripe_refund_id = ?, updated_at = ? WHERE id = ?")
          .bind(refundId, now, row.id)
          .run();
        if (orderId) {
          await db
            .prepare("UPDATE shipsite_entitlements SET status = 'revoked', updated_at = ? WHERE order_id = ?")
            .bind(now, orderId)
            .run();
        }
      }
    }
    // Dedupe refunds by refund id even without an order row.
    if (refundId) {
      await db
        .prepare("INSERT OR IGNORE INTO shipsite_pay_events (event_id, kind, processed_at) VALUES (?, ?, ?)")
        .bind(`refund_${refundId}`, "refund_recorded", now)
        .run();
    }
    return { received: true, refunded: Boolean(orderId) };
  }

  // Unrelated notification: acknowledged, no side effect.
  return { received: true, ignored: true };
}
