const S = window.SHOP, $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const mem = { get(k, d) { try { return JSON.parse(localStorage.getItem("swexty-shore-" + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem("swexty-shore-" + k, JSON.stringify(v)); } catch {} } };
const money = n => { for (const [v, s] of [[1e12, "t"], [1e9, "b"], [1e6, "m"], [1e3, "k"]]) if (n >= v) return +(n / v).toFixed(2) + s; return String(n); };
const now = new Date(), md = (now.getMonth() + 1) * 100 + now.getDate();
ART.winter = S.season === "winter" || (S.season === "auto" && (md >= 1201 || md <= 131));
ART.july = S.season === "july4" || (S.season === "auto" && md >= 701 && md <= 707);
document.documentElement.classList.toggle("winter", ART.winter); document.body.classList.toggle("july", ART.july); if (ART.july) $("meta[name=theme-color]").content = "#0b1033"; document.body.classList.toggle("winter", ART.winter);
const headline = ART.july ? "Get a new base for the 4th of July" : md >= 1227 || md <= 107 ? "Get a new base for New Year" : md >= 1201 ? "Get a new base for Christmas" : "Get a new base on the shore";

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
const goText = () => "Make my ticket";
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
  return () => { if (!d) return; if (d.card) $(`.card[data-i="${+d.card}"]`)?.click(); if (d.tab) $(`.tabs [data-t="${+d.tab}"]`)?.click(); (d.v || []).forEach(([i, v]) => { const e = document.getElementById(i); if (e) { e.value = v; e.dispatchEvent(new Event("input")); } }); scrollTo(0, 0); if (ok) toast(location.hash.startsWith("#/tickets") ? "Logged in." : "Logged in. Press the button again to make your ticket."); };
}
async function submit(order, ...copyArgs) {
  if (!BOT) return ticket(...copyArgs);
  const b = $("#go"), was = b.textContent, err = m => { const e = $("#err"); if (e) e.textContent = m; fx(160, 120); };
  const post = async (p, h = {}) => { const r = await fetch(BOT + p, { method: "POST", headers: { "Content-Type": "application/json", ...h }, body: JSON.stringify(order) }); return [r, await r.json()]; };
  b.disabled = true; b.textContent = "Checking ShoreSMP...";
  try {
    const [c, ck] = await post("/check"); if (!c.ok) return err(ck.error || "That didn't work. Try again.");
    if (!ck.tickets && !ck.web) return err("Tickets are being set up right now. Try again soon.");
    if (!mem.get("login", "")) return login();
    b.textContent = "Making your ticket...";
    const [r, j] = await post("/ticket", { Authorization: "Bearer " + mem.get("login", "") });
    if (j.login) { mem.set("login", ""); return login(); }
    if (r.ok && j.id) { location.hash = "#/tickets/" + j.id; toast("Your ticket is open. Staff will answer here."); fx(523, 659, 784); return; }
    if (j.id) { err(j.error); $("#err").insertAdjacentHTML("beforeend", ` <a href="#/tickets/${+j.id}">See my ticket</a>`); return; }
    if (!r.ok && !j.join && !j.url) return err(j.error || "That didn't work. Try again.");
    const d = $("#dlg"), url = j.join ? S.discord : j.url; d.innerHTML = `<h2>${r.ok ? "Your ticket is open!" : j.join ? "Join our Discord first" : "You have open tickets"}</h2><p>${r.ok ? "Staff will answer you there. Stay online on ShoreSMP." : esc(j.error)}</p><div class="row"><a class="btn" href="${esc(url)}" target="_blank" rel="noopener">${r.ok || !j.join ? "Go to my ticket" : "Join Discord"}</a><button class="btn sea" id="cl">Close</button></div>`; $("#cl").onclick = () => d.close(); d.showModal(); if (r.ok) fx(523, 659, 784);
  } catch { err("Can't check your order right now. Try again in a minute."); }
  finally { b.disabled = false; b.textContent = was; }
}
const okName = n => /^[A-Za-z0-9_.]{3,17}$/.test(n);
const nameField = `<label for="ign">Your in-game name</label><input type="text" id="ign" maxlength="17" placeholder="Steve123" autocomplete="off">`;
const getName = () => { const v = $("#ign").value.trim(); if (!okName(v)) { $("#err").textContent = "Type your Minecraft name first (3 to 16 letters, numbers or _)."; $("#ign").focus(); fx(160, 120); return; } mem.set("ign", v); return v; };
const stockTxt = i => !i.stock ? `Usually ${money(i.price)} each` : "each, " + (i.stock === true ? "in stock" : i.stock.toLocaleString("en-US") + " in stock") + (i.min > 1 ? `, buy ${money(i.min)} or more` : "");
const PIC = { reindeer: "reindeer", snowman: "snowman", skeleton: "skeleton", enderman: "ender", ice: "ice", amethyst: "amethyst", crystal: "amethyst", sparkle: "crystal", gilded: "gilded", netherite: "nether", debris: "debris", ingot: "ingot", apple: "apple" };
const where = i => i.shop === "blocks" ? "blocks" : "spawners", pic = i => `img/${PIC[i.mob] || PIC[i.look] || "ice"}.webp`;
const card = (i, n, tag) => `<${tag} class="card${i.stock ? "" : " out"}" style="--glow:${esc(i.color)}" data-i="${n}" ${tag === "a" ? `href="#/${where(i)}/${n}"` : 'aria-pressed="false"'}><img src="${pic(i)}" alt="" width="480" height="480" loading="lazy"><div><b>${esc(i.name)}</b><span class="price">${i.stock ? money(i.price) : "Sold out"}</span><span class="small muted">${stockTxt(i)}</span></div></${tag}>`;
const top_ = (t, p) => `<div class="top"><h1>${t}</h1><p>${p}</p></div>`;

/* ---------- verses (King James Version) ---------- */
const V = [["This is the day which the LORD hath made; we will rejoice and be glad in it.", "Psalm 118:24"], ["I can do all things through Christ which strengtheneth me.", "Philippians 4:13"], ["The LORD is my shepherd; I shall not want.", "Psalm 23:1"], ["Trust in the LORD with all thine heart; and lean not unto thine own understanding.", "Proverbs 3:5"], ["Blessed are the peacemakers: for they shall be called the children of God.", "Matthew 5:9"], ["A friend loveth at all times, and a brother is born for adversity.", "Proverbs 17:17"], ["God is our refuge and strength, a very present help in trouble.", "Psalm 46:1"], ["Let all your things be done with charity.", "1 Corinthians 16:14"], ["Be not overcome of evil, but overcome evil with good.", "Romans 12:21"]];

const order = items => items.map((i, n) => [i, n]).sort((a, b) => !a[0].stock - !b[0].stock || b[0].price - a[0].price); // best things first, sold out last

const shelf = (t, p, k, n, cls) => { const l = order(S.items).filter(([i]) => where(i) === k && i.stock).slice(0, n); return l.length ? `<section class="blk"><div class="row between"><div><h2>${t}</h2><p class="muted">${p}</p></div><a class="btn sea" href="#/${k}">See all</a></div><div class="grid ${cls}">${l.map(([i, n]) => card(i, n, "a")).join("")}</div></section>` : ""; };

/* ---------- pages ---------- */
const pages = {
  "": ["Home", "home", () => {
    const v = V[Math.floor((now - now.getTimezoneOffset() * 6e4) / 864e5) % V.length], give = S.giveaways.filter(g => new Date(g.ends) > Date.now());
    return `<div class="hero"><h1>${headline}</h1><p>Tell us what you want and a Swexty builder makes it for you. We sell spawners, gens and rare blocks too.</p><div class="row"><a class="btn" href="#/bases">Order a base</a><a class="btn sea" href="#/spawners">Buy spawners</a></div></div>
    ${shelf("Spawners and gens", "You pay with in-game money.", "spawners", 5, "show")}
    ${shelf("Block market", "Rare blocks and items, traded in-game.", "blocks", 5, "row5")}
    <section class="blk"><div class="build"><img src="img/base.webp" alt="A modern blocky house with a pool at sunset" loading="lazy" width="1600" height="900"><div class="say"><h2>We build your dream base</h2></div><ol class="trail"><li><img src="img/icon_tickets.webp" alt=""><h3>Tell us your idea</h3><p>Fill in the form, then add pictures or a schematic to your ticket.</p></li><li><img src="img/icon_bases.webp" alt=""><h3>Agree on a price</h3><p>A builder answers in your ticket. Nothing starts until you say yes.</p></li><li><img src="img/icon_home.webp" alt=""><h3>Move in</h3><p>Chat with your builder while they work, then get your base.</p></li></ol></div><div class="row" style="margin-top:22px"><a class="btn" href="#/bases">Order a base</a></div></section>
    ${S.showVerse ? `<section class="blk verse"><h2>Verse of the day</h2><q>${v[0]}</q><div class="row between small" style="margin:0"><b>${v[1]} (KJV)</b><span>${now.toLocaleDateString("en-US", { month: "long", day: "numeric" })}</span></div></section>` : ""}
    <section class="blk"><div class="row between"><h2>Giveaways</h2><div class="row"><a class="btn" href="#/claim">I won, claim my prize</a><a class="btn sea" href="#/wheel">Go to the wheel</a></div></div>${give.length ? `<div class="grid">${give.map(g => `<div class="panel"><h3>${esc(g.prize)}</h3><p class="muted">${g.winners} winner${g.winners > 1 ? "s" : ""}<br>Ends ${new Date(g.ends).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}</p></div>`).join("")}</div>` : `<div class="panel muted">No giveaways right now. Check back soon.</div>`}</section>
    <section class="blk"><h2>Good to know</h2><div class="faq">${[["How do I pay?", "With in-game money on ShoreSMP. Only pay when staff are there and have answered in your ticket."], ["Who can see my ticket?", "You and our staff. Nobody else can open it."], ["How do I know it's really staff?", "Real staff have a green Staff tag next to their name in your ticket. If someone messages you somewhere else, ask about it in your ticket first."], ["Can I send pictures and files?", "Yes, in your ticket. Files are scanned for viruses before anyone can download them."]].map(q => `<details><summary>${q[0]}</summary><p>${q[1]}</p></details>`).join("")}</div></section>`;
  }],
  spawners: ["Spawners", "spawners", () => top_("Spawner shop", "Pick what you want and we open a ticket for you. Staff meet you in-game to trade.") + shop(S.items, "spawners"), n => wireShop(S.items, n, "spawners")],
  blocks: ["Blocks", "blocks", () => top_("Block market", "Netherite, ancient debris, gilded blackstone and more. Staff meet you in-game to trade.") + shop(S.items, "blocks"), n => wireShop(S.items, n, "blocks")],
  bases: ["Bases", "bases", () => top_("Order a base", "A builder talks about the price with you before they start.") + `<div class="tabs"><button data-t="0" aria-pressed="true">Custom build</button><button data-t="1" aria-pressed="false">I have a schematic</button></div>
    <div class="cols" style="margin-top:0"><div class="panel"><div id="t0"><label for="what" style="margin-top:0">What do you want built?</label><textarea id="what" maxlength="1200" placeholder="Size, style, rooms, farms... Say as much as you can."></textarea></div><div id="t1" hidden><label for="sch" style="margin-top:0">What is your schematic?</label><textarea id="sch" maxlength="1200" placeholder="Name, size, and a link if you have one. You can add the file to your ticket after."></textarea></div>
    <label for="style">Style</label><select id="style"><option>Builder's choice<option>Modern<option>Medieval<option>Underground vault<option>Beach house<option>Sky base<option>Ocean base</select><label for="dig">Do you need the spot dug out?</label><select id="dig"><option>No, it's already clear<option>Yes, dig it out for me</select><p class="small muted">Got pictures or a schematic file? You can add them to your ticket right after you make it.</p></div>
    <div class="side"><div class="panel">${nameField}<label for="cash">How much money do you have?</label><input type="text" id="cash" maxlength="20" placeholder="500m or 2b"><p class="err" id="err" role="alert">${S.ordersOpen ? "" : "We're not taking base orders right now. Try again later."}</p><button class="btn wide" id="go" ${S.ordersOpen ? "" : "disabled"}>${goText()}</button></div></div></div>`, () => {
      let tab = 0; $("#ign").value = mem.get("ign", "");
      $$(".tabs button").forEach(b => b.onclick = () => { tab = +b.dataset.t; $$(".tabs button").forEach(x => x.setAttribute("aria-pressed", x === b)); $("#t0").hidden = tab; $("#t1").hidden = !tab; fx(400); });
      $("#go").onclick = () => { const w = $(tab ? "#sch" : "#what"); if (!w.value.trim()) { $("#err").textContent = "Tell us about the build first."; w.focus(); return; } const n = getName(); if (!n) return; if (!$("#cash").value.trim()) { $("#err").textContent = "Tell us your budget."; $("#cash").focus(); return; } $("#err").textContent = ""; submit({ kind: "base", ign: n, type: tab ? "Schematic" : "Custom build", build: w.value.trim(), style: $("#style").value, dig: $("#dig").value, budget: $("#cash").value.trim() }, "Base order", ["Name: " + n, "Type: " + (tab ? "Schematic" : "Custom build"), "Build: " + w.value.trim(), "Style: " + $("#style").value, "Dig out: " + $("#dig").value, "Budget: " + $("#cash").value.trim()], "Never pay before a builder answers."); };
    }],
  wheel: ["Wheel", "wheel", () => top_("Wheel", "Add everyone's Minecraft name, set the prize and spin. Great for stream giveaways.") + `<div class="cols"><div class="wheelbox"><div class="pin"></div><canvas id="wh" width="1000" height="1000"></canvas></div><div class="side"><div class="panel"><label for="prize">Prize</label><input type="text" id="prize" maxlength="60" placeholder="10 Skeleton Spawners"><label for="wn">Add names</label><input type="text" id="wn" placeholder="Steve123, Alex_99"><p class="small muted">Split names with commas, then press Enter.</p><div class="row"><button class="btn sea" id="add">Add</button><button class="btn" id="spin">Spin</button></div><p class="err" id="err" role="alert"></p></div><div class="panel"><h3 id="cnt"></h3><ul class="names" id="list"></ul><button class="btn sea" id="clr">Clear all</button></div></div></div>`, wheel],
  claim: ["Claim", "claim", () => top_("Claim a prize", "Won a giveaway? Fill this in and we open a ticket so staff can give you your prize.") + `<div class="cols"><div class="panel"><label for="cign">Your in-game name</label><input type="text" id="cign" maxlength="17" placeholder="Steve123" autocomplete="off"><label for="cpz">What did you win?</label><input type="text" id="cpz" maxlength="80" placeholder="10 Skeleton Spawners" list="pzs"><datalist id="pzs">${S.giveaways.map(g => `<option value="${esc(g.prize)}">`).join("")}</datalist><label for="cwh">Where did you win it?</label><select id="cwh"><option>Discord giveaway<option>Wheel<option>Live stream<option>In-game<option>Somewhere else</select><p class="err" id="err" role="alert"></p><button class="btn wide" id="go">Claim my prize</button></div><div class="side"><div class="panel"><h2>How it works</h2><ol class="steps"><li>Fill in the form.</li><li>Log in with Discord, then make your ticket.</li><li>Staff check that you won and meet you in-game.</li></ol><p class="small muted">Add a screenshot of your win to your ticket to make it faster. Prizes are free, so never pay anyone to claim one.</p></div></div></div>`, () => {
      let won = {}; try { won = JSON.parse(ses.get("won")) || {}; } catch {} ses.set("won", null);
      $("#cign").value = won.ign || mem.get("ign", ""); if (won.ign) { $("#cpz").value = won.prize || ""; $("#cwh").value = "Wheel"; }
      $("#go").onclick = () => { const bad = (id, m) => { $("#err").textContent = m; $(id).focus(); fx(160, 120); }, n = $("#cign").value.trim(), p = $("#cpz").value.trim(); if (!okName(n)) return bad("#cign", "Type your Minecraft name first (3 to 16 letters, numbers or _)."); if (!p) return bad("#cpz", "Tell us what you won."); $("#err").textContent = ""; submit({ kind: "claim", ign: n, prize: p, from: $("#cwh").value }, "Giveaway claim", ["Name: " + n, "Prize: " + p, "Won from: " + $("#cwh").value], "Staff will check that you won before giving the prize.", S.claimChannel || S.ticketChannel, "Claim"); };
    }],
  tickets: ["Tickets", "tickets", () => `<div id="tk"></div>`, tickets],
  settings: ["Settings", "settings", () => top_("Settings", "Pick what the website sounds like for you.") + `<div class="cols"><div class="panel"><h2>Music</h2><label class="opt"><input type="checkbox" id="mon" ${set.on ? "checked" : ""}>Play music</label><label for="mv">Music volume</label><input type="range" id="mv" value="${set.vol}"><p class="lab">Song</p>${[["calm", "Calm shore (never the same twice)"], ["jingle", "Jingle Bells"]].map(s => `<label class="opt"><input type="radio" name="song" value="${s[0]}" ${set.song === s[0] ? "checked" : ""}>${s[1]}</label>`).join("")}</div><div class="side"><div class="panel"><h2>Spotify</h2><p class="small muted">Play your own music while you shop. In Spotify, press Share on a playlist, album or song, then Copy link.</p><label for="spl">Spotify link</label><input type="text" id="spl" placeholder="https://open.spotify.com/playlist/..." autocomplete="off"><p class="err" id="sperr" role="alert"></p><div class="row"><button class="btn" id="spgo">Play it here</button><button class="btn sea" id="spoff">Take it off</button></div><p class="small muted">You may only hear short clips until you <a href="https://accounts.spotify.com/login" target="_blank" rel="noopener">log in to Spotify</a> in this browser. Log in, then press Play it here again.</p></div><div class="panel"><h2>Sound effects</h2><label class="opt"><input type="checkbox" id="fxon" ${set.fx ? "checked" : ""}>Play effects</label><label for="fv">Effects volume</label><input type="range" id="fv" value="${set.fxvol}"><p class="small muted">Your settings are saved on this device.</p></div></div></div>`, () => {
      const cur = mem.get("spotify", ""); $("#spl").value = cur ? "https://open.spotify.com/" + cur : ""; $("#spoff").hidden = !cur;
      $("#spgo").onclick = () => { const p = spotPath($("#spl").value); if (!p) { $("#sperr").textContent = "That's not a Spotify link. It should start with https://open.spotify.com/"; $("#spl").focus(); return fx(160, 120); } $("#sperr").textContent = ""; mem.set("spotify", p); $("#spoff").hidden = false; spotify(true); toast("Spotify is on. Press play in the player."); };
      $("#spoff").onclick = () => { mem.set("spotify", ""); spotify(); $("#spl").value = ""; $("#spoff").hidden = true; toast("Spotify is off."); };
      $("#mon").onchange = e => { set.on = e.target.checked; saveS(); play(); }; $("#mv").oninput = e => { set.vol = +e.target.value; if (mg) mg.gain.value = set.vol / 100; saveS(); };
      $$("[name=song]").forEach(r => r.onchange = () => { set.song = r.value; step = 0; saveS(); play(); }); $("#fxon").onchange = e => { set.fx = e.target.checked; saveS(); fx(600, 800); }; $("#fv").onchange = e => { set.fxvol = +e.target.value; saveS(); fx(600, 800); };
    }]
};

/* ---------- Spotify: their own player in a frame, so the site never sees anyone's account ---------- */
const spotPath = v => { const m = String(v).trim().match(/^(?:https?:\/\/)?open\.spotify\.com\/(?:intl-[a-z-]+\/)?(?:embed\/)?(playlist|album|track|artist|show|episode)\/([A-Za-z0-9]{22})(?![A-Za-z0-9])/) || String(v).trim().match(/^spotify:(playlist|album|track|artist|show|episode):([A-Za-z0-9]{22})$/); return m ? m[1] + "/" + m[2] : ""; };
function spotify(open = mem.get("spotopen", innerWidth > 700)) {
  const p = spotPath("https://open.spotify.com/" + mem.get("spotify", "")), b = $("#spot"); b.hidden = !p; document.body.classList.toggle("spotting", !!p); if (!p) { b.innerHTML = ""; return; }
  if (set.on) { set.on = false; saveS(); play(); const m = $("#mon"); if (m) m.checked = false; }
  b.innerHTML = `<button class="btn sea" id="spt"></button><iframe title="Spotify player" src="https://open.spotify.com/embed/${p}?theme=0" height="86" allow="autoplay; clipboard-write; encrypted-media; fullscreen" loading="lazy"></iframe>`;
  const show = o => { b.classList.toggle("shut", !o); $("#spt").textContent = o ? "Hide Spotify" : "Show Spotify"; $("#spt").setAttribute("aria-expanded", o); mem.set("spotopen", o); }; $("#spt").onclick = () => show(b.classList.contains("shut")); show(open);
}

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
const shop = (items, k) => `<div class="tabs pick" role="group" aria-label="Show">${(k === "blocks" ? [[0, "Everything"], [3, "In stock"]] : [[0, "Everything"], [1, "Spawners"], [2, "Gens"], [3, "In stock"]]).map(([i, n]) => `<button data-f="${i}" aria-pressed="${!i}">${n}</button>`).join("")}</div><div class="cols"><div class="grid">${order(items).filter(([i]) => where(i) === k).map(([i, n]) => card(i, n, "button")).join("")}</div><div class="side"><div class="panel"><h2 id="pn"></h2>${nameField}<label for="qty">How many?</label><input type="number" id="qty" min="1" step="1" value="1"><div class="quick">${["1", "16", "64", "Max"].map(n => `<button class="btn sea" data-q="${n}">${n}</button>`).join("")}</div><div class="sum"><span id="ln"></span><span id="lp"></span></div><div class="sum"><span>You pay</span><span class="price" id="tot"></span></div><p class="err" id="err" role="alert"></p><button class="btn wide" id="go">Make my ticket</button><p class="small muted">Only pay in-game, when staff are there.</p></div></div></div>`;
function wireShop(items, pre, k) {
  const mine = order(items).filter(([i]) => where(i) === k); if (!mine.length) return; let cur = (mine.find(([, n]) => String(n) === pre) || mine[0])[1]; const q = $("#qty"); $("#ign").value = mem.get("ign", "");
  const up = () => { const i = items[cur], n = Math.max(0, Math.floor(+q.value || 0)); $("#pn").textContent = i.name; $("#ln").textContent = `${n.toLocaleString("en-US")} × ${i.name}`; $("#lp").textContent = money(i.price); $("#tot").textContent = money(i.price * n); $("#go").disabled = !i.stock; $("#go").textContent = i.stock ? goText() : "Sold out"; $$(".card").forEach(c => c.setAttribute("aria-pressed", +c.dataset.i === cur)); };
  $$(".card").forEach(c => c.onclick = () => { cur = +c.dataset.i; q.value = items[cur].min || 1; $("#err").textContent = ""; up(); fx(440, 560); if (innerWidth < 861) $(".side").scrollIntoView({ behavior: ART.still ? "auto" : "smooth" }); }); q.oninput = up;
  $$("[data-q]").forEach(b => b.onclick = () => { const i = items[cur]; q.value = b.dataset.q === "Max" ? (i.stock === true ? 64 : Math.max(1, i.stock || 1)) : b.dataset.q; up(); fx(500); });
  $$("[data-f]").forEach(b => b.onclick = () => { const f = +b.dataset.f; $$("[data-f]").forEach(x => x.setAttribute("aria-pressed", x === b)); $$(".card").forEach(c => { const i = items[+c.dataset.i]; c.hidden = f === 1 ? i.look !== "cage" : f === 2 ? !/gen$/i.test(i.name) : f === 3 ? !i.stock : false; }); fx(400); });
  $("#go").onclick = () => { const i = items[cur], n = Math.floor(+q.value || 0), min = i.min || 1; if (n < min) { $("#err").textContent = `The smallest order is ${min}.`; return; } if (i.stock !== true && n > i.stock) { $("#err").textContent = `We only have ${i.stock.toLocaleString("en-US")}.`; return; } const u = getName(); if (!u) return; $("#err").textContent = ""; submit({ kind: "shop", ign: u, item: i.name, qty: n }, "Store purchase", ["Name: " + u, `Item: ${n.toLocaleString("en-US")} x ${i.name}`, "Total: " + money(i.price * n)], "Never pay before staff answer."); };
  up();
}

/* ---------- tickets: the worker decides who sees what, this only draws it ---------- */
let inbox = null, tkRun = 0;
async function api(path, body) {
  const r = await fetch(BOT + path, { method: body ? "POST" : "GET", headers: { Authorization: "Bearer " + mem.get("login", ""), ...(body ? { "Content-Type": "application/json" } : {}) }, body: body && JSON.stringify(body) }), j = await r.json();
  if (j.login) mem.set("login", ""); if (!r.ok) throw Object.assign(new Error(j.error || "That didn't work. Try again."), { said: true, login: j.login, status: r.status }); return j;
}
const ago = t => { const m = Math.max(0, (Date.now() - t) / 6e4); return m < 1 ? "just now" : m < 60 ? (m | 0) + " min ago" : m < 1440 ? (m / 60 | 0) + " hr ago" : new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric" }); };
const linked = s => s.split(/(https?:\/\/[^\s<>"']+)/).map((p, i) => i % 2 ? `<a href="${esc(p)}" target="_blank" rel="noopener noreferrer nofollow">${esc(p)}</a>` : esc(p)).join("");
const fresh = (t, staff) => t.open && (staff ? !t.answered : t.answered && t.updated > (mem.get("seen", {})[t.id] || 0)); // needs a look
const tag = (t, staff) => !t.open ? `<span class="tag">Closed</span>` : t.answered ? `<span class="tag ok">${staff ? "Answered" : "Staff answered"}</span>` : `<span class="tag wait">${staff ? "Needs an answer" : "Waiting for staff"}</span>`;
const gist = t => { const f = Object.fromEntries(t.fields); return f.Item || f.Prize || [f.Type, f.Budget].filter(Boolean).join(", "); };
function badge() {
  const a = $('#dock a[data-k="tickets"]'), n = inbox ? inbox.tickets.filter(t => fresh(t, inbox.me.staff)).length : 0; let b = $(".dot", a);
  if (!n) return b?.remove(); if (!b) { b = document.createElement("span"); b.className = "dot"; a.append(b); } b.textContent = n; b.setAttribute("aria-label", n + " need a look");
}
const TABS = [["spawners", "Spawners"], ["gens", "Generators"], ["blocks", "Blocks"], ["bases", "Bases"], ["other", "Crystals and prizes"], ["closed", "Closed"]]; let tkTab = "";
const kindOf = t => { if (!t.open) return "closed"; if (t.title === "Base order") return "bases"; const i = Object.fromEntries(t.fields).Item || ""; if (S.items.some(x => x.shop === "blocks" && i.endsWith(" x " + x.name))) return "blocks"; return /spawner$/i.test(i) ? "spawners" : /gen(erator)?$/i.test(i) ? "gens" : "other"; };
async function loadInbox() { const was = inbox; inbox = await api("/tickets"); badge(); if (was && inbox.tickets.some(t => fresh(t, inbox.me.staff) && !(was.tickets.find(o => o.id === t.id)?.updated >= t.updated))) { fx(660, 880); toast(inbox.me.staff ? "New message in a ticket" : "Staff answered your ticket"); } return inbox; }
setInterval(() => { if (BOT && !document.hidden && mem.get("login", "") && !location.hash.startsWith("#/tickets")) loadInbox().catch(() => {}); }, 30000);

const sizeTxt = n => n < 1024 ? n + " B" : n < 1048576 ? (n / 1024 | 0) + " KB" : (n / 1048576).toFixed(1) + " MB", pics = new Map();
async function getFile(id, fid) { const r = await fetch(`${BOT}/tickets/${id}/files/${fid}`, { headers: { Authorization: "Bearer " + mem.get("login", "") } }); if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || "Couldn't get that file."); return URL.createObjectURL(await r.blob()); }
const saveAs = (url, name) => { const a = document.createElement("a"); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); };
function verdict(f, st) { // [style, words]
  const n = f.total, s = f.bad === 1 ? "1 scanner" : f.bad + " scanners", risk = f.risk === "program" ? " But this is a program, and a new RAT can hide from scanners. Don't run it unless you really trust them." : f.risk === "fake" ? " But it's named like a picture and it isn't one, so be careful." : f.risk === "archive" ? " Check what's inside before you open anything in it." : "";
  if (f.status === "wait" || f.status === "scan") return ["wait", "Checking for RATs and viruses. This can take a few minutes."];
  if (f.status === "clean") return [f.risk ? "wait" : "ok", st ? `No threats found. ${n} scanners checked it.${risk}` : "No threats found."];
  if (f.status === "warn") return ["bad", st ? `Careful. ${s} out of ${n} flagged this. Don't open it unless you're sure.` : "A virus scanner flagged this file."];
  if (f.status === "bad") return ["bad", st ? `Not safe. ${s} out of ${n} flagged this. The download is blocked.` : "Blocked. Virus scanners flagged this file."];
  return ["wait", "We couldn't check this file. Only open it if you trust who sent it."];
}
function fileBox(f, st) {
  if (f.gone) return `<p class="muted">${esc(f.name)} was deleted after 30 days.</p>`;
  if (f.image) return `<button class="pic" data-pic="${f.id}" aria-label="Open ${esc(f.name)}"><span class="small muted">Loading picture...</span></button><p class="small muted">${esc(f.name)}, ${sizeTxt(f.size)}</p>`;
  const [k, w] = verdict(f, st), busy = f.status === "wait" || f.status === "scan";
  return `<div class="file ${k}"><b>${esc(f.name)}</b><span class="small muted">${sizeTxt(f.size)}</span><p class="small">${w}</p><div class="row">${f.status === "bad" ? "" : `<button class="btn sea" data-dl="${f.id}" ${busy ? "disabled" : ""}>Download</button>`}${f.report ? `<a class="small" href="${esc(f.report)}" target="_blank" rel="noopener noreferrer">See the scan</a>` : ""}</div></div>`;
}

function tickets(arg) {
  const run = ++tkRun, id = /^\d+$/.test(arg || "") ? +arg : 0, box = $("#tk"), here = () => run === tkRun && box.isConnected;
  const gate = () => { inbox = null; badge(); box.innerHTML = `<div class="top"><h1>My tickets</h1><p>Log in with Discord to see your orders and talk to staff. Only you and our staff can see your tickets.</p><div class="row" style="margin-top:22px"><button class="btn" id="li">Log in with Discord</button></div></div>`; $("#li").onclick = login; };
  const fail = e => { if (!here()) return; if (e.login) return gate(); box.innerHTML = top_("My tickets", e.said ? esc(e.message) : "Tickets aren't switched on yet. Check back soon.") + `<div class="row" style="margin-top:22px">${id ? `<a class="btn" href="#/tickets">All my tickets</a>` : `<button class="btn" id="re">Try again</button>`}</div>`; if ($("#re")) $("#re").onclick = () => tickets(); };
  const every = (ms, fn) => { const k = setInterval(() => { if (!here()) return clearInterval(k); if (!document.hidden) fn(); }, ms); };
  if (!BOT || !mem.get("login", "")) return BOT ? gate() : fail({});
  box.innerHTML = top_(id ? "Ticket #" + id : "My tickets", "Loading...");
  id ? one() : all();

  async function all() {
    let d; try { d = await loadInbox(); } catch (e) { return fail(e); } if (!here()) return; const st = d.me.staff;
    box.innerHTML = top_(st ? "All tickets" : "My tickets", st ? "You're staff, so you can see and answer everyone's tickets." : "Only you and our staff can see these.") + `<div class="tabs pick tkt" role="group" aria-label="Show">${TABS.map(([k]) => `<button data-c="${k}"></button>`).join("")}</div><div class="cols"><div class="panel" id="tl"></div><div class="side"><div class="panel"><h2>Your account</h2><p>Logged in as <b>${esc(d.me.name)}</b>${st ? ` <span class="tag ok">Staff</span>` : ""}</p><p class="small muted">Discord ID: ${esc(d.me.id)}</p><div class="row"><button class="btn sea" id="ci">Copy my ID</button><button class="btn sea" id="lo">Log out</button></div></div></div></div>`;
    const draw = () => {
      const of = k => d.tickets.filter(t => kindOf(t) === k), closed = tkTab === "closed", rows = of(tkTab), word = TABS.find(x => x[0] === tkTab)[1].toLowerCase();
      TABS.forEach(([k, n]) => { const b = $(`[data-c="${k}"]`), l = of(k), w = l.filter(t => fresh(t, st)).length; b.hidden = k === "other" && !l.length && tkTab !== k; b.setAttribute("aria-pressed", k === tkTab); b.innerHTML = `${n} (${l.length})${w ? `<span class="dot" aria-label="${w} need a look">${w}</span>` : ""}`; });
      $("#tl").innerHTML = rows.length ? `<ul class="tlist">${rows.map(t => `<li><a href="#/tickets/${t.id}"${fresh(t, st) ? ' class="new"' : ""}><span><b>#${t.id} ${esc(t.title)}</b><span class="small">${esc(gist(t))}</span><span class="small muted">${esc(t.ign)}${st ? ` (Discord: ${esc(t.name)})` : ""}, ${ago(t.updated)}</span></span>${tag(t, st)}</a></li>`).join("")}</ul>` : closed ? `<p class="muted">No closed tickets.</p>` : `<h2>No open tickets for ${word}</h2><p class="muted">${st ? "New orders show up here by themselves." : "Order something and your ticket shows up here."}</p>${st ? "" : `<div class="row" style="margin-top:16px"><a class="btn" href="#/spawners">Buy spawners</a><a class="btn sea" href="#/bases">Order a base</a></div>`}`;
    };
    const some = TABS.map(x => x[0]).filter(k => k !== "closed" && d.tickets.some(t => kindOf(t) === k)); if (!tkTab || (tkTab !== "closed" && !some.includes(tkTab))) tkTab = some.find(k => d.tickets.some(t => kindOf(t) === k && fresh(t, st))) || some[0] || "spawners";
    $$(".tkt button").forEach(b => b.onclick = () => { tkTab = b.dataset.c; draw(); fx(400); }); $("#ci").onclick = async () => toast(await copy(d.me.id) ? "ID copied" : "Couldn't copy it."); $("#lo").onclick = () => { mem.set("login", ""); gate(); toast("Logged out."); };
    draw(); every(15000, async () => { try { const n = await loadInbox(); if (here()) { d = n; draw(); } } catch (e) { if (e.login) fail(e); } });
  }

  async function one() {
    let d, last = ""; try { d = await api("/tickets/" + id); } catch (e) { return fail(e); } if (!here()) return; const st = d.me.staff, t0 = d.ticket;
    box.innerHTML = `<div class="top"><p><a href="#/tickets">Back to ${st ? "all" : "my"} tickets</a></p><h1>${esc(t0.title)} #${id}</h1><p id="ts"></p></div><div class="cols"><div class="panel"><div id="chat" class="chat" role="log" aria-label="Messages" tabindex="0"></div><div id="say"><label for="msg">Your message</label><textarea id="msg" maxlength="1000" placeholder="Type a message. Enter sends it."></textarea><p class="err" id="err" role="alert"></p><div class="row"><button class="btn" id="send">Send</button><button class="btn sea" id="att" hidden>Add pictures or files</button><input type="file" id="fi" multiple hidden></div><p class="small muted" id="fnote" hidden>Up to 20 MB each, deleted after 30 days. Files are checked by VirusTotal, which keeps a copy, so don't send anything private.</p></div><p id="shut" class="muted" hidden>This ticket is closed.</p></div>
      <div class="side"><div class="panel"><h2>Order</h2><dl class="facts">${[["Minecraft name", t0.ign], ...(st ? [["Discord", t0.name]] : []), ...t0.fields, ["Made", new Date(t0.created).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })]].map(f => `<div><dt>${esc(f[0])}</dt><dd>${esc(f[1])}</dd></div>`).join("")}</dl>${t0.body ? `<p class="lab">Build</p><p class="pre">${linked(t0.body)}</p>` : ""}<p class="small muted">${t0.title === "Giveaway claim" ? "Prizes are free. Never pay anyone to claim one." : "Only pay in-game, after staff answer here."}</p><button class="btn sea wide" id="cx"></button></div></div></div>`;
    const draw = () => {
      const t = d.ticket, key = t.open + "|" + t.answered + "|" + (t.messages.at(-1)?.id || 0) + t.messages.map(m => m.file ? m.file.status : "").join(); if (key === last) return; last = key; const seen = mem.get("seen", {}); seen[id] = t.updated; mem.set("seen", seen); if (inbox) { const i = inbox.tickets.find(x => x.id === id); if (i) Object.assign(i, { open: t.open, answered: t.answered, updated: t.updated }); badge(); }
      const c = $("#chat"); $("#ts").innerHTML = tag(t, st); c.innerHTML = t.messages.length ? t.messages.map(m => `<div class="msg${m.mine ? " me" : ""}"><p class="small"><b>${esc(m.name)}</b>${m.staff ? ` <span class="tag ok">Staff</span>` : ""} <span class="muted">${ago(m.at)}</span></p>${m.file ? fileBox(m.file, st) : `<p class="pre">${linked(m.text)}</p>`}</div>`).join("") : `<p class="muted">${st ? "No messages yet. Say hi to the buyer." : "We got your order. Staff will answer you here. Be online on ShoreSMP when they do."}</p>`; c.scrollTop = c.scrollHeight;
      const byId = k => t.messages.find(m => m.file?.id === +k).file;
      $$("[data-pic]", c).forEach(async b => { const f = byId(b.dataset.pic); try { if (!pics.has(f.id)) pics.set(f.id, getFile(id, f.id)); const url = await pics.get(f.id), im = new Image(); im.alt = f.name; im.onload = () => { const low = c.scrollHeight - c.scrollTop - c.clientHeight < 400; b.replaceChildren(im); if (low) c.scrollTop = c.scrollHeight; }; im.onerror = () => b.textContent = "This picture is broken."; im.src = url; b.onclick = () => { const g = $("#dlg"); g.innerHTML = `<img class="full" src="${url}" alt="${esc(f.name)}"><div class="row"><button class="btn" id="sv">Download</button><button class="btn sea" id="cl">Close</button></div>`; $("#sv").onclick = () => saveAs(url, f.name); $("#cl").onclick = () => g.close(); g.showModal(); }; } catch (e) { pics.delete(f.id); b.textContent = e.message; } });
      $$("[data-dl]", c).forEach(b => b.onclick = async () => {
        const f = byId(b.dataset.dl), go = async () => { b.disabled = true; try { const u = await getFile(id, f.id); saveAs(u, f.name); setTimeout(() => URL.revokeObjectURL(u), 6e4); } catch (e) { toast(e.message); } b.disabled = false; }; if (f.status === "clean" && !f.risk) return go();
        const g = $("#dlg"); g.innerHTML = `<h2>Are you sure?</h2><p><b>${esc(f.name)}</b></p><p>${verdict(f, true)[1]}</p><div class="row"><button class="btn" id="yes">Download anyway</button><button class="btn sea" id="no">Don't download</button></div>`; $("#no").onclick = () => g.close(); $("#yes").onclick = () => { g.close(); go(); }; g.showModal();
      });
      $("#say").hidden = !t.open; $("#shut").hidden = t.open; $("#cx").textContent = t.open ? "Close ticket" : "Open it again"; $("#cx").hidden = !t.open && !st;
    };
    const act = async (path, body, btn) => { btn.disabled = true; $("#err").textContent = ""; try { const n = await api(`/tickets/${id}/${path}`, body); if (!here()) return; d = n; draw(); return true; } catch (e) { if (here()) { if (e.login) return fail(e); $("#err").textContent = e.said ? e.message : "That didn't send. Check your internet and try again."; fx(160, 120); } } finally { btn.disabled = false; } };
    const send = async () => { const v = $("#msg").value.trim(); if (!v || $("#send").disabled) return; if (await act("messages", { text: v }, $("#send"))) { $("#msg").value = ""; $("#msg").focus(); fx(620); } };
    if (d.me.files) {
      $("#att").hidden = $("#fnote").hidden = false; let up = false;
      const sendAll = async list => { if (up || !list.length || !d.ticket.open) return; up = true; $("#att").disabled = true; $("#err").textContent = "";
        for (const f of list) { if (f.size > 20971520) { $("#err").textContent = `${f.name} is too big. The limit is 20 MB.`; continue; } $("#att").textContent = `Sending ${f.name.length > 24 ? f.name.slice(0, 22) + "..." : f.name}`;
          try { const r = await fetch(`${BOT}/tickets/${id}/files`, { method: "POST", headers: { Authorization: "Bearer " + mem.get("login", ""), "X-File-Name": encodeURIComponent(f.name.slice(-200)), "Content-Type": "application/octet-stream" }, body: f }), j = await r.json(); if (!here()) return; if (!r.ok) { $("#err").textContent = j.error; if (j.login) return fail({ login: true }); break; } d = j; draw(); fx(620); } catch { if (here()) $("#err").textContent = "That didn't send. Check your internet and try again."; break; } }
        if (!here()) return; up = false; $("#att").disabled = false; $("#att").textContent = "Add pictures or files"; };
      $("#att").onclick = () => $("#fi").click(); $("#fi").onchange = e => { sendAll([...e.target.files]); e.target.value = ""; };
      $("#msg").onpaste = e => { const l = [...e.clipboardData.files]; if (l.length) { e.preventDefault(); sendAll(l); } };
      const bx = $("#chat").parentElement; bx.ondragover = e => { if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); bx.classList.add("drop"); } }; bx.ondragleave = () => bx.classList.remove("drop"); bx.ondrop = e => { bx.classList.remove("drop"); if (e.dataTransfer.files.length) { e.preventDefault(); sendAll([...e.dataTransfer.files]); } };
    }
    $("#send").onclick = send; $("#msg").onkeydown = e => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } };
    $("#cx").onclick = () => { if (!d.ticket.open) return act("reopen", {}, $("#cx")); const g = $("#dlg"); g.innerHTML = `<h2>Close this ticket?</h2><p>${st ? "You can open it again later." : "You can still read it, but only staff can open it again."}</p><div class="row"><button class="btn" id="yes">Close ticket</button><button class="btn sea" id="no">Keep it open</button></div>`; $("#no").onclick = () => g.close(); $("#yes").onclick = () => { g.close(); act("close", {}, $("#cx")); }; g.showModal(); };
    draw(); every(5000, async () => { try { const n = await api("/tickets/" + id); if (!here() || $("#send").disabled) return; const k = d.ticket.messages.at(-1)?.id || 0; d = n; draw(); if (n.ticket.messages.some(m => m.id > k && !m.mine)) fx(660, 880); } catch (e) { if (e.login) fail(e); } });
  }
}

