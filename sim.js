/* Lanternguard rules. No drawing in here, so the same battle can run in the page or thousands of times in Node (balance.js). */
(function (root) {
  const N = 13,
    C = 6,
    NIGHTS = 7;
  const rng = (a) => () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const D4 = [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ],
    K = (x, y) => y * N + x,
    inn = (x, y) => x >= 0 && y >= 0 && x < N && y < N,
    man = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  const LAN = { x: C, y: C };

  const JOBS = {
    warden: {
      name: 'Joma',
      job: 'Tank',
      w: 'blade',
      hp: 150,
      atk: 12,
      cd: 1.2,
      mv: 0.5,
      range: 1,
      price: 0,
      order: 'guard',
      blurb: 'Tough. Pulls monsters in and holds them.',
      skills: ['taunt', 'shield', 'shove', 'iron'],
    },
    archer: {
      name: 'Jasper',
      job: 'Archer',
      w: 'bow',
      hp: 80,
      atk: 13,
      cd: 1.3,
      mv: 0.42,
      range: 5,
      price: 0,
      order: 'hold',
      blurb: 'Long range. Best on high ground.',
      skills: ['pin', 'twin', 'eye', 'high'],
    },
    lamp: {
      name: 'Jon',
      job: 'Mage',
      w: 'staff',
      hp: 75,
      atk: 15,
      cd: 2.1,
      mv: 0.5,
      range: 4,
      price: 0,
      order: 'hold',
      blurb: 'Fire that hits groups and ignites oil.',
      skills: ['blast', 'ignite', 'flare', 'rekindle'],
    },
    mender: {
      name: 'Sela',
      job: 'Mender',
      w: 'staff',
      hp: 80,
      atk: 9,
      cd: 1.5,
      mv: 0.42,
      range: 3,
      price: 60,
      order: 'guard',
      blurb: 'Heals and shields friends.',
      skills: ['mend', 'spread', 'ward', 'revive'],
    },
    dancer: {
      name: 'Kit',
      job: 'Blade dancer',
      w: 'blade',
      hp: 90,
      atk: 14,
      cd: 0.85,
      mv: 0.3,
      range: 1,
      price: 70,
      order: 'hunt',
      blurb: 'Fast. Jumps behind enemies.',
      skills: ['step', 'backstab', 'riposte', 'finish'],
    },
    bell: {
      name: 'Tamsin',
      job: 'Bell ringer',
      w: 'blade',
      hp: 105,
      atk: 10,
      cd: 1.3,
      mv: 0.45,
      range: 1,
      price: 65,
      order: 'guard',
      blurb: 'Stuns enemies, speeds up friends.',
      skills: ['toll', 'march', 'alarm', 'echo'],
    },
  };
  const SKILLS = {
    taunt: ['Taunt', 'Monsters within 3 tiles attack this hero first'],
    shield: ['Shield wall', 'Hits from the front do half damage'],
    shove: ['Shove', 'Every 5s, knocks an enemy back a tile and stuns it'],
    iron: ['Iron skin', 'Takes 20% less damage'],
    pin: ['Pinning shot', 'Every 3rd arrow slows the target'],
    twin: ['Twin shot', 'Every 4th shot fires two arrows'],
    eye: ['Keen eye', '+1 range'],
    high: ['High ground', 'Height bonus is doubled'],
    blast: ['Fireball', 'Also burns everything next to the target'],
    ignite: ['Ignite', 'Targets keep burning for 4s'],
    flare: ['Flare', 'Every 8s, lights up the area around the target'],
    rekindle: ['Rekindle', 'Relights nearby lamps that went out'],
    mend: ['Mend', 'Heals 50% more'],
    spread: ['Shared mend', 'Friends next to the target heal too'],
    ward: ['Ward', 'Every 6s, shields a friend from 30 damage'],
    revive: ['Second wind', 'Once a night, brings back a fallen friend'],
    step: ['Shadow step', 'Every 4s, jumps behind an enemy within 4 tiles'],
    backstab: ['Backstab', 'Hits from behind do 50% more'],
    riposte: ['Riposte', '35% chance to hit back when struck'],
    finish: ['Finisher', '+60% damage to enemies under 35% health'],
    toll: ['Toll', 'Every 7s, stuns enemies within 2 tiles'],
    march: ['March', 'Friends within 2 tiles act 20% faster'],
    alarm: ['Alarm', 'Enemies within 3 tiles take 20% more damage'],
    echo: ['Echo', 'Bell skills reach 1 tile further'],
  };
  // each hero's big move. It charges as they fight and goes off by itself
  const BIG = {
    warden: ['Hold the line', 'Drags every enemy within 3 tiles in close, stuns them and gains a 70 health shield'],
    archer: ['Arrow rain', 'Up to 8 arrows at once, one for each enemy in sight'],
    lamp: ['Little sun', 'A huge blast that hits 2 tiles around and lights the area for 6 seconds'],
    mender: ['Morning light', 'Heals every friend for half their health and lifts one who has fallen'],
    dancer: ['Six steps', 'Dashes between up to 6 enemies and cuts each one'],
    bell: ['The great bell', 'Stuns every enemy within 4 tiles for 2.5 seconds'],
  };
  // picked one at a time at dawn, they last for the whole run
  const BOONS = {
    wick: ['Long wicks', 'Lamps light half a tile further'],
    barrel: ['Old barrels', 'Oil fires burn twice as long'],
    whet: ['Whetstone', 'Heroes do 12% more damage'],
    hearth: ['Warm hearth', 'Heroes near the lantern heal 3 health a second'],
    tax: ['Bounty board', 'Every monster is worth 1 more gold'],
    mason: ['Good timber', 'Barricades have twice the health'],
    sharp: ['Long nails', 'Spikes work on twice as many monsters'],
    swift: ['Night drills', 'Heroes act 8% faster'],
    vow: ['Old promise', 'The first hero to fall each night gets back up'],
    spark: ['Wild sparks', 'Lamps zap the closest monster every 2 seconds'],
    drum: ['War drum', 'Big moves charge 40% faster'],
    ledger: ['Good friends', 'Shop prices are 25% lower'],
    oak: ['Hearty stew', 'Heroes have 25 more health'],
    cold: ['Cold gate', 'Monsters arrive slowed for 5 seconds'],
    glass: ['Thick glass', 'The lantern gains 40 health'],
    hunter: ["Hunter's mark", '40% more damage to champions and bosses'],
    nettle: ['Nettle cloaks', 'Monsters take 6 damage when they hit a hero'],
  };
  const SKY = {
    clear: ['Clear night', 'Nothing unusual tonight.'],
    fog: ['Fog', 'Every light reaches half a tile less.'],
    rain: ['Rain', 'Fires go out twice as fast, but oil is much slower to cross.'],
    red: ['Red moon', 'Monsters move 15% faster and pay 50% more gold.'],
    fire: ['Firefly night', 'Fireflies follow the monsters. Heroes can see them everywhere.'],
    gale: ['Gale', 'Bows and staffs reach 1 tile less. Moths fly slower.'],
  };
  const DARES = {
    stand: ['Nobody goes down', (b) => b.st.down === 0],
    lamps: ['No lamp goes out', (b) => b.st.lamps === 0 && b.b.some((q) => q.type === 'lamp')],
    whole: ['The lantern is never hit', (b) => !Object.keys(b.st.lan).length],
    back: ['Land 8 hits from behind', (b) => b.st.back >= 8],
    trap: ['Deal 200 damage with spikes and fire', (b) => b.st.trap + b.st.fire >= 200],
    quick: ['Win within 40 seconds', (b) => b.t <= 40],
    few: ['Win with 3 buildings or fewer', (b) => b.b.length <= 3],
    big: ['Use 3 big moves', (b) => b.st.big >= 3],
  };
  const TRAITS = {
      swift: ['the Swift', 'Moves much faster'],
      stone: ['Stonehide', 'Takes 30% less damage'],
      thorn: ['the Thorned', 'Hurts fighters who hit it up close'],
      howl: ['the Howler', 'Monsters near it attack faster'],
      sly: ['the Unseen', 'Heroes only see it up close or in the light of the lantern'],
    },
    TNAMES = ['Grub', 'Morrow', 'Skarn', 'Hob', 'Vetch', 'Old Tam', 'Ruddle', 'Nix', 'Crake', 'Moll', 'Gorse', 'Pike'];
  const GEAR = {
    iron: ['Iron edge', 'blade', 25, '+4 attack', { atk: 4 }],
    moon: ['Moon sabre', 'blade', 60, '+9 attack', { atk: 9 }],
    thorn: ['Thorn blade', 'blade', 50, '+5 attack, back hits +30%', { atk: 5, back: 0.3 }],
    yew: ['Yew bow', 'bow', 25, '+4 attack', { atk: 4 }],
    long: ['Long bow', 'bow', 50, '+3 attack, +1 range', { atk: 3, range: 1 }],
    storm: ['Storm bow', 'bow', 65, '+9 attack', { atk: 9 }],
    ash: ['Ash staff', 'staff', 25, '+4 attack', { atk: 4 }],
    sun: ['Sun staff', 'staff', 60, '+9 attack', { atk: 9 }],
    kind: ['Kind staff', 'staff', 45, 'Healing +50%', { heal: 0.5 }],
    coat: ['Padded coat', 'armor', 20, '+30 health', { hp: 30 }],
    chain: ['Chain mail', 'armor', 45, '+45 health, -10% damage taken', { hp: 45, def: 0.1 }],
    plate: ['Tower plate', 'armor', 75, '+80 health, -20% damage taken, slower', { hp: 80, def: 0.2, slow: 0.25 }],
    cloak: ['Shade cloak', 'armor', 40, '+20 health, monsters look for others first', { hp: 20, hide: 1 }],
    ember: ['Ember ring', 'charm', 40, 'Hits set enemies on fire', { burn: 1 }],
    boots: ['Swift boots', 'charm', 35, 'Moves 35% faster', { fast: 0.35 }],
    lens: ['Night lens', 'charm', 45, 'Sees enemies in the dark', { lens: 1 }],
    heart: ['Heart stone', 'charm', 45, 'Heals 1.5 health a second', { regen: 1.5 }],
    coin: ['Lucky coin', 'charm', 30, 'Kills give 50% more gold', { gold: 0.5 }],
    pinl: ['Lantern pin', 'charm', 50, 'Carries a small light', { light: 1.6 }],
  };
  const BUILD = {
    wall: { name: 'Barricade', price: 8, hp: 70, text: 'Blocks the way until it is smashed' },
    lamp: { name: 'Lamp', price: 14, hp: 30, text: 'Lights 2 tiles around it. Moths love it' },
    spike: { name: 'Spikes', price: 10, hp: 5, text: 'Hurts and slows 5 monsters' },
    oil: { name: 'Oil', price: 7, hp: 1, text: 'Slows monsters. Fire sets it alight' },
  };
  const MON = {
    biter: {
      name: 'Biter',
      hp: 44,
      atk: 8,
      cd: 1,
      mv: 0.5,
      range: 1,
      climb: 1,
      gold: 4,
      text: 'Fast and weak. Bites whoever is closest',
    },
    moth: {
      name: 'Gloom moth',
      hp: 30,
      atk: 9,
      cd: 1,
      mv: 0.42,
      range: 1,
      climb: 9,
      fly: 1,
      gold: 5,
      text: 'Flies over walls and puts out lamps',
    },
    brute: {
      name: 'Husk',
      hp: 150,
      atk: 21,
      cd: 1.7,
      mv: 0.95,
      range: 1,
      climb: 1,
      gold: 11,
      text: 'Slow. Smashes straight to the lantern',
    },
    spitter: {
      name: 'Spitter',
      hp: 48,
      atk: 10,
      cd: 1.7,
      mv: 0.62,
      range: 4,
      climb: 1,
      gold: 7,
      text: 'Attacks from 4 tiles away',
    },
    shade: {
      name: 'Shade',
      hp: 58,
      atk: 16,
      cd: 1.1,
      mv: 0.36,
      range: 1,
      climb: 3,
      gold: 9,
      text: 'Slips past to your weakest hero',
    },
    digger: {
      name: 'Digger',
      hp: 72,
      atk: 13,
      cd: 1.3,
      mv: 0.6,
      range: 1,
      climb: 2,
      dig: 1,
      gold: 8,
      text: 'Tunnels under walls and spikes. Only hurt when it comes up',
    },
    queen: {
      name: 'Mother Mire',
      hp: 640,
      atk: 20,
      cd: 2,
      mv: 1.3,
      range: 3,
      climb: 1,
      gold: 60,
      text: 'Spits from 3 tiles away and hatches Biters all night',
    },
    boss: {
      name: 'The Snuffer',
      hp: 1150,
      atk: 34,
      cd: 1.8,
      mv: 1,
      range: 1,
      climb: 2,
      gold: 80,
      text: 'Puts out every lamp near it',
    },
  };
  const SIDES = ['north east', 'south east', 'south west', 'north west'];

  function makeMap(seed) {
    for (let s = seed; ; s += 7919) {
      const r = rng(s),
        h = new Array(N * N).fill(0),
        b = new Array(N * N).fill(0),
        hills = Array.from({ length: 5 }, () => {
          const a = r() * 6.28,
            d = 3 + r() * 2.6;
          return [C + Math.cos(a) * d, C + Math.sin(a) * d, 1.2 + r() * 1.6, 1.5 + r() * 1.7];
        });
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
          let v = 1.1 - Math.max(0, Math.hypot(x - C, y - C) - 1.6) * 0.8;
          for (const [a, c, w, t] of hills) v = Math.max(v, t * 1.35 - (Math.hypot(x - a, y - c) / w) * 1.05);
          h[K(x, y)] = Math.max(0, Math.min(3, Math.round(v)));
        }
      const pa = r() * 6.28,
        px = C + Math.cos(pa) * 4.3,
        py = C + Math.sin(pa) * 4.3;
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
          const d = Math.hypot(x - C, y - C),
            e = Math.min(x, y, N - 1 - x, N - 1 - y);
          if (Math.hypot(x - px, y - py) < 1.5 && e > 0) {
            b[K(x, y)] = 1;
            h[K(x, y)] = 0;
          } else if (d > 2.6 && e > 0 && r() < 0.085) b[K(x, y)] = r() < 0.6 ? 2 : 3;
        }
      const m = { seed: s, h, b },
        q = [[C, C]],
        seen = new Set([K(C, C)]);
      while (q.length) {
        const [x, y] = q.shift();
        for (const [i, j] of D4) {
          const u = x + i,
            v = y + j;
          if (inn(u, v) && !seen.has(K(u, v)) && !b[K(u, v)] && Math.abs(h[K(u, v)] - h[K(x, y)]) <= 1) {
            seen.add(K(u, v));
            q.push([u, v]);
          }
        }
      }
      let ok = true;
      for (let i = 1; i < N - 1; i++)
        for (const k of [K(i, 0), K(N - 1, i), K(i, N - 1), K(0, i)]) if (!seen.has(k)) ok = false;
      if (ok && seen.size > 130) return m;
    }
  }
  const PLAN = [
    null,
    { n: 2, a: { biter: 8 } },
    { n: 2, a: { biter: 9, moth: 4 } },
    { n: 3, a: { biter: 8, brute: 2, spitter: 2 } },
    { n: 3, a: { biter: 6, moth: 3, digger: 3, queen: 1 } },
    { n: 3, a: { biter: 9, spitter: 4, shade: 4, digger: 3, brute: 2 } },
    { n: 4, a: { biter: 11, moth: 5, brute: 4, spitter: 4, shade: 4, digger: 3 } },
    { n: 4, a: { biter: 12, moth: 4, brute: 3, spitter: 4, shade: 3, digger: 2, boss: 1 } },
  ];
  const big = (t) => t === 'boss' || t === 'queen';
  function planFor(night) {
    if (PLAN[night]) return PLAN[night];
    const k = night - NIGHTS,
      a = { biter: 11 + k * 2, moth: 4 + k, brute: 3 + k, spitter: 4 + k, shade: 4 + k, digger: 3 + k };
    if (night % 3 === 1) a.boss = 1;
    else if (night % 3 === 0) a.queen = 1;
    return { n: 4, a };
  } // nights after the last one keep growing
  function makeWave(seed, night) {
    const r = rng(seed * 31 + night * 977),
      P = planFor(night),
      order = [0, 1, 2, 3].sort(() => r() - 0.5).slice(0, P.n),
      out = [];
    for (const [t, c] of Object.entries(P.a)) {
      let left = c;
      const per = big(t) ? 1 : Math.max(2, Math.ceil(c / (r() < 0.5 ? 1 : 2)));
      while (left > 0) {
        const k = Math.min(per, left);
        out.push({
          side: order[Math.floor(r() * order.length)],
          type: t,
          n: k,
          at: big(t) ? 9 : Math.round(r() * (6 + Math.min(night, 8) * 2.6)),
        });
        left -= k;
      }
    }
    order.forEach((s) => {
      if (!out.some((g) => g.side === s)) out.push({ side: s, type: 'biter', n: 2, at: 4 });
    });
    if (night > 1) {
      const n = night >= 6 ? 2 : 1,
        pool = out
          .filter((g) => !big(g.type))
          .sort(() => r() - 0.5)
          .slice(0, n),
        tr = Object.keys(TRAITS).sort(() => r() - 0.5),
        nm = TNAMES.slice().sort(() => r() - 0.5);
      pool.forEach((g, i) => (g.champ = { name: nm[i], trait: tr[i] }));
    }
    return out.sort((a, b) => a.at - b.at);
  }
  const makeSky = (seed, night) => {
    if (night === 1) return 'clear';
    const r = rng(seed * 53 + night * 311),
      k = ['fog', 'rain', 'red', 'fire', 'gale'].sort(() => r() - 0.5);
    return r() < 0.16 ? 'clear' : k[0];
  };
  const makeDares = (seed, night) => {
    const r = rng(seed * 71 + night * 733),
      k = Object.keys(DARES)
        .filter((d) => night > 1 || !['back', 'trap', 'big'].includes(d))
        .sort(() => r() - 0.5)
        .slice(0, 3);
    return k.map((d) => [d, 14 + night * 4 + Math.floor(r() * 3) * 3]);
  };
  const makeBoons = (g) => {
    const r = rng(g.seed * 97 + g.night * 419),
      own = g.boons;
    return Object.keys(BOONS)
      .filter((k) => !own.includes(k))
      .sort(() => r() - 0.5)
      .slice(0, 3);
  };
  const makeShop = (seed, night) => {
    const r = rng(seed * 17 + night * 131),
      all = Object.keys(GEAR),
      pick = (f, n) =>
        all
          .filter(f)
          .sort(() => r() - 0.5)
          .slice(0, n);
    const cap = [0, 45, 50, 65][night] || 99;
    return [
      ...pick((k) => /blade|bow|staff/.test(GEAR[k][1]) && GEAR[k][2] <= cap, 3),
      ...pick((k) => GEAR[k][1] === 'armor' && GEAR[k][2] <= cap, 2),
      ...pick((k) => GEAR[k][1] === 'charm', 2),
    ];
  };
  const makeHero = (job, x, y, points = 0) => ({
    job,
    x,
    y,
    order: JOBS[job].order,
    gear: { weapon: null, armor: null, charm: null },
    known: [JOBS[job].skills[0]],
    on: [JOBS[job].skills[0]],
    points,
    lvl: 0,
    hurt: false,
  });
  const price = (g, p) => Math.round(p * (g.boons.includes('ledger') ? 0.75 : 1));
  const LEVELS = {
    easy: { name: 'Easy', text: 'Weaker monsters and more gold to start', hp: 0.78, atk: 0.8, gold: 90 },
    normal: { name: 'Normal', text: 'A fair fight. Plan well and you will win', hp: 1, atk: 1, gold: 60 },
    hard: { name: 'Hard', text: 'Tougher monsters and less gold to start', hp: 1.25, atk: 1.18, gold: 50 },
    nightmare: { name: 'Nightmare', text: 'Brutal monsters. Most lanterns go out', hp: 1.5, atk: 1.3, gold: 45 },
  };
  function newGame(seed, level = 'normal') {
    const map = makeMap(seed),
      g = {
        seed,
        level,
        map,
        night: 1,
        gold: LEVELS[level].gold,
        lantern: 100,
        max: 100,
        builds: [],
        bag: [],
        shop: makeShop(seed, 1),
        wave: makeWave(seed, 1),
        sky: 'clear',
        dares: makeDares(seed, 1),
        dare: null,
        boons: [],
        heroes: [],
        score: { kills: 0, gold: 0, champs: 0, dares: 0 },
      };
    const free = [
      [C - 1, C + 1],
      [C + 1, C + 1],
      [C + 1, C - 1],
    ];
    ['warden', 'archer', 'lamp'].forEach((j, i) => g.heroes.push(makeHero(j, ...free[i], 1)));
    return g;
  }
  const slots = (g) => (g.night >= 3 ? 3 : 2),
    slotOf = (k) => (/blade|bow|staff/.test(GEAR[k][1]) ? 'weapon' : GEAR[k][1]),
    fits = (h, k) => slotOf(k) !== 'weapon' || GEAR[k][1] === JOBS[h.job].w;
  const canPlace = (g, x, y, hero) =>
    inn(x, y) &&
    !g.map.b[K(x, y)] &&
    !(x === C && y === C) &&
    Math.min(x, y, N - 1 - x, N - 1 - y) >= (hero ? 2 : 1) &&
    !g.builds.some((b) => b.x === x && b.y === y && !(hero && b.type === 'oil')) &&
    !g.heroes.some((h) => h !== hero && h.x === x && h.y === y);

  class Battle {
    constructor(g, seed) {
      this.g = g;
      this.r = rng(seed || g.seed + g.night * 7);
      this.t = 0;
      this.ev = [];
      this.map = g.map;
      this.lan = { hp: g.lantern, max: g.max };
      this.gold = 0;
      this.done = null;
      this.id = 0;
      this.fires = [];
      this.flares = [];
      this.sky = g.sky || 'clear';
      this.bo = {};
      (g.boons || []).forEach((k) => (this.bo[k] = 1));
      this.chests = 0;
      this.zap = 2;
      this.st = {
        dmg: {},
        took: {},
        kills: {},
        lan: {},
        big: 0,
        down: 0,
        champs: 0,
        back: 0,
        lamps: 0,
        dark: 0,
        trap: 0,
        fire: 0,
        heal: 0,
      };
      this.b = g.builds.map((b) => {
        const hp =
          BUILD[b.type].hp * ((b.type === 'wall' && this.bo.mason) || (b.type === 'spike' && this.bo.sharp) ? 2 : 1);
        return { ...b, id: ++this.id, hp, max: hp };
      });
      this.u = g.heroes.map((h) => {
        const j = JOBS[h.job],
          m = {};
        Object.values(h.gear).forEach(
          (k) => k && Object.entries(GEAR[k][4]).forEach(([a, v]) => (m[a] = (m[a] || 0) + v)),
        );
        const lv = 1 + (h.lvl || 0) * 0.08,
          hp = Math.round((j.hp + (this.bo.oak ? 25 : 0)) * lv) + (m.hp || 0),
          sk = {};
        h.on.forEach((k) => (sk[k] = 1));
        return this.unit({
          team: 0,
          type: h.job,
          name: j.name,
          x: h.x,
          y: h.y,
          home: { x: h.x, y: h.y },
          order: h.order,
          m,
          sk,
          hp: h.hurt ? hp * 0.6 : hp,
          max: hp,
          atk: j.atk * lv + (m.atk || 0),
          rage: 35,
          cd: j.cd * (1 + (m.slow || 0) * 0.5) * (this.bo.swift ? 0.92 : 1),
          mv: j.mv * (1 + (m.slow || 0)) * (1 - (m.fast || 0)),
          range: Math.max(
            1,
            j.range + (m.range || 0) + (sk.eye ? 1 : 0) - (this.sky === 'gale' && j.range > 1 ? 1 : 0),
          ),
          climb: h.job === 'dancer' ? 3 : 1,
        });
      });
      this.q = [];
      const lane = {};
      g.wave.forEach((w) => {
        for (let i = 0; i < w.n; i++)
          this.q.push({
            at: 1.5 + w.at + i * (w.type === 'biter' ? 0.7 : 1.3),
            side: w.side,
            type: w.type,
            champ: i ? null : w.champ,
            l: (lane[w.side] = lane[w.side] ?? 3 + Math.floor(this.r() * 7)),
          });
      });
      this.q.sort((a, b) => a.at - b.at);
      this.total = this.q.length;
      this.last = this.q.length ? this.q[this.q.length - 1].at : 0;
    }
    unit(o) {
      return Object.assign(
        {
          id: ++this.id,
          face: [0, 1],
          from: null,
          next: this.r() * 0.4,
          n: 0,
          cool: {},
          slow: 0,
          stun: 0,
          burn: 0,
          shield: 0,
          dead: false,
        },
        o,
      );
    }
    e(k, o) {
      this.ev.push({ t: this.t, k, ...o });
    }
    h(p) {
      return this.map.h[K(p.x, p.y)];
    }
    at(x, y) {
      return this.u.find((u) => !u.dead && u.x === x && u.y === y);
    }
    lights() {
      const f = this.sky === 'fog' ? -0.5 : 0,
        l = [{ ...LAN, r: 2.7 + f }];
      this.b.forEach(
        (b) => b.type === 'lamp' && b.hp > 0 && l.push({ x: b.x, y: b.y, r: 2.3 + f + (this.bo.wick ? 0.5 : 0) }),
      );
      this.fires.forEach((f) => l.push({ x: f.x, y: f.y, r: 1.2 }));
      this.flares.forEach((f) => l.push({ x: f.x, y: f.y, r: f.r || 2.2 }));
      this.u.forEach((u) => !u.dead && u.m && u.m.light && l.push({ x: u.x, y: u.y, r: u.m.light }));
      return l;
    }
    lit(p) {
      return this.L.some((l) => Math.hypot(l.x - p.x, l.y - p.y) <= l.r);
    }
    hid(e) {
      return e.dig && !(e.seen > this.t);
    }
    sees(u, e) {
      if (this.hid(e)) return false;
      if (this.sky === 'fire') return true;
      if (e.trait === 'sly') return man(u, e) <= 2 || man(e, LAN) <= 2 || e.seen > this.t;
      return u.m.lens || man(u, e) <= 1 || e.burn > this.t || e.seen > this.t || this.lit(e);
    }
    reach(u, e) {
      const dh = this.h(u) - this.h(e);
      return u.range > 1 ? man(u, e) <= u.range + (dh > 0 ? 1 : 0) : man(u, e) <= 1 && (u.fly || Math.abs(dh) <= 2);
    }
    // distance to the goals over ground this unit can cross
    field(u, goals) {
      const d = new Float32Array(N * N).fill(1e9),
        q = [];
      goals.forEach((p) => {
        d[K(p.x, p.y)] = 0;
        q.push([p.x, p.y]);
      });
      for (let i = 0; i < q.length && i < 4000; i++) {
        const [x, y] = q[i],
          a = d[K(x, y)];
        for (const [p, w] of D4) {
          const m = x + p,
            n = y + w;
          if (!inn(m, n)) continue;
          const k = K(m, n);
          if (!u.fly && this.map.b[k]) continue;
          const up = this.map.h[K(x, y)] - this.map.h[k];
          if (!u.fly && (up > u.climb || up < -2)) continue;
          let c = 1;
          const o = this.at(m, n);
          if (o && o !== u && o.team === u.team) c += 2;
          else if (o && o !== u) c += 3;
          if (!u.fly) {
            const b = this.wall(m, n);
            if (b && !u.dig) {
              if (!u.team) continue;
              c += u.type === 'brute' || u.type === 'boss' ? 1 : 5;
            }
            if (m === C && n === C) continue;
          }
          if (a + c < d[k] - 1e-3) {
            d[k] = a + c;
            q.push([m, n]);
          }
        }
      }
      return d;
    }
    wall(x, y) {
      return this.b.find((b) => b.type === 'wall' && b.hp > 0 && b.x === x && b.y === y);
    }
    dirTo(u, e) {
      const a = e.x - u.x,
        b = e.y - u.y;
      if (a || b) u.face = Math.abs(a) >= Math.abs(b) ? [Math.sign(a), 0] : [0, Math.sign(b)];
    }
    step(u, goals) {
      const d = this.field(u, goals);
      let best = null,
        bd = d[K(u.x, u.y)];
      for (const [a, b] of D4) {
        const x = u.x + a,
          y = u.y + b;
        if (!inn(x, y)) continue;
        const k = K(x, y),
          dh = this.map.h[k] - this.h(u);
        if (!u.fly && (this.map.b[k] || dh > u.climb || dh < -2)) continue;
        if (x === C && y === C) continue;
        if (d[k] < bd - 1e-3) {
          bd = d[k];
          best = [x, y];
        }
      }
      if (!best) return false;
      const [x, y] = best,
        w = !u.fly && !u.dig && this.wall(x, y);
      if (w) {
        if (!u.team) return false;
        this.dirTo(u, w);
        this.smash(u, w);
        return true;
      }
      if (this.at(x, y)) {
        const o = D4.map(([a, b]) => [u.x + a, u.y + b]).filter(
          ([a, b]) =>
            inn(a, b) &&
            !this.at(a, b) &&
            !(a === C && b === C) &&
            (u.fly ||
              (!this.map.b[K(a, b)] && !this.wall(a, b) && Math.abs(this.map.h[K(a, b)] - this.h(u)) <= u.climb)) &&
            d[K(a, b)] <= d[K(u.x, u.y)] + 1.1,
        );
        if (!o.length || this.r() < 0.5) return false;
        this.go(u, ...o[Math.floor(this.r() * o.length)]);
        return true;
      }
      this.go(u, x, y);
      return true;
    }
    go(u, x, y, jump) {
      this.dirTo(u, { x, y });
      const oil =
          !u.fly && !u.dig && u.team && this.b.some((b) => b.type === 'oil' && b.hp > 0 && b.x === u.x && b.y === u.y),
        t = jump ? 0.28 : u.mv * (u.slow > this.t ? 1.8 : 1) * (oil ? (this.sky === 'rain' ? 2.6 : 1.7) : 1);
      u.from = { x: u.x, y: u.y, t: this.t, d: t };
      u.x = x;
      u.y = y;
      u.next = this.t + t;
      if (u.team && !u.fly && !u.dig) {
        const s = this.b.find((b) => b.type === 'spike' && b.hp > 0 && b.x === x && b.y === y);
        if (s) {
          s.hp--;
          u.slow = this.t + 2;
          this.e('spike', { x, y });
          this.hurt(u, 24, null, 'Spikes');
        }
      }
    }
    smash(u, b) {
      const v = u.atk * (u.type === 'brute' ? 1.8 : 1);
      b.hp -= v;
      u.next = this.t + u.cd;
      this.e('hit', { a: u.id, x: b.x, y: b.y, v: Math.round(v), kind: b.type });
      if (b.hp <= 0) {
        b.hp = 0;
        this.e('break', { x: b.x, y: b.y, type: b.type });
        if (b.type === 'lamp') this.st.lamps++;
      }
    }
    hurt(e, v, by, src, tag) {
      if (e.dead || (e.team && src !== 'big' && this.hid(e) && src !== 'Fire')) return;
      if (e.trait === 'stone') v *= 0.7;
      if (by && !by.team && this.bo.hunter && (e.champ || big(e.type))) v *= 1.4;
      if (by && by.rage !== undefined) this.charge(by, Math.min(v, e.hp) * 0.32);
      if (e.rage !== undefined) this.charge(e, v * 0.3);
      if (!e.team) {
        v *= 1 - (e.m.def || 0);
        if (e.sk.iron) v *= 0.8;
      }
      if (e.shield > 0) {
        const s = Math.min(e.shield, v);
        e.shield -= s;
        v -= s;
      }
      v = Math.max(0, Math.round(v));
      e.hp -= v;
      const n = by ? by.name : src;
      const s = this.st;
      if (e.team) {
        s.dmg[n] = (s.dmg[n] || 0) + v;
        if (src === 'Spikes') s.trap += v;
        if (src === 'Fire') s.fire += v;
      } else s.took[e.name] = (s.took[e.name] || 0) + v;
      this.e('dmg', { id: e.id, x: e.x, y: e.y, v, tag, team: e.team, src: src || (by && by.type) });
      if (by && by.team && !e.team && this.bo.nettle && by.range === 1) this.hurt(by, 6, null, 'Nettles');
      if (e.hp <= 0) {
        e.dead = true;
        e.hp = 0;
        if (e.team) {
          s.kills[n] = (s.kills[n] || 0) + 1;
          const gold = Math.round(
            (MON[e.type].gold + (this.bo.tax ? 1 : 0) + (e.champ ? 14 : 0)) *
              (e.born0 ? 0.25 : 1) *
              (this.sky === 'red' ? 1.5 : 1) *
              (1 + ((by && by.m && by.m.gold) || 0)),
          );
          if (e.champ) {
            this.chests++;
            s.champs++;
          }
          this.gold += gold;
          this.e('die', { id: e.id, x: e.x, y: e.y, gold, team: 1, champ: e.champ, type: e.type });
        } else {
          s.down++;
          this.e('die', { id: e.id, x: e.x, y: e.y, team: 0, name: e.name });
          const m = this.u.find((q) => !q.dead && !q.team && q.sk.revive && !q.cool.revive);
          if (m) {
            m.cool.revive = 1;
            e.dead = false;
            e.hp = e.max * 0.5;
            e.next = this.t + 1;
            this.say(m, 'Second wind');
            this.e('heal', { id: e.id, x: e.x, y: e.y, v: Math.round(e.hp), up: 1 });
          } else if (this.bo.vow && !this.vowed) {
            this.vowed = 1;
            e.dead = false;
            e.hp = e.max * 0.5;
            e.next = this.t + 1;
            this.say(e, 'I promised!');
            this.e('heal', { id: e.id, x: e.x, y: e.y, v: Math.round(e.hp), up: 1 });
          }
        }
      }
    }
    charge(u, v) {
      if (u.rage < 100) u.rage = Math.min(100, u.rage + v * (this.bo.drum ? 1.4 : 1));
    }
    say(u, s) {
      this.e('say', { id: u.id, s });
    }
    strike(u, e, mul = 1, noback) {
      let v = u.atk * mul,
        tag = '';
      const dh = this.h(u) - this.h(e);
      v *= 1 + Math.max(-0.15, dh * 0.15) * (u.sk && u.sk.high && dh > 0 ? 2 : 1);
      if (dh > 0 && u.range > 1 && !u.team) tag = 'High';
      const dx = Math.sign(e.x - u.x),
        dy = Math.sign(e.y - u.y),
        dot = dx * e.face[0] + dy * e.face[1],
        back = !noback && dot > 0 && u.range === 1;
      if (back) {
        v *= 1.5 + (u.sk && u.sk.backstab ? 0.5 : 0) + ((u.m && u.m.back) || 0);
        tag = 'Back';
        if (!u.team) this.st.back++;
      }
      if (!u.team) {
        if (this.bo.whet) v *= 1.12;
        if (this.lit(u)) v *= 1.2;
        if (!this.lit(e)) v *= 0.75;
        if (u.sk.finish && e.hp < e.max * 0.35) v *= 1.6;
        if (this.u.some((q) => !q.dead && !q.team && q.sk.alarm && man(q, e) <= 3 + (q.sk.echo ? 1 : 0))) v *= 1.2;
        if (u.m.burn || u.sk.ignite) this.burn(e, 4);
      } else {
        if (e.sk.shield && dot < 0) v *= 0.5;
        if (!this.lit(e)) {
          v *= 1.25;
          this.st.dark++;
        }
      }
      this.hurt(e, v * (0.92 + this.r() * 0.16), u, null, tag);
      if (!u.team && u.range === 1 && e.trait === 'thorn' && !u.dead) this.hurt(u, 5, null, 'Thorns');
      if (!u.team || e.dead || !e.sk.riposte || u.range > 1 || this.r() > 0.35) return;
      this.dirTo(e, u);
      this.say(e, 'Riposte');
      this.e('swing', { a: e.id, x: u.x, y: u.y });
      this.strike(e, u, 0.8, 1);
    }
    burn(e, s) {
      e.burn = Math.max(e.burn, this.t + s);
      e.bt = e.bt || this.t + 0.5;
    }
    light(x, y) {
      for (const b of this.b)
        if (b.type === 'oil' && b.hp > 0 && Math.abs(b.x - x) + Math.abs(b.y - y) <= 1) {
          b.hp = 0;
          this.fires.push({
            x: b.x,
            y: b.y,
            until: this.t + 6 * (this.bo.barrel ? 2 : 1) * (this.sky === 'rain' ? 0.5 : 1),
          });
          this.e('fire', { x: b.x, y: b.y });
          this.light(b.x, b.y);
        }
    }
    // big moves go off by themselves when the meter is full and there is a good moment
    bigMove(u, foes, pals) {
      const T = this.t,
        near = (n, p = u) => foes.filter((e) => man(e, p) <= n),
        go = (t, hits) => {
          u.rage = 0;
          u.next = T + t;
          this.st.big++;
          this.e('big', { id: u.id, type: u.type, name: BIG[u.type][0], x: u.x, y: u.y, hits });
          return true;
        },
        P = (e) => ({ x: e.x, y: e.y, id: e.id });
      if (u.type === 'warden') {
        const f = near(3);
        if (f.length < 2) return;
        u.shield = 70;
        this.pend(0.5, () =>
          f.forEach((e) => {
            if (e.dead) return;
            e.stun = T + 2.4;
            const p = D4.map(([a, b]) => [u.x + a, u.y + b]).find(
              ([a, b]) =>
                inn(a, b) &&
                !this.map.b[K(a, b)] &&
                !this.at(a, b) &&
                !this.wall(a, b) &&
                !(a === C && b === C) &&
                Math.abs(this.map.h[K(a, b)] - this.h(u)) <= 2,
            );
            if (p && man(e, u) > 1 && !big(e.type)) this.go(e, ...p, 1);
            this.hurt(e, u.atk * 1.5, u, 'big', 'Slam');
          }),
        );
        return go(1, f.map(P));
      }
      if (u.type === 'archer') {
        const f = foes
          .slice()
          .sort((a, b) => man(a, u) - man(b, u))
          .slice(0, 8);
        if (f.length < 3 && !f.some((e) => big(e.type) || e.champ)) return;
        const n = Math.max(5, f.length),
          h = Array.from({ length: n }, (_, i) => f[i % f.length]);
        h.forEach((e, i) => this.pend(0.65 + i * 0.07, () => !e.dead && this.hurt(e, u.atk * 1.7, u, 'big', 'Rain')));
        return go(1.2, h.map(P));
      }
      if (u.type === 'lamp') {
        const c = near(6)
          .map((e) => [e, near(2, e).length + (big(e.type) ? 2 : 0)])
          .sort((a, b) => b[1] - a[1])[0];
        if (!c || c[1] < 2) return;
        const { x, y } = c[0];
        this.pend(0.7, () => {
          this.flares.push({ x, y, r: 3, until: this.t + 6 });
          this.u
            .filter((e) => e.team && !e.dead && Math.abs(e.x - x) + Math.abs(e.y - y) <= 2)
            .forEach((e) => {
              this.hurt(e, u.atk * 2.2, u, 'big', 'Sun');
              this.burn(e, 3);
            });
          this.light(x, y);
          this.e('sun', { x, y });
        });
        return go(1.3, [{ x, y }]);
      }
      if (u.type === 'mender') {
        const hurt = pals.reduce((a, p) => a + p.max - p.hp, 0),
          fallen = this.u.find((p) => !p.team && p.dead);
        if (hurt < 110 && !fallen) return;
        this.pend(0.6, () => {
          this.u
            .filter((p) => !p.team && !p.dead)
            .forEach((p) => {
              const v = Math.round(Math.min(p.max - p.hp, p.max * 0.5));
              p.hp += v;
              this.st.heal += v;
              if (v) this.e('heal', { id: p.id, x: p.x, y: p.y, v });
            });
          if (fallen && fallen.dead && !this.at(fallen.x, fallen.y)) {
            fallen.dead = false;
            fallen.hp = fallen.max * 0.5;
            fallen.next = this.t + 0.6;
            this.e('heal', { id: fallen.id, x: fallen.x, y: fallen.y, v: Math.round(fallen.hp), up: 1 });
          }
        });
        return go(1.2, pals.map(P));
      }
      if (u.type === 'dancer') {
        const f = near(5)
          .sort((a, b) => man(a, u) - man(b, u))
          .slice(0, 6);
        if (f.length < 2 && !f.some((e) => big(e.type) || e.champ)) return;
        const h = Array.from({ length: Math.max(4, f.length) }, (_, i) => f[i % f.length]),
          hits = [P(u), ...h.map(P)];
        h.forEach((e, i) => this.pend(0.3 + i * 0.16, () => !e.dead && this.hurt(e, u.atk * 1.7, u, 'big', 'Cut')));
        return go(0.5 + h.length * 0.16, hits);
      }
      if (u.type === 'bell') {
        const f = near(4);
        if (f.length < 3 && !f.some((e) => big(e.type))) return;
        this.pend(0.45, () =>
          f.forEach((e) => {
            if (e.dead) return;
            e.stun = this.t + (big(e.type) ? 1.4 : 2.5);
            this.hurt(e, u.atk * 1.5, u, 'big', 'Toll');
          }),
        );
        return go(1.1, f.map(P));
      }
    }
    tickHero(u) {
      const foes = this.u.filter((e) => e.team && !e.dead && this.sees(u, e)),
        T = this.t,
        pals = this.u.filter((e) => !e.team && !e.dead),
        ready = (k, s) => u.sk[k] && !(u.cool[k] > T) && ((u.cool[k] = T + s), 1),
        pace = pals.some((q) => q !== u && q.sk.march && man(q, u) <= 2 + (q.sk.echo ? 1 : 0)) ? 0.8 : 1;
      this.charge(u, 0.28);
      if (u.rage >= 100 && this.bigMove(u, foes, pals)) return;
      if (u.sk.rekindle) {
        const l = this.b.find((b) => b.type === 'lamp' && b.hp <= 0 && man(b, u) <= 4);
        if (l && foes.every((f) => man(f, l) > 1) && ready('rekindle', 5)) {
          l.hp = l.max;
          this.say(u, 'Rekindle');
          this.e('relight', { x: l.x, y: l.y });
          u.next = T + 0.8;
          return;
        }
      }
      if (u.sk.toll) {
        const R = 2 + (u.sk.echo ? 1 : 0),
          f = foes.filter((e) => man(e, u) <= R);
        if (f.length >= 2 && ready('toll', 7)) {
          f.forEach((e) => (e.stun = T + (e.type === 'boss' ? 0.7 : 1.6)));
          this.say(u, 'Toll');
          this.e('ring', { x: u.x, y: u.y, r: R });
          u.next = T + 0.7;
          return;
        }
      }
      if (u.type === 'mender') {
        if (u.sk.ward) {
          const w = pals
            .filter((p) => man(p, u) <= 4 && p.shield <= 0 && foes.some((f) => man(f, p) <= 3))
            .sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
          if (w && ready('ward', 6)) {
            w.shield = 30;
            this.say(u, 'Ward');
            this.e('ward', { id: w.id, x: w.x, y: w.y });
            u.next = T + 0.6;
            return;
          }
        }
        const p = pals
          .filter(
            (p) =>
              p.hp < p.max * 0.85 && man(p, u.order === 'hold' ? u : u.home) <= u.range + (u.order === 'hold' ? 0 : 3),
          )
          .sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
        if (p) {
          if (man(p, u) <= u.range) {
            const v = (12 + u.atk * 0.5) * (1 + (u.m.heal || 0)) * (u.sk.mend ? 1.5 : 1),
              f = (q, m) => {
                const h = Math.min(q.max - q.hp, Math.round(v * m));
                q.hp += h;
                this.st.heal += h;
                if (h > 0) {
                  this.charge(u, h * 0.3);
                  this.e('heal', { id: q.id, x: q.x, y: q.y, v: Math.round(h) });
                }
              };
            f(p, 1);
            if (u.sk.spread) pals.forEach((q) => q !== p && man(q, p) <= 1 && f(q, 0.5));
            if (p !== u) this.dirTo(u, p);
            this.e('cast', { a: u.id, x: p.x, y: p.y, c: 'heal' });
            u.next = T + u.cd * pace;
            return;
          }
          if (this.step(u, [p])) return;
        }
      }
      const leash = u.order === 'hunt' ? 99 : u.order === 'guard' ? 4 : 0,
        near = foes.filter((e) => this.reach(u, e));
      let e;
      if (u.type === 'lamp' && near.length)
        e = near
          .map((f) => [
            f,
            foes.filter((q) => man(q, f) <= 1).length * 2 +
              (this.b.some((b) => b.type === 'oil' && b.hp > 0 && man(b, f) <= 1) ? 3 : 0) -
              man(f, LAN) * 0.1,
          ])
          .sort((a, b) => b[1] - a[1])[0][0];
      else if (near.length) e = near.sort((a, b) => (u.range > 1 ? (b.fly || 0) - (a.fly || 0) : 0) || a.hp - b.hp)[0];
      if (u.sk.step && u.order !== 'hold') {
        const f = foes.filter((q) => man(q, u) <= 4 && man(q, u.home) <= leash + 2).sort((a, b) => a.hp - b.hp)[0];
        if (f) {
          const x = f.x - f.face[0],
            y = f.y - f.face[1];
          if (
            inn(x, y) &&
            !this.map.b[K(x, y)] &&
            !this.at(x, y) &&
            !this.wall(x, y) &&
            !(x === C && y === C) &&
            ready('step', 4)
          ) {
            this.say(u, 'Shadow step');
            this.go(u, x, y, 1);
            this.dirTo(u, f);
            return;
          }
        }
      }
      if (e) {
        this.dirTo(u, e);
        u.n++;
        u.next = T + u.cd * pace;
        if (u.type === 'lamp') {
          this.e('shot', { a: u.id, x: e.x, y: e.y, c: 'fire' });
          if (ready('flare', 8)) {
            this.flares.push({ x: e.x, y: e.y, until: T + 4.5 });
            this.say(u, 'Flare');
          }
          const x = e.x,
            y = e.y;
          this.pend(0.5, () => {
            if (!e.dead) this.strike(u, e);
            if (u.sk.blast)
              this.u
                .filter((q) => q.team && !q.dead && q !== e && Math.abs(q.x - x) + Math.abs(q.y - y) <= 1)
                .forEach((q) => this.strike(u, q, 0.65));
            this.e('boom', { x, y });
            this.light(x, y);
          });
          return;
        }
        if (u.range > 1) {
          const c = u.type === 'mender' ? 'spark' : 'arrow',
            hit = (d) =>
              this.pend(d, () => {
                if (!e.dead) {
                  this.strike(u, e);
                  if (u.sk.pin && u.n % 3 === 0) {
                    e.slow = T + 3.2;
                    this.say(u, 'Pin');
                  }
                }
              });
          this.e('shot', { a: u.id, x: e.x, y: e.y, c });
          hit(0.4);
          if (u.sk.twin && u.n % 4 === 0) {
            this.say(u, 'Twin shot');
            this.pend(0.12, () => this.e('shot', { a: u.id, x: e.x, y: e.y, c, late: 1 }));
            hit(0.52);
          }
          return;
        }
        this.e('swing', { a: u.id, x: e.x, y: e.y });
        this.pend(0.16, () => {
          if (e.dead || u.dead) return;
          this.strike(u, e);
          if (!e.dead && u.sk.shove && !(u.cool.shove > this.t)) {
            u.cool.shove = this.t + 5;
            const x = e.x + u.face[0],
              y = e.y + u.face[1];
            e.stun = this.t + 1;
            this.say(u, 'Shove');
            if (
              e.type !== 'boss' &&
              inn(x, y) &&
              !this.at(x, y) &&
              !this.map.b[K(x, y)] &&
              !this.wall(x, y) &&
              !(x === C && y === C)
            )
              this.go(e, x, y, 1);
          }
        });
        return;
      }
      if (leash) {
        const t = foes.filter((f) => man(f, u.home) <= leash).sort((a, b) => man(a, u) - man(b, u))[0];
        if (t && this.step(u, [t])) return;
        if (!t && (u.x !== u.home.x || u.y !== u.home.y) && this.step(u, [u.home])) return;
      }
      u.next = T + 0.25;
    }
    tickMon(u) {
      const T = this.t,
        foes = this.u.filter((e) => !e.team && !e.dead),
        rank = (e) => man(u, e) + (e.m.hide ? 4 : 0) - (e.sk.taunt && man(u, e) <= 3 ? 9 : 0),
        near = foes.slice().sort((a, b) => rank(a) - rank(b));
      let goal = null,
        e = near.find((f) => this.reach(u, f));
      const how = this.u.some((q) => q.team && !q.dead && q !== u && q.trait === 'howl' && man(q, u) <= 3) ? 0.7 : 1;
      if (u.type === 'queen' && !(u.cool.egg > T)) {
        u.cool.egg = T + 6.5;
        if (this.u.filter((q) => q.team && !q.dead).length < 14) {
          const o = D4.map(([a, b]) => [u.x + a, u.y + b])
            .filter(([a, b]) => inn(a, b) && !this.map.b[K(a, b)] && !this.at(a, b) && !(a === C && b === C))
            .slice(0, 2);
          o.forEach(([x, y]) => this.spawn('biter', x, y, 1));
          if (o.length) {
            this.say(u, 'Hatch');
            this.e('hatch', { x: u.x, y: u.y, a: u.id });
            u.next = T + 1;
            return;
          }
        }
      }
      if (u.type === 'boss' && !(u.cool.snuff > T)) {
        const l = this.b.filter((b) => b.type === 'lamp' && b.hp > 0 && man(b, u) <= 4);
        if (l.length) {
          u.cool.snuff = T + 6;
          l.forEach((b) => {
            b.hp = 0;
            this.st.lamps++;
            this.e('break', { x: b.x, y: b.y, type: 'lamp' });
          });
          this.say(u, 'Snuff');
          u.next = T + 1;
          return;
        }
      }
      if (u.type === 'moth') {
        const l = this.b.filter((b) => b.type === 'lamp' && b.hp > 0).sort((a, b) => man(a, u) - man(b, u))[0];
        if (l) {
          if (man(l, u) <= 1) {
            this.dirTo(u, l);
            this.smash(u, l);
            return;
          }
          goal = l;
          e = null;
        } else e = null;
      }
      if (u.type === 'brute' || (big(u.type) && u.type !== 'queen')) {
        if (!(e && e.sk.taunt) && !(e && man(u, LAN) > 1)) e = null;
      }
      if (u.type === 'shade') {
        const w = foes.slice().sort((a, b) => a.max + (a.m.hide ? 60 : 0) - b.max - (b.m.hide ? 60 : 0))[0];
        if (w && !(e && e.sk.taunt)) {
          if (this.reach(u, w)) e = w;
          else {
            e = null;
            goal = w;
          }
        }
      }
      if (this.rush && man(u, LAN) > 1) {
        if (u.range > 1 || !(e && this.r() < 0.5)) e = null;
        goal = null;
        if (u.range > 1 && man(u, LAN) <= u.range) goal = null;
      }
      if (e) {
        this.dirTo(u, e);
        u.seen = T + 1.4;
        u.next = T + u.cd * how;
        if (u.range > 1) {
          this.e('shot', { a: u.id, x: e.x, y: e.y, c: 'spit' });
          this.pend(0.5, () => !e.dead && this.strike(u, e));
        } else {
          this.e('swing', { a: u.id, x: e.x, y: e.y });
          this.pend(0.2, () => !e.dead && !u.dead && this.strike(u, e));
        }
        return;
      }
      if (man(u, LAN) <= u.range && !goal) {
        u.seen = T + 1.4;
        this.dirTo(u, LAN);
        u.next = T + u.cd;
        const v = Math.round(u.atk * 0.5);
        this.lan.hp -= v;
        const n = MON[u.type].name;
        this.st.lan[n] = (this.st.lan[n] || 0) + v;
        this.e('lantern', { a: u.id, v, x: C, y: C, shot: u.range > 1 });
        return;
      }
      if (
        !goal &&
        !this.rush &&
        u.type !== 'brute' &&
        !big(u.type) &&
        u.type !== 'moth' &&
        near[0] &&
        rank(near[0]) <= 3
      )
        goal = near[0];
      if (!this.step(u, [goal || LAN]) && !(goal && this.step(u, [LAN]))) u.next = T + 0.25;
    }
    spawn(type, x, y, egg, champ, face) {
      const m = MON[type],
        n = this.g.night,
        lv = LEVELS[this.g.level || 'normal'],
        k = 1 + (n - 1) * 0.07 + Math.max(0, n - 3) * 0.19 + Math.max(0, n - NIGHTS) * 0.12,
        hp = Math.round(m.hp * k * lv.hp * (champ ? 2.3 : 1)),
        u = this.unit({
          team: 1,
          type,
          name: m.name,
          x,
          y,
          hp,
          max: hp,
          atk: m.atk * lv.atk * (1 + (n - 1) * 0.055) * (champ ? 1.25 : 1),
          cd: m.cd,
          mv:
            m.mv *
            (champ && champ.trait === 'swift' ? 0.6 : 1) *
            (this.sky === 'red' ? 0.87 : 1) *
            (this.sky === 'gale' && type === 'moth' ? 1.4 : 1),
          range: m.range,
          climb: m.climb,
          fly: m.fly,
          dig: m.dig,
          born0: egg,
        });
      if (champ) {
        u.champ = champ.name;
        u.trait = champ.trait;
      }
      if (this.bo.cold) u.slow = this.t + 5;
      u.next = this.t + (egg ? 0.8 : 0.3);
      u.born = this.t;
      if (face) u.face = face;
      this.u.push(u);
      return u;
    }
    pend(d, f) {
      (this.p = this.p || []).push({ t: this.t + d, f });
    }
    tick() {
      if (this.done) return;
      const dt = 0.05;
      this.t += dt;
      const T = this.t;
      this.fires = this.fires.filter((f) => f.until > T);
      this.flares = this.flares.filter((f) => f.until > T);
      this.L = this.lights();
      while (this.q.length && this.q[0].at <= T) {
        const s = this.q[0];
        let p = null;
        for (let i = 0; i < 12 && !p; i++) {
          const o = s.l + (i % 2 ? 1 : -1) * Math.ceil(i / 2);
          if (o < 1 || o > N - 2) continue;
          const c = [
            { x: o, y: 0 },
            { x: N - 1, y: o },
            { x: o, y: N - 1 },
            { x: 0, y: o },
          ][s.side];
          if (!this.at(c.x, c.y)) p = c;
        }
        if (!p) {
          s.at += 0.3;
          break;
        }
        this.q.shift();
        const u = this.spawn(
          s.type,
          p.x,
          p.y,
          0,
          s.champ,
          [
            [0, 1],
            [-1, 0],
            [0, -1],
            [1, 0],
          ][s.side],
        );
        if (big(s.type)) this.e('boss', { id: u.id, name: u.name });
        else if (s.champ) this.e('champ', { id: u.id, name: s.champ.name + ' ' + TRAITS[s.champ.trait][0] });
      }
      if (!this.rush && !this.q.length && T > this.last + 24) {
        this.rush = 1;
        this.e('rush', {});
      }
      if (this.bo.spark && T > this.zap) {
        this.zap = T + 2;
        this.b.forEach((b) => {
          if (b.type !== 'lamp' || b.hp <= 0) return;
          const e = this.u.filter((q) => q.team && !q.dead && !this.hid(q) && man(q, b) <= 2)[0];
          if (e) {
            this.e('zap', { x: e.x, y: e.y, bx: b.x, by: b.y });
            this.hurt(e, 8, null, 'Sparks');
          }
        });
      }
      if (this.p) {
        const go = this.p.filter((x) => x.t <= T);
        this.p = this.p.filter((x) => x.t > T);
        go.forEach((x) => x.f());
      }
      for (const u of this.u) {
        if (u.dead) continue;
        if (u.m && u.hp < u.max) {
          const g = (u.m.regen || 0) + (this.bo.hearth && man(u, LAN) <= 3 ? 3 : 0);
          if (g) u.hp = Math.min(u.max, u.hp + g * dt);
        }
        if (u.team && !u.fly && !this.hid(u) && this.fires.some((f) => f.x === u.x && f.y === u.y)) this.burn(u, 1);
        if (u.burn > T) {
          if (T >= u.bt) {
            u.bt = T + 0.5;
            this.hurt(u, 5, null, 'Fire');
            if (u.dead) continue;
          }
        } else u.bt = 0;
        if (u.stun > T || u.next > T) continue;
        if (u.team) this.tickMon(u);
        else this.tickHero(u);
      }
      if (this.lan.hp <= 0) {
        this.lan.hp = 0;
        this.done = 'lost';
      } else if (!this.q.length && !this.u.some((u) => u.team && !u.dead)) this.done = 'won';
      else if (T > 150) this.done = 'won';
    }
    run() {
      while (!this.done) this.tick();
      return this;
    }
  }
  function dawn(g, b) {
    // moves a won night on to the next day
    const pay = 16 + g.night * 4,
      r = rng(g.seed * 13 + g.night * 57),
      out = { pay, dare: null, found: [] };
    let gold = b.gold + pay;
    if (g.dare) {
      const d = g.dares.find((q) => q[0] === g.dare),
        ok = DARES[g.dare][1](b);
      out.dare = [DARES[g.dare][0], ok, d[1]];
      if (ok) {
        gold += d[1];
        g.score.dares++;
      }
    }
    for (let i = 0; i < b.chests; i++) {
      const k = Object.keys(GEAR).filter((q) => GEAR[q][2] >= 40 && g.heroes.some((h) => fits(h, q)))[
        Math.floor(r() * 99) %
          Object.keys(GEAR).filter((q) => GEAR[q][2] >= 40 && g.heroes.some((h) => fits(h, q))).length
      ];
      g.bag.push(k);
      out.found.push(k);
    }
    g.gold += gold;
    g.score.gold += gold;
    g.score.kills += b.u.filter((u) => u.team && u.dead).length;
    g.score.champs += b.st.champs;
    g.lantern = Math.min(g.max, Math.round(b.lan.hp) + 20);
    g.builds = g.builds.filter((q, i) => !(q.type === 'wall' && b.b[i].hp <= 0));
    g.heroes.forEach((h, i) => {
      h.hurt = b.u.filter((u) => !u.team)[i].dead;
      h.points++;
    });
    g.offer = makeBoons(g);
    g.night++;
    g.wave = makeWave(g.seed, g.night);
    g.shop = makeShop(g.seed, g.night);
    g.sky = makeSky(g.seed, g.night);
    g.dares = makeDares(g.seed, g.night);
    g.dare = null;
    return out;
  }
  function takeBoon(g, k) {
    g.boons.push(k);
    g.offer = null;
    if (k === 'glass') {
      g.max += 40;
      g.lantern += 40;
    }
  }
  const train = (h) => {
    h.points--;
    h.lvl = (h.lvl || 0) + 1;
  };
  // what gear k would do for hero h: 'new' fills an empty slot, 'up' beats what they wear, 'swap' is a trade, null is no use to them
  function worth(h, k) {
    if (!fits(h, k) || (GEAR[k][4].heal && h.job !== 'mender')) return null;
    const o = h.gear[slotOf(k)];
    if (!o) return 'new';
    const a = GEAR[o][4],
      b = GEAR[k][4],
      ks = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((q) => q !== 'slow'),
      less = ks.some((q) => (b[q] || 0) < (a[q] || 0)),
      more = ks.some((q) => (b[q] || 0) > (a[q] || 0));
    return !more ? null : less ? 'swap' : 'up';
  }
  // the best ready improvements: from the bag first, then what the shop has and you can pay for. One per hero and slot, one hero per item.
  function gearTips(g) {
    const all = [];
    [...g.bag.map((k) => [k, 0]), ...g.shop.map((k) => [k, 1])].forEach(([k, buy]) => {
      if (buy && g.gold < price(g, GEAR[k][2])) return;
      g.heroes.forEach((h, i) => {
        const w = worth(h, k),
          o = h.gear[slotOf(k)];
        if (w === 'new' || w === 'up')
          all.push({
            k,
            buy: !!buy,
            i,
            w,
            v: GEAR[k][2] - (o ? GEAR[o][2] : 0) + (slotOf(k) === 'armor' && JOBS[h.job].range === 1 ? 5 : 0),
          });
      });
    });
    all.sort((a, b) => a.buy - b.buy || b.v - a.v);
    const used = new Set(),
      out = [];
    all.forEach((t) => {
      const s = t.i + slotOf(t.k),
        id = t.k + t.buy;
      if (used.has(s) || used.has(id)) return;
      used.add(s);
      used.add(id);
      out.push(t);
    });
    return out;
  }
  const api = {
    LEVELS,
    worth,
    gearTips,
    BIG,
    BOONS,
    SKY,
    DARES,
    TRAITS,
    price,
    takeBoon,
    train,
    big,
    N,
    C,
    K,
    NIGHTS,
    JOBS,
    SKILLS,
    GEAR,
    BUILD,
    MON,
    SIDES,
    rng,
    newGame,
    makeHero,
    makeWave,
    makeShop,
    canPlace,
    slots,
    slotOf,
    fits,
    Battle,
    dawn,
    man,
  };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Sim = api;
})(typeof window !== 'undefined' ? window : globalThis);
