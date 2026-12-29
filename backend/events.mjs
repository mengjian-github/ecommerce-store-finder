// One helper for every measurement event this Worker writes, at the moment it
// happens (owner-accounts.md "Events"). Rows land in shipsite_events in the
// contract shape: id TEXT, name, path, props JSON text, occurred_at ISO, sid.
// Browser events (POST /api/_site/events) get a plain random id; server-only
// events (checkout_started, verified purchase/refund) get "evs_" + 16 lower
// hex, and the server writes them itself — the route rejects those names.

const HEX16 = /^[0-9a-f]{16}$/;
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;

const hex = (bytes) =>
  Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (b) => b.toString(16).padStart(2, "0")).join("");

/** One row. server: true gives the evs_ id reserved for server-side events. */
export function insertEvent(db, { name, path, props, occurredAt, sid, server = false }) {
  const id = (server ? "evs_" : "") + hex(8);
  const cleanPath = typeof path === "string" && path.startsWith("/") ? path.slice(0, 512) : "/";
  let cleanProps = {};
  if (props && typeof props === "object" && !Array.isArray(props)) cleanProps = props;
  const at = typeof occurredAt === "string" && ISO.test(occurredAt) ? occurredAt : new Date().toISOString();
  const cleanSid = typeof sid === "string" && HEX16.test(sid) ? sid : null;
  return db
    .prepare("INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?, ?, ?, ?, ?, ?)")
    .bind(id, String(name).slice(0, 64), cleanPath, JSON.stringify(cleanProps), at, cleanSid);
}

/** Store a batch of events from the events route. Answers, never throws past the caller. */
export async function recordEvent(env, list) {
  const db = env?.DB;
  if (!db) return;
  const statements = [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const props = item.props && typeof item.props === "object" && !Array.isArray(item.props) ? item.props : {};
    statements.push(
      insertEvent(db, {
        name: item.name,
        path: item.path,
        props,
        occurredAt: typeof item.at === "string" ? item.at : undefined,
        sid: item.sid,
      })
    );
  }
  if (statements.length) await db.batch(statements);
}
