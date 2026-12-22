const W = 2000,
  H = 1230,
  mk = (w = W, h = H) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };
let sd = 11;
const rnd = () => {
  sd = (sd * 16807) % 2147483647;
  return sd / 2147483647;
};
const NIGHT = location.hash === '#night',
  BODY = mk(),
  bd = BODY.getContext('2d');
bd.translate(0, 70);
const I = mk(),
  g = I.getContext('2d');
g.translate(0, 70);
function bez(p, t) {
  const u = 1 - t;
  return [0, 1].map(
    (k) => u * u * u * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t * t * t * p[3][k],
  );
}
function ribbon(c, p, w, prof = (t) => Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1)) ** 0.8, n = 60) {
  const L = [],
    R = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      a = bez(p, t),
      b = bez(p, Math.min(1, t + 0.01)),
      z = bez(p, Math.max(0, t - 0.01)),
      dx = b[0] - z[0],
      dy = b[1] - z[1],
      l = Math.hypot(dx, dy) || 1,
      h = (w * prof(t)) / 2;
    L.push([a[0] - (dy / l) * h, a[1] + (dx / l) * h]);
    R.unshift([a[0] + (dy / l) * h, a[1] - (dx / l) * h]);
  }
  c.beginPath();
  [...L, ...R].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
}
function split(f) {
  const w = f.width,
    d = f.getContext('2d').getImageData(0, 0, w, w),
    m = mk(w, w),
    k = mk(w, w),
    md = m.getContext('2d').createImageData(w, w),
    kd = k.getContext('2d').createImageData(w, w);
  for (let i = 0; i < d.data.length; i += 4) {
    md.data[i + 3] = d.data[i + 3];
    kd.data[i + 3] = (d.data[i + 3] * (255 - d.data[i])) / 255;
  }
  m.getContext('2d').putImageData(md, 0, 0);
  k.getContext('2d').putImageData(kd, 0, 0);
  return [m, k];
}
function stampFig(f, x, y, feet) {
  const [m, k] = split(f),
    X = x - f.width / 2,
    Y = y - feet;
  g.globalCompositeOperation = 'destination-out';
  for (const [a, b] of [
    [-5, 0],
    [5, 0],
    [0, -5],
    [0, 5],
  ])
    g.drawImage(m, X + a, Y + b);
  g.drawImage(m, X, Y);
  bd.drawImage(m, X, Y);
  g.globalCompositeOperation = 'source-over';
  g.drawImage(k, X, Y);
  return (f.hands || []).map(([a, b]) => [X + a, Y + b]);
}
const set = (k, o) => {
  Spr.DEF[k].cast = [
    [0, o],
    [1, o],
  ];
};
set('lamp', {
  rp: -30,
  ro: 22,
  re: 50,
  lp: 112,
  lo: 16,
  le: 4,
  ln: 13,
  hp: -10,
  ls: 48,
  lk: 14,
  rs: -34,
  rk: 46,
  hop: 3,
  sway: 40,
});
set('warden', {
  rp: 150,
  ro: 58,
  re: 20,
  rw: 62,
  lp: 46,
  lo: 34,
  le: 44,
  ln: 12,
  hp: -8,
  ls: 46,
  lk: 12,
  rs: -34,
  rk: 50,
  hop: 3,
  sway: 60,
  tw: -8,
});
Object.assign(Spr.DEF.archer, { atk: Spr.DEF.archer.atk });
const A = Spr.DEF.archer.atk[2][1];
set('archer', {
  pull: 0,
  bow: 20,
  bt: 0,
  rp: -34,
  ro: 24,
  re: 60,
  lp: 74,
  lo: 22,
  le: 6,
  hy: 0,
  tw: 0,
  ls: 40,
  lk: 12,
  rs: -34,
  rk: 44,
  hop: 2,
  ln: 4,
  bob: 0,
});
const E = [1478, 300]; // lantern centre
// flame streaming back like a banner: long tapered licks from the lantern to the upper left
function plume() {
  const N = 40;
  for (let i = 0; i < N; i++) {
    const q = i / (N - 1),
      len = 0.42 + 0.58 * Math.abs(Math.sin(i * 2.4)),
      up = 1 - q,
      sx = E[0] - 30 + rnd() * 50,
      sy = E[1] - 60 + q * 150,
      X = (k) => sx - 1130 * len * k,
      rise = 60 + up * 250 * len;
    const p = [
      [sx, sy],
      [X(0.35), sy + 70 - up * 40 + rnd() * 50],
      [X(0.62), sy - rise * 0.5 + 80 + rnd() * 50],
      [X(1), sy - rise + (q > 0.6 ? 90 : 0)],
    ];
    ribbon(
      g,
      p,
      12 + rnd() * 30 + (i % 5 === 0 ? 16 : 0),
      (t) => Math.min(1, t * 5) * (1 - t) ** 0.75 * (0.75 + 0.4 * Math.sin(t * 8 + i * 1.7)),
    );
    if (i % 3 === 0) {
      const c = bez(p, 0.72);
      ribbon(
        g,
        [c, [c[0] - 50, c[1] - 10], [c[0] - 120, c[1] - 40], [c[0] - 130 - rnd() * 40, c[1] - 110]],
        17,
        (t) => (1 - t) ** 0.8 * Math.min(1, t * 4),
      );
    }
  }
  for (let i = 0; i < 30; i++) {
    const t = rnd(),
      x = E[0] - 150 - t * 1000,
      y = 30 + rnd() * 380,
      k = 10 + rnd() * 20;
    ribbon(
      g,
      [
        [x, y],
        [x - k * 0.6, y - k * 0.4],
        [x - k, y - k],
        [x - k * 0.9, y - k * 2],
      ],
      6 + rnd() * 9,
    );
  }
}
plume();
// the Snuffer, huge, behind
const bs = 8.6,
  boss = figure('boss', 'atk', 0.3, { dir: 0.9, s: bs, lw: 3.4, hatch: 1 });
