// Isolated next-version interactions adapted from site.js.
{
// Keep mobile hero images stable when browser chrome changes the viewport.
document.documentElement.style.setProperty("--initial-viewport-height", window.innerHeight + "px");

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const mobileLayout = window.matchMedia("(max-width: 600px)");
const clinicPhone = "+7 931 399 05 80";
const header = document.querySelector(".site-header");
const accessibilityDesktop = window.matchMedia("(min-width: 601px)");
const accessibilityToolbar = document.createElement("aside");
accessibilityToolbar.className = "accessibility-toolbar";
accessibilityToolbar.hidden = true;
accessibilityToolbar.setAttribute("aria-label", "Настройки версии для слабовидящих");
accessibilityToolbar.innerHTML = `
  <span class="accessibility-toolbar-title">Для слабовидящих</span>
  <label>Текст
    <select data-accessibility-font aria-label="Размер текста">
      <option value="normal">Обычный</option>
      <option value="large">Крупный</option>
      <option value="extra">Очень крупный</option>
    </select>
  </label>
  <label>Цвет
    <select data-accessibility-theme aria-label="Цветовая схема">
      <option value="light">Чёрный на белом</option>
      <option value="dark">Белый на чёрном</option>
    </select>
  </label>
  <button type="button" data-accessibility-images aria-pressed="true">Изображения: включены</button>
  <button class="accessibility-exit" type="button" data-accessibility-exit>Обычная версия</button>
`;
header.before(accessibilityToolbar);

const compactMenu = header.querySelector("#compact-menu-panel");
for (const link of header.querySelectorAll(".primary-links a, #more-panel .more-links > a")) {
  compactMenu.append(link.cloneNode(true));
}

compactMenu.append(header.querySelector(".menu-tools").cloneNode(true));

const popovers = [...document.querySelectorAll("[data-popover]")].map(element => ({
  element,
  trigger: element.querySelector(".popover-trigger"),
  panel: element.querySelector(".popover-panel")
}));
const tabletHeader = window.matchMedia("(600px < width <= 1200px)");
const opensMenuDrawer = element => tabletHeader.matches && header.contains(element) && !element.classList.contains("phone-popover");
let openPopover = null;
let pinned = false;
let popoverTimer;

function closePopover() {
  clearTimeout(popoverTimer);
  if (!openPopover) return;
  openPopover.trigger.setAttribute("aria-expanded", "false");
  openPopover.element.classList.remove("is-open");
  openPopover.panel.inert = true;
  openPopover = null;
  pinned = false;
}

function showPopover(popover, pin = false) {
  if (openPopover !== popover) closePopover();
  clearTimeout(popoverTimer);
  openPopover = popover;
  pinned = pin || pinned;
  popover.trigger.setAttribute("aria-expanded", "true");
  popover.element.classList.add("is-open");
  popover.panel.inert = false;
}

function syncTabletMenuControls() {
  for (const {element, trigger} of popovers) {
    trigger.dataset.popoverControls ||= trigger.getAttribute('aria-controls');
    trigger.setAttribute('aria-controls', opensMenuDrawer(element) ? 'mobile-navigation' : trigger.dataset.popoverControls);
  }
}
tabletHeader.addEventListener('change', () => { closePopover(); syncTabletMenuControls(); });
syncTabletMenuControls();

for (const popover of popovers) {
  const { element, trigger } = popover;
  element.addEventListener("pointerenter", event => {
    if (!opensMenuDrawer(element) && event.pointerType !== "touch") showPopover(popover);
  });
  element.addEventListener("pointerleave", () => {
    if (openPopover !== popover || pinned) return;
    if (element.contains(document.activeElement) && document.activeElement.matches(":focus-visible")) return;
    popoverTimer = setTimeout(closePopover, 110);
  });
  trigger.addEventListener("focus", () => {
    if (!opensMenuDrawer(element) && trigger.matches(":focus-visible")) showPopover(popover);
  });
  element.addEventListener("focusout", event => {
    if (openPopover === popover && !element.contains(event.relatedTarget) && !element.matches(":hover")) closePopover();
  });
  trigger.addEventListener("click", () => {
    if (opensMenuDrawer(element)) {
      closePopover();
      trigger.setAttribute("aria-expanded", "true");
      openDrawer(mobileMenu, trigger);
      return;
    }
    if (openPopover === popover && pinned) closePopover();
    else showPopover(popover, true);
  });
  popover.panel.addEventListener("click", event => {
    if (event.target.closest("a")) closePopover();
  });
}

document.querySelector('#mobile-navigation')?.addEventListener('close', () => {
  popovers.filter(p => header.contains(p.element) && !p.element.classList.contains('phone-popover')).forEach(p => p.trigger.setAttribute('aria-expanded', 'false'));
});

document.addEventListener("pointerdown", event => {
  if (openPopover && !openPopover.element.contains(event.target)) closePopover();
});
document.addEventListener("keydown", event => {
  if (event.key !== "Escape" || !openPopover) return;
  const { element, trigger } = openPopover;
  if (element.contains(document.activeElement)) trigger.focus({ preventScroll: true });
  closePopover();
});

const copyNumber = document.querySelector("[data-copy-phone]");
const copyStatus = document.querySelector("[data-copy-status]");
let copyTimer;
copyNumber.addEventListener("click", async () => {
  const phone = copyNumber.closest(".phone-popover")?.querySelector(".phone-label")?.textContent.trim() || clinicPhone;
  let copied = false;
  try {
    if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
    await navigator.clipboard.writeText(phone);
    copied = true;
  } catch {
    const field = document.createElement("textarea");
    field.value = phone;
    field.readOnly = true;
    field.style.cssText = "position:fixed;top:0;left:0;opacity:0;pointer-events:none";
    copyNumber.after(field);
    try {
      field.focus({ preventScroll: true });
      field.select();
      field.setSelectionRange(0, field.value.length);
      copied = document.execCommand("copy");
    } catch { /* Clipboard access can be blocked by the browser. */ }
    finally {
      field.remove();
      copyNumber.focus({ preventScroll: true });
    }
  }
  clearTimeout(copyTimer);
  copyNumber.toggleAttribute("data-copied", copied);
  copyNumber.setAttribute("aria-label", copied ? "Номер скопирован" : "Не удалось скопировать номер");
  copyStatus.textContent = copied ? "Номер скопирован" : "Не удалось скопировать номер: " + phone;
  copyTimer = setTimeout(() => {
    copyNumber.removeAttribute("data-copied");
    copyNumber.setAttribute("aria-label", "Скопировать номер");
    copyStatus.textContent = "";
  }, 1800);
});

let previousY = Math.max(0, window.scrollY);
let headerHeight = header.offsetHeight;
let directionY = previousY;
const headerScrollThreshold = 25;

function resetHeaderPosition(y) {
  header.classList.remove("is-pinned", "is-scroll-hidden", "is-scroll-animated");
  header.inert = false;
  directionY = y;
}

function positionHeader() {
  const y = Math.max(0, window.scrollY);
  if (mobileLayout.matches) {
    resetHeaderPosition(y);
    previousY = y;
    return;
  }

  const keyboardInHeader = header.contains(document.activeElement) && document.activeElement.matches(":focus-visible");
  // Let the original header scroll away naturally on the first screen.
  if (!header.classList.contains("is-pinned") && y >= headerHeight && headerHeight > 0 && !keyboardInHeader) {
    header.classList.add("is-pinned", "is-scroll-hidden");
    directionY = Math.max(y, previousY);
    // Establish the hidden position before enabling transitions: no initial flash.
    header.getBoundingClientRect();
    header.classList.add("is-scroll-animated");
  }

  if (header.classList.contains("is-pinned")) {
    const hidden = header.classList.contains("is-scroll-hidden");
    if (hidden) {
      directionY = Math.max(directionY, y);
      if (y === 0 || keyboardInHeader || directionY - y >= headerScrollThreshold) {
        header.classList.remove("is-scroll-hidden");
        directionY = y;
      }
    } else {
      directionY = Math.min(directionY, y);
      if (!keyboardInHeader && y - directionY >= headerScrollThreshold) {
        header.classList.add("is-scroll-hidden");
        directionY = y;
      }
    }
    header.inert = header.classList.contains("is-scroll-hidden") && !keyboardInHeader;
    // At the document top the fixed and original positions coincide.
    // Wait for any in-flight reveal before returning to the natural position.
    if (y === 0 && !header.getAnimations().some(animation => animation.playState === "running")) {
      resetHeaderPosition(y);
    }
  }

  if (y > previousY && !keyboardInHeader && openPopover && header.contains(openPopover.element)) {
    closePopover();
  }

  previousY = y;
}

header.addEventListener("transitionend", event => {
  if (event.target === header && event.propertyName === "opacity" && window.scrollY <= 0 && !header.classList.contains("is-scroll-hidden")) {
    resetHeaderPosition(0);
  }
});
window.addEventListener("scroll", positionHeader, { passive: true });
new ResizeObserver(() => {
  headerHeight = header.offsetHeight;
  positionHeader();
}).observe(header);
mobileLayout.addEventListener("change", positionHeader);
positionHeader();

const serviceList = document.querySelector(".service-list");
const serviceOptions = [...(serviceList?.querySelectorAll("[data-service]") ?? [])];
serviceList?.style.setProperty("--service-count", serviceOptions.length);
const serviceImages = [...document.querySelectorAll("[data-service-image]")];
function showService(id) {
  const activeIndex = serviceOptions.findIndex(option => option.dataset.service === id);
  if (activeIndex < 0) return;
  serviceList.style.setProperty("--service-index", activeIndex);
  serviceOptions.forEach((option, index) => option.classList.toggle("is-current", index === activeIndex));
  serviceImages.forEach(photo => photo.classList.toggle("is-current", photo.dataset.serviceImage === id));
}

serviceOptions.forEach(option => {
  const id = option.dataset.service;
  option.addEventListener("pointerenter", event => {
    if (!mobileLayout.matches && event.pointerType !== "touch") showService(id);
  });
  option.addEventListener("focus", () => showService(id));
  option.addEventListener("click", () => showService(id));
});

document.querySelectorAll("[data-show-service]").forEach(link => {
  link.addEventListener("click", () => showService(link.dataset.showService));
});

function enableCarousel(section) {
  const track = section.querySelector(".carousel");
  const freeMouseDrag = section.hasAttribute("data-free-mouse-drag");
  const previous = section.querySelector("[data-prev]");
  const next = section.querySelector("[data-next]");
  const cards = [...track.children];
  const controls = section.querySelector(".carousel-controls");
  let gesture = null;
  let lastDragEnd = -Infinity;
  let glideFrame = 0;

  function refreshButtons() {
    const overflowing = track.scrollWidth - track.clientWidth > 2;
    if (controls) controls.hidden = !overflowing;
    previous.disabled = track.scrollLeft < 2;
    next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
  }

  function stopGlide() {
    cancelAnimationFrame(glideFrame);
    glideFrame = 0;
  }

  function step(direction) {
    stopGlide();
    const viewport = track.getBoundingClientRect();
    const start = viewport.left + Number.parseFloat(getComputedStyle(track).paddingInlineStart);
    const boxes = cards.map(card => card.getBoundingClientRect());
    let target;
    if (direction > 0) {
      target = boxes.find(box => box.left > start + 1 && box.right > viewport.right + 1);
    } else {
      const preceding = boxes.filter(box => box.left < start - 1);
      const last = preceding.at(-1);
      if (last) {
        const earliestLeft = last.right - (viewport.right - start);
        target = preceding.find(box => box.left >= earliestLeft - 1) ?? last;
      }
    }
    // A little trailing padding can overflow even when the last card is visible.
    const edge = direction > 0 ? track.scrollWidth - track.clientWidth : 0;
    track.scrollTo({
      left: target ? track.scrollLeft + target.left - start : edge,
      behavior: reduceMotion.matches ? "instant" : "smooth"
    });
  }

  function coastAfterDrag(samples, releasedAt) {
    const first = samples.find(sample => sample.time >= releasedAt - 100);
    const last = samples.at(-1);
    if (!first || first === last || releasedAt - last.time > 55 || reduceMotion.matches) return;

    const speed = (last.left - first.left) / Math.max(16, releasedAt - first.time);
    if (Math.abs(speed) < 0.45) return;

    const start = track.scrollLeft;
    const limit = track.scrollWidth - track.clientWidth;
    const travel = Math.max(-120, Math.min(120, speed * 75));
    const end = Math.max(0, Math.min(limit, start + travel));
    if (Math.abs(end - start) < 2) return;

    const startedAt = performance.now();
    function animate(now) {
      const progress = Math.min(1, (now - startedAt) / 220);
      track.scrollLeft = start + (end - start) * (1 - (1 - progress) ** 3);
      glideFrame = progress < 1 ? requestAnimationFrame(animate) : 0;
    }
    glideFrame = requestAnimationFrame(animate);
  }

  previous.addEventListener("click", () => step(-1));
  next.addEventListener("click", () => step(1));
  track.addEventListener("scroll", refreshButtons, { passive: true });
  const resize = new ResizeObserver(refreshButtons);
  resize.observe(track);
  cards.forEach(card => resize.observe(card));
  refreshButtons();

  track.addEventListener("keydown", event => {
    if (event.target !== track) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      step(event.key === "ArrowLeft" ? -1 : 1);
    }
  });

  track.addEventListener("dragstart", event => event.preventDefault());
  track.addEventListener("wheel", stopGlide, { passive: true });
  track.addEventListener("pointerdown", event => {
    stopGlide();
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    if (freeMouseDrag && track.scrollWidth <= track.clientWidth) return;
    const start = track.scrollLeft;
    gesture = {
      id: event.pointerId,
      x: event.clientX,
      start,
      dragging: false,
      samples: [{ time: event.timeStamp, left: start }]
    };
    lastDragEnd = -Infinity;
  });
  track.addEventListener("pointermove", event => {
    if (gesture?.id !== event.pointerId || !event.buttons) return;
    const distance = event.clientX - gesture.x;
    if (!gesture.dragging) {
      if (Math.abs(distance) < 6) return;
      gesture.dragging = true;
      track.classList.add("is-dragging");
      track.setPointerCapture(event.pointerId);
      // Keep the release position between cards after a manual mouse drag.
      if (freeMouseDrag) track.style.scrollSnapType = "none";
    }
    if (freeMouseDrag) {
      track.scrollTo({ left: gesture.start - distance, behavior: "instant" });
      return;
    }
    track.scrollLeft = gesture.start - distance;
    gesture.samples = gesture.samples.filter(sample => sample.time >= event.timeStamp - 100);
    gesture.samples.push({ time: event.timeStamp, left: track.scrollLeft });
  });

  function finishDrag(event) {
    if (gesture?.id !== event.pointerId) return;
    if (gesture.dragging) {
      lastDragEnd = performance.now();
      track.classList.remove("is-dragging");
      if (!freeMouseDrag && event.type === "pointerup") coastAfterDrag(gesture.samples, event.timeStamp);
    }
    gesture = null;
  }

  document.addEventListener("pointerup", finishDrag);
  track.addEventListener("pointercancel", finishDrag);
  track.addEventListener("lostpointercapture", finishDrag);
  track.addEventListener("click", event => {
    if (event.detail && performance.now() - lastDragEnd < 120) {
      event.preventDefault();
      event.stopPropagation();
    }
  }, true);
}

