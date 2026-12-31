// Draws one picture of the focus timer's space scene with the device's graphics chip (WebGL).

// One canvas is kept for the whole time Orbit is open and moved into whichever card shows it, because setting it up is slow.
const Space = { cv: null, gl: null, progs: {}, sky: null, skyKey: '', soon: null, failed: false };

function spaceSetup() {
  if (Space.gl || Space.failed) return !!Space.gl;
  const cv = document.createElement('canvas');
  cv.className = 'sky';
  cv.setAttribute('aria-hidden', 'true');
  const gl = cv.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: true });
  if (!gl) {
    Space.failed = true; // the card keeps its plain night colours
    return false;
  }
  // The device can take the graphics chip away, for example when a phone app sleeps. Then everything is set up again.
  cv.addEventListener('webglcontextlost', () => {
    Object.assign(Space, { cv: null, gl: null, progs: {}, sky: null, skyKey: '' });
    cv.remove();
  });
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  // Where the browser can, the drawing programs are made in the background, so opening Orbit never waits for them.
  Object.assign(Space, { cv, gl, soon: gl.getExtension('KHR_parallel_shader_compile') });
  return true;
}
const SPACE_CODE = {
  sky: () => GLSL_SKY,
  rush: () => GLSL_RUSH,
  globe: () => GLSL_GLOBE,
  hole: () => GLSL_DEEP_TOP + GLSL_HOLE,
  nebula: () => GLSL_DEEP_TOP + GLSL_NEBULA,
  galaxy: () => GLSL_DEEP_TOP + GLSL_GALAXY,
  comet: () => GLSL_DEEP_TOP + GLSL_COMET_AT,
  pulsar: () => GLSL_DEEP_TOP + GLSL_PULSAR,
  cluster: () => GLSL_DEEP_TOP + GLSL_CLUSTER,
  shell: () => GLSL_DEEP_TOP + GLSL_SHELL,
  remnant: () => GLSL_DEEP_TOP + GLSL_REMNANT,
  oval: () => GLSL_DEEP_TOP + GLSL_OVAL,
  pair: () => GLSL_DEEP_TOP + GLSL_PAIR,
  hoop: () => GLSL_DEEP_TOP + GLSL_HOOP,
};
// Each drawing program is started the first time it is asked for. This says whether it is ready to use.
function spaceReady(name) {
  const { gl, progs, soon } = Space,
    x = (progs[name] ??= startProgram(name));
  if (!x.at && (!soon || gl.getProgramParameter(x.p, soon.COMPLETION_STATUS_KHR))) x.at = finishProgram(name, x.p);
  return !!x.at;
}
function startProgram(name) {
  const { gl } = Space;
  const part = (type, code) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, code);
    gl.compileShader(s);
    return s;
  };
  const p = gl.createProgram();
  gl.attachShader(p, part(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'));
  gl.attachShader(p, part(gl.FRAGMENT_SHADER, GLSL_BASE + SPACE_CODE[name]()));
  gl.bindAttribLocation(p, 0, 'a');
  gl.linkProgram(p);
  return { p, at: null };
}
// Checks a program and lists where its settings go.
function finishProgram(name, p) {
  const { gl } = Space;
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost())
    console.error('space', name, gl.getAttachedShaders(p).map(s => gl.getShaderInfoLog(s)).join('\n'));
  const at = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
  for (let i = 0; i < n; i++) {
    const u = gl.getActiveUniform(p, i);
    at[u.name] = gl.getUniformLocation(p, u.name);
  }
  return at;
}
// Runs one program over the whole card. vals: its settings, each a number or a list of 2 or 3 numbers.
function spacePass(name, vals) {
  const { gl } = Space,
    { p, at } = Space.progs[name];
  gl.useProgram(p);
  for (const k in vals) {
    if (!at[k]) continue;
    const v = vals[k];
    if (!Array.isArray(v)) gl.uniform1f(at[k], +v);
    else if (v.length === 2) gl.uniform2f(at[k], ...v);
    else gl.uniform3f(at[k], ...v);
  }
  if (at.uSky) gl.uniform1i(at.uSky, 0);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
// Draws the still sky into a picture, only when the card's size has changed.
function drawStillSky(w, h, s) {
  const key = [w, h, s].join();
  if (Space.skyKey === key) return;
  const { gl } = Space,
    W = Math.round((w + 2 * SKY_EDGE) * s),
    H = Math.round((h + 2 * SKY_EDGE) * s);
  if (Space.sky) gl.deleteTexture(Space.sky);
  Space.sky = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, Space.sky);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  for (const k of ['WRAP_S', 'WRAP_T']) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl.CLAMP_TO_EDGE);
  for (const k of ['MIN_FILTER', 'MAG_FILTER']) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl.LINEAR);
  const fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, Space.sky, 0);
  gl.viewport(0, 0, W, H);
  gl.disable(gl.BLEND);
  spacePass('sky', { uR: [w + 2 * SKY_EDGE, h + 2 * SKY_EDGE], uS: s, uV: [0, 0], uShake: [0, 0], uZoom: 1, uRoll: 0 });
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteFramebuffer(fb);
  Space.skyKey = key;
}
const placeProgram = id => (DEEP[LOOKS[id].kind] ? LOOKS[id].kind : 'globe');
// One place, as a layer over the sky. it: { id, c: [x, y, radius], g, sun, sunOn, show }.
function drawPlace(it, base, spin) {
  const L = LOOKS[it.id],
    kind = GROUNDS.indexOf(L.kind);
  const common = { ...base, uC: it.c, uG: it.g, uA: rgb(L.a), uB: rgb(L.b), uW: spin.clock, uSeed: L.seed };
  if (kind < 0) return spacePass(L.kind, { ...common, uShow: it.show, uP: L.p, uTilt: L.tilt || 1 });
  spacePass('globe', {
    ...common,
    uK: kind,
    uAir: rgb(L.air),
    uStar: rgb(L.star || SUN),
    uSun: it.sun,
    uSunOn: L.kind === 'star' ? 0 : it.sunOn,
    uRing: L.ring || 0,
    uSpot: L.spot || 0,
    uCity: L.city || 0,
    uTwin: L.twin || 0,
    uLump: L.lump || 0,
    uLong: L.long || 0,
    uTwo: L.two || 0,
    uAx: spin.roll + it.g * 0.8,
    uAy: spin.turn,
  });
}
// scene: { w, h, scale, look: [x, y], f: a moment from logic/flight.js, shake: [x, y], places, spin, travel, streak }
// Returns true when everything was drawn, 'soon' when something is still being made ready, or false when it can't be drawn.
function drawSpace(sc) {
  if (!spaceSetup()) return false;
  const ready = ['sky', 'rush'].map(spaceReady).every(Boolean),
    places = sc.places.filter(p => spaceReady(placeProgram(p.id)));
  if (!ready || (!Space.skyKey && places.length < sc.places.length)) return 'soon';
  const { gl, cv } = Space,
    W = Math.round(sc.w * sc.scale),
    H = Math.round(sc.h * sc.scale);
  if (cv.width !== W || cv.height !== H) Object.assign(cv, { width: W, height: H });
  drawStillSky(sc.w, sc.h, sc.scale);
  gl.bindTexture(gl.TEXTURE_2D, Space.sky);
  gl.viewport(0, 0, W, H);
  const base = { uR: [sc.w, sc.h], uS: sc.scale, uV: sc.look, uZoom: sc.f.zoom, uRoll: sc.f.roll, uShake: sc.shake };
  gl.disable(gl.BLEND);
  spacePass('rush', { ...base, uT: sc.travel, uGo: sc.streak, uBurn: sc.f.burn, uDrift: Math.sin(sc.spin.clock * 0.02) * 26 });
  gl.enable(gl.BLEND);
  for (const it of places) drawPlace(it, base, sc.spin);
  return places.length === sc.places.length || 'soon';
}
