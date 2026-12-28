export function initMotion() {
  const enabled = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  const selector = 'button, .brand, .results a';
  let current = null, frame = 0, point = null;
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
    const target = event.target.closest(selector);
    if (target !== current) { reset(); current = target; }
    if (!current) return;
    point = { x: event.clientX, y: event.clientY };
    if (!frame) frame = requestAnimationFrame(paint);
  }, { passive: true });
  document.addEventListener('pointerout', event => {
    if (current && (!(event.relatedTarget instanceof Node) || !current.contains(event.relatedTarget))) reset();
  });
  window.addEventListener('blur', reset);
  enabled.addEventListener('change', reset);
}