document.querySelectorAll("[data-carousel]").forEach(enableCarousel);

const disclosures = [...document.querySelectorAll(".faq details, .next-routes details")];
const disclosureTransitions = new WeakMap();

function stopDisclosureTransition(details) {
  disclosureTransitions.get(details)?.animation.cancel();
  disclosureTransitions.delete(details);
}

function resizeDisclosure(details, from, to, closing = false) {
  if (Math.abs(from - to) < 1) {
    if (closing) details.open = false;
    return;
  }
  const animation = details.animate({ height: [from + "px", to + "px"] }, {
    duration: 230,
    easing: "cubic-bezier(.2, .75, .25, 1)",
    fill: "forwards"
  });
  disclosureTransitions.set(details, { animation, closing });
  animation.onfinish = () => {
    if (disclosureTransitions.get(details)?.animation !== animation) return;
    if (closing) details.open = false;
    stopDisclosureTransition(details);
  };
}

for (const details of disclosures) {
  const summary = details.querySelector("summary");
  const group = details.getAttribute("name");
  const openPeer = () => group && disclosures.find(other => other !== details && other.open && other.getAttribute("name") === group);

  summary.addEventListener("click", event => {
    if (reduceMotion.matches || !details.animate) return;
    event.preventDefault();
    const from = details.getBoundingClientRect().height;
    const opening = !details.open || disclosureTransitions.get(details)?.closing;
    stopDisclosureTransition(details);
    if (!opening) {
      resizeDisclosure(details, from, summary.getBoundingClientRect().height, true);
      return;
    }

    const previous = openPeer();
    if (previous) {
      const previousHeight = previous.getBoundingClientRect().height;
      stopDisclosureTransition(previous);
      previous.open = false;
      resizeDisclosure(previous, previousHeight, previous.getBoundingClientRect().height);
    }
    details.open = true;
    resizeDisclosure(details, from, details.getBoundingClientRect().height);
  });

  if (group && !("name" in HTMLDetailsElement.prototype)) {
    details.addEventListener("toggle", () => {
      if (!details.open) return;
      const previous = openPeer();
      if (previous) previous.open = false;
    });
  }
}

