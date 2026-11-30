// Native details remain usable without JS. Only opted-in panels are animated.
(() => {
  if (!Element.prototype.animate) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const panels = [...document.querySelectorAll('[data-smooth-disclosure]')].map(details => {
    const summary = details.querySelector('summary');
    const group = details.getAttribute('name');
    // Coordinate named groups ourselves so closing siblings can also animate.
    details.removeAttribute('name');
    let animation;
    let expanded = details.open;
    function setOpen(open) {
      expanded = open;
      const from = details.getBoundingClientRect().height;
      animation?.cancel();
      animation = null;
      if (reduced.matches) { details.open = open; return; }
      details.open = true;
      const to = open ? details.getBoundingClientRect().height : summary.getBoundingClientRect().height;
      const current = details.animate([
        { height: `${from}px`, overflow: 'hidden' },
        { height: `${to}px`, overflow: 'hidden' },
      ], { duration: 320, easing: 'cubic-bezier(.25, .1, .25, 1)' });
      animation = current;
      current.onfinish = () => {
        if (animation !== current) return;
        details.open = expanded;
        current.cancel();
        animation = null;
      };
    }
    summary.addEventListener('click', event => {
      if (event.target.closest('a, button, input')) return;
      event.preventDefault();
      if (!expanded && group) panels.forEach(panel => {
        if (panel.details !== details && panel.group === group) panel.close();
      });
      setOpen(!expanded);
    });
    return { details, group, close() { if (expanded) setOpen(false); } };
  });
})();
