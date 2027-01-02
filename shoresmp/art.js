/* Moving parts over the pictures: fireworks (4th of July) and snow (winter). The pictures are in the img folder. */
const ART = (() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches, sky = document.getElementById("sky"), g = sky.getContext("2d");
  const C = ["255,84,96", "255,255,255", "96,150,255", "255,206,92"]; let W = 0, H = 0, D = 1, bits = [], ups = [], next = 0, flakes = [], last = 0;
  function size() { const b = sky.getBoundingClientRect(); D = Math.min(1.5, devicePixelRatio || 1); W = b.width; H = b.height; sky.width = W * D; sky.height = H * D; flakes = Array.from({ length: Math.min(110, W / 11) }, () => ({ x: Math.random() * W, y: Math.random() * H, v: 18 + Math.random() * 34, r: 1 + Math.random() * 2.2 })); }
  function burst(x, y, big) { const c = C[Math.random() * C.length | 0], c2 = C[Math.random() * C.length | 0], n = big ? 110 : 76, p = (big ? 190 : 135) * Math.min(1, W / 1100 + .35); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = p * (i % 3 ? .82 + Math.random() * .2 : Math.random() * .6); bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 1.2 + Math.random() * .9, c: i % 3 ? c : c2, r: big ? 2 : 1.6 }); } }
  function fire(now, dt) {
    if (now > next) { next = now + 650 + Math.random() * 1100; const narrow = W < 800; ups.push({ x: W * (narrow ? .12 + Math.random() * .76 : .34 + Math.random() * .62), y: H * .62, to: H * (.1 + Math.random() * .2), big: Math.random() > .6 }); }
    g.globalCompositeOperation = "destination-out"; g.fillStyle = `rgba(0,0,0,${Math.min(1, dt * 5.5)})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = "lighter";
    ups = ups.filter(u => { u.y -= (u.y - u.to) * dt * 2.6 + 30 * dt; g.fillStyle = "rgba(255,226,160,.9)"; g.beginPath(); g.arc(u.x, u.y, 1.7, 0, 7); g.fill(); if (u.y < u.to + 14) { burst(u.x, u.y, u.big); return false; } return true; });
    bits = bits.filter(b => { b.t += dt; if (b.t > b.life) return false; const k = Math.exp(-2.1 * dt); b.vx *= k; b.vy = b.vy * k + 46 * dt; b.x += b.vx * dt; b.y += b.vy * dt; const a = (1 - b.t / b.life) * (b.t > b.life * .6 && Math.random() < .3 ? .3 : 1); g.fillStyle = `rgba(${b.c},${a * .16})`; g.beginPath(); g.arc(b.x, b.y, b.r * 3.6, 0, 7); g.fill(); g.fillStyle = `rgba(${b.c},${a})`; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill(); return true; });
    g.globalCompositeOperation = "source-over";
  }
  function snow(dt) { g.clearRect(0, 0, W, H); g.fillStyle = "rgba(255,255,255,.85)"; for (const f of flakes) { f.y += f.v * dt; f.x += Math.sin(f.y * .02 + f.r) * 12 * dt; if (f.y > H) { f.y = -4; f.x = Math.random() * W; } g.beginPath(); g.arc(f.x, f.y, f.r, 0, 7); g.fill(); } }
  function loop(n) { const dt = Math.min(.05, (n - last) / 1000); last = n; if (!document.hidden && scrollY < H) { g.setTransform(D, 0, 0, D, 0, 0); if (api.july) fire(n, dt); else if (api.winter) snow(dt); } requestAnimationFrame(loop); }
  const api = { still, size, start() { size(); addEventListener("resize", size); if (!still && (api.july || api.winter)) requestAnimationFrame(loop); } }; return api;
})();