// Shared drawer lifecycle: one panel, one scroll area, native focus containment.
const drawerStates = new WeakMap();
function openDrawer(dialog, opener = null) {
  let focusTarget = opener || dialog.getRootNode().activeElement || document.activeElement;
  const previous = document.querySelector('.drawer[open]');
  if (previous?.contains(focusTarget)) focusTarget = drawerStates.get(previous)?.opener || focusTarget;
  for (const other of document.querySelectorAll('.drawer[open]')) if (other !== dialog) other.close();
  const state = drawerStates.get(dialog);
  state.version++;
  state.opener = focusTarget;
  state.animation?.cancel();
  state.panel.style.removeProperty('transform');
  dialog.classList.remove('is-closing', 'is-dragging', 'is-settled');
  if (!dialog.open) dialog.showModal();
  dialog.querySelector('.drawer-body').scrollTop = 0;
}
async function closeDrawer(dialog) {
  if (!dialog.open || dialog.classList.contains('is-closing')) return;
  const state = drawerStates.get(dialog);
  const version = ++state.version;
  dialog.classList.add('is-closing');
  if (!reduceMotion.matches) {
    const transform = getComputedStyle(state.panel).transform;
    state.animation = state.panel.animate([
      {transform: transform === 'none' ? 'translateX(0)' : transform},
      {transform: 'translateX(calc(100% + 40px))'}
    ], {duration: 420, easing: getComputedStyle(dialog).getPropertyValue('--drawer-ease').trim() || 'ease-in-out', fill: 'forwards'});
    await state.animation.finished.catch(() => {});
  }
  if (version === state.version) dialog.close();
}
function enableDrawer(dialog) {
  const panel = dialog.querySelector('.drawer-panel');
  const state = {panel, version: 0, gesture: null, backdrop: false, lastSwipe: -Infinity};
  drawerStates.set(dialog, state);
  panel.addEventListener('animationend', event => {
    if (event.animationName === 'next-drawer-in') dialog.classList.add('is-settled');
  });
  dialog.querySelectorAll('[data-drawer-close]').forEach(button => button.addEventListener('click', () => closeDrawer(dialog)));
  dialog.addEventListener('cancel', event => { event.preventDefault(); closeDrawer(dialog); });
  dialog.addEventListener('keydown', event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeDrawer(dialog); } });
  dialog.addEventListener('close', () => {
    state.version++;
    state.animation?.cancel();
    state.gesture = null;
    panel.style.removeProperty('transform');
    dialog.classList.remove('is-closing', 'is-dragging', 'is-settled');
    const opener = state.opener;
    if (!document.querySelector('.drawer[open]') && opener?.isConnected) {
      const target = opener.closest('[inert]') ? opener.closest('[data-popover]')?.querySelector('.popover-trigger') : opener;
      target?.focus({preventScroll:true});
    }
  });
  dialog.addEventListener('click', event => {
    if (performance.now() - state.lastSwipe < 300) { event.preventDefault(); return; }
    if (event.target === dialog && state.backdrop) closeDrawer(dialog);
  });
  const startGesture = (id, x, y, target, capture = null) => {
    if (!panel.contains(target) || target.closest('input, textarea, select, button, a')) return;
    state.gesture = {id, x, y, capture, time: performance.now(), active: false};
  };
  const moveGesture = (id, x, y, preventDefault) => {
    const gesture = state.gesture;
    if (!gesture || gesture.id !== id) return;
    const dx = x - gesture.x;
    const dy = Math.abs(y - gesture.y);
    if (!gesture.active) {
      if (dy > 10 && dy >= Math.abs(dx)) { state.gesture = null; return; }
      if (dx < 10 || dx < dy * 1.2) return;
      gesture.active = true;
      dialog.classList.add('is-dragging', 'is-settled');
      gesture.capture?.();
    }
    preventDefault();
    panel.style.transform = `translateX(${Math.max(0, dx)}px)`;
  };
  const finishGesture = (id, x, released) => {
    const gesture = state.gesture;
    if (!gesture || gesture.id !== id) return;
    state.gesture = null;
    if (!gesture.active) return;
    state.lastSwipe = performance.now();
    const distance = Math.max(0, x - gesture.x);
    const velocity = distance / Math.max(1, performance.now() - gesture.time);
    const dismiss = released && (distance >= Math.min(120, panel.clientWidth * .25) || (distance > 30 && velocity > .5));
    dialog.classList.remove('is-dragging');
    if (gesture.capture && panel.hasPointerCapture(id)) panel.releasePointerCapture(id);
    if (dismiss) closeDrawer(dialog);
    else {
      if (!reduceMotion.matches) panel.animate([{transform: panel.style.transform}, {transform: 'translateX(0)'}], {duration: 200, easing: 'ease-out'});
      panel.style.removeProperty('transform');
    }
  };
  dialog.addEventListener('pointerdown', event => {
    state.backdrop = event.target === dialog;
    if (event.pointerType === 'touch' || !event.isPrimary || event.button !== 0) return;
    startGesture(event.pointerId, event.clientX, event.clientY, event.target, () => panel.setPointerCapture(event.pointerId));
  });
  dialog.addEventListener('pointermove', event => {
    if (event.pointerType !== 'touch') moveGesture(event.pointerId, event.clientX, event.clientY, () => { if (event.cancelable) event.preventDefault(); });
  }, {passive: false});
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) dialog.addEventListener(type, event => {
    if (event.pointerType !== 'touch') finishGesture(event.pointerId, event.clientX, type === 'pointerup');
  });
  // Reuse the mobile-menu touch approach: explicitly cancel horizontal defaults
  // so a right swipe cannot trigger the browser's Back gesture.
  let touchOrigin = null;
  dialog.addEventListener('touchstart', event => {
    const touch = event.touches.length === 1 ? event.touches[0] : null;
    touchOrigin = touch && panel.contains(event.target) ? {x: touch.clientX, y: touch.clientY} : null;
    if (touch) startGesture(touch.identifier, touch.clientX, touch.clientY, event.target);
  }, {passive: true});
  dialog.addEventListener('touchmove', event => {
    if (!touchOrigin || event.touches.length !== 1) return;
    const touch = event.touches[0];
    const prevent = () => { if (event.cancelable) event.preventDefault(); };
    if (Math.abs(touch.clientX - touchOrigin.x) > 8 && Math.abs(touch.clientX - touchOrigin.x) > Math.abs(touch.clientY - touchOrigin.y)) prevent();
    moveGesture(touch.identifier, touch.clientX, touch.clientY, prevent);
  }, {passive: false});
  for (const type of ['touchend', 'touchcancel']) dialog.addEventListener(type, event => {
    const touch = event.changedTouches[0];
    if (touch) finishGesture(touch.identifier, touch.clientX, type === 'touchend');
    touchOrigin = null;
  }, {passive: true});
}
document.querySelectorAll('.drawer').forEach(enableDrawer);

