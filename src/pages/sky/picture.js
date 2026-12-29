// Draws your sky on a canvas: the stars, the joined constellations and the names, and flies closer to one subject.

// The canvas is kept while Orbit is open and put back each time the page is redrawn.
// cam: the middle of the view and how close it is. born: when each new star or constellation started to appear.
const Sky = { cv: null, x: null, map: null, w: 0, h: 0, s: 1, cam: null, from: null, to: null, flyAt: 0, raf: 0, last: 0, again: false, back: null, backKey: '', born: {}, glow: {}, pick: null, made: null, cost: 0 };
const SKY_FLY = 0.9; // seconds to go closer or back

const skySide = () => Sky.map?.regions.find(r => r.id === skyView);
function skyCam() {
  const wide = Sky.w / Sky.h,
    r = skySide();
  return r ? { x: r.x + r.w / 2, y: r.y + r.h / 2, z: Math.min(wide / r.w, 1 / r.h) } : { x: wide / 2, y: 0.5, z: 1 };
}
const skyAt = (x, y) => [(x - Sky.cam.x) * Sky.cam.z * Sky.h + Sky.w / 2, (y - Sky.cam.y) * Sky.cam.z * Sky.h + Sky.h / 2];
const starSize = s => (s.kind === 'work' ? 4 : s.kind === 'rest' ? 0.9 : 1.2 + 2.3 * s.big) * Math.pow(Sky.cam.z, 0.42) * Math.min(1.25, Math.max(0.8, Math.min(Sky.w, Sky.h) / 560));

// Where on the picture a tap was. A larger text size zooms the page, so it goes by how big the picture is on the screen.
function skyPoint(e) {
  const r = Sky.cv.getBoundingClientRect();
  return [((e.clientX - r.left) * Sky.w) / r.width, ((e.clientY - r.top) * Sky.h) / r.height];
}
// Puts the canvas in its box and starts drawing.
function showSky(box) {
  if (!Sky.cv) {
    Sky.cv = document.createElement('canvas');
    Sky.x = Sky.cv.getContext('2d');
    Sky.cv.addEventListener('click', e => skyTap(...skyPoint(e)));
    Sky.cv.addEventListener('pointermove', e => e.pointerType === 'mouse' && (Sky.cv.style.cursor = !skySide() || skyHit(...skyPoint(e)) ? 'pointer' : ''));
  }
  Sky.cv.setAttribute('aria-hidden', 'true'); // the same is written below the picture
  box.prepend(Sky.cv);
  skyResize.disconnect();
  skyResize.observe(box);
  skyMeasure(box);
}
function skyMeasure(box) {
  const w = box.clientWidth,
    h = box.clientHeight;
  if (!w || !h) return;
  const zoom = box.getBoundingClientRect().width / w || 1,
    made = Sky.made; // the page has just worked it out for its list
  Sky.made = null;
  Object.assign(Sky, { w, h, s: Math.min((devicePixelRatio || 1) * zoom, 2), map: made?.wide === w / h ? made.map : skyMap(w / h) });
  Object.assign(Sky.cv, { width: Math.round(w * Sky.s), height: Math.round(h * Sky.s) });
  if (Sky.pick) Sky.pick = Sky.map.stars.find(s => s.id === Sky.pick.id) || Sky.map.chapters.find(c => c.subj === Sky.pick.subj && c.title === Sky.pick.title) || null;
  Object.assign(Sky, { cam: skyCam(), to: null, again: true });
  skyBack();
  skyDraw(performance.now());
  Sky.raf ||= requestAnimationFrame(skyFrame);
}
const skyResize = new ResizeObserver(([e]) => {
  if (Math.abs(e.contentRect.width - Sky.w) + Math.abs(e.contentRect.height - Sky.h) > 1) skyMeasure(e.target);
});
// The empty night is slow to draw, so it is made once for each size and kept as a picture.
function skyBack() {
  const key = Sky.w + 'x' + Sky.h;
  if (Sky.backKey === key) return;
  Sky.backKey = key;
  Sky.back = null;
  const cv = document.createElement('canvas');
  cv.className = 'skyback';
  Sky.cv.after(cv);
  bigScene(cv, SKY_BACK, 1)?.(0);
  if (cv.width > 300 || cv.height > 150) {
    Sky.back = Object.assign(document.createElement('canvas'), { width: cv.width, height: cv.height });
    Sky.back.getContext('2d').drawImage(cv, 0, 0);
    cv.getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext();
  }
  cv.remove();
}
// A colour mixed with white. k: how much white, from 0 to 1.
const paler = (col, k) => `rgb(${rgb(col).map(v => Math.round(255 * (v + (1 - v) * k)))})`;
// The glow of a star in one colour, drawn once and used for every star of that colour.
function skyGlow(col) {
  if (Sky.glow[col]) return Sky.glow[col];
  const cv = Object.assign(document.createElement('canvas'), { width: 96, height: 96 }),
    x = cv.getContext('2d'),
    g = x.createRadialGradient(48, 48, 0, 48, 48, 48);
  g.addColorStop(0, paler(col, 0.5));
  g.addColorStop(0.14, paler(col, 0.18));
  g.addColorStop(1, paler(col, 0));
  x.fillStyle = g;
  x.fillRect(0, 0, 96, 96);
  // Fades faster near the middle, the way light does.
  x.globalCompositeOperation = 'destination-in';
  const f = x.createRadialGradient(48, 48, 0, 48, 48, 48);
  [[0, 1], [0.12, 0.8], [0.28, 0.36], [0.55, 0.1], [1, 0]].forEach(([p, a]) => f.addColorStop(p, `rgba(0,0,0,${a})`));
  x.fillStyle = f;
  x.fillRect(0, 0, 96, 96);
  return (Sky.glow[col] = cv);
}

