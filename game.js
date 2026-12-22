/* The page: day setup, night playback and the panels. Rules are in sim.js, characters in sprite.js, the 3D field in view.js, sound in audio.js. */
const S = Sim,
  { N, C, K, JOBS, SKILLS, GEAR, BUILD, MON, BIG, BOONS, SKY, DARES, TRAITS } = S,
  V = View,
  $ = (q) => document.querySelector(q),
  st = $('#stage'),
  glc = $('#gl'),
  hi = $('#hi'),
  hx = hi.getContext('2d'),
  body = $('#body'),
  { sin, cos, PI, hypot } = Math;
let G,
  B = null,
  tab = 'build',
  sel = 0,
  tool = null,
  hover = null,
  dark = 0,
  speed = 1,
  paused = false,
  clock = 0,
  last = performance.now(),
  fx = [],
  says = [],
  slow = 0,
  slowTo = 1,
  dayStart = '',
  plan = '',
  phase = 'day',
  acc = 0,
  endAt = 0,
  lastHud = 0,
  banner = null,
  close = !matchMedia('(prefers-reduced-motion:reduce)').matches,
  held = null,
  follow = null,
  talk = null,
  nextTalk = 6,
  routes = null,
  vis = {},
  cw = 0,
  ch = 0;
const copy = (o) => JSON.stringify(o),
  KEY = 'lanternguard2',
  save = () => {
    try {
      localStorage[KEY] = JSON.stringify(G);
    } catch {}
  },
  el = (h) => {
    const t = document.createElement('template');
    t.innerHTML = h.trim();
    return t.content.firstChild;
  },
  ht = (x, y) => V.topY(x, y),
  sfx = (k) => Snd.play(k),
  P3 = (x, y, up = 0) => [x - 6, V.groundY(x, y) + up, y - 6],
  clampd = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- looks: gear and champions recolour the figures ---------- */
const TINT = {
  iron: '#e8eef5',
  moon: '#8fd6ff',
  thorn: '#a6e06c',
  yew: '#d39a52',
  long: '#f0d48a',
  storm: '#86a8ff',
  ash: '#e9e2d2',
  sun: '#ffd25a',
  kind: '#ffb0cb',
  coat: '#d6ae74',
  chain: '#c3cddb',
  plate: '#f0dc94',
  cloak: '#4b4678',
};
const swapOf = (gear) => {
    const o = {};
    if (gear.weapon) o.weapon = TINT[gear.weapon];
    if (gear.armor) o.plate = TINT[gear.armor];
    return o;
  },
  blend = (a, b, t) =>
    '#' +
    [1, 3, 5]
      .map((i) =>
        Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('');
const champSwap = (type) => {
    const o = {},
      m = Spr.DEF[type].mats;
    Object.entries(m).forEach(([k, v]) => {
      if (!Array.isArray(v)) o[k] = blend(v, '#c92f3c', 0.46);
      else if (!v[1].glow) o[k] = blend(v[0], '#ffcf5a', 0.5);
    });
    return o;
  },
  mainCol = (type) =>
    V.hex(Object.values(Spr.DEF[type].mats).filter((v) => !Array.isArray(v))[Spr.DEF[type].hero ? 11 : 0] || '#a08080');
const ico = (k) => (k ? Icons.icon(k, TINT[k]) : el('<span class="ico none"></span>'));
const stills = {},
  still = (type, o = {}, css = '') => {
    const k = type + JSON.stringify(o),
      src = stills[k] || (stills[k] = Spr.still(type, o)),
      c = document.createElement('canvas');
    c.width = src.width;
    c.height = src.height;
    c.getContext('2d').drawImage(src, 0, 0);
    c.style.cssText = css;
    return c;
  };
const bust = (h, px = 46) =>
    still(
      h.job || h,
      { scale: 2, dir: 7.6, crop: [0.27, 0.28, 0.46, 0.46], swap: h.gear ? swapOf(h.gear) : undefined },
      px ? `width:${px}px` : '',
    ),
  mpic = (t, champ, px = 60) =>
    still(
      t,
      {
        dir: 7.6,
        scale: 64 / Spr.DEF[t].cell,
        swap: champ ? champSwap(t) : undefined,
        crop: Spr.DEF[t].cell > 100 ? [0.08, 0.1, 0.84, 0.84] : [0.16, 0.26, 0.7, 0.7],
      },
      `width:${px}px`,
    );
const LINES = {
  // Joma is always hungry, Jasper is always annoyed, Jon is always cheerful
  warden: [
    'Is it lunch yet?',
    'I fight better after a sandwich.',
    'Is that oil for the monsters, or for frying?',
    'I saved you some bread. Then I ate it.',
    'My stomach growls louder than they do.',
    'Nobody gets past me. Unless they bring pie.',
    'The shield is also a very good plate.',
    'I had a dream about dumplings.',
  ],
  archer: [
    'What now?',
    'I can hear Joma chewing from here.',
    'Eleven arrows left. Do not make me fetch them.',
    'Put a lamp out far. I will not guess in the dark.',
    'Yes, I am always like this.',
    'If one person hums, I am leaving.',
    'You call that a plan?',
    'Fine. I will save everybody. Again.',
  ],
  lamp: [
    'Good morning! Look at that sky!',
    'We are doing so well, everyone!',
    'I named the lantern. She is called Marigold.',
    'I love it here. Apart from the monsters.',
    'Every lamp is a little friend!',
    'Who wants to sing? Anyone? Next time, then!',
    'Tonight is going to be great, I can feel it!',
    'I may have made the fire too big. It was wonderful!',
  ],
  mender: [
    'Drink some water. Yes, you too.',
    'I can mend a bone. Please bring it back attached.',
    'You all did well last night.',
    'Keep me close, but not in front.',
    'The flowers here only open near the lantern.',
  ],
  dancer: [
    'Point me at something fast.',
    'I do not hide. I arrive.',
    'If you can see me, they already lost.',
    'Let me hunt. I get bored standing still.',
    'Six steps, that is all it takes.',
  ],
  bell: [
    'When I ring, cover your ears.',
    'My grandmother rang this bell for forty years.',
    'They hate the low note. I love the low note.',
    'Together on three. Or on two. Listen for me.',
    'I tuned it this morning. Hear that?',
  ],
};

const CHATS = [
  // short talks by day, one line after the other
  [
    ['warden', 'What is for dinner?'],
    ['archer', 'We just had breakfast.'],
    ['warden', 'So, soon?'],
  ],
  [
    ['lamp', 'Smile, Jasper! The sun is out!'],
    ['archer', 'I noticed. It is in my eyes.'],
  ],
  [
    ['archer', 'Who ate my apple?'],
    ['warden', 'What apple?'],
    ['archer', 'The one in your hand.'],
  ],
  [
    ['lamp', 'I drew us all together! See?'],
    ['archer', 'Why am I frowning?'],
    ['lamp', 'I draw what I see!'],
  ],
  [
    ['warden', 'Can monsters be eaten?'],
    ['archer', 'No.'],
    ['lamp', 'We could ask one!'],
  ],
  [
    ['lamp', 'Only a few nights to go!'],
    ['archer', 'Please stop counting.'],
    ['warden', 'I count in meals.'],
  ],
  [
    ['archer', 'You snored all morning.'],
    ['warden', 'That was my stomach.'],
  ],
  [
    ['lamp', 'Shall I sing while you work?'],
    ['archer', 'No.'],
    ['warden', 'Only if it is about cake.'],
  ],
  [
    ['mender', 'Joma, eat something green.'],
    ['warden', 'Is a green pie allowed?'],
  ],
  [
    ['dancer', 'I am faster than your arrows.'],
    ['archer', 'Stand over there and say that.'],
  ],
  [
    ['bell', 'Shall I ring for lunch?'],
    ['warden', 'I love you, Tamsin.'],
  ],
];
const BARK = {
  // what they shout at night
  start: {
    warden: ['Make it quick. I left soup on the fire.', 'I skipped dinner for this.'],
    archer: ['Here we go again.', 'Nobody stand in front of me.'],
    lamp: ['Lights on, everyone!', 'Hello, monsters! Goodbye, monsters!'],
  },
  boss: {
    warden: ['That one ate all the pies.', 'It is bigger than my appetite!'],
    archer: ['Oh, wonderful. A big one.', 'Of course there is a big one.'],
    lamp: ['Wow! Look at the size of it!', 'We can do this, friends!'],
  },
  down: {
    warden: ['Get up! I will share my bread!'],
    archer: ['Seriously? Get up.', 'Now I have to do it all.'],
    lamp: ['Hold on! You were doing great!'],
  },
  lan: {
    warden: ['Leave it! I cook on that!'],
    archer: ['The lantern! Is anyone looking?'],
    lamp: ['Hang on, Marigold!'],
  },
  big: {
    warden: ['You! Come here! I am hungry!', 'Dinner time!'],
    archer: ['I have had enough of you all!', 'Go away!'],
    lamp: ['Surprise! Sunshine!', 'Good morning, everybody!'],
  },
  won: {
    warden: ['Breakfast!', 'We won. Who is cooking?'],
    archer: ['Finally. Can I sleep now?', 'Same again tonight, I suppose.'],
    lamp: ['We did it! Group hug!', 'What a beautiful morning!'],
  },
};
const GIFT = {
  warden: ['Thank you! Is it edible?', 'Lovely. It still fits over my belly.'],
  archer: ['About time.', 'Hm. It will do.'],
  lamp: ['For me? You are the best!', 'I will treasure it forever!'],
};

/* ---------- size, camera and pointer ---------- */
function size() {
  const r = st.getBoundingClientRect(),
    d = devicePixelRatio || 1;
  cw = r.width;
  ch = r.height;
  V.size(cw, ch);
  hi.width = cw * d;
  hi.height = ch * d;
  hi.style.width = cw + 'px';
  hi.style.height = ch + 'px';
  hx.setTransform(d, 0, 0, d, 0, 0);
}
addEventListener('resize', size);
const cam = V.cam;
let home = 29,
  ptr = new Map(),
  pinch = 0,
  down = null,
  drag = null,
  turned = 0;
const turn = (d) => {
    cam.gy = ((Math.round((cam.gy - PI / 4) / (PI / 2)) + d) * PI) / 2 + PI / 4;
    turned++;
  },
  letGo = () => {
    held = null;
    follow = null;
  },
  zoom = (k) => {
    home = clampd(home * k, 11, 36);
    if (!held) cam.gd = home;
  };
const at = (ev) => {
  const r = glc.getBoundingClientRect();
  return [ev.clientX - r.left, ev.clientY - r.top];
};
function bodyPick(px, py) {
  let b = -1,
    bd = 1e9;
  G.heroes.forEach((h, i) => {
    const f = P3(h.x, h.y),
      a = V.project(...f),
      t = V.project(f[0], f[1] + 1.35, f[2]),
      w = (a.y - t.y) * 0.32;
    if (px > a.x - w && px < a.x + w && py < a.y + 6 && py > t.y - 4) {
      const d = -a.s;
      if (d < bd) {
        bd = d;
        b = i;
      }
    }
  });
  return b;
}
glc.addEventListener('pointerdown', (ev) => {
  Snd.wake();
  const [x, y] = at(ev);
  ptr.set(ev.pointerId, [x, y]);
  try {
    glc.setPointerCapture(ev.pointerId);
  } catch {}
  if (ptr.size === 2) {
    drag = null;
    down = null;
    const [a, b] = [...ptr.values()];
    pinch = hypot(a[0] - b[0], a[1] - b[1]);
    return;
  }
  down = { x, y, gy: cam.gy, gp: cam.gp, moved: false, orbit: ev.button === 2 || ev.button === 1 };
  if (phase === 'day' && !tool && ev.button === 0) {
    const p = V.pickTile(x, y),
      i = bodyPick(x, y);
    const k = i >= 0 ? i : p ? heroAt(p) : -1;
    if (k >= 0) {
      drag = k;
      sel = k;
      if (tab !== 'heroes') tab = 'heroes';
      hover = { x: G.heroes[k].x, y: G.heroes[k].y };
      panel();
      sfx('pick');
    }
  }
});
glc.addEventListener('pointermove', (ev) => {
  const [x, y] = at(ev);
  if (ptr.has(ev.pointerId)) ptr.set(ev.pointerId, [x, y]);
  if (ptr.size === 2) {
    const [a, b] = [...ptr.values()],
      d = hypot(a[0] - b[0], a[1] - b[1]);
    if (pinch) zoom(pinch / d);
    pinch = d;
    return;
  }
  if (down && !down.moved && hypot(x - down.x, y - down.y) > 6) down.moved = true;
  if (down && down.moved && drag === null) {
    cam.gy = down.gy - (x - down.x) * 0.0078;
    cam.gp = clampd(down.gp + (y - down.y) * 0.005, 0.42, 1.12);
    glc.style.cursor = 'grabbing';
    turned++;
    return;
  }
  hover = V.pickTile(x, y);
  if (phase === 'day') glc.style.cursor = tool ? 'crosshair' : drag !== null ? 'grabbing' : 'grab';
});
glc.addEventListener('pointerleave', () => {
  if (!down) hover = null;
});
glc.addEventListener('contextmenu', (e) => e.preventDefault());
glc.addEventListener('pointercancel', (ev) => {
  ptr.delete(ev.pointerId);
  down = null;
  drag = null;
});
glc.addEventListener(
  'wheel',
  (ev) => {
    ev.preventDefault();
    zoom(ev.deltaY > 0 ? 1.1 : 0.91);
  },
  { passive: false },
);
glc.addEventListener('pointerup', (ev) => {
  const [x, y] = at(ev),
    d = down,
    p = V.pickTile(x, y);
  ptr.delete(ev.pointerId);
  pinch = 0;
  down = null;
  glc.style.cursor = tool ? 'crosshair' : 'grab';
  if (!d) return;
  if (phase !== 'day') return;
  if (drag !== null) {
    const h = G.heroes[drag];
    drag = null;
    if (d.moved && p && !(p.x === h.x && p.y === h.y)) moveHero(h, p);
    else if (!d.moved) speak(sel);
    return;
  }
  if (d.moved || d.orbit || !p) return;
  const i = G.builds.findIndex((b) => b.x === p.x && b.y === p.y);
  if (i >= 0) {
    const b = G.builds.splice(i, 1)[0];
    G.gold += BUILD[b.type].price;
    tip(`${BUILD[b.type].name} removed. You got ${BUILD[b.type].price} gold back`);
    sfx('brk');
    V.burst(12, ...P3(p.x, p.y, 0.2), { c: [0.7, 0.5, 0.35], v: 1.4, up: 1.6 });
    done();
    return;
  }
  if (tool) {
    const t = BUILD[tool];
    if (G.gold < t.price) {
      tip(`${t.name} costs ${t.price} gold. You have ${G.gold}`);
      sfx('no');
    } else if (!S.canPlace(G, p.x, p.y)) {
      tip(why(p));
      sfx('no');
    } else {
      G.gold -= t.price;
      G.builds.push({ type: tool, x: p.x, y: p.y });
      sfx('place');
      V.burst(14, ...P3(p.x, p.y, 0.05), {
        c: [
          [0.8, 0.7, 0.55],
          [0.65, 0.55, 0.4],
        ],
        v: 1.7,
        up: 0.9,
        r: 0.4,
      });
      done();
    }
    return;
  }
  if (tab === 'heroes') moveHero(G.heroes[sel], p);
});
function moveHero(h, p) {
  if (S.canPlace(G, p.x, p.y, h)) {
    h.x = p.x;
    h.y = p.y;
    sfx('place');
    V.burst(8, ...P3(p.x, p.y, 0.05), { c: [0.8, 0.7, 0.55], v: 1.2, up: 0.7 });
    done();
  } else {
    tip(why(p, 1));
    sfx('no');
  }
}
const heroAt = (p) => G.heroes.findIndex((h) => h.x === p.x && h.y === p.y),
  why = (p, hero) =>
    G.map.b[K(p.x, p.y)] === 1
      ? 'That is water'
      : G.map.b[K(p.x, p.y)]
        ? 'Something is in the way'
        : p.x === C && p.y === C
          ? 'The lantern stands here'
          : heroAt(p) >= 0 || G.builds.some((b) => b.x === p.x && b.y === p.y)
            ? 'That spot is taken'
            : hero
              ? 'Too close to the edge. Monsters arrive there'
              : 'Monsters arrive here. Build further in';
addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('#over')) return;
  const k = e.key.toLowerCase();
  if (k === 'q') turn(-1);
  else if (k === 'e') turn(1);
  else if (k === ' ' && phase === 'night' && e.target.tagName !== 'BUTTON') {
    e.preventDefault();
    paused = !paused;
    controls();
  } else if (k === 'escape' && tool) {
    tool = null;
    panel();
  }
});
let tipT;
const tip = (s) => {
  const t = $('#tip');
  t.textContent = s;
  t.classList.add('on');
  clearTimeout(tipT);
  tipT = setTimeout(() => t.classList.remove('on'), 2800);
};
const done = () => {
  routes = null;
  save();
  hud();
  panel();
};
let queue = [],
  quiet = 0;