const mobileMenu = document.querySelector('#mobile-navigation');
const bookingDialog = document.querySelector('#booking-dialog');
const appointmentDialog = document.querySelector('#appointment-dialog');
document.querySelectorAll('[data-book]').forEach(link => link.addEventListener('click', event => {
  event.preventDefault();
  closePopover();
  const selection = bookingDialog.querySelector('.appointment-selection');
  selection.hidden = !link.dataset.book;
  selection.textContent = link.dataset.book ? 'Вы выбрали: ' + link.dataset.book : '';
  openDrawer(bookingDialog, link);
}));

// Quality survey: the static preview never claims to send patient feedback.
const qualityDialog = document.querySelector('#quality-dialog');
if (qualityDialog) {
  const qualityForm = qualityDialog.querySelector('form');
  const qualityStatus = qualityForm.querySelector('[role="status"]');
  function showQuality(opener) {
    openDrawer(qualityDialog, opener);
    qualityDialog.querySelector('h2').focus({preventScroll:true});
  }
  document.querySelectorAll('[data-quality-open]').forEach(link => link.addEventListener('click', event => {
    event.preventDefault();
    showQuality(link);
  }));
  qualityForm.addEventListener('change', () => {
    qualityStatus.hidden = true;
    qualityStatus.textContent = '';
  });
  qualityForm.addEventListener('submit', event => {
    event.preventDefault();
    if (!qualityForm.reportValidity()) return;
    qualityStatus.hidden = false;
    qualityStatus.textContent = 'Все пять оценок заполнены. Ответы не отправлены: приём анкет пока не подключён.';
  });
  if (location.hash === '#quality-dialog') showQuality(document.querySelector('[data-quality-open]'));
}

