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
function ticket(title, lines, note = "") {
  const text = `**${title}**\n` + lines.filter(Boolean).join("\n"), d = $("#dlg");
  d.innerHTML = `<h2>Your ticket is ready</h2><p>${S.discord ? "Copy it, then paste it in a ticket in our Discord." : "Copy it, then send it to staff in-game or on Discord."} ${esc(note)}</p><pre>${esc(text)}</pre><div class="row"><button class="btn" id="cp">Copy ticket</button>${S.discord ? `<a class="btn sea" href="${esc(S.discord)}" target="_blank" rel="noopener">Open Discord</a>` : ""}<button class="btn sea" id="cl">Close</button></div>`;
  $("#cp").onclick = async () => toast(await copy(text) ? "Ticket copied" : "Couldn't copy. Select the text instead."); $("#cl").onclick = () => d.close(); d.showModal(); fx(523, 659, 784);
}
const okName = n => /^[A-Za-z0-9_.]{3,17}$/.test(n);
const nameField = `<label for="ign">Your in-game name</label><input type="text" id="ign" maxlength="17" placeholder="Steve123" autocomplete="off">`;
const getName = () => { const v = $("#ign").value.trim(); if (!okName(v)) { $("#err").textContent = "Type your Minecraft name first (3 to 16 letters, numbers or _)."; $("#ign").focus(); fx(160, 120); return; } mem.set("ign", v); return v; };
const stockTxt = i => !i.stock ? `Usually ${money(i.price)} each` : "each, " + (i.stock === true ? "in stock" : i.stock.toLocaleString("en-US") + " in stock") + (i.min > 1 ? `, buy ${money(i.min)} or more` : "");
const card = (i, n, tag) => `<${tag} class="card${i.stock ? "" : " out"}" data-i="${n}" ${tag === "a" ? 'href="#/spawners"' : 'aria-pressed="false"'}><canvas data-look="${esc(i.look)}" data-color="${esc(i.color)}"></canvas><div><b>${esc(i.name)}</b><span class="price">${i.stock ? money(i.price) : "Sold out"}</span><span class="small muted">${stockTxt(i)}${i.seller ? `<br>Sold by ${esc(i.seller)}` : ""}</span></div></${tag}>`;
const drawAll = r => $$("canvas[data-look]", r).forEach(c => ART.block(c, c.dataset.look, c.dataset.color, ART.winter && !c.closest(".pull,.mini,.pack")));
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
    <section class="blk promo"><a class="pack" href="#/packs" style="text-align:center;text-decoration:none;padding-top:46px" aria-label="Open packs"><strong>SWEXTY</strong><canvas data-look="gold" data-color="#ffc93a"></canvas><strong>DAILY</strong></a><div><h2>Rip a free pack every day</h2><p>One card inside. Collect all ten and see if you can pull the Lighthouse.</p><a class="btn" href="#/packs">Open packs</a></div></section>
    <section class="blk panel"><h2>Get a base built</h2><ol class="steps"><li>Describe your base, or tell us about your schematic.</li><li>A builder takes your ticket and agrees on a price with you.</li><li>Chat with them while they build.</li></ol><a class="btn" href="#/bases">Order a base</a></section>
    <section class="blk"><div class="row between"><h2>Giveaways</h2><a class="btn sea" href="#/wheel">Go to the wheel</a></div>${give.length ? `<div class="grid">${give.map(g => `<div class="panel"><h3>${esc(g.prize)}</h3><p class="muted">${g.winners} winner${g.winners > 1 ? "s" : ""}<br>Ends ${new Date(g.ends).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}</p></div>`).join("")}</div>` : `<div class="panel muted">No giveaways right now. Check back soon.</div>`}</section>`;
  }],
  spawners: ["Spawners", "spawners", () => top_("Spawner shop", "Pick what you want and make a ticket. Staff meet you in-game to trade.") + shop(S.items), () => wireShop(S.items)],
  shop: ["Market", "shop", () => top_("Player shop", "Sold by players we approved as sellers. Staff are in every trade too.") + (S.playerItems.length ? `<label for="find">Search items or sellers</label><input type="text" id="find" placeholder="Search items or sellers">` + shop(S.playerItems) : `<div class="cols"><div class="panel"><h2>Nothing for sale yet</h2><p class="muted">Be the first seller. Fill in the form and staff will check your listing before it goes up.</p></div></div>`) +
    `<section class="blk panel" style="max-width:620px;margin-top:26px"><h2>Sell your own stuff</h2><label for="sname">Your in-game name</label><input type="text" id="sname" maxlength="17" placeholder="Steve123"><label for="sit">What are you selling?</label><input type="text" id="sit" maxlength="60" placeholder="Cow spawners"><label for="spr">Price each</label><input type="text" id="spr" maxlength="20" placeholder="10m"><label for="sq">How many do you have?</label><input type="text" id="sq" maxlength="20" placeholder="50"><p class="err" id="serr" role="alert"></p><button class="btn" id="sgo">Make seller ticket</button></section>`, () => {
      if (S.playerItems.length) { wireShop(S.playerItems); $("#find").oninput = e => $$(".card").forEach(c => { const i = S.playerItems[c.dataset.i]; c.hidden = !(i.name + i.seller).toLowerCase().includes(e.target.value.toLowerCase()); }); }
      $("#sgo").onclick = () => { const [a, b, c, d] = ["sname", "sit", "spr", "sq"].map(i => $("#" + i).value.trim()); if (!okName(a) || !b || !c || !d) { $("#serr").textContent = "Fill in all four boxes first."; return; } $("#serr").textContent = ""; ticket("Seller ticket", ["Name: " + a, "Item: " + b, "Price each: " + c, "Amount: " + d]); };
    }],
  bases: ["Bases", "bases", () => top_("Order a base", "A builder talks about the price with you before they start.") + `<div class="tabs"><button data-t="0" aria-pressed="true">Custom build</button><button data-t="1" aria-pressed="false">I have a schematic</button></div>
    <div class="cols" style="margin-top:0"><div class="panel"><div id="t0"><label for="what" style="margin-top:0">What do you want built?</label><textarea id="what" maxlength="1200" placeholder="Size, style, rooms, farms... Say as much as you can."></textarea></div><div id="t1" hidden><label for="sch" style="margin-top:0">What is your schematic?</label><textarea id="sch" maxlength="1200" placeholder="Name, size, and a link if you have one. Attach the .schem or .litematic file when you send your ticket."></textarea></div>
    <label for="style">Style</label><select id="style"><option>Builder's choice<option>Modern<option>Medieval<option>Underground vault<option>Beach house<option>Sky base<option>Ocean base</select><label for="dig">Do you need the spot dug out?</label><select id="dig"><option>No, it's already clear<option>Yes, dig it out for me</select><p class="small muted">Got pictures? Attach them when you send your ticket.</p></div>
    <div class="side"><div class="panel">${nameField}<label for="cash">How much money do you have?</label><input type="text" id="cash" maxlength="20" placeholder="500m or 2b"><p class="err" id="err" role="alert">${S.ordersOpen ? "" : "We're not taking base orders right now. Try again later."}</p><button class="btn wide" id="go" ${S.ordersOpen ? "" : "disabled"}>Make my ticket</button></div></div></div>`, () => {
      let tab = 0; $("#ign").value = mem.get("ign", "");
      $$(".tabs button").forEach(b => b.onclick = () => { tab = +b.dataset.t; $$(".tabs button").forEach(x => x.setAttribute("aria-pressed", x === b)); $("#t0").hidden = tab; $("#t1").hidden = !tab; fx(400); });
      $("#go").onclick = () => { const w = $(tab ? "#sch" : "#what"); if (!w.value.trim()) { $("#err").textContent = "Tell us about the build first."; w.focus(); return; } const n = getName(); if (!n) return; if (!$("#cash").value.trim()) { $("#err").textContent = "Tell us your budget."; $("#cash").focus(); return; } $("#err").textContent = ""; ticket("Base order", ["Name: " + n, "Type: " + (tab ? "Schematic" : "Custom build"), "Build: " + w.value.trim(), "Style: " + $("#style").value, "Dig out: " + $("#dig").value, "Budget: " + $("#cash").value.trim()], "Never pay before a builder answers."); };
    }],
  wheel: ["Wheel", "wheel", () => top_("Wheel", "Add everyone's Minecraft name, set the prize and spin. Great for stream giveaways.") + `<div class="cols"><div class="wheelbox"><div class="pin"></div><canvas id="wh" width="1000" height="1000"></canvas></div><div class="side"><div class="panel"><label for="prize">Prize</label><input type="text" id="prize" maxlength="60" placeholder="10 Cow Spawners"><label for="wn">Add names</label><input type="text" id="wn" placeholder="Steve123, Alex_99"><p class="small muted">Split names with commas, then press Enter.</p><div class="row"><button class="btn sea" id="add">Add</button><button class="btn" id="spin">Spin</button></div><p class="err" id="err" role="alert"></p></div><div class="panel"><h3 id="cnt"></h3><ul class="names" id="list"></ul><button class="btn sea" id="clr">Clear all</button></div></div></div>`, wheel],
  packs: ["Packs", "packs", packsHTML, packsWire],
  settings: ["Settings", "settings", () => top_("Settings", "Pick what the website sounds like for you.") + `<div class="cols"><div class="panel"><h2>Music</h2><label class="opt"><input type="checkbox" id="mon" ${set.on ? "checked" : ""}>Play music</label><label for="mv">Music volume</label><input type="range" id="mv" value="${set.vol}"><p class="lab">Song</p>${[["calm", "Calm shore (never the same twice)"], ["jingle", "Jingle Bells"]].map(s => `<label class="opt"><input type="radio" name="song" value="${s[0]}" ${set.song === s[0] ? "checked" : ""}>${s[1]}</label>`).join("")}</div><div class="side"><div class="panel"><h2>Sound effects</h2><label class="opt"><input type="checkbox" id="fxon" ${set.fx ? "checked" : ""}>Play effects</label><label for="fv">Effects volume</label><input type="range" id="fv" value="${set.fxvol}"><p class="small muted">Your settings are saved on this device.</p></div></div></div>`, () => {
      $("#mon").onchange = e => { set.on = e.target.checked; saveS(); play(); }; $("#mv").oninput = e => { set.vol = +e.target.value; if (mg) mg.gain.value = set.vol / 100; saveS(); };
      $$("[name=song]").forEach(r => r.onchange = () => { set.song = r.value; step = 0; saveS(); play(); }); $("#fxon").onchange = e => { set.fx = e.target.checked; saveS(); fx(600, 800); }; $("#fv").onchange = e => { set.fxvol = +e.target.value; saveS(); fx(600, 800); };
    }]
};

/* ---------- shop ---------- */
const shop = items => `<div class="cols"><div class="grid">${items.map((i, n) => card(i, n, "button")).join("")}</div><div class="side"><div class="panel"><h2 id="pn"></h2>${nameField}<label for="qty">How many?</label><input type="number" id="qty" min="1" step="1" value="1"><div class="sum"><span id="ln"></span><span id="lp"></span></div><div class="sum"><span>You pay</span><span class="price" id="tot"></span></div><p class="err" id="err" role="alert"></p><button class="btn wide" id="go">Make my ticket</button><p class="small muted">Only pay in-game, when staff are there.</p></div></div></div>`;
function wireShop(items) {
  let cur = Math.max(0, items.findIndex(i => i.stock)); const q = $("#qty"); $("#ign").value = mem.get("ign", "");
  const up = () => { const i = items[cur], n = Math.max(0, Math.floor(+q.value || 0)); $("#pn").textContent = i.name; $("#ln").textContent = `${n.toLocaleString("en-US")} × ${i.name}`; $("#lp").textContent = money(i.price); $("#tot").textContent = money(i.price * n); $("#go").disabled = !i.stock; $("#go").textContent = i.stock ? "Make my ticket" : "Sold out"; $$(".card").forEach(c => c.setAttribute("aria-pressed", +c.dataset.i === cur)); };
  $$(".card").forEach(c => c.onclick = () => { cur = +c.dataset.i; q.value = items[cur].min || 1; $("#err").textContent = ""; up(); fx(440, 560); if (innerWidth < 861) $(".side").scrollIntoView({ behavior: ART.still ? "auto" : "smooth" }); }); q.oninput = up;
  $("#go").onclick = () => { const i = items[cur], n = Math.floor(+q.value || 0), min = i.min || 1; if (n < min) { $("#err").textContent = `The smallest order is ${min}.`; return; } if (i.stock !== true && n > i.stock) { $("#err").textContent = `We only have ${i.stock.toLocaleString("en-US")}.`; return; } const u = getName(); if (!u) return; $("#err").textContent = ""; ticket("Shop order", ["Name: " + u, `Item: ${n.toLocaleString("en-US")} x ${i.name}`, "Total: " + money(i.price * n), i.seller && "Seller: " + i.seller], "Never pay before staff answer."); };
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
    const run = t => { if (!c.isConnected) return; const p = Math.min(1, Math.max(0, (t - t0) / dur)); a = from + (to - from) * (1 - (1 - p) ** 4); draw(); const k = a / s | 0; if (k !== tick) { tick = k; if (n < 20) fx(300); } if (p < 1) return requestAnimationFrame(run); busy = false; $("#spin").disabled = false; fx(523, 659, 784, 1046); const d = $("#dlg"), pz = $("#prize").value.trim(); d.innerHTML = `<h2>${esc(names[w])} wins!</h2><p>${pz ? "Prize: " + esc(pz) : "Nice spin."}</p><button class="btn" id="cl">Close</button>`; $("#cl").onclick = () => d.close(); d.showModal(); if (names[w].toLowerCase() === "swexty") secret("wheel"); }; requestAnimationFrame(run);
  }; list(); document.fonts.ready.then(() => c.isConnected && draw());
}

/* ---------- packs ---------- */
const CARDS = [["Driftwood", "gold", "#a77b4f", 30, "Common"], ["Sea Glass", "ice", "#5fc9b8", 22, "Common"], ["Coral Block", "crystal", "#ff8f9e", 16, "Common"], ["Cow Cage", "cage", "#8a5a3c", 11, "Uncommon"], ["Bone Cage", "cage", "#dfe6ea", 8, "Uncommon"], ["Frozen Tide", "ice", "#7cc4ff", 6, "Rare"], ["Blaze Cage", "cage", "#ffb52e", 4, "Rare"], ["Night Crystal", "crystal", "#9a5cff", 2, "Epic"], ["Gold Hoard", "gold", "#ffc93a", .9, "Legendary"], ["The Lighthouse", "gold", "#ff7a59", .1, "Mythic"]];
const RC = { Common: "#a5c8cf", Uncommon: "#6fe05a", Rare: "#5fb7ff", Epic: "#b98aff", Legendary: "#ffd45e", Mythic: "#ff7a59" };
const day = () => new Date().toDateString(), SEC = { lamp: "Keeper of the light", fish: "Gone fishing", brand: "Logo tapper", word: "Say my name", wheel: "Lucky Swexty" };
const packsLeft = () => (mem.get("day", "") === day() ? 0 : 1) + mem.get("extra", 0);
function packsHTML() {
  const own = mem.get("cards", {}), sec = mem.get("sec", []);
  return `<div class="top packhero"><div style="max-width:520px"><h1>Packs</h1><p>Rip a free pack every day. There's one card inside. Cards are collectibles for this website, not in-game items.</p><p><b id="left"></b></p><button class="btn" id="open">Rip a pack</button></div><div id="stage"></div></div>
  <section class="blk"><h2>Your cards</h2><p class="muted">${Object.keys(own).length} of ${CARDS.length} found. Saved on this device.</p><div class="minis">${CARDS.map((c, i) => `<div class="mini${own[i] ? "" : " no"}" style="--r:${RC[c[4]]}"><canvas data-look="${c[1]}" data-color="${c[2]}"></canvas><b>${own[i] ? c[0] : "???"}</b><small>${c[4]}, ${c[3]}%${own[i] ? " · ×" + own[i] : ""}</small></div>`).join("")}</div></section>
  <section class="blk panel"><h2>Secrets</h2><p class="muted">There are 5 secrets hidden around the website. You get a free pack for each one you find.</p><p><b>${sec.length} of 5</b></p><ul class="names">${Object.keys(SEC).map(k => `<li style="padding:4px 12px">${sec.includes(k) ? SEC[k] : "???"}</li>`).join("")}</ul></section>`;
}
function packsWire() {
  const st = $("#stage"); const fresh = () => { const n = packsLeft(); $("#left").textContent = n ? `${n} pack${n > 1 ? "s" : ""} ready to open` : "Next free pack tomorrow"; $("#open").disabled = !n; }; const show = () => { st.innerHTML = `<button class="pack" aria-label="Rip the pack" ${packsLeft() ? "" : "disabled"}><strong>SWEXTY</strong><canvas data-look="gold" data-color="#ffc93a"></canvas><strong>DAILY</strong><span class="small">1 card</span></button>`; drawAll(st); $(".pack", st).onclick = rip; };
  let busy = false; function rip() {
    if (busy || !packsLeft()) return; busy = true; $("#open").disabled = true; if (!$(".pack", st)) show(); $(".pack", st).classList.add("rip"); fx(200, 260, 330, 420);
    if (mem.get("day", "") !== day()) mem.set("day", day()); else mem.set("extra", mem.get("extra", 0) - 1);
    let r = Math.random() * 100, i = 0; while (i < 9 && (r -= CARDS[i][3]) >= 0) i++; const own = mem.get("cards", {}); own[i] = (own[i] || 0) + 1; mem.set("cards", own);
    setTimeout(() => { busy = false; if (!st.isConnected) return; const c = CARDS[i], keep = $("#main"); keep.innerHTML = packsHTML(); drawAll(keep); packsWire(); const s2 = $("#stage"); s2.innerHTML = `<div class="pull" role="status" style="--r:${RC[c[4]]}"><span>${c[4]}</span><canvas data-look="${c[1]}" data-color="${c[2]}"></canvas><b>${c[0]}</b></div>`; drawAll(s2); i > 6 ? fx(523, 659, 784, 1046, 1318) : fx(523, 784); }, ART.still ? 0 : 720);
  }
  $("#open").onclick = rip; show(); fresh();
}
function secret(k) { const s = mem.get("sec", []); if (s.includes(k)) return; mem.set("sec", [...s, k]); mem.set("extra", mem.get("extra", 0) + 1); toast(`Secret found: ${SEC[k]}. You got a free pack!`); fx(659, 784, 988, 1318); if (location.hash === "#/packs") route(); }

/* ---------- router and boot ---------- */
function route() {
  const k = location.hash.replace(/^#\/?/, ""), p = Object.hasOwn(pages, k) ? pages[k] : pages[""], cur = Object.hasOwn(pages, k) ? k : ""; const home = document.body.classList.contains("home");
  document.body.classList.toggle("home", !cur); document.title = (cur ? p[0] + " | " : "") + S.name; if ($("#dlg").open) $("#dlg").close();
  $("#main").innerHTML = p[2](); drawAll($("#main")); p[3]?.(); $$("#dock a").forEach(a => a.dataset.k === cur ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")); scrollTo(0, 0); if (home !== !cur) ART.size();
}
$("#brandName").textContent = S.name; $("#foot").textContent = `${S.name}: ${S.ip}`; $("#music").append(ART.icon("note"));
Object.entries(pages).forEach(([k, p]) => { const a = document.createElement("a"); a.href = "#/" + k; a.dataset.k = k; a.append(ART.icon(p[1]), p[0]); $("#dock").append(a); });
$("#music").onclick = () => { set.on = !set.on; saveS(); play(); const m = $("#mon"); if (m) m.checked = set.on; };
$("#join").onclick = async () => toast(await copy(S.ip) ? "Copied " + S.ip : S.ip);
$("#fish").onclick = () => secret("fish"); let taps = 0; $("#brand").onclick = () => { if (++taps === 5) secret("brand"); };
let typed = ""; addEventListener("keydown", e => { typed = (typed + e.key).slice(-6).toLowerCase(); if (typed === "swexty" && !e.target.matches("input,textarea")) secret("word"); });
addEventListener("click", e => { if (!document.body.classList.contains("home") || e.target.closest("a,button,dialog")) return; const l = ART.lamp; if (Math.hypot(e.pageX / 4 - l.x, e.pageY / 4 - l.y) < l.r) secret("lamp"); });
if (set.on) addEventListener("pointerdown", () => { if (!ac) play(); }, { once: true });
addEventListener("hashchange", () => { route(); fx(360); }); saveS(); ART.start(); route();
