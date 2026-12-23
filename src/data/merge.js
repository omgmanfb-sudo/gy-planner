// Combines two versions of a section, for "Combine both" after two devices changed it.

// Same contents, whatever order the keys are in.
function sameData(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a).filter(k => a[k] !== undefined),
    kb = Object.keys(b).filter(k => b[k] !== undefined);
  return ka.length === kb.length && ka.every(k => sameData(a[k], b[k]));
}
const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
const isRecords = a => Array.isArray(a) && a.every(x => isObj(x) && x.id != null);
// Things kept whole, never half from each side: a slot's task (its code, label and subject belong together),
// anything with a start and end time, and anything nested deeper than this.
const DEEPEST = 5;
const keptWhole = (x, depth) => depth >= DEEPEST || 'label' in x || ('start' in x && 'end' in x);
// Records keyed by id. '#' keeps number-like ids in list order; a repeated id gets its own key so nothing is dropped.
function byId(xs) {
  const o = {};
  for (const x of xs) {
    let k = '#' + x.id;
    while (k in o) k += '+';
    o[k] = x;
  }
  return o;
}

// mine = this device, theirs = the other version, base = the last version both sides had (null if not known).
// Only one side changed something: that change is kept, deletions included. Both changed the same thing: this device wins.
// With no base, every record from both sides is kept and this device wins wherever they differ.
function mergeSection(mine, theirs, base) {
  const known = base != null;
  const mergeKeys = (a, b, o, keys, depth) => {
    const out = [];
    for (const k of keys) {
      const v = pick(a[k], b[k], o[k], depth + 1);
      if (v !== undefined) out.push([k, v]);
    }
    return out;
  };
  const pick = (a, b, o, depth) => {
    if (known && sameData(a, o)) return b;
    if (known && sameData(b, o)) return a;
    if (a === undefined) return b;
    if (b === undefined) return a;
    if (isObj(a) && isObj(b)) {
      if (keptWhole(a, depth)) return a;
      const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
      return Object.fromEntries(mergeKeys(a, b, isObj(o) ? o : {}, keys, depth));
    }
    if (isRecords(a) && isRecords(b)) {
      const A = byId(a),
        B = byId(b);
      const ids = new Set([...Object.keys(A), ...Object.keys(B)]);
      return mergeKeys(A, B, isRecords(o) ? byId(o) : {}, ids, depth).map(x => x[1]);
    }
    return a;
  };
  return pick(mine, theirs, base ?? undefined, 0);
}
