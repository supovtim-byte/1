{
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const mobile = matchMedia('(max-width: 600px)');

// Autoplay and manual input share one bounded position. Mouse press pauses;
// touch holds ease autoplay to zero over four seconds while drag stays responsive.
const care = document.querySelector('.home-care-window');
if (care) {
  const strip = care.querySelector('.home-care-strip');
  const speed = 55;
  let limit = 0;
  const initialPosition = () => strip.hasAttribute('data-care-expanded') || mobile.matches ? 0 : 218 * innerWidth / (innerWidth <= 1200 ? 1200 : 1920);
  let position = initialPosition();
  let rendered = 0;
  let direction = 1;
  let velocity = speed;
  let visible = false;
  let focused = false;
  let gesture = null;
  let frame = 0;
  let last = null;
  const sync = () => {
    const actual = Math.max(0, Math.min(limit, care.scrollLeft));
    if (Math.abs(actual - rendered) > .5) position = actual;
    rendered = actual;
  };
  const move = next => {
    position = Math.max(0, Math.min(limit, next));
    care.scrollLeft = position;
    rendered = care.scrollLeft;
    if (position >= limit) direction = -1;
    if (position <= 0) direction = 1;
  };
  const allowed = () => visible && !document.hidden && !reduced.matches && gesture?.type !== 'mouse' && limit > 0;
  const tick = time => {
    frame = 0;
    if (!allowed()) { last = null; return; }
    sync();
    const dt = last === null ? 0 : Math.min((time - last) / 1000, .05);
    last = time;
    const target = focused ? 0 : speed;
    if (gesture?.type === 'touch') {
      const t = Math.max(0, Math.min(1, (time - gesture.started) / 4000));
      velocity = gesture.initialVelocity * (1 - t * t * (3 - 2 * t));
    } else {
      velocity += (target - velocity) * (1 - Math.exp(-dt / .16));
      if (!target && velocity < .3) velocity = 0;
    }
    move(position + direction * velocity * dt);
    if (velocity || (!gesture && target)) frame = requestAnimationFrame(tick);
    else last = null;
  };
  const playback = () => {
    if (!allowed()) { cancelAnimationFrame(frame); frame = 0; last = null; }
    else if (!frame) { last = null; frame = requestAnimationFrame(tick); }
  };
  const resize = () => { limit = Math.max(0, care.scrollWidth - care.clientWidth); move(position); playback(); };
  new ResizeObserver(resize).observe(strip);
  new ResizeObserver(resize).observe(care);
  new IntersectionObserver(entries => { visible = entries[0].isIntersecting; playback(); }, {threshold:.1}).observe(care);
  document.addEventListener('visibilitychange', playback);
  reduced.addEventListener('change', playback);
  mobile.addEventListener('change', () => { position = initialPosition(); resize(); });
  care.addEventListener('scroll', sync, {passive:true});
  care.addEventListener('dragstart', event => event.preventDefault());
  care.addEventListener('focusin', () => { focused = care.matches(':focus-visible'); playback(); });
  care.addEventListener('focusout', () => { focused = false; playback(); });
  const start = (id, x, y, type) => {
    sync();
    focused = false;
    gesture = {id, x, y, lastX:x, type, started:performance.now(), initialVelocity:velocity, axis:null};
    if (type === 'mouse') velocity = 0;
    playback();
  };
  const drag = (id, x, y, prevent) => {
    if (!gesture || gesture.id !== id) return;
    const dx = x - gesture.x, dy = y - gesture.y;
    if (!gesture.axis && Math.max(Math.abs(dx), Math.abs(dy)) > 5) gesture.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    if (gesture.axis !== 'x') return;
    prevent();
    care.classList.add('is-dragging');
    sync();
    move(position - (x - gesture.lastX));
    gesture.lastX = x;
  };
  const end = id => {
    if (!gesture || gesture.id !== id) return;
    gesture = null;
    care.classList.remove('is-dragging');
    sync();
    playback();
  };
  care.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    start(event.pointerId, event.clientX, event.clientY, 'mouse');
    care.setPointerCapture(event.pointerId);
  });
  care.addEventListener('pointermove', event => { if (event.pointerType === 'mouse') drag(event.pointerId, event.clientX, event.clientY, () => event.preventDefault()); });
  for (const name of ['pointerup','pointercancel','lostpointercapture']) care.addEventListener(name, event => { if (event.pointerType === 'mouse') end(event.pointerId); });
  // Raw touch events keep the horizontal gesture out of browser Back navigation,
  // while leaving vertical page scrolling and pinch zoom available.
  care.addEventListener('touchstart', event => {
    if (event.touches.length !== 1) { if (gesture) end(gesture.id); return; }
    const t = event.touches[0]; start(t.identifier, t.clientX, t.clientY, 'touch');
  }, {passive:true});
  care.addEventListener('touchmove', event => {
    const t = [...event.touches].find(t => t.identifier === gesture?.id);
    if (t) drag(t.identifier, t.clientX, t.clientY, () => { if (event.cancelable) event.preventDefault(); });
  }, {passive:false});
  for (const name of ['touchend','touchcancel']) care.addEventListener(name, event => { for (const t of event.changedTouches) end(t.identifier); }, {passive:true});
  care.addEventListener('keydown', event => {
    sync();
    const destinations = {ArrowLeft:position - 80, ArrowRight:position + 80, Home:0, End:limit};
    if (!Object.hasOwn(destinations, event.key)) return;
    event.preventDefault(); focused = true; velocity = 0; move(destinations[event.key]);
  });
  resize();
}

