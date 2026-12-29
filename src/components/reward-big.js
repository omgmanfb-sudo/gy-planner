// The big win: a full-screen scene with what you finished, your real numbers and a phrase. A tap or any key closes it.

const Big = { box: null, back: null, raf: 0, end: 0, at: 0 };
const BIG_SECS = 5.2,
  STILL_SECS = 8; // a still picture stays a little longer, because nothing moves while you read

function bigProgram(gl, code) {
  const part = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const p = gl.createProgram();
  gl.attachShader(p, part(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'));
  gl.attachShader(p, part(gl.FRAGMENT_SHADER, GLSL_BASE + GLSL_REWARD_TOP + code));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost())
    console.error('reward', gl.getAttachedShaders(p).map(s => gl.getShaderInfoLog(s)).join('\n'));
  return p;
}
// Gets a canvas ready for one scene and returns a function that draws it at a given second, or null when the device can't.
function bigScene(cv, scene, dim) {
  const gl = cv.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: true });
  if (!gl) return null;
  const p = bigProgram(gl, scene.code);
  gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(p, 'a'),
    at = n => gl.getUniformLocation(p, n);
  gl.enableVertexAttribArray(a);
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const [uT, uR, uS, uC, uL, uDim] = ['uT', 'uR', 'uS', 'uC', 'uL', 'uDim'].map(at);
  return (t, quality = 1) => {
    const w = cv.clientWidth,
      h = cv.clientHeight;
    // Never more than about 1.3 million dots, so it stays smooth on a big screen.
    const s = Math.min(devicePixelRatio || 1, 2, Math.sqrt(1.3e6 / (w * h))) * quality;
    const W = Math.round(w * s),
      H = Math.round(h * s);
    if (cv.width !== W || cv.height !== H) Object.assign(cv, { width: W, height: H });
    gl.viewport(0, 0, W, H);
    gl.uniform1f(uT, t);
    gl.uniform2f(uR, w, h);
    gl.uniform1f(uS, s);
    gl.uniform2f(uC, w / 2, h * scene.mid);
    gl.uniform1f(uL, Math.min(w * 0.46, h * scene.size));
    gl.uniform1f(uDim, dim);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}
// Counts a number up on the page.
function countUp(el, from, to, ms, say) {
  const t0 = performance.now();
  const step = now => {
    const k = Math.min(1, (now - t0) / ms),
      e = 1 - Math.pow(1 - k, 4);
    el.textContent = say(Math.round(from + (to - from) * e));
    if (k < 1 && el.isConnected) requestAnimationFrame(step);
  };
  el.textContent = say(from);
  requestAnimationFrame(step);
}
// w: { over, title, to, say, praise, also }. say turns the counted number into words. also: other big wins of the same action.
// scene: one of REWARD_SCENES or SIGHTS. secs: how long it plays.
function bigReward(scene, w, { still = false, late = false } = {}) {
  closeBig(true);
  const speed = late ? 1.35 : 1;
  const box = document.createElement('div');
  box.className = 'bigwin' + (still ? ' still' : '');
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', w.title);
  box.innerHTML = `<canvas aria-hidden="true"></canvas><div class="words" tabindex="-1" style="--in:${still ? 0 : scene.words / speed}s"><p class="over"></p><h2></h2><p class="stat"></p><p class="praise"></p><p class="also"></p></div><p class="hint" style="--in:${still ? 0 : (scene.words + 1) / speed}s">${matchMedia('(pointer:coarse)').matches ? 'Tap anywhere to close' : 'Click or press any key to close'}</p>`;
  const say = (sel, text) => (box.querySelector(sel).textContent = text);
  say('.over', w.over);
  say('h2', w.title);
  say('.stat', w.say(w.to));
  say('.praise', w.praise);
  say('.also', w.also || '');
  Object.assign(Big, { box, back: document.activeElement, at: performance.now() });
  document.body.append(box);
  box.querySelector('.words').focus({ preventScroll: true });
  const draw = bigScene(box.querySelector('canvas'), scene, late ? 0.62 : 1);
  requestAnimationFrame(() => box.classList.add('on'));
  if (still || !draw) {
    draw?.(scene.still);
    Big.end = setTimeout(closeBig, STILL_SECS * 1000);
    return;
  }
  const t0 = performance.now();
  let last = t0,
    cost = 16,
    quality = 1,
    counted = false;
  const frame = now => {
    const t = ((now - t0) / 1000) * speed;
    cost = cost * 0.9 + (now - last) * 0.1;
    last = now;
    if (cost > 30 && quality > 0.5) {
      quality -= 0.1; // a slow device gets a slightly softer picture instead of a jumpy one
      cost = 16;
    }
    draw(t, quality);
    if (!counted && t >= scene.words) {
      counted = true;
      countUp(box.querySelector('.stat'), 0, w.to, 900, w.say);
    }
    if (t > (w.secs || BIG_SECS)) return closeBig();
    Big.raf = requestAnimationFrame(frame);
  };
  Big.raf = requestAnimationFrame(frame);
}
function closeBig(now) {
  const { box, back } = Big;
  if (!box) return;
  cancelAnimationFrame(Big.raf);
  clearTimeout(Big.end);
  hushReward();
  Big.box = null;
  back?.focus?.({ preventScroll: true });
  const gone = () => {
    box.querySelector('canvas').getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext();
    box.remove();
  };
  if (now) return gone();
  box.classList.remove('on');
  setTimeout(gone, 320);
}
// The second press of a double-click on Save doesn't count.
document.addEventListener('pointerdown', e => Big.box?.contains(e.target) && performance.now() - Big.at > 450 && closeBig());
document.addEventListener(
  'keydown',
  e => {
    if (!Big.box || ['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
    e.preventDefault();
    e.stopPropagation();
    closeBig();
  },
  true,
);
