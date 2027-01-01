const S = window.SHOP, $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const mem = { get(k, d) { try { return JSON.parse(localStorage.getItem("swexty-shore-" + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem("swexty-shore-" + k, JSON.stringify(v)); } catch {} } };
const money = n => { for (const [v, s] of [[1e12, "t"], [1e9, "b"], [1e6, "m"], [1e3, "k"]]) if (n >= v) return +(n / v).toFixed(2) + s; return String(n); };
const now = new Date(), md = (now.getMonth() + 1) * 100 + now.getDate();
ART.winter = S.season === "winter" || (S.season === "auto" && (md >= 1201 || md <= 131));
document.documentElement.classList.toggle("winter", ART.winter); document.body.classList.toggle("winter", ART.winter);
const headline = md >= 1227 || md <= 107 ? "Get a new base for New Year" : md >= 1201 ? "Get a new base for Christmas" : "Get a new base on the shore";

/* ---------- sound ---------- */
let ac, mg, timer, step = 0;
const set = Object.assign({ on: false, vol: 40, fx: true, fxvol: 60, song: "calm" }, mem.get("sound", {}));
function audio() { if (!ac) { ac = new (window.AudioContext || webkitAudioContext)(); mg = ac.createGain(); mg.connect(ac.destination); } ac.resume(); mg.gain.value = set.vol / 100; }
function tone(f, at, len, type, v, out) { const o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.value = f; a.gain.setValueAtTime(0, at); a.gain.linearRampToValueAtTime(v, at + .02); a.gain.exponentialRampToValueAtTime(.0001, at + len); o.connect(a).connect(out); o.start(at); o.stop(at + len + .05); }
function fx(...f) { if (!set.fx) return; audio(); f.forEach((x, i) => tone(x, ac.currentTime + i * .08, .16, "square", set.fxvol / 900, ac.destination)); }
const hz = n => 440 * 2 ** ((n - 69) / 12);
const JB = [[76, 1], [76, 1], [76, 2], [76, 1], [76, 1], [76, 2], [76, 1], [79, 1], [72, 1.5], [74, .5], [76, 4], [77, 1], [77, 1], [77, 1.5], [77, .5], [77, 1], [76, 1], [76, 1], [76, .5], [76, .5], [76, 1], [74, 1], [74, 1], [76, 1], [74, 2], [79, 2]];
function play() {
  clearTimeout(timer); if (!set.on) return; audio(); const t = ac.currentTime + .05;
  if (set.song === "jingle") { const [n, b] = JB[step++ % JB.length]; tone(hz(n), t, b * .3, "triangle", .3, mg); tone(hz(n - 24), t, b * .25, "sine", .2, mg); timer = setTimeout(play, b * 290); }
  else { const sc = [60, 62, 64, 67, 69, 72, 74, 76]; if (step++ % 8 === 0) [[48, 55, 64], [45, 52, 60], [41, 48, 57], [43, 50, 59]][(step >> 3) % 4].forEach(n => tone(hz(n), t, 4.5, "sine", .13, mg)); if (Math.random() > .35) tone(hz(sc[Math.random() * 8 | 0]), t, 1.6, "triangle", .15, mg); timer = setTimeout(play, 520); }
}
const saveS = () => { mem.set("sound", set); $("#music").setAttribute("aria-pressed", set.on); $("#music").setAttribute("aria-label", set.on ? "Turn the music off" : "Turn the music on"); };

/* ---------- helpers ---------- */
let tt; const toast = m => { const e = $("#toast"); e.textContent = m; e.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => e.classList.remove("on"), 2800); };
async function copy(s) { try { await navigator.clipboard.writeText(s); return true; } catch { const a = document.createElement("textarea"); a.value = s; ($("#dlg").open ? $("#dlg") : document.body).append(a); a.select(); const ok = document.execCommand("copy"); a.remove(); return ok; } }
async function ticket(title, lines, note = "", chan = S.ticketChannel, what = "Order") {
  const text = `**${title}**\n` + lines.filter(Boolean).join("\n"), d = $("#dlg"), ok = await copy(text), ch = chan || S.discord;
  d.innerHTML = `<h2>${ok ? what + " copied!" : "Almost done!"}</h2><ol class="steps"><li>Press the button below to open our Discord.</li><li><span>In #create-ticket, press <b>${what === "Claim" ? "Giveaway claim" : "store-purchase"}</b>.</span></li><li>${ok ? `Paste your ${what.toLowerCase()} in it (Ctrl+V, or hold and tap Paste).` : "Copy the text below and paste it in."}</li></ol><pre>${esc(text)}</pre><p class="small muted">${esc(note)}</p><div class="row">${ch ? `<a class="btn" href="${esc(ch)}" target="_blank" rel="noopener">Open a ticket in Discord</a>` : ""}<button class="btn sea" id="cp">Copy again</button><button class="btn sea" id="cl">Close</button></div>${chan && S.discord ? `<p class="small">Not in our Discord yet? <a href="${esc(S.discord)}" target="_blank" rel="noopener">Join first</a>, then press the button.</p>` : ""}`;
  $("#cp").onclick = async () => toast(await copy(text) ? what + " copied" : "Couldn't copy. Select the text instead."); $("#cl").onclick = () => d.close(); d.showModal(); fx(523, 659, 784);
}

/* ---------- Discord tickets (see the shoresmp-bot folder) ---------- */
const BOT = (S.ticketApi || "").replace(/\/+$/, ""), ses = { get: k => { try { return sessionStorage.getItem("swexty-" + k); } catch { return null; } }, set: (k, v) => { try { v === null ? sessionStorage.removeItem("swexty-" + k) : sessionStorage.setItem("swexty-" + k, v); } catch {} } };
const goText = () => "Order on Discord";
function login() {
  const n = crypto.randomUUID(); ses.set("nonce", n);
  ses.set("draft", JSON.stringify({ hash: location.hash, card: $(".card[aria-pressed=true]")?.dataset.i, tab: $(".tabs [aria-pressed=true]")?.dataset.t, v: $$("#main input,#main textarea,#main select").filter(e => e.id).map(e => [e.id, e.value]) }));
  location.href = BOT + "/login?n=" + n;
}
function landed() { // back from Discord
  const h = location.hash; if (h === "#loginfail") { history.replaceState(null, "", "#/"); toast("Discord login didn't work. Try again."); } else if (!h.startsWith("#login=")) return;
  const q = new URLSearchParams(h.slice(1)), ok = q.get("login") && q.get("n") === ses.get("nonce"); ses.set("nonce", null);
  let d = null; try { d = JSON.parse(ses.get("draft")); } catch {} ses.set("draft", null);
  if (ok) mem.set("login", q.get("login")); history.replaceState(null, "", d?.hash || "#/");
  return () => { if (!d) return; if (d.card) $(`.card[data-i="${+d.card}"]`)?.click(); if (d.tab) $(`.tabs [data-t="${+d.tab}"]`)?.click(); (d.v || []).forEach(([i, v]) => { const e = document.getElementById(i); if (e) { e.value = v; e.dispatchEvent(new Event("input")); } }); scrollTo(0, 0); if (ok) toast("Logged in. Press the button again to open your ticket."); };
}
async function submit(order, ...copyArgs) {
  if (!BOT) return ticket(...copyArgs);
  const b = $("#go"), was = b.textContent, err = m => { const e = $("#err"); if (e) e.textContent = m; fx(160, 120); };
  const post = async (p, h = {}) => { const r = await fetch(BOT + p, { method: "POST", headers: { "Content-Type": "application/json", ...h }, body: JSON.stringify(order) }); return [r, await r.json()]; };
  b.disabled = true; b.textContent = "Checking ShoreSMP...";
  try {
    const [c, ck] = await post("/check"); if (!c.ok) return err(ck.error || "That didn't work. Try again.");
    if (!ck.tickets) return ticket(...copyArgs);
    if (!mem.get("login", "")) return login();
    b.textContent = "Opening your ticket...";
    const [r, j] = await post("/ticket", { Authorization: "Bearer " + mem.get("login", "") });
    if (j.login) { mem.set("login", ""); return login(); }
    if (!r.ok && !j.join && !j.url) return err(j.error || "That didn't work. Try again.");
    const d = $("#dlg"), url = j.join ? S.discord : j.url; d.innerHTML = `<h2>${r.ok ? "Your ticket is open!" : j.join ? "Join our Discord first" : "You have open tickets"}</h2><p>${r.ok ? "Staff will answer you there. Stay online on ShoreSMP." : esc(j.error)}</p><div class="row"><a class="btn" href="${esc(url)}" target="_blank" rel="noopener">${r.ok || !j.join ? "Go to my ticket" : "Join Discord"}</a><button class="btn sea" id="cl">Close</button></div>`; $("#cl").onclick = () => d.close(); d.showModal(); if (r.ok) fx(523, 659, 784);
  } catch { err("Can't check your order right now. Try again in a minute."); }
  finally { b.disabled = false; b.textContent = was; }
}
const okName = n => /^[A-Za-z0-9_.]{3,17}$/.test(n);
const nameField = `<label for="ign">Your in-game name</label><input type="text" id="ign" maxlength="17" placeholder="Steve123" autocomplete="off">`;
const getName = () => { const v = $("#ign").value.trim(); if (!okName(v)) { $("#err").textContent = "Type your Minecraft name first (3 to 16 letters, numbers or _)."; $("#ign").focus(); fx(160, 120); return; } mem.set("ign", v); return v; };
const stockTxt = i => !i.stock ? `Usually ${money(i.price)} each` : "each, " + (i.stock === true ? "in stock" : i.stock.toLocaleString("en-US") + " in stock") + (i.min > 1 ? `, buy ${money(i.min)} or more` : "");
const card = (i, n, tag) => `<${tag} class="card${i.stock ? "" : " out"}" data-i="${n}" ${tag === "a" ? 'href="#/spawners"' : 'aria-pressed="false"'}><canvas data-look="${esc(i.look)}" data-color="${esc(i.color)}" data-mob="${esc(i.mob || "")}"></canvas><div><b>${esc(i.name)}</b><span class="price">${i.stock ? money(i.price) : "Sold out"}</span><span class="small muted">${stockTxt(i)}</span></div></${tag}>`;
const drawAll = r => $$("canvas[data-look]", r).forEach(c => ART.block(c, c.dataset.look, c.dataset.color, ART.winter, c.dataset.mob));
const top_ = (t, p) => `<div class="top"><h1>${t}</h1><p>${p}</p></div>`;

/* ---------- verses (King James Version) ---------- */
const V = [["This is the day which the LORD hath made; we will rejoice and be glad in it.", "Psalm 118:24"], ["I can do all things through Christ which strengtheneth me.", "Philippians 4:13"], ["The LORD is my shepherd; I shall not want.", "Psalm 23:1"], ["Trust in the LORD with all thine heart; and lean not unto thine own understanding.", "Proverbs 3:5"], ["Blessed are the peacemakers: for they shall be called the children of God.", "Matthew 5:9"], ["A friend loveth at all times, and a brother is born for adversity.", "Proverbs 17:17"], ["God is our refuge and strength, a very present help in trouble.", "Psalm 46:1"], ["Let all your things be done with charity.", "1 Corinthians 16:14"], ["Be not overcome of evil, but overcome evil with good.", "Romans 12:21"]];

/* ---------- pages ---------- */
const pages = {
  "": ["Home", "home", () => {
    const v = V[Math.floor((now - now.getTimezoneOffset() * 6e4) / 864e5) % V.length], give = S.giveaways.filter(g => new Date(g.ends) > Date.now());
    return `<div class="hero"><h1>${headline}</h1><p>Tell us what you want and a Swexty builder makes it for you. We sell spawners too.</p><div class="row"><a class="btn" href="#/bases">Order a base</a><a class="btn sea" href="#/spawners">Buy spawners</a></div></div>
    ${S.showVerse ? `<section class="blk verse" style="margin-top:48px"><h2>Verse of the day</h2><q>${v[0]}</q><div class="row between small" style="margin:0"><b>${v[1]} (KJV)</b><span>${now.toLocaleDateString("en-US", { month: "long", day: "numeric" })}</span></div></section>` : ""}
    <section class="blk"><div class="row between"><div><h2>Spawners in the shop</h2><p class="muted">You pay with in-game money.</p></div><a class="btn sea" href="#/spawners">Go to the shop</a></div><div class="grid">${S.items.map((i, n) => card(i, n, "a")).join("")}</div></section>
    <section class="blk panel"><h2>Get a base built</h2><ol class="steps"><li>Describe your base, or tell us about your schematic.</li><li>A builder takes your ticket and agrees on a price with you.</li><li>Chat with them while they build.</li></ol><a class="btn" href="#/bases">Order a base</a></section>
    <section class="blk"><div class="row between"><h2>Giveaways</h2><div class="row"><a class="btn" href="#/claim">I won, claim my prize</a><a class="btn sea" href="#/wheel">Go to the wheel</a></div></div>${give.length ? `<div class="grid">${give.map(g => `<div class="panel"><h3>${esc(g.prize)}</h3><p class="muted">${g.winners} winner${g.winners > 1 ? "s" : ""}<br>Ends ${new Date(g.ends).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}</p></div>`).join("")}</div>` : `<div class="panel muted">No giveaways right now. Check back soon.</div>`}</section>`;
  }],
  spawners: ["Spawners", "spawners", () => top_("Spawner shop", "Pick what you want and we open a ticket for you. Staff meet you in-game to trade.") + shop(S.items), () => wireShop(S.items)],
  bases: ["Bases", "bases", () => top_("Order a base", "A builder talks about the price with you before they start.") + `<div class="tabs"><button data-t="0" aria-pressed="true">Custom build</button><button data-t="1" aria-pressed="false">I have a schematic</button></div>
    <div class="cols" style="margin-top:0"><div class="panel"><div id="t0"><label for="what" style="margin-top:0">What do you want built?</label><textarea id="what" maxlength="1200" placeholder="Size, style, rooms, farms... Say as much as you can."></textarea></div><div id="t1" hidden><label for="sch" style="margin-top:0">What is your schematic?</label><textarea id="sch" maxlength="1200" placeholder="Name, size, and a link if you have one. Attach the .schem or .litematic file when you send your ticket."></textarea></div>
    <label for="style">Style</label><select id="style"><option>Builder's choice<option>Modern<option>Medieval<option>Underground vault<option>Beach house<option>Sky base<option>Ocean base</select><label for="dig">Do you need the spot dug out?</label><select id="dig"><option>No, it's already clear<option>Yes, dig it out for me</select><p class="small muted">Got pictures? Attach them when you send your ticket.</p></div>
    <div class="side"><div class="panel">${nameField}<label for="cash">How much money do you have?</label><input type="text" id="cash" maxlength="20" placeholder="500m or 2b"><p class="err" id="err" role="alert">${S.ordersOpen ? "" : "We're not taking base orders right now. Try again later."}</p><button class="btn wide" id="go" ${S.ordersOpen ? "" : "disabled"}>${goText()}</button></div></div></div>`, () => {
      let tab = 0; $("#ign").value = mem.get("ign", "");
      $$(".tabs button").forEach(b => b.onclick = () => { tab = +b.dataset.t; $$(".tabs button").forEach(x => x.setAttribute("aria-pressed", x === b)); $("#t0").hidden = tab; $("#t1").hidden = !tab; fx(400); });
      $("#go").onclick = () => { const w = $(tab ? "#sch" : "#what"); if (!w.value.trim()) { $("#err").textContent = "Tell us about the build first."; w.focus(); return; } const n = getName(); if (!n) return; if (!$("#cash").value.trim()) { $("#err").textContent = "Tell us your budget."; $("#cash").focus(); return; } $("#err").textContent = ""; submit({ kind: "base", ign: n, type: tab ? "Schematic" : "Custom build", build: w.value.trim(), style: $("#style").value, dig: $("#dig").value, budget: $("#cash").value.trim() }, "Base order", ["Name: " + n, "Type: " + (tab ? "Schematic" : "Custom build"), "Build: " + w.value.trim(), "Style: " + $("#style").value, "Dig out: " + $("#dig").value, "Budget: " + $("#cash").value.trim()], "Never pay before a builder answers."); };
    }],
  wheel: ["Wheel", "wheel", () => top_("Wheel", "Add everyone's Minecraft name, set the prize and spin. Great for stream giveaways.") + `<div class="cols"><div class="wheelbox"><div class="pin"></div><canvas id="wh" width="1000" height="1000"></canvas></div><div class="side"><div class="panel"><label for="prize">Prize</label><input type="text" id="prize" maxlength="60" placeholder="10 Skeleton Spawners"><label for="wn">Add names</label><input type="text" id="wn" placeholder="Steve123, Alex_99"><p class="small muted">Split names with commas, then press Enter.</p><div class="row"><button class="btn sea" id="add">Add</button><button class="btn" id="spin">Spin</button></div><p class="err" id="err" role="alert"></p></div><div class="panel"><h3 id="cnt"></h3><ul class="names" id="list"></ul><button class="btn sea" id="clr">Clear all</button></div></div></div>`, wheel],
  claim: ["Claim", "claim", () => top_("Claim a prize", "Won a giveaway? Fill this in and we open a ticket so staff can give you your prize.") + `<div class="cols"><div class="panel"><label for="cign">Your in-game name</label><input type="text" id="cign" maxlength="17" placeholder="Steve123" autocomplete="off"><label for="cpz">What did you win?</label><input type="text" id="cpz" maxlength="80" placeholder="10 Skeleton Spawners" list="pzs"><datalist id="pzs">${S.giveaways.map(g => `<option value="${esc(g.prize)}">`).join("")}</datalist><label for="cwh">Where did you win it?</label><select id="cwh"><option>Discord giveaway<option>Wheel<option>Live stream<option>In-game<option>Somewhere else</select><label for="cdc">Your Discord name</label><input type="text" id="cdc" maxlength="40" placeholder="steve123" autocomplete="off"><p class="err" id="err" role="alert"></p><button class="btn wide" id="go">Claim my prize</button></div><div class="side"><div class="panel"><h2>How it works</h2><ol class="steps"><li>Fill in the form.</li><li>Log in with Discord. Your ticket opens by itself.</li><li>Staff check that you won and meet you in-game.</li></ol><p class="small muted">A screenshot of your win makes it faster. Prizes are free, so never pay anyone to claim one.</p></div></div></div>`, () => {
      let won = {}; try { won = JSON.parse(ses.get("won")) || {}; } catch {} ses.set("won", null);
      $("#cign").value = won.ign || mem.get("ign", ""); if (won.ign) { $("#cpz").value = won.prize || ""; $("#cwh").value = "Wheel"; }
      $("#go").onclick = () => { const bad = (id, m) => { $("#err").textContent = m; $(id).focus(); fx(160, 120); }, n = $("#cign").value.trim(), p = $("#cpz").value.trim(), d = $("#cdc").value.trim(); if (!okName(n)) return bad("#cign", "Type your Minecraft name first (3 to 16 letters, numbers or _)."); if (!p) return bad("#cpz", "Tell us what you won."); if (!d) return bad("#cdc", "Type your Discord name so we can check you won."); $("#err").textContent = ""; submit({ kind: "claim", ign: n, prize: p, from: $("#cwh").value }, "Giveaway claim", ["Name: " + n, "Discord: " + d, "Prize: " + p, "Won from: " + $("#cwh").value], "Staff will check that you won before giving the prize.", S.claimChannel || S.ticketChannel, "Claim"); };
    }],
  settings: ["Settings", "settings", () => top_("Settings", "Pick what the website sounds like for you.") + `<div class="cols"><div class="panel"><h2>Music</h2><label class="opt"><input type="checkbox" id="mon" ${set.on ? "checked" : ""}>Play music</label><label for="mv">Music volume</label><input type="range" id="mv" value="${set.vol}"><p class="lab">Song</p>${[["calm", "Calm shore (never the same twice)"], ["jingle", "Jingle Bells"]].map(s => `<label class="opt"><input type="radio" name="song" value="${s[0]}" ${set.song === s[0] ? "checked" : ""}>${s[1]}</label>`).join("")}</div><div class="side"><div class="panel"><h2>Sound effects</h2><label class="opt"><input type="checkbox" id="fxon" ${set.fx ? "checked" : ""}>Play effects</label><label for="fv">Effects volume</label><input type="range" id="fv" value="${set.fxvol}"><p class="small muted">Your settings are saved on this device.</p></div></div></div>`, () => {
      $("#mon").onchange = e => { set.on = e.target.checked; saveS(); play(); }; $("#mv").oninput = e => { set.vol = +e.target.value; if (mg) mg.gain.value = set.vol / 100; saveS(); };
      $$("[name=song]").forEach(r => r.onchange = () => { set.song = r.value; step = 0; saveS(); play(); }); $("#fxon").onchange = e => { set.fx = e.target.checked; saveS(); fx(600, 800); }; $("#fv").onchange = e => { set.fxvol = +e.target.value; saveS(); fx(600, 800); };
    }]
};

/* ---------- live stock ---------- */
async function liveStock() {
  if (!BOT || document.hidden || !S.items.some(i => i.live) || !$(".card")) return;
  try {
    const r = await fetch(BOT + "/stock"); if (!r.ok) return; const d = await r.json();
    S.items.forEach((i, n) => { const v = d[i.live]; if (!i.live || !Number.isFinite(v) || v === i.stock) return; i.stock = v; const c = $(`.card[data-i="${n}"]`); if (!c) return; c.classList.toggle("out", !v); $(".price", c).textContent = v ? money(i.price) : "Sold out"; $(".small", c).textContent = stockTxt(i); $("#qty")?.dispatchEvent(new Event("input")); });
  } catch {}
}
setInterval(liveStock, 15000); addEventListener("hashchange", () => setTimeout(liveStock)); document.addEventListener("visibilitychange", liveStock);

/* ---------- shop ---------- */
const shop = items => `<div class="cols"><div class="grid">${items.map((i, n) => card(i, n, "button")).join("")}</div><div class="side"><div class="panel"><h2 id="pn"></h2>${nameField}<label for="qty">How many?</label><input type="number" id="qty" min="1" step="1" value="1"><div class="sum"><span id="ln"></span><span id="lp"></span></div><div class="sum"><span>You pay</span><span class="price" id="tot"></span></div><p class="err" id="err" role="alert"></p><button class="btn wide" id="go">Make my ticket</button><p class="small muted">Only pay in-game, when staff are there.</p></div></div></div>`;
function wireShop(items) {
  let cur = Math.max(0, items.findIndex(i => i.stock)); const q = $("#qty"); $("#ign").value = mem.get("ign", "");
  const up = () => { const i = items[cur], n = Math.max(0, Math.floor(+q.value || 0)); $("#pn").textContent = i.name; $("#ln").textContent = `${n.toLocaleString("en-US")} × ${i.name}`; $("#lp").textContent = money(i.price); $("#tot").textContent = money(i.price * n); $("#go").disabled = !i.stock; $("#go").textContent = i.stock ? goText() : "Sold out"; $$(".card").forEach(c => c.setAttribute("aria-pressed", +c.dataset.i === cur)); };
  $$(".card").forEach(c => c.onclick = () => { cur = +c.dataset.i; q.value = items[cur].min || 1; $("#err").textContent = ""; up(); fx(440, 560); if (innerWidth < 861) $(".side").scrollIntoView({ behavior: ART.still ? "auto" : "smooth" }); }); q.oninput = up;
  $("#go").onclick = () => { const i = items[cur], n = Math.floor(+q.value || 0), min = i.min || 1; if (n < min) { $("#err").textContent = `The smallest order is ${min}.`; return; } if (i.stock !== true && n > i.stock) { $("#err").textContent = `We only have ${i.stock.toLocaleString("en-US")}.`; return; } const u = getName(); if (!u) return; $("#err").textContent = ""; submit({ kind: "shop", ign: u, item: i.name, qty: n }, "Store purchase", ["Name: " + u, `Item: ${n.toLocaleString("en-US")} x ${i.name}`, "Total: " + money(i.price * n)], "Never pay before staff answer."); };
  up();
}

/* ---------- wheel ---------- */
function wheel() {
  let names = mem.get("names", []), a = 0, busy = false; const c = $("#wh"), g = c.getContext("2d"), col = ["#ff7a59", "#1d5368", "#ffd45e", "#12384a", "#2aa7b8"];
  const draw = () => {
    const n = names.length || 10, s = Math.PI * 2 / n; g.clearRect(0, 0, 1000, 1000); g.save(); g.translate(500, 500); g.fillStyle = "#06121c"; g.beginPath(); g.arc(0, 0, 496, 0, 7); g.fill(); g.rotate(a);
    for (let i = 0; i < n; i++) { const k = (i === n - 1 && i % 5 === 0 && n > 1) ? 2 : i % 5; g.fillStyle = col[k]; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 462, -Math.PI / 2 + i * s, -Math.PI / 2 + (i + 1) * s); g.fill(); g.strokeStyle = "#06121c"; g.lineWidth = 5; g.stroke(); if (names.length) { g.save(); g.rotate(-Math.PI / 2 + (i + .5) * s); g.fillStyle = k % 2 && k !== 4 && k ? "#eefaf7" : "#06121c"; g.font = `600 ${Math.min(38, 1500 / n + 8)}px Lex`; g.textAlign = "right"; g.textBaseline = "middle"; g.fillText(names[i], 440, 0, 330); g.restore(); } }
    for (let i = 0; i < 24; i++) { g.save(); g.rotate(i * Math.PI / 12); g.fillStyle = i % 2 ? "#ffd45e" : "#5fd7dc"; g.fillRect(-7, -488, 14, 14); g.restore(); } g.restore(); g.fillStyle = "#06121c"; g.fillRect(440, 440, 120, 120); g.imageSmoothingEnabled = false; const im = $(".brand img"); if (im.complete) g.drawImage(im, 450, 450, 100, 100);
  };
  const list = () => { mem.set("names", names); $("#cnt").textContent = names.length === 1 ? "1 person on the wheel" : names.length + " people on the wheel"; $("#list").innerHTML = names.map((n, i) => `<li>${esc(n)}<button data-i="${i}" aria-label="Remove ${esc(n)}">✕</button></li>`).join(""); $$("#list button").forEach(b => b.onclick = () => { if (busy) return; names.splice(+b.dataset.i, 1); list(); }); draw(); };
  const add = () => { if (busy) return; const bad = []; $("#wn").value.split(/[\s,]+/).filter(Boolean).forEach(n => { if (!okName(n)) bad.push(n); else if (names.length < 60 && !names.some(x => x.toLowerCase() === n.toLowerCase())) names.push(n); }); $("#wn").value = ""; $("#err").textContent = bad.length ? "Not a Minecraft name: " + bad.join(", ") : ""; list(); fx(500); };
  $("#add").onclick = add; $("#wn").onkeydown = e => { if (e.key === "Enter") add(); }; $("#clr").onclick = () => { if (!busy) { names = []; list(); } };
  $("#spin").onclick = () => {
    if (busy) return; if (names.length < 2) { $("#err").textContent = "Add at least 2 names."; return; } $("#err").textContent = ""; busy = true; $("#spin").disabled = true;
    const n = names.length, s = Math.PI * 2 / n, buf = new Uint32Array(1); crypto.getRandomValues(buf); const w = buf[0] % n, from = a % (Math.PI * 2), to = Math.PI * 2 * 7 - (w + .15 + Math.random() * .7) * s, t0 = performance.now(), dur = ART.still ? 1 : 5500; let tick = -1;
    const run = t => { if (!c.isConnected) return; const p = Math.min(1, Math.max(0, (t - t0) / dur)); a = from + (to - from) * (1 - (1 - p) ** 4); draw(); const k = a / s | 0; if (k !== tick) { tick = k; if (n < 20) fx(300); } if (p < 1) return requestAnimationFrame(run); busy = false; $("#spin").disabled = false; fx(523, 659, 784, 1046); const d = $("#dlg"), pz = $("#prize").value.trim(); d.innerHTML = `<h2>${esc(names[w])} wins!</h2><p>${pz ? "Prize: " + esc(pz) : "Nice spin."}</p><div class="row"><button class="btn" id="cw">Claim prize</button><button class="btn sea" id="cl">Close</button></div>`; $("#cl").onclick = () => d.close(); $("#cw").onclick = () => { ses.set("won", JSON.stringify({ ign: names[w], prize: pz })); location.hash = "#/claim"; }; d.showModal(); }; requestAnimationFrame(run);
  }; list(); document.fonts.ready.then(() => c.isConnected && draw());
}

