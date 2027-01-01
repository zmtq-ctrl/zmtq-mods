/* Swexty Shoresmp ticket bot. Runs on Cloudflare Workers.
   NEVER put your token or secret in this file. Add them in Cloudflare as Secrets:
     DISCORD_TOKEN   = your bot token
     CLIENT_SECRET   = your OAuth2 client secret
   Optional: STAFF_ROLE (role name, default "Staff"), GUILD_ID (your server's ID) */
const API = "https://discord.com/api/v10", SITE = "https://zmtq-ctrl.github.io/zmtq-mods/shoresmp/", INVITE = "cD8ZfxnVh6";
const PERMS = 117776; // manage channels, view, send, embed links, attach files, read history
const TALK = String(1024 + 2048 + 16384 + 32768 + 65536), MAX_OPEN = 2, WEEK = 7 * 864e5;
const enc = new TextEncoder();

async function dc(env, path, method = "GET", body) {
  const r = await fetch(API + path, { method, headers: { Authorization: "Bot " + env.DISCORD_TOKEN, "Content-Type": "application/json", "User-Agent": "DiscordBot (https://github.com/zmtq-ctrl/zmtq-mods, 1.0)" }, body: body && JSON.stringify(body) });
  const j = r.status === 204 ? {} : await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(`Discord ${r.status}: ${j.message || "error"}`), { status: r.status });
  return j;
}
async function guildId(env) {
  if (env.GUILD_ID) return env.GUILD_ID;
  const g = await dc(env, "/users/@me/guilds");
  if (g.length === 1) return g[0].id;
  if (!g.length) throw new Error("The bot is not in your server yet.");
  const inv = await dc(env, "/invites/" + INVITE);
  if (g.some(x => x.id === inv.guild?.id)) return inv.guild.id;
  throw new Error("Add GUILD_ID so the bot knows which server to use.");
}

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
class Bad extends Error {}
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
async function makeTicket(env, user, body, site) {
  const o = await checked(body, site), g = await guildId(env);
  try { await dc(env, `/guilds/${g}/members/${user.id}`); } catch (e) { if (e.status === 404) return { status: 409, body: { join: true, error: "Join our Discord first, then press the button again." } }; throw e; }
  const [chans, roles, me] = await Promise.all([dc(env, `/guilds/${g}/channels`), dc(env, `/guilds/${g}/roles`), dc(env, "/users/@me")]);
  const mine = chans.filter(c => c.topic?.startsWith(`Ticket for ${user.id}`));
  if (mine.length >= MAX_OPEN) return { status: 429, body: { error: `You already have ${mine.length} open tickets. Close one first.`, url: `https://discord.com/channels/${g}/${mine[0].id}` } };
  const want = (env.STAFF_ROLE || "Staff").toLowerCase(), staff = roles.find(r => r.name.toLowerCase() === want);
  const cat = chans.find(c => c.type === 4 && c.name.toLowerCase() === "shop tickets") || await dc(env, `/guilds/${g}/channels`, "POST", { name: "Shop Tickets", type: 4 });
  const allow = (id, type) => ({ id, type, allow: TALK, deny: "0" });
  const ch = await dc(env, `/guilds/${g}/channels`, "POST", {
    name: ({ "Shop order": "store-", "Base order": "base-", "Giveaway claim": "giveaway-" })[o.title] + o.ign.toLowerCase().replace(/\./g, ""), type: 0, parent_id: cat.id, topic: `Ticket for ${user.id} | ${o.title}`,
    permission_overwrites: [{ id: g, type: 0, allow: "0", deny: "1024" }, allow(user.id, 1), allow(me.id, 1), ...(staff ? [allow(staff.id, 0)] : [])]
  });
  try {
    await dc(env, `/channels/${ch.id}/messages`, "POST", {
      content: `<@${user.id}>${staff ? ` <@&${staff.id}>` : ""} ${o.title === "Giveaway claim" ? "New giveaway claim! Staff, check that they really won." : "New order!"}`, allowed_mentions: { users: [user.id], roles: staff ? [staff.id] : [] },
      embeds: [{ title: o.title, color: 0xff7a59, description: o.text, fields: [["Minecraft name", "`" + o.ign + "`"], ...o.fields].map(([name, value]) => ({ name, value, inline: true })), footer: { text: o.cost ? "Be online on ShoreSMP. Only pay in-game, after staff answer here." : "Be online on ShoreSMP. Send a screenshot of your win. Prizes are free." } }],
      components: [{ type: 1, components: [{ type: 2, style: 4, label: "Close ticket", custom_id: "close" }] }]
    });
  } catch (e) { await dc(env, `/channels/${ch.id}`, "DELETE").catch(() => {}); throw e; }
  return { status: 200, body: { url: `https://discord.com/channels/${g}/${ch.id}` } };
}