// The inline form and drawer form share the same mask and validation.
function parsePhone(raw) {
  let digits = raw.replace(/\D/g, '');
  if (raw.trimStart().startsWith('+7') || (digits.length >= 11 && /^[78]/.test(digits))) digits = digits.slice(1);
  // Pasting a complete national number after the automatically inserted +7
  // can temporarily produce two country/trunk prefixes.
  if (!document.documentElement.classList.contains('metelitsa-next') && digits.length > 10 && /^[78]/.test(digits)) digits = digits.slice(1);
  return digits;
}
function formatPhone(digits) {
  const n = digits.slice(0, 10);
  return n ? '+7 ' + [n.slice(0, 3), n.slice(3, 6), n.slice(6, 8), n.slice(8, 10)].filter(Boolean).join(' ') : '';
}
for (const form of document.querySelectorAll('[data-booking-form]')) {
  const phone = form.querySelector('[name="phone"]');
  const consent = form.querySelector('[name="consent"]');
  const field = phone.closest('.phone-field');
  const prefix = form.querySelector('[data-mask-prefix]');
  const tail = form.querySelector('[data-mask-tail]');
  const phoneError = form.querySelector(`#${phone.id}-error`);
  const consentError = form.querySelector(`#${consent.id}-error`);
  const complete = () => /^\+7 \d{3} \d{3} \d{2} \d{2}$/.test(phone.value);
  const update = () => {
    prefix.textContent = phone.value || phone.placeholder;
    tail.textContent = phone.value ? phone.placeholder.slice(phone.value.length) : '';
    field.classList.toggle('has-value', !!phone.value);
    // Keep the white button clickable so it can explain the missing field.
    form.querySelector('[type="submit"]').setAttribute('data-incomplete', String(!complete()));
    if (complete()) { phoneError.hidden = true; phone.removeAttribute('aria-invalid'); }
    if (consent.checked) { consentError.hidden = true; consent.removeAttribute('aria-invalid'); }
  };
  phone.addEventListener('focus', () => { if (!phone.value) phone.value = '+7 '; update(); });
  phone.addEventListener('blur', () => { if (parsePhone(phone.value).length === 0) phone.value = ''; update(); });
  // Metelitsa 2: never discard an existing digit when the number is full.
  if (document.documentElement.classList.contains('metelitsa-next')) {
    phone.addEventListener('beforeinput', event => {
      if (event.inputType === 'insertText' && /\d/.test(event.data || '') &&
          complete() && phone.selectionStart === phone.selectionEnd) event.preventDefault();
    });
    phone.addEventListener('paste', event => {
      const pasted = event.clipboardData?.getData('text') || '';
      const digits = pasted.replace(/\D/g, '');
      // A complete pasted number replaces the field, including its auto-inserted +7.
      if (digits.length !== 10 && !(digits.length === 11 && /^[78]/.test(digits))) return;
      event.preventDefault();
      phone.value = formatPhone(digits.length === 11 ? digits.slice(1) : digits);
      phone.dispatchEvent(new Event('input', { bubbles: true }));
    });
  }
  phone.addEventListener('input', () => {
    const raw = phone.value;
    const caret = phone.selectionStart;
    const digitsBeforeCaret = parsePhone(raw.slice(0, caret)).length;
    phone.value = formatPhone(parsePhone(raw));
    if (caret < raw.length && phone.value) {
      const position = formatPhone(parsePhone(raw).slice(0, digitsBeforeCaret)).length;
      phone.setSelectionRange(Math.max(3, position), Math.max(3, position));
    }
    phoneError.hidden = true;
    phone.removeAttribute('aria-invalid');
    update();
  });
  form.addEventListener('change', update);
  window.addEventListener('pageshow', update);
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!complete()) {
      phoneError.textContent = parsePhone(phone.value).length ? 'Введите номер телефона полностью' : 'Поле необходимо заполнить';
      phoneError.hidden = false;
      phone.setAttribute('aria-invalid', 'true');
      phone.focus();
      return;
    }
    if (!consent.checked) {
      consentError.textContent = 'Необходимо согласие на обработку персональных данных';
      consentError.hidden = false;
      consent.setAttribute('aria-invalid', 'true');
      consent.focus();
      return;
    }
    openDrawer(appointmentDialog);
  });
  update();
}