stampFig(boss, 330, 800, boss.height - Spr.DEF.boss.foot * bs);
const s = 10.6,
  ja = figure('archer', 'cast', 0.5, { dir: 1.35, s, ink: { hair: 0.35, hood: 0.3 } });
stampFig(ja, 655, 800, ja.height - 11 * s);
const jo = figure('warden', 'cast', 0.5, { dir: 1.15, s: 12, ink: { cape: 0.5, leg: 0.35, body: 0.12, arm: 0.1 } });
stampFig(jo, 925, 822, jo.height - 11 * 12);
// pole then Jon in front of it
const jn = figure('lamp', 'cast', 0.5, {
  dir: 1.35,
  s: 11,
  skip: ['weapon', 'glow', 'staff', 'wood', 'gold0'],
  ink: {},
});
const jx = 1200,
  jy = 790,
  hs = (jn.hands || []).map(([a, b]) => [jx - jn.width / 2 + a, jy - (jn.height - 11 * 11) + b]);
window.hs = hs;
const hh = hs.slice().sort((a, b) => b[0] - a[0])[0] || [1290, 520];
const tip = [E[0] + 6, 96],
  bx = hh[0] - (tip[0] - hh[0]) * 0.4,
  by = hh[1] + (hh[1] - tip[1]) * 0.4;
const pole = (c, w) =>
  ribbon(c, [[bx, by], [hh[0], hh[1]], [(hh[0] + tip[0]) / 2, (hh[1] + tip[1]) / 2], tip], w, () => 1);
g.globalCompositeOperation = 'destination-out';
pole(g, 34);
g.globalCompositeOperation = 'source-over';
pole(g, 19);
stampFig(jn, jx, jy, jn.height - 11 * 11);
g.globalCompositeOperation = 'destination-out';
pole(g, 32);
g.globalCompositeOperation = 'source-over';
pole(g, 19);
for (const [r, c] of [
  [34, 0],
  [28, 1],
  [23, 0],
  [19, 1],
]) {
}
g.globalCompositeOperation = 'destination-out';
g.beginPath();
g.arc(hh[0], hh[1], 33, 0, 7);
g.fill();
g.globalCompositeOperation = 'source-over';
g.lineWidth = 6;
g.beginPath();
g.arc(hh[0], hh[1], 26, 0, 7);
g.stroke();
for (const k of [-1, 0, 1]) {
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(hh[0] - 4 + k * 2, hh[1] + k * 11 - 3);
  g.lineTo(hh[0] + 22, hh[1] + k * 11 + 4);
  g.stroke();
}
g.lineCap = 'round';
g.lineWidth = 13;
g.beginPath();
g.moveTo(...tip);
g.bezierCurveTo(tip[0] + 30, tip[1] - 45, tip[0] + 78, tip[1] - 20, tip[0] + 58, tip[1] + 34);
g.stroke();
// lantern built from the same solid shapes
const lan = inkFig(
  (P) => {
    const R = Rm(28),
      b = (i, y, r, h) => P.box(i, [0, y, 0], [r, h, r], R);
    b(1, 2, 9.5, 1.6);
    b(1, 4.6, 8, 1.2);
    b(2, 26, 11.5, 1);
    b(1, 28.4, 9, 1.6);
    b(1, 31.4, 6.4, 1.6);
    b(1, 34.2, 3.8, 1.4);
    P.limb(2, [0, 36, 0], [0, 39, 0], 1.4);
    for (let a = 0; a < 12; a++) {
      const q = (a / 12) * 6.283,
        q2 = ((a + 1) / 12) * 6.283;
      P.limb(
        2,
        [Math.cos(q) * 2.8, 41.6 + Math.sin(q) * 2.8, 0],
        [Math.cos(q2) * 2.8, 41.6 + Math.sin(q2) * 2.8, 0],
        0.8,
      );
    }
    for (const [x, z] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ]) {
      const r = 6.9,
        c = Math.cos((28 * Math.PI) / 180),
        n = Math.sin((28 * Math.PI) / 180),
        X = (x * c + z * n) * r,
        Z = (-x * n + z * c) * r;
      P.limb(2, [X, 5, Z], [X, 25, Z], 1.1);
    }
  },
  { cell: 60, foot: 8, s: 7.4, dir: 0, pitch: 6, dark: (i) => (i === 2 ? 0.55 : 0.12), lw: 3 },
);
function Rm(a) {
  const c = Math.cos((a * Math.PI) / 180),
    n = Math.sin((a * Math.PI) / 180);
  return [c, 0, n, 0, 1, 0, -n, 0, c];
}
const lx = E[0] + 66,
  ly = E[1] + 152;
