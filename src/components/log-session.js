// The "Log study session" dialog, used from many pages.

// What to fill in for a task's code: "chem:2:lec" for a chapter, or "hw:" and an id for homework.
function sitFor(key) {
  const [s, n, k] = String(key || '').split(':');
  const own = id => (subj(id) ? id : ''); // a subject that was removed must not turn into another one
  if (s === 'hw') {
    const h = hwAll().find(x => x.id === n);
    return h
      ? { subj: own(h.subj), ch: +h.ch || null, kind: 'hw', hw: h.id, from: '' }
      : { subj: '', ch: null, kind: 'free', from: '' };
  }
  const part = chap(s, n)?.[k];
  return { subj: own(s), ch: n ? +n : null, kind: k || 'free', from: part?.d ? part.d + 1 : '' };
}
const LOG_KINDS = [
  ['lec', 'Lectures'],
  ['ws', 'Tutorial worksheet'],
  ['tys', 'TYS'],
  ['recap', 'Recap / revision'],
  ['paper', 'Promo paper'],
  ['free', 'Free study'],
  ['hw', 'Homework'],
];
// The fields about one chapter. i goes on the end of each name, for a sitting split between chapters.
const whatFields = (p, i = '') =>
  `<div class="fg"><label class="f"><span>Subject</span>${sel('subj' + i, subjOpts([['', 'No subject']]), p.subj, 'data-ch="logSubj"')}</label><label class="f"><span>Chapter</span><select name="ch${i}" data-ch="logWhat">${chOpts(p.subj, p.ch)}</select></label><label class="f"><span>Type</span>${sel('kind' + i, LOG_KINDS, p.kind, 'data-ch="logWhat"')}</label></div>`;
const pageFields = (p, i = '') =>
  `<label class="f"><span>From page / question</span><input type="number" name="from${i}" value="${p.from ?? ''}" inputmode="numeric"></label><label class="f"><span>To</span><input type="number" name="to${i}" value="${p.to ?? ''}" inputmode="numeric"></label><label class="f"><span>Total in chapter</span><input type="number" name="total${i}" value="${p.total ?? chapTotal(p)}" placeholder="pages or questions" inputmode="numeric"></label>`;
const endFields = (p, i = '') =>
  `<label class="row"><input type="checkbox" name="complete${i}"${p.complete ? ' checked' : ''}> This ${p.hw ? 'homework' : 'part'} is now finished</label><input name="note${i}" placeholder="Note (optional)" value="${esc(p.note || '')}">`;
const chapTotal = p => chap(p.subj, p.ch)?.[p.kind]?.t || '';

