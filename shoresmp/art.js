/* Every picture on the site is drawn here with code. */
const ART = (() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rnd = s => { let t = (s * 9301 + 49297) % 233280; return () => (t = (t * 9301 + 49297) % 233280) / 233280; };
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); return "rgb(" + [n >> 16, n >> 8 & 255, n & 255].map(v => Math.max(0, Math.min(255, v * k | 0))) + ")"; };

  // one 16x16 block face
  function face(look, color, k, seed) {
    const c = document.createElement("canvas"); c.width = c.height = 16;
    const g = c.getContext("2d"), r = rnd(seed);
    const px = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    if (look === "cage") {
      for (let i = 0; i < 16; i++) for (const b of [0, 5, 10, 15]) { px(i, b, 1, 1, shade("#5b7f95", k * (.8 + r() * .35))); px(b, i, 1, 1, shade("#5b7f95", k * (.8 + r() * .35))); }
      for (const a of [0, 15]) for (const b of [0, 15]) px(a, b, 1, 1, shade("#a9cad6", k));
    } else {
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, 1, 1, shade(color, k * (.82 + (r() * 4 | 0) * .09)));
      if (look === "ice") { // smooth blue ice: soft cloudy patches, a few lighter spots
        const spots = Array.from({ length: 9 }, () => [r() * 16, r() * 16, 1.5 + r() * 2.5, r() > .45 ? .1 : -.08]);
        for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { let v = .97 + r() * .05; for (const [a, b, n, d] of spots) if (Math.abs(x - a) * 1.5 + Math.abs(y - b) * .7 < n) v += d; px(x, y, 1, 1, shade(color, k * v)); }
        for (const [x, y, h] of [[3, 3, 3], [4, 2, 2], [10, 5, 4], [11, 4, 3], [6, 11, 3], [13, 11, 2]]) px(x, y, 1, h, shade("#9dc0ff", k * .97));
      }
      if (look === "amethyst") { // chunky cut facets, each lit from its top left
        const C = ["#54398a", "#6f4ba8", "#8a5cc9", "#a678e0", "#cfa8f5", "#f3dcff"];
        for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
          let best = 99, two = 99, at; for (const p of [[2, 2], [8, 1], [14, 4], [5, 7], [11, 9], [1, 11], [6, 14], [14, 14]]) { const d = Math.abs(x - p[0]) + Math.abs(y - p[1]) * 1.1; if (d < best) { two = best; best = d; at = p; } else if (d < two) two = d; }
          const s = (at[0] - x) + (at[1] - y); px(x, y, 1, 1, shade(C[two - best < 1 ? 0 : s > 3 ? 4 : s > 0 ? 3 : s > -3 ? 2 : 1], k));
        }
        for (const p of [[1, 1], [7, 0], [4, 6], [10, 8], [13, 13]]) px(p[0], p[1], 1, 1, shade(C[5], k));
      }
      if (look === "crystal") for (let i = 0; i < 9; i++) px(r() * 15 | 0, r() * 15 | 0, 2, 1, shade("#f1d5ff", k));
      if (look === "gold") { px(0, 0, 16, 1, shade("#fff2a8", k)); px(0, 15, 16, 1, shade("#9a6410", k)); px(6, 6, 4, 4, shade("#fff2a8", k)); }
    }
    return c;
  }
  const MOB = { // [x, y, w, h, color] on a 16x16 face
    skeleton: [[3, 6, 4, 3, "#1b2328"], [10, 6, 4, 3, "#1b2328"], [7, 10, 2, 1, "#4b565c"], [3, 12, 11, 2, "#1b2328"]],
    snowman: [[3, 4, 3, 3, "#16202a"], [10, 4, 3, 3, "#16202a"], [6, 8, 5, 2, "#ff8a2b"], [3, 12, 2, 2, "#16202a"], [7, 13, 2, 2, "#16202a"], [11, 12, 2, 2, "#16202a"]],
    enderman: [[1, 7, 5, 2, "#e79bff"], [3, 7, 2, 2, "#b02cf0"], [10, 7, 5, 2, "#e79bff"], [11, 7, 2, 2, "#b02cf0"]],
    reindeer: [[2, 5, 3, 3, "#1c120a"], [11, 5, 3, 3, "#1c120a"], [4, 9, 8, 6, "#d8b48a"], [6, 9, 4, 3, "#ff3b30"]]
  };
  function mobFace(m) { const c = document.createElement("canvas"); c.width = c.height = 16; const g = c.getContext("2d"); MOB[m].forEach(([x, y, w, h, k]) => { g.fillStyle = k; g.fillRect(x, y, w, h); }); return c; }
  function cube(g, cx, cy, s, look, color, back, mob) {
    const u = s / 16, d = (f, a, b, c2, d2, e, h) => { g.setTransform(a, b, c2, d2, e, h); g.drawImage(f, 0, 0); };
    const w = u, h = u / 2, H = 8 * u;
    if (back) { // far walls and floor of a cage
      d(face(look, color, .45, 4), w, h, 0, u, cx, cy - 2 * H); d(face(look, color, .5, 5), w, -h, 0, u, cx - s, cy - H);
      d(face(look, color, .4, 6), w, h, -w, h, cx, cy);
    } else {
      d(face(look, color, .72, 1), w, h, 0, u, cx - s, cy - H); d(face(look, color, .5, 2), w, -h, 0, u, cx, cy);
      if (MOB[mob]) d(mobFace(mob), w, h, 0, u, cx - s, cy - H);
      d(face(look, color, 1.08, 3), w, h, -w, h, cx, cy - 2 * H);
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
  }
  function block(c, look, color, snow, mob) {
    c.width = 160; c.height = 120; const g = c.getContext("2d"); g.imageSmoothingEnabled = false;
    c.style.setProperty("--glow", look === "cage" ? "#1d4a5c" : color + "55");
    if (look === "sparkle") { // the purple crystal icon
      g.fillStyle = color; ["#..#...#", ".#....#.", "...##...", "..####.#", "#.####..", "...##...", ".#....#.", "#...#..#"].forEach((row, y) => [...row].forEach((ch, x) => ch === "#" && g.fillRect(36 + x * 11, 16 + y * 11, 11, 11)));
      return;
    }
    const S = 42, cy = 62;
    if (look === "cage") {
      cube(g, 80, cy, S, "cage", color, true);
      g.fillStyle = color + "40"; g.fillRect(52, 36, 56, 56);
      cube(g, 80, 66, 28, "solid", color, false, mob);
      g.fillStyle = "#ffd45e"; [[56, 78], [101, 70], [68, 40], [96, 92], [88, 46]].forEach(p => g.fillRect(p[0], p[1], 3, 3));
      cube(g, 80, cy, S, "cage", color);
    } else cube(g, 80, cy, S, look, color);
    if (snow && look === "cage") {
      g.setTransform(S / 16, S / 32, -S / 16, S / 32, 80, cy - S);
      const r = rnd(8); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { g.fillStyle = ["#fff", "#eaf6fb", "#d9edf5"][r() * 3 | 0]; g.fillRect(x, y, 1.05, 1.05); }
      g.setTransform(1, 0, 0, 1, 0, 0);
      for (let i = 0; i < 42; i += 3) { const h = 3 + r() * 5 | 0; g.fillStyle = "#cfe6ef"; g.fillRect(38 + i, cy - 21 + i / 2 | 0, 3, h); g.fillStyle = "#b4d3df"; g.fillRect(80 + i, cy - i / 2 | 0, 3, h); }
    }
  }

  const P = { k: "#06121c", r: "#ff7a59", d: "#b8432a", y: "#ffd45e", w: "#eefaf7", b: "#5fd7dc", s: "#2aa7b8", n: "#8a5a34", m: "#5d3a20", g: "#8ea7b3", h: "#55707e", p: "#b070ff", v: "#6fe05a" };
  const ICON = {
    home: ["......rr....", ".....rrrr...", "....rrrrrr..", "...rrrrrrrd.", "..rrrrrrrrdd", "...wwwwwww..", "...wbbwmmw..", "...wbbwmmw..", "...wwwwmyw..", "...wwwwmmw..", "..vvvvvvvvv.", "............"],
    spawners: ["gggggggggggg", "g..g..g..g.g", "g..g..g..g.g", "gggggggggggg", "g..gyyyg.g.g", "g..yrryy.g.g", "ggggyrrygggg", "g..gyyyg.g.g", "g..g..g..g.g", "gggggggggggg", "h..h..h..h.h", "hhhhhhhhhhhh"],
    bases: ["....bbbbb...", "...sbbbbbb..", ".......nbbb.", "......nn.bb.", ".....nm..bb.", "....nm...bb.", "...nm....bs.", "..nm.....s..", ".nm.........", "nm..........", "m...........", "............"],
    wheel: ["....rrrr....", "..yyrrrrbb..", ".yyyyrrbbbb.", ".yyyyrrbbbb.", "vvyyyrrbbbpp", "vvvvvwwppppp", "vvvvvwwppppp", "vvbbbyyrrrpp", ".bbbbyyrrrr.", ".bbbbyyrrrr.", "..bbyyyyrr..", "....yyyy...."],
    claim: ["..yy....yy..", ".y..y..y..y.", ".y...yy...y.", "..yyyyyyyy..", "rrrrryyrrrrr", "rrrrryyrrrrr", "dddddyyddddd", ".rrrryyrrrr.", ".rrrryyrrrr.", ".rrrryyrrrr.", ".rrrryyrrrr.", ".ddddyydddd."],
    settings: [".....gg.....", ".gg.gggg.gg.", ".gggggggggg.", "..gghhhhgg..", ".ggh....hgg.", "gggh....hggg", "gggh....hggg", ".ggh....hgg.", "..gghhhhgg..", ".gggggggggg.", ".gg.gggg.gg.", ".....gg....."],
    tickets: ["............", "............", "rrrrrrrwrrrr", "rrrrrrrwrrrr", "rryyyyrrrrrr", ".ryrryrwrrr.", ".ryyyyrwrrr.", "rryrrrrrrrrr", "rrrrrrrwrrrr", "ddddddd.dddd", "............", "............"],
    note: ["....yyyyyyy.", "....yyyyyyy.", "....y.....y.", "....y.....y.", "....y.....y.", "....y.....y.", ".yyyy..yyyy.", "yyyyy.yyyyy.", "yyyyy.yyyyy.", ".yyy...yyy.."]
  };
  function icon(name) {
    const c = document.createElement("canvas"); c.width = c.height = 12; const g = c.getContext("2d");
    ICON[name].forEach((row, y) => [...row].forEach((ch, x) => { if (P[ch]) { g.fillStyle = P[ch]; g.fillRect(x, y, 1, 1); } })); return c;
  }

  // ---- animated night shore ----
  const sky = document.getElementById("sky"), g = sky.getContext("2d"); let W, H, base, t = 0, LX, horizon;
  const R = (c, x, y, w, h) => { c.fillStyle = R.col; c.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  function size() {
    const b = sky.parentElement.getBoundingClientRect(); W = sky.width = Math.ceil(b.width / 4); H = sky.height = Math.ceil(b.height / 4);
    horizon = Math.round(H * .62); base = document.createElement("canvas"); base.width = W; base.height = H; paint(base.getContext("2d")); frame();
  }
  const put = (c, col, x, y, w, h) => { R.col = col; R(c, x, y, w, h); };
  function paint(c) {
    const r = rnd(21), cols = ART.july ? ["#060d2b", "#0a1540", "#102055", "#182c6b", "#26397d", "#3d468a", "#5f4f8f", "#8a5a8c"] : ["#0b1638", "#122048", "#1c2c5b", "#2c3a6d", "#4a4a7e", "#75587f", "#a9687a", "#d98270"];
    cols.forEach((k, i) => put(c, k, 0, horizon * i / 8, W, horizon / 8 + 1));
    for (let i = 1; i < 8; i++) for (let x = 0; x < W; x += 2) { put(c, cols[i], x, horizon * i / 8 - 1, 1, 1); put(c, cols[i - 1], x + 1, horizon * i / 8 + 1, 1, 1); }
    for (let i = 0; i < W * horizon / 190; i++) put(c, r() > .7 ? "#fff6d8" : "#8fa6d8", r() * W, r() * horizon * .6, 1, 1);
    const mx = W * .56, my = horizon * .26; for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) if (x * x + y * y < 82) put(c, (x + 3) ** 2 + (y + 2) ** 2 < 46 ? "#fff3cf" : "#e9d6a4", mx + x, my + y, 1, 1);
    for (let i = 0; i < 7; i++) { const x = r() * W, y = horizon * (.45 + r() * .35), w = 18 + r() * 34; put(c, "#8c6686", x, y, w, 2); put(c, "#b87d86", x + 5, y - 2, w * .6, 2); }
    for (let x = 0; x < W; x += 4) { const h = 7 + Math.sin(x * .03) * 5 + Math.sin(x * .09 + 2) * 3; put(c, "#35385f", x, horizon - h, 4, h); }
    ["#1f5c7c", "#1a4f6f", "#164463", "#123956", "#0f304a"].forEach((k, i) => put(c, k, 0, horizon + (H - horizon) * i / 5, W, H));
    // islet + lighthouse
    const wide = W > 190, L = Math.min(H * (wide ? .68 : .42), 150); LX = W * (wide ? .78 : .74); const by = H - 14, tw = L * .2, ty = by - L;
    for (let i = 0; i < 70; i++) { const a = r() * 2 - 1, w = 8 + r() * 12, y = by - 4 + Math.abs(a) * 9 - r() * 7; put(c, ["#2b3c4d", "#3b5063", "#506a7c", "#22303f"][r() * 4 | 0], LX + a * L * .46 - w / 2, y, w, 9); }
    for (let y = 0; y < L * .74; y++) {
      const q = y / (L * .74), half = Math.round(tw * (.55 + q * .35)), red = (q * 6 | 0) % 2 === 0, Y = by - L * .74 + y - 2;
      for (let x = -half; x <= half; x++) { const s = x / half, k = s < -.6 ? .82 : s < .2 ? 1 : s < .65 ? .8 : .58; put(c, shade(red ? (ART.july ? "#e0394a" : "#ff7a59") : "#f6efe0", k), LX + x, Y, 1, 1); }
    }
    const gy = by - L * .74 - 2, gw = tw * .85; put(c, "#22303f", LX - gw, gy - 3, gw * 2, 4); put(c, "#8ea7b3", LX - gw, gy - 8, gw * 2, 1); for (let x = -gw; x < gw; x += 4) put(c, "#8ea7b3", LX + x, gy - 8, 1, 5);
    const lh = L * .13; put(c, "#6b4a18", LX - tw * .5, gy - 3 - lh, tw, lh); put(c, "#ffd45e", LX - tw * .5 + 1, gy - 3 - lh, tw - 2, lh); put(c, "#fff6d0", LX - tw * .2, gy - 3 - lh, tw * .4, lh); put(c, "#22303f", LX - tw * .28, gy - 3 - lh, 1, lh); put(c, "#22303f", LX + tw * .28, gy - 3 - lh, 1, lh);
    for (let i = 0; i < 7; i++) put(c, ART.july ? (i % 2 ? "#1c3f94" : "#2a55bd") : i % 2 ? "#b8432a" : "#d65a3c", LX - tw * (.7 - i * .09), gy - 3 - lh - (i + 1) * 2, tw * 2 * (.7 - i * .09), 2); put(c, "#eefaf7", LX - 1, gy - lh - 22, 2, 6);
    if (ART.july) { // flag on the lighthouse
      const fx = LX, fy = gy - lh - 34; put(c, "#c9d3e6", fx - 1, fy, 1, 18);
      for (let i = 0; i < 9; i++) put(c, i % 2 ? "#f5f7ff" : "#e0394a", fx, fy + i, 17, 1);
      put(c, "#1c3f94", fx, fy, 7, 5); [[1, 1], [3, 1], [5, 1], [2, 3], [4, 3]].forEach(p => put(c, "#f5f7ff", fx + p[0], fy + p[1], 1, 1));
    }
    if (ART.winter) { put(c, "#f4fcff", LX - tw * .6, gy - 6 - lh, tw * 1.2, 2); put(c, "#f4fcff", LX - gw, gy - 4, gw * 2, 1); for (let x = -L * .4; x < L * .4; x += 5) put(c, "#e4f4fa", LX + x, by - 6 + Math.abs(x) * .16, 6, 3); }
    [.25, .5].forEach(q => { const y = gy + L * .74 * q; put(c, "#22303f", LX - 4, y, 7, 9); put(c, "#ffd45e", LX - 3, y + 1, 5, 7); put(c, "#22303f", LX - 1, y + 1, 1, 7); });
    put(c, "#22303f", LX - 6, by - 17, 11, 16); put(c, "#6d4327", LX - 5, by - 16, 9, 15); put(c, "#ffd45e", LX + 1, by - 9, 1, 2);
    ART.lamp = { x: LX, y: gy - 3 - lh / 2, r: L * .2 };
  }
  function frame() {
    g.drawImage(base, 0, 0); if (ART.july) fireworks();
    const q = ART.lamp, sw = Math.sin(t * .03), dir = sw < 0 ? -1 : 1, len = Math.abs(sw) * W;
    for (let d = 8; d < len; d += 2) { const hh = 2 + d * .13; g.fillStyle = `rgba(255,226,140,${Math.max(0, .34 * (1 - d / (W * 1.05)))})`; g.fillRect(Math.round(q.x + dir * d), Math.round(q.y - hh + d * .05), 2, Math.round(hh * 2)); }
    const r = rnd(77); for (let i = 0; i < (H - horizon) * W / 110; i++) { const y = horizon + 1 + r() * (H - horizon), x = (r() * W + t * (.1 + (y - horizon) * .006)) % W, near = Math.abs(x - W * .56) < 12; if (Math.abs(x - LX) < q.r * (y > H - 30 ? 2.6 : 1.05)) continue; g.fillStyle = near ? "#ffe3a6" : r() > .5 ? "#3c86a0" : "#2a6c8b"; g.fillRect(x | 0, y | 0, 3 + (y - horizon) * .07, 1); }
  }
  // ---- fireworks ----
  const FW = [["#ff5964", "#ffc2c6"], ["#f5f7ff", "#ffe9a3"], ["#5b8cff", "#c3d6ff"]]; let shots = [];
  const shot = age => ({ x: W * (.3 + Math.random() * .66), y: horizon * (.14 + Math.random() * .42), up: 7 + Math.random() * 5 | 0, age, size: 1.5 + Math.random() * 1.3, k: Math.random() * 3 | 0, s: Math.random() * 9999 | 0 });
  function fireworks() {
    if (still) { if (!shots.length) shots = [.42, .6, .9].map((x, i) => ({ x: W * x, y: horizon * (.2 + i % 2 * .18), up: 0, age: 9, size: 1.8, k: i, s: i * 31 + 5 })); }
    else { if (!shots.length) shots = [shot(8), shot(14), shot(20)]; if (shots.length < 7 && Math.random() < .16) shots.push(shot(0)); shots = shots.filter(f => ++f.age < f.up + 28); }
    for (const f of shots) {
      const a = f.age - f.up, [main, tip] = FW[f.k];
      if (a < 0) { const y = f.y + (horizon - f.y) * (-a / f.up) ** 1.6; g.fillStyle = "#ffe9a3"; g.fillRect(f.x | 0, y | 0, 1, 3); continue; }
      const r = rnd(f.s), far = (1 - .86 ** a) * 15 * f.size, n = 72, tower = (x, y) => Math.abs(x - LX) < ART.lamp.r * 1.05 && y > ART.lamp.y - ART.lamp.r * .5;
      for (let i = 0; i < n; i++) { const d = far * [1, .68, .36][i % 3] * (.94 + r() * .12), an = i / n * 6.283 + r() * .1, gone = r() * 10 + 18; if (a > gone) continue; const x = f.x + Math.cos(an) * d, y = f.y + Math.sin(an) * d + a * a * .018; if (y > horizon || tower(x, y)) continue; g.fillStyle = a < 4 || i % 5 === 0 ? tip : main; g.globalAlpha = a > gone - 5 ? .5 : 1; g.fillRect(x | 0, y | 0, a < 20 ? 2 : 1, a < 20 ? 2 : 1); if (i % 3 === 0 && a > 2) { g.globalAlpha = .45; g.fillRect(f.x + Math.cos(an) * d * .86 | 0, f.y + Math.sin(an) * d * .86 | 0, 1, 1); } }
      g.globalAlpha = a < 14 ? .5 : .2; g.fillStyle = main; for (let i = 0; i < 9; i++) { const x = f.x - 12 + r() * 20, y = horizon + 2 + r() * (H - horizon) * .5; if (!tower(x, y) && !tower(x + 5, y)) g.fillRect(x | 0, y | 0, 5, 1); } g.globalAlpha = 1; // glow on the water
    }
  }
  // ---- the sea floor at the bottom of every page ----
  const reef = document.getElementById("reef"), q2 = reef.getContext("2d"); let RW, RH, floor, fish = [], weeds = [];
  function reefSize() {
    RW = reef.width = Math.ceil(innerWidth / 4); RH = reef.height = 70; floor = document.createElement("canvas"); floor.width = RW; floor.height = RH; const c = floor.getContext("2d"), r = rnd(51), top = x => RH - 13 - Math.round(Math.sin(x * .035) * 3 + Math.sin(x * .011 + 1) * 4);
    for (let x = 0; x < RW; x++) { const y = top(x); put(c, "#f0d69b", x, y, 1, 2); put(c, "#d5ae69", x, y + 2, 1, 5); put(c, "#a67f48", x, y + 7, 1, RH); }
    for (let i = 0; i < RW / 5; i++) { const x = r() * RW | 0; put(c, r() > .5 ? "#e7c98a" : "#b98f54", x, top(x) + 3 + r() * 8, 2, 1); }
    const coral = ART.july ? ["#e0394a", "#f5f7ff", "#5b8cff"] : ["#ff7a59", "#ffd45e", "#b070ff"];
    for (let x = 14; x < RW - 10; x += 34 + r() * 40 | 0) {
      const y = top(x), k = coral[r() * 3 | 0], kind = r() * 3 | 0;
      if (kind === 0) for (const [a, b, h] of [[0, 0, 12], [-4, 5, 7], [-4, 5, 1], [4, 3, 8], [-3, 5, 1], [1, 3, 3]]) put(c, shade(k, .85 + (h % 3) * .1), x + a, y - b - h, h === 1 ? 4 : 2, h);
      if (kind === 1) for (let i = 0; i < 7; i++) put(c, shade(k, 1 - i * .07), x - 2 - Math.min(i, 6 - i), y - 7 + i, 5 + Math.min(i, 6 - i) * 2, 1);
      if (kind === 2) { put(c, "#55707e", x - 5, y - 5, 12, 7); put(c, "#7d95a1", x - 4, y - 6, 8, 3); put(c, "#3b5063", x - 5, y, 12, 2); }
    }
    const cx = RW * .7 | 0, cy = top(cx) - 9; put(c, "#3d2413", cx - 1, cy - 1, 17, 12); put(c, "#8a5a34", cx, cy, 15, 10); put(c, "#a8713f", cx, cy, 15, 2); put(c, "#3d2413", cx, cy + 4, 15, 1); put(c, "#ffd45e", cx + 6, cy + 3, 3, 4); // treasure chest
    weeds = Array.from({ length: RW / 15 | 0 }, () => { const x = r() * RW | 0; return { x, y: top(x), h: 8 + r() * 20 | 0, k: r() > .5 ? "#2f9e6b" : "#1f7a5a" }; }).filter(w => w.x < cx - 4 || w.x > cx + 18);
    const fk = ART.july ? [["#e0394a", "#ffc2c6"], ["#f5f7ff", "#b4c4ee"], ["#5b8cff", "#c3d6ff"]] : [["#ff7a59", "#ffd45e"], ["#ffd45e", "#fff6d8"], ["#5fd7dc", "#eefaf7"]];
    fish = Array.from({ length: Math.min(9, 3 + RW / 60 | 0) }, (_, i) => ({ x: r() * RW, y: 8 + r() * 34, v: (.25 + r() * .5) * (i % 2 ? 1 : -1), k: fk[i % 3], big: r() > .6 })); reefFrame();
  }
  function reefFrame() {
    q2.clearRect(0, 0, RW, RH);
    for (const w of weeds) for (let i = 0; i < w.h; i++) put(q2, i % 4 < 2 ? w.k : shade(w.k, 1.25), w.x + Math.sin(t * .05 + i * .28 + w.x) * (i / w.h) * 2.5, w.y - i, 2, 1);
    q2.drawImage(floor, 0, 0);
    for (const f of fish) { f.x += f.v; if (f.x > RW + 12) f.x = -12; if (f.x < -12) f.x = RW + 12; const d = f.v > 0 ? 1 : -1, n = f.big ? 2 : 1, y = f.y + Math.sin(t * .04 + f.y) * 2, b = (a, h, w, e, k) => put(q2, k, f.x + (d > 0 ? a : -a - w) * n, y + h * n, w * n, e * n); b(-3, 0, 6, 3, f.k[0]); b(-2, -1, 4, 5, f.k[0]); b(-2, 1, 4, 1, f.k[1]); b(-5, (t >> 2) % 2 ? -1 : 0, 2, 4, f.k[0]); b(1, 0, 1, 1, "#06121c"); }
    const r = rnd(9); for (let i = 0; i < 16; i++) { const x = r() * RW, s = .3 + r() * .4, y = RH - 14 - ((t * s + r() * RH) % (RH - 14)); put(q2, "#8fd3ea", x + Math.sin(y * .2) * 1.5, y, i % 4 ? 1 : 2, i % 4 ? 1 : 2); }
  }
  // ---- snow ----
  const sn = document.getElementById("snow"), sg = sn.getContext("2d"); let fl = [];
  function snowSize() { sn.width = innerWidth / 3; sn.height = innerHeight / 3; fl = Array.from({ length: Math.min(70, innerWidth / 16) }, () => ({ x: Math.random() * sn.width, y: Math.random() * sn.height, v: .25 + Math.random() * .5, s: Math.random() > .7 ? 2 : 1 })); snow(); }
  function snow() { sg.clearRect(0, 0, sn.width, sn.height); sg.fillStyle = "#f4fcff"; fl.forEach(f => { f.y += f.v; f.x += Math.sin(f.y * .05) * .2; if (f.y > sn.height) { f.y = -2; f.x = Math.random() * sn.width; } sg.fillRect(f.x | 0, f.y | 0, f.s, f.s); }); }
  let last = 0; function loop(n) { if (n - last > 70) { last = n; t++; if (scrollY < innerHeight) frame(); if (reef.getBoundingClientRect().top < innerHeight) reefFrame(); if (ART.winter) snow(); } requestAnimationFrame(loop); }
  return { still, block, icon, size, start() { size(); snowSize(); reefSize(); if (!still) requestAnimationFrame(loop); addEventListener("resize", () => { size(); snowSize(); reefSize(); }); } };
})();