// Change exactly one eligible stack per interval, in the configured order.
// A click or keyboard activation advances the chosen photo and restarts the clock.
const gallery = document.querySelector('[data-appointment-gallery]');
if (gallery) {
  const imageData = img => ({src:img.getAttribute('src'),alt:img.alt,width:img.width,height:img.height});
  const stacks = [...gallery.querySelectorAll('.appointment-stack')].map(node => ({node, index:0, images:[node.querySelector('img'), ...node.querySelector('template').content.querySelectorAll('img')].map(imageData)}));
  const sequence = gallery.dataset.sequence.split(',').map(Number).filter(i => stacks[i]?.images.length > 1);
  const interval = Number(gallery.dataset.interval);
  const formHasFocus = () => Boolean(document.activeElement?.closest('[data-booking-form]'));

  function enableGallery(root, items, order) {
    let cursor = 0, timer = 0, visible = false, busy = false;
    const canPlay = () => order.length && visible && !document.hidden && !reduced.matches && !formHasFocus();
    const schedule = () => {
      clearTimeout(timer);
      if (canPlay() && !busy) timer = setTimeout(() => change(items[order[cursor++ % order.length]]), interval);
    };
    const label = stack => stack.node.setAttribute('aria-label', stack.images[stack.index].alt + '. Следующая фотография');
    const change = async (stack, manual = false) => {
      if (busy || !stack || (!manual && !canPlay())) return;
      clearTimeout(timer);
      busy = true;
      const next = (stack.index + 1) % stack.images.length;
      const incoming = document.createElement('img');
      Object.assign(incoming, stack.images[next]);
      incoming.loading = 'eager';
      incoming.className = 'appointment-photo appointment-photo--incoming';
      try {
        await incoming.decode();
        if (!manual && !canPlay()) return;
        if (!reduced.matches) {
          stack.node.append(incoming);
          const animation = incoming.animate({opacity:[0,1]}, {duration:1500,easing:'ease-in-out',fill:'both'});
          await animation.finished;
        }
        const current = stack.node.querySelector('img:not(.appointment-photo--incoming)');
        current.src = incoming.src; current.alt = incoming.alt;
        stack.index = next;
        label(stack);
      } catch { /* Keep the current image if a newly added asset cannot load. */ }
      finally { incoming.remove(); busy = false; schedule(); }
    };
    items.forEach(stack => {
      if (stack.images.length < 2) return;
      stack.node.dataset.galleryControl = '';
      stack.node.setAttribute('role', 'button');
      stack.node.tabIndex = 0;
      label(stack);
      stack.node.addEventListener('click', () => change(stack, true));
      stack.node.addEventListener('keydown', event => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        if (!event.repeat) change(stack, true);
      });
    });
    new IntersectionObserver(entries => { visible = entries[0].isIntersecting; schedule(); }, {threshold:.1}).observe(root);
    document.addEventListener('visibilitychange', schedule);
    document.querySelectorAll('[data-booking-form]').forEach(form => {
      form.addEventListener('focusin', schedule);
      form.addEventListener('focusout', () => requestAnimationFrame(schedule));
    });
    reduced.addEventListener('change', schedule);
  }

  enableGallery(gallery, stacks, sequence);
  // Mid-width layout keeps its single square photograph and uses the same
  // supplied alternatives, without changing the composition.
  const tablet = document.querySelector('.home-appointment-tablet');
  if (tablet) {
    const images = [imageData(tablet.querySelector('img')), ...sequence.flatMap(i => stacks[i].images.slice(1))];
    enableGallery(tablet, [{node:tablet, index:0, images}], images.length > 1 ? [0] : []);
  }
}

