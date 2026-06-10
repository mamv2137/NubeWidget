/**
 * End-to-end smoke test for the MVP loop (F1–F4). Requires the dashboard running:
 *   pnpm dev          # terminal 1
 *   pnpm smoke        # terminal 2
 *
 * Exercises: create block → activate (config validation) → placement → runtime config
 * resolution → event ingestion (with idempotency) → metrics readback → cleanup.
 * Uses the dev mock session, so it operates on the store DEV_MOCK_TN_STORE_ID points to.
 */
const BASE = process.env.SMOKE_BASE ?? "http://localhost:3000";
const TN_STORE = process.env.SMOKE_TN_STORE ?? "7827375";

let pass = 0;
let fail = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "✓" : "✗"} ${name}${detail ? ` — ${detail}` : ""}`);
  ok ? pass++ : fail++;
  return ok;
}
async function j(method, path, body, headers) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { "content-type": "application/json", ...headers },
    body: body == null ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    /* non-json */
  }
  return { res, data };
}
const utc = (offsetDays = 0) => new Date(Date.now() + offsetDays * 86400_000).toISOString().slice(0, 10);

async function main() {
  // 0) server reachable
  const cat = await j("GET", "/api/catalog");
  if (!check("server up + catalog", cat.res.status === 200 && Array.isArray(cat.data?.blocks))) return;

  // 1) create from preset
  const created = await j("POST", "/api/blocks", {
    definition_key: "bundle-cross-sell",
    preset: "minimal-light",
    name: "SMOKE bundle",
  });
  const id = created.data?.id;
  const storeId = created.data?.storeId;
  if (!check("create block", !!id && !!storeId, id)) return;

  // 2) activate with valid config
  const activated = await j("PATCH", `/api/blocks/${id}`, {
    config: { title: "Combo", ctaText: "Agregar", products: [{ id: "1" }] },
    status: "active",
  });
  check("activate (config validated)", activated.data?.status === "active");

  // 3) reject invalid config (empty products) on a fresh draft
  const bad = await j("PATCH", `/api/blocks/${id}`, { config: { title: "x", ctaText: "y", products: [] } });
  check("reject invalid config (422)", bad.res.status === 422);

  // 4) placement PDP, all pages
  const placement = await j("POST", `/api/blocks/${id}/placements`, {
    location: "pdp",
    rules: { match: "all", conditions: [] },
    priority: 0,
    enabled: true,
  });
  check("create PDP placement", placement.data?.location === "pdp");

  // 5) runtime config resolves the block for the TN store
  const cfg = await j("GET", `/runtime/v1/config?store=${TN_STORE}&location=pdp&product_id=123`);
  const found = (cfg.data?.blocks ?? []).some((b) => b.instance_id === id);
  check("runtime config returns the block", found, `${cfg.data?.blocks?.length ?? 0} blocks`);

  // 6) ingest events (1 view duplicated + 1 click) → accepted 2, deduped 1
  const ts = new Date().toISOString();
  const vid = crypto.randomUUID();
  const cid = crypto.randomUUID();
  const ev = (event_id, type) => ({
    event_id, type, store_id: storeId, block_instance_id: id,
    visitor_id: "smoke", session_id: "smoke", location: "pdp", ts,
  });
  const batch = { store_id: storeId, events: [ev(vid, "block_viewed"), ev(vid, "block_viewed"), ev(cid, "block_clicked")] };
  const ing1 = await j("POST", "/ingest/v1/events", JSON.stringify(batch), { "content-type": "text/plain" });
  check("ingest batch (dedupe in-batch)", ing1.data?.accepted === 2 && ing1.data?.deduped === 1, JSON.stringify(ing1.data));

  // 7) retry → fully idempotent
  const ing2 = await j("POST", "/ingest/v1/events", JSON.stringify(batch), { "content-type": "text/plain" });
  check("ingest retry idempotent", ing2.data?.accepted === 0 && ing2.data?.deduped === 3, JSON.stringify(ing2.data));

  // 8) metrics reflect it
  const m = await j("GET", `/api/metrics?block_instance_id=${id}&from=${utc(-1)}&to=${utc(0)}`);
  const agg = {};
  for (const p of m.data?.points ?? []) agg[p.event_type] = (agg[p.event_type] ?? 0) + p.count;
  check("metrics: 1 view + 1 click", agg.block_viewed >= 1 && agg.block_clicked >= 1, JSON.stringify(agg));

  // 9) cleanup
  const del = await j("DELETE", `/api/blocks/${id}`);
  check("cleanup (delete block)", del.data?.deleted === true);

  console.log(`\n${fail === 0 ? "ALL PASS" : "SOME FAILED"} — ${pass} passed, ${fail} failed`);
  process.exit(fail === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error("smoke crashed:", e);
  process.exit(1);
});
