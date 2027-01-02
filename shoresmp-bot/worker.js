/* Swexty Shoresmp tickets. Runs on Cloudflare Workers. Tickets live on the website, nothing is posted in Discord.
   Discord is only used to log people in.
   NEVER put your token or secret in this file. Add them in Cloudflare as Secrets:
     DISCORD_TOKEN   = your bot token
     CLIENT_SECRET   = your OAuth2 client secret
   Also add a D1 database binding called DB. That is where tickets are saved.
   For pictures and files: add a KV binding called FILES, and a Secret called VT_KEY (a free VirusTotal API key) for the virus check.
   Who can see every ticket: the owner of the Discord application, and the IDs in "staff" in shoresmp/config.js. */
const API = "https://discord.com/api/v10", SITE = "https://zmtq-ctrl.github.io/zmtq-mods/shoresmp/";
const MAX_OPEN = 2, MAX_DAY = 10, MAX_MSG = 1000, MB = 1048576, MAX_FILE = 20 * MB, KEEP_DAYS = 30, WEEK = 7 * 864e5;
const enc = new TextEncoder();

async function dc(env, path, method = "GET", body) {
  const r = await fetch(API + path, { method, headers: { Authorization: "Bot " + env.DISCORD_TOKEN, "Content-Type": "application/json", "User-Agent": "DiscordBot (https://github.com/zmtq-ctrl/zmtq-mods, 1.0)" }, body: body && JSON.stringify(body) });
  const j = r.status === 204 ? {} : await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(`Discord ${r.status}: ${j.message || "error"}`), { status: r.status });
  return j;
}
let app; // the Discord application, asked for once
async function getApp(env) { return app ||= await dc(env, "/applications/@me"); }