const heroIs = (job) => G.heroes.findIndex((h) => h.job === job);
const bark = (kind, job, force) => {
  if (!B || (!force && clock < quiet)) return;
  const l = BARK[kind],
    who = job
      ? [job]
      : Object.keys(l).filter((j) => {
          const u = B.u[heroIs(j)];
          return u && !u.dead;
        });
  if (!who.length || !l[who[0]]) return;
  const j = pickOne(who);
  talk = { i: heroIs(j), s: pickOne(l[j]), t: clock };
  quiet = clock + 5;
};
const chatter = () => {
  const l = CHATS.filter((c) => c !== chatter.last && c.every(([j]) => heroIs(j) >= 0));
  if (Math.random() < 0.3 || !l.length) {
    speak(Math.floor(Math.random() * G.heroes.length));
    return;
  }
  const c = (chatter.last = pickOne(l));
  queue = c.slice(1).map(([j, s], k) => ({ j, s, t: clock + 2.7 * (k + 1) }));
  speak(heroIs(c[0][0]), c[0][1]);
  nextTalk += 2.7 * c.length;
};
const speak = (i, s) => {
  const h = G.heroes[i];
  if (!h) return;
  const l = LINES[h.job];
  talk = { i, s: s || l[Math.floor(Math.random() * l.length)], t: clock };
  nextTalk = clock + 14 + Math.random() * 10;
};

/* ---------- where tonight's monsters will walk ---------- */
function findRoutes() {
  const b = new S.Battle(G),
    seen = {},
    out = [];
  b.L = [];
  b.q.forEach((q) => {
    const k = q.side + ':' + q.l;
    if (seen[k] || MON[q.type].fly) return;
    seen[k] = 1;
    const s = [
      [q.l, 0],
      [N - 1, q.l],
      [q.l, N - 1],
      [0, q.l],
    ][q.side];
    const u = { team: 1, type: 'biter', climb: 1, x: s[0], y: s[1] },
      us = b.u;
    b.u = [];
    const d = b.field(u, [{ x: C, y: C }]);
    b.u = us;
    let x = s[0],
      y = s[1];
    const path = [[x, y]];
    for (let i = 0; i < 40 && d[K(x, y)] > 1; i++) {
      let g = null,
        gd = d[K(x, y)];
      for (const [p, w] of [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ]) {
        const m = x + p,
          n = y + w;
        if (m < 0 || n < 0 || m >= N || n >= N || G.map.b[K(m, n)]) continue;
        const dh = G.map.h[K(m, n)] - G.map.h[K(x, y)];
        if (dh > 1 || dh < -2) continue;
        if (d[K(m, n)] < gd - 1e-3) {
          gd = d[K(m, n)];
          g = [m, n];
        }
      }
      if (!g) break;
      [x, y] = g;
      path.push(g);
    }
    out.push(path);
  });
  return out;
}

/* ---------- lights ---------- */
const WARM = [1.35, 0.9, 0.46],
  LAMPC = [1.2, 0.82, 0.42],
  FIREC = [1.5, 0.62, 0.2],
  FLARE = [1.3, 1.12, 0.74];
function lights(T) {
  const f = 1 + sin(clock * 9) * 0.025 + sin(clock * 23) * 0.02,
    n = 0.12 + 0.88 * dark,
    l = [];
  if (B) {
    (B.L || []).forEach((q, i) =>
      l.push({
        x: q.x,
        y: q.y,
        r: q.r,
        i: n * f * (i ? 0.92 : 1.08),
        c: i === 0 ? WARM : q.r === 1.2 ? FIREC : q.r >= 3 ? FLARE : LAMPC,
        h: i === 0 ? 1.3 : q.r === 1.2 ? 0.4 : 1.35,
      }),
    );
  } else if (phase === 'intro') introLights(l, f);
  else {
    dayLights().forEach((q, i) => l.push({ ...q, i: n * f, c: i ? LAMPC : WARM, h: 1.3 }));
  }
  fx.forEach((q) => {
    if (q.k !== 'light' || T < q.t) return;
    const p = (T - q.t) / q.d;
    if (p < 1) l.push({ x: q.x, y: q.y, r: q.r, i: q.i * (1 - p) * (0.35 + 0.65 * dark), c: q.c, h: q.h || 1 });
  });
  return l.slice(0, 20);
}
const dayLights = () => {
  const fg = G.sky === 'fog' ? -0.5 : 0,
    l = [{ x: C, y: C, r: 2.7 + fg }];
  G.builds.forEach(
    (b) => b.type === 'lamp' && l.push({ x: b.x, y: b.y, r: 2.3 + fg + (G.boons.includes('wick') ? 0.5 : 0) }),
  );
  G.heroes.forEach((h) => h.gear.charm === 'pinl' && l.push({ x: h.x, y: h.y, r: 1.6 }));
  if (tool === 'lamp' && hover) l.push({ ...hover, r: 2.3 + fg });
  return l;
};

/* ---------- people on the field ---------- */
const ang = (a, b, k) => {
  let d = (b - a) % (PI * 2);
  if (d > PI) d -= PI * 2;
  if (d < -PI) d += PI * 2;
  return a + d * k;
};
function unitView(u, T, dt) {
  const v = vis[u.id] || (vis[u.id] = { yaw: Math.atan2(u.face[0], u.face[1]) }),
    hero = !u.team,
    want = Math.atan2(u.face[0], u.face[1]);
  v.yaw = ang(v.yaw, want, 1 - Math.exp(-dt * 16));
  let x = u.x,
    y = u.y,
    Y = ht(x, y),
    lift = 0,
    anim = 'idle',
    t = (clock * 0.48 + u.id * 0.37) % 1,
    a = 1,
    flash = 0;
  if (u.from && T < u.from.t + u.from.d) {
    const p = clampd((T - u.from.t) / u.from.d, 0, 1),
      y0 = ht(u.from.x, u.from.y);
    x = u.from.x + (u.x - u.from.x) * p;
    y = u.from.y + (u.y - u.from.y) * p;
    if (Math.abs(y0 - Y) > 0.1) {
      const q = clampd((p - 0.2) / 0.6, 0, 1);
      lift = sin(p * PI) * 0.34;
      Y = y0 + (Y - y0) * q;
    }
  }
  if (u.from && T < u.from.t + u.from.d + 0.09) {
    anim = 'walk';
    t = ((T - u.from.t) / Math.max(0.4, u.from.d) + u.id * 0.5) % 1;
    if (u.type === 'biter') lift += Math.abs(sin(t * PI * 2)) * 0.12;
  }
  if (u.act !== undefined && T - u.act < u.actD) {
    anim = u.cast ? 'cast' : 'atk';
    t = (T - u.act) / u.actD;
    if ((!u.cast && JOBS[u.type]?.range === 1) || (u.team && u.range === 1)) {
      const q = sin(clampd((t - 0.2) / 0.5, 0, 1) * PI) * 0.16;
      x += u.face[0] * q;
      y += u.face[1] * q;
    }
  } else if (u.hurtT !== undefined && T - u.hurtT < 0.2 && anim === 'idle') {
    anim = 'hurt';
    t = (T - u.hurtT) / 0.2;
  }
  if (u.hurtT !== undefined && T - u.hurtT < 0.1) flash = 0.75;
  if (u.stun > T && !u.dead) {
    anim = 'hurt';
    t = 0.6;
  }
  if (u.type === 'moth') lift += 0.35 + sin(clock * 3 + u.id) * 0.06;
  if (u.dig) {
    const h = B.hid(u);
    v.up = clampd((v.up ?? 0) + (h ? -dt * 6 : dt * 6), 0, 1);
    if (h && Math.random() < 0.5)
      V.burst(1, ...P3(x, y, 0.04), {
        c: [
          [0.5, 0.36, 0.26],
          [0.62, 0.46, 0.32],
        ],
        v: 0.8,
        up: 1.7,
        s: 0.11,
        l: 0.5,
        r: 0.3,
      });
    Y -= (1 - v.up) * 1;
    if (v.up < 0.05) a = 0;
  }
  if (u.dead) {
    const g = T - (u.gone ?? T);
    anim = 'down';
    t = clampd(g / (hero ? 0.75 : 0.55), 0, 0.999);
    if (u.team && g > 0.7) a = 1 - (g - 0.7) / 0.35;
  } else if (u.born !== undefined && T - u.born < 0.45) {
    a = Math.max((a * (T - u.born)) / 0.45, 0);
  }
  if (u.dash && T < u.dash.t + u.dash.d) {
    const n = u.dash.p.length - 1,
      q = clampd((T - u.dash.t) / u.dash.d, 0, 0.999) * n,
      i = Math.floor(q),
      f = Math.min(1, (q - i) * 2.2),
      A = u.dash.p[i],
      Z = u.dash.p[i + 1];
    x = A.x + (Z.x - A.x) * f;
    y = A.y + (Z.y - A.y) * f;
    Y = V.groundY(x, y);
    v.yaw = Math.atan2(Z.x - A.x, Z.y - A.y);
    anim = 'atk';
    t = 0.2 + (q - i) * 0.5;
    a = f < 1 ? 0.55 : 1;
    if (Math.random() < 0.8)
      V.burst(1, x - 6, Y + 0.5, y - 6, { c: [1, 0.75, 0.3], v: 0.2, up: 0.2, g: 0, s: 0.09, l: 0.35, add: 1, h: 0.6 });
  }
  if (phase === 'dawn' && hero && !u.dead) {
    anim = 'win';
    t = (clock * 1.5 + u.id * 0.3) % 1;
  }
  if (a <= 0) return null;
  const sw = u.champ ? champSwap(u.type) : hero ? u.swap : undefined;
  u.vx = x;
  u.vy = y;
  u.vY = Y + lift;
  return {
    type: u.type,
    x,
    y,
    Y,
    lift,
    yaw: v.yaw,
    anim,
    t,
    a,
    flash,
    flashC: u.team ? [1, 0.95, 0.85] : [1, 0.5, 0.45],
    scale: u.champ ? 1.32 : 1,
    pal: V.pal(u.champ ? 'c' + u.type : hero ? 'h' + u.type : u.type, u.type, sw),
    fly: u.type === 'moth' || (u.dig && a < 1),
  };
}
function dayView() {
  return G.heroes.map((h, i) => {
    const out = [h.x - C, h.y - C],
      v = vis['d' + i] || (vis['d' + i] = { yaw: 0 });
    let x = h.x,
      y = h.y,
      lift = 0,
      anim = 'idle',
      t = (clock * 0.42 + i * 0.31) % 1,
      want = Math.atan2(out[0], out[1]);
    if (drag === i && down && down.moved && hover) {
      x = hover.x;
      y = hover.y;
      lift = 0.28;
      anim = 'hurt';
      t = 0;
    } else if (talk && talk.i === i && clock - talk.t < 4) {
      want = cam.yaw;
      if (clock - talk.t < 1.3) {
        anim = 'win';
        t = (((clock - talk.t) / 1.3) * 2) % 1;
      }
    }
    v.yaw = ang(v.yaw, want, 0.14);
    return {
      type: h.job,
      x,
      y,
      Y: ht(x, y),
      lift,
      yaw: v.yaw,
      anim,
      t,
      a: 1,
      flash: 0,
      scale: 1,
      pal: V.pal('h' + h.job, h.job, swapOf(h.gear)),
    };
  });
}

/* ---------- turning battle events into things you see and hear ---------- */
const add = (o) => fx.push(o),
  quad = (k, p, r, c, t, d, o = {}) => add({ k: 'quad', q: k, p, r, c, t, d, ...o }),
  glow = (x, y, r, c, i, t, d, h) => add({ k: 'light', x, y, r, c, i, t, d, h });
