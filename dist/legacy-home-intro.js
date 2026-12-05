// Generated from the second version's bounded photo strip and video controller.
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
  let position = mobile.matches ? 0 : 218 * innerWidth / 1920;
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
  mobile.addEventListener('change', () => { position = mobile.matches ? 0 : 218 * innerWidth / 1920; resize(); });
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


// Start the hero video immediately; only show the photo if playback cannot work.
const video = document.querySelector('.legacy-hero-video');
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


}
