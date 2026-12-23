/* All sound is made here as it plays: short effects, and original music (a flowing piano piece by day, the same theme in the minor by night, a band for the opening and the ending). */
(function () {
  let ac,
    out,
    wet,
    noise,
    on = { sfx: true, music: true },
    mode = null,
    step = 0,
    next = 0,
    heat = 0,
    bus;
  const hz = (n) => 440 * 2 ** ((n - 69) / 12);
  // minimized or in another tab: freeze the sound clock, so a song carries on from the same note
  function awake() {
    if (!ac) return;
    if (document.hidden) ac.suspend();
    else if (ac.state !== 'running') ac.resume().catch(() => {});
  }
  document.addEventListener('visibilitychange', awake);
  addEventListener('pointerdown', awake); // some phones only let sound return after a tap
  function wake() {
    if (ac) return awake();
    try {
      ac = new AudioContext();
    } catch {
      return;
    }
    out = ac.createDynamicsCompressor();
    out.connect(ac.destination);
    bus = ac.createGain();
    bus.gain.value = 0.8;
    bus.connect(out);
    wet = ac.createDelay(1);
    wet.delayTime.value = 0.29;
    const fb = ac.createGain(),
      lp = ac.createBiquadFilter(),
      w = ac.createGain();
    fb.gain.value = 0.36;
    w.gain.value = 0.3;
    lp.frequency.value = 2100;
    wet.connect(lp).connect(fb).connect(wet);
    lp.connect(w).connect(bus);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    setInterval(tick, 50);
  }
  function note(f, t, d, v, type = 'triangle', o = {}) {
    const s = ac.createOscillator(),
      g = ac.createGain();
    s.type = type;
    s.frequency.setValueAtTime(f, t);
    if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + (o.a || 0.006));
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    let n = s;
    if (o.lp) {
      const q = ac.createBiquadFilter();
      q.frequency.value = o.lp;
      n.connect(q);
      n = q;
    }
    n.connect(g).connect(o.bus || out);
    if (o.wet) g.connect(wet);
    s.start(t);
    s.stop(t + d + 0.02);
  }
  function hiss(t, d, v, f, q = 1, type = 'bandpass', o = {}) {
    const s = ac.createBufferSource(),
      b = ac.createBiquadFilter(),
      g = ac.createGain();
    s.buffer = noise;
    s.loop = true;
    b.type = type;
    b.frequency.setValueAtTime(f, t);
    if (o.to) b.frequency.exponentialRampToValueAtTime(o.to, t + d);
    b.Q.value = q;
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(b)
      .connect(g)
      .connect(o.bus || out);
    s.start(t, Math.random());
    s.stop(t + d + 0.02);
  }
  // The score. One original theme: a flowing piano piece in A major by day, the same idea in F sharp minor by night, over running piano and strings.
  // Each bar: ch = one or two broken chords (low to high), mel = [beat, note, length in beats].
  const A1 = [
    [[45, 52, 59, 61, 64]],
    [[44, 52, 59, 64, 68]],
    [[42, 49, 57, 61, 64]],
    [[38, 45, 54, 61, 64]],
    [[49, 57, 61, 64, 69]],
    [[38, 50, 57, 62, 66]],
    [[35, 47, 54, 57, 62]],
    [
      [40, 52, 57, 59, 64],
      [40, 52, 56, 59, 64],
    ],
  ];
  const M1 = [
    [
      [0, 76, 1.5],
      [1.5, 81, 0.5],
      [2, 83, 1],
      [3, 80, 1],
    ],
    [
      [0, 78, 0.5],
      [0.5, 80, 0.5],
      [1, 76, 2],
      [3, 71, 1],
    ],
    [
      [0, 73, 1.5],
      [1.5, 76, 0.5],
      [2, 81, 1],
      [3, 80, 1],
    ],
    [
      [0, 78, 3],
      [3, 76, 0.5],
      [3.5, 73, 0.5],
    ],
    [
      [0, 76, 1.5],
      [1.5, 81, 0.5],
      [2, 85, 1],
      [3, 83, 1],
    ],
    [
      [0, 81, 1],
      [1, 78, 1],
      [2, 83, 1.5],
      [3.5, 81, 0.5],
    ],
    [
      [0, 80, 0.5],
      [0.5, 81, 0.5],
      [1, 78, 1.5],
      [2.5, 74, 0.5],
      [3, 76, 1],
    ],
    [
      [0, 78, 1],
      [1, 76, 2],
      [3, 71, 1],
    ],
  ];
  const DAY = {
    bpm: 92,
    form: ['a', 'b', 'c', 'd'],
    a: { ch: A1, mel: M1 },
    b: { ch: A1, mel: M1 },
    c: {
      ch: [
        [[38, 50, 57, 61, 66]],
        [[40, 52, 59, 64, 68]],
        [[37, 49, 56, 59, 64]],
        [[42, 54, 57, 61, 66]],
        [[38, 50, 57, 61, 66]],
        [[37, 49, 57, 64, 69]],
        [[35, 47, 54, 62, 66]],
        [
          [40, 50, 57, 59, 64],
          [40, 50, 56, 59, 64],
        ],
      ],
      mel: [
        [
          [0, 78, 1],
          [1, 81, 1],
          [2, 85, 1.5],
          [3.5, 83, 0.5],
        ],
        [
          [0, 83, 1.5],
          [1.5, 80, 0.5],
          [2, 76, 2],
        ],
        [
          [0, 80, 1],
          [1, 83, 1],
          [2, 88, 1.5],
          [3.5, 85, 0.5],
        ],
        [
          [0, 85, 2],
          [2, 81, 1],
          [3, 80, 1],
        ],
        [
          [0, 78, 1],
          [1, 81, 1],
          [2, 90, 1.5],
          [3.5, 88, 0.5],
        ],
        [
          [0, 88, 1],
          [1, 85, 1],
          [2, 81, 2],
        ],
        [
          [0, 83, 0.5],
          [0.5, 81, 0.5],
          [1, 78, 1],
          [2, 74, 1],
          [3, 78, 1],
        ],
        [
          [0, 81, 2],
          [2, 80, 1],
          [3, 83, 1],
        ],
      ],
    },
    d: {
      ch: [...A1.slice(0, 5), [[38, 50, 57, 59, 65]], [[40, 52, 57, 61, 64]], [[40, 50, 56, 59, 64]]],
      mel: [
        ...M1.slice(0, 5),
        [
          [0, 81, 1],
          [1, 77, 1],
          [2, 83, 1.5],
          [3.5, 81, 0.5],
        ],
        [
          [0, 76, 1.5],
          [1.5, 73, 0.5],
          [2, 81, 2],
        ],
        [
          [0, 80, 1],
          [1, 78, 1],
          [2, 76, 2],
        ],
      ],
    },
  };
  const Fm = [42, 54, 57, 61, 66],
    D_ = [38, 50, 57, 62, 66],
    A_ = [45, 52, 57, 61, 64],
    E_ = [40, 52, 56, 59, 64],
    Bm = [35, 47, 54, 59, 62],
    C7 = [37, 49, 56, 59, 65];
  const NIGHT = {
    bpm: 132,
    form: ['a', 'b', 'a', 'b', 'c'],
    a: {
      ch: [[Fm], [D_], [A_], [E_], [Fm], [D_], [Bm], [C7]],
      mel: [
        [
          [0, 73, 1.5],
          [1.5, 78, 0.5],
          [2, 80, 1],
          [3, 81, 1],
        ],
        [
          [0, 81, 0.5],
          [0.5, 80, 0.5],
          [1, 78, 2],
          [3, 74, 1],
        ],
        [
          [0, 76, 1.5],
          [1.5, 81, 0.5],
          [2, 83, 1],
          [3, 85, 1],
        ],
        [
          [0, 83, 1],
          [1, 80, 3],
        ],
        [
          [0, 85, 1.5],
          [1.5, 81, 0.5],
          [2, 78, 1],
          [3, 81, 1],
        ],
        [
          [0, 86, 1.5],
          [1.5, 85, 0.5],
          [2, 81, 2],
        ],
        [
          [0, 83, 1],
          [1, 81, 1],
          [2, 78, 1],
          [3, 74, 1],
        ],
        [
          [0, 80, 2],
          [2, 77, 2],
        ],
      ],
    },
    b: {
      ch: [[D_], [E_], [Fm], [[37, 49, 56, 61, 64]], [D_], [E_], [[37, 49, 56, 61, 66]], [C7]],
      mel: [
        [
          [0, 90, 3],
          [3, 88, 1],
        ],
        [
          [0, 88, 1],
          [1, 83, 3],
        ],
        [
          [0, 85, 1.5],
          [1.5, 88, 0.5],
          [2, 90, 2],
        ],
        [
          [0, 88, 1],
          [1, 85, 1],
          [2, 80, 2],
        ],
        [
          [0, 81, 1],
          [1, 86, 1],
          [2, 90, 2],
        ],
        [
          [0, 88, 1.5],
          [1.5, 86, 0.5],
          [2, 83, 2],
        ],
        [
          [0, 85, 2],
          [2, 78, 2],
        ],
        [
          [0, 85, 1],
          [1, 83, 1],
          [2, 80, 1],
          [3, 77, 1],
        ],
      ],
    },
    c: {
      ch: [[Fm], [Fm], [D_], [D_], [Bm], [Bm], [C7], [C7]],
      mel: [
        [],
        [
          [2, 73, 1],
          [3, 78, 1],
        ],
        [[0, 81, 4]],
        [
          [2, 80, 1],
          [3, 78, 1],
        ],
        [[0, 78, 4]],
        [
          [2, 81, 1],
          [3, 83, 1],
        ],
        [[0, 80, 4]],
        [
          [0, 77, 2],
          [2, 80, 2],
        ],
      ],
    },
  };

  // woods: slow and open, mostly piano, under the opening scene. boss: the theme again in D minor, over heavy low strings.
  const G_ = [31, 43, 55, 59, 62],
    TITLE = {
      bpm: 76,
      form: ['a', 'b', 'a', 'b'],
      a: {
        ch: [
          [[38, 45, 54, 57, 62]],
          [[35, 47, 54, 57, 62]],
          [G_],
          [[33, 45, 52, 57, 61]],
          [[42, 49, 54, 57, 61]],
          [G_],
          [[40, 47, 55, 59, 62]],
          [[33, 45, 55, 57, 61]],
        ],
        mel: [
          [
            [0, 69, 1.5],
            [1.5, 74, 0.5],
            [2, 76, 1],
            [3, 73, 1],
          ],
          [
            [0, 74, 1],
            [1, 78, 2],
            [3, 76, 1],
          ],
          [
            [0, 74, 1.5],
            [1.5, 71, 0.5],
            [2, 79, 1],
            [3, 78, 1],
          ],
          [
            [0, 76, 3],
            [3, 69, 1],
          ],
          [
            [0, 73, 1.5],
            [1.5, 76, 0.5],
            [2, 81, 1],
            [3, 78, 1],
          ],
          [
            [0, 79, 1],
            [1, 78, 1],
            [2, 74, 2],
          ],
          [
            [0, 71, 1],
            [1, 74, 1],
            [2, 79, 1.5],
            [3.5, 78, 0.5],
          ],
          [
            [0, 76, 2],
            [2, 73, 2],
          ],
        ],
      },
      b: {
        ch: [
          [G_],
          [[33, 45, 57, 61, 64]],
          [[30, 42, 57, 61, 66]],
          [[35, 47, 54, 59, 62]],
          [G_],
          [[31, 43, 55, 58, 62]],
          [[33, 45, 54, 57, 62]],
          [[33, 45, 55, 57, 61]],
        ],
        mel: [
          [
            [0, 83, 1.5],
            [1.5, 81, 0.5],
            [2, 79, 1],
            [3, 78, 1],
          ],
          [
            [0, 76, 1],
            [1, 81, 1],
            [2, 85, 2],
          ],
          [
            [0, 85, 1],
            [1, 81, 1],
            [2, 78, 2],
          ],
          [
            [0, 83, 1.5],
            [1.5, 81, 0.5],
            [2, 78, 2],
          ],
          [
            [0, 79, 1],
            [1, 83, 1],
            [2, 86, 2],
          ],
          [
            [0, 86, 1],
            [1, 82, 1],
            [2, 79, 2],
          ],
          [
            [0, 78, 1.5],
            [1.5, 76, 0.5],
            [2, 74, 2],
          ],
          [
            [0, 73, 2],
            [2, 76, 1],
            [3, 69, 1],
          ],
        ],
      },
    };
  const Dm = [38, 50, 57, 62, 65],
    Bb = [34, 46, 53, 62, 65],
    Gm = [31, 43, 55, 58, 62],
    A7 = [33, 45, 52, 61, 64],
    Eb = [39, 51, 58, 63, 67];
  const BOSS = {
    bpm: 148,
    form: ['a', 'b', 'c', 'b'],
    a: {
      ch: [[Dm], [Dm], [Bb], [Bb], [Gm], [Gm], [A7], [A7]],
      mel: [
        [
          [0, 62, 3],
          [3, 64, 1],
        ],
        [
          [0, 65, 2],
          [2, 64, 1],
          [3, 61, 1],
        ],
        [
          [0, 65, 3],
          [3, 67, 1],
        ],
        [
          [0, 70, 2],
          [2, 69, 2],
        ],
        [
          [0, 70, 3],
          [3, 69, 1],
        ],
        [
          [0, 67, 2],
          [2, 62, 2],
        ],
        [
          [0, 64, 3],
          [3, 61, 1],
        ],
        [
          [0, 69, 2],
          [2, 73, 2],
        ],
      ],
    },
    b: {
      ch: [[Dm], [Bb], [[41, 53, 57, 60, 65]], [[36, 48, 55, 60, 64]], [Dm], [Bb], [Gm], [A7]],
      mel: NIGHT.a.mel.map((b) => b.map(([at, n, d]) => [at, n - 4, d])),
    },
    c: {
      ch: [[Dm], [Eb], [Dm], [Eb], [Gm], [Bb], [A7], [A7]],
      mel: [
        [[0, 81, 4]],
        [[0, 79, 4]],
        [
          [0, 77, 2],
          [2, 81, 2],
        ],
        [[0, 82, 4]],
        [
          [0, 86, 3],
          [3, 84, 1],
        ],
        [
          [0, 82, 2],
          [2, 77, 2],
        ],
        [[0, 76, 4]],
        [
          [0, 73, 2],
          [2, 81, 2],
        ],
      ],
    },
  };
  // opening: a 90s style anime opening in E minor. The chorus tune alone and quiet first, a climb, then the band crashes in; verse, climb, and the full chorus twice.
  const Em = [40, 52, 59, 64, 67],
    C_ = [36, 48, 55, 60, 64],
    G1 = [43, 50, 55, 59, 62],
    Am = [33, 45, 52, 57, 60],
    B7 = [35, 47, 54, 57, 63];
  const HOOK = [
    [
      [0, 88, 1.5],
      [1.5, 86, 0.5],
      [2, 83, 1],
      [3, 79, 1],
    ],
    [
      [0, 81, 1.5],
      [1.5, 83, 0.5],
      [2, 86, 2],
    ],
    [
      [0, 83, 1],
      [1, 86, 1],
      [2, 90, 1.5],
      [3.5, 88, 0.5],
    ],
    [
      [0, 88, 2],
      [2, 83, 2],
    ],
  ];
  const OPEN = {
    bpm: 134.4,
    form: ['i', 'a', 'b', 'c', 'd', 'e'],
    a: {
      ch: [[C_], [D_], [Am], [B7], [Em], [C_], [D_], [B7]],
      mel: [
        [
          [0, 72, 1],
          [1, 76, 1],
          [2, 79, 1.5],
          [3.5, 78, 0.5],
        ],
        [
          [0, 78, 1.5],
          [1.5, 74, 0.5],
          [2, 81, 2],
        ],
        [
          [0, 81, 1.5],
          [1.5, 79, 0.5],
          [2, 76, 1],
          [3, 81, 1],
        ],
        [[0, 83, 4]],
        [
          [0, 76, 1.5],
          [1.5, 79, 0.5],
          [2, 83, 1.5],
          [3.5, 81, 0.5],
        ],
        [
          [0, 79, 1.5],
          [1.5, 76, 0.5],
          [2, 84, 1],
          [3, 83, 1],
        ],
        [
          [0, 81, 1.5],
          [1.5, 78, 0.5],
          [2, 86, 2],
        ],
        [
          [0, 87, 2],
          [2, 83, 2],
        ],
      ],
    },
    b: {
      ch: [[Em], [D_], [C_], [D_], [Em], [G1], [Am], [B7]],
      mel: [
        [
          [0.5, 71, 0.5],
          [1, 71, 0.5],
          [1.5, 74, 0.5],
          [2, 76, 1.5],
          [3.5, 74, 0.5],
        ],
        [
          [0, 74, 1],
          [1, 69, 1],
          [2, 66, 1],
          [3, 69, 1],
        ],
        [
          [0.5, 67, 0.5],
          [1, 67, 0.5],
          [1.5, 71, 0.5],
          [2, 72, 1],
          [3, 71, 1],
        ],
        [
          [0, 69, 3],
          [3, 71, 1],
        ],
        [
          [0.5, 71, 0.5],
          [1, 71, 0.5],
          [1.5, 74, 0.5],
          [2, 76, 1.5],
          [3.5, 78, 0.5],
        ],
        [
          [0, 79, 1],
          [1, 78, 1],
          [2, 74, 2],
        ],
        [
          [0, 72, 1],
          [1, 76, 1],
          [2, 81, 1],
          [3, 79, 1],
        ],
        [
          [0, 78, 2],
          [2, 75, 2],
        ],
      ],
    },
    c: {
      ch: [[C_], [D_], [Em], [Em], [Am], [Bm], [C_], [D_]],
      mel: [
        [
          [0, 76, 1.5],
          [1.5, 79, 2.5],
        ],
        [
          [0, 78, 1.5],
          [1.5, 81, 2.5],
        ],
        [
          [0, 79, 1.5],
          [1.5, 83, 1.5],
          [3, 81, 0.5],
          [3.5, 79, 0.5],
        ],
        [
          [0, 78, 1],
          [1, 79, 1],
          [2, 76, 2],
        ],
        [
          [0, 76, 1.5],
          [1.5, 81, 2.5],
        ],
        [
          [0, 78, 1.5],
          [1.5, 83, 2.5],
        ],
        [
          [0, 84, 1.5],
          [1.5, 83, 0.5],
          [2, 79, 2],
        ],
        [
          [0, 81, 2],
          [2, 83, 1],
          [3, 86, 1],
        ],
      ],
    },
    d: {
      ch: [[C_], [D_], [Bm], [Em], [Am], [D_], [G1], [B7]],
      mel: [
        ...HOOK,
        [
          [0, 84, 1.5],
          [1.5, 83, 0.5],
          [2, 81, 1],
          [3, 76, 1],
        ],
        [
          [0, 78, 1.5],
          [1.5, 79, 0.5],
          [2, 81, 2],
        ],
        [
          [0, 83, 1.5],
          [1.5, 81, 0.5],
          [2, 79, 1],
          [3, 74, 1],
        ],
        [
          [0, 75, 1],
          [1, 78, 1],
          [2, 83, 2],
        ],
      ],
    },
    e: {
      ch: [[C_], [D_], [Bm], [Em], [C_], [D_], [Em], [Em]],
      mel: [
        ...HOOK,
        [
          [0, 84, 1],
          [1, 88, 1],
          [2, 91, 1.5],
          [3.5, 90, 0.5],
        ],
        [
          [0, 90, 1.5],
          [1.5, 86, 0.5],
          [2, 81, 2],
        ],
        [[0, 88, 4]],
        [
          [0, 83, 1],
          [1, 79, 1],
          [2, 76, 2],
        ],
      ],
    },
  };
  OPEN.i = { ch: OPEN.d.ch, mel: OPEN.d.mel.map((b) => b.map(([at, n, d]) => [at, n - 12, d])) };
  // ending: short and bright, 41 seconds. A new tune in D that starts at once, the daytime theme at a run, then the tune again a step higher with a big finish.
  const up = (n, l) => l.map((b) => b.map((x) => x.map((q) => q + n))),
    upM = (n, l) => l.map((b) => b.map(([at, q, d]) => [at, q + n, d]));
  const Gw = [31, 43, 55, 59, 62],
    Aw = [33, 45, 57, 61, 64],
    Fw = [42, 49, 57, 61, 66],
    Dw = [38, 50, 57, 62, 66];
  const CHEER = [
    [
      [0, 78, 0.5],
      [0.5, 79, 0.5],
      [1, 81, 1],
      [2, 86, 1.5],
      [3.5, 85, 0.5],
    ],
    [
      [0, 85, 1],
      [1, 83, 0.5],
      [1.5, 81, 1.5],
      [3, 76, 1],
    ],
    [
      [0, 78, 0.5],
      [0.5, 81, 0.5],
      [1, 85, 1],
      [2, 88, 1.5],
      [3.5, 86, 0.5],
    ],
    [
      [0, 86, 2],
      [2, 83, 1],
      [3, 81, 1],
    ],
    [
      [0, 83, 1],
      [1, 86, 1],
      [2, 90, 1.5],
      [3.5, 88, 0.5],
    ],
    [
      [0, 88, 1.5],
      [1.5, 85, 0.5],
      [2, 81, 1],
      [3, 88, 1],
    ],
  ];
  const WIN = {
    bpm: 140,
    form: ['a', 'b', 'c'],
    a: {
      ch: [[Gw], [Aw], [Fw], [Bm], [Gw], [Aw], [Dw], [Dw, Aw]],
      mel: [
        ...CHEER,
        [
          [0, 90, 1.5],
          [1.5, 88, 0.5],
          [2, 86, 2],
        ],
        [
          [0, 81, 0.5],
          [0.5, 83, 0.5],
          [1, 86, 1],
          [2, 85, 1],
          [3, 88, 1],
        ],
      ],
    },
    b: { ch: up(5, A1), mel: upM(5, M1) },
    c: {
      ch: up(2, [
        [Gw],
        [Aw],
        [Fw],
        [Bm],
        [Gw],
        [Aw],
        [
          [34, 46, 58, 62, 65],
          [36, 48, 60, 64, 67],
        ],
        [Dw],
      ]),
      mel: upM(2, [
        ...CHEER,
        [
          [0, 82, 1],
          [1, 86, 1],
          [2, 88, 1.5],
          [3.5, 84, 0.5],
        ],
        [[0, 86, 4]],
      ]),
    },
  };
  // lose: the victory tune, fallen. A music box in B minor, then the band finds its feet again for another try. 37 seconds.
  const Em2 = [40, 52, 59, 64, 67],
    F7 = [30, 42, 54, 58, 64],
    Fd = [42, 50, 57, 62, 66];
  const FALL = {
    bpm: 104,
    form: ['a', 'b'],
    a: {
      ch: [[Bm], [Gw], [Fd], [Aw], [Em2], [Gw], [F7], [F7]],
      mel: [
        [
          [0, 78, 1.5],
          [1.5, 76, 0.5],
          [2, 74, 1],
          [3, 71, 1],
        ],
        [
          [0, 74, 3],
          [3, 73, 1],
        ],
        [
          [0, 74, 1.5],
          [1.5, 78, 0.5],
          [2, 81, 1],
          [3, 78, 1],
        ],
        [[0, 76, 4]],
        [
          [0, 79, 1.5],
          [1.5, 78, 0.5],
          [2, 76, 1],
          [3, 71, 1],
        ],
        [
          [0, 74, 1],
          [1, 79, 1],
          [2, 83, 2],
        ],
        [
          [0, 82, 2],
          [2, 78, 2],
        ],
        [
          [0, 76, 1],
          [1, 78, 1],
          [2, 73, 2],
        ],
      ],
    },
    b: {
      ch: [[Gw], [Aw], [Fw], [Bm], [Gw], [Aw], [Dw], [Dw]],
      mel: [
        [
          [0, 78, 0.5],
          [0.5, 79, 0.5],
          [1, 81, 1],
          [2, 86, 2],
        ],
        [
          [0, 85, 1],
          [1, 83, 0.5],
          [1.5, 81, 2.5],
        ],
        [
          [0, 78, 0.5],
          [0.5, 81, 0.5],
          [1, 85, 1],
          [2, 88, 2],
        ],
        [
          [0, 86, 2],
          [2, 83, 1],
          [3, 81, 1],
        ],
        [
          [0, 79, 1],
          [1, 83, 1],
          [2, 86, 2],
        ],
        [
          [0, 85, 1],
          [1, 83, 1],
          [2, 81, 1],
          [3, 76, 1],
        ],
        [
          [0, 78, 2],
          [2, 81, 2],
        ],
        [[0, 86, 4]],
      ],
    },
  };
  // A piano made from scratch: each key is a stack of slightly stretched overtones on two strings a hair out of tune, bright at first, then mellow.
  const RATE = 32000,
    keys = {};
  let mg, room, amp;
  function key(n) {
    const k = Math.round(n / 3) * 3;
    if (!keys[k]) {
      const f = hz(k),
        len = Math.floor(RATE * (k > 84 ? 2 : k > 60 ? 3.2 : 4.2)),
        buf = ac.createBuffer(1, len, RATE),
        d = buf.getChannelData(0),
        base = 3.4 * 2 ** ((60 - k) / 22);
      let top = 0;
      for (let h = 1; h <= 14; h++) {
        const F = f * h * Math.sqrt(1 + 0.00035 * h * h);
        if (F > 13000) break;
        const amp = (Math.abs(Math.sin((Math.PI * h) / 8.3)) / h ** 1.25) * Math.exp((-h * Math.max(0, k - 60)) / 160),
          dec = Math.exp(-1 / ((RATE * base) / (1 + h * 0.55))),
          dec2 = Math.exp(-1 / ((RATE * base * 2.2) / (1 + h * 0.4)));
        [
          [-0.00022, 0.55, dec],
          [0.00026, 0.45, dec2],
        ].forEach(([det, mix, q]) => {
          const w = (2 * Math.PI * F * (1 + det)) / RATE,
            c = 2 * Math.cos(w);
          let y1 = Math.sin(-w),
            y2 = Math.sin(-2 * w),
            e = amp * mix;
          for (let i = 0; i < len; i++) {
            const y = c * y1 - y2;
            y2 = y1;
            y1 = y;
            d[i] += y * e;
            e *= q;
          }
        });
      }
      let lp = 0;
      for (let i = 0; i < RATE * 0.03; i++) {
        lp += (Math.random() * 2 - 1 - lp) * 0.12;
        d[i] += lp * 0.22 * (1 - i / (RATE * 0.03));
      }
      for (let i = 0; i < len; i++) {
        d[i] *= Math.min(1, i / 60) * Math.min(1, (len - i) / 4000);
        top = Math.max(top, Math.abs(d[i]));
      }
      for (let i = 0; i < len; i++) d[i] /= top;
      keys[k] = buf;
    }
    return [keys[k], 2 ** ((n - k) / 12)];
  }
  function hall() {
    mg = ac.createGain();
    mg.gain.value = 0;
    mg.connect(bus);
    amp = ac.createWaveShaper();
    const cv = new Float32Array(1025);
    for (let i = 0; i < 1025; i++) cv[i] = Math.tanh((i / 512 - 1) * 5);
    amp.curve = cv;
    amp.oversample = '2x';
    const cab = ac.createBiquadFilter(),
      cut = ac.createBiquadFilter(),
      ag = ac.createGain();
    cab.type = 'lowpass';
    cab.frequency.value = 3100;
    cut.type = 'highpass';
    cut.frequency.value = 110;
    ag.gain.value = 0.085;
    amp.connect(cab).connect(cut).connect(ag).connect(mg);
    room = ac.createConvolver();
    const len = Math.floor(ac.sampleRate * 2.6),
      ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const x = i / len;
        lp += (Math.random() * 2 - 1 - lp) * (0.5 - 0.4 * x);
        d[i] = lp * (1 - x) ** 2.6 * Math.min(1, i / 500);
      }
    }
    room.buffer = ir;
    const w = ac.createGain();
    w.gain.value = 0.5;
    room.connect(w).connect(mg);
    for (let k = 33, i = 0; k <= 102; k += 3, i++) setTimeout(() => key(k), 40 + i * 25);
  }
  function piano(n, t, d, v) {
    const [buf, r] = key(n),
      s = ac.createBufferSource(),
      g = ac.createGain(),
      q = ac.createBiquadFilter(),
      p = ac.createStereoPanner();
    t = Math.max(ac.currentTime, t + (Math.random() - 0.4) * 0.012);
    v *= 0.92 + Math.random() * 0.16;
    s.buffer = buf;
    s.playbackRate.value = r;
    q.frequency.value = 900 + v * 14000;
    p.pan.value = Math.max(-0.5, Math.min(0.5, (n - 64) / 50));
    g.gain.setValueAtTime(v, t);
    g.gain.setValueAtTime(v, t + d);
    g.gain.setTargetAtTime(0, t + d, 0.16);
    s.connect(q).connect(g).connect(p);
    p.connect(mg);
    p.connect(room);
    s.start(t);
    s.stop(t + d + 1);
  }
  function strings(n, t, d, v, lp = 1500, a = 0.35) {
    const g = ac.createGain(),
      q = ac.createBiquadFilter(),
      vib = ac.createOscillator(),
      vg = ac.createGain();
    q.frequency.value = lp;
    q.Q.value = 0.3;
    vib.frequency.value = 5.1 + Math.random() * 0.5;
    vg.gain.setValueAtTime(0, t);
    vg.gain.linearRampToValueAtTime(hz(n) * 0.0045, t + Math.min(d, 0.7));
    vib.connect(vg);
    vib.start(t);
    vib.stop(t + d + 0.9);
    [-0.0035, 0.0003, 0.0038].forEach((x) => {
      const o = ac.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = hz(n) * (1 + x);
      vg.connect(o.frequency);
      o.connect(q);
      o.start(t);
      o.stop(t + d + 0.9);
    });
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + Math.min(a, d * 0.6));
    g.gain.setValueAtTime(v, t + Math.max(d - 0.05, Math.min(a, d * 0.6)));
    g.gain.setTargetAtTime(0, t + d, 0.16);
    q.connect(g);
    g.connect(mg);
    g.connect(room);
  }
  function drum(t, v) {
    note(92, t, 0.55, v, 'sine', { to: 48, bus: mg, a: 0.004 });
    hiss(t, 0.09, v * 0.35, 260, 0.7, 'lowpass', { bus: room });
  }

  function tick() {
    if (document.hidden) return;
    if (!mg) hall();
    if (mg.on !== on.music) {
      mg.on = on.music;
      mg.gain.setTargetAtTime(on.music ? 0.6 : 0, ac.currentTime, 0.15);
    }
    if (!mode || !on.music || ac.state !== 'running') {
      next = ac.currentTime + 0.1;
      return;
    }
    while (next < ac.currentTime + 0.16) {
      const [S, play1] = SONGS[mode],
        n = step++,
        e = n % 16,
        bar = Math.floor(n / 16),
        sec = S.form[Math.floor(bar / 8) % S.form.length],
        P = S[sec],
        cs = P.ch[bar % 8],
        c = cs[e >= 8 && cs[1] ? 1 : 0];
      let six = 60 / S.bpm / 4;
      if (S.bpm < 100 && bar % 8 === 7 && e > 7) six *= 1 + (e - 7) * 0.016;
      play1(
        e,
        bar,
        c,
        P.mel[bar % 8].filter((m) => m[0] * 4 === e),
        sec,
        next,
        six,
      );
      next += six;
    }
  }
  // day: rolling left hand, singing right hand. Strings join the second time round and lift the middle part.
  function dayStep(e, bar, c, mel, sec, t, six) {
    const full = sec === 'c' || sec === 'd',
      swell = 1 + Math.sin(((bar % 8) / 7) * Math.PI) * 0.18;
    if (full || e % 2 === 0) {
      const i = full ? [0, 1, 2, 3, 4, 3, 2, 3, 1, 2, 3, 4, 3, 2, 3, 2][e] : [0, 1, 2, 3, 4, 3, 2, 1][e / 2];
      piano(c[i], t, six * (i ? 5 : 14), (i ? 0.1 : 0.19) * swell * (full && e % 2 ? 0.75 : 1));
    }
    mel.forEach(([, n, d]) => {
      piano(n, t, d * six * 4 + 0.25, 0.27 * swell);
      if (full && d >= 1) piano(n - 12, t, d * six * 4, 0.12);
      if (sec !== 'a') strings(sec === 'b' ? n - 12 : n, t, d * six * 4, sec === 'b' ? 0.011 : 0.015, 2400, 0.16);
    });
    if (e === 0 && sec !== 'a') {
      [c[0] + (c[0] < 40 ? 12 : 0), c[2], c[4]].forEach((n) => strings(n, t, six * 16, 0.013 * swell, 1100, 0.7));
    }
    if (e === 8 && bar % 4 === 3) [c[3] + 24, c[4] + 24].forEach((n, i) => piano(n, t + i * six, six * 6, 0.06));
  }
  // night: the same theme in the minor. The piano runs from the first bar over a deep heartbeat; danger brings in the full strings, octaves and more drums.
  function nightStep(e, bar, c, mel, sec, t, six) {
    const h = heat,
      i = [1, 3, 4, 2, 3, 4, 1, 3, 4, 2, 3, 4, 1, 4, 2, 3][e],
      ac3 = e === 0 || e === 6 || e === 12;
    piano(c[i] + (sec === 'b' ? 12 : 0), t, six * 2.2, ac3 ? 0.17 : 0.1);
    if (e % 8 === 0) {
      piano(c[0], t, six * 8, 0.24);
      piano(c[0] - (c[0] > 38 ? 12 : 0), t, six * 8, 0.13);
    }
    if (ac3) {
      drum(t, e ? 0.15 : 0.26);
      strings(c[0], t, six * 2.4, 0.026 + h * 0.014, 900 + h * 700, 0.03);
    }
    if (h > 0.45 && (e === 3 || e === 10 || e === 14)) drum(t, 0.1 + h * 0.05);
    if (h > 0.3 && e % 2 === 0) strings(c[1 + ((e / 2) % 4)], t, six * 0.9, 0.007 + h * 0.008, 2200, 0.02);
    if (e === 0) [c[1], c[2], c[3]].forEach((n) => strings(n, t, six * 16, 0.009 + h * 0.007, 900 + h * 900, 0.3));
    mel.forEach(([, n, d]) => {
      strings(n, t, d * six * 4, 0.021 + h * 0.008, 2600 + h * 1400, 0.07);
      piano(n, t, d * six * 4, 0.23);
      if (h > 0.5) {
        piano(n + 12, t, d * six * 4, 0.11);
        strings(n - 12, t, d * six * 4, 0.014, 1800, 0.07);
      }
    });
  }
  // the band for the opening: overdriven guitar (root, fifth, octave), picked bass and a drum kit
  function guitar(n, t, d, v) {
    const g = ac.createGain(),
      q = ac.createBiquadFilter();
    q.frequency.value = d < 0.15 ? 900 : 3400;
    [0, 7, 12].forEach((x, i) => {
      const o = ac.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = hz(n + x) * (1 + (i - 1) * 0.0016);
      o.connect(q);
      o.start(t);
      o.stop(t + d + 0.08);
    });
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.004);
    g.gain.setValueAtTime(v, t + d * 0.7);
    g.gain.linearRampToValueAtTime(0, t + d + 0.05);
    q.connect(g).connect(amp);
  }
  function bass(n, t, d, v) {
    note(hz(n), t, d, v, 'sawtooth', { bus: mg, lp: 620, a: 0.004 });
    note(hz(n), t, d, v * 0.8, 'sine', { bus: mg, a: 0.004 });
  }
  const kick = (t, v) => {
      note(125, t, 0.2, v, 'sine', { to: 46, bus: mg, a: 0.002 });
      hiss(t, 0.015, v * 0.3, 3000, 0.8, 'bandpass', { bus: mg });
    },
    snare = (t, v) => {
      hiss(t, 0.16, v, 2600, 0.4, 'bandpass', { bus: mg });
      hiss(t, 0.1, v * 0.35, 2600, 0.4, 'bandpass', { bus: room });
      note(205, t, 0.1, v * 0.8, 'triangle', { to: 165, bus: mg, a: 0.002 });
    },
    hat = (t, v, d = 0.035) => hiss(t, d, v, 8500, 0.7, 'highpass', { bus: mg }),
    crash = (t, v) => hiss(t, 1.5, v, 5200, 0.3, 'highpass', { bus: mg });
  function openStep(e, bar, c, mel, sec, t, six) {
    const b = bar % 8,
      soft = sec === 'i' || (sec === 'a' && b < 4),
      band = !soft,
      big = sec === 'd' || sec === 'e',
      fill = b === 7 && e > 7,
      low = c[0] < 36 ? c[0] + 12 : c[0],
      end = sec === 'e' && b === 7 && e > 7;
    if (band && !end) {
      if (e === 0 || e === 6 || e === 8 || (big && (e === 14 || e === 3)) || (sec === 'c' && b > 3 && e % 4 === 0))
        kick(t, 0.3);
      if (e === 4 || e === 12 || (fill && e % 2 === 0) || (fill && e > 12)) snare(t, fill && e !== 12 ? 0.13 : 0.2);
      if (e % 2 === 0) hat(t, e % 4 === 2 ? 0.065 : 0.035, big && e % 4 === 2 ? 0.12 : 0.035);
      else if (big || b % 4 === 3) hat(t, 0.024);
      if (e === 0 && (b === 0 || (big && b === 4) || (sec === 'a' && b === 4))) crash(t, 0.1);
      if (e % 2 === 0) bass(low - (low > 45 ? 12 : 0) + (e === 14 ? 7 : 0), t, six * 1.9, 0.13);
      if (sec === 'b') {
        if (e % 2 === 0) guitar(low, t, 0.1, 0.2);
      } else if (e === 0 || e === 6 || e === 12) guitar(low, t, six * (e === 12 ? 3.6 : 5.4), 0.3);
    }
    if (sec === 'a' && b === 3) {
      if (e > 7) snare(t, 0.03 + (e - 7) * 0.019);
      if (e === 0) hiss(t, six * 16, 0.012, 900, 0.6, 'bandpass', { to: 7000, bus: mg });
    }
    if (soft) {
      if (e % 2 === 0) piano(c[[0, 1, 2, 3, 4, 3, 2, 3][e / 2]], t, six * (e ? 6 : 15), e ? 0.1 : 0.2);
      if (sec === 'i' && b % 2 === 1 && e > 7 && e % 2 === 0) piano(c[1 + (e - 8) / 2] + 24, t, six * 6, 0.055);
      if (sec === 'a' && e % 2) piano(c[2 + ((e >> 1) % 3)] + 12, t, six * 3, 0.05 + b * 0.015);
    } else if (e % 2 === 0) piano(c[[1, 3, 4, 2, 3, 4, 3, 4][e / 2]] + 12, t, six * 2, big ? 0.13 : 0.1);
    if (e === 0 && sec !== 'b')
      [c[2], c[3], c[4]].forEach((n) =>
        strings(
          n + (big ? 12 : 0),
          t,
          six * 16,
          big ? 0.012 : sec === 'i' ? 0.007 : 0.01,
          sec === 'i' ? 1200 : 2000,
          soft ? 0.7 : 0.2,
        ),
      );
    if (sec === 'c' && b > 5) strings(c[1 + (e % 4)] + 12, t, six * 0.8, 0.016, 3000, 0.012);
    mel.forEach(([, n, d]) => {
      const L = d * six * 4;
      if (sec === 'i') {
        strings(n, t, L, 0.02, 2300, 0.11);
        piano(n, t, L + 0.3, 0.22);
        return;
      }
      strings(n, t, L, big ? 0.034 : 0.027, 4200, 0.035);
      piano(n, t, L, big ? 0.3 : 0.24);
      if (big) {
        piano(n - 12, t, L, 0.17);
        strings(n - 12, t, L, 0.018, 3000, 0.04);
        const h = c.map((q) => q + 12 * Math.floor((n - 3 - q) / 12)).sort((x, y) => y - x)[0];
        strings(h, t, L, 0.013, 3000, 0.04);
      }
    });
  }
  // the victory band: bright brass, bells, running piano and a marching kit
  function brass(n, t, d, v) {
    const g = ac.createGain(),
      q = ac.createBiquadFilter();
    q.Q.value = 0.8;
    q.frequency.setValueAtTime(500, t);
    q.frequency.linearRampToValueAtTime(3600, t + 0.05);
    q.frequency.setTargetAtTime(1900, t + 0.06, 0.15);
    [-0.002, 0.002].forEach((x) => {
      const o = ac.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = hz(n) * (1 + x);
      o.connect(q);
      o.start(t);
      o.stop(t + d + 0.3);
    });
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.022);
    g.gain.setTargetAtTime(v * 0.7, t + 0.05, 0.12);
    g.gain.setTargetAtTime(0, t + d, 0.05);
    q.connect(g);
    g.connect(mg);
    g.connect(room);
  }
  const bell = (n, t, v) => {
    note(hz(n), t, 0.9, v, 'sine', { bus: mg, a: 0.002 });
    note(hz(n) * 2.76, t, 0.25, v * 0.35, 'sine', { bus: mg, a: 0.002 });
  };
  function winStep(e, bar, c, mel, sec, t, six) {
    const b = bar % 8,
      top = sec === 'c',
      last = top && b === 7,
      low = c[0] < 36 ? c[0] + 12 : c[0],
      root = low > 45 ? low - 12 : low,
      fill = b === 7 && e > 7;
    if (last) {
      if (e === 0) {
        crash(t, 0.13);
        kick(t, 0.34);
        drum(t, 0.3);
        bass(root, t, six * 14, 0.14);
        [c[1], c[2], c[3], c[4]].forEach((n) => {
          brass(n + 12, t, six * 13, 0.022);
          strings(n + 12, t, six * 14, 0.015, 3200, 0.03);
        });
      }
      if (e < 12) bell(c[2 + (e % 3)] + 24 + 12 * (e > 5), t, 0.035 * (1 - e / 16));
      if (e === 12 || e > 13) drum(t, 0.1 + e * 0.008);
    } else {
      if (e % 4 === 0 || (top && e === 14) || (sec === 'b' && e === 6)) kick(t, e % 8 ? 0.24 : 0.32);
      if (e === 4 || e === 12) snare(t, 0.19);
      else if (fill || (e === 15 && b % 2)) snare(t, fill ? 0.06 + (e - 8) * 0.015 : 0.07);
      if (e % 2 === 0) hat(t, e % 4 ? 0.06 : 0.03, e % 4 ? 0.07 : 0.03);
      else hat(t, 0.02);
      if (e === 0 && (b === 0 || b === 4)) {
        crash(t, 0.1);
        drum(t, 0.22);
      }
      if (e % 2 === 0) bass(root + [0, 0, 12, 0, 7, 0, 12, 7][e / 2], t, six * 1.7, 0.12);
      piano(c[[1, 3, 4, 2, 3, 4, 2, 3, 4, 3, 2, 4, 3, 2, 3, 4][e]] + 12, t, six * 1.8, e % 4 ? 0.07 : 0.12);
      if (sec === 'b' ? e === 0 || e === 6 : e === 0 || e === 3 || e === 6 || e === 12)
        [c[2], c[3], c[4]].forEach((n) => brass(n, t, six * (e === 12 ? 2.4 : 1.7), 0.019));
      if (e === 0) [c[2], c[3], c[4]].forEach((n) => strings(n, t, six * 15, 0.009, 2000, 0.12));
    }
    mel.forEach(([, n, d]) => {
      const L = d * six * 4;
      piano(n, t, L, 0.27);
      bell(n + 12, t, 0.022);
      if (sec === 'b') {
        strings(n, t, L, 0.029, 3800, 0.035);
        strings(n - 12, t, L, 0.015, 2600, 0.05);
        return;
      }
      brass(n - 12, t, L * 0.92, 0.05);
      strings(n, t, L, 0.024, 4200, 0.035);
      piano(n - 12, t, L, 0.15);
      if (top) {
        const h = c.map((q) => q + 12 * Math.floor((n - 3 - q) / 12)).sort((x, y) => y - x)[0];
        brass(h, t, L * 0.92, 0.02);
        strings(n + 12, t, L, 0.009, 5000, 0.05);
      }
    });
  }
  // after a loss: music box over a slow heartbeat, then strings, drums and brass lift it
  function fallStep(e, bar, c, mel, sec, t, six) {
    const b = bar % 8,
      hope = sec === 'b',
      last = hope && b === 7;
    if (e % 2 === 0 && !(last && e > 8))
      piano(c[[0, 2, 3, 4, 3, 2, 4, 3][e / 2]], t, six * (e ? 5 : 14), e ? 0.1 : 0.2);
    if (!hope && b > 3 && e % 4 === 2) bell(c[2 + ((e >> 2) % 3)] + 24, t, 0.012);
    if (e === 0 || (!hope && e === 3)) drum(t, hope ? 0.16 : e ? 0.1 : 0.16);
    if (hope && !last) {
      if (e === 0 || e === 10) kick(t, 0.22 + b * 0.01);
      if (e === 8) snare(t, 0.13 + b * 0.008);
      if (e % 2 === 0) hat(t, 0.025);
      if (b === 3 && e > 11) snare(t, 0.05 + (e - 12) * 0.02);
      if (e === 0 && (b === 0 || b === 4)) crash(t, 0.06);
      if (e % 4 === 0) bass(c[0] < 36 ? c[0] + 12 : c[0], t, six * 3.6, 0.1);
    }
    if (e === 0)
      [c[2], c[3], c[4]].forEach((n) => strings(n, t, six * 16, hope ? 0.013 : 0.009, hope ? 1900 : 1000, 0.4));
    mel.forEach(([, n, d]) => {
      const L = d * six * 4;
      if (!hope) {
        bell(n + 12, t, 0.034);
        piano(n, t, L + 0.3, 0.2);
        strings(n - 12, t, L, 0.012, 1500, 0.15);
        return;
      }
      piano(n, t, L, 0.27);
      piano(n - 12, t, L, 0.13);
      strings(n, t, L, 0.026, 3400, 0.06);
      if (b > 3) {
        brass(n - 12, t, L * 0.95, 0.03);
        bell(n + 12, t, 0.018);
      }
    });
  }
  // woods: wide slow chords, one clear tune; strings answer the second time through.
  function titleStep(e, bar, c, mel, sec, t, six) {
    const late = bar % 32 > 15;
    if (e % 2 === 0) {
      const i = [0, 1, 2, 3, 4, 3, 2, 3][e / 2];
      piano(c[i], t, six * (i ? 6 : 15), i ? 0.085 : 0.18);
    }
    mel.forEach(([, n, d]) => {
      piano(n, t, d * six * 4 + 0.4, 0.26);
      if (late) strings(n - 12, t, d * six * 4, 0.013, 1900, 0.2);
      if (late && sec === 'b' && d >= 1) piano(n + 12, t, d * six * 4, 0.07);
    });
    if (e === 0 && (late || sec === 'b'))
      [c[1] + (c[1] < 45 ? 12 : 0), c[3], c[4]].forEach((n) => strings(n, t, six * 16, 0.011, 1000, 0.9));
  }
  // boss: low strings saw away, drums land like footsteps, the tune comes in over the top.
  function bossStep(e, bar, c, mel, sec, t, six) {
    const hit = e === 0 || e === 6 || e === 12,
      lo = c[0] + (c[0] < 36 ? 12 : 0);
    strings(e % 4 === 3 ? lo + 12 : lo, t, six * 0.8, hit ? 0.034 : 0.017, hit ? 1500 : 900, 0.012);
    if (hit) {
      drum(t, e ? 0.2 : 0.32);
      piano(c[0], t, six * 3, 0.26);
      piano(c[1], t, six * 3, 0.18);
    }
    if (e === 10 || e === 14 || (bar % 4 === 3 && e > 11)) drum(t, 0.14);
    if (sec !== 'a') piano(c[[2, 3, 4, 3][e % 4]] + 12, t, six * 1.6, e % 4 ? 0.07 : 0.12);
    if (e === 0) [c[2], c[3], c[4]].forEach((n) => strings(n, t, six * 16, 0.013, 1500, 0.25));
    mel.forEach(([, n, d]) => {
      const L = d * six * 4;
      strings(n, t, L, 0.03, 3000, 0.06);
      strings(n + (sec === 'a' ? -12 : 12), t, L, 0.015, 2600, 0.06);
      piano(n, t, L, 0.22);
      if (sec !== 'a') piano(n + 12, t, L, 0.13);
    });
  }
  const SONGS = {
    title: [OPEN, openStep, 'Seven Nights', 'Opening song'],
    day: [DAY, dayStep, 'Before Dusk', 'Daytime, while you plan'],
    night: [NIGHT, nightStep, 'Hold the Dark', 'Night. It grows with the danger'],
    boss: [BOSS, bossStep, 'Footsteps of the Snuffer', 'When a boss arrives'],
    lose: [FALL, fallStep, 'Embers', 'When your team falls'],
    woods: [TITLE, titleStep, 'Into the Woods', 'The opening scene'],
    ending: [WIN, winStep, 'The Last Lantern', 'When you win all seven nights'],
  };
  const T = () => ac.currentTime,
    F = {
      hit: () => {
        hiss(T(), 0.08, 0.1, 900, 0.8);
        note(170, T(), 0.08, 0.07, 'square', { to: 70, lp: 900 });
      },
      clang: () => {
        note(820, T(), 0.12, 0.03, 'square', { to: 610 });
        hiss(T(), 0.06, 0.07, 3800, 2);
      },
      swing: () => hiss(T(), 0.12, 0.035, 700, 1.4, 'bandpass', { to: 2600 }),
      arrow: () => {
        hiss(T(), 0.1, 0.05, 2600, 2, 'bandpass', { to: 900 });
        note(300, T(), 0.05, 0.04, 'triangle', { to: 160 });
      },
      fire: () => hiss(T(), 0.3, 0.06, 500, 0.9, 'bandpass', { to: 1500 }),
      spit: () => note(260, T(), 0.13, 0.05, 'sine', { to: 95 }),
      boom: () => {
        hiss(T(), 0.5, 0.24, 420, 0.5, 'lowpass', { to: 70 });
        note(110, T(), 0.35, 0.2, 'sine', { to: 34 });
      },
      coin: () => {
        note(1180, T(), 0.07, 0.028, 'square');
        note(1760, T() + 0.06, 0.14, 0.028, 'square');
      },
      heal: () => [660, 880, 1100].forEach((f, i) => note(f, T() + i * 0.06, 0.3, 0.035, 'sine', { wet: 1 })),
      ring: () =>
        [1, 2.02, 2.74, 4.1].forEach((k, i) => note(330 * k, T(), 1.7 - i * 0.3, 0.07 / (i + 1), 'sine', { wet: 1 })),
      lan: () => {
        note(105, T(), 0.35, 0.24, 'triangle', { to: 52 });
        note(740, T(), 0.3, 0.03, 'triangle', { to: 500 });
      },
      place: () => {
        hiss(T(), 0.06, 0.09, 420, 1);
        note(210, T(), 0.08, 0.07, 'triangle', { to: 140 });
      },
      pick: () => note(520, T(), 0.06, 0.03, 'triangle', { to: 660 }),
      no: () => note(170, T(), 0.13, 0.05, 'square', { to: 120, lp: 700 }),
      step: () => {},
      brk: () => {
        hiss(T(), 0.25, 0.16, 700, 0.7, 'bandpass', { to: 200 });
        note(190, T(), 0.16, 0.06, 'sawtooth', { to: 60, lp: 700 });
      },
      die: () => note(240, T(), 0.22, 0.05, 'sawtooth', { to: 60, lp: 800 }),
      dig: () => hiss(T(), 0.3, 0.1, 240, 0.8, 'lowpass'),
      night: () => [62, 58, 55, 50].forEach((n, i) => note(hz(n), T() + i * 0.2, 1.1, 0.09, 'triangle', { wet: 1 })),
      dawn: () =>
        [62, 66, 69, 74, 78].forEach((n, i) => note(hz(n), T() + i * 0.13, 0.9, 0.08, 'triangle', { wet: 1 })),
      lose: () => [57, 53, 50, 45].forEach((n, i) => note(hz(n), T() + i * 0.28, 1.2, 0.09, 'triangle', { wet: 1 })),
      big: () => {
        [50, 57, 62, 69].forEach((n, i) => note(hz(n), T() + i * 0.035, 0.9, 0.06, 'sawtooth', { lp: 1900, wet: 1 }));
        hiss(T(), 0.5, 0.05, 900, 1, 'bandpass', { to: 5200 });
      },
      boss: () => {
        [38, 39, 45].forEach((n) => note(hz(n), T(), 1.8, 0.11, 'sawtooth', { lp: 520 }));
      },
      gift: () => [74, 78, 81, 86].forEach((n, i) => note(hz(n), T() + i * 0.08, 0.7, 0.05, 'sine', { wet: 1 })),
    };
  const lastAt = {};
  const play = (k) => {
    if (!ac || !on.sfx || ac.state !== 'running') return;
    const t = ac.currentTime;
    if (t - (lastAt[k] || -1) < 0.045) return;
    lastAt[k] = t;
    F[k]();
  };
  window.Snd = {
    wake,
    play,
    music(m, again) {
      if (m !== mode || again) {
        mode = m;
        if (ac && mg) {
          const g = mg,
            t = ac.currentTime;
          g.gain.cancelScheduledValues(t);
          g.gain.setTargetAtTime(0, t, 0.25);
          setTimeout(() => g.disconnect(), 1800);
          mg = null;
        }
        step = 0;
        if (ac) next = ac.currentTime + (m === 'night' ? 0.9 : 0.3);
      }
    },
    heat(v) {
      heat += (v - heat) * 0.08;
    },
    on,
    songs: Object.entries(SONGS).map(([id, [S, , name, text]]) => ({
      id,
      name,
      text,
      secs: Math.round((S.form.length * 32 * 60) / S.bpm),
    })),
    get mode() {
      return mode;
    },
    get pos() {
      return mode ? step / (SONGS[mode][0].form.length * 128) : 0;
    },
    get state() {
      return ac ? ac.state : 'off';
    },
  };
})();
