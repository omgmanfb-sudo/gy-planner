// A stand-in for the Scriptable iPhone app, so tests can run the widget script in the browser page.
// Runs inside the page: window.runWidget(code, {size, inApp, cloud, keychain, files, answers}) → what was drawn and asked for.
module.exports = () => {
  const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;
  window.runWidget = async (code, o = {}) => {
    const log = { requests: [], alerts: [], widget: null, presented: false, done: false };
    const keychain = o.keychain || {}, files = o.files || {}, answers = (o.answers || []).slice();
    const node = (type, x = {}) => ({ type, kids: [], ...x });
    const box = n => Object.assign(n, {
      addText(t) { if (typeof t !== 'string') throw new Error('addText needs a string'); const k = node('text', { text: t, centerAlignText() { this.align = 'center'; } }); n.kids.push(k); return k; },
      addDate(d) { if (!(d instanceof Date)) throw new Error('addDate needs a date'); const k = node('date', { from: d.getTime(), applyTimerStyle() { this.style = 'timer'; } }); n.kids.push(k); return k; },
      addSpacer(l) { const k = node('spacer', { len: l ?? null }); n.kids.push(k); return k; },
      addImage(p) { const k = node('image', { image: p }); n.kids.push(k); return k; },
      addStack() { const k = box(node('stack', { dir: 'row' })); n.kids.push(k); return k; },
      layoutVertically() { n.dir = 'col'; }, layoutHorizontally() { n.dir = 'row'; }, centerAlignContent() { n.center = true; },
      setPadding(...p) { if (p.length !== 4) throw new Error('setPadding needs 4 numbers'); n.pad = p; }, setAction(title, opt) { n.action = [title, opt]; },
    });
    class Color { constructor(hex, a = 1) { if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error('bad colour ' + hex); this.hex = hex; this.a = a; } static dynamic(l, d) { return { l, d }; } }
    class Size { constructor(w, h) { this.width = w; this.height = h; } }
    class Rect { constructor(x, y, w, h) { if (![x, y, w, h].every(Number.isFinite) || w < 0 || h < 0) throw new Error('bad rectangle ' + [x, y, w, h]); Object.assign(this, { x, y, width: w, height: h }); } }
    class Point { constructor(x, y) { if (![x, y].every(Number.isFinite)) throw new Error('bad point'); this.x = x; this.y = y; } }
    class Path { constructor() { this.points = []; } addRoundedRect(r) { this.rect = r; } move(p) { this.points.push(p); } addLine(p) { this.points.push(p); } closeSubpath() {} }
    // Remembers what was drawn, in order
    class DrawContext {
      constructor() { this.ops = []; }
      setFillColor(c) { this.color = c; } setTextColor(c) { this.ink = c; } setFont(f) { this.font = f; }
      setTextAlignedRight() {} addPath(p) { this.path = p; }
      setStrokeColor(c) { this.line = c; } setLineWidth(w) { this.lineWidth = w; }
      strokePath() { this.ops.push({ op: 'line', points: this.path.points, width: this.lineWidth, color: this.line }); }
      fillPath() { this.ops.push(this.path.rect ? { op: 'block', ...this.path.rect, color: this.color } : { op: 'shape', points: this.path.points, color: this.color }); }
      fillRect(r) { this.ops.push({ op: 'rect', ...r, color: this.color }); }
      fillEllipse(r) { this.ops.push({ op: 'dot', ...r, color: this.color }); }
      drawTextInRect(t, r) { this.ops.push({ op: 'text', text: t, ...r, color: this.ink, font: this.font }); }
      getImage() { return { size: this.size, ops: this.ops, clear: this.opaque === false }; }
    }
    class ListWidget { constructor() { box(Object.assign(this, node('widget', { dir: 'col' }))); } async presentLarge() { log.presented = true; } }
    const Font = new Proxy({}, { get: (_, k) => size => ({ k, size }) });
    class Request {
      constructor(url) { this.url = url; this.method = 'GET'; }
      async loadString() {
        log.requests.push({ url: this.url, method: this.method, auth: this.headers.Authorization || '', body: this.body || '' });
        const r = o.cloud ? await o.cloud(this) : null;
        if (!r) throw new Error('The Internet connection appears to be offline.');
        this.response = { statusCode: r[0] };
        return JSON.stringify(r[1]);
      }
    }
    class Alert {
      constructor() { this.fields = []; }
      addTextField(p, t) { this.fields.push(t); } addSecureTextField(p, t) { this.fields.push(t); }
      addAction() {} addCancelAction() {}
      async presentAlert() { log.alerts.push(this.title + ': ' + this.message); if (!this.fields.length) return 0; const a = answers.shift(); if (!a) return -1; this.fields = a; return 0; }
      textFieldValue(i) { return this.fields[i]; }
    }
    const env = {
      Color, Size, Rect, Point, Path, DrawContext, ListWidget, Font, Request, Alert,
      Keychain: { contains: k => k in keychain, get: k => keychain[k], set: (k, v) => { keychain[k] = v; }, remove: k => { delete keychain[k]; } },
      FileManager: { local: () => ({ documentsDirectory: () => '/docs', joinPath: (a, b) => a + '/' + b, fileExists: p => p in files, remove: p => { delete files[p]; }, readString: p => { if (!(p in files)) throw new Error('no file'); return files[p]; }, writeString: (p, t) => { files[p] = t; } }) },
      URLScheme: { forRunningScript: () => 'scriptable:///run/Orbit' },
      Device: { isPad: () => false, screenSize: () => new Size(402, o.screen || 874) },
      Script: { setWidget: w => { log.widget = w; }, complete: () => { log.done = true; } },
      args: { widgetParameter: o.param ?? null, widgetAction: o.tapped ? { id: o.tapped } : null },
      config: { runsInWidget: !o.inApp, runsInApp: !!o.inApp, widgetFamily: o.inApp ? null : o.size || 'medium' },
      // Scriptable has none of these, so the widget must not need them:
      document: undefined, window: undefined, localStorage: undefined, navigator: undefined, fetch: undefined,
    };
    await new AsyncFunction(...Object.keys(env), code)(...Object.values(env));
    const texts = [];
    (function walk(n) { if (!n) return; if (n.type === 'text') texts.push(n.text); n.kids.forEach(walk); })(log.widget);
    return { ...log, texts, keychain, files, refresh: log.widget?.refreshAfterDate?.getTime() ?? null, tap: log.widget?.url };
  };
};
