// Small pictures of the focus timer's places, drawn once by the graphics chip and then kept. Unexplored places are dark outlines.

const PlacePics = { got: new Map(), jobs: new Set(), raf: 0 };
const picKey = (id, size, dark) => `${id}|${size}|${dark ? 1 : 0}`;

// An empty picture. drawPlacePics fills it in. size: its width in pixels on the screen.
function placePic(id, size, explored) {
  const L = LOOKS[id],
    url = PlacePics.got.get(picKey(id, size, !explored));
  // The colours behind it are what a device without WebGL shows.
  const plain = explored ? `background-image:radial-gradient(circle at 38% 34%,${L.a},${L.b} 46%,transparent 47%)` : '';
  return `<span class="ppic${explored ? '' : ' dark'}" style="--s:${size}px;${url || !Space.failed ? '' : plain}"><img alt="" data-pic="${id}" data-size="${size}"${explored ? '' : ' data-dark="1"'}${url ? ` src="${url}"` : ''}></span>`;
}
// Only the pictures near the screen are drawn, a few at a time, so a long list never holds up scrolling.
const picWatch = new IntersectionObserver(
  es => {
    for (const e of es) {
      if (!e.isIntersecting) continue;
      picWatch.unobserve(e.target);
      PlacePics.jobs.add(e.target);
    }
    PlacePics.raf ||= requestAnimationFrame(drawSomePics);
  },
  { rootMargin: '300px' },
);
function drawPlacePics(box) {
  if (!box || !spaceSetup()) return;
  for (const im of box.querySelectorAll('img[data-pic]:not([src])')) picWatch.observe(im);
}
function drawSomePics() {
  const P = PlacePics,
    until = performance.now() + 8;
  P.raf = 0;
  const first = [...P.jobs].sort((a, b) => !!b.closest('#mbox') - !!a.closest('#mbox')); // an open dialog goes before the page behind it
  for (const im of first) {
    if (performance.now() > until) break;
    const { pic, size, dark } = im.dataset;
    if (im.isConnected) {
      if (!Space.gl || !spaceReady(placeProgram(pic))) continue; // its drawing code is still being made ready
      im.src = pictureOf(pic, +size, !!dark);
    }
    P.jobs.delete(im);
  }
  if (P.jobs.size && !Space.failed) P.raf = requestAnimationFrame(drawSomePics);
}
function pictureOf(id, size, dark) {
  const key = picKey(id, size, dark);
  if (!PlacePics.got.has(key)) PlacePics.got.set(key, paintPicture(id, size, dark));
  return PlacePics.got.get(key);
}
// Draws the place on its own, away from the screen, and returns it as an image address.
function paintPicture(id, size, dark) {
  const { gl } = Space,
    n = Math.round(size * Math.min(devicePixelRatio || 1, 2)),
    L = LOOKS[id],
    far = DEEP[L.kind]?.size[0];
  const wide = L.kind === 'star' ? 1.4 : L.lump ? 1.35 : reach(L); // room for a star's glow, and for the bumps of an uneven rock
  const r = far ? size * 0.47 * Math.min(1, far / reach(L)) : (size * 0.44) / Math.max(1, wide * 0.9);
  const tex = gl.createTexture(),
    fb = gl.createFramebuffer(),
    px = new Uint8Array(n * n * 4);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  gl.bindTexture(gl.TEXTURE_2D, null); // a black hole bends the sky behind it, and there is none here
  gl.viewport(0, 0, n, n);
  gl.disable(gl.BLEND);
  const base = { uR: [size, size], uS: n / size, uV: [size / 2, size / 2], uZoom: 1, uRoll: 0, uShake: [0, 0] };
  drawPlace({ id, c: [size / 2, size / 2, r], g: 0, sun: [0, 0], sunOn: 0, show: 1 }, base, { clock: 60, turn: 0.6, roll: 0.2 });
  gl.readPixels(0, 0, n, n, gl.RGBA, gl.UNSIGNED_BYTE, px);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteFramebuffer(fb);
  gl.deleteTexture(tex);
  const cv = document.createElement('canvas');
  cv.width = cv.height = n;
  const c = cv.getContext('2d'),
    out = c.createImageData(n, n);
  if (dark) outline(L.kind === 'star' ? disc(n, (r * n) / size) : shapeOf(px, n), out.data, n);
  else fullColour(px, out.data, n);
  c.putImageData(out, 0, 0);
  return cv.toDataURL();
}
const PIC_NIGHT = [6, 6, 16]; // the dark behind every picture
// The graphics chip counts rows from the bottom, so both of these turn the picture over.
function fullColour(px, out, n) {
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = ((n - 1 - y) * n + x) * 4,
        o = (y * n + x) * 4,
        rest = 1 - px[i + 3] / 255;
      for (let k = 0; k < 3; k++) out[o + k] = Math.min(255, px[i + k] + PIC_NIGHT[k] * rest);
      out[o + 3] = 255;
    }
}
// How solid the place is at each point, 0 to 1. A star's glow has no edge, so a star is a plain disc.
function shapeOf(px, n) {
  const solid = new Float32Array(n * n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = ((n - 1 - y) * n + x) * 4;
      solid[y * n + x] = smooth(clamp01((Math.max(px[i], px[i + 1], px[i + 2], px[i + 3] * 0.7) - 40) / 50));
    }
  return solid;
}
const disc = (n, r) => Float32Array.from({ length: n * n }, (_, i) => clamp01(r - Math.hypot((i % n) + 0.5 - n / 2, Math.floor(i / n) + 0.5 - n / 2) + 0.5));
// Fills that shape with one dark colour and draws a lighter line around it.
function outline(solid, out, n) {
  const w = Math.max(1, Math.round(n / 56)),
    at = (x, y) => (x < 0 || y < 0 || x >= n || y >= n ? 0 : solid[y * n + x]);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const s = solid[y * n + x],
        inner = Math.min(at(x - w, y), at(x + w, y), at(x, y - w), at(x, y + w)),
        edge = s * (1 - inner),
        o = (y * n + x) * 4;
      for (let k = 0; k < 3; k++) out[o + k] = PIC_NIGHT[k] + s * ([36, 35, 58][k] - PIC_NIGHT[k]) + edge * [92, 90, 122][k];
      out[o + 3] = 255;
    }
}