const arrowTo = (a, b, t, d, c, arc = 0.5) => add({ k: 'shot', a, b, t, d, c, arc });
function look(x, y, d = 15, secs = 1.1) {
  if (!close || follow) return;
  held = { until: clock + secs };
  cam.gx = x - 6;
  cam.gz = y - 6;
  cam.gd = Math.min(home, d);
}
function cut(type, name, line, foe) {
  const c = $('#cut');
  c.className = foe ? 'foe' : '';
  c.innerHTML = `<div><small>${name}</small><b>${line}</b></div>`;
  c.prepend(
    still(type, {
      scale: 2,
      dir: 7.4,
      anim: foe ? 'idle' : 'cast',
      t: 0.5,
      crop: foe && S.big(type) ? [0.12, 0.1, 0.76, 0.7] : [0.2, 0.2, 0.6, 0.55],
    }),
  );
  c.classList.add('on');
  clearTimeout(cut.t);
  cut.t = setTimeout(() => c.classList.remove('on'), foe ? 2300 : 1500);
}
function events() {
  const by = (id) => B.u.find((u) => u.id === id);
  for (const e of B.ev) {
    const t = e.t,
      a = e.a && by(e.a),
      up = e.x !== undefined && P3(e.x, e.y, 0.6);
    if (
      a &&
      (e.k === 'swing' || e.k === 'shot' || e.k === 'hit' || e.k === 'lantern' || e.k === 'cast' || e.k === 'hatch') &&
      !e.late
    ) {
      a.act = t;
      a.actD = Math.min(0.62, (a.cd || 1) * 0.92);
      a.cast = e.k === 'cast' || e.k === 'hatch';
      if (a.cast) a.actD = 0.8;
    }
    if (e.k === 'swing' || e.k === 'hit') {
      const m = P3((a.x + e.x) / 2, (a.y + e.y) / 2, 0.68);
      quad(
        2,
        m,
        0.72 * (a.champ || S.big(a.type) ? 1.7 : 1),
        a.team ? [1, 0.5, 0.42, 0.9] : [1, 0.97, 0.85, 0.95],
        t + 0.1,
        0.22,
        { rot: V.hash(a.id, Math.floor(t * 9)) * 1.4 - 0.7, flip: V.hash(Math.floor(t * 9), a.id) > 0.5 },
      );
      sfx('swing');
      if (e.k === 'hit') {
        V.burst(6, ...up, { c: [0.7, 0.5, 0.35], v: 1.4, up: 1.5 });
        sfx('hit');
      }
    }
    if (e.k === 'shot') {
      const f = P3(a.x, a.y, a.type === 'lamp' ? 1.15 : 0.8),
        late = e.c === 'arrow' ? 0.16 : 0.2;
      arrowTo(
        f,
        P3(e.x, e.y, 0.6),
        t + (e.late ? 0 : late),
        e.late ? 0.28 : (e.c === 'arrow' || e.c === 'spark' ? 0.4 : 0.5) - late,
        e.c,
        e.c === 'arrow' ? 0.35 : 0.9,
      );
      setTimeout(() => sfx(e.c === 'arrow' ? 'arrow' : e.c === 'fire' ? 'fire' : 'spit'), 120 / speed);
    }
    if (e.k === 'boom') {
      boom(e.x, e.y, t, 1);
      sfx('boom');
    }
    if (e.k === 'fire') {
      V.burst(16, ...P3(e.x, e.y, 0.1), {
        c: [
          [1, 0.75, 0.3],
          [1, 0.45, 0.15],
        ],
        add: 1,
        v: 1,
        up: 2.4,
        g: 1,
        r: 0.4,
      });
      glow(e.x, e.y, 2.6, FIREC, 1.2, t, 0.6);
      sfx('fire');
    }
    if (e.k === 'dmg' && e.v > 0) {
      const u = by(e.id);
      if (u) u.hurtT = t;
      const crit = e.tag || e.v >= 30;
      add({
        k: 'num',
        p: P3(e.x, e.y, u && S.big(u.type) ? 2.6 : 1.45),
        o: (V.hash(e.id, Math.floor(t * 20)) - 0.5) * 0.7,
        s: (e.tag === 'Back' ? 'Back ' : '') + e.v,
        c: e.team ? (crit ? '#ffd35c' : '#fff') : '#ff9d8f',
        big: crit,
        t,
        d: 0.8,
      });
      if (u) V.burst(crit ? 12 : 6, ...up, { c: [mainCol(u.type), [1, 1, 0.9]], v: 2, up: 1.6, s: 0.06 });
      if (e.src !== 'Fire') sfx(e.team ? 'hit' : 'clang');
    }
    if (e.k === 'heal') {
      const u = by(e.id);
      if (e.up) {
        u.gone = undefined;
        u.dead || quad(3, P3(e.x, e.y, 1.6), 0.55, [1, 0.95, 0.6, 0.9], t, 0.9, { h: 2, up: 1 });
        banner = { s: u.name + ' is back up', c: '#a8f5bb', t: clock + 1.4 };
      }
      add({ k: 'num', p: P3(e.x, e.y, 1.5), o: 0.3, s: '+' + e.v, c: '#8df0a4', t, d: 0.8 });
      V.burst(9, ...P3(e.x, e.y, 0.1), {
        c: [
          [0.55, 1, 0.7],
          [0.9, 1, 0.75],
        ],
        add: 1,
        v: 0.4,
        up: 1.4,
        g: -0.4,
        r: 0.35,
        l: 0.8,
      });
      sfx('heal');
    }
    if (e.k === 'ward') {
      quad(1, P3(e.x, e.y, 0.5), 0.8, [0.55, 0.9, 1, 1], t, 0.5);
      sfx('heal');
    }
    if (e.k === 'die') {
      const u = by(e.id);
      if (u.dead) u.gone = t;
      V.burst(e.champ ? 40 : 18, ...up, {
        c: [mainCol(u.type), mainCol(u.type).map((v) => v * 0.6), [0.25, 0.2, 0.4]],
        v: 2.2,
        up: 2.4,
        h: 0.5,
      });
      if (e.gold) {
        V.burst(Math.min(16, 3 + e.gold / 2), ...up, {
          c: [
            [1, 0.84, 0.3],
            [1, 0.95, 0.6],
          ],
          v: 1,
          up: 3.6,
          g: 8,
          s: 0.085,
          add: 0.4,
          l: 0.8,
        });
        add({
          k: 'num',
          p: P3(e.x, e.y, 0.9),
          o: 0,
          s: '+' + e.gold + ' gold',
          c: '#ffd35c',
          t: t + 0.2,
          d: 1,
          big: e.champ,
        });
        sfx('die');
        sfx('coin');
        if (e.champ) {
          banner = { s: e.champ + ' fell. Treasure found!', c: '#ffe08a', t: clock + 2 };
          sfx('gift');
        }
        if (S.big(e.type)) {
          boom(e.x, e.y, t, 2.4);
          sfx('boom');
          look(e.x, e.y, 14, 1.6);
          slowTo = 0.3;
          slow = clock + 1.2;
        } else if (!B.q.length && !B.u.some((q) => q.team && !q.dead)) {
          look(e.x, e.y, 15, 1.4);
          slowTo = 0.3;
          slow = clock + 1;
        }
      } else if (e.name) {
        banner = { s: e.name + ' is down', c: '#ff9d8f', t: clock + 1.6 };
        sfx('brk');
        bark('down', 0, 1);
      }
    }
    if (e.k === 'say') says.push(e);
    if (e.k === 'ring') {
      for (let i = 0; i < 2; i++)
        quad(1, P3(e.x, e.y, 0.08), e.r + 0.6, [1, 0.88, 0.4, 1], t + i * 0.14, 0.6, { flat: 1, g: 60 });
      sfx('ring');
    }
    if (e.k === 'break') {
      V.burst(20, ...P3(e.x, e.y, 0.5), {
        c:
          e.type === 'lamp'
            ? [
                [1, 0.8, 0.4],
                [0.4, 0.37, 0.5],
              ]
            : [
                [0.65, 0.45, 0.28],
                [0.5, 0.34, 0.22],
              ],
        v: 2,
        up: 2.2,
        s: 0.09,
      });
      sfx('brk');
      if (e.type === 'lamp')
        for (let i = 0; i < 8; i++)
          V.puff({
            ...xyz(P3(e.x, e.y, 1.2)),
            vy: 0.6,
            vx: (Math.random() - 0.5) * 0.5,
            c: [0.4, 0.4, 0.5],
            s: 0.13,
            l: 1.2,
            a: 0.5,
            t: -i * 0.08,
          });
    }
    if (e.k === 'relight') {
      glow(e.x, e.y, 3, LAMPC, 1.4, t, 0.5);
      V.burst(14, ...P3(e.x, e.y, 1.2), { c: [1, 0.85, 0.4], add: 1, v: 1, up: 1.2 });
      sfx('heal');
      by;
    }
    if (e.k === 'spike') {
      V.burst(6, ...P3(e.x, e.y, 0.2), { c: [0.85, 0.88, 0.95], v: 1.2, up: 2 });
    }
    if (e.k === 'zap') {
      const A = P3(e.bx, e.by, 1.3),
        Z = P3(e.x, e.y, 0.6);
      for (let i = 0; i < 14; i++) {
        const q = i / 13;
        V.puff({
          x: A[0] + (Z[0] - A[0]) * q + (Math.random() - 0.5) * 0.14,
          y: A[1] + (Z[1] - A[1]) * q + (Math.random() - 0.5) * 0.14,
          z: A[2] + (Z[2] - A[2]) * q,
          c: [0.7, 0.9, 1],
          add: 1,
          s: 0.08,
          l: 0.2,
        });
      }
    }
    if (e.k === 'lantern') {
      if (e.shot) arrowTo(P3(a.x, a.y, 0.7), P3(C, C, 1.3), t + 0.2, 0.3, 'spit', 0.8);
      add({ k: 'num', p: P3(C, C, 2.5), o: 0, s: '-' + e.v, c: '#ff8a7c', big: 1, t, d: 0.9 });
      V.burst(14, ...P3(C, C, 1.3), {
        c: [
          [1, 0.7, 0.3],
          [1, 0.95, 0.7],
        ],
        add: 1,
        v: 1.7,
        up: 1.6,
      });
      sfx('lan');
      if (B.lan.hp < B.lan.max * 0.7) bark('lan');
    }
    if (e.k === 'hatch') V.burst(24, ...P3(e.x, e.y, 0.5), { c: [0.7, 0.95, 0.4], v: 2, up: 2 });
    if (e.k === 'boss') {
      const u = by(e.id);
      cut(u.type, 'Out of the dark comes', e.name, 1);
      look(u.x, u.y, 15, 2.2);
      slowTo = 0.3;
      slow = clock + 1.9;
      sfx('boss');
      if (!B.wiped) Snd.music('boss');
      setTimeout(() => bark('boss', 0, 1), 1500);
    }
    if (e.k === 'champ') {
      const u = by(e.id);
      cut(u.type, 'Champion. It carries treasure', e.name, 1);
      sfx('boss');
    }
    if (e.k === 'rush') banner = { s: 'They all rush the lantern!', c: '#ff9d8f', t: clock + 2 };
    if (e.k === 'big') {
      bigShow(e, by(e.id));
      bark('big', by(e.id).type, 1);
    }
    if (e.k === 'sun') {
      boom(e.x, e.y, t, 2.6);
      quad(3, P3(e.x, e.y, 3), 1.4, [1, 0.8, 0.4, 0.5], t, 0.8, { h: 3.4, up: 1 });
      sfx('boom');
    }
  }
  B.ev.length = 0;
}
const xyz = (p) => ({ x: p[0], y: p[1], z: p[2] });
function boom(x, y, t, k) {
  const p = P3(x, y, 0.4);
  V.burst(18 * k, ...p, {
    c: [
      [1, 0.95, 0.65],
      [1, 0.7, 0.25],
      [1, 0.42, 0.12],
    ],
    add: 1,
    v: 1.7 * Math.sqrt(k),
    up: 1.7 * Math.sqrt(k),
    g: 1.4,
    s: 0.12,
    l: 0.5,
    r: 0.2 * k,
  });
  V.burst(7 * k, ...p, {
    c: [0.3, 0.27, 0.36],
    v: 0.7 * k ** 0.5,
    up: 1.2,
    g: -0.4,
    s: 0.17,
    l: 1,
    wait: 0.2,
    r: 0.3 * k,
  });
  quad(1, P3(x, y, 0.07), 0.9 + 0.7 * k, [1, 0.7, 0.3, 1], t, 0.4, { flat: 1, g: 40 });
  quad(0, p, 0.7 + 0.7 * k, [1, 0.6, 0.25, 0.55], t, 0.28);
  glow(x, y, 2 + k, FIREC, 1.5, t, 0.45);
}
function bigShow(e, u) {
  const t = e.t,
    H = JOBS[u.type].name;
  u.act = t;
  u.cast = true;
  u.actD = 1.1;
  cut(u.type, H, e.name);
  sfx('big');
  look(e.x, e.y, 14.5, 1.3);
  slowTo = 0.42;
  slow = clock + 1.1;
  const COL = {
    warden: [0.5, 0.75, 1, 1],
    archer: [0.7, 1, 0.55, 1],
    lamp: [1, 0.7, 0.3, 1],
    mender: [0.55, 1, 0.75, 1],
    dancer: [1, 0.45, 0.55, 1],
    bell: [1, 0.88, 0.4, 1],
  }[u.type];
  quad(
    4,
    P3(e.x, e.y, 0.06),
    1.35,
    COL.map((v, i) => (i === 3 ? 0.7 : v)),
    t,
    1.1,
    { flat: 1, g: 44 },
  );
  glow(e.x, e.y, 3, COL.slice(0, 3), 1, t, 1.2);
  V.burst(20, ...P3(e.x, e.y, 0.1), {
    c: [COL.slice(0, 3), [1, 1, 1]],
    add: 1,
    v: 0.7,
    up: 2.2,
    g: -0.6,
    r: 0.7,
    l: 0.9,
  });
  if (u.type === 'warden') {
    e.hits.forEach((h) => {
      const a = P3(h.x, h.y, 0.5),
        b = P3(e.x, e.y, 0.5);
      for (let i = 0; i < 9; i++)
        V.puff({
          x: a[0],
          y: a[1],
          z: a[2],
          vx: (b[0] - a[0]) * 2,
          vy: 0.3,
          vz: (b[2] - a[2]) * 2,
          c: COL.slice(0, 3),
          add: 1,
          s: 0.09,
          l: 0.5,
          t: -0.2 - i * 0.03,
        });
    });
    quad(1, P3(e.x, e.y, 0.07), 3.2, COL, t + 0.5, 0.5, { flat: 1, g: 64 });
    V.burst(26, ...P3(e.x, e.y, 0.1), { c: [0.8, 0.7, 0.55], v: 3.4, up: 1.2, wait: 0.01 });
  }
  if (u.type === 'archer')
    e.hits.forEach((h, i) => {
      const b = P3(h.x, h.y, 0.4);
      arrowTo(
        P3(e.x, e.y, 1.2),
        [b[0] * 0.5 + (e.x - 6) * 0.5, 9, b[2] * 0.5 + (e.y - 6) * 0.5],
        t + 0.3 + i * 0.03,
        0.22,
        'arrow',
        0,
      );
      arrowTo([b[0] + 0.5, b[1] + 7, b[2] + 0.5], b, t + 0.45 + i * 0.07, 0.2, 'gold', 0);
      quad(1, P3(h.x, h.y, 0.06), 0.7, [1, 0.95, 0.6, 1], t + 0.65 + i * 0.07, 0.3, { flat: 1 });
    });
  if (u.type === 'lamp') {
    const h = e.hits[0],
      p = P3(h.x, h.y, 3);
    add({ k: 'orb', a: p, b: P3(h.x, h.y, 0.5), t, d: 0.7 });
  }
  if (u.type === 'mender')
    e.hits.forEach((h, i) =>
      quad(3, P3(h.x, h.y, 1.7), 0.6, [0.6, 1, 0.7, 0.45], t + 0.45 + i * 0.06, 0.9, { h: 2.2, up: 1 }),
    );
  if (u.type === 'dancer') {
    u.dash = { p: [...e.hits, { x: e.x, y: e.y }], t: t + 0.22, d: 0.16 * e.hits.length };
    e.hits.slice(1).forEach((h, i) => {
      quad(2, P3(h.x, h.y, 0.7), 1, [1, 0.6, 0.6, 1], t + 0.3 + i * 0.16, 0.22, { rot: i * 1.1, flip: i % 2 });
      setTimeout(() => sfx('swing'), 400 + i * 200);
    });
  }
  if (u.type === 'bell') {
    for (let i = 0; i < 4; i++) quad(1, P3(e.x, e.y, 0.08), 4.6, COL, t + 0.4 + i * 0.13, 0.75, { flat: 1, g: 80 });
    sfx('ring');
  }
}
function fxDraw(T, dt) {
  const quads = [];
  fx = fx.filter((f) => T < f.t + f.d);
  for (const f of fx) {
    const p = (T - f.t) / f.d;
    if (p < 0) continue;
    if (f.k === 'quad')
      quads.push({
        k: f.q,
        p: f.p,
        r: f.r,
        c: f.c,
        t: p,
        flat: f.flat,
        rot: f.rot,
        flip: f.flip,
        h: f.h,
        up: f.up,
        g: f.g,
      });
    if (f.k === 'shot') {
      const q = [0, 1, 2].map((i) => f.a[i] + (f.b[i] - f.a[i]) * p);
      q[1] += sin(p * PI) * f.arc;
      const C2 = {
        arrow: [1, 0.95, 0.8],
        gold: [1, 0.88, 0.45],
        fire: [1, 0.66, 0.25],
        spit: [0.78, 0.95, 0.4],
        spark: [0.6, 1, 0.85],
      }[f.c];
      if (f.c === 'arrow' || f.c === 'gold') {
        const D = [0, 1, 2].map((i) => f.b[i] - f.a[i]),
          L = hypot(...D) || 1,
          sl = (cos(p * PI) * f.arc * PI) / L;
        for (let i = 0; i < 7; i++)
          V.puff({
            x: q[0] - (D[0] / L) * i * 0.06,
            y: q[1] - (D[1] / L + sl) * i * 0.06,
            z: q[2] - (D[2] / L) * i * 0.06,
            c: i > 4 ? [1, 1, 1] : f.c === 'gold' ? C2 : [0.72, 0.52, 0.34],
            s: i > 4 || i === 0 ? 0.1 : 0.055,
            l: 0.02,
            add: f.c === 'gold' ? 1 : 0,
          });
        if (f.c === 'gold') V.puff({ x: q[0], y: q[1], z: q[2], c: C2, add: 1, s: 0.07, l: 0.14 });
      } else {
        quads.push({ k: 0, p: q, r: f.c === 'fire' ? 0.62 : 0.42, c: [...C2, 1], t: 0, g: 9 });
        for (let i = 0; i < 2; i++)
          V.puff({
            x: q[0] + (Math.random() - 0.5) * 0.16,
            y: q[1] + (Math.random() - 0.5) * 0.16,
            z: q[2] + (Math.random() - 0.5) * 0.16,
            vy: 0.3,
            c: C2,
            add: 1,
            s: 0.1,
            l: 0.35,
          });
      }
    }
    if (f.k === 'orb') {
      const q = p * p,
        y = f.a[1] + (f.b[1] - f.a[1]) * Math.max(0, (p - 0.6) / 0.4) ** 2;
      quads.push({
        k: 0,
        p: [f.a[0], y, f.a[2]],
        r: 0.5 + 1.5 * Math.min(1, p * 1.6),
        c: [1, 0.82, 0.4, 1],
        t: 0,
        g: 16,
      });
      if (Math.random() < 0.9)
        V.burst(2, f.a[0], y, f.a[2], { c: [1, 0.8, 0.35], add: 1, v: 1.4, up: 0, g: 0, s: 0.1, l: 0.4 });
    }
  }
  return quads;
}
let amb = 0;
function ambient(dt, us) {
  // the world keeps moving: flame, fireflies, petals, weather
  const day = dark < 0.5;
  amb += dt;
  while (amb > 0.05) {
    amb -= 0.05;
    const L = P3(C, C, 1.25);
    if (Math.random() < 0.5 && (phase !== 'intro' || scene.lit))
      V.puff({
        x: L[0] + (Math.random() - 0.5) * 0.25,
        y: L[1] + 0.2,
        z: L[2] + (Math.random() - 0.5) * 0.25,
        vy: 0.8,
        vx: (Math.random() - 0.5) * 0.2,
        c: [1, 0.7, 0.25],
        add: 1,
        s: 0.06,
        l: 1.1,
        g: -0.2,
      });
    const lamps = B ? B.b : phase === 'intro' ? [] : G.builds;
    lamps.forEach((b) => {
      if (b.type === 'lamp' && (b.hp === undefined || b.hp > 0) && Math.random() < 0.07)
        V.puff({ ...xyz(P3(b.x, b.y, 1.45)), vy: 0.6, c: [1, 0.75, 0.3], add: 1, s: 0.05, l: 0.9 });
    });
    if (B) {
      B.fires.forEach((f) => {
        for (let i = 0; i < 2; i++)
          V.puff({
            x: f.x - 6 + (Math.random() - 0.5) * 0.8,
            y: ht(f.x, f.y) + 0.05,
            z: f.y - 6 + (Math.random() - 0.5) * 0.8,
            vy: 1.2 + Math.random(),
            c: Math.random() < 0.5 ? [1, 0.75, 0.28] : [1, 0.42, 0.12],
            add: 1,
            s: 0.14,
            l: 0.5,
          });
      });
      B.u.forEach((u) => {
        if (u.dead || u.vx === undefined) return;
        const p = {
          x: u.vx - 6 + (Math.random() - 0.5) * 0.5,
          y: u.vY + Math.random() * 0.8,
          z: u.vy - 6 + (Math.random() - 0.5) * 0.5,
        };
        if (u.burn > B.t && Math.random() < 0.6) V.puff({ ...p, vy: 1, c: [1, 0.55, 0.18], add: 1, s: 0.1, l: 0.4 });
        if (u.stun > B.t && Math.random() < 0.5) {
          const a = clock * 6 + Math.random();
          V.puff({
            x: u.vx - 6 + cos(a) * 0.35,
            y: u.vY + 1.25,
            z: u.vy - 6 + sin(a) * 0.35,
            c: [1, 0.95, 0.5],
            add: 1,
            s: 0.09,
            l: 0.22,
          });
        }
        if (u.shield > 0 && Math.random() < 0.5) V.puff({ ...p, vy: 0.5, c: [0.5, 0.85, 1], add: 1, s: 0.07, l: 0.5 });
        if (u.rage >= 100 && Math.random() < 0.6)
          V.puff({ ...p, y: u.vY, vy: 1.3, c: [1, 0.85, 0.35], add: 1, s: 0.07, l: 0.7 });
        if (u.champ && Math.random() < 0.4)
          V.puff({ ...p, y: u.vY, vy: 0.9, c: [1, 0.3, 0.3], add: 1, s: 0.08, l: 0.7 });
        if (u.team && B.sky === 'fire' && Math.random() < 0.25)
          V.puff({
            ...p,
            y: u.vY + 1,
            vy: 0.2,
            vx: (Math.random() - 0.5) * 0.8,
            c: [0.8, 1, 0.4],
            add: 1,
            s: 0.06,
            l: 0.9,
          });
      });
    }
    const r = () => (Math.random() - 0.5) * 13;
    if (!day && Math.random() < 0.25)
      V.puff({
        x: r(),
        y: 1 + Math.random() * 1.4,
        z: r(),
        vx: (Math.random() - 0.5) * 0.5,
        vy: 0.1,
        vz: (Math.random() - 0.5) * 0.5,
        c: [0.75, 1, 0.5],
        add: 1,
        s: 0.05,
        l: 2.6,
        in: 1,
        drag: 0,
      });
    if (day && Math.random() < 0.14)
      V.puff({
        x: r() - 2,
        y: 3 + Math.random() * 2,
        z: r(),
        vx: 0.7,
        vy: -0.5,
        vz: 0.3,
        c: Math.random() < 0.5 ? [1, 0.8, 0.86] : [1, 0.93, 0.7],
        s: 0.06,
        l: 4,
        in: 1,
        drag: 0,
      });
    const w = phase === 'intro' ? '' : G.sky;
    if (dark > 0.4) {
      if (w === 'rain')
        for (let i = 0; i < 16; i++) {
          const x = r(),
            z = r(),
            y = 6 + Math.random() * 3;
          for (let j = 0; j < 3; j++)
            V.puff({ x, y: y + j * 0.09, z, vy: -13, c: [0.6, 0.72, 0.95], a: 0.5, s: 0.04, l: 0.5, drag: 0 });
        }
      if (w === 'fog' && Math.random() < 0.5)
        V.puff({
          x: r(),
          y: 0.9 + Math.random() * 0.8,
          z: r(),
          vx: 0.3,
          c: [0.55, 0.58, 0.74],
          a: 0.13,
          s: 0.8,
          l: 5,
          in: 1,
          drag: 0,
        });
      if (w === 'gale')
        for (let i = 0; i < 2; i++) {
          const x = r() - 3,
            y = 1 + Math.random() * 2.5,
            z = r();
          for (let j = 0; j < 6; j++)
            V.puff({ x: x + j * 0.1, y, z, vx: 9, c: [0.8, 0.85, 1], a: 0.3, s: 0.04, l: 0.7, in: 1, drag: 0 });
        }
      if (w === 'red' && Math.random() < 0.3)
        V.puff({ x: r(), y: 0.8, z: r(), vy: 0.5, c: [1, 0.25, 0.25], add: 1, s: 0.06, l: 2.5, in: 1 });
    }
  }
}

