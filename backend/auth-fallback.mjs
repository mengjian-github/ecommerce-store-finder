// Site-owned fallback for the sign-in routes the platform auth module owns
// (lib/shipsite-auth.mjs) when no broker pair is bound for this site.
// handleShipsiteAuth answers every /api/auth/* route itself once the platform
// binds the bridge pair; these fallbacks only run when it returned null, so
// visitors never meet a dead link: /api/auth/me and /api/auth/logout keep
// working against the same shipsite_sessions table, and the Google
// broker routes answer "sign-in unavailable on this site" (browser redirect,
// JSON 409). A failed or unconfigured flow never creates a session.

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

async function sha256Hex(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function sessionToken(request) {
  const cookie = request.headers.get("cookie") || "";
  const match = cookie.match(/(?:^|;\s*)shipsite_session=([^;]+)/);
  if (!match) return "";
  try {
    return decodeURIComponent(match[1].trim());
  } catch {
    return match[1].trim();
  }
}

function wantsHtml(request) {
  const accept = request.headers.get("accept") || "";
  if (accept.includes("text/html")) return true;
  return (request.headers.get("sec-fetch-mode") || "") === "navigate";
}

function unavailable(request) {
  // Browser navigation gets a redirect back to the page the visitor came
  // from with a visible reason; a fetch gets the JSON status the page code
  // reads. Either way there is no session and no dead navigation.
  if (wantsHtml(request)) {
    return new Response(null, {
      status: 303,
      headers: { Location: "/?sign_in=unavailable", "Cache-Control": "no-store" },
    });
  }
  return json({ error: "sign_in_unavailable", detail: "sign-in is not configured on this site" }, 409);
}

async function ensureSessionTable(db) {
  await db
    .prepare(
      "CREATE TABLE IF NOT EXISTS shipsite_sessions (id TEXT PRIMARY KEY, token_hash TEXT UNIQUE, user_sub TEXT, user_email TEXT, user_name TEXT, user_picture TEXT, expires_at TEXT)",
    )
    .run();
}

async function entitlementFor(db, userSub) {
  try {
    const row = await db
      .prepare(
        "SELECT tier FROM shipsite_entitlements WHERE user_sub = ? AND status = 'active' ORDER BY updated_at DESC LIMIT 1",
      )
      .bind(userSub)
      .first();
    if (row && typeof row.tier === "string" && row.tier) return row.tier;
  } catch {
    /* no entitlement table or row: signed-in free user */
  }
  return "free";
}

export async function handleAuthFallback(request, env) {
  let pathname = "/";
  try {
    pathname = new URL(request.url).pathname.replace(/\/+$/, "") || "/";
  } catch {
    return null;
  }

  const isMe = pathname === "/api/auth/me" && request.method === "GET";
  const isLogout = pathname === "/api/auth/logout" && (request.method === "GET" || request.method === "POST");
  const isUnavailable =
    pathname === "/api/auth/config" ||
    pathname === "/api/auth/google/start" ||
    pathname === "/api/auth/google/callback";
  if (!isMe && !isLogout && !isUnavailable) return null;

  const db = env && env.DB;
  if (!db) {
    if (isMe) return json({ error: "db_not_connected", signedIn: false }, 503);
    if (isLogout) return json({ error: "db_not_connected" }, 503);
    return unavailable(request);
  }

  if (isUnavailable) return unavailable(request);

  await ensureSessionTable(db);

  if (isMe) {
    const token = sessionToken(request);
    if (!token) return json({ signedIn: false }, 401);
    const row = await db
      .prepare(
        "SELECT user_sub, user_email, user_name, user_picture, expires_at FROM shipsite_sessions WHERE token_hash = ?",
      )
      .bind(await sha256Hex(token))
      .first();
    if (!row) return json({ signedIn: false }, 401);
    if (typeof row.expires_at === "string" && row.expires_at && new Date(row.expires_at).getTime() <= Date.now()) {
      return json({ signedIn: false }, 401);
    }
    if (typeof row.user_sub !== "string" || !row.user_sub.trim()) return json({ signedIn: false }, 401);
    const plan = await entitlementFor(db, row.user_sub);
    return json({
      signedIn: true,
      user: { email: row.user_email || "", name: row.user_name || "", picture: row.user_picture || "" },
      plan,
      subscription: plan !== "free",
    });
  }

  // logout: revoke the row, clear the cookies, 303 for browser navigation
  // and JSON for fetch. No session state survives.
  const token = sessionToken(request);
  if (token) {
    try {
      await db.prepare("DELETE FROM shipsite_sessions WHERE token_hash = ?").bind(await sha256Hex(token)).run();
    } catch {
      /* a session row already gone still ends the visitor's session */
    }
  }
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  const clear = [
    `shipsite_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`,
    `shipsite_session_hint=; Path=/; SameSite=Lax; Max-Age=0${secure}`,
  ];
  if (wantsHtml(request)) {
    const navHeaders = new Headers({ Location: "/", "Cache-Control": "no-store" });
    for (const cookie of clear) navHeaders.append("Set-Cookie", cookie);
    return new Response(null, { status: 303, headers: navHeaders });
  }
  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  for (const cookie of clear) headers.append("Set-Cookie", cookie);
  return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
}
