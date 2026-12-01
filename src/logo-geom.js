// Geometry of the official CovXess "CX" mark, traced from the supplied artwork.
// Coordinates are in the artwork's own space: 2000 x 1202, y pointing down.
const C = [604, 601], R = 600, r = 245;
const rad = (d) => (d * Math.PI) / 180;
const pt = (rr, deg) => [C[0] + rr * Math.cos(rad(deg)), C[1] + rr * Math.sin(rad(deg))];
// angle where a circle of radius rr meets the gap line x + y = 1360 (upper right)
const termAngle = (rr) => { const s = (1360 - (C[0] + C[1])) / (rr * Math.SQRT2); return Math.asin(s) * 180 / Math.PI - 45; };

export function cShape(steps = 96) {
  const a0 = 45, ao = 360 + termAngle(R), ai = 360 + termAngle(r);
  const pts = [];
  for (let i = 0; i <= steps; i++) pts.push(pt(R, a0 + (ao - a0) * i / steps));
  for (let i = 0; i <= steps; i++) pts.push(pt(r, ai + (a0 - ai) * i / steps));
  return pts;
}
export const BAR = [[1490, 52], [2000, 52], pt(R, 45), pt(r, 45)];
export const LEG = [[1500, 702], [1965, 1162], [1455, 1162], [1248, 955]];
export const DOT = { cx: 608, cy: 601, r: 122 };
export const VIEW = { w: 2000, h: 1202 };
export const toPath = (pts) => 'M' + pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z';