function enableReviewDialog() {
  const cards = document.querySelectorAll(".review-card");
  if (!cards.length) return;

  const dialog = document.createElement("dialog");
  dialog.className = "drawer detail-dialog review-dialog";
  dialog.setAttribute("aria-labelledby", "review-dialog-title");
  dialog.innerHTML = `
    <div class="drawer-panel"><button type="button" class="drawer-close dialog-close" data-drawer-close aria-label="Закрыть отзыв"></button><div class="drawer-body"><div class="review-dialog-header">
      <h2 id="review-dialog-title" tabindex="-1"></h2>
      <div class="review-dialog-meta">
        <time></time>
        <span data-review-context></span>
      </div>
    </div>
    <div class="review-dialog-text"></div></div></div>`;
  const title = dialog.querySelector("h2");
  const date = dialog.querySelector("time");
  const context = dialog.querySelector("[data-review-context]");
  const body = dialog.querySelector(".review-dialog-text");
  let opener;
  let hasReviews = false;

  for (const card of cards) {
    const heading = card.querySelector(":scope > h3");
    const preview = card.querySelector(":scope > p")?.textContent.trim();
    const imported = card.classList.contains("review-card--imported");
    if (!heading || !preview) continue;

    const fullText = card.querySelector("template[data-review-text]")?.content.textContent;
    const posted = card.querySelector(".review-meta time");
    const author = heading.textContent.trim();
    const open = document.createElement("button");
    open.type = "button";
    open.className = "review-open";
    open.textContent = author;
    open.setAttribute("aria-label", `Прочитать отзыв — ${author}`);
    open.setAttribute("aria-haspopup", "dialog");
    heading.replaceChildren(open);
    card.classList.add("review-card--interactive");
    hasReviews = true;

    open.addEventListener("click", () => {
      opener = open;
      title.textContent = author;
      date.textContent = posted?.textContent ?? "";
      date.dateTime = posted?.dateTime ?? "";
      date.hidden = !posted;
      const note = imported && !fullText ? "Фрагмент отзыва"
        : card.hasAttribute("data-clinic-review") ? "Отзыв о клинике" : "";
      context.textContent = note;
      context.hidden = !note;
      body.textContent = fullText || preview;
      openDrawer(dialog);
      dialog.scrollTop = 0;
      title.focus({ preventScroll: true });
    });
  }

  if (hasReviews) {
    dialog.addEventListener("close", () => opener?.focus({ preventScroll: true }));
    document.body.append(dialog);
    enableDrawer(dialog);
  }
}

enableReviewDialog();