/* ---- Close button ---- */
async function interaction(req, env, ctx) {
  const raw = await req.text(), sig = req.headers.get("X-Signature-Ed25519") || "", ts = req.headers.get("X-Signature-Timestamp") || "";
  const hex = h => Uint8Array.from(h.match(/../g) || [], x => parseInt(x, 16)); let ok = false;
  try { const app = await dc(env, "/applications/@me"); ok = await crypto.subtle.verify("Ed25519", await crypto.subtle.importKey("raw", hex(app.verify_key), "Ed25519", false, ["verify"]), hex(sig), enc.encode(ts + raw)); } catch {}
  if (!ok) return new Response("bad signature", { status: 401 });
  const i = JSON.parse(raw); if (i.type === 1) return Response.json({ type: 1 });
  const say = (content, components = []) => Response.json({ type: 4, data: { content, components, flags: 64 } });
  if (i.data?.custom_id === "close") return say("Close this ticket? The whole chat will be deleted.", [{ type: 1, components: [{ type: 2, style: 4, label: "Yes, close it", custom_id: "close_yes" }] }]);
  if (i.data?.custom_id === "close_yes") {
    ctx.waitUntil((async () => { const c = await dc(env, "/channels/" + i.channel_id); if (c.topic?.startsWith("Ticket for ")) await dc(env, "/channels/" + c.id, "DELETE"); })().catch(e => console.error(e.message)));
    return say("Closing...");
  }
  return say("Unknown button.");
}

/* ---- setup check page: open your worker link to see it ---- */
async function status(env, origin) {
  const rows = [], add = (ok, t) => rows.push(`<li>${ok ? "✅" : "❌"} ${t}</li>`); let app;
  try { await player("Swextymc"); add(true, "ShoreSMP name and balance check works"); } catch { add(false, "ShoreSMP is blocking the name and balance check"); }
  add(!!env.CLIENT_SECRET, "CLIENT_SECRET is added");
  try { app = await dc(env, "/applications/@me"); add(true, "DISCORD_TOKEN works"); } catch { add(false, "DISCORD_TOKEN is missing or wrong"); }
  if (app) {
    try {
      const g = await guildId(env), me = await dc(env, `/guilds/${g}/roles`); add(true, "Bot is in your server");
      const want = env.STAFF_ROLE || "Staff", has = me.some(r => r.name.toLowerCase() === want.toLowerCase());
      add(has, has ? "Found your staff role" : "No role with the staff name. Only admins will see tickets. Make a role called Staff, or add STAFF_ROLE with your role's name.");
    } catch (e) { add(false, `Bot is not ready in your server. <a href="https://discord.com/oauth2/authorize?client_id=${app.id}&scope=bot&permissions=${PERMS}">Add the bot to your server</a>`); }
    const want = origin + "/interactions";
    if (app.interactions_endpoint_url !== want && origin.startsWith("https://")) try { await dc(env, "/applications/@me", "PATCH", { interactions_endpoint_url: want }); app.interactions_endpoint_url = want; } catch {}
    add(app.interactions_endpoint_url === want, "Close button is connected");
    const red = app.redirect_uris?.includes(origin + "/callback"); add(red, red ? "Login redirect is added" : `Add this under OAuth2, Redirects: <code>${origin}/callback</code>`);
  }
  return new Response(`<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Ticket bot</title><body style="font:18px/1.7 system-ui;max-width:640px;margin:40px auto;padding:0 20px;background:#0a1f2d;color:#eefaf7"><style>a,code{color:#ffd45e}</style><h1>Ticket bot setup</h1><ul style="list-style:none;padding:0">${rows.join("")}</ul><p>Refresh this page after you fix something.</p>`, { headers: { "Content-Type": "text/html;charset=utf-8", "Cache-Control": "no-store" } });
}