/* ---------- words over the field ---------- */
function word(s, x, y, z, col, a = 1, edge = '#1a1428') {
  hx.globalAlpha = a;
  hx.font = `900 ${z}px Pop, sans-serif`;
  hx.textAlign = 'center';
  hx.lineJoin = 'round';
  hx.lineWidth = z * 0.3;
  hx.strokeStyle = edge;
  hx.strokeText(s, x, y);
  hx.fillStyle = col;
  hx.fillText(s, x, y);
  hx.globalAlpha = 1;
}
const bar = (x, y, w, p, col, h = 4) => {
  hx.fillStyle = '#1a1428';
  hx.fillRect(x - w / 2 - 1.5, y - 1.5, w + 3, h + 3);
  hx.fillStyle = col;
  hx.fillRect(x - w / 2, y, Math.max(0, w * p), h);
};
function bubble(s, x, y) {
  hx.font = '700 13px Pop, sans-serif';
  const words = s.split(' '),
    rows = [''];
  words.forEach((w) => {
    const l = rows[rows.length - 1];
    if (hx.measureText(l + ' ' + w).width > 190 && l) rows.push(w);
    else rows[rows.length - 1] = l ? l + ' ' + w : w;
  });
  const w = Math.max(...rows.map((r) => hx.measureText(r).width)) + 24,
    h = rows.length * 18 + 14;
  x = clampd(x, w / 2 + 6, cw - w / 2 - 6);
  y = Math.max(h + 60, y);
  hx.fillStyle = '#fff8ea';
  hx.beginPath();
  hx.roundRect(x - w / 2, y - h - 8, w, h, 10);
  hx.moveTo(x - 7, y - 9);
  hx.lineTo(x + 7, y - 9);
  hx.lineTo(x, y);
  hx.fill();
  hx.fillStyle = '#22203a';
  hx.textAlign = 'center';
  rows.forEach((r, i) => hx.fillText(r, x, y - h + 9 + i * 18));
}
function overlay(T) {
  hx.clearRect(0, 0, cw, ch);
  const Z = clampd(V.project(0, 1, 0).s * 0.24, 10, 19),
    pr = (p) => V.project(...p);
  if (phase === 'day') {
    const by = {};
    G.wave.forEach((g) => (by[g.side] = (by[g.side] || 0) + g.n));
    Object.entries(by).forEach(([s, n]) => {
      const d = [
          [0, -1],
          [1, 0],
          [0, 1],
          [-1, 0],
        ][s],
        bob = sin(clock * 2.4) * 0.12,
        a = pr([d[0] * (7.7 + bob), 0.4, d[1] * (7.7 + bob)]),
        b = pr([d[0] * 6.9, 0.4, d[1] * 6.9]),
        r = Math.atan2(b.y - a.y, b.x - a.x),
        k = Z / 9;
      hx.save();
      hx.translate(a.x, a.y);
      hx.rotate(r);
      hx.scale(k, k);
      hx.fillStyle = '#c8323e';
      hx.strokeStyle = '#1a1428';
      hx.lineWidth = 2.6;
      hx.beginPath();
      hx.moveTo(14, 0);
      hx.lineTo(1, -10);
      hx.lineTo(1, -5);
      hx.lineTo(-12, -5);
      hx.lineTo(-12, 5);
      hx.lineTo(1, 5);
      hx.lineTo(1, 10);
      hx.closePath();
      hx.stroke();
      hx.fill();
      hx.restore();
      word(n + '', a.x - cos(r) * Z * 2.1, a.y - sin(r) * Z * 2.1 + Z * 0.5, Z * 1.5, '#fff');
    });
    G.heroes.forEach((h, i) => {
      if (talk && talk.i === i && clock - talk.t < 4) {
        const p = pr(P3(h.x, h.y, 1.6));
        bubble(talk.s, p.x, p.y);
      } else if ((i === sel && tab === 'heroes') || (hover && drag === null && hover.x === h.x && hover.y === h.y)) {
        const p = pr(P3(h.x, h.y, 1.55));
        word(JOBS[h.job].name, p.x, p.y, Z, '#fff');
      }
    });
    return;
  }
  if (phase === 'intro') introWords(pr);
  if (!B) return;
  B.u.forEach((u) => {
    if (u.dead || u.vx === undefined) return;
    if (u.dig && B.hid(u)) return;
    const big = S.big(u.type),
      p = pr([u.vx - 6, u.vY + (big ? 2.75 : u.type === 'brute' ? 1.75 : 1.5) * (u.champ ? 1.22 : 1), u.vy - 6]),
      w = Z * (big ? 5 : u.champ ? 3.2 : 2.2);
    u.sx = p.x;
    u.sy = p.y;
    if (u.champ || big) word(u.champ || u.name, p.x, p.y - 4, Z * 0.82, u.champ ? '#ffb3a8' : '#ff9d8f');
    if (!u.team || u.hp < u.max || u.champ)
      bar(p.x, p.y, w, u.hp / u.max, u.team ? '#e2574c' : u.hp / u.max < 0.35 ? '#e8a51f' : '#5ccf7a', big ? 6 : 4);
    if (!u.team) bar(p.x, p.y + 7, w, u.rage / 100, u.rage >= 100 ? '#fff0a0' : '#e8a51f', 2);
  });
  fx.forEach((f) => {
    if (f.k !== 'num' || T < f.t) return;
    const p = (T - f.t) / f.d,
      a = p > 0.7 ? (1 - p) / 0.3 : 1,
      q = pr([f.p[0] + V.right[0] * f.o, f.p[1] + p * 0.55, f.p[2] + V.right[2] * f.o]);
    word(f.s, q.x, q.y, Z * (f.big ? 1.25 : 0.95) * (p < 0.1 ? 1.3 - p * 3 : 1), f.c, a);
  });
  says = says.filter((q) => T < q.t + 1.1);
  says.forEach((q) => {
    const u = B.u.find((v) => v.id === q.id);
    if (u && u.sx) word(q.s, u.sx, u.sy - 9, Z * 0.92, '#ffe08a', T - q.t > 0.85 ? (1.1 - T + q.t) / 0.25 : 1);
  });
  if (B.lan.hp < B.lan.max) {
    const l = pr(P3(C, C, 2.35));
    word(Math.ceil(B.lan.hp) + '', l.x, l.y, Z * 1.2, B.lan.hp < 35 ? '#ff8a7c' : '#fff');
  }
  if (talk && clock - talk.t < 2.6) {
    const u = B.u[talk.i];
    if (u && !u.dead && u.sx) bubble(talk.s, u.sx, u.sy - 12);
  }
  if (banner && clock < banner.t)
    word(
      banner.s,
      cw / 2,
      Math.max(100, ch * 0.19),
      Math.min(42, cw / 15),
      banner.c || '#ffe08a',
      Math.min(1, (banner.t - clock) * 4),
    );
}