stampFig(lan, lx, ly, lan.height - 8 * 7.4);
// flame inside
const fl = (w, h, c) => {
  g.fillStyle = '#000';
  if (c) g.globalCompositeOperation = 'destination-out';
  const X = lx,
    Y = ly - 46;
  g.beginPath();
  g.moveTo(X + 6, Y - h);
  g.bezierCurveTo(X + w * 0.2, Y - h * 0.6, X + w, Y - h * 0.45, X + w * 0.8, Y - h * 0.15);
  g.bezierCurveTo(X + w * 0.6, Y + 6, X - w * 0.6, Y + 6, X - w * 0.8, Y - h * 0.15);
  g.bezierCurveTo(X - w, Y - h * 0.5, X - w * 0.1, Y - h * 0.5, X + 6, Y - h);
  g.fill();
  g.globalCompositeOperation = 'source-over';
};
fl(34, 122);
fl(17, 58, 1);
for (let i = 0; i < 15; i++) {
  const a = -1.9 + (i / 14) * 3.5,
    r = 150 + 12 * (i % 2),
    q = 60 + rnd() * 50 + (i % 2) * 40;
  if (Math.abs(a + 1.57) < 0.3) continue;
  const x = lx + Math.cos(a) * r,
    y = ly - 110 + Math.sin(a) * r;
  ribbon(
    g,
    [
      [x, y],
      [x + Math.cos(a) * q * 0.3, y + Math.sin(a) * q * 0.3],
      [x + Math.cos(a) * q * 0.6, y + Math.sin(a) * q * 0.6],
      [x + Math.cos(a) * q, y + Math.sin(a) * q],
    ],
    13,
  );
}
// ground rush
for (let i = 0; i < 34; i++) {
  const x = 180 + rnd() * 1500,
    y = 742 + rnd() * 70,
    l = 90 + rnd() * 230;
  ribbon(
    g,
    [
      [x + l, y],
      [x + l * 0.6, y + 8],
      [x + l * 0.3, y + 4],
      [x, y - 6 - rnd() * 14],
    ],
    4 + rnd() * 8,
  );
}
// colour
g.globalCompositeOperation = 'source-in';
const gr = g.createRadialGradient(E[0] + 40, E[1], 40, E[0] - 60, E[1] + 60, 1380);
[
  [0, '#f3a51c'],
  [0.13, '#ee6a1f'],
  ...(NIGHT
    ? [
        [0.33, '#e0404a'],
        [0.56, '#a8388f'],
        [0.8, '#5a4cc0'],
        [1, '#3a4fb8'],
      ]
    : [
        [0.33, '#d2333f'],
        [0.56, '#8a2a78'],
        [0.8, '#37307f'],
        [1, '#141f55'],
      ]),
].forEach(([a, b]) => gr.addColorStop(a, b));
g.fillStyle = gr;
g.fillRect(0, -70, W, H);
g.globalCompositeOperation = 'source-over';
// lettering
const T = mk(),
  t = T.getContext('2d');
