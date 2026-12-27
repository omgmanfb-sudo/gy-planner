// The round button at the top right that updates the widget. Each tap turns its arrow and makes it green, so you can see it worked.

const TAPPED = '#30a852';
// How many taps in a row led to this drawing: 0 when iOS updated the widget by itself. The button's own id carries the count.
const tapCount = () => +(/^update(\d+)$/.exec(args.widgetAction?.id || '') || [])[1] || 0;

function arrowPicture(size, turn, color, back) {
  const c = new DrawContext();
  c.size = new Size(size, size);
  c.opaque = false;
  c.respectScreenScale = true;
  c.setFillColor(new Color(color, back));
  c.fillEllipse(new Rect(0, 0, size, size));
  const mid = size / 2,
    r = size * 0.25;
  const at = (deg, d) => {
    const a = ((deg + turn) * Math.PI) / 180;
    return new Point(mid + d * Math.cos(a), mid + d * Math.sin(a));
  };
  // Three quarters of a circle, clockwise from the right, in short straight steps
  const arc = new Path();
  arc.move(at(0, r));
  for (let deg = 15; deg <= 270; deg += 15) arc.addLine(at(deg, r));
  c.addPath(arc);
  c.setStrokeColor(new Color(color));
  c.setLineWidth(size * 0.085);
  c.strokePath();
  const head = new Path();
  head.move(at(262, r - size * 0.14));
  head.addLine(at(262, r + size * 0.14));
  head.addLine(at(318, r * 1.08));
  head.closeSubpath();
  c.addPath(head);
  c.setFillColor(new Color(color));
  c.fillPath();
  return c.getImage();
}
// iOS fades between the old and new picture by itself. Scriptable has no way to choose another animation.
function updateButton(to, size) {
  if (!to.setAction) return; // Scriptable or iOS too old for buttons
  const n = tapCount();
  to.setAction('Update', { id: 'update' + (n + 1) });
  to.addSpacer(6);
  const i = to.addImage(arrowPicture(size, n * 90, n ? TAPPED : GREY, n ? 0.35 : 0.2));
  i.imageSize = new Size(size, size);
}