/* ---------- the loop ---------- */
function frame(now) {
  const real = Math.min(0.05, (now - last) / 1000);
  last = now;
  clock += real;
  const want = phase === 'night' || phase === 'over' || phase === 'title' ? 1 : 0,
    was = dark;
  dark += Math.sign(want - dark) * Math.min(Math.abs(want - dark), real * (want ? 0.62 : 0.5));
  const sm = clock < slow ? slowTo : 1;
  let run = 0;
  if (B && phase === 'night' && !paused && dark > 0.8) {
    run = real * speed * sm;
    acc += run;
    let n = 0;
    while (acc >= 0.05 && n++ < 12) {
      acc -= 0.05;
      if (B.done) B.t += 0.05;
      else B.tick();
    }
    events();
    if (clock - lastHud > 0.15) {
      lastHud = clock;
      hud();
      battlePanel();
      Snd.heat(
        clampd(
          B.u.filter((u) => u.team && !u.dead).length / 9 +
            (B.u.some((u) => S.big(u.type) && !u.dead) ? 0.6 : 0) +
            (B.lan.hp < 35 ? 0.3 : 0),
          0.1,
          1,
        ),
      );
    }
    if (!B.wiped && !B.done && !B.u.some((u) => !u.team && !u.dead)) {
      B.wiped = 1;
      Snd.music('lose');
      setTimeout(() => {
        if (B && B.wiped && !B.done) banner = { s: 'Everyone is down', c: '#ff9d8f', t: clock + 2.2 };
      }, 900);
    }
    if (B.done && !endAt) {
      endAt = clock + (B.done === 'won' ? 1.3 : 1.8);
      if (B.done === 'lost') {
        banner = { s: 'The lantern went out', c: '#ff9d8f', t: clock + 2 };
        sfx('lose');
        if (!B.wiped) Snd.music('lose');
        V.burst(60, ...P3(C, C, 1.3), {
          c: [
            [0.5, 0.5, 0.6],
            [1, 0.6, 0.2],
          ],
          v: 2.4,
          up: 2.4,
          s: 0.12,
          l: 1.4,
        });
      }
    }
    if (endAt && clock > endAt) {
      endAt = 0;
      if (B.done === 'won') sunrise();
      else {
        phase = 'over';
        finish();
      }
    }
  } else if (B && phase !== 'night') {
    B.t += real;
    run = real;
  }
  if (phase === 'dawn' && clock > dawnAt) {
    phase = 'report';
    finish();
  }
  if (phase === 'intro') {
    introFrame(real);
    if (phase === 'intro') dark = scene.dark;
  }
  const T = B ? B.t + Math.min(0.05, acc) : clock;
  if (held && clock > held.until) {
    held = null;
    cam.gx = 0;
    cam.gz = 0;
    cam.gd = home;
  }
  if (follow && B) {
    const u = B.u.find((q) => q.id === follow);
    if (u && !u.dead) {
      cam.gx = (u.vx ?? u.x) - 6;
      cam.gz = (u.vy ?? u.y) - 6;
      cam.gd = Math.min(home, 15);
    } else {
      follow = null;
      held = { until: clock };
    }
  }
  if (phase === 'title') titleFrame(real);
  const us = B
      ? B.u.map((u) => unitView(u, T, Math.max(run, 0))).filter(Boolean)
      : phase === 'intro'
        ? introView()
        : dayView(),
    tiles = [],
    quads = fxDraw(T, run);
  ambient(paused ? 0 : real, us);
  if (phase === 'day') {
    if (!routes) routes = findRoutes();
    const show = tab === 'build' || tab === 'tonight' || drag !== null;
    if (tab === 'build' || drag !== null) {
      const L = dayLights();
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++)
          if (!G.map.b[K(x, y)] && L.some((l) => hypot(l.x - x, l.y - y) <= l.r))
            tiles.push({ x, y, c: [1, 0.8, 0.2, 0.8] });
    }
    if (show)
      routes.forEach((r) =>
        r.forEach(([x, y], i) => {
          const q = (clock * 5 - i) % 12,
            pls = q > 0 && q < 2.4 ? 1 - Math.abs(q - 1.2) / 1.2 : 0;
          tiles.push({ x, y, up: 0.012, k: 6, c: [0.9, 0.12, 0.18, 0.75 + pls * 0.9] });
        }),
      );
    const h = tab === 'heroes' && !tool ? G.heroes[sel] : null;
    if (h && h.x >= 0) {
      const hh = drag !== null && hover ? hover : h,
        R =
          JOBS[h.job].range +
          (h.on.includes('eye') ? 1 : 0) +
          (h.gear.weapon === 'long' ? 1 : 0) -
          (G.sky === 'gale' && JOBS[h.job].range > 1 ? 1 : 0),
        rr = h.order === 'guard' ? Math.max(R, 4) : R;
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
          const d = Math.abs(hh.x - x) + Math.abs(hh.y - y);
          if (d && d <= R && !G.map.b[K(x, y)]) tiles.push({ x, y, up: 0.006, c: [0.2, 0.45, 1, 1] });
        }
      tiles.push({ x: h.x, y: h.y, k: 5, up: 0.02, c: [1, 1, 1, 0.9] });
    }
    if (hover && (tool || drag !== null || tab === 'heroes'))
      tiles.push({
        x: hover.x,
        y: hover.y,
        k: 5,
        up: 0.024,
        c: S.canPlace(G, hover.x, hover.y, drag !== null || !tool ? G.heroes[sel] : null)
          ? [0.6, 1, 0.65, 1]
          : [1, 0.3, 0.3, 1],
      });
    if (queue.length && clock > queue[0].t) {
      const q = queue.shift(),
        n = heroIs(q.j);
      if (n >= 0) {
        const keep = nextTalk;
        speak(n, q.s);
        nextTalk = Math.max(keep, clock + 8);
      }
    }
    if (clock > nextTalk && tab !== 'shop') chatter();
  }
  const q0 = 0.18 + dark * 0.5;
  if (phase === 'intro') introQuads(quads);
  if (phase !== 'intro' || scene.lit)
    quads.push({ k: 0, p: P3(C, C, 1.25), r: 1.5 + sin(clock * 8) * 0.04, c: [1, 0.72, 0.32, q0], t: 0, g: 26 });
  (B ? B.b : phase === 'intro' ? [] : G.builds).forEach((b) => {
    if (b.type === 'lamp' && (b.hp === undefined || b.hp > 0))
      quads.push({ k: 0, p: P3(b.x, b.y, 1.38), r: 0.75, c: [1, 0.72, 0.32, q0 * 0.9], t: 0, g: 16 });
  });
  if (B)
    B.u.forEach((u) => {
      if (u.shield > 0 && !u.dead && u.vx !== undefined)
        quads.push({ k: 1, p: [u.vx - 6, u.vY + 0.6, u.vy - 6], r: 0.82, c: [0.5, 0.85, 1, 0.8], t: 0.8, g: 18 });
    });
  V.setBuilds(B ? B.b : phase === 'intro' ? [] : G.builds);
  V.frame(
    {
      night: dark,
      sky: phase !== 'intro' && (dark > 0.02 || phase !== 'day') ? G.sky : 'clear',
      sunA: 0.95 - dark * 1.5 + (phase === 'dawn' || phase === 'report' ? 0.4 * dark : 0),
      dusk: clampd(sin(dark * PI) * 1.1, 0, 1),
      lights: lights(T),
      tiles,
      units: us,
      quads,
    },
    run || (paused ? 0 : real),
    real,
  );
  overlay(T);
  requestAnimationFrame(frame);
}
let dawnAt = 0;
function sunrise() {
  phase = 'dawn';
  dawnAt = clock + 2.8;
  banner = { s: 'Dawn!', c: '#ffe08a', t: clock + 2.6 };
  sfx('dawn');
  Snd.music('day');
  bark('won', 0, 1);
  follow = null;
  held = { until: clock + 2.9 };
  cam.gx = 0;
  cam.gz = 0;
  cam.gd = close ? 16 : home;
  if (close) cam.gy += 0.7;
}