// A log you haven't saved yet is never replaced by another one.
const logOpen = () => !!document.querySelector('#modal.on form:is([data-form=logSave],[data-form=splitSave])');
let logNow = null; // what the open dialog was given: { p, fromT }
function openLog(p, fromT) {
  p = { ...p };
  // A free study sitting may have no subject and no chapter; a new log starts on the first subject.
  if (!subj(p.subj) && p.subj !== '') p.subj = S.study.subjects[0]?.id || '';
  if (p.ch === undefined) p.ch = 1;
  p.kind ||= 'lec';
  logNow = { p, fromT };
  openModal(`<h2>${p.id ? 'Edit sitting' : 'Log a sitting'}</h2>${p.place ? arrivedLine(p.place) : ''}${fromT ? '<p class="small mute" style="margin-top:0">Add how far you got so your pace stays accurate.</p>' : ''}<form data-form="logSave" data-part class="grid" style="gap:10px"><input type="hidden" name="id" value="${esc(p.id || '')}"><input type="hidden" name="hw" value="${esc(p.hw || '')}">
 ${whatFields(p)}<button type="button" class="btn sm hi" style="justify-self:start" data-act="logSplit">+ Another chapter</button>
 <div class="fg"><label class="f"><span>Date</span><input type="date" name="date" value="${p.date || today()}"></label><label class="f"><span>Start</span><input type="time" name="start" value="${p.start || ''}" required></label><label class="f"><span>End</span><input type="time" name="end" value="${p.end || clockNow()}" required></label></div>
 <div class="fg">${pageFields(p)}</div>
 <div class="fg"><label class="f"><span>Focused time (min)</span><input type="number" name="active" value="${p.active ?? ''}" placeholder="all of it" inputmode="numeric"></label><div class="f" style="align-self:end">${p.segs ? segBar(p) : '<span class="small mute">Leave blank if you didn’t take breaks. Timer sittings fill this in.</span>'}</div></div><input type="hidden" name="segs" value="${esc(p.segs ? JSON.stringify(p.segs) : '')}"><input type="hidden" name="pr" value="${esc(p.pr?.length ? JSON.stringify(p.pr) : '')}">
 ${pausesLine(p)}${endFields(p)}
 <div class="row"><button class="btn pri">Save</button><button type="button" class="btn" data-act="modalClose">${fromT ? 'Skip' : 'Cancel'}</button>${p.id ? `<span class="sp"></span><button type="button" class="btn danger" data-act="logDel" data-id="${esc(p.id)}">Delete</button>` : ''}</div></form>`);
  if (p.place) drawPlacePics($('#mbox'));
}
const pausesLine = p => (p.pr?.length ? `<div class="small mute">Pauses: ${esc(p.pr.join(', '))}</div>` : '');
ACT.logDel = ds => {
  keepCopy('study', S.study, 'before deleting a sitting');
  hwSitting(S.study.sessions.find(x => x.id === ds.id));
  S.study.sessions = S.study.sessions.filter(x => x.id !== ds.id);
  closeModal();
  save('study');
};
CHG.logSubj = el => {
  const c = el.closest('[data-part]').querySelector('[name^=ch]');
  c.innerHTML = chOpts(el.value, el.value ? 1 : null);
  CHG.logWhat(el);
};
// Another chapter or type was picked, so its own page numbers replace the last one's. A page range you already typed stays.
CHG.logWhat = el => {
  const box = el.closest('[data-part]'),
    f = n => box.querySelector(`[name^=${n}]`);
  const p = { subj: f('subj').value, ch: f('ch').value, kind: f('kind').value };
  f('total').value = chapTotal(p);
  if (!f('to').value) f('from').value = sitFor([p.subj, p.ch, p.kind].join(':')).from;
};
const jsonList = t => {
  try {
    const v = JSON.parse(t);
    return Array.isArray(v) && v.length ? v : null;
  } catch (e) {
    return null;
  }
};
// Puts one sitting into your data, with all that follows from it: homework time, chapter progress and recap dates. The caller saves.
function keepSitting(o) {
  const k = o.kind;
  if (k === 'recap') {
    startRecaps();
    const r = S.study.recap[o.subj + ':' + o.ch];
    if (r && !r.done.includes(o.date || today())) r.done.push(o.date || today());
  }
  const x = {
    id: o.id || 's' + uid(),
    date: o.date,
    subj: o.subj,
    ch: o.ch ? +o.ch : null,
    kind: k,
    start: o.start,
    end: o.end,
    from: num(o.from),
    to: num(o.to),
    note: o.note || '',
  };
  const segs = jsonList(o.segs),
    pr = jsonList(o.pr);
  if (segs) x.segs = segs;
  if (pr) x.pr = pr;
  const ac = num(o.active);
  if (ac != null && ac > 0) x.active = Math.round(ac);
  if (o.hw && k === 'hw') x.hw = o.hw;
  const i = S.study.sessions.findIndex(s => s.id === x.id);
  hwSitting(S.study.sessions[i], x);
  const h = x.hw && o.complete ? hwAll().find(y => y.id === x.hw) : null;
  if (h) Object.assign(h, { status: 'done', done: today() });
  if (i >= 0) S.study.sessions[i] = x;
  else S.study.sessions.push(x);
  const p = x.ch ? chap(x.subj, x.ch)?.[k] : null;
  if (p) {
    if (num(o.total)) p.t = num(o.total);
    if (x.to != null) p.d = Math.max(p.d || 0, x.to);
    if (o.complete) {
      p.s = 'done';
      if (p.t) p.d = p.t;
    } else if (p.s !== 'done') p.s = p.t && p.d >= p.t ? 'done' : 'prog';
  }
  return x;
}
// Closes the dialog and saves. A new sitting gets its message from the reward (components/rewards.js), if those are on.
function sittingsKept(xs, edited) {
  closeModal();
  save('study');
  if (!edited && rewardLevel() === 'all') return;
  const mins = xs.reduce((m, x) => m + sitMins(x), 0),
    paused = xs.some(x => sitMins(x) < dur(x.start, x.end));
  toast(`Logged ${fM(mins)}${paused ? ' focused' : ''}${xs.length > 1 ? ` in ${xs.length} parts` : ''}`);
}
FORM.logSave = o => sittingsKept([keepSitting(o)], S.study.sessions.some(x => x.id === o.id));