/* ---- signed tokens ---- */
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
const key = env => crypto.subtle.importKey("raw", enc.encode("swexty:" + env.CLIENT_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
async function sign(env, data) { const p = b64(enc.encode(JSON.stringify(data))); return p + "." + b64(await crypto.subtle.sign("HMAC", await key(env), enc.encode(p))); }
async function open(env, tok, kind) {
  try {
    const [p, s] = String(tok).split("."); if (!await crypto.subtle.verify("HMAC", await key(env), unb64(s), enc.encode(p))) return null;
    const d = JSON.parse(new TextDecoder().decode(unb64(p))); return d.k === kind && d.exp > Date.now() ? d : null;
  } catch { return null; }
}

/* ---- live stock: one shared answer for every visitor, so ShoreSMP is asked at most once per LIVE_SECONDS ---- */
const LIVE_SECONDS = 15; let live = { at: 0, data: null, busy: null };
async function liveStock(site) {
  if (live.data && Date.now() - live.at < LIVE_SECONDS * 1000) return live.data;
  live.busy ||= (async () => {
    try {
      const cfg = await (await fetch(site + "config.js?t=" + Date.now())).text(), who = cfg.match(/^\s*sellerName:\s*"([A-Za-z0-9_.]{3,17})"/m)?.[1];
      if (!who) throw new Error("no sellerName");
      live.data = { crystals: (await player(who)).crystals }; live.at = Date.now();
    } finally { live.busy = null; }
  })();
  try { await live.busy; } catch (e) { if (!live.data || Date.now() - live.at > 6e5) throw e; }
  return live.data;
}

/* ---- orders ---- */
const money = n => { for (const [v, s] of [[1e12, "t"], [1e9, "b"], [1e6, "m"], [1e3, "k"]]) if (n >= v) return +(n / v).toFixed(2) + s; return String(n); };
const clean = (s, n) => String(s ?? "").trim().slice(0, n);
class Bad extends Error { constructor(m, status = 400) { super(m); this.status = status; } }
async function shopItems(site) { // real prices come from config.js, never from the buyer
  const r = await fetch(site + "config.js?t=" + Date.now()); if (!r.ok) throw new Bad("The shop is not loading right now. Try again soon.");
  const src = (await r.text()).replace(/^\s*\/\/.*$/gm, ""), out = {};
  for (const m of src.matchAll(/\{[^{}]*\bname:\s*"([^"]+)"[^{}]*\}/g)) {
    const f = k => m[0].match(new RegExp("\\b" + k + ":\\s*([\\w.]+)"))?.[1]?.replace(/_/g, "");
    if (f("price")) out[m[1]] = { live: m[0].match(/\blive:\s*"(\w+)"/)?.[1], price: +f("price"), stock: f("stock") === "true" ? Infinity : +f("stock") || 0, min: +f("min") || 1 };
  }
  return out;
}
const amount = s => { const m = String(s).replace(/[$,\s]/g, "").match(/^(\d+(?:\.\d+)?)([kmbt]?)/i); return m ? +m[1] * ({ k: 1e3, m: 1e6, b: 1e9, t: 1e12 }[m[2].toLowerCase()] || 1) : NaN; };
async function player(ign) { // the public ShoreSMP profile page
  let r; try { r = await fetch("https://www.shoresmp.net/player/" + encodeURIComponent(ign), { headers: { "User-Agent": "SwextyShoresmpShop/1.0 (+https://github.com/zmtq-ctrl/zmtq-mods)" } }); } catch {}
  if (r?.status === 404) throw new Bad(`There is no player called ${ign} on ShoreSMP. Check the spelling.`);
  const t = r?.ok ? await r.text() : "", m = t.match(/Balance: \$([\d,]+(?:\.\d+)?)/), c = t.match(/Crystals: ([\d,]+)/);
  if (!m) throw new Bad("We can't check ShoreSMP right now. Try again in a few minutes.");
  return { balance: +m[1].replace(/,/g, ""), crystals: c ? +c[1].replace(/,/g, "") : undefined };
}
async function checked(o, site) { // right name, real player, enough money
  const r = await readOrder(o, site), p = await player(r.ign);
  if (r.cost > p.balance) throw new Bad(`You need ${money(r.cost)} but ${r.ign} only has ${money(Math.floor(p.balance))} on ShoreSMP.`);
  if (r.title !== "Giveaway claim") r.fields.push(["Balance checked", money(Math.floor(p.balance))]);
  return r;
}
async function readOrder(o, site) {
  const ign = clean(o.ign, 17); if (!/^[A-Za-z0-9_.]{3,17}$/.test(ign)) throw new Bad("That is not a Minecraft name.");
  if (o.kind === "shop") {
    const it = (await shopItems(site))[clean(o.item, 80)], q = Math.floor(Number(o.qty));
    if (!it) throw new Bad("That item is not in the shop anymore. Refresh the page.");
    if (it.live) try { it.stock = (await liveStock(site))[it.live] ?? it.stock; } catch {}
    if (!(q >= it.min)) throw new Bad(`The smallest order is ${it.min}.`);
    if (q > it.stock) throw new Bad(it.stock ? `We only have ${it.stock.toLocaleString("en-US")}.` : "That item is sold out.");
    if (!Number.isSafeInteger(q)) throw new Bad("That amount is too big.");
    return { ign, cost: it.price * q, title: "Shop order", fields: [["Item", `${q.toLocaleString("en-US")} x ${clean(o.item, 80)}`], ["Price each", money(it.price)], ["Total", money(it.price * q)]] };
  }
  if (o.kind === "base") {
    if (!clean(o.build, 1)) throw new Bad("Tell us about the build first.");
    const cost = amount(o.budget); if (!(cost > 0)) throw new Bad("Type your budget like 500m or 2b.");
    return { ign, cost, title: "Base order", fields: [["Type", clean(o.type, 40) || "Custom build"], ["Style", clean(o.style, 60) || "Any"], ["Dig out", clean(o.dig, 60) || "Not said"], ["Budget", clean(o.budget, 20) || "Not said"]], text: clean(o.build, 1200) };
  }
  if (o.kind === "claim") {
    if (!clean(o.prize, 1)) throw new Bad("Tell us what you won.");
    return { ign, cost: 0, title: "Giveaway claim", fields: [["Prize", clean(o.prize, 80)], ["Won from", clean(o.from, 40) || "Not said"]] };
  }
  throw new Bad("Unknown order.");
}

/* ---- tickets ---- */
let ready;
const db = async env => {
  if (!env.DB) throw new Error("The DB binding is missing.");
  ready ||= env.DB.batch([
    "CREATE TABLE IF NOT EXISTS tickets (id INTEGER PRIMARY KEY AUTOINCREMENT, uid TEXT NOT NULL, uname TEXT NOT NULL, ign TEXT NOT NULL, title TEXT NOT NULL, fields TEXT NOT NULL, body TEXT NOT NULL, open INTEGER NOT NULL DEFAULT 1, answered INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, updated INTEGER NOT NULL)",
    "CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY AUTOINCREMENT, ticket INTEGER NOT NULL, uid TEXT NOT NULL, uname TEXT NOT NULL, staff INTEGER NOT NULL, text TEXT NOT NULL, at INTEGER NOT NULL)",
    "CREATE TABLE IF NOT EXISTS files (id INTEGER PRIMARY KEY AUTOINCREMENT, ticket INTEGER NOT NULL, msg INTEGER NOT NULL DEFAULT 0, uid TEXT NOT NULL, store TEXT NOT NULL, name TEXT NOT NULL, size INTEGER NOT NULL, mime TEXT NOT NULL, status TEXT NOT NULL, vt TEXT NOT NULL DEFAULT '', bad INTEGER NOT NULL DEFAULT 0, total INTEGER NOT NULL DEFAULT 0, tried INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL)",
    "CREATE INDEX IF NOT EXISTS f_ticket ON files (ticket, id)", "CREATE INDEX IF NOT EXISTS f_uid ON files (uid, created)", "CREATE INDEX IF NOT EXISTS f_status ON files (status, tried)",
    "CREATE INDEX IF NOT EXISTS t_uid ON tickets (uid, updated)", "CREATE INDEX IF NOT EXISTS t_upd ON tickets (open, updated)",
    "CREATE INDEX IF NOT EXISTS m_ticket ON messages (ticket, id)", "CREATE INDEX IF NOT EXISTS m_uid ON messages (uid, at)"
  ].map(q => env.DB.prepare(q))).catch(e => { ready = null; throw e; });
  await ready; return env.DB;
};
let team = { at: 0, ids: [] };
async function isStaff(env, uid, site) {
  const a = await getApp(env); if (uid === (a.team?.owner_user_id || a.owner?.id)) return true;
  if (Date.now() - team.at > 3e4) { // if config.js can't be read, nobody extra gets in
    let ids = []; try { const c = await fetch(site + "config.js?t=" + Date.now()); if (c.ok) ids = [...((await c.text()).replace(/^\s*\/\/.*$/gm, "").match(/^\s*staff:\s*\[([^\]]*)\]/m)?.[1] || "").matchAll(/"(\d{17,20})"/g)].map(m => m[1]); } catch {}
    team = { at: Date.now(), ids };
  }
  return team.ids.includes(uid);
}
const brief = t => ({ id: t.id, name: t.uname, ign: t.ign, title: t.title, fields: JSON.parse(t.fields), open: !!t.open, answered: !!t.answered, created: t.created, updated: t.updated });
async function listTickets(env, user, staff) { // buyers only ever get their own
  const d = await db(env), q = staff ? d.prepare("SELECT * FROM tickets ORDER BY open DESC, updated DESC LIMIT 200") : d.prepare("SELECT * FROM tickets WHERE uid = ? ORDER BY open DESC, updated DESC LIMIT 50").bind(user.id);
  return (await q.all()).results.map(brief);
}
async function getTicket(env, id, user, staff) { // somebody else's ticket looks the same as one that doesn't exist
  const d = await db(env), t = await d.prepare("SELECT * FROM tickets WHERE id = ?").bind(id).first();
  if (!t || (!staff && t.uid !== user.id)) throw new Bad("We can't find that ticket.", 404);
  return t;
}
async function showTicket(env, t, user, staff) {
  const m = (await env.DB.prepare("SELECT * FROM (SELECT * FROM messages WHERE ticket = ? ORDER BY id DESC LIMIT 300) ORDER BY id").bind(t.id).all()).results;
  const files = {}; for (const f of (await env.DB.prepare("SELECT * FROM files WHERE ticket = ?").bind(t.id).all()).results) files[f.msg] = { id: f.id, name: f.name, size: f.size, image: !!f.mime, status: f.status, bad: f.bad, total: f.total, risk: !f.mime && /\.(png|jpe?g|gif|webp)$/i.test(f.name) ? "fake" : riskOf(f.name), gone: Date.now() - f.created > KEEP_DAYS * 864e5, ...(staff && f.vt.startsWith("sha:") ? { report: "https://www.virustotal.com/gui/file/" + f.vt.slice(4) } : {}) };
  return { ...brief(t), body: t.body, messages: m.map(x => ({ id: x.id, name: x.uname, staff: !!x.staff, mine: x.uid === user.id, text: files[x.id] ? "" : x.text, file: files[x.id], at: x.at })) };
}
async function makeTicket(env, user, body, site) {
  const d = await db(env), now = Date.now();
  const n = await d.prepare("SELECT COALESCE(SUM(open), 0) AS o, COALESCE(SUM(created > ?), 0) AS day, MAX(CASE WHEN open = 1 THEN id END) AS last FROM tickets WHERE uid = ?").bind(now - 864e5, user.id).first();
  if (n.o >= MAX_OPEN) return { status: 429, body: { error: `You already have ${n.o} open tickets. Close one first.`, id: n.last } };
  if (n.day >= MAX_DAY) throw new Bad("You made a lot of tickets today. Try again tomorrow.", 429);
  const o = await checked(body, site);
  const t = await d.prepare("INSERT INTO tickets (uid, uname, ign, title, fields, body, created, updated) SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?7 WHERE (SELECT COUNT(*) FROM tickets WHERE uid = ?1 AND open = 1) < ?8 RETURNING id").bind(user.id, user.name, o.ign, o.title, JSON.stringify(o.fields), o.text || "", now, MAX_OPEN).first();
  if (!t) throw new Bad(`You already have ${MAX_OPEN} open tickets. Close one first.`, 429);
  return { status: 200, body: { id: t.id } };
}
async function addMessage(env, t, user, staff, text) {
  const s = clean(text, MAX_MSG), now = Date.now(); if (!s) throw new Bad("Type a message first.");
  if (!t.open) throw new Bad("This ticket is closed.");
  const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM messages WHERE uid = ? AND at > ?").bind(user.id, now - 3e4).first();
  if (n.n >= 10) throw new Bad("Slow down a little, then try again.", 429);
  const asStaff = staff && t.uid !== user.id ? 1 : 0;
  await env.DB.batch([
    env.DB.prepare("INSERT INTO messages (ticket, uid, uname, staff, text, at) VALUES (?, ?, ?, ?, ?, ?)").bind(t.id, user.id, user.name, asStaff, s, now),
    env.DB.prepare("UPDATE tickets SET updated = ?, answered = ? WHERE id = ?").bind(now, asStaff, t.id)
  ]);
}

/* ---- pictures and files ----
   The file is kept in KV for 30 days. Pictures are checked to really be pictures. Everything else is scanned by VirusTotal.
   Status: image, wait (not sent yet), scan (being scanned), clean, warn (1 or 2 scanners flagged it), bad (3 or more, can't be downloaded), none (couldn't be checked) */
const riskOf = n => /\.(exe|jar|bat|cmd|com|msi|scr|ps1|vbs|js|jse|wsf|hta|lnk|dll|apk|dmg|pkg|app|sh|py|reg|iso|img|docm|xlsm)$/i.test(n) ? "program" : /\.(zip|rar|7z|tar|gz|mrpack)$/i.test(n) ? "archive" : "";
function pictureType(b) {
  const is = (...x) => x.every((v, i) => b[i] === v), txt = (i, t) => [...t].every((c, k) => b[i + k] === c.charCodeAt(0));
  return is(0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10) ? "image/png" : is(0xff, 0xd8, 0xff) ? "image/jpeg" : txt(0, "GIF87a") || txt(0, "GIF89a") ? "image/gif" : txt(0, "RIFF") && txt(8, "WEBP") ? "image/webp" : "";
}
async function addFile(req, env, t, user, staff) {
  if (!env.FILES) throw new Bad("Sending files isn't switched on yet.", 503);
  if (!t.open) throw new Bad("This ticket is closed.");
  const size = Number(req.headers.get("Content-Length")), now = Date.now(); let name = ""; try { name = decodeURIComponent(req.headers.get("X-File-Name") || ""); } catch {}
  name = name.normalize("NFC").replace(/[\p{C}\p{Zl}\p{Zp}\\/:*?"<>|]/gu, "").trim().replace(/^\.+/, ""); if (name.length > 90) name = name.slice(0, 60) + "..." + name.slice(-25); name ||= "file";
  if (!(size > 0) || !req.body) throw new Bad("That file is empty."); if (size > MAX_FILE) throw new Bad("That file is too big. The limit is 20 MB.", 413);
  const q = await env.DB.prepare("SELECT (SELECT COUNT(*) FROM files WHERE uid = ?1 AND created > ?2) AS n, (SELECT COALESCE(SUM(size), 0) FROM files WHERE uid = ?1 AND created > ?2) AS mine, (SELECT COALESCE(SUM(size), 0) FROM files WHERE created > ?3) AS every").bind(user.id, now - 864e5, now - KEEP_DAYS * 864e5).first();
  if (!staff && (q.n >= 15 || q.mine + size > 60 * MB)) throw new Bad("You sent a lot of files today. Try again tomorrow.", 429);
  if (q.every + size > 900 * MB) throw new Bad("File storage is full right now. Send a link instead.", 507);
  const store = crypto.randomUUID(); await env.FILES.put(store, req.body, { expirationTtl: KEEP_DAYS * 86400 });
  try {
    let got; for (let i = 0; i < 4 && !(got = await env.FILES.get(store, "stream")); i++) await new Promise(z => setTimeout(z, 300));
    const rd = got?.getReader(); let head = new Uint8Array(); while (rd && head.length < 12) { const { done, value } = await rd.read(); if (done) break; const j = new Uint8Array(head.length + value.length); j.set(head); j.set(value, head.length); head = j; } rd?.cancel().catch(() => {});
    const mime = pictureType(head); if (mime && !new RegExp({ "image/png": "\\.png$", "image/jpeg": "\\.jpe?g$", "image/gif": "\\.gif$", "image/webp": "\\.webp$" }[mime], "i").test(name)) name += "." + mime.slice(6).replace("jpeg", "jpg");
    const asStaff = staff && t.uid !== user.id ? 1 : 0;
    const m = await env.DB.prepare("INSERT INTO messages (ticket, uid, uname, staff, text, at) VALUES (?, ?, ?, ?, ?, ?) RETURNING id").bind(t.id, user.id, user.name, asStaff, "Sent a file: " + name, now).first();
    await env.DB.batch([
      env.DB.prepare("INSERT INTO files (ticket, msg, uid, store, name, size, mime, status, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)").bind(t.id, m.id, user.id, store, name, size, mime, mime ? "image" : env.VT_KEY ? "wait" : "none", now),
      env.DB.prepare("UPDATE tickets SET updated = ?, answered = ? WHERE id = ?").bind(now, asStaff, t.id)
    ]);
  } catch (e) { await env.FILES.delete(store).catch(() => {}); throw e; }
}
async function sendFile(env, t, id, cors) {
  const f = await env.DB.prepare("SELECT * FROM files WHERE id = ? AND ticket = ?").bind(id, t.id).first(); if (!f) throw new Bad("We can't find that file.", 404);
  if (f.status === "bad") throw new Bad("This file is dangerous, so it can't be downloaded.", 403);
  if (f.status === "wait" || f.status === "scan") throw new Bad("This file is still being checked. Try again in a minute.", 409);
  const b = await env.FILES?.get(f.store, "stream"); if (!b) throw new Bad("This file is gone. Files are deleted after 30 days.", 410);
  return new Response(b, { headers: { ...cors, "Content-Type": f.mime || "application/octet-stream", "Content-Disposition": "attachment; filename*=UTF-8''" + encodeURIComponent(f.name), "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "sandbox; default-src 'none'", "Cache-Control": "private, no-store" } });
}
const VT = "https://www.virustotal.com/api/v3";
async function scanNext(env) { // one step for one file. VirusTotal's free key allows 4 requests a minute
  if (!env.VT_KEY || !env.FILES) return; const d = await db(env), now = Date.now();
  const f = await d.prepare("UPDATE files SET tried = ?1 WHERE id = (SELECT id FROM files WHERE status IN ('wait', 'scan') ORDER BY tried LIMIT 1) AND NOT EXISTS (SELECT 1 FROM files WHERE tried > ?2) RETURNING *").bind(now, now - 16e3).first(); if (!f) return;
  const set = (status, vt = f.vt, bad = 0, total = 0) => d.prepare("UPDATE files SET status = ?, vt = ?, bad = ?, total = ? WHERE id = ?").bind(status, vt, bad, total, f.id).run();
  if (now - f.created > 36e5) return set("none"); // gave it an hour
  if (f.status === "wait") {
    const file = await env.FILES.get(f.store, "stream"); if (!file) return;
    const line = "swexty" + crypto.randomUUID(), head = enc.encode(`--${line}\r\nContent-Disposition: form-data; name="file"; filename="${f.name.replace(/[^\w. -]/g, "_")}"\r\nContent-Type: application/octet-stream\r\n\r\n`), tail = enc.encode(`\r\n--${line}--\r\n`);
    const pipe = new FixedLengthStream(head.length + f.size + tail.length), fill = (async () => { let w = pipe.writable.getWriter(); await w.write(head); w.releaseLock(); await file.pipeTo(pipe.writable, { preventClose: true }); w = pipe.writable.getWriter(); await w.write(tail); await w.close(); })();
    const [r] = await Promise.all([fetch(VT + "/files", { method: "POST", headers: { "x-apikey": env.VT_KEY, "Content-Type": "multipart/form-data; boundary=" + line }, body: pipe.readable }), fill.catch(() => {})]);
    if (r.ok) return set("scan", (await r.json()).data.id); if (r.status === 401 || r.status === 403) return set("none"); return; // busy: try again later
  }
  const r = await fetch(`${VT}/analyses/${encodeURIComponent(f.vt)}`, { headers: { "x-apikey": env.VT_KEY } }); if (!r.ok) return;
  const j = await r.json(), a = j.data?.attributes; if (a?.status !== "completed") return;
  const c = a.stats, bad = (c.malicious || 0) + (c.suspicious || 0), total = bad + (c.undetected || 0) + (c.harmless || 0), sha = j.meta?.file_info?.sha256;
  return set(bad >= 3 ? "bad" : bad ? "warn" : total >= 10 ? "clean" : "none", sha ? "sha:" + sha : "", bad, total);
}

/* ---- setup check page: open your worker link to see it ---- */
async function status(env, origin) {
  const rows = [], add = (ok, t) => rows.push(`<li>${ok ? "✅" : "❌"} ${t}</li>`); let app;
  try { await db(env); add(true, "Ticket database works"); } catch { add(false, env.DB ? "The ticket database is not answering" : "No ticket database yet. Add a D1 database binding called <code>DB</code>"); }
  add(!!env.FILES, env.FILES ? "File storage is added" : "No file storage yet, so people can't send pictures or files. Add a KV binding called <code>FILES</code>");
  let vt = 0; if (env.VT_KEY) try { vt = (await fetch(VT + "/users/" + encodeURIComponent(env.VT_KEY), { headers: { "x-apikey": env.VT_KEY } })).status; } catch {}
  add(vt === 200 || vt === 429, !env.VT_KEY ? "No virus scanner yet. Add a secret called <code>VT_KEY</code> with your VirusTotal API key" : vt === 200 || vt === 429 ? "Virus scanner works" : "VirusTotal didn't accept your <code>VT_KEY</code>");
  try { await player("Swextymc"); add(true, "ShoreSMP name and balance check works"); } catch { add(false, "ShoreSMP is blocking the name and balance check"); }
  add(!!env.CLIENT_SECRET, "CLIENT_SECRET is added");
  try { app = await dc(env, "/applications/@me"); add(true, "DISCORD_TOKEN works"); } catch { add(false, "DISCORD_TOKEN is missing or wrong"); }
  if (app) {
    const red = app.redirect_uris?.includes(origin + "/callback"); add(red, red ? "Login redirect is added" : `Add this under OAuth2, Redirects: <code>${origin}/callback</code>`);
  }
  return new Response(`<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Ticket setup</title><body style="font:18px/1.7 system-ui;max-width:640px;margin:40px auto;padding:0 20px;background:#0a1f2d;color:#eefaf7"><style>a,code{color:#ffd45e}</style><h1>Ticket setup</h1><ul style="list-style:none;padding:0">${rows.join("")}</ul><p>Refresh this page after you fix something.</p>`, { headers: { "Content-Type": "text/html;charset=utf-8", "Cache-Control": "no-store" } });
}

export default {
  async fetch(req, env, ctx) {
    const u = new URL(req.url), site = env.SITE || SITE, cors = { "Access-Control-Allow-Origin": new URL(site).origin, "Access-Control-Allow-Headers": "Authorization, Content-Type, X-File-Name", "Access-Control-Allow-Methods": "GET, POST", "Access-Control-Max-Age": "86400", Vary: "Origin" };
    const json = (b, s = 200) => Response.json(b, { status: s, headers: { ...cors, "Cache-Control": "no-store" } }), back = h => Response.redirect(site + "#" + h, 302);
    try {
      if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
      if (u.pathname === "/") return await status(env, u.origin);
      if (u.pathname === "/stock") { const d = await liveStock(site); return new Response(JSON.stringify(d), { headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } }); }
      if (u.pathname === "/check" && req.method === "POST") { // no login needed, tells the site if this order is allowed
        const raw = await req.text(); if (raw.length > 8000) throw new Bad("That order is too long."); let b; try { b = JSON.parse(raw); } catch { throw new Bad("Bad order."); }
        await checked(b || {}, site); return json({ ok: true, web: !!(env.DISCORD_TOKEN && env.CLIENT_SECRET && env.DB) });
      }
      if (!env.DISCORD_TOKEN || !env.CLIENT_SECRET || !env.DB) return json({ error: "The ticket system is not set up yet." }, 503);
      if (u.pathname === "/login") {
        const n = u.searchParams.get("n") || ""; if (!/^[\w-]{16,64}$/.test(n)) return new Response("Bad login link", { status: 400 });
        const app = await getApp(env), q = new URLSearchParams({ client_id: app.id, response_type: "code", scope: "identify", redirect_uri: u.origin + "/callback", state: await sign(env, { k: "state", n, exp: Date.now() + 6e5 }) });
        return Response.redirect("https://discord.com/oauth2/authorize?" + q, 302);
      }
      if (u.pathname === "/callback") {
        const st = await open(env, u.searchParams.get("state"), "state"), code = u.searchParams.get("code"); if (!st || !code) return back("loginfail");
        const app = await getApp(env);
        const t = await fetch(API + "/oauth2/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: app.id, client_secret: env.CLIENT_SECRET, grant_type: "authorization_code", code, redirect_uri: u.origin + "/callback" }) });
        if (!t.ok) return back("loginfail"); const tok = await t.json();
        const r = await fetch(API + "/users/@me", { headers: { Authorization: "Bearer " + tok.access_token } }); if (!r.ok) return back("loginfail"); const me = await r.json();
        return back(`login=${await sign(env, { k: "user", id: me.id, name: me.username, exp: Date.now() + WEEK })}&n=${st.n}`);
      }
      const path = u.pathname.match(/^\/tickets?(?:\/(\d{1,12})(?:\/(messages|close|reopen|files)(?:\/(\d{1,12}))?)?)?$/);
      if (path) { // everything below needs a Discord login
        const user = await open(env, (req.headers.get("Authorization") || "").replace("Bearer ", ""), "user"); if (!user) return json({ login: true, error: "Log in with Discord again." }, 401);
        const post = req.method === "POST", [, id, act, fid] = path; let body = {};
        ctx.waitUntil(scanNext(env).catch(e => console.error(e.message))); // checks waiting files while anyone has tickets open
        if (post && act !== "files") { const raw = await req.text(); if (raw.length > 8000) throw new Bad("That is too long."); try { body = JSON.parse(raw || "{}") || {}; } catch { throw new Bad("Bad request."); } }
        if (!id) {
          if (post) { const r = await makeTicket(env, user, body, site); return json(r.body, r.status); }
          const staff = await isStaff(env, user.id, site); return json({ me: { id: user.id, name: user.name, staff, files: !!env.FILES }, tickets: await listTickets(env, user, staff) });
        }
        const staff = await isStaff(env, user.id, site); let t = await getTicket(env, +id, user, staff);
        if (act === "files" && fid && !post) return await sendFile(env, t, +fid, cors);
        if (fid || (act && !post)) return json({ error: "Not found" }, 404);
        if (act === "messages") await addMessage(env, t, user, staff, body.text);
        if (act === "files") { await addFile(req, env, t, user, staff); ctx.waitUntil(scanNext(env).catch(e => console.error(e.message))); }
        if (act === "close") await env.DB.prepare("UPDATE tickets SET open = 0, updated = ? WHERE id = ? AND open = 1").bind(Date.now(), t.id).run();
        if (act === "reopen") { if (!staff) throw new Bad("Only staff can open a closed ticket again.", 403); await env.DB.prepare("UPDATE tickets SET open = 1, updated = ? WHERE id = ?").bind(Date.now(), t.id).run(); }
        if (act) t = await getTicket(env, +id, user, staff);
        return json({ me: { id: user.id, name: user.name, staff, files: !!env.FILES }, ticket: await showTicket(env, t, user, staff) });
      }
      return new Response("Not found", { status: 404 });
    } catch (e) {
      if (e instanceof Bad) return json({ error: e.message }, e.status);
      console.error(e.message); return u.pathname.startsWith("/ticket") ? json({ error: "Tickets aren't working right now. Try again in a minute." }, 502) : new Response("Something went wrong. Open the main page of this link to check the setup.", { status: 502 });
    }
  }
};