function skyFrame(now) {
  Sky.raf = 0;
  if (!Sky.cv.isConnected) return;
  Sky.raf = requestAnimationFrame(skyFrame);
  const busy = Sky.to || Sky.again || Object.keys(Sky.born).length;
  // The stars twinkle about 30 times a second, and rest after a minute without a touch or with animations off.
  // On a slow device they twinkle less often, so the page stays quick.
  if (!busy && (spaceStill() || now - Sky.last < Math.max(32, Sky.cost * 4) || now - SpaceView.touched > 60000)) return;
  Sky.last = now;
  Sky.again = false;
  if (Sky.to) {
    const k = spaceStill() ? 1 : Math.min(1, (now - Sky.flyAt) / 1000 / SKY_FLY),
      e = inOut(k),
      mix = (a, b) => a + (b - a) * e,
      z = Math.exp(mix(Math.log(Sky.from.z), Math.log(Sky.to.z)));
    // Moves sideways in step with the zoom, so it flies straight to its goal.
    const f = Math.abs(Sky.to.z - Sky.from.z) < 0.01 ? e : (1 / Sky.from.z - 1 / z) / (1 / Sky.from.z - 1 / Sky.to.z);
    Sky.cam = { x: Sky.from.x + (Sky.to.x - Sky.from.x) * f, y: Sky.from.y + (Sky.to.y - Sky.from.y) * f, z };
    if (k === 1) Sky.to = null;
  }
  const t0 = performance.now();
  skyDraw(now);
  Sky.cost = Sky.cost * 0.8 + (performance.now() - t0) * 0.2;
}
const skyFly = () => Object.assign(Sky, { from: Sky.cam, to: skyCam(), flyAt: performance.now(), again: true });

