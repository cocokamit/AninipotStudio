// Hero scene: a mangrove at dusk whose fireflies flash out of step until the visitor syncs them.
(() => {
  const canvas = document.getElementById('scene');
  const hero = canvas.parentElement;
  const ctx = canvas.getContext('2d');
  const play = document.getElementById('play');
  const text = document.getElementById('play-text');
  const button = document.getElementById('play-button');
  const count = document.getElementById('play-count');
  const live = document.getElementById('play-live');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const WATERLINE = 0.8; // matches the hard stop in the hero's CSS gradient
  const BEAT = 2.4;      // seconds between flashes, slow enough to be comfortable
  const TREE = '#0a282f';
  const INTRO = text.textContent;

  let w, h, water, tree, backdrop, flies = [], tuned = 0, clock = 0, last = 0, frame = 0, visible = true;
  let wave = null; // expanding ring that syncs flies when the button or a tap is used

  // Seeded random, so the tree keeps its shape on resize.
  let seed;
  const rand = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const glow = document.createElement('canvas');
  glow.width = glow.height = 64;
  {
    const g = glow.getContext('2d');
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,252,225,1)');
    r.addColorStop(0.1, 'rgba(255,232,140,.95)');
    r.addColorStop(0.28, 'rgba(255,214,96,.32)');
    r.addColorStop(1, 'rgba(255,200,80,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
  }

  function drawTree(g, size) {
    const tips = [];
    g.strokeStyle = g.fillStyle = TREE;
    g.lineCap = 'round';

    const branch = (x, y, angle, length, width, depth) => {
      const bend = (rand() - 0.5) * 0.35;
      const x2 = x + Math.cos(angle) * length;
      const y2 = y + Math.sin(angle) * length;
      g.lineWidth = width;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + Math.cos(angle + bend) * length * 0.5, y + Math.sin(angle + bend) * length * 0.5, x2, y2);
      g.stroke();
      if (depth <= 2) tips.push([x2, y2]);
      if (!depth) return;
      const n = depth > 3 ? 3 : 2;
      for (let i = 0; i < n; i++) {
        const spread = (i / (n - 1) - 0.5) * 1.35 + (rand() - 0.5) * 0.3;
        // pull branches towards horizontal for a broad mangrove crown
        const next = angle + spread;
        branch(x2, y2, next, length * (0.72 + rand() * 0.12), width * 0.62, depth - 1);
      }
    };

    const fork = [tree.x, water - size * 0.2];
    branch(fork[0], fork[1], -Math.PI / 2 - 0.05, size * 0.24, size * 0.044, 5);

    // Trunk base, then stilt roots leaving it at different heights and arching into the water.
    g.lineWidth = size * 0.044;
    g.beginPath();
    g.moveTo(fork[0], fork[1]);
    g.lineTo(fork[0] + size * 0.004, water - size * 0.07);
    g.stroke();
    const roots = [[-0.25, 0.21, 0.011], [-0.17, 0.13, 0.014], [-0.1, 0.17, 0.016], [-0.045, 0.09, 0.018],
      [0.03, 0.08, 0.018], [0.075, 0.12, 0.016], [0.15, 0.19, 0.015], [0.2, 0.11, 0.011], [0.29, 0.16, 0.01]];
    for (const [reach, lift, thick] of roots) {
      const y = water - size * lift;
      g.lineWidth = size * thick;
      g.beginPath();
      g.moveTo(fork[0], y);
      g.bezierCurveTo(fork[0] + reach * size * 0.55, y + size * 0.01, fork[0] + reach * size * 0.85, y + size * lift * 0.3, fork[0] + reach * size, water + 2);
      g.stroke();
    }

    // Leaves
    const leaf = size * 0.017;
    for (const [x, y] of tips) {
      for (let i = 0; i < 17; i++) {
        const a = rand() * Math.PI * 2;
        const d = Math.sqrt(rand()) * size * 0.062;
        g.beginPath();
        g.ellipse(x + Math.cos(a) * d * 1.25, y + Math.sin(a) * d * 0.8, leaf * (0.7 + rand() * 0.6), leaf * 0.42, rand() * Math.PI, 0, Math.PI * 2);
        g.fill();
      }
    }
    return tips;
  }

  function hills(g, base, height, colour, offset) {
    g.fillStyle = colour;
    g.beginPath();
    g.moveTo(0, water);
    for (let x = 0; x <= w + 8; x += 8) {
      const s = x / 260 + offset;
      g.lineTo(x, water - base - height * (0.5 + 0.3 * Math.sin(s) + 0.2 * Math.sin(s * 2.3 + 1)));
    }
    g.lineTo(w, water);
    g.fill();
  }

  function build() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = hero.clientWidth;
    h = hero.clientHeight;
    water = Math.round(h * WATERLINE);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const narrow = w <= 768;
    const size = narrow ? Math.min(w * 0.75, h * 0.3) : Math.min(h * 0.67, w * 0.42);
    tree = { x: w * (narrow ? 0.6 : 0.74), size };

    const layer = document.createElement('canvas');
    layer.width = canvas.width;
    layer.height = canvas.height;
    const lg = layer.getContext('2d');
    lg.scale(dpr, dpr);
    seed = 11;
    hills(lg, 6, 46, 'rgba(56,110,113,.75)', 0.4);
    hills(lg, 2, 20, 'rgba(24,72,80,.95)', 2.6);
    const tips = drawTree(lg, size);

    backdrop = document.createElement('canvas');
    backdrop.width = canvas.width;
    backdrop.height = canvas.height;
    const bg = backdrop.getContext('2d');
    bg.scale(dpr, dpr);
    bg.drawImage(layer, 0, 0, w, h);
    // Mirror everything above the waterline into the water, squashed and faint.
    bg.save();
    bg.beginPath();
    bg.rect(0, water, w, h - water);
    bg.clip();
    bg.globalAlpha = 0.42;
    bg.translate(0, water);
    bg.scale(1, -0.55);
    bg.drawImage(layer, 0, -water, w, h);
    bg.restore();

    const total = narrow ? 48 : 84;
    const old = flies;
    flies = Array.from({ length: total }, (_, i) => {
      const loose = i % 6 === 0;
      const [tx, ty] = tips[Math.floor(rand() * tips.length)];
      return {
        hx: tx + (rand() - 0.5) * size * (loose ? 0.4 : 0.12),
        hy: Math.min(water - 14, ty + (rand() - 0.5) * size * 0.1 + (loose ? rand() * size * 0.35 : 0)),
        roam: loose ? 26 : 8,
        a: rand() * 6.28, b: rand() * 6.28, speed: 0.25 + rand() * 0.4,
        phase: old[i] ? old[i].phase : rand(),
        rate: 0.75 + rand() * 0.5,
        big: 13 + rand() * 9,
        tuned: old[i] ? old[i].tuned : false,
        x: 0, y: 0,
      };
    });
    tuned = flies.filter((f) => f.tuned).length;
    report();
  }

  function report() {
    count.textContent = `${tuned} of ${flies.length} in step`;
    const done = tuned === flies.length;
    button.textContent = done ? 'Let them wander' : 'Bring them in step';
    text.textContent = done ? 'All in step. Real fireflies do this too, a whole tree at a time.' : INTRO;
    const message = done ? 'All the fireflies are flashing in step.' : '';
    if (live.textContent !== message) live.textContent = message;
  }

  // Quick rise, slow fade, dark rest.
  const flash = (p) => (p < 0.1 ? p / 0.1 : Math.max(0, 1 - (p - 0.1) / 0.55) ** 1.8);

  function draw(dt, t) {
    ctx.clearRect(0, 0, w, h);
    const all = tuned === flies.length;
    const beat = (clock / BEAT) % 1;

    if (all && !still) {
      const s = tree.size * 1.5;
      ctx.globalAlpha = 0.42 * flash(beat);
      ctx.drawImage(glow, tree.x - s, water - tree.size * 0.62 - s, s * 2, s * 2);
      ctx.globalAlpha = 1;
    }
    ctx.drawImage(backdrop, 0, 0, w, h);

    ctx.globalCompositeOperation = 'lighter';
    for (const f of flies) {
      f.x = f.hx + Math.sin(t * f.speed + f.a) * f.roam;
      f.y = f.hy + Math.cos(t * f.speed * 1.3 + f.b) * f.roam * 0.7;
      f.phase = (f.phase + (dt / BEAT) * (f.tuned ? 1 : f.rate)) % 1;
      if (f.tuned) {
        const gap = ((beat - f.phase + 1.5) % 1) - 0.5;
        f.phase = (f.phase + gap * Math.min(1, dt * 3) + 1) % 1;
      }
      const light = still ? 0.8 : 0.1 + 0.9 * flash(f.phase);
      const r = f.big * (0.7 + light * 0.5);
      ctx.globalAlpha = light;
      ctx.drawImage(glow, f.x - r, f.y - r, r * 2, r * 2);
      const ry = water + (water - f.y) * 0.55;
      if (ry < h) {
        ctx.globalAlpha = light * 0.4;
        ctx.drawImage(glow, f.x - r * 0.6, ry - r * 1.5, r * 1.2, r * 3);
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function tune(x, y, radius) {
    let changed = false;
    for (const f of flies) {
      if (!f.tuned && Math.hypot(f.x - x, f.y - y) < radius) {
        f.tuned = changed = true;
        tuned++;
      }
    }
    if (changed) report();
  }

  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    clock += dt;
    if (wave) {
      wave.r += dt * wave.speed;
      tune(wave.x, wave.y, wave.r);
      if (wave.r >= wave.max) wave = null;
    }
    draw(dt, clock);
    frame = requestAnimationFrame(tick);
  }

  function run() {
    cancelAnimationFrame(frame);
    if (still || !visible || document.hidden) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  build();
  draw(0, 0);

  let width = w, height = h;
  new ResizeObserver(() => {
    if (hero.clientWidth === width && hero.clientHeight === height) return;
    width = hero.clientWidth;
    height = hero.clientHeight;
    build();
    draw(0, clock);
  }).observe(hero);

  if (still) return; // a still, lit tree is the whole scene

  play.hidden = false;
  const local = (e) => {
    const box = canvas.getBoundingClientRect();
    return [e.clientX - box.left, e.clientY - box.top];
  };
  hero.addEventListener('pointermove', (e) => tune(...local(e), 34));
  hero.addEventListener('pointerdown', (e) => {
    if (e.target.closest('a, button')) return;
    const [x, y] = local(e);
    wave = { x, y, r: 0, max: 90, speed: 260 };
  });
  button.addEventListener('click', () => {
    if (tuned === flies.length) {
      wave = null;
      for (const f of flies) { f.tuned = false; f.phase = Math.random(); }
      tuned = 0;
      report();
    } else {
      wave = { x: tree.x, y: water - tree.size * 0.5, r: 0, max: Math.hypot(w, h), speed: tree.size * 0.35 };
    }
  });
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; run(); }).observe(hero);
  document.addEventListener('visibilitychange', run);
})();
