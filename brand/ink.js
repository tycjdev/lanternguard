// posed game figures -> ink drawings. returns canvas with alpha ink (black) and white body underlay
const RXn = Spr.Painter;
function inkFig(
  paint,
  {
    cell = 72,
    foot = 11,
    s = 11,
    dir = 7.5,
    pitch = 8,
    soft = -1,
    dark = () => 0,
    light = [-0.5, 0.6, 0.62],
    lw = 2.6,
    hatch = 1,
    skip,
    handId,
  },
) {
  const w = Math.round(cell * s),
    P = new RXn(w, w, s, foot),
    stamps = [];
  const V = (p) => P.view(p);
  P.stamp = (p, n, rows) => {
    const C = V(p);
    const R = P.VR,
      N2 = R[6] * n[0] + R[7] * n[1] + R[8] * n[2],
      Nx = R[0] * n[0] + R[1] * n[1] + R[2] * n[2];
    if (N2 < 0.12) return;
    stamps.push({ x: P.ox + C[0] * s, y: P.oy - C[1] * s, rows, f: N2, nx: Nx });
  };
  P.finish = () => {};
  P.begin(dir * 45, pitch);
  const hands = [];
  if (skip)
    for (const f of ['limb', 'ell', 'box']) {
      const o = P[f].bind(P);
      P[f] = (i, ...a) => {
        if (f === 'ell' && i === handId) hands.push(V(a[0]));
        if (!skip.includes(i)) o(i, ...a);
      };
    }
  P.soft = -1;
  paint(P);
  const { id, z, nx, ny } = P,
    L = Math.hypot(...light),
    c = document.createElement('canvas');
  c.width = c.height = w;
  const g = c.getContext('2d'),
    im = g.createImageData(w, w),
    d = im.data,
    E = new Float32Array(w * w);
  for (let y = 1; y < w - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (!id[i]) {
        continue;
      }
      for (const j of [i - 1, i + 1, i - w, i + w]) {
        if (!id[j]) E[i] = Math.max(E[i], 1);
        else if (z[j] < z[i] - 2.2 * s) E[i] = Math.max(E[i], 0.9);
        else if (id[j] !== id[i]) E[i] = Math.max(E[i], 0.55);
      }
    }
  const T = new Float32Array(w * w),
    r = Math.ceil(lw * 1.7);
  for (let y = r; y < w - r; y++)
    for (let x = r; x < w - r; x++) {
      const i = y * w + x;
      if (!E[i]) continue;
      const sh = 1 - ((nx[i] * light[0] + ny[i] * light[1]) / L) * 0.75,
        q = lw * E[i] * (0.45 + 0.6 * Math.max(0.1, sh));
      for (let b = -r; b <= r; b++)
        for (let a = -r; a <= r; a++) {
          const v = q + 0.6 - Math.hypot(a, b);
          if (v > 0) {
            const k = i + b * w + a;
            T[k] = Math.max(T[k], Math.min(1, v));
          }
        }
    }
  for (let y = 0; y < w; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x,
        j = i * 4;
      let a = T[i];
      if (id[i]) {
        const nz = Math.sqrt(Math.max(0, 1 - nx[i] ** 2 - ny[i] ** 2)),
          l = (nx[i] * light[0] + ny[i] * light[1] + nz * light[2]) / L - dark(id[i]);
        if (l < 0.05) a = 1;
        else if (hatch && l < 0.62) {
          const per = s * 0.92,
            f = ((((x * 0.55 + y + nx[i] * per * 1.6) % per) + per) % per) / per,
            ww = (0.62 - l) * 1.35;
          const h = Math.min(1, Math.max(0, (ww - Math.abs(f - 0.5) * 2) * per * 0.5));
          a = Math.max(a, h);
        }
        d[j] = d[j + 1] = d[j + 2] = 255;
        d[j + 3] = 255;
        const v = Math.round(255 * (1 - a));
        d[j] = d[j + 1] = d[j + 2] = v;
      } else if (a > 0) {
        d[j] = d[j + 1] = d[j + 2] = 0;
        d[j + 3] = Math.round(a * 255);
      }
    }
  g.putImageData(im, 0, 0);
  for (const q of stamps) {
    const k = s;
    g.save();
    g.translate(q.x, q.y);
    g.fillStyle = '#000';
    const eye = q.rows.length === 3;
    if (eye) {
      g.scale(0.55 + 0.45 * q.f, 1);
      g.beginPath();
      g.ellipse(0, 0, 1.05 * k, 1.75 * k, 0, 0, 7);
      g.fill();
      g.fillStyle = '#fff';
      g.beginPath();
      g.ellipse(-0.3 * k, -0.75 * k, 0.42 * k, 0.6 * k, 0, 0, 7);
      g.fill();
    } else if (q.rows[0] === 'kk') {
      g.fillRect(-1.1 * k, -0.2 * k, 2.2 * k, 0.5 * k);
    } else if (q.rows[0] === 'mm') {
      g.beginPath();
      g.ellipse(0, 0.3 * k, 1.1 * k, 1.2 * k, 0, 0, 7);
      g.fill();
    } else if (q.rows[0] === 'm') {
      g.fillRect(-0.7 * k, -0.15 * k, 1.4 * k, 0.4 * k);
    }
    g.restore();
  }
  c.hands = hands.map((h) => [P.ox + h[0] * s, P.oy - h[1] * s]);
  return c;
}
const lum = (h) => {
  h = Array.isArray(h) ? h[0] : h;
  return (
    (parseInt(h.slice(1, 3), 16) * 0.3 + parseInt(h.slice(3, 5), 16) * 0.59 + parseInt(h.slice(5, 7), 16) * 0.11) / 255
  );
};
function figure(type, anim, t, o = {}) {
  const d = Spr.DEF[type],
    P0 = Spr.draw;
  const names = d.names,
    dk = (i) => {
      const n = names[i - 1];
      if (!n) return 0;
      if (o.ink && o.ink[n] !== undefined) return o.ink[n];
      return Math.max(-0.12, (0.52 - lum(d.mats[n])) * 0.9);
    };
  return inkFig(
    (P) => {
      const b = P.begin;
      P.begin = () => {};
      P0(P, type, anim, t, o.dir ?? 7.5, o.pitch ?? 8);
      P.begin = b;
    },
    {
      cell: d.cell,
      foot: d.foot,
      dark: dk,
      ...o,
      skip: (o.skip || []).map((n) => names.indexOf(n) + 1),
      handId: names.indexOf('hand') + 1,
    },
  );
}