/* ---------- panels ---------- */
function hud() {
  const left = B ? B.q.length + B.u.filter((u) => u.team && !u.dead).length : 0,
    lh = Math.ceil(B ? B.lan.hp : G.lantern),
    d = G.dare && G.dares.find((q) => q[0] === G.dare);
  $('#hud').innerHTML =
    `<div class="chip">${B ? 'Night' : 'Day'} <b>${G.night}</b>${G.night <= S.NIGHTS ? ` of ${S.NIGHTS}` : ''}</div><div class="chip g"><b>${G.gold + (B ? B.gold : 0)}</b> gold</div><div class="chip">Lantern <b>${lh}</b><span class="bar"><i style="width:${(lh / G.max) * 100}%;background:${lh < 35 ? '#d8434e' : '#e8a51f'}"></i></span></div>${G.sky !== 'clear' ? `<div class="chip d">${SKY[G.sky][0]}</div>` : ''}${B ? `<div class="chip"><b>${left}</b> left</div>` : ''}${d && B ? `<div class="chip d">${DARES[d[0]][0]} <b>+${d[1]}</b></div>` : ''}`;
}
let team = false; // the team panel stays out of the way at night until it is asked for
function controls() {
  const full = !!B && !team;
  if (document.body.classList.contains('full') !== full) {
    document.body.classList.toggle('full', full);
    size();
  }
  const c = $('#ctl');
  c.innerHTML = '';
  const add = (t, on, f) => {
    const b = el(`<button aria-pressed="${on}">${t}</button>`);
    b.onclick = () => {
      Snd.wake();
      f();
      controls();
    };
    c.append(b);
  };
  if (B) {
    add(paused ? 'Play' : 'Pause', paused, () => (paused = !paused));
    [1, 2, 4].forEach((s) => add(s + 'x', speed === s, () => (speed = s)));
    add('Team', team, () => (team = !team));
    add('Close-ups', close, () => {
      close = !close;
      if (!close) held = { until: clock };
    });
  }
  add('Sound', Snd.on.sfx, () => (Snd.on.sfx = !Snd.on.sfx));
  add('Music', Snd.on.music, () => (Snd.on.music = !Snd.on.music));
  if (!B && phase === 'day') add('Menu', false, title);
}
function camButtons() {
  const c = $('#cam');
  [
    ['Turn the view left', '<path d="M4 12a8 8 0 1 0 3-6.2"/><path d="M8 1.5 6.6 6.2l4.7 1.4"/>', () => turn(1)],
    ['Turn the view right', '<path d="M20 12a8 8 0 1 1-3-6.2"/><path d="m16 1.5 1.4 4.7-4.7 1.4"/>', () => turn(-1)],
    [
      'Whole field',
      '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
      () => {
        home = 29;
        letGo();
        cam.gx = cam.gz = 0;
        cam.gd = home;
        cam.gp = 0.66;
      },
    ],
  ].forEach(([t, s, f]) => {
    const b = el(`<button aria-label="${t}" title="${t}"><svg viewBox="0 0 24 24">${s}</svg></button>`);
    b.onclick = f;
    c.append(b);
  });
}
const TABS = { build: 'Build', heroes: 'Heroes', shop: 'Shop', tonight: 'Tonight' };
function panel() {
  if (phase !== 'day') return;
  const n = $('#tabs'),
    key = tab + (tab === 'heroes' ? sel : ''),
    top = body.scrollTop,
    same = body.dataset.t === key;
  n.style.display = '';
  n.innerHTML = '';
  Object.entries(TABS).forEach(([k, t]) => {
    const b = el(
      `<button role="tab" aria-selected="${tab === k}">${t}${(k === 'heroes' && G.heroes.some((h) => h.points > 0)) || (k === 'shop' && G.bag.some((q) => G.heroes.some((h) => ['new', 'up'].includes(S.worth(h, q))))) || (k === 'tonight' && !G.dare) ? '<i></i>' : ''}</button>`,
    );
    b.onclick = () => {
      Snd.wake();
      tab = k;
      if (k !== 'build') tool = null;
      sfx('pick');
      panel();
    };
    n.append(b);
  });
  body.innerHTML = '';
  ({ build: pBuild, heroes: pHeroes, shop: pShop, tonight: pTonight })[tab]();
  body.dataset.t = key;
  body.scrollTop = same ? top : 0;
  $('#foot').style.display = '';
  const go = $('#go');
  go.textContent = 'Let night fall';
  go.onclick = night;
}
const thingPic = (() => {
  const c = {};
  return (k) => {
    if (!c[k]) {
      const p = document.createElement('canvas');
      p.width = p.height = 32;
      const g = p.getContext('2d'),
        r = (col, x, y, w, h) => {
          g.fillStyle = col;
          g.fillRect(x, y, w, h);
        };
      if (k === 'wall') {
        for (let i = 0; i < 4; i++) {
          const t = 7 + (i % 2) * 3;
          r('#4a3022', 2 + i * 7, t - 1, 7, 24 - (i % 2) * 3);
          r('#a67548', 3 + i * 7, t, 5, 21 - (i % 2) * 3);
          r('#c99860', 3 + i * 7, t, 2, 21 - (i % 2) * 3);
          r('#d9ad78', 4 + i * 7, t - 3, 3, 3);
        }
        r('#5c3f2c', 1, 14, 30, 4);
        r('#74503a', 1, 14, 30, 2);
        r('#5c3f2c', 1, 23, 30, 3);
      }
      if (k === 'lamp') {
        r('#5a5266', 14, 18, 4, 11);
        r('#4a4356', 10, 28, 12, 3);
        r('#4a4356', 9, 16, 14, 2);
        r('#ffc94f', 10, 7, 12, 9);
        r('#fff0b4', 13, 9, 6, 6);
        r('#4a4356', 10, 7, 1, 9);
        r('#4a4356', 21, 7, 1, 9);
        r('#5f576e', 8, 5, 16, 2);
        r('#5f576e', 11, 3, 10, 2);
        r('#c9993f', 14, 1, 4, 2);
      }
      if (k === 'spike') {
        r('#5c4334', 2, 23, 28, 7);
        r('#8a6446', 3, 23, 26, 4);
        [
          [4, 9],
          [11, 5],
          [18, 8],
          [24, 11],
        ].forEach(([x, y]) => {
          for (let j = 0; j < 23 - y; j++) {
            const w = Math.min(5, 1 + (j >> 2));
            r('#8d97aa', x + 2 - (w >> 1), y + j, w, 1);
            r('#e8eef5', x + 2 - (w >> 1), y + j, Math.ceil(w / 2), 1);
          }
        });
      }
      if (k === 'oil') {
        r('#2a2038', 3, 18, 26, 9);
        r('#2a2038', 7, 15, 18, 14);
        r('#6a5290', 8, 19, 8, 2);
        r('#8a6fb0', 10, 18, 4, 1);
        r('#7a5238', 17, 5, 10, 13);
        r('#94674a', 18, 5, 4, 13);
        r('#c9993f', 17, 8, 10, 2);
        r('#c9993f', 17, 14, 10, 2);
      }
      c[k] = p;
    }
    const q = document.createElement('canvas');
    q.width = q.height = 32;
    q.getContext('2d').drawImage(c[k], 0, 0);
    q.style.width = '48px';
    return q;
  };
})();
function pBuild() {
  body.append(
    el('<h2>Build your defense</h2>'),
    el('<p class="q">Pick something, then click the field. Click it again to take it back for all your gold.</p>'),
  );
  Object.entries(BUILD).forEach(([k, b]) => {
    const r = el(
      `<button class="row ${tool === k ? 'on' : ''}" aria-pressed="${tool === k}"><span class="t"><b>${b.name}</b><small>${b.text}</small></span><span class="cost">${b.price} gold</span></button>`,
    );
    r.prepend(thingPic(k));
    r.onclick = () => {
      Snd.wake();
      tool = tool === k ? null : k;
      sfx('pick');
      panel();
    };
    body.append(r);
  });
  const tips = S.gearTips(G).slice(0, 3);
  if (tips.length) {
    body.append(el('<h3>Gear up</h3>'));
    tips.forEach((t) => body.append(tipRow(t)));
  }
  body.append(
    el(
      '<div><h3>Reading the field</h3><p class="q"><b>Red tiles</b> are the paths monsters will walk tonight. Block one and they find another.</p><p class="q"><b>Yellow tiles</b> are lit. Heroes hit harder there, and they can\'t aim at monsters hiding in the dark.</p><p class="q">Drag the ground to turn the view. Scroll or pinch to zoom.</p></div>',
    ),
  );
  if (G.boons.length) {
    body.append(el('<h3>Your blessings</h3>'));
    G.boons.forEach((k) => {
      const r = el(
        `<div class="row gold"><span class="t"><b>${BOONS[k][0]}</b><small>${BOONS[k][1]}</small></span></div>`,
      );
      r.prepend(Icons.skill('b_' + k, 'boon'));
      body.append(r);
    });
  }
}
function pHeroes() {
  const h = G.heroes[sel] || G.heroes[(sel = 0)],
    j = JOBS[h.job],
    row = el('<div class="hs"></div>');
  G.heroes.forEach((q, i) => {
    const b = el(`<button aria-pressed="${i === sel}">${q.points > 0 ? '<span class="dot"></span>' : ''}</button>`);
    b.append(bust(q, 0), JOBS[q.job].name);
    b.onclick = () => {
      sel = i;
      sfx('pick');
      queue = [];
      speak(i);
      panel();
    };
    row.append(b);
  });
  body.append(row);
  const m = {};
  Object.values(h.gear).forEach((k) => k && Object.entries(GEAR[k][4]).forEach(([a, v]) => (m[a] = (m[a] || 0) + v)));
  const lv = 1 + (h.lvl || 0) * 0.08,
    w = el(
      `<div class="who"><div><h2>${j.name}</h2><p>${j.job}. ${j.blurb}</p>${h.hurt ? '<p style="color:#ffb3a8;font-weight:700">Hurt: starts tonight at 60% health.</p>' : ''}<div class="stat"><div>${Math.round((j.hp + (G.boons.includes('oak') ? 25 : 0)) * lv) + (m.hp || 0)} <span>health</span></div><div>${Math.round(j.atk * lv) + (m.atk || 0)} <span>attack</span></div><div>${j.range + (m.range || 0) + (h.on.includes('eye') ? 1 : 0)} <span>range</span></div></div></div></div>`,
    );
  w.prepend(still(h.job, { scale: 2, dir: 7.5, swap: swapOf(h.gear), crop: [0.17, 0.2, 0.66, 0.74] }));
  body.append(w);
  const O = {
      hold: ['Hold', 'Stays on this tile and attacks what is in range.'],
      guard: ['Guard', 'Fights within 4 tiles, then comes back.'],
      hunt: ['Hunt', 'Chases every monster it can see.'],
    },
    seg = el('<div class="seg"></div>');
  Object.entries(O).forEach(([k, v]) => {
    const b = el(`<button aria-pressed="${h.order === k}">${v[0]}</button>`);
    b.onclick = () => {
      h.order = k;
      sfx('pick');
      done();
    };
    seg.append(b);
  });
  body.append(
    el('<h3 style="margin-top:4px">Orders for tonight</h3>'),
    seg,
    el(`<p class="q" style="margin:6px 0 0">${O[h.order][1]}</p>`),
  );
  body.append(
    el('<h3>Big move</h3>'),
    el(
      `<div class="row gold"><span class="t"><b>${BIG[h.job][0]}</b><small>${BIG[h.job][1]}. Charges as ${j.name} fights, then goes off by itself.</small></span></div>`,
    ),
  );
  body.lastChild.prepend(Icons.skill('big_' + h.job, h.job));
  const all = h.known.length >= 4;
  body.append(
    el(
      `<h3>Skills <span style="font-weight:500;color:#5f586e">using ${h.on.length} of ${S.slots(G)}${h.points > 0 ? `, <b style="color:#b8313c">${h.points} ${all ? 'training' : 'to learn'}</b>` : ''}</span></h3>`,
    ),
  );
  j.skills.forEach((k) => {
    const kn = h.known.includes(k),
      on = h.on.includes(k),
      r = el(
        `<button class="row ${on ? 'on' : ''}" ${!kn && !h.points ? 'disabled' : ''}><span class="t"><b>${SKILLS[k][0]}</b><small>${SKILLS[k][1]}</small></span><span class="pill ${on ? 'o' : kn ? '' : 'l'}">${on ? 'In use' : kn ? 'Use' : 'Learn'}</span></button>`,
      );
    r.prepend(Icons.skill(k, h.job));
    r.onclick = () => {
      if (!kn) {
        h.points--;
        h.known.push(k);
        if (h.on.length < S.slots(G)) h.on.push(k);
        sfx('gift');
      } else if (on) h.on = h.on.filter((q) => q !== k);
      else if (h.on.length < S.slots(G)) h.on.push(k);
      else {
        tip(`Only ${S.slots(G)} skills at once. Turn one off first`);
        sfx('no');
        return;
      }
      done();
    };
    body.append(r);
  });
  if (all) {
    const r = el(
      `<button class="row" ${h.points ? '' : 'disabled'}><span class="t"><b>Train</b><small>8% more health and attack each time${h.lvl ? `. Trained ${h.lvl} ${h.lvl === 1 ? 'time' : 'times'}` : ''}</small></span><span class="pill l">Train</span></button>`,
    );
    r.onclick = () => {
      S.train(h);
      sfx('gift');
      done();
    };
    body.append(r);
  }
  body.append(el('<h3>Gear</h3>'));
  ['weapon', 'armor', 'charm'].forEach((s) => {
    const k = h.gear[s],
      r = el(
        `<div class="row"><span class="t"><b>${k ? GEAR[k][0] : 'No ' + s}</b><small>${k ? GEAR[k][3] : 'Buy one in the shop, or beat a champion'}</small></span></div>`,
      );
    r.prepend(ico(k));
    if (k) {
      const b = el('<button class="pill">Take off</button>');
      b.onclick = () => {
        G.bag.push(k);
        h.gear[s] = null;
        done();
      };
      r.append(b);
    }
    body.append(r);
    const t = S.gearTips({ ...G, heroes: [h] }).find((q) => S.slotOf(q.k) === s);
    if (t) {
      const u = el(
          `<div class="row up"><span class="t"><small>${k ? 'Stronger' : 'Fits here'}, ${t.buy ? 'in the shop' : 'in your bag'}</small><b>${GEAR[t.k][0]}</b><small>${GEAR[t.k][3]}</small></span></div>`,
        ),
        b = el(`<button class="pill l">${t.buy ? `Buy, ${S.price(G, GEAR[t.k][2])} gold` : 'Wear it'}</button>`);
      b.onclick = () => give(t.k, h, t.buy);
      u.prepend(ico(t.k));
      u.append(b);
      body.append(u);
    }
  });
}
function give(k, h, buy) {
  const s = S.slotOf(k);
  if (buy) {
    G.gold -= S.price(G, GEAR[k][2]);
    G.shop.splice(G.shop.indexOf(k), 1);
  } else G.bag.splice(G.bag.indexOf(k), 1);
  if (h.gear[s]) G.bag.push(h.gear[s]);
  h.gear[s] = k;
  tip(`${JOBS[h.job].name} has the ${GEAR[k][0]}`);
  sfx('gift');
  V.burst(18, ...P3(h.x, h.y, 0.3), {
    c: [
      [1, 0.9, 0.5],
      [1, 1, 1],
    ],
    add: 1,
    v: 0.7,
    up: 1.8,
    g: 0,
    r: 0.4,
    l: 0.8,
  });
  speak(
    G.heroes.indexOf(h),
    pickOne(GIFT[h.job] || ['Oh, this is nice.', 'Fits perfectly.', 'I will take good care of it.']),
  );
  done();
}
function giveRow(k, buy) {
  const cost = S.price(G, GEAR[k][2]),
    poor = buy && G.gold < cost,
    s = S.slotOf(k),
    r = el(
      `<div class="row ${buy ? '' : 'gold'}"><span class="t"><b>${GEAR[k][0]}</b><small>${GEAR[k][3]}</small></span>${buy ? `<span class="cost">${cost} gold</span>` : ''}</div>`,
    ),
    t = r.querySelector('.t');
  r.prepend(ico(k));
  const line = (kind, hs) => {
    if (!hs.length) return;
    const g = el(`<span class="give ${kind}"></span>`);
    if (kind === 'swap') g.append(el('<small>Swap, a trade-off:</small>'));
    hs.forEach((h) => {
      const o = h.gear[s],
        b = el(
          `<button ${poor ? 'disabled' : ''} title="${o ? `Replaces ${GEAR[o][0]} (${GEAR[o][3]})` : 'Nothing worn yet'}">${JOBS[h.job].name}${S.worth(h, k) === 'up' ? ', stronger' : ''}</button>`,
        );
      b.onclick = () => give(k, h, buy);
      g.append(b);
    });
    t.append(g);
  };
  const w = (...q) => G.heroes.filter((h) => q.includes(S.worth(h, k)));
  line('', w('up', 'new'));
  line('swap', w('swap'));
  if (!useful(k)) {
    r.classList.add('idle');
    t.append(
      el(
        `<small class="no">${GEAR[k][4].heal && !G.heroes.some((h) => h.job === 'mender') ? 'Only helps a healer, like Sela' : G.heroes.some((h) => S.fits(h, k) && h.gear[s]) ? 'Your heroes already wear this or better' : 'Nobody here can use this'}</small>`,
      ),
    );
  }
  return r;
}
const useful = (k) => G.heroes.some((h) => S.worth(h, k)),
  usefulFirst = (l) => [...l.filter(useful), ...l.filter((k) => !useful(k))];
// one ready-made improvement, with a button that does it
function tipRow(t) {
  const h = G.heroes[t.i],
    o = h.gear[S.slotOf(t.k)],
    r = el(
      `<div class="row ${t.buy ? '' : 'gold'}"><span class="t"><b>${GEAR[t.k][0]} for ${JOBS[h.job].name}</b><small>${GEAR[t.k][3]}. ${o ? `Beats the ${GEAR[o][0]}` : `No ${S.slotOf(t.k)} yet`}</small></span></div>`,
    ),
    b = el(`<button class="pill">${t.buy ? `Buy, ${S.price(G, GEAR[t.k][2])} gold` : 'Wear it'}</button>`);
  b.onclick = () => give(t.k, h, t.buy);
  r.prepend(ico(t.k));
  r.append(b);
  return r;
}
const pickOne = (a) => a[Math.floor(Math.random() * a.length)];
function pShop() {
  if (G.bag.length) {
    body.append(el('<h2>Your bag</h2>'), el('<p class="q">Already yours. Click a hero to hand it over.</p>'));
    usefulFirst(G.bag).forEach((k) => body.append(giveRow(k)));
  }
  body.append(
    el(`<h2 ${G.bag.length ? 'style="margin-top:18px"' : ''}>Shop</h2>`),
    el('<p class="q">Click a hero to buy it for them. New stock every day.</p>'),
  );
  usefulFirst(G.shop).forEach((k) => body.append(giveRow(k, 1)));
  if (!G.shop.length) body.append(el('<p class="q">Sold out for today.</p>'));
  const f = Object.keys(JOBS).filter((j) => !G.heroes.some((h) => h.job === j));
  if (f.length) {
    body.append(el('<h3>Heroes for hire</h3>'));
    f.forEach((k) => {
      const j = JOBS[k],
        cost = S.price(G, j.price),
        r = el(
          `<button class="row" ${G.gold < cost ? 'disabled' : ''}><span class="t"><b>${j.name}, ${j.job}</b><small>${j.blurb}</small></span><span class="cost">${cost} gold</span></button>`,
        );
      r.prepend(bust(k, 52));
      r.onclick = () => {
        let p = null;
        for (let d = 1; d < 5 && !p; d++)
          for (let x = C - d; x <= C + d; x++)
            for (let y = C - d; y <= C + d; y++) if (!p && S.canPlace(G, x, y, {})) p = [x, y];
        G.gold -= cost;
        G.heroes.push(S.makeHero(k, ...p, G.night));
        sel = G.heroes.length - 1;
        tab = 'heroes';
        sfx('dawn');
        V.burst(26, ...P3(...p, 0.2), {
          c: [
            [1, 0.9, 0.5],
            [1, 1, 1],
          ],
          add: 1,
          v: 1.4,
          up: 2,
          r: 0.3,
        });
        speak(sel);
        tip(`${j.name} joined you. Drag them into place`);
        done();
      };
      body.append(r);
    });
  }
}
function sideName(s) {
  const d = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ][s],
    a = V.project(d[0] * 7, 0, d[1] * 7),
    b = V.project(0, 0, 0);
  return (a.y < b.y ? 'top' : 'bottom') + (a.x < b.x ? ' left' : ' right');
}
function pTonight() {
  body.append(
    el('<h2>Who comes tonight</h2>'),
    el(`<div class="row gold"><span class="t"><b>${SKY[G.sky][0]}</b><small>${SKY[G.sky][1]}</small></span></div>`),
  );
  G.wave
    .filter((g) => g.champ)
    .forEach((g) => {
      const r = el(
        `<div class="row"><span class="t"><b>${g.champ.name} ${TRAITS[g.champ.trait][0]}</b><small>${MON[g.type].name} champion. ${TRAITS[g.champ.trait][1]}. Beat it to win a piece of gear.</small></span></div>`,
      );
      r.prepend(mpic(g.type, 1));
      body.append(r);
    });
  const by = {};
  G.wave.forEach((g) => {
    (by[g.type] = by[g.type] || { n: 0, s: new Set() }).n += g.n;
    by[g.type].s.add(sideName(g.side));
  });
  Object.entries(by).forEach(([t, o]) => {
    const r = el(
      `<div class="row"><span class="t"><b>${S.big(t) ? MON[t].name : `${o.n} ${MON[t].name}${o.n > 1 ? 's' : ''}`}</b><small>${MON[t].text}. From the ${[...o.s].join(' and ')}.</small></span><span class="cost">${MON[t].gold} gold</span></div>`,
    );
    r.prepend(mpic(t));
    body.append(r);
  });
  body.append(
    el('<h3>Take a dare</h3>'),
    el('<p class="q" style="margin-bottom:8px">Pick one for extra gold. You lose nothing if you miss it.</p>'),
  );
  G.dares.forEach(([k, g]) => {
    const r = el(
      `<button class="row ${G.dare === k ? 'on' : ''}" aria-pressed="${G.dare === k}"><span class="t"><b>${DARES[k][0]}</b></span><span class="cost">+${g} gold</span></button>`,
    );
    r.onclick = () => {
      G.dare = G.dare === k ? null : k;
      sfx(G.dare ? 'coin' : 'pick');
      done();
    };
    body.append(r);
  });
}
function battlePanel() {
  if (!body.querySelector('#bl')) {
    $('#tabs').style.display = 'none';
    $('#foot').style.display = 'none';
    body.dataset.t = '';
    body.innerHTML =
      '<div id="bl"><h2>Your plan is running</h2><p class="q">Click a hero to follow them. Drag the field to look around.</p></div>';
    B.u
      .filter((u) => !u.team)
      .forEach((u) => {
        const r = el(
          `<button class="row" id="u${u.id}"><span class="t"><b>${u.name}</b><small></small><div class="bar"><i></i></div><div class="bar r"><i></i></div></span></button>`,
        );
        r.prepend(bust(G.heroes[u.id - B.b.length - 1] || u.type, 54));
        r.onclick = () => {
          if (follow === u.id) {
            follow = null;
            held = { until: clock };
          } else follow = u.id;
          battlePanel();
        };
        $('#bl').append(r);
      });
  }
  B.u
    .filter((u) => !u.team)
    .forEach((u) => {
      const r = $('#u' + u.id),
        b = r.querySelectorAll('i');
      r.style.opacity = u.dead ? 0.5 : 1;
      r.classList.toggle('on', follow === u.id);
      r.querySelector('small').textContent = u.dead
        ? 'Down for tonight'
        : `${Math.ceil(u.hp)} health, ${B.st.dmg[u.name] || 0} damage, ${B.st.kills[u.name] || 0} ${B.st.kills[u.name] === 1 ? 'kill' : 'kills'}`;
      b[0].style.cssText = `width:${(u.hp / u.max) * 100}%;background:${u.hp / u.max < 0.35 ? '#d8434e' : '#3f9a5a'}`;
      b[1].style.width = u.rage + '%';
    });
}

