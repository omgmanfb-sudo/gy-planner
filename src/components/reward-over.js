// Small and medium rewards, drawn over the page without blocking it: a spark around a tick, and a comet for logged time.

const Over = { cv: null, x: null, live: [], raf: 0 };
const clampA = a => Math.max(0, Math.min(1, a));
const outQ = k => 1 - Math.pow(1 - k, 3);
const inOut = k => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

function overStart(item) {
  if (!Over.cv) {
    const cv = (Over.cv = document.createElement('canvas'));
    cv.className = 'overfx';
    cv.setAttribute('aria-hidden', 'true');
    Over.x = cv.getContext('2d');
  }
  if (!Over.cv.isConnected) document.body.append(Over.cv);
  item.t0 = performance.now();
  Over.live.push(item);
  if (!Over.raf) Over.raf = requestAnimationFrame(overFrame);
}
function overFrame(now) {
  const { cv, x } = Over,
    s = Math.min(devicePixelRatio || 1, 2),
    w = innerWidth,
    h = innerHeight;
  if (cv.width !== Math.round(w * s) || cv.height !== Math.round(h * s)) Object.assign(cv, { width: Math.round(w * s), height: Math.round(h * s) });
  x.setTransform(s, 0, 0, s, 0, 0);
  x.clearRect(0, 0, w, h);
  Over.live = Over.live.filter(it => {
    const t = (now - it.t0) / 1000;
    x.save();
    it.draw(x, t, w, h);
    x.restore();
    return t < it.secs;
  });
  Over.raf = Over.live.length ? requestAnimationFrame(overFrame) : 0;
  if (!Over.raf) cv.remove();
}
function glow(x, px, py, r, col, a) {
  if (r <= 0 || a <= 0) return;
  const g = x.createRadialGradient(px, py, 0, px, py, r);
  g.addColorStop(0, col);
  g.addColorStop(1, 'transparent');
  x.globalAlpha = clampA(a);
  x.fillStyle = g;
  x.beginPath();
  x.arc(px, py, r, 0, 7);
  x.fill();
}

// Small: a yellow spark flies once around the tick circle and goes out. Half a second.
function sparkReward(el, col = '#ffe14a') {
  const b = el.getBoundingClientRect(),
    r0 = b.width / 2;
  el.classList.remove('popped');
  void el.offsetWidth;
  el.classList.add('popped');
  overStart({
    secs: 0.72,
    draw(x, t) {
      const q = el.isConnected ? el.getBoundingClientRect() : b,
        cx = q.left + q.width / 2,
        cy = q.top + q.height / 2;
      const k = inOut(Math.min(1, t / 0.46)),
        r = r0 + 5,
        end = -Math.PI / 2 + k * 2 * Math.PI,
        out = clampA((t - 0.4) / 0.32);
      x.lineCap = 'round';
      for (let i = 0; i < 14 && t < 0.62; i++) {
        const a = end - i * 0.11 * Math.sin(Math.PI * Math.min(1, t / 0.46) * 0.9 + 0.15);
        x.globalAlpha = (1 - i / 14) * (1 - out);
        x.fillStyle = col;
        x.beginPath();
        x.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 2.3 * (1 - i / 17), 0, 7);
        x.fill();
      }
      if (t < 0.4) return;
      x.strokeStyle = col;
      x.lineWidth = 1.8;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 2 * Math.PI - Math.PI / 2,
          e = outQ(out),
          near = r + 1 + 9 * e,
          far = near + 5 * (1 - out);
        x.globalAlpha = 1 - out;
        x.beginPath();
        x.moveTo(cx + Math.cos(a) * near, cy + Math.sin(a) * near);
        x.lineTo(cx + Math.cos(a) * far, cy + Math.sin(a) * far);
        x.stroke();
      }
    },
  });
}

