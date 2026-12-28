// First-party JSON endpoints owned by this site (mounted in worker.mjs).
// POST /api/_site/contact writes the owner's D1 inbox table shipsite_contact_messages.
// POST /api/_site/events accepts the kit's anonymous aggregate events with 204.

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
    return new Response(null, { status: 204 });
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