// Start the hero video immediately; only show the photo if playback cannot work.
const video = document.querySelector('.hero-video');
if (video) {
  let visible = true;
  let failed = false;
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.preload = 'auto';
  const fallback = () => { failed = true; video.classList.add('is-failed'); video.classList.remove('is-playing'); video.pause(); };
  const showVideo = () => { if (!failed && !video.paused) { video.classList.remove('is-failed'); video.classList.add('is-playing'); } };
  const playback = () => {
    if (video.error || video.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) { fallback(); return; }
    if (visible && !failed && !document.hidden && !reduced.matches) video.play().then(showVideo).catch(() => video.classList.add('is-failed'));
    else video.pause();
    video.classList.toggle('is-failed', failed || reduced.matches);
  };
  video.addEventListener('playing', showVideo);
  video.addEventListener('error', fallback);
  video.querySelectorAll('source').forEach(source => source.addEventListener('error', fallback));
  video.autoplay = !reduced.matches;
  playback();
  // Observe the visible hero container, not a negatively stacked video layer.
  new IntersectionObserver(entries => { visible = entries[0].isIntersecting; playback(); }).observe(video.parentElement);
  document.addEventListener('visibilitychange', playback);
  document.addEventListener('touchstart', playback, {once:true,passive:true});
  reduced.addEventListener('change', playback);
}

// The mobile frame shows the first answer expanded; all desktop answers start
// closed. Subsequent interactions remain ordinary accessible details elements.
const firstAnswer = document.querySelector('.faq-list-mobile details');
if (firstAnswer && mobile.matches) firstAnswer.open = true;

const paragraphs = document.querySelectorAll('.review-card > p');
const fit = paragraph => {
  const height = parseFloat(getComputedStyle(paragraph).lineHeight);
  const text = paragraph.querySelector('.home-review-text');
  if (text && height > 0) text.style.webkitLineClamp = String(Math.max(1, Math.floor((paragraph.clientHeight + 1) / height)));
};
const observer = new ResizeObserver(entries => entries.forEach(({target}) => fit(target)));
paragraphs.forEach(p => observer.observe(p));
document.fonts.ready.then(() => paragraphs.forEach(fit));