/* ---------- night, dawn and the cards between ---------- */
function night() {
  Snd.wake();
  plan = copy(G);
  tool = null;
  drag = null;
  hover = null;
  fx = [];
  says = [];
  vis = {};
  acc = 0;
  endAt = 0;
  paused = false;
  talk = null;
  queue = [];
  follow = null;
  phase = 'night';
  B = new S.Battle(G);
  B.u.forEach((u, i) => (u.swap = swapOf(G.heroes[i].gear)));
  B.L = B.lights();
  Snd.music('night');
  sfx('night');
  banner = { s: `Night ${G.night}${G.sky !== 'clear' ? ': ' + SKY[G.sky][0] : ''}`, t: clock + 2.4 };
  hud();
  controls();
  battlePanel();
  quiet = 0;
  const b0 = B;
  setTimeout(() => B === b0 && phase === 'night' && bark('start'), 2600);
}
function advice(b) {
  const o = [],
    s = b.st,
    top = Object.entries(s.lan).sort((x, y) => y[1] - x[1])[0];
  const T = {
    Husk: 'Husks ignore your heroes and walk straight to the lantern. Put Joma and some spikes on their path.',
    Biter: 'They slipped past on one side. A barricade or a hero there would hold them.',
    Spitter: 'They hit the lantern from 4 tiles away. Put a lamp further out so Jasper can see them.',
    'Gloom moth': 'Jasper and Jon can hit them, so keep that side lit.',
    Shade: 'Keep a fighter close to the lantern.',
    Digger: "Walls and spikes don't stop them. Keep a hero next to the lantern for when they come up.",
    'The Snuffer': 'Slow it with oil and spikes, and keep Joma in front.',
    'Mother Mire': 'She spits from 3 tiles away. Send Kit or a lamp out to meet her.',
  };
  if (top && top[1] >= 10)
    o.push(
      `<b>${top[0]}${MON[Object.keys(MON).find((k) => MON[k].name === top[0])].gold > 50 ? '' : 's'} did the most harm to the lantern (${top[1]}).</b> ${T[top[0]] || ''}`,
    );
  if (s.lamps >= 2)
    o.push(
      `<b>${s.lamps} lamps went out.</b> ${G.heroes.some((h) => h.on.includes('rekindle')) ? 'Keep Jon closer so the lamps get relit.' : 'Jon can learn Rekindle to relight them.'}`,
    );
  if (s.dark >= 12)
    o.push(
      `<b>Your heroes were hit ${s.dark} times while standing in the dark.</b> That hurts 25% more, so light the places where they fight.`,
    );
  const down = b.u.filter((u) => !u.team && u.dead).map((u) => u.name);
  if (down.length)
    o.push(
      `<b>${down.join(' and ')} went down.</b> ${G.heroes.some((h) => h.job === 'mender') ? 'Armor or a safer spot would help.' : 'Armor would help, or hire Sela to heal.'}`,
    );
  const f = b.u.filter((u) => !u.team && !(s.dmg[u.name] > 0) && u.type !== 'mender').map((u) => u.name);
  if (f.length)
    o.push(`<b>${f.join(' and ')} dealt no damage.</b> Move them closer to a red path, or change their orders.`);
  if (G.heroes.some((h) => h.points > 0))
    o.push('<b>You still have skills to learn.</b> Look for the red dot on the Heroes tab.');
  if (!s.big) o.push('<b>No big moves went off.</b> They charge faster when heroes are in the thick of it.');
  if (!o.length) o.push('<b>That went very well.</b> Save some gold for the harder nights.');
  return o.slice(0, 3);
}
const overlayCard = (html, wide) => {
    const o = $('#over');
    o.innerHTML = `<div class="card ${wide ? 'wide' : ''}">${html}</div>`;
    o.classList.add('on');
    return o;
  },
  shut = () => $('#over').classList.remove('on'),
  castRow = (anim, list = G.heroes) => {
    const c = el('<div class="cast"></div>');
    list.forEach((h, i) =>
      c.append(still(h.job, { scale: 2, dir: i < list.length / 2 ? 0.5 : 7.5, anim, t: 0.5, swap: swapOf(h.gear) })),
    );
    return c;
  };
function finish() {
  const b = B,
    best = Object.entries(b.st.dmg).sort((x, y) => y[1] - x[1])[0],
    won = b.done === 'won',
    tips = advice(b),
    kills = b.u.filter((u) => u.team && u.dead).length,
    n = G.night,
    next = JSON.parse(plan),
    res = won ? S.dawn(next, b) : null,
    end = won && n === S.NIGHTS;
  const o = overlayCard(
    `<h1>${end ? 'The lantern still burns. You won!' : won ? `You made it through night ${n}` : `The lantern went out on night ${n}`}</h1><p>${end ? `Seven nights, ${next.score.kills} monsters, ${next.score.champs} champions beaten.` : won ? `You earned ${b.gold} gold from monsters and ${res.pay} from the town.` : 'Nothing is lost. Change your plan and try the same night again.'}</p><div class="nums"><div><b>${kills}</b>monsters killed</div><div><b>${Math.ceil(b.lan.hp)}</b>lantern health left</div><div><b>${best ? best[0] : 'Nobody'}</b>did the most damage${best ? ` (${best[1]})` : ''}</div></div>${res && res.dare ? `<div class="won ${res.dare[1] ? '' : 'lostd'}">${res.dare[1] ? `<b>Dare done: ${res.dare[0]}.</b> +${res.dare[2]} gold` : `Dare missed: ${res.dare[0]}`}</div>` : ''}${res && res.found.length ? `<div class="won"><b>Treasure:</b> ${res.found.map((k) => GEAR[k][0]).join(' and ')}. It's in your bag.</div>` : ''}${end ? '<p>Go on into the endless nights to see how long you can hold, or start over on a new map.</p>' : `<h3>${won ? 'What to know for tomorrow' : 'What went wrong'}</h3><ul>${tips.map((t) => `<li>${t}</li>`).join('')}</ul>`}<div class="acts"></div>`,
  );
  if (res && res.found.length)
    o.querySelectorAll('.won').forEach((w) => {
      if (w.textContent.startsWith('Treasure')) res.found.forEach((k) => w.prepend(ico(k)));
    });
  if (won) o.querySelector('.card').prepend(castRow('win'));
  const a = o.querySelector('.acts'),
    btn = (t, f, alt) => {
      const x = el(`<button class="${alt ? 'alt' : ''}">${t}</button>`);
      x.onclick = () => {
        shut();
        f();
      };
      a.append(x);
    };
  if (won) {
    btn(end ? 'Keep going, harder' : 'Choose a blessing', () => boon(next));
    if (end) Snd.music('ending');
    if (end)
      btn(
        'Play a new map',
        () => {
          level = G.level || 'normal';
          fresh();
        },
        1,
      );
    else
      btn(
        'Play this night again',
        () => {
          G = JSON.parse(plan);
          toDay('heroes');
        },
        1,
      );
  } else {
    btn('Change my plan', () => {
      G = JSON.parse(plan);
      toDay('heroes');
    });
    if (dayStart)
      btn(
        'Start this day over',
        () => {
          G = JSON.parse(dayStart);
          toDay('build');
        },
        1,
      );
  }
  a.firstChild.focus({ preventScroll: true });
  hud();
}
function boon(next) {
  if (!next.offer || !next.offer.length) {
    G = next;
    dayStart = copy(G);
    toDay('build');
    return;
  }
  const o = overlayCard(
      `<h1>Choose a blessing</h1><p>The town leaves three gifts at dawn. Keep one for the rest of the run.</p><div class="boons"></div>`,
      1,
    ),
    w = o.querySelector('.boons');
  next.offer.forEach((k) => {
    const b = el(`<button><b>${BOONS[k][0]}</b><small>${BOONS[k][1]}</small></button>`);
    b.prepend(Icons.skill('b_' + k, 'boon'));
    b.onclick = () => {
      shut();
      sfx('gift');
      S.takeBoon(next, k);
      G = next;
      dayStart = copy(G);
      toDay('build');
      tip(`${BOONS[k][0]}: ${BOONS[k][1].toLowerCase()}`);
    };
    w.append(b);
  });
  w.firstChild.focus({ preventScroll: true });
}
function toDay(t) {
  B = null;
  phase = 'day';
  leaveTitle();
  fx = [];
  says = [];
  vis = {};
  banner = null;
  routes = null;
  talk = null;
  queue = [];
  nextTalk = clock + 5;
  tab = t;
  sel = Math.min(sel, G.heroes.length - 1);
  letGo();
  cam.gx = cam.gz = 0;
  cam.gd = home;
  Snd.music('day');
  save();
  hud();
  controls();
  panel();
}
function fresh(seed) {
  G = S.newGame(typeof seed === 'number' ? seed : Math.floor(Math.random() * 1e6), level);
  dayStart = copy(G);
  sel = 0;
  V.setMap(G.map);
  toDay('build');
}
/* ---------- the start screen ---------- */
let saved = false,
  listening = false,
  level = 'normal';