// Medium: a comet leaves the button you pressed, swings round and joins your day's orbit.
// from: [x, y]. ring: () => ({ x, y, r, a }) in pixels, where a is the angle it joins at. hit runs when it gets there.
function cometReward(from, ring, col, hit, late) {
  const fly = late ? 0.75 : 1.05,
    trail = [],
    dust = [];
  let landed = false;
  const g0 = ring(),
    side = from[0] < g0.x ? 1 : -1;
  const at = k => {
    const g = ring();
    // The last part of the flight follows the ring, so it slides into orbit instead of hitting it.
    const turn = 1.15,
      a0 = g.a - turn,
      join = [g.x + Math.cos(a0) * g.r, g.y + Math.sin(a0) * g.r];
    if (k > 0.72) {
      const a = a0 + turn * outQ((k - 0.72) / 0.28);
      return [g.x + Math.cos(a) * g.r, g.y + Math.sin(a) * g.r];
    }
    const u = k / 0.72,
      v = 1 - u,
      gap = Math.hypot(join[0] - from[0], join[1] - from[1]);
    const c1 = [from[0] - side * gap * 0.28, from[1] - gap * 0.12],
      c2 = [join[0] + Math.sin(a0) * gap * 0.42, join[1] - Math.cos(a0) * gap * 0.42];
    return [0, 1].map(i => v * v * v * from[i] + 3 * v * v * u * c1[i] + 3 * v * u * u * c2[i] + u * u * u * join[i]);
  };
  const strength = late ? 0.6 : 1;
  overStart({
    secs: fly + 0.95,
    draw(x, t) {
      const k = Math.min(1, t / fly),
        e = k * k * (3 - 2 * k) * 0.6 + k * 0.4,
        [px, py] = at(e);
      if (k < 1) {
        trail.unshift([px, py]);
        if (Math.random() < 0.75) dust.push({ x: px, y: py, vx: (Math.random() - 0.5) * 26, vy: (Math.random() - 0.5) * 26 + 10, t, r: 0.6 + Math.random() * 1.3 });
      } else if (trail.length) trail.length = Math.max(0, trail.length - 3);
      trail.length = Math.min(trail.length, 34);
      x.lineCap = 'round';
      const n = trail.length;
      for (const [wide, c, a] of [[9, col, 0.3], [4.5, col, 0.75], [1.8, '#fff', 0.95]])
        for (let i = 1; i < n; i++) {
          const f = 1 - i / n;
          x.globalAlpha = a * f * f * strength;
          x.strokeStyle = c;
          x.lineWidth = Math.max(0.3, wide * f);
          x.beginPath();
          x.moveTo(...trail[i - 1]);
          x.lineTo(...trail[i]);
          x.stroke();
        }
      for (const d of dust) {
        const age = t - d.t;
        x.globalAlpha = clampA(0.9 - age * 1.5) * strength;
        x.fillStyle = d.r > 1.3 ? '#fff' : col;
        x.beginPath();
        x.arc(d.x + d.vx * age, d.y + d.vy * age, d.r, 0, 7);
        x.fill();
      }
      if (k < 1) {
        glow(x, px, py, 26, col, 0.6 * strength);
        glow(x, px, py, 9, '#fff', strength);
      }
      if (k === 1 && !landed) {
        landed = true;
        hit?.();
      }
      if (landed) {
        const q = clampA((t - fly) / 0.8),
          g = ring();
        x.lineWidth = 3.5 * (1 - q) + 0.5;
        x.strokeStyle = col;
        for (const s of [1, -1]) {
          // The light runs both ways round the ring until it meets itself.
          const reachA = Math.PI * outQ(q);
          x.globalAlpha = 0.85 * (1 - q) * strength;
          x.beginPath();
          x.arc(g.x, g.y, g.r, g.a + s * Math.max(0, reachA - 0.7), g.a + s * reachA, s < 0);
          x.stroke();
        }
        glow(x, px, py, 34 * (1 - q) + 8, '#fff', (1 - q) * 0.7 * strength);
      }
    },
  });
}
