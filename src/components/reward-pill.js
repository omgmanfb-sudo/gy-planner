// The message under a medium reward: a small ring of today's studying, your real numbers and a phrase.

// w: { title, from, to, plan, praise, extra } with from, to and plan in minutes studied today. extra: one more line, such as a planet you reached.
function rewardPill(w, still) {
  document.querySelector('.rpill')?.remove();
  const el = document.createElement('div'),
    part = m => Math.min(1, m / Math.max(1, w.plan || w.to));
  el.className = 'rpill' + (still ? ' still' : '');
  el.setAttribute('role', 'status');
  el.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20" class="rt"/><circle cx="24" cy="24" r="20" class="rv" pathLength="100" transform="rotate(-90 24 24)" style="--from:${(1 - part(w.from)) * 100};--to:${(1 - part(w.to)) * 100}"/><circle cx="24" cy="24" r="9.5" class="rp"/></svg><div><b></b><span class="n" aria-hidden="true"></span><span class="vh"></span><i></i><i class="x"></i></div>`;
  const put = (s, t) => (el.querySelector(s).textContent = t || ''),
    say = m => (w.plan ? `${fM(m)} of ${fM(w.plan)} today` : `${fM(m)} today`);
  put('b', w.title);
  put('.n', say(still ? w.to : w.from));
  put('.vh', say(w.to)); // screen readers get the final number, not the counting
  put('i', w.praise);
  put('.x', w.extra);
  document.body.append(el);
  let gone;
  const bye = ms => {
    clearTimeout(gone);
    gone = setTimeout(() => {
      el.classList.add('bye');
      setTimeout(() => el.remove(), 300);
    }, ms);
  };
  bye(6000);
  return {
    // Fills the ring and counts up, once the comet has arrived.
    fill() {
      el.classList.add('full');
      if (!still) countUp(el.querySelector('.n'), w.from, w.to, 700, say);
      bye(w.extra ? 5600 : 4200);
    },
    ring() {
      const b = el.querySelector('svg').getBoundingClientRect();
      return { x: b.left + b.width / 2, y: b.top + b.height / 2, r: b.width * (20 / 48), a: -Math.PI / 2 + part(w.to) * 2 * Math.PI };
    },
  };
}