const mmss = (n) => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, '0')}`,
  T$ = () => $('#title');
function title() {
  if (phase === 'day' && saved) save();
  shut();
  tool = null;
  drag = null;
  talk = null;
  banner = null;
  follow = held = null;
  phase = 'title';
  listening = false;
  Snd.music('title');
  document.body.classList.add('title');
  size();
  cam.gp = 0.62;
  controls();
  menu();
}
function leaveTitle() {
  saved = true;
  if (!document.body.classList.contains('title')) return;
  document.body.classList.remove('title');
  T$().innerHTML = '';
  size();
  cam.gp = 0.74;
}
// the camera drifts slowly round the island, which sits beside the menu when there is room
function titleFrame(real) {
  if (!ptr.size && !matchMedia('(prefers-reduced-motion:reduce)').matches) cam.gy += real * 0.07;
  const side = cw > 860 ? 4.6 : 0,
    R = V.right;
  if (R) {
    cam.gx = -R[0] * side;
    cam.gz = -R[2] * side;
    if (cw <= 860) {
      cam.gx += sin(cam.yaw) * 7;
      cam.gz += cos(cam.yaw) * 7;
    }
  }
  cam.gd = cw > 860 ? 27 : 33;
  if (listening) {
    Snd.heat(clampd(Snd.pos * 1.5, 0.1, 1));
    if (Snd.pos >= 1) {
      const l = Snd.songs,
        i = l.findIndex((q) => q.id === Snd.mode);
      Snd.music(l[(i + 1) % l.length].id, 1);
      songs();
    }
    const s = Snd.songs.find((q) => q.id === Snd.mode),
      b = T$().querySelector('.song.on i'),
      t = T$().querySelector('.song.on time');
    if (b) {
      b.style.width = Math.min(100, Snd.pos * 100) + '%';
      t.textContent = `${mmss(Snd.pos * s.secs)} / ${mmss(s.secs)}`;
    }
  }
}
function menu() {
  const w = T$();
  w.innerHTML = `<h1 class="${menu.seen ? '' : 'new'}" aria-label="Lanternguard"><i></i><img src="img/logo.webp" alt=""></h1><div class="menu"></div>`;
  menu.seen = 1;
  const m = w.querySelector('.menu'),
    add = (t, note, f, c = '') => {
      const b = el(`<button class="${c}"><b>${t}</b>${note ? `<small>${note}</small>` : ''}</button>`);
      b.onclick = () => {
        Snd.wake();
        sfx('pick');
        f();
      };
      m.append(b);
    };
  if (saved)
    add(
      'Continue',
      `Day ${G.night}, ${S.LEVELS[G.level || 'normal'].name}, ${G.gold} gold`,
      () => {
        V.setMap(G.map);
        toDay('build');
      },
      'main',
    );
  add('New game', '', () => pick(), saved ? '' : 'main');
  add('Songs', '', () => songs());
  add('How to play', '', () => hello(true));
  m.firstChild.focus({ preventScroll: true });
}
/* ---------- the opening scene: three walkers, dark woods, an old lantern ---------- */
let scene = null;
const WAY = [
    [1.4, 11.4],
    [2, 9.6],
    [3.4, 8.8],
    [4.6, 8.6],
    [5.6, 8.2],
  ],
  STAND = [
    [4.6, 7.2],
    [6.1, 7.9],
    [7.6, 7.3],
  ],
  LURK = [
    [2.2, 6.4, 'biter'],
    [3.4, 3.3, 'shade'],
    [9.4, 3.6, 'biter'],
    [9.9, 7.6, 'brute'],
    [8.7, 9.7, 'biter'],
  ];
const LINE = [
    [1, 2.9, 0, 'Is it supper time yet?'],
    [3, 4.7, 2, 'You ate an hour ago.'],
    [4.8, 6.6, 1, 'What a lovely night for a walk!'],
    [6.7, 8.6, 2, 'Quiet. Something is following us.'],
    [8.7, 10.4, 1, 'Ooh! Look, a lantern!'],
    [10.5, 12.1, 0, 'Can we cook on it?'],
    [12.4, 14, 2, 'Great. They found us.'],
    [17, 18.9, 1, 'Ha! They hate the light!'],
    [19, 21.1, 0, 'Then we stay. I will make soup.'],
    [21.2, 23.2, 2, 'Of course you will.'],
  ],
  FIRE = 15.2,
  END = 24.6;
const along = (d) => {
    for (let i = 0; i < WAY.length - 1; i++) {
      const [a, b] = WAY[i],
        [c, e] = WAY[i + 1],
        l = hypot(c - a, e - b);
      if (d <= l || i === WAY.length - 2) {
        const q = d / l;
        return [a + (c - a) * q, b + (e - b) * q];
      }
      d -= l;
    }
  },
  ease = (q) => ((q = clampd(q, 0, 1)), q * q * (3 - 2 * q));
function woods() {
  // thick trees everywhere except the path, the clearing, and the side the camera looks from
  const h = new Array(N * N).fill(1),
    b = new Array(N * N).fill(0),
    pts = Array.from({ length: 40 }, (_, i) => along(i * 0.2)),
    yaw = 0.62,
    fx = sin(yaw),
    fz = cos(yaw);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const d = hypot(x - C, y - C);
      if (d < 3.1) continue;
      const near = pts.some(([a, c]) => hypot(x - a, y - c) < 1.05),
        front = [...pts, [C, C], [C + 1.5, C + 1.5]].some(([a, c]) => {
          const u = x - a,
            v = y - c,
            k = u * fx + v * fz;
          return k > 0 && k < 3.4 && Math.abs(u * fz - v * fx) < 1.1;
        }),
        r = V.hash(x, y, 77);
      if (!near && !front && r < 0.78 && !LURK.some(([a, c]) => hypot(a - x, c - y) < 0.8))
        b[K(x, y)] = r < 0.7 ? 2 : 3;
      if (!near && d > 5 && V.hash(x >> 1, y >> 1, 5) > 0.6) h[K(x, y)] = 2;
    }
  return { seed: 77, h, b, woods: 1, unlit: 1 };
}
function intro() {
  shut();
  T$().innerHTML = '';
  fx = [];
  vis = {};
  talk = banner = null;
  tool = null;
  phase = 'intro';
  scene = { t: 0, dark: 0.5, lit: false, map: woods(), said: -1 };
  document.body.classList.add('title', 'intro');
  size();
  V.setMap(scene.map);
  V.parts.length = 0;
  Object.assign(cam, { yaw: 0.5, gy: 0.5, pitch: 0.52, gp: 0.52, dist: 15, gd: 15 });
  [cam.x, cam.z] = [cam.gx, cam.gz] = [WAY[1][0] - C, WAY[1][1] - C];
  Snd.music('woods', 1);
  const k = $('#skip');
  k.onclick = introEnd;
  k.focus({ preventScroll: true });
}
function introEnd() {
  if (phase !== 'intro') return;
  document.body.classList.remove('intro');
  scene = null;
  dark = 1;
  cam.gp = 0.74;
  cam.yaw = cam.gy = 0.7;
  fresh();
  hello();
}
// where walker i is: Joma leads, Jon carries the light, Jasper watches the back
function walker(i) {
  const t = scene.t,
    d = t * 0.92 + 1.9 - [0, 0.95, 1.9][i],
    stop = 5.3,
    go = ease((t - 5.6 - i * 0.5) / 2.6);
  let p = along(Math.max(0, Math.min(stop + 1, d)));
  const q = along(Math.max(0, d) + 0.15);
  let yaw = Math.atan2(q[0] - p[0], q[1] - p[1]),
    walk = go < 1;
  if (go > 0) {
    const s = STAND[i],
      o = scene['o' + i] || (scene['o' + i] = p),
      n = [o[0] + (s[0] - o[0]) * go, o[1] + (s[1] - o[1]) * go];
    if (go < 1) yaw = Math.atan2(s[0] - o[0], s[1] - o[1]);
    else yaw = Math.atan2(C - s[0], C - s[1]);
    p = n;
  }
  return { x: p[0], y: p[1], yaw, walk };
}
function introFrame(real) {
  const s = scene,
    was = s.t;
  s.t += real;
  const t = s.t,
    hit = (x) => was < x && t >= x;
  s.dark = 0.5 + 0.5 * ease(t / 6);
  const j = walker(1),
    q = ease((t - 5.5) / 3);
  cam.gx = (j.x - C) * (1 - q) + 0.1 * q;
  cam.gz = (j.y - C) * (1 - q) + 0.5 * q;
  cam.gd = t < 5.5 ? 15 : t < FIRE ? 15 - ease((t - 9) / 5) * 1.6 : 13.4 + ease((t - FIRE) / 5) * 7;
  cam.gy = 0.5 + t * 0.011;
  cam.gp = 0.52 + ease((t - FIRE) / 5) * 0.1;
  LINE.forEach(([a], i) => {
    if (hit(a)) sfx('pick');
  });
  if (hit(6.4)) sfx('dig');
  if (hit(12)) sfx('boss');
  if (hit(14.2)) {
    sfx('big');
    glow(j.x, j.y, 3, FLARE, 1, clock, 1.2);
  }
  if (t > 14.2 && t < FIRE && Math.random() < 0.7) {
    const a = P3(j.x, j.y, 1.3),
      b = P3(C, C, 1.2),
      k = (t - 14.2) / (FIRE - 14.2);
    V.puff({
      x: a[0] + (b[0] - a[0]) * k,
      y: a[1] + (b[1] - a[1]) * k + sin(k * PI) * 0.7,
      z: a[2] + (b[2] - a[2]) * k,
      c: [1, 0.8, 0.35],
      add: 1,
      s: 0.16,
      l: 0.5,
    });
  }
  if (hit(FIRE)) {
    s.lit = true;
    s.map.unlit = 0;
    V.setMap(s.map);
    sfx('boom');
    sfx('dawn');
    V.burst(90, ...P3(C, C, 1.3), {
      c: [
        [1, 0.7, 0.3],
        [1, 0.95, 0.7],
      ],
      add: 1,
      v: 3,
      up: 2.6,
      g: 2,
      s: 0.1,
      l: 1.3,
    });
    glow(C, C, 9, FLARE, 2, clock, 1.6);
  }
  if (t > END) introEnd();
}
function introLights(l, f) {
  const s = scene,
    t = s.t,
    j = walker(1);
  l.push({ x: j.x, y: j.y, r: 2.5, i: f * 0.95, c: LAMPC, h: 1.2 });
  if (s.lit) l.push({ x: C, y: C, r: 2.2 + ease((t - FIRE) / 1.4) * 3, i: f * 1.1, c: WARM, h: 1.3 });
}
function introView() {
  const s = scene,
    t = s.t,
    out = ['warden', 'lamp', 'archer'].map((ty, i) => {
      const w = walker(i),
        v = vis['i' + i] || (vis['i' + i] = { yaw: w.yaw }),
        scared = t > 12 && t < FIRE + 0.6;
      let anim = w.walk ? 'walk' : 'idle',
        q = w.walk ? (t * 1.25 + i * 0.3) % 1 : (t * 0.42 + i * 0.3) % 1,
        want = w.yaw;
      const l = LINE.find(([a, b, k]) => k === i && t >= a && t < b);
      if (!w.walk && l && !(i === 1 && t < FIRE)) want = cam.yaw;
      if (i !== 1 && scared) want = i ? 0.9 : -1.6;
      if (i === 1 && t > 14 && t < 15.7) {
        anim = 'cast';
        q = Math.min(0.99, (t - 14) / 1.7);
      }
      if (i === 2 && t > 12.6 && t < FIRE) {
        anim = 'atk';
        q = 0.25;
      }
      if (t > 19 && t < 21 && i === 0) {
        anim = 'win';
        q = ((t - 19) / 1.3) % 1;
      }
      v.yaw = ang(v.yaw, want, 0.12);
      return {
        type: ty,
        x: w.x,
        y: w.y,
        Y: V.groundY(w.x, w.y),
        lift: 0,
        yaw: v.yaw,
        anim,
        t: q,
        a: 1,
        flash: 0,
        scale: 1,
        pal: V.pal('h' + ty, ty, {}),
      };
    });
  if (t > 11.6)
    LURK.forEach(([x, y, ty], i) => {
      const c = ease((t - 11.6 - i * 0.15) / 2.6) * 0.3,
        r = ease((t - FIRE - 0.25 - i * 0.06) / 1.5),
        k = c - r * 0.75,
        a = 1 - ease((t - FIRE - 0.7) / 1.1);
      if (a <= 0.02) return;
      const px = x + (C - x) * k,
        py = y + (C - y) * k,
        face = Math.atan2(C - x, C - y);
      out.push({
        type: ty,
        x: px,
        y: py,
        Y: V.groundY(px, py),
        lift: 0,
        yaw: r > 0.02 ? face + PI : face,
        anim: t < 14.2 || r > 0.02 ? 'walk' : 'idle',
        t: (t * (r > 0.02 ? 2.2 : 0.8) + i * 0.3) % 1,
        a: a * ease((t - 11.6) / 0.8),
        flash: t > FIRE && t < FIRE + 0.25 ? 0.7 : 0,
        scale: 1,
        pal: V.pal(ty, ty),
      });
    });
  return out;
}
function introQuads(q) {
  const t = scene.t,
    j = walker(1),
    p = P3(j.x, j.y, 1.25);
  q.push({ k: 0, p: [p[0], V.groundY(j.x, j.y) + 1.25, p[2]], r: 0.8, c: [1, 0.72, 0.32, 0.4], t: 0, g: 16 });
  if (t > 5.8 && t < 13) {
    const a = Math.min(1, (t - 5.8) * 1.5) * Math.min(1, 13 - t);
    [...LURK, [0.8, 7.6], [3.8, 11], [4.2, 5.2]].forEach(([x, y], i) => {
      if (sin(t * 1.7 + i * 2.1) > 0.93 || t < 5.8 + i * 0.22) return;
      const e = [x - C, V.groundY(x, y) + 0.55, y - C],
        R = V.right;
      for (const g of [-1, 1])
        q.push({
          k: 0,
          p: [e[0] + R[0] * 0.11 * g, e[1], e[2] + R[2] * 0.11 * g],
          r: 0.15,
          c: [1, 0.32, 0.22, a],
          t: 0,
          g: 8,
        });
    });
  }
}
function introWords(pr) {
  const t = scene.t,
    l = LINE.find(([a, b]) => t >= a && t < b);
  if (l) {
    const w = walker(l[2]),
      p = pr([w.x - C, V.groundY(w.x, w.y) + 1.6, w.y - C]);
    bubble(l[3], p.x, p.y);
  }
  const h = Math.min(70, ch * 0.085),
    k = Math.max(1 - t / 1.1, (t - END + 1) / 1);
  hx.fillStyle = '#07070f';
  hx.fillRect(0, 0, cw, h);
  hx.fillRect(0, ch - h, cw, h);
  if (k > 0) {
    hx.globalAlpha = Math.min(1, k);
    hx.fillRect(0, 0, cw, ch);
    hx.globalAlpha = 1;
  }
}
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') introEnd();
});
function pick() {
  const w = T$();
  w.innerHTML = `<h2>New game</h2><p>${saved ? `This replaces your run on day ${G.night}.` : 'How hard should the nights be?'}</p><div class="menu"></div>`;
  const m = w.querySelector('.menu');
  Object.entries(S.LEVELS).forEach(([k, l]) => {
    const b = el(`<button class="${k === 'normal' ? 'main' : ''}"><b>${l.name}</b><small>${l.text}</small></button>`);
    b.onclick = () => {
      Snd.wake();
      sfx('pick');
      level = k;
      intro();
    };
    m.append(b);
  });
  const x = el('<button><b>Back</b></button>');
  x.onclick = back;
  m.append(x);
  m.children[1].focus({ preventScroll: true });
}
function songs() {
  const w = T$();
  w.innerHTML = '<h2>Songs</h2><div class="songs"></div><div class="menu"><button><b>Back</b></button></div>';
  const l = w.querySelector('.songs');
  Snd.songs.forEach((q) => {
    const on = listening && Snd.mode === q.id,
      b = el(
        `<button class="song ${on ? 'on' : ''}" aria-pressed="${on}" aria-label="${on ? 'Stop' : 'Play'} ${q.name}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${on ? 'M6 5h4v14H6zM14 5h4v14h-4z' : 'M7 4l13 8-13 8z'}"/></svg><span><b>${q.name}</b><small>${q.text}</small>${on ? '<span class="bar"><i></i></span>' : ''}</span><time>${mmss(q.secs)}</time></button>`,
      );
    b.onclick = () => {
      Snd.wake();
      if (on) {
        listening = false;
        Snd.music(null);
      } else {
        listening = true;
        if (!Snd.on.music) {
          Snd.on.music = true;
          controls();
        }
        Snd.heat(0);
        Snd.music(q.id, 1);
      }
      songs();
      T$()
        .querySelector(`.song:nth-child(${Snd.songs.indexOf(q) + 1})`)
        ?.focus();
    };
    l.append(b);
  });
  w.querySelector('.menu button').onclick = back;
}
function back() {
  listening = false;
  Snd.music('title');
  menu();
}
addEventListener('keydown', (e) => {
  if (
    e.key === 'Escape' &&
    phase === 'title' &&
    !$('#over').classList.contains('on') &&
    T$().querySelector('.menu button:last-child b')?.textContent.match(/ack$/)
  )
    back();
});
function hello(read) {
  const o = overlayCard(
    `<h1>${read ? 'How to play' : 'Welcome, keeper'}</h1><p>Keep the lantern burning for seven nights.</p><ul><li><b>By day,</b> you place heroes, build, buy gear and choose skills.</li><li><b>At night,</b> you watch. Your heroes fight on their own, following your plan.</li><li><b>Every monster they kill</b> pays gold, and each dawn you keep one blessing.</li></ul><div class="acts"><button>${read ? 'Got it' : 'Start day 1'}</button></div>`,
  );
  o.querySelector('.card').prepend(
    castRow(
      'idle',
      Object.keys(JOBS).map((job) => ({ job, gear: {} })),
    ),
  );
  o.querySelector('button').onclick = () => {
    Snd.wake();
    shut();
    if (read) {
      menu();
      return;
    }
    Snd.music('day');
    speak(0, 'Day one. What is for breakfast?');
  };
}
if (!V.init(glc))
  overlayCard(
    "<h1>This browser can't show 3D</h1><p>Lanternguard needs WebGL 2. Try a current version of Chrome, Edge or Firefox.</p>",
  );
else {
  try {
    G = JSON.parse(localStorage[KEY] || 'null');
  } catch {}
  size();
  camButtons();
  if (G && G.map && G.boons) {
    dayStart = copy(G);
    saved = true;
  } else G = S.newGame(Math.floor(Math.random() * 1e6));
  V.setMap(G.map);
  cam.yaw = cam.gy;
  dark = 1;
  hud();
  title();
  Object.keys(Spr.DEF).forEach((k, i) => setTimeout(() => V.sheet(k), 30 * i));
  addEventListener('pointerdown', () => Snd.wake(), { once: true });
  document.fonts.ready.then(() => requestAnimationFrame(frame));
}
window.LG = {
  get G() {
    return G;
  },
  set G(v) {
    G = v;
    routes = null;
    V.setMap(G.map);
    toDay(tab);
  },
  get B() {
    return B;
  },
  get phase() {
    return phase;
  },
  fresh,
  night,
  turn,
  at(x, y, up = 0) {
    const p = V.project(...P3(x, y, up)),
      r = glc.getBoundingClientRect();
    return [p.x + r.left, p.y + r.top];
  },
  set speed(v) {
    speed = v;
  },
  set close(v) {
    close = v;
  },
};
