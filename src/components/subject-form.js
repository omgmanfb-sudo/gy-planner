// The dialogs for adding, editing and removing a subject, used from Revision, Settings and the welcome screen.

// Colours offered to new subjects, first unused one first. Any colour can be picked instead.
const SUBJ_COLORS = [
  '#10b981',
  '#3b82f6',
  '#8b5cf6',
  '#f97316',
  '#e5484d',
  '#0891b2',
  '#d946a6',
  '#a16207',
  '#64748b',
];
const nextSubjColor = () => {
  const used = new Set(S.study.subjects.map(s => String(s.color).toLowerCase()));
  return (
    SUBJ_COLORS.find(c => !used.has(c)) || SUBJ_COLORS[S.study.subjects.length % SUBJ_COLORS.length]
  );
};
// Chapter titles from a pasted list, one a line. Bullets and numbering ("1.", "Ch 2:", "-") are dropped, as Orbit numbers chapters itself.
const chapterLines = text =>
  String(text || '')
    .split(/\r?\n/)
    .map(l =>
      l
        .replace(/^\s*[-•*–]\s+/, '')
        .replace(
          /^\s*(?:(?:ch(?:apter|ap)?\.?\s*)?\d+\s*[.):–-]\s+|ch(?:apter|ap)?\.?\s*\d+\s+)/i,
          '',
        )
        .trim(),
    )
    .filter(Boolean);
const subjectForm = s => {
  const n = s ? s.chapters.length : 0;
  return `<h2>${s ? 'Edit ' + esc(s.name) : 'Add a subject'}</h2><form data-form="subjSave" class="grid" style="gap:10px"><input type="hidden" name="id" value="${esc(s?.id || '')}">
 <label class="f"><span>Name</span><input name="name" value="${esc(s?.name || '')}" placeholder="e.g. H2 History" required></label>
 <div class="fg"><label class="f"><span>Syllabus code (optional)</span><input name="code" value="${esc(s?.code || '')}" placeholder="e.g. 9174"></label><label class="f"><span>Colour</span><input type="color" name="color" value="${esc(s?.color || nextSubjColor())}" style="padding:4px"></label></div>
 <label class="row"><input type="checkbox" name="low"${s?.low ? ' checked' : ''}> <span style="flex:1">Lowest priority <span class="small mute">(planned after your other subjects)</span></span></label>
 <label class="f"><span>${n ? `Add more chapters after Ch ${n} (optional)` : 'Chapters (optional)'}, one per line, in order</span><textarea name="chapters" rows="5" placeholder="Paste or type chapter names"></textarea></label>
 <label class="f"><span>How far are you in these chapters?</span>${sel(
   'done',
   [
     ['', 'Not started'],
     ['lec', 'Lectures done'],
     ['ws', 'Lectures and worksheets done'],
   ],
   '',
 )}</label>
 <div class="row"><button class="btn pri">${s ? 'Save' : 'Add subject'}</button><button type="button" class="btn" data-act="closeModal">Cancel</button>${s ? `<span class="sp"></span><button type="button" class="btn danger" data-act="subjDelAsk" data-s="${esc(s.id)}">Remove</button>` : ''}</div></form>`;
};
ACT.subjNew = () => openModal(subjectForm());
ACT.subjEdit = ds => {
  const s = subj(ds.s);
  if (s) openModal(subjectForm(s));
};
FORM.subjSave = o => {
  const name = String(o.name || '').trim();
  if (!name) return toast('Give the subject a name');
  if (
    S.study.subjects.some(
      s => s.id !== o.id && String(s.name).trim().toLowerCase() === name.toLowerCase(),
    )
  )
    return toast(`You already have ${name}`);
  let s = o.id ? subj(o.id) : null;
  if (o.id && !s) {
    closeModal();
    return toast('That subject was removed on another device');
  }
  const isNew = !s;
  if (isNew) {
    s = { id: 's' + uid(), chapters: [] };
    S.study.subjects.push(s);
  }
  Object.assign(s, { name, code: String(o.code || '').trim(), color: o.color, low: !!o.low });
  const titles = chapterLines(o.chapters);
  for (const t of titles) {
    const c = newChapter(s.chapters.length + 1, t);
    if (o.done) c.lec.s = 'done';
    if (o.done === 'ws') c.ws.s = 'done';
    s.chapters.push(c);
  }
  closeModal();
  if (isNew) {
    tabs.study = 'chapters';
    showSubject(s.id);
  }
  save('study');
  if (isNew) location.hash = 'study';
  const added = titles.length
    ? ` with ${titles.length} chapter${titles.length > 1 ? 's' : ''}`
    : '';
  if (!isNew && !titles.length) toast('Saved');
  else
    toast(
      `${isNew ? `Added ${name}${added}` : `Saved ${name}${added.replace('with', 'with another')}`}.${titles.length ? ' It’s in your study queue. Days already planned stay as they are unless you re-plan.' : ' Add its chapters to have it planned.'}`,
      8000,
    );
};
ACT.subjDelAsk = ds => {
  const sub = subj(ds.s);
  openModal(
    `<h2>Remove ${esc(sub.name)}?</h2><p class="small">This removes the subject and all ${sub.chapters.length} of its chapters from your planner. Its sittings, mistakes, papers and homework stay, under its name. Export a backup first if you're unsure.</p><div class="row" style="justify-content:flex-end"><button class="btn" data-act="closeModal">Cancel</button><button class="btn pri danger" data-act="subjDel" data-s="${sub.id}">Remove subject</button></div>`,
  );
};
ACT.subjDel = ds => {
  const sub = subj(ds.s);
  chRenum(sub, [], 'before removing a subject');
  const T = S.logs.timer;
  if (T && T.key?.startsWith(sub.id + ':')) {
    T.key = ''; // a running timer goes on as free study
    save('logs', 1);
  }
  S.study.subjects = S.study.subjects.filter(x => x.id !== ds.s);
  // Its name is kept so sittings, papers and mistakes that stay behind can still say what they were for.
  S.study.gone = { ...S.study.gone, [sub.id]: sub.name };
  save('study');
  closeModal();
  toast('Subject removed');
};