// How far a star or constellation has appeared, from 0 to 1. Everything already there is 1.
function skyBorn(id, now, secs) {
  const t0 = Sky.born[id];
  if (t0 == null) return 1;
  const k = (now - t0) / 1000 / secs;
  if (k >= 1) delete Sky.born[id];
  return Math.max(0, Math.min(1, k));
}
function skyDraw(now) {
  const { x, w, h, s, map, cam } = Sky,
    side = skySide(),
    close = Math.max(0, Math.min(1, (cam.z - 1) / 0.6)),
    t = now / 1000,
    still = spaceStill();
  x.setTransform(s, 0, 0, s, 0, 0);
  x.globalAlpha = 1;
  x.globalCompositeOperation = 'source-over';
  x.clearRect(0, 0, w, h);
  if (Sky.back) {
    // It comes closer too, but less, because it is much further away.
    const z = 1.02 + 0.13 * close,
      wide = w / h;
    x.drawImage(Sky.back, -(w * (z - 1)) * Math.min(1, Math.max(0, cam.x / wide)), -(h * (z - 1)) * Math.min(1, Math.max(0, cam.y)), w * z, h * z);
  }
  const near = id => (!side || id === side.id ? 1 : 1 - 0.75 * close);
  for (const c of map.chapters) if (c.done) skyLines(x, c, skyBorn('join:' + c.subj + c.title, now, 1.6), near(c.subj));
  x.globalCompositeOperation = 'lighter';
  for (const st of map.stars) {
    const k = skyBorn(st.id, now, 1.1);
    if (!k) continue;
    const [px, py] = skyAt(st.x, st.y);
    if (px < -40 || py < -40 || px > w + 40 || py > h + 40) continue;
    const seed = st.x * 91 + st.y * 57,
      tw = still ? 1 : 0.86 + 0.14 * Math.sin(t * (1 + (seed % 1) * 1.6) + seed * 9),
      flare = k < 1 ? Math.sin(Math.PI * Math.sqrt(k)) * 2.2 : 0,
      r = starSize(st) * (k < 1 ? outQ(k) : 1);
    skyStar(x, px, py, r, st, tw * near(st.subj) * (st.kind === 'rest' ? 0.55 : 1), flare);
  }
  x.globalCompositeOperation = 'source-over';
  skyNames(x, close, side);
  if (Sky.pick) skyRing(x, still ? 1 : 0.8 + 0.2 * Math.sin(t * 3));
}
function skyStar(x, px, py, r, st, a, flare) {
  const g = skyGlow(st.col),
    R = r * (7 + flare * 3);
  x.globalAlpha = Math.min(1, a * 0.95);
  x.drawImage(g, px - R, py - R, R * 2, R * 2);
  x.fillStyle = '#fff';
  x.globalAlpha = Math.min(1, a);
  x.beginPath();
  x.arc(px, py, r * 0.6 + flare * 0.5, 0, 7);
  x.fill();
  if (st.kind !== 'work' && !flare) return;
  // Finished papers and homework, and stars that are just appearing, have four rays.
  const L = r * (st.kind === 'work' ? 4.6 : 1) + flare * 9;
  x.globalAlpha = Math.min(1, a * 0.8);
  x.beginPath();
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4 - Math.PI / 2,
      d = i % 2 ? r * 0.42 : L;
    x.lineTo(px + Math.cos(ang) * d, py + Math.sin(ang) * d);
  }
  x.fill();
}
// k: how much of the constellation is drawn. One line follows another.
function skyLines(x, c, k, a) {
  if (!k) return;
  const n = c.fig.lines.length;
  x.strokeStyle = paler(c.col, 0.4);
  x.lineWidth = Math.max(0.9, 1.15 * Math.pow(Sky.cam.z, 0.35));
  x.lineCap = 'round';
  x.globalAlpha = (k < 1 ? 0.9 : 0.5) * a;
  x.beginPath();
  c.fig.lines.forEach(([i, j], q) => {
    const part = Math.max(0, Math.min(1, k * (n + 1) - q)),
      [ax, ay] = skyAt(...c.at[i]),
      [bx, by] = skyAt(...c.at[j]),
      gap = Math.min(0.2, 6 / Math.hypot(bx - ax, by - ay)); // the line stops just short of its stars
    if (part <= 0) return;
    const to = gap + (1 - 2 * gap) * part;
    x.moveTo(ax + (bx - ax) * gap, ay + (by - ay) * gap);
    x.lineTo(ax + (bx - ax) * to, ay + (by - ay) * to);
  });
  x.stroke();
}
// The subjects' names from far away, the chapters' names from close by.
function skyNames(x, close, side) {
  const { size, font } = Sky.type ?? skyType();
  x.textAlign = 'center';
  x.shadowColor = '#000';
  x.shadowBlur = 6;
  if (close < 1) {
    x.font = `600 ${size * 1.15}px ${font}`;
    x.fillStyle = '#e4e2f0';
    x.globalAlpha = 1 - close;
    for (const r of Sky.map.regions) x.fillText(r.name, ...skyAt(r.x + r.w / 2, r.y + r.h * 0.05).map((v, i) => v + i * size * 0.6));
  }
  if (close > 0.5 && side) {
    x.font = `${size}px ${font}`;
    x.fillStyle = '#d8d5e6';
    x.globalAlpha = (close - 0.5) * 2;
    for (const c of Sky.map.chapters) {
      if (c.subj !== side.id || !(c.done || c.count)) continue;
      const [px, py] = skyAt(c.mid[0], c.mid[1] + c.r * 1.12);
      x.fillText(skyFit(x, c.title, c.wide * Sky.cam.z * Sky.h * 0.94), px, py + size * 1.1);
    }
  }
  x.shadowBlur = 0;
}
// The page's own letters and text size.
function skyType() {
  const st = getComputedStyle(Sky.cv.parentNode);
  return { size: parseFloat(st.fontSize), font: st.fontFamily };
}
function skyFit(x, text, max) {
  if (x.measureText(text).width <= max) return text;
  let n = text.length;
  while (n > 1 && x.measureText(text.slice(0, n).trimEnd() + '…').width > max) n--;
  return text.slice(0, n).trimEnd() + '…';
}
function skyRing(x, a) {
  const p = Sky.pick,
    [px, py] = p.fig ? skyAt(...p.mid) : skyAt(p.x, p.y);
  x.globalAlpha = a * (p.fig ? 0.35 : 0.9);
  x.strokeStyle = '#ffe14a';
  x.lineWidth = 1.5;
  x.beginPath();
  x.arc(px, py, p.fig ? p.r * 1.12 * Sky.cam.z * Sky.h : starSize(p) * 2 + 7, 0, 7);
  x.stroke();
}
// What is under your finger: the nearest star, or else the chapter around it.
function skyHit(mx, my) {
  const side = skySide();
  let best = null,
    d0 = 20;
  for (const s of Sky.map.stars) {
    if (s.kind === 'rest' || (side && s.subj && s.subj !== side.id)) continue;
    const [x, y] = skyAt(s.x, s.y),
      d = Math.hypot(x - mx, y - my);
    if (d < d0) [best, d0] = [s, d];
  }
  return best || Sky.map.chapters.find(c => {
    const [x, y] = skyAt(...c.mid);
    return c.subj === side?.id && (c.done || c.count) && Math.hypot(x - mx, y - my) < c.r * 1.15 * Sky.cam.z * Sky.h;
  });
}