/* ---------- wheel ---------- */
function wheel() {
  let names = mem.get("names", []), a = 0, busy = false; const c = $("#wh"), g = c.getContext("2d"), col = ART.july ? ["#e5343f", "#2347a6", "#f8f6ff", "#16205e", "#ffc83d"] : ["#e5343f", "#2347a6", "#ffc83d", "#16205e", "#35b6d6"];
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
  const [k, arg] = location.hash.replace(/^#\/?/, "").split("/"), p = Object.hasOwn(pages, k) ? pages[k] : pages[""], cur = Object.hasOwn(pages, k) ? k : ""; const home = document.body.classList.contains("home");
  document.body.classList.toggle("home", !cur); document.title = (cur ? p[0] + " | " : "") + S.name; if ($("#dlg").open) $("#dlg").close();
  $("#main").innerHTML = p[2](); document.body.className = document.body.className.replace(/ ?p-\w+/g, "") + " p-" + (cur || "home"); p[3]?.(arg); $$("#dock a").forEach(a => a.dataset.k === cur ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")); scrollTo(0, 0); if (home !== !cur) ART.size();
}
$("#brandName").textContent = S.name; $("#foot").textContent = S.name; $("#ip").textContent = S.ip; $("#ip").onclick = async () => toast(await copy(S.ip) ? "Server IP copied" : "Couldn't copy it.");
Object.entries(pages).forEach(([k, p]) => { const a = document.createElement("a"); a.href = "#/" + k; a.dataset.k = k; const im = new Image(38, 38); im.alt = ""; im.src = `img/${{ spawners: "skeleton", blocks: "gilded" }[p[1]] || "icon_" + p[1]}.webp`; a.append(im, p[0]); $("#dock").append(a); });
$("#music").setAttribute("title", "Music"); $("#music").onclick = () => { set.on = !set.on; saveS(); play(); const m = $("#mon"); if (m) m.checked = set.on; };
if (S.discord) $("#join").href = S.discord; else $("#join").hidden = true;
if (set.on) addEventListener("pointerdown", () => { if (!ac) play(); }, { once: true });
addEventListener("hashchange", () => { route(); fx(360); }); const restore = landed(); saveS(); ART.start(); spotify(); route(); restore?.(); liveStock(); if (BOT && mem.get("login", "") && !location.hash.startsWith("#/tickets")) loadInbox().catch(() => {});
