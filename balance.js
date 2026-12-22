// Plays many runs with different kinds of player. node balance.js [runs]
const S = require('./sim.js'),
  RUNS = +process.argv[2] || 60;
const sideVec = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
function place(g, type, x, y) {
  const p = S.BUILD[type].price;
  if (g.gold >= p && S.canPlace(g, x, y)) {
    g.gold -= p;
    g.builds.push({ type, x, y });
    return 1;
  }
}
const buy = (g, h, k) => {
  const s = S.slotOf(k),
    pr = S.price(g, S.GEAR[k][2]);
  if (g.gold < pr || !S.fits(h, k)) return;
  const o = h.gear[s];
  if (o && S.GEAR[o][2] >= S.GEAR[k][2]) return;
  g.gold -= pr;
  h.gear[s] = k;
  g.shop.splice(g.shop.indexOf(k), 1);
};
const players = {
  lazy() {},
  shopper(g, r) {
    for (const k of [...g.shop].sort(() => r() - 0.5)) {
      const h = g.heroes.filter((q) => S.fits(q, k));
      if (h.length) buy(g, h[Math.floor(r() * h.length)], k);
    }
    learn(g);
  },
  random(g, r) {
    learn(g, r);
    for (let i = 0; i < 40; i++)
      place(
        g,
        ['wall', 'lamp', 'spike', 'oil'][Math.floor(r() * 4)],
        1 + Math.floor(r() * 11),
        1 + Math.floor(r() * 11),
      );
  },
  planner(g, r) {
    learn(g);
    const need = ['mender', 'dancer', 'bell'].filter((j) => !g.heroes.some((h) => h.job === j));
    if (g.night > 1 && need.length && g.gold >= S.JOBS[need[0]].price) {
      g.gold -= S.JOBS[need[0]].price;
      g.heroes.push(S.makeHero(need[0], -1, -1, g.night - 1));
      learn(g);
    }
    const w = [0, 0, 0, 0];
    g.wave.forEach((q) => (w[q.side] += S.MON[q.type].hp * q.n));
    const top = [0, 1, 2, 3].sort((a, b) => w[b] - w[a]),
      v = sideVec[top[0]],
      u = sideVec[top[1]],
      C = S.C,
      p = [-v[1], v[0]];
    const put = (job, x, y) => {
      const h = g.heroes.find((q) => q.job === job);
      if (!h) return;
      h.x = h.y = -1;
      let b = null;
      for (let d = 0; d < 4 && !b; d++)
        for (let i = -d; i <= d; i++)
          for (let j = -d; j <= d; j++) if (!b && S.canPlace(g, x + i, y + j, h)) b = [x + i, y + j];
      [h.x, h.y] = b;
    };
    put('warden', C + v[0] * 2, C + v[1] * 2);
    put('archer', C - v[0], C - v[1]);
    put('lamp', C + p[0], C + p[1]);
    put('mender', C + u[0], C + u[1]);
    put('dancer', C + u[0] * 2, C + u[1] * 2);
    put('bell', C + v[0] + p[0], C + v[1] + p[1]);
    for (const q of [v, u]) {
      place(g, 'lamp', C + q[0] * 3, C + q[1] * 3);
      place(g, 'spike', C + q[0] * 4, C + q[1] * 4);
      place(g, 'oil', C + q[0] * 4 + q[1], C + q[1] * 4 + q[0]);
    }
    this.shopper(g, r);
    for (const q of [v, u])
      for (const s of [-1, 1]) place(g, 'spike', C + q[0] * 3 + q[1] * s, C + q[1] * 3 + q[0] * s);
  },
};
function wear(g) {
  for (const k of g.bag.splice(0)) {
    const h = g.heroes.find(
      (q) => S.fits(q, k) && !(q.gear[S.slotOf(k)] && S.GEAR[q.gear[S.slotOf(k)]][2] >= S.GEAR[k][2]),
    );
    if (h) h.gear[S.slotOf(k)] = k;
  }
}
const GOOD = [
  'whet',
  'swift',
  'oak',
  'hearth',
  'drum',
  'wick',
  'tax',
  'cold',
  'glass',
  'spark',
  'vow',
  'hunter',
  'nettle',
  'sharp',
  'mason',
  'barrel',
  'ledger',
];
function learn(g, r) {
  for (const h of g.heroes) {
    while (h.points > 0) {
      const k = S.JOBS[h.job].skills.find((s) => !h.known.includes(s));
      if (!k) {
        S.train(h);
        continue;
      }
      h.points--;
      h.known.push(k);
    }
    h.on = h.known.slice(0, S.slots(g));
  }
}
const NN = Array.from({ length: S.NIGHTS }, (_, i) => i + 1);
for (const [name] of Object.entries(players)) {
  const Z = () => Array(NN.length + 2).fill(0),
    w = Z(),
    tr = Z(),
    T = [],
    L = Z().map(() => []),
    G = Z().map(() => []),
    J = {},
    ds = [0, 0];
  let bug = 0,
    big = 0;
  for (let i = 0; i < RUNS; i++) {
    const g = S.newGame(1000 + i * 37, process.argv[3]),
      r = S.rng(i + 5);
    while (g.night <= S.NIGHTS) {
      const n = g.night;
      G[n].push(g.gold);
      g.dare = g.dares[0][0];
      wear(g);
      players[name](g, r);
      const b = new S.Battle(g).run();
      if (b.t > 149) bug++;
      tr[n]++;
      T.push(b.t);
      L[n].push(b.lan.hp);
      big += b.st.big;
      for (const k in b.st.dmg) J[k] = (J[k] || 0) + b.st.dmg[k];
      if (b.done === 'lost') break;
      w[n]++;
      const o = S.dawn(g, b);
      ds[+o.dare[1]]++;
      S.takeBoon(
        g,
        name === 'planner'
          ? g.offer.sort((a, b) => GOOD.indexOf(a) - GOOD.indexOf(b))[0]
          : g.offer[Math.floor(r() * 3)],
      );
    }
  }
  const av = (a) => Math.round(a.reduce((x, y) => x + y, 0) / (a.length || 1));
  console.log(
    name.padEnd(8),
    NN.map((n) => `${w[n]}/${tr[n]}`).join(' '),
    '| lantern',
    L.slice(1, -1).map(av).join(' '),
    '| gold',
    G.slice(1, -1).map(av).join(' '),
    '| secs',
    av(T),
    'timeouts',
    bug,
    'big/night',
    (big / T.length).toFixed(1),
    'dares',
    ds.join(':'),
  );
  if (name === 'planner')
    console.log(
      '  damage',
      Object.entries(J)
        .sort((a, b) => b[1] - a[1])
        .map(([k, v]) => k + ' ' + Math.round(v / 1000) + 'k')
        .join(', '),
    );
}