export default {
  async fetch(req, env, ctx) {
    const u = new URL(req.url), site = env.SITE || SITE, cors = { "Access-Control-Allow-Origin": new URL(site).origin, "Access-Control-Allow-Headers": "Authorization, Content-Type", "Access-Control-Allow-Methods": "POST", Vary: "Origin" };
    const json = (b, s = 200) => Response.json(b, { status: s, headers: cors }), back = h => Response.redirect(site + "#" + h, 302);
    try {
      if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
      if (u.pathname === "/interactions" && req.method === "POST") return await interaction(req, env, ctx);
      if (u.pathname === "/") return await status(env, u.origin);
      if (u.pathname === "/stock") { const d = await liveStock(site); return new Response(JSON.stringify(d), { headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } }); }
      if (u.pathname === "/check" && req.method === "POST") { // no login needed, tells the site if this order is allowed
        const raw = await req.text(); if (raw.length > 8000) throw new Bad("That order is too long."); let b; try { b = JSON.parse(raw); } catch { throw new Bad("Bad order."); }
        await checked(b || {}, site); return json({ ok: true, tickets: !!(env.DISCORD_TOKEN && env.CLIENT_SECRET) });
      }
      if (!env.DISCORD_TOKEN || !env.CLIENT_SECRET) return json({ error: "The ticket bot is not set up yet." }, 503);
      if (u.pathname === "/login") {
        const n = u.searchParams.get("n") || ""; if (!/^[\w-]{16,64}$/.test(n)) return new Response("Bad login link", { status: 400 });
        const app = await dc(env, "/applications/@me"), q = new URLSearchParams({ client_id: app.id, response_type: "code", scope: "identify", redirect_uri: u.origin + "/callback", state: await sign(env, { k: "state", n, exp: Date.now() + 6e5 }) });
        return Response.redirect("https://discord.com/oauth2/authorize?" + q, 302);
      }
      if (u.pathname === "/callback") {
        const st = await open(env, u.searchParams.get("state"), "state"), code = u.searchParams.get("code"); if (!st || !code) return back("loginfail");
        const app = await dc(env, "/applications/@me");
        const t = await fetch(API + "/oauth2/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: app.id, client_secret: env.CLIENT_SECRET, grant_type: "authorization_code", code, redirect_uri: u.origin + "/callback" }) });
        if (!t.ok) return back("loginfail"); const tok = await t.json();
        const r = await fetch(API + "/users/@me", { headers: { Authorization: "Bearer " + tok.access_token } }); if (!r.ok) return back("loginfail"); const me = await r.json();
        return back(`login=${await sign(env, { k: "user", id: me.id, name: me.username, exp: Date.now() + WEEK })}&n=${st.n}`);
      }
      if (u.pathname === "/ticket" && req.method === "POST") {
        const user = await open(env, (req.headers.get("Authorization") || "").replace("Bearer ", ""), "user"); if (!user) return json({ login: true, error: "Log in with Discord again." }, 401);
        const raw = await req.text(); if (raw.length > 8000) throw new Bad("That order is too long."); let body; try { body = JSON.parse(raw); } catch { throw new Bad("Bad order."); }
        const r = await makeTicket(env, user, body || {}, site); return json(r.body, r.status);
      }
      return new Response("Not found", { status: 404 });
    } catch (e) {
      if (e instanceof Bad) return json({ error: e.message }, 400);
      console.error(e.message); return u.pathname === "/ticket" ? json({ error: "The bot couldn't open a ticket. Tell staff in Discord." }, 502) : new Response("Something went wrong. Open the main page of this link to check the setup.", { status: 502 });
    }
  }
};