const accessibilityButtons = document.querySelectorAll("[data-accessibility]");
const accessibilityFont = accessibilityToolbar.querySelector("[data-accessibility-font]");
const accessibilityTheme = accessibilityToolbar.querySelector("[data-accessibility-theme]");
const accessibilityImages = accessibilityToolbar.querySelector("[data-accessibility-images]");
const accessibilityStorageKey = "metelitsa-next-accessibility";
const accessibilityState = { enabled: false, font: "large", theme: "light", images: true };
let mobileContrast = document.documentElement.classList.contains("high-contrast");
try {
  const saved = JSON.parse(localStorage.getItem(accessibilityStorageKey));
  if (saved && typeof saved === "object") {
    accessibilityState.enabled = saved.enabled === true;
    if (["normal", "large", "extra"].includes(saved.font)) accessibilityState.font = saved.font;
    if (["light", "dark"].includes(saved.theme)) accessibilityState.theme = saved.theme;
    accessibilityState.images = saved.images !== false;
  }
} catch { /* Settings remain usable when storage is disabled. */ }

function measureAccessibilityToolbar() {
  const height = accessibilityToolbar.hidden ? 0 : accessibilityToolbar.getBoundingClientRect().height;
  document.documentElement.style.setProperty("--accessibility-toolbar-height", height + "px");
  positionHeader();
}

function applyAccessibilitySettings() {
  const root = document.documentElement;
  const active = accessibilityDesktop.matches && accessibilityState.enabled;
  root.classList.toggle("accessibility-mode", active);
  root.classList.toggle("high-contrast", active || mobileContrast);
  root.classList.toggle("accessibility-dark", active && accessibilityState.theme === "dark");
  root.classList.toggle("accessibility-no-images", active && !accessibilityState.images);
  root.dataset.accessibilityFont = accessibilityState.font;
  accessibilityToolbar.hidden = !active;
  accessibilityFont.value = accessibilityState.font;
  accessibilityTheme.value = accessibilityState.theme;
  accessibilityImages.setAttribute("aria-pressed", String(accessibilityState.images));
  accessibilityImages.textContent = "Изображения: " + (accessibilityState.images ? "включены" : "выключены");
  accessibilityButtons.forEach(control => control.setAttribute("aria-pressed", String(accessibilityDesktop.matches ? active : mobileContrast)));
  measureAccessibilityToolbar();
}

function saveAccessibilitySettings() {
  try { localStorage.setItem(accessibilityStorageKey, JSON.stringify(accessibilityState)); } catch { /* Optional persistence. */ }
  applyAccessibilitySettings();
}

accessibilityButtons.forEach(button => {
  button.addEventListener("click", () => {
    if (!accessibilityDesktop.matches) {
      mobileContrast = !mobileContrast;
      applyAccessibilitySettings();
      return;
    }
    accessibilityState.enabled = !accessibilityState.enabled;
    closePopover();
    saveAccessibilitySettings();
    if (accessibilityState.enabled) accessibilityFont.focus({ preventScroll: true });
    else header.querySelector('[aria-controls="more-panel"]').focus({ preventScroll: true });
  });
});
accessibilityFont.addEventListener("change", () => {
  accessibilityState.font = accessibilityFont.value;
  saveAccessibilitySettings();
});
accessibilityTheme.addEventListener("change", () => {
  accessibilityState.theme = accessibilityTheme.value;
  saveAccessibilitySettings();
});
accessibilityImages.addEventListener("click", () => {
  accessibilityState.images = !accessibilityState.images;
  saveAccessibilitySettings();
});
accessibilityToolbar.querySelector("[data-accessibility-exit]").addEventListener("click", () => {
  accessibilityState.enabled = false;
  saveAccessibilitySettings();
  header.querySelector('[aria-controls="more-panel"]').focus({ preventScroll: true });
});
accessibilityDesktop.addEventListener("change", applyAccessibilitySettings);
new ResizeObserver(measureAccessibilityToolbar).observe(accessibilityToolbar);
applyAccessibilitySettings();