/* ---------- router and boot ---------- */
function route() {
  const k = location.hash.replace(/^#\/?/, ""), p = Object.hasOwn(pages, k) ? pages[k] : pages[""], cur = Object.hasOwn(pages, k) ? k : ""; const home = document.body.classList.contains("home");
  document.body.classList.toggle("home", !cur); document.title = (cur ? p[0] + " | " : "") + S.name; if ($("#dlg").open) $("#dlg").close();
  $("#main").innerHTML = p[2](); drawAll($("#main")); p[3]?.(); $$("#dock a").forEach(a => a.dataset.k === cur ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")); scrollTo(0, 0); if (home !== !cur) ART.size();
}
$("#brandName").textContent = S.name; $("#foot").textContent = `${S.name}: ${S.ip}`; $("#music").append(ART.icon("note"));
Object.entries(pages).forEach(([k, p]) => { const a = document.createElement("a"); a.href = "#/" + k; a.dataset.k = k; a.append(ART.icon(p[1]), p[0]); $("#dock").append(a); });
$("#music").onclick = () => { set.on = !set.on; saveS(); play(); const m = $("#mon"); if (m) m.checked = set.on; };
if (S.discord) $("#join").href = S.discord; else $("#join").hidden = true;
if (set.on) addEventListener("pointerdown", () => { if (!ac) play(); }, { once: true });
addEventListener("hashchange", () => { route(); fx(360); }); const restore = landed(); saveS(); ART.start(); route(); restore?.(); liveStock();
