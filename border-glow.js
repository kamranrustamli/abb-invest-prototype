// Border glow — plain-JS port of React Bits <BorderGlow /> (https://reactbits.dev).
// window.mountBorderGlow(card, options) wraps the card's content and lights the border near the pointer.
// Options: edgeSensitivity, glowColor ("H S L"), borderRadius, glowRadius, glowIntensity, coneSpread, colors[3], fillOpacity, animated.
// The card's own fill comes from the CSS variable --card-fill (any background image or gradient).
(() => {
  const POSITIONS = ['80% 55%', '69% 34%', '8% 6%', '41% 38%', '86% 85%', '82% 18%', '51% 4%'];
  const KEYS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven'];
  const COLOR_MAP = [0, 1, 2, 0, 1, 2, 1];
  const easeOut = (x) => 1 - Math.pow(1 - x, 3);
  const easeIn = (x) => x * x * x;

  const animateValue = ({ start = 0, end = 100, duration = 1000, delay = 0, ease = easeOut, onUpdate, onEnd }) => {
    const t0 = performance.now() + delay;
    const tick = () => {
      const t = Math.min((performance.now() - t0) / duration, 1);
      onUpdate(start + (end - start) * ease(t));
      if (t < 1) requestAnimationFrame(tick); else if (onEnd) onEnd();
    };
    setTimeout(() => requestAnimationFrame(tick), delay);
  };

  window.mountBorderGlow = (card, options = {}) => {
    const o = { edgeSensitivity: 30, glowColor: '40 80 80', borderRadius: 28, glowRadius: 40, glowIntensity: 1, coneSpread: 25,
      colors: ['#c084fc', '#f472b6', '#38bdf8'], fillOpacity: 0.5, animated: false, ...options };
    const set = (k, v) => card.style.setProperty(k, v);

    // wrap the existing content so it can be clipped while the glow spills outside the card
    const inner = document.createElement('div');
    inner.className = 'border-glow-inner';
    while (card.firstChild) inner.appendChild(card.firstChild);
    const light = document.createElement('span');
    light.className = 'edge-light';
    card.append(light, inner);
    card.classList.add('border-glow-card');

    set('--edge-sensitivity', o.edgeSensitivity);
    set('--border-radius', o.borderRadius + 'px');
    set('--glow-padding', o.glowRadius + 'px');
    set('--cone-spread', o.coneSpread);
    set('--fill-opacity', o.fillOpacity);
    const m = o.glowColor.match(/([\d.]+)\s*([\d.]+)%?\s*([\d.]+)%?/) || [0, 40, 80, 80];
    [['', 100], ['-60', 60], ['-50', 50], ['-40', 40], ['-30', 30], ['-20', 20], ['-10', 10]].forEach(([key, op]) =>
      set('--glow-color' + key, `hsl(${m[1]}deg ${m[2]}% ${m[3]}% / ${Math.min(op * o.glowIntensity, 100)}%)`));
    KEYS.forEach((key, i) => set('--gradient-' + key,
      `radial-gradient(at ${POSITIONS[i]}, ${o.colors[Math.min(COLOR_MAP[i], o.colors.length - 1)]} 0px, transparent 50%)`));
    set('--gradient-base', `linear-gradient(${o.colors[0]} 0 100%)`);

    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const cx = r.width / 2, cy = r.height / 2;
      const dx = e.clientX - r.left - cx, dy = e.clientY - r.top - cy;
      const kx = dx !== 0 ? cx / Math.abs(dx) : Infinity;
      const ky = dy !== 0 ? cy / Math.abs(dy) : Infinity;
      const edge = Math.min(Math.max(1 / Math.min(kx, ky), 0), 1);
      let angle = dx === 0 && dy === 0 ? 0 : Math.atan2(dy, dx) * 180 / Math.PI + 90;
      if (angle < 0) angle += 360;
      set('--edge-proximity', (edge * 100).toFixed(3));
      set('--cursor-angle', angle.toFixed(3) + 'deg');
    });

    if (o.animated && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const a0 = 110, a1 = 465, angle = (v) => set('--cursor-angle', `${(a1 - a0) * (v / 100) + a0}deg`);
      card.classList.add('sweep-active'); set('--cursor-angle', a0 + 'deg');
      animateValue({ duration: 500, onUpdate: (v) => set('--edge-proximity', v) });
      animateValue({ ease: easeIn, duration: 1500, end: 50, onUpdate: angle });
      animateValue({ delay: 1500, duration: 2250, start: 50, end: 100, onUpdate: angle });
      animateValue({ ease: easeIn, delay: 2500, duration: 1500, start: 100, end: 0,
        onUpdate: (v) => set('--edge-proximity', v), onEnd: () => card.classList.remove('sweep-active') });
    }
    return card;
  };
})();