// Reveal visible cards one by one; keep horizontal scrolling and hover independent.
function enableHomeSectionReveals() {
  if (reduced.matches || !('IntersectionObserver' in window)) return;
  const strip = document.querySelector('.home-care-window');
  const services = document.querySelector('#services');
  const list = services?.querySelector('.service-list');
  const sections = [
    {target:strip, parts:[...(strip?.querySelectorAll('.home-care-card') || [])].map(node => ({node, direction:'up', clip:strip}))},
    {target:services, parts:[
      {node:services?.querySelector('.service-media'), direction:'left'},
      {node:services?.querySelector('.service-content h2'), direction:'right'},
      ...[...(list?.querySelectorAll('li') || [])].map(node => ({node, direction:'right', clip:list})),
      {node:services?.querySelector('.service-more'), direction:'right'}
    ].filter(part => part.node)}
  ];
  // Deck headers, horizontally clipped cards and footers reveal independently
  // so a slow reader does not miss the card entrances before reaching them.
  const part = (node, direction='up', clip) => ({node, direction, clip});
  const group = (target, parts) => sections.push({target, parts:parts.filter(item => item.node)});
  for (const [id, trackSelector, cardSelector] of [
    ['#doctors', '.doctor-track', '.doctor-card']
  ]) {
    const deck = document.querySelector(id);
    if (!deck) continue;
    const heading = deck.querySelector('.section-heading');
    group(heading, [
      part(heading?.querySelector('h2')),
      part(heading?.querySelector('.carousel-controls'))
    ]);
    const track = deck.querySelector(trackSelector);
    group(track, [...(track?.querySelectorAll(cardSelector) || [])].map(node => part(node, 'up', track)));
    const footer = deck.querySelector('.home-deck-footer');
    group(footer, [part(footer)]);
  }
  const technologyTrack = document.querySelector('.next-about-page .clinic-tech');
  if (technologyTrack) {
    const heading = technologyTrack.closest('.clinic-deck').querySelector('.section-heading');
    group(heading, [part(heading.querySelector('h2'), 'right'), part(heading.querySelector('.carousel-controls'), 'right')]);
    group(technologyTrack, [...technologyTrack.children].map(node => part(node, 'right', technologyTrack)));
  }
  const clinicGallery = document.querySelector('.next-about-page .clinic-gallery');
  if (clinicGallery) {
    group(clinicGallery, [...clinicGallery.children].map(node => part(node, 'up', clinicGallery)));
  }
  const appointment = document.querySelector('#appointment');
  if (appointment) {
    const gallery = appointment.querySelector('.appointment-gallery');
    group(gallery, [...(gallery?.querySelectorAll('.appointment-stack') || [])].map(node => part(node)));
    const tabletPhoto = appointment.querySelector('.home-appointment-tablet');
    group(tabletPhoto, [part(tabletPhoto, 'right')]);
  }
  const pending = new Map();
  const active = new Set();
  const clear = node => {
    delete node.dataset.homeRevealState;
    node.style.removeProperty('--home-reveal-delay');
    active.delete(node);
  };
  const inHorizontalView = ({node, clip}) => {
    if (!node.getClientRects().length) return false;
    if (!clip) return true;
    const bounds = node.getBoundingClientRect(), windowBounds = clip.getBoundingClientRect();
    return bounds.right > windowBounds.left && bounds.left < windowBounds.right;
  };
  const reveal = (target, animate) => {
    const parts = pending.get(target);
    if (!parts) return;
    pending.delete(target);
    entranceObserver.unobserve(target);
    let order = 0;
    for (const part of parts) {
      const {node} = part;
      // Hidden or horizontally offscreen cards need no delayed entrance.
      if (!animate || !inHorizontalView(part)) { clear(node); continue; }
      const delay = order++ * 120;
      node.style.setProperty('--home-reveal-delay', delay + 'ms');
      if (node === list?.firstElementChild) list.style.setProperty('--home-reveal-highlight-delay', delay + 'ms');
      active.add(node);
      node.dataset.homeRevealState = 'shown';
      const finish = event => {
        if (event.target !== node || event.animationName !== 'next-section-in') return;
        clear(node);
        node.removeEventListener('animationend', finish);
        node.removeEventListener('animationcancel', finish);
      };
      node.addEventListener('animationend', finish);
      node.addEventListener('animationcancel', finish);
    }
  };
  const entranceObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting && entry.intersectionRatio >= .15) reveal(entry.target, !reduced.matches);
    }
  }, {threshold:.15, rootMargin:'0px 0px -8% 0px'});
  for (const {target, parts} of sections) {
    if (!target || !parts.length) continue;
    for (const {node, direction} of parts) {
      node.dataset.homeReveal = direction;
      node.dataset.homeRevealState = 'pending';
    }
    pending.set(target, parts);
    target.addEventListener('focusin', () => {
      reveal(target, false);
      for (const {node} of parts) if (active.has(node)) clear(node);
    });
    entranceObserver.observe(target);
  }
  reduced.addEventListener('change', () => {
    if (!reduced.matches) return;
    for (const target of pending.keys()) reveal(target, false);
    for (const node of active) clear(node);
  });
}
enableHomeSectionReveals();
}
