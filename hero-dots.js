// Moving dots behind the hero photo: the whole pattern ripples slowly like a flag in the wind, and dots move away from the mouse.
// Without this script, or with "reduce motion" on, the still dots from styles.css are shown instead.
(() => {
  const hero = document.querySelector('.ub-hero'), steps = hero?.querySelector('.ub-steps');
  if (!steps) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
  if (!ctx) return;
  const rows = [...steps.querySelectorAll('i')];
  const LEVELS = 8; // brightness steps
  let dots = [], time = 0, W = 0, H = 0, frame = 0, last = 0, seen = true;
  const mouse = { x: 0, y: 0, on: 0, target: 0 };

  function layout() {
    const box = steps.getBoundingClientRect();
    W = box.width; H = box.height;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.fillStyle = '#fff';
    const gap = Math.max(8, W / 150); // wider spacing on very large screens keeps it fast
    dots = [];
    rows.forEach(row => {
      const r = row.getBoundingClientRect(), x0 = r.left - box.left, y0 = r.top - box.top;
      for (let y = Math.ceil(y0 / gap) * gap; y < y0 + r.height; y += gap)
        for (let x = Math.ceil(x0 / gap) * gap; x < x0 + r.width; x += gap) {
          dots.push({ x, y });
        }
    });
  }

  function paint(dt) {
    const groups = Array.from({ length: LEVELS }, () => new Path2D());
    mouse.on += (mouse.target - mouse.on) * .12;
    time += dt;
    for (const o of dots) {
      // two slanted waves of different lengths, so the folds never repeat exactly
      const p = (o.x + o.y * .55) / 62 - time * 1.35, q = (o.x * .6 - o.y) / 95 - time * .7;
      const fold = Math.sin(p) * .68 + Math.sin(q) * .32; // -1 in a dip, 1 on a crest
      let x = o.x + Math.cos(p) * 3.5, y = o.y + fold * 7, glow = ((fold + 1) / 2) ** 1.5 * .75;
      if (mouse.on > .01) {
        const mx = x - mouse.x, my = y - mouse.y, m = Math.hypot(mx, my);
        if (m < 120 && m > 0) {
          const k = (1 - m / 120) ** 2 * mouse.on;
          x += mx / m * k * 22; y += my / m * k * 22;
          glow = Math.min(1, glow + k * .5);
        }
      }
      const g = groups[Math.min(LEVELS - 1, Math.floor(glow * LEVELS))], r = .75 + glow * 1.35;
      g.moveTo(x + r, y); g.arc(x, y, r, 0, 6.2832);
    }
    ctx.clearRect(0, 0, W, H);
    groups.forEach((g, i) => { ctx.globalAlpha = .1 + .42 * i / (LEVELS - 1); ctx.fill(g); });
  }

  const loop = now => {
    frame = requestAnimationFrame(loop);
    if (now - last < 30) return; // about 30 frames a second is smooth enough here
    const dt = Math.min(now - last, 60) / 1000;
    last = now;
    paint(dt);
  };
  const update = () => {
    const play = seen && !calm.matches && !document.hidden;
    hero.classList.toggle('dots-live', !calm.matches);
    if (play && !frame) frame = requestAnimationFrame(loop);
    if (!play && frame) { cancelAnimationFrame(frame); frame = 0; }
  };

  steps.append(canvas);
  layout();
  new ResizeObserver(() => { layout(); if (!calm.matches) paint(0); }).observe(steps);
  new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; update(); }).observe(hero);
  hero.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    const b = steps.getBoundingClientRect();
    mouse.x = e.clientX - b.left; mouse.y = e.clientY - b.top; mouse.target = 1;
  });
  hero.addEventListener('pointerleave', () => { mouse.target = 0; });
  document.addEventListener('visibilitychange', update);
  calm.addEventListener('change', update);
  update();
})();