function letters(c, str, x, base, sx, sy, big = {}, gap = 5) {
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch === ' ') {
      x += 40 * sx;
      continue;
    }
    const [w, p] = GLYPH[ch],
      k = big[i] || 1;
    c.save();
    c.translate(x, base - 100 * sy * k);
    c.scale(sx * (1 + (k - 1) * 0.6), sy * k);
    p.split(/(?=M)/).forEach((q) => {
      const P = new Path2D(q);
      c.fill(P);
      c.lineWidth = 2.4;
      c.stroke(P);
    });
    c.restore();
    x += (w + gap) * sx * (1 + (k - 1) * 0.6);
  }
  return x;
}
GLYPH.I = [30, GLYPH.L[1].split(/(?=M)/)[0]];
const st = GLYPH.L[1].split(/(?=M)/)[0];
GLYPH.H = [78, 'M14,46H66V52H14Z'];
const mw = letters(mk().getContext('2d'), 'LANTERNGUARD', 0, 0, 1, 1, { 0: 1.28, 7: 1.28 }, 2);
const sx = 1840 / mw,
  sy = 2.35,
  base = 1066;
const LET = NIGHT ? '#fff3d6' : '#120d1c';
t.fillStyle = t.strokeStyle = LET;
letters(t, 'LANTERNGUARD', 84, base, sx, sy, { 0: 1.28, 7: 1.28 }, 2);
// clear a halo behind the letters
const Hh = mk(),
  hc = Hh.getContext('2d');
hc.filter = 'blur(5px)';
hc.drawImage(T, 0, 0);
const F = mk(),
  f = F.getContext('2d');
f.drawImage(I, 0, 0);
f.globalCompositeOperation = 'destination-out';
for (let a = 0; a < 12; a++) f.drawImage(T, Math.cos((a / 12) * 6.283) * 8, Math.sin((a / 12) * 6.283) * 8);
f.globalCompositeOperation = 'source-over';
const ART = mk();
ART.getContext('2d').drawImage(F, 0, 0);
f.clearRect(0, 0, W, H);
f.drawImage(T, 0, 0);
// the lamplighter's pole under the title
f.fillStyle = LET;
const y = 1112;
ribbon(
  f,
  [
    [60, y],
    [700, y],
    [1300, y],
    [1890, y],
  ],
  24,
  (q) => 0.75 + 0.25 * q,
);
f.fillStyle = '#c22a3a';
[
  [330, 1],
  [372, 1],
  [1560, 1],
  [1602, 1],
].forEach(([x]) => f.fillRect(x, y - 15, 14, 30));
f.fillStyle = LET;
f.beginPath();
f.moveTo(60, y - 12);
f.lineTo(10, y);
f.lineTo(60, y + 12);
f.fill();
f.strokeStyle = LET;
f.lineWidth = 18;
f.lineCap = 'round';
f.beginPath();
f.moveTo(1885, y);
f.bezierCurveTo(1975, y, 1985, y + 86, 1925, y + 84);
f.bezierCurveTo(1893, y + 82, 1896, y + 48, 1920, y + 50);
f.stroke();
window.TITLE = F;
window.ART = ART;
const O = mk(),
  o = O.getContext('2d');
if (NIGHT) {
  const B = mk(),
    b = B.getContext('2d');
  b.drawImage(BODY, 0, 0);
  b.globalCompositeOperation = 'source-in';
  b.fillStyle = '#fbf0da';
  b.fillRect(0, 0, W, H);
  b.globalCompositeOperation = 'source-over';
  b.drawImage(ART, 0, 0);
  b.globalCompositeOperation = 'destination-out';
  for (let a = 0; a < 16; a++) b.drawImage(T, Math.cos((a / 16) * 6.283) * 9, Math.sin((a / 16) * 6.283) * 9);
  const D = mk(),
    d = D.getContext('2d');
  for (let a = 0; a < 16; a++)
    for (const c of [B, F])
      d.drawImage(
        c,
        Math.cos((a / 16) * 6.283) * (c === F ? 11 : 5),
        Math.sin((a / 16) * 6.283) * (c === F ? 11 : 5) + (c === F ? 4 : 0),
      );
  d.globalCompositeOperation = 'source-in';
  d.fillStyle = '#120c2a';
  d.fillRect(0, 0, W, H);
  o.drawImage(D, 0, 0);
  o.drawImage(B, 0, 0);
  o.drawImage(F, 0, 0);
} else {
  o.drawImage(ART, 0, 0);
  o.drawImage(F, 0, 0);
}
window.OUT = O;
O.id = 'out';
document.body.append(O);
document.title = JSON.stringify([hs, hh]);
