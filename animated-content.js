// Plain-JS port of React Bits <AnimatedContent />: content slides and fades into place when it scrolls into view.
// The original uses GSAP; this version uses the browser's own Web Animations API, so there is nothing to install.
//
//   mountAnimatedContent(element, { distance: 100, stagger: 0.08 })
//
// Options (same names and defaults as the React component):
//   distance 100        how far the content travels, in px
//   direction 'vertical' | 'horizontal'
//   reverse false       come in from above / from the left
//   duration 0.8        seconds
//   ease                CSS easing; the default matches GSAP's 'power3.out'
//   initialOpacity 0, animateOpacity true
//   scale 1             scale the content starts from
//   blur 0              blur the content starts from, in px
//   threshold 0.1       how far into the viewport the top of the content must be (0 to 1)
//   delay 0             seconds
//   stagger 0           animate each direct child in turn, this many seconds apart
//   trigger 'scroll' | 'mount'
// Not ported: rotate, tilt, wipe, scrub, once: false, disappearAfter and the callbacks.
(() => {
  const pending = new Set();
  let queued = false;

  const check = () => {
    queued = false;
    pending.forEach((item) => {
      const top = item.el.getBoundingClientRect().top - item.offset; // where the content will sit once it has landed
      if (top <= innerHeight * (1 - item.threshold)) { pending.delete(item); item.play(); }
    });
  };
  const request = () => { if (!queued && pending.size) { queued = true; requestAnimationFrame(check); } };
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', request);

  window.mountAnimatedContent = (el, options = {}) => {
    const o = { distance: 100, direction: 'vertical', reverse: false, duration: 0.8, ease: 'cubic-bezier(.165,.84,.44,1)',
      initialOpacity: 0, animateOpacity: true, scale: 1, blur: 0, threshold: 0.1, delay: 0, stagger: 0, trigger: 'scroll', ...options };
    if (!el || !el.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};

    const targets = o.stagger > 0 && el.children.length ? [...el.children] : [el];
    const self = targets[0] === el;
    const shift = o.distance * (o.reverse ? -1 : 1);
    const move = o.direction === 'horizontal' ? `translateX(${shift}px)` : `translateY(${shift}px)`;
    const from = { transform: `${move} scale(${o.scale})`, opacity: o.animateOpacity ? o.initialOpacity : 1 };
    const to = { transform: 'none', opacity: 1 };
    if (o.blur > 0) { from.filter = `blur(${o.blur}px)`; to.filter = 'blur(0px)'; }

    // Each animation waits, paused on its first frame (content hidden), until the content scrolls into view.
    // Nothing is left on the element afterwards, so its normal styles and hover effects are untouched.
    const animations = targets.map((t, i) => {
      const a = t.animate([from, to], { duration: o.duration * 1000, delay: (o.delay + i * o.stagger) * 1000, easing: o.ease, fill: 'backwards' });
      a.pause();
      return a;
    });
    const play = () => animations.forEach((a) => a.play());

    if (o.trigger === 'mount') { play(); return () => animations.forEach((a) => a.cancel()); }
    const item = { el, threshold: o.threshold, play, offset: self && o.direction !== 'horizontal' ? shift : 0 };
    pending.add(item);
    request();
    return () => { pending.delete(item); animations.forEach((a) => a.cancel()); };
  };
})();
