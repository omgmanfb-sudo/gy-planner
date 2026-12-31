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
function openLog(p, fromT) {
  p = p || {};
  // A free study sitting may have no subject and no chapter; a new log starts on the first subject.
  const s = subj(p.subj) || p.subj === '' ? p.subj : S.study.subjects[0]?.id || '';
  const k = p.kind || 'lec';
  const c = p.ch === undefined ? chap(s, 1) : chap(s, p.ch);
  openModal(`<h2>${p.id ? 'Edit sitting' : 'Log a sitting'}</h2>${p.place ? arrivedLine(p.place) : ''}${fromT ? '<p class="small mute" style="margin-top:0">Add how far you got so your pace stays accurate.</p>' : ''}<form data-form="logSave" class="grid" style="gap:10px"><input type="hidden" name="id" value="${esc(p.id || '')}"><input type="hidden" name="hw" value="${esc(p.hw || '')}">
 <div class="fg"><label class="f"><span>Subject</span>${sel('subj', subjOpts([['', 'No subject']]), s, 'data-ch="logSubj"')}</label><label class="f"><span>Chapter</span><select name="ch" id="logCh">${chOpts(s, p.ch === undefined ? 1 : p.ch)}</select></label><label class="f"><span>Type</span>${sel(
   'kind',
   [
     ['lec', 'Lectures'],
     ['ws', 'Tutorial worksheet'],
     ['tys', 'TYS'],
     ['recap', 'Recap / revision'],
     ['paper', 'Promo paper'],
     ['free', 'Free study'],
     ['hw', 'Homework'],
   ],
   k,
 )}</label></div>
 <div class="fg"><label class="f"><span>Date</span><input type="date" name="date" value="${p.date || today()}"></label><label class="f"><span>Start</span><input type="time" name="start" value="${p.start || ''}" required></label><label class="f"><span>End</span><input type="time" name="end" value="${p.end || clockNow()}" required></label></div>
 <div class="fg"><label class="f"><span>From page / question</span><input type="number" name="from" value="${p.from ?? ''}" inputmode="numeric"></label><label class="f"><span>To</span><input type="number" name="to" value="${p.to ?? ''}" inputmode="numeric"></label><label class="f"><span>Total in chapter</span><input type="number" name="total" value="${(c && c[k] && c[k].t) || ''}" placeholder="pages or questions" inputmode="numeric"></label></div>
 <div class="fg"><label class="f"><span>Focused time (min)</span><input type="number" name="active" value="${p.active ?? ''}" placeholder="all of it" inputmode="numeric"></label><div class="f" style="align-self:end">${p.segs ? segBar(p) : '<span class="small mute">Leave blank if you didn’t take breaks. Timer sittings fill this in.</span>'}</div></div><input type="hidden" name="segs" value="${esc(p.segs ? JSON.stringify(p.segs) : '')}">
 <label class="row"><input type="checkbox" name="complete"> This ${p.hw ? 'homework' : 'part'} is now finished</label><input name="note" placeholder="Note (optional)" value="${esc(p.note || '')}">
 <div class="row"><button class="btn pri">Save</button><button type="button" class="btn" data-act="modalClose">${fromT ? 'Skip' : 'Cancel'}</button>${p.id ? `<span class="sp"></span><button type="button" class="btn danger" data-act="logDel" data-id="${esc(p.id)}">Delete</button>` : ''}</div></form>`);
  if (p.place) drawPlacePics($('#mbox'));
}
ACT.logDel = ds => {
  keepCopy('study', S.study, 'before deleting a sitting');
  hwSitting(S.study.sessions.find(x => x.id === ds.id));
  S.study.sessions = S.study.sessions.filter(x => x.id !== ds.id);
  closeModal();
  save('study');
};
CHG.logSubj = el => {
  const c = $('#logCh');
  if (c) c.innerHTML = chOpts(el.value, el.value ? 1 : null);
};
FORM.logSave = o => {
  const k = o.kind;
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
  let sg = null;
  try {
    sg = o.segs ? JSON.parse(o.segs) : null;
  } catch (e) {}
  if (Array.isArray(sg) && sg.length) x.segs = sg;
  const ac = num(o.active);
  if (ac != null && ac > 0) x.active = Math.round(ac);
  if (o.hw && k === 'hw') x.hw = o.hw;
  const i = S.study.sessions.findIndex(s => s.id === x.id);
  hwSitting(S.study.sessions[i], x);
  const h = x.hw && o.complete ? hwAll().find(y => y.id === x.hw) : null;
  if (h) Object.assign(h, { status: 'done', done: today() });
  if (i >= 0) S.study.sessions[i] = x;
  else S.study.sessions.push(x);
  const c = x.ch ? chap(x.subj, x.ch) : null;
  if (c && c[k]) {
    const p = c[k];
    if (num(o.total)) p.t = num(o.total);
    if (x.to != null) p.d = Math.max(p.d || 0, x.to);
    if (o.complete) {
      p.s = 'done';
      if (p.t) p.d = p.t;
    } else if (p.s !== 'done') p.s = p.t && p.d >= p.t ? 'done' : 'prog';
  }
  closeModal();
  save('study');
  // A new sitting gets its message from the reward (components/rewards.js), if those are on.
  if (i >= 0 || rewardLevel() !== 'all') toast('Logged ' + fM(sitMins(x)) + (sitMins(x) < dur(x.start, x.end) ? ' focused' : ''));
};
const _logSave = FORM.logSave;
FORM.logSave = (o, f) => {
  if (o.kind === 'recap') {
    startRecaps();
    const R = S.study.recap;
    const k = o.subj + ':' + o.ch;
    if (R[k] && !R[k].done.includes(o.date || today())) R[k].done.push(o.date || today());
  }
  const n = S.study.sessions.length;
  const r = _logSave(o, f);
  if (o.pr) {
    let pr = null;
    try {
      pr = JSON.parse(o.pr);
    } catch (e) {}
    const x = o.id ? S.study.sessions.find(y => y.id === o.id) : S.study.sessions[n];
    if (x && Array.isArray(pr)) {
      x.pr = pr;
      S.study._u = Date.now();
      lsSet('study', S.study);
      push('study');
    }
  }
  return r;
};
const _openLog = openLog;
openLog = (p, fromT) => {
  _openLog(p, fromT);
  const f = document.querySelector('#mbox form[data-form=logSave]');
  if (f && p && p.pr && p.pr.length) {
    const h = document.createElement('input');
    h.type = 'hidden';
    h.name = 'pr';
    h.value = JSON.stringify(p.pr);
    f.appendChild(h);
    const n = document.createElement('div');
    n.className = 'small mute';
    n.textContent = 'Pauses: ' + p.pr.join(', ');
    f.insertBefore(n, f.querySelector('label.row'));
  }
};
