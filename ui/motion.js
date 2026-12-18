/* Motion is a progressive enhancement. The planner owns all learning data. */
window.nurMotion = (() => {
  const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
  const pauseKey = 'nur-daily:pause-courtyard';
  let paused = false;
  try { paused = localStorage.getItem(pauseKey) === 'yes'; } catch {}
  let root, scene, control, context, visibility, reveals, inView = false;
  let frame = 0, elapsed = 0, lastFrame = null;
  const pi = Math.PI, tau = 2 * pi;

  // Work in the original photo's coordinates. Draw only over its sunlit portion.
  const dust = Array.from({ length: 34 }, (_, i) => ({
    x: 762 + i * 307 % 830, y: 256 + i * 191 % 538,
    r: 1.3 + (i * 1.73 % 2.8), phase: i * 2.4, speed: .42 + (i % 7) * .057
  }));

  function drawSwallow(c, t, start, height, size, tilt) {
    const u = (t - start) / (5.7 + tilt);
    if (u <= 0 || u >= 1) return;
    // A shallow climb, a glide above the minaret, then a bank toward the arch.
    const x = 1351 - 346 * u;
    const y = 214 - 49 * u - 79 * Math.sin(pi * u) + height;
    const flap = Math.sin(tau * (t * (2.85 + tilt) + start));
    const beat = Math.pow(.5 + .5 * Math.cos(t * 3.4 + start), 1.6);
    const wing = 7 + beat * (flap * 15 - 6);
    const span = 24 - 4 * beat * Math.abs(flap);
    c.save();
    c.globalAlpha = .83 * Math.min(1, u * 8, (1 - u) * 8);
    c.translate(x, y);
    c.rotate(-.22 + .31 * Math.cos(pi * u) + tilt);
    c.scale(size * (1 - .24 * u), size * (1 - .24 * u));
    c.fillStyle = '#2d392f';
    c.beginPath();
    c.moveTo(-span, -wing);
    c.quadraticCurveTo(-9, -wing * .92 - 4, 0, -1);
    c.quadraticCurveTo(10, -wing * .92 - 5, span, -wing - 3);
    c.quadraticCurveTo(11, -wing * .5 - 1, 3, 3);
    c.lineTo(4, 7); c.lineTo(.5, 5); c.lineTo(-3, 8); c.lineTo(-2, 3);
    c.quadraticCurveTo(-11, -wing * .53 - 1, -span, -wing);
    c.fill();
    c.restore();
  }

  function draw(t) {
    const c = context;
    c.clearRect(640, 0, 1032, 941);
    // Keep the birds behind the minaret and in the open part of the sky.
    const passage = t % 12.5;
    c.save();
    c.beginPath();
    c.moveTo(1105, 0); c.lineTo(1145, 0); c.lineTo(1328, 208);
    c.lineTo(1388, 242); c.lineTo(1360, 263); c.lineTo(1195, 228);
    c.lineTo(1174, 209); c.lineTo(1165, 167); c.lineTo(1158, 111);
    c.lineTo(1148, 165); c.lineTo(1138, 230); c.lineTo(1001, 205);
    c.lineTo(1024, 123); c.closePath(); c.clip();
    drawSwallow(c, passage, -.3, 3, 1.13, .05);
    drawSwallow(c, passage, .55, 28, .81, -.07);
    drawSwallow(c, passage, 1.57, -8, .65, .13);
    c.restore();

    // Two overlapping rhythms model changing light filtered by the leaves.
    const shimmer = .52 + .34 * Math.sin(t * .81 - 1.45) + .14 * Math.cos(t * 1.89);
    c.save();
    c.globalCompositeOperation = 'screen';
    const light = c.createRadialGradient(1593, 294, 2, 1593, 294, 295 + 130 * shimmer);
    light.addColorStop(0, 'rgba(255,252,201,.94)');
    light.addColorStop(.20, 'rgba(255,223,142,.43)');
    light.addColorStop(.55, 'rgba(255,192,79,.15)');
    light.addColorStop(1, 'rgba(255,179,59,0)');
    c.globalAlpha = .36 + shimmer * .6;
    c.fillStyle = light;
    c.fillRect(1130, 0, 542, 750);
    c.save();
    c.translate(1593, 294);
    c.rotate(-.029 * Math.sin(t * .72));
    const beam = c.createLinearGradient(0, 0, -790, 215);
    beam.addColorStop(0, 'rgba(255,248,187,.78)');
    beam.addColorStop(.3, 'rgba(255,222,139,.22)');
    beam.addColorStop(1, 'rgba(255,219,135,0)');
    c.fillStyle = beam;
    for (const [end,spread,alpha] of [[65,34,.34],[155,56,.49],[240,36,.33],[362,85,.35]]) {
      c.globalAlpha = alpha * (.25 + .75 * shimmer);
      c.beginPath(); c.moveTo(0,-6); c.lineTo(-850,end-spread);
      c.lineTo(-850,end+spread); c.lineTo(0,6); c.fill();
    }
    c.restore();
    // Reflected highlights travel only over the marble tiles below the arch.
    for (const [x, y, length, phase] of [[1172,659,51,.7],[1094,713,73,2.1],[1213,770,39,3.2],[929,815,59,5],[1482,600,36,2.4]]) {
      const gleam = Math.pow(Math.max(0, Math.sin(.92 * t + phase)), 5);
      if (gleam < .01) continue;
      c.save();
      c.translate(x + 7 * Math.sin(t * .91 + phase), y);
      c.rotate(-.045);
      c.scale(length * (.65 + .35 * gleam), 3);
      const glow = c.createRadialGradient(0,0,0,0,0,1);
      glow.addColorStop(0, '#fff9d0'); glow.addColorStop(1, 'rgba(255,218,124,0)');
      c.fillStyle = glow;
      c.globalAlpha = gleam * .75;
      c.fillRect(-1,-1,2,2);
      c.restore();
    }
    c.restore();
    c.fillStyle = '#ffebac';
    for (const mote of dust) {
      const a = t * mote.speed + mote.phase;
      const x = mote.x + 37 * Math.sin(a * .66) + 9 * Math.sin(a * 1.2);
      const y = mote.y + 59 * Math.cos(a * .49);
      const alpha = (.5 + .5 * Math.sin(a * 1.43)) * .9;
      c.globalAlpha = alpha * .17;
      c.beginPath(); c.arc(x, y, mote.r * 2.65, 0, tau); c.fill();
      c.globalAlpha = alpha;
      c.beginPath(); c.arc(x, y, mote.r, 0, tau); c.fill();
    }
    c.globalAlpha = 1;
  }

  function tick(now) {
    if (lastFrame === null || now - lastFrame >= 1000 / 30 - 1) {
      if (lastFrame !== null) elapsed += Math.min(80, now - lastFrame) / 1000;
      lastFrame = now;
      draw(elapsed);
    }
    frame = requestAnimationFrame(tick);
  }

  function syncScene() {
    const reduced = motionQuery.matches;
    if (control) {
      control.hidden = reduced || !context;
      control.classList.toggle('is-paused', paused);
      root?.classList.toggle('motion-paused', paused || reduced);
      const label = paused ? t('Play courtyard animation','تشغيل حركة الفناء') :
                             t('Pause courtyard animation','إيقاف حركة الفناء مؤقتًا');
      control.title = label;
      control.setAttribute('aria-label', label);
    }
    const run = context && !paused && !reduced && inView && !document.hidden &&
                !document.querySelector('.modal-overlay, .mobile-overlay.open');
    if (run && !frame) frame = requestAnimationFrame(tick);
    if (!run && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
      lastFrame = null;
    }
    if (reduced && context) context.clearRect(640, 0, 1032, 941);
  }

  function mountCourtyard(hero) {
    if (!scene) {
      scene = document.createElement('div');
      scene.className = 'nur-scene';
      scene.setAttribute('aria-hidden', 'true');
      scene.innerHTML = '<div class="nur-courtyard"><canvas width="774" height="706"></canvas></div>';
      context = scene.querySelector('canvas').getContext('2d');
      if (context) context.setTransform(774 / 1032, 0, 0, 706 / 941, -480, 0);
    }
    hero.prepend(scene);
    hero.classList.add('has-courtyard');
    control = document.createElement('button');
    control.type = 'button';
    control.className = 'courtyard-control';
    control.innerHTML = '<span aria-hidden="true"></span>';
    control.addEventListener('click', () => {
      paused = !paused;
      try { localStorage.setItem(pauseKey, paused ? 'yes' : 'no'); } catch {}
      syncScene();
    });
    hero.append(control);
    if ('IntersectionObserver' in window) {
      visibility = new IntersectionObserver(([entry]) => {
        if (entry.target !== root?.querySelector('.hero')) return;
        inView = entry.isIntersecting;
        syncScene();
      });
      visibility.observe(hero);
    } else inView = true;
    syncScene();
  }

  function reveal(section) {
    section.classList.add('nur-reveal');
    const ring = section.querySelector('.ring');
    if (ring && Number(ring.style.getPropertyValue('--p')) > 0) fillMeter(ring, 0);
  }

  function fillMeter(ring, from) {
    ring.style.setProperty('--nur-from', from);
    ring.classList.add('nur-fill');
  }

  function mount() {
    const next = document.querySelector('.dashboard-grid');
    const previous = root;
    if (next === previous) return;
    const oldRing = previous?.querySelector('.ring');
    const priorValue = oldRing ? Number(oldRing.style.getPropertyValue('--p')) : null;
    visibility?.disconnect();
    reveals?.disconnect();
    inView = false;
    control = null;
    root = next;
    if (!root) {
      syncScene();
      scene = context = null;
      elapsed = 0;
      return;
    }
    mountCourtyard(root.querySelector('.hero'));
    // An eightfold screen unfolds once, independent of the fixed verse text.
    root.querySelector('.verse-card').insertAdjacentHTML('afterbegin',
      '<span class="nur-star" aria-hidden="true"><i></i><i></i><i></i><i></i></span>');
    if (motionQuery.matches) return;
    if (previous) {
      const ring = root.querySelector('.ring');
      if (ring && priorValue !== null && Number(ring.style.getPropertyValue('--p')) !== priorValue) {
        fillMeter(ring, priorValue);
        root.querySelector('.bar-col:last-child .bar')?.classList.add('nur-bar-rise');
      }
      return;
    }
    // Sections remain visible and usable even without animation support.
    const sections = root.querySelectorAll('.hero, .launch-grid, .main-col > section, .right-col > section');
    if ('IntersectionObserver' in window) {
      reveals = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting || !root?.contains(entry.target)) continue;
          reveal(entry.target);
          reveals.unobserve(entry.target);
        }
      }, { threshold: .04 });
      sections.forEach(section => reveals.observe(section));
    } else sections.forEach(reveal);
  }

  function taskChanged(id) {
    if (!root) return;
    const check = [...root.querySelectorAll('.check-btn')].find(b => b.dataset.id === id);
    if (!check) return;
    check.focus({preventScroll:true});
    if (motionQuery.matches) return;
    check.closest('.session').classList.add('nur-changed');
    root.querySelector('.next-card')?.classList.add('nur-next');
  }
  function refitted() {
    if (!root || motionQuery.matches) return;
    root.querySelector('.schedule-list')?.classList.add('nur-refit');
  }
  document.addEventListener('visibilitychange', syncScene);
  motionQuery.addEventListener?.('change', syncScene);
  new MutationObserver(syncScene).observe(document.getElementById('modal-root'), { childList:true });
  return {mount, taskChanged, refitted, syncScene};
})();