// Display preferences are independent of the desktop accessibility toolbar.
const displayDefaults = {font:'normal', contrast:false, grayscale:false, spacing:false, hideImages:false};
const displaySettings = {...displayDefaults};
const displayStorageKey = 'metelitsa-next-display';
try {
  const saved = JSON.parse(localStorage.getItem(displayStorageKey));
  if (saved && typeof saved === 'object') {
    if (['normal','large','extra'].includes(saved.font)) displaySettings.font = saved.font;
    for (const key of ['contrast','grayscale','spacing','hideImages']) displaySettings[key] = saved[key] === true;
  }
} catch { /* Preferences also work without storage. */ }
function applyDisplaySettings() {
  const root = document.documentElement;
  root.dataset.displayFont = displaySettings.font;
  root.classList.toggle('display-grayscale', displaySettings.grayscale);
  root.classList.toggle('display-spacing', displaySettings.spacing);
  root.classList.toggle('display-hide-images', displaySettings.hideImages);
  mobileContrast = displaySettings.contrast;
  applyAccessibilitySettings();
  document.querySelectorAll('[data-display-font]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.displayFont === displaySettings.font)));
  document.querySelectorAll('[data-display-toggle]').forEach(button => button.setAttribute('aria-pressed', String(displaySettings[button.dataset.displayToggle])));
  try { localStorage.setItem(displayStorageKey, JSON.stringify(displaySettings)); } catch { /* Optional persistence. */ }
}
document.querySelectorAll('[data-display-font]').forEach(button => button.addEventListener('click', () => {
  displaySettings.font = button.dataset.displayFont;
  applyDisplaySettings();
}));
document.querySelectorAll('[data-display-toggle]').forEach(button => button.addEventListener('click', () => {
  const key = button.dataset.displayToggle;
  displaySettings[key] = !displaySettings[key];
  applyDisplaySettings();
}));
document.querySelector('[data-display-reset]').addEventListener('click', () => {
  Object.assign(displaySettings, displayDefaults);
  accessibilityState.enabled = false;
  document.documentElement.classList.remove('mobile-large-text');
  saveAccessibilitySettings();
  applyDisplaySettings();
});
applyDisplaySettings();

// The original burger scrolls away naturally. Only the returning control is fixed.
function enableReturningMobileMenu() {
  const original = document.querySelector('[data-mobile-menu]');
  if (!original || !mobileMenu) return;
  const button = original.cloneNode(false);
  button.removeAttribute('data-mobile-menu');
  button.className = 'returning-burger';
  button.innerHTML = '<span class="menu-icon" aria-hidden="true"></span>';
  button.inert = true;
  document.querySelector('.skip-link').after(button);

  let visible = false;
  const scrollY = () => Math.max(0, Math.min(window.scrollY, document.documentElement.scrollHeight - window.innerHeight));
  let directionY = scrollY();
  const threshold = 12;
  function setVisible(next) {
    visible = next;
    button.classList.toggle('is-visible', next);
    button.inert = !next;
  }
  function position() {
    const y = scrollY();
    // Avoid a second burger while the natural header is in view.
    if (!mobileLayout.matches || original.getBoundingClientRect().bottom > 0 || y === 0) {
      setVisible(false);
      directionY = y;
      return;
    }
    if (mobileMenu.open) return;
    if (!visible) {
      directionY = Math.max(directionY, y);
      if (directionY - y >= threshold) {
        setVisible(true);
        directionY = y;
      }
    } else {
      directionY = Math.min(directionY, y);
      if (y - directionY >= threshold) {
        setVisible(false);
        directionY = y;
      }
    }
  }
  button.addEventListener('click', () => {
    openDrawer(mobileMenu, button);
    button.setAttribute('aria-expanded', 'true');
  });
  mobileMenu.addEventListener('close', () => {
    button.setAttribute('aria-expanded', 'false');
    directionY = scrollY();
  });
  window.addEventListener('scroll', position, {passive:true});
  mobileLayout.addEventListener('change', () => {
    setVisible(false);
    directionY = scrollY();
  });
  position();
}
enableReturningMobileMenu();

const mobileMenuButton = document.querySelector('[data-mobile-menu]');
const searchOpen = mobileMenu.querySelector('.mobile-search-open');
const desktopSearch = document.querySelector('#site-search');
const desktopSearchInput = desktopSearch.querySelector('input');
const desktopSearchResults = desktopSearch.querySelector('.site-search-results');
const searchCatalog = window.METELITSA_SEARCH_INDEX || [];
const normalizeSearch = value => value.trim().toLocaleLowerCase('ru').replaceAll('ё', 'е');
function fillSearchResults(value, results) {
  const terms = normalizeSearch(value).split(/\s+/).filter(Boolean);
  const matches = terms.length ? searchCatalog.filter(entry => terms.every(term => normalizeSearch(entry.title).includes(term))).slice(0, 30) : [];
  results.hidden = !terms.length;
  results.querySelector('[role="status"]').textContent = terms.length && !matches.length ? 'Ничего не найдено' : '';
  results.querySelector('ul').replaceChildren(...matches.map(entry => {
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.href = entry.href;
    const title = document.createElement('span'); title.textContent = entry.title;
    const kind = document.createElement('small'); kind.textContent = entry.kind || '';
    link.append(title, kind); item.append(link); return item;
  }));
}
mobileMenuButton.addEventListener('click', () => { openDrawer(mobileMenu, mobileMenuButton); mobileMenuButton.setAttribute('aria-expanded', 'true'); });
mobileMenu.addEventListener('close', () => {
  mobileMenuButton.setAttribute('aria-expanded', 'false');
});
mobileMenu.querySelectorAll('.mobile-menu-links a').forEach(link => link.addEventListener('click', () => closeDrawer(mobileMenu)));
const accessibilityDialog = document.querySelector('#accessibility-dialog');
const accessibilityOpen = mobileMenu.querySelector('.mobile-accessibility-open');
function openMenuTool(dialog, opener) {
  dialog.querySelector('[data-menu-return]').hidden = false;
  openDrawer(dialog, opener);
}
searchOpen.addEventListener('click', () => {
  openMenuTool(desktopSearch, searchOpen);
  desktopSearchInput.focus({preventScroll:true});
});
accessibilityOpen.addEventListener('click', () => openMenuTool(accessibilityDialog, accessibilityOpen));
for (const dialog of [desktopSearch, accessibilityDialog]) {
  dialog.querySelector('[data-menu-return]').addEventListener('click', () => {
    openDrawer(mobileMenu, mobileMenuButton);
    mobileMenuButton.setAttribute('aria-expanded', 'true');
    (dialog === desktopSearch ? searchOpen : accessibilityOpen).focus({preventScroll:true});
  });
}
document.querySelectorAll('[data-open-site-search]').forEach(button => button.addEventListener('click', () => {
  closePopover();
  desktopSearch.querySelector('[data-menu-return]').hidden = true;
  openDrawer(desktopSearch, button);
  desktopSearchInput.focus({preventScroll:true});
}));

desktopSearchInput.addEventListener('input', () => fillSearchResults(desktopSearchInput.value, desktopSearchResults));
desktopSearch.querySelector('form').addEventListener('submit', event => { event.preventDefault(); desktopSearchResults.querySelector('a')?.click(); });
mobileLayout.addEventListener('change', () => { if (!mobileLayout.matches) mobileMenu.close(); });


}

