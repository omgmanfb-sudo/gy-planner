// The dialog that divides one sitting between chapters. It opens from the log dialog and saves each part as a sitting of its own.

let splitNow = null; // { p: the whole sitting, fromT, parts: [{ subj, ch, kind, from, to, total, complete, note, hw, mins }] }
const PART_FIELDS = ['subj', 'ch', 'kind', 'from', 'to', 'total', 'note'];
// What the form says about part i. For the log dialog, which has only one, i is ''.
function readPart(f, i = '') {
  const o = Object.fromEntries(PART_FIELDS.map(n => [n, f.elements[n + i].value]));
  return { ...o, complete: f.elements['complete' + i].checked };
}
const wholeOf = f => Object.fromEntries(['date', 'start', 'end', 'active'].map(n => [n, f.elements[n].value]));

ACT.logSplit = (ds, el) => {
  const f = el.closest('form');
  if (!f.reportValidity()) return;
  const p = { ...logNow.p, ...wholeOf(f) },
    total = sitMins({ ...p, active: num(p.active) });
  if (total < 2) return toast('This sitting is too short to split.');
  splitNow = { p, fromT: logNow.fromT, parts: [{ ...readPart(f), hw: p.hw, mins: total }] };
  addPart();
  openSplit();
};
// The new part takes half of the last one's time, and guesses the chapter after it.
function addPart() {
  const { parts } = splitNow,
    last = parts.at(-1),
    from = last.mins > 1 ? last : parts.reduce((a, b) => (b.mins > a.mins ? b : a));
  const mins = Math.floor(from.mins / 2),
    ch = last.ch && chap(last.subj, +last.ch + 1) ? +last.ch + 1 : last.ch,
    kind = last.kind === 'hw' ? 'lec' : last.kind;
  from.mins -= mins;
  parts.push({ subj: last.subj, ch, kind, from: sitFor([last.subj, ch, kind].join(':')).from, mins });
}
function openSplit() {
  const { p, fromT } = splitNow;
  openModal(`<h2>Split this sitting</h2>${p.place ? arrivedLine(p.place) : ''}<form data-form="splitSave" class="grid" style="gap:12px">
 <div class="fg four"><label class="f"><span>Date</span><input type="date" name="date" value="${p.date}" required></label><label class="f"><span>Start</span><input type="time" name="start" value="${p.start}" data-ch="splitWhole" required></label><label class="f"><span>End</span><input type="time" name="end" value="${p.end}" data-ch="splitWhole" required></label><label class="f"><span>Focused time (min)</span><input type="number" name="active" value="${p.active}" placeholder="all of it" inputmode="numeric" data-ch="splitWhole"></label></div>
 ${pausesLine(p)}<div class="splitbar" aria-hidden="true"></div><div class="grid" style="gap:12px" id="splitParts"></div>
 <button type="button" class="btn sm hi" style="justify-self:start" data-act="splitAdd">+ Another chapter</button>
 <div class="row"><button class="btn pri">Save</button><button type="button" class="btn" data-act="modalClose">${fromT ? 'Skip' : 'Cancel'}</button></div></form>`);
  drawParts();
  if (p.place) drawPlacePics($('#mbox'));
  sheetDirty = true; // what you typed in the log dialog is in here, so closing asks first
}
function drawParts() {
  const { parts } = splitNow;
  $('#splitParts').innerHTML = parts
    .map(
      (x, i) =>
        `<section class="card grid splitpart" style="gap:10px" data-part="${i}" role="group" aria-label="Part ${i + 1}"><div class="row"><b>Part ${i + 1}</b><span class="mute small num" data-when></span><span class="sp"></span><button type="button" class="btn sm ghost danger" data-act="splitDrop" data-i="${i}" aria-label="Remove part ${i + 1}">Remove</button></div>
 <div class="partgrid">${whatFields(x, i)}<div class="fg four"><label class="f"><span>Focused minutes</span><input type="number" name="mins${i}" min="1" inputmode="numeric" data-ch="splitMins" data-i="${i}" required></label>${pageFields(x, i)}</div></div>${endFields(x, i)}</section>`,
    )
    .join('');
  nameControls($('#splitParts'));
  showShares();
}
// Puts the minutes, the clock times and the bar in step, without touching the fields you may be typing in next.
function showShares() {
  const { p, parts } = splitNow,
    cuts = cutSitting(p, parts.map(x => x.mins));
  parts.forEach((x, i) => {
    const box = $(`#splitParts [data-part="${i}"]`);
    box.querySelector('[name^=mins]').value = x.mins;
    box.querySelector('[data-when]').textContent = fR(cuts[i].start, cuts[i].end);
  });
  $('.splitbar').innerHTML = parts.map(x => `<i style="flex:${x.mins};background:${scol(x.subj)}"></i>`).join('');
  $('[data-act=splitAdd]').disabled = sumOf(parts.map(x => x.mins)) <= parts.length;
}
const readSplit = () => {
  const f = $('#mbox form');
  Object.assign(splitNow.p, wholeOf(f));
  splitNow.parts.forEach((x, i) => Object.assign(x, readPart(f, i)));
};
ACT.splitAdd = () => {
  readSplit();
  addPart();
  drawParts();
  const box = $('#splitParts').lastElementChild;
  box.scrollIntoView({ block: 'nearest', behavior: spaceStill() ? 'auto' : 'smooth' });
  box.querySelector('[name^=ch]').focus({ preventScroll: true });
};
// Its minutes go to the part before it. With one part left, this is a plain sitting again.
ACT.splitDrop = ds => {
  readSplit();
  const { p, fromT, parts } = splitNow,
    i = +ds.i;
  parts[i ? i - 1 : 1].mins += parts[i].mins;
  parts.splice(i, 1);
  if (parts.length > 1) return drawParts();
  openLog({ ...p, ...parts[0], hw: parts[0].hw }, fromT);
  sheetDirty = true;
};
// The bar takes the colour of the subject you pick.
{
  const _subj = CHG.logSubj;
  CHG.logSubj = el => {
    _subj(el);
    const i = el.closest('[data-part]').dataset.part;
    if (i === '') return;
    splitNow.parts[i].subj = el.value;
    showShares();
  };
}
CHG.splitMins = el => {
  const { parts } = splitNow;
  shareMins(parts.map(x => x.mins), +el.dataset.i, +el.value).forEach((m, i) => (parts[i].mins = m));
  showShares();
};
CHG.splitWhole = el => {
  const { p, parts } = splitNow,
    now = { ...p, ...wholeOf(el.form) },
    total = sitMins({ ...now, active: num(now.active) });
  if (!now.start || !now.end || total < parts.length) return; // still being typed; saving checks it again
  Object.assign(p, now);
  fitMins(parts.map(x => x.mins), total).forEach((m, i) => (parts[i].mins = m));
  showShares();
};
FORM.splitSave = (o, f) => {
  const { p, parts } = splitNow,
    total = sitMins({ start: o.start, end: o.end, active: num(o.active) });
  if (total !== sumOf(parts.map(x => x.mins))) return toast('That time is too short for this many parts.');
  readSplit();
  const cuts = cutSitting(p, parts.map(x => x.mins));
  // The first part takes the place of the sitting being edited, and keeps its reasons for pausing.
  const xs = parts.map((x, i) => keepSitting({ ...x, ...cuts[i], date: p.date, id: i ? '' : p.id, segs: JSON.stringify(cuts[i].segs || ''), pr: i ? '' : JSON.stringify(p.pr || '') }));
  sittingsKept(xs, !!p.id);
};
