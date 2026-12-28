export function initMotion() {
  const enabled = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  const selector = 'button, .brand, .results a';
  let current = null, frame = 0, point = null;
  let hero = null, heroFrame = 0, heroPoint = null;
  function resetHero() {
    if (heroFrame) cancelAnimationFrame(heroFrame);
    heroFrame = 0; heroPoint = null;
    if (hero) {
      hero.style.removeProperty('--parallax-x');
      hero.style.removeProperty('--parallax-y');
    }
    hero = null;
  }
  function paintHero() {
    heroFrame = 0;
    if (!hero || !heroPoint || !hero.isConnected) { resetHero(); return; }
    const rect = hero.getBoundingClientRect();
    const x = Math.max(-1, Math.min(1, (heroPoint.x - rect.left) / Math.max(1, rect.width) * 2 - 1));
    const y = Math.max(-1, Math.min(1, (heroPoint.y - rect.top) / Math.max(1, rect.height) * 2 - 1));
    hero.style.setProperty('--parallax-x', (x * 9).toFixed(1) + 'px');
    hero.style.setProperty('--parallax-y', (y * 7).toFixed(1) + 'px');
  }
  function reset() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0; point = null;
    if (current) {
      current.classList.remove('magnetic-active');
      for (const key of ['--mx','--my','--gx','--gy']) current.style.removeProperty(key);
    }
    current = null;
  }
  function paint() {
    frame = 0;
    if (!current || !point || !current.isConnected) { reset(); return; }
    const rect = current.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, point.x - rect.left));
    const y = Math.max(0, Math.min(rect.height, point.y - rect.top));
    const dx = (x / Math.max(1, rect.width) - .5) * 6;
    const dy = (y / Math.max(1, rect.height) - .5) * 6;
    current.style.setProperty('--mx', dx.toFixed(2) + 'px');
    current.style.setProperty('--my', dy.toFixed(2) + 'px');
    current.style.setProperty('--gx', x + 'px');
    current.style.setProperty('--gy', y + 'px');
    current.classList.add('magnetic-active');
  }
  document.addEventListener('pointermove', event => {
    if (!enabled.matches || event.pointerType !== 'mouse') return;
    const nextHero = event.target.closest('.hero');
    if (nextHero !== hero) { resetHero(); hero = nextHero; }
    if (hero) {
      heroPoint = { x: event.clientX, y: event.clientY };
      if (!heroFrame) heroFrame = requestAnimationFrame(paintHero);
    }
    const target = event.target.closest(selector);
    if (target !== current) { reset(); current = target; }
    if (!current) return;
    point = { x: event.clientX, y: event.clientY };
    if (!frame) frame = requestAnimationFrame(paint);
  }, { passive: true });
  document.addEventListener('pointerout', event => {
    if (current && (!(event.relatedTarget instanceof Node) || !current.contains(event.relatedTarget))) reset();
    if (hero && (!(event.relatedTarget instanceof Node) || !hero.contains(event.relatedTarget))) resetHero();
  });
  const resetAll = () => { reset(); resetHero(); };
  window.addEventListener('blur', resetAll);
  enabled.addEventListener('change', resetAll);
}
