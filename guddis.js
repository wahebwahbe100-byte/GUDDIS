'use strict';
/* Enhance the existing links. All destinations stay relative to the current page. */
(() => {
  const header = document.querySelector('.site-header.guddis-unified-nav');
  const toggle = header?.querySelector('.menu-toggle');
  const menu = header?.querySelector('#mobile-nav');
  if (!toggle || !menu) return;

  const mobile = window.matchMedia('(max-width: 980px)');
  const root = document.documentElement;
  const shade = document.createElement('div');
  shade.className = 'gd-menu-shade';
  shade.setAttribute('aria-hidden', 'true');
  menu.before(shade);

  const icons = {
    'index.html': '<path d="M2 10.5 12 2.8l10 7.7M4.6 9v10.5A1.5 1.5 0 0 0 6.1 21h11.8a1.5 1.5 0 0 0 1.5-1.5V9"/><path class="gd-accent" d="M9.6 20v-6.7h4.8V20"/>',
    'umzug.html': '<path d="M3 9V5h11v12H9m-4.9 0H3v-2m11-7h4l4 4.7V17h-1.6m-4.7 0H14m3-6.5V13h4.6"/><circle cx="6.5" cy="17.5" r="2.3"/><circle cx="18" cy="17.5" r="2.3"/><path class="gd-accent" d="M1.5 9.5h8M3 13h4.5"/>',
    'entruempelung.html': '<path d="m2 8.5 8.5-4 8.5 4-8.5 4L2 8.5Zm0 0V18l8.5 4L19 18V8.5M10.5 12.5V22M6.3 6.5l8.4 4"/><path class="gd-accent" d="M19.2 1v5M16.7 3.5h5"/>',
    'kontakt.html': '<path d="M8.2 19 3 21l1.5-5A8 8 0 0 1 3 11.4C3 6.7 7 3 12.1 3S21 6.7 21 11.4s-4 8.2-8.9 8.2c-1.4 0-2.7-.2-3.9-.6Z"/><path class="gd-accent" d="M8 9.5h8M8 13h5"/>',
    phone: '<path d="M5 3h3l2 5-2 2c1.4 2.6 3.4 4.6 6 6l2-2 5 2v3a2 2 0 0 1-2.2 2A17.8 17.8 0 0 1 3 5.2 2 2 0 0 1 5 3Z"/>',
    arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
    next: '<path d="m9 6 6 6-6 6"/>'
  };
  const icon = name => '<svg class="gd-menu-icon" aria-hidden="true" focusable="false" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + icons[name] + '</svg>';

  for (const link of menu.querySelectorAll('a')) {
    const file = link.getAttribute('href').split('/').pop();
    if (Object.prototype.hasOwnProperty.call(icons, file)) link.insertAdjacentHTML('afterbegin', icon(file));
    link.insertAdjacentHTML('beforeend', icon('next'));
  }

  const actions = document.createElement('div');
  actions.className = 'gd-menu-actions';
  const quote = header.querySelector('.header-cta');
  const phone = document.querySelector('footer a[href^="tel:"]');
  if (quote) {
    const link = document.createElement('a');
    link.className = 'gd-menu-quote';
    // Jump to the form without losing a preselected service or reloading a filled form.
    const dest = quote.getAttribute('href');
    if (document.getElementById('inquiry')) link.href = '#inquiry';
    else link.href = /(?:^|\/)kontakt\.html(?:\?[^#]*)?$/.test(dest) ? dest + '#inquiry' : dest;
    link.textContent = quote.textContent.trim();
    link.insertAdjacentHTML('beforeend', icon('arrow'));
    actions.append(link);

    // Keep the original WhatsApp number and the service-specific form links.
    const chat = document.querySelector('body > a.floating-contact');
    if (chat) {
      const bar = document.createElement('nav');
      bar.className = 'gd-contact-bar';
      bar.setAttribute('aria-label', 'Schnellkontakt');
      const request = document.createElement('a');
      const moving = document.querySelector('main.guddis-transport a.gd-request[href*="kontakt.html?"]');
      request.href = moving ? moving.getAttribute('href') + '#inquiry' : link.getAttribute('href');
      request.innerHTML = '<svg aria-hidden="true" focusable="false" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4.5" width="20" height="15" rx="3"/><path d="m3 6 8 6.1a1.7 1.7 0 0 0 2 0L21 6"/></svg>Anfrage';
      chat.className = 'gd-contact-chat';
      chat.append('WhatsApp');
      bar.append(request, chat);
      header.after(bar);

      // Keep the form's own navigation and submit controls unobstructed.
      const controls = document.querySelector('#inquiry .checkbox-label, #angebot .quote-actions');
      if (controls && 'IntersectionObserver' in window) {
        const observer = new IntersectionObserver(entries => {
          bar.classList.toggle('gd-form-controls-visible', entries[entries.length - 1].isIntersecting);
        });
        observer.observe(controls);
      }
    }
  }
  if (phone) {
    const link = document.createElement('a');
    link.className = 'gd-menu-call';
    link.href = phone.getAttribute('href');
    link.textContent = phone.textContent.trim();
    link.setAttribute('aria-label', 'Anrufen: ' + link.textContent);
    link.insertAdjacentHTML('afterbegin', icon('phone'));
    actions.append(link);
  }
  menu.append(actions);

  // Keep the native scrollbar in place. Only the panel may consume scroll gestures.
  let touchY = 0;
  function rememberTouch(event) {
    touchY = event.touches[0].clientY;
  }
  function canScroll(target, delta) {
    if (!menu.contains(target) || !delta) return false;
    const limit = menu.scrollHeight - menu.clientHeight;
    return limit > 0 && (delta < 0 ? menu.scrollTop > 0 : menu.scrollTop < limit - 0.5);
  }
  function containScroll(event) {
    if (event.ctrlKey || !event.cancelable) return;
    let delta = event.deltaY;
    if (event.touches) {
      if (event.touches.length !== 1) return;
      const currentY = event.touches[0].clientY;
      delta = touchY - currentY;
      touchY = currentY;
    }
    if (!canScroll(event.target, delta)) event.preventDefault();
  }

  let inactive = [];
  function setOpen(open, restoreFocus = false) {
    if (open === !menu.hidden || (open && !mobile.matches)) return;
    if (open) {
      inactive = [...document.querySelectorAll('body > :is(main, footer, .skip-link, .gd-contact-bar, .floating-contact):not([inert])')];
      header.addEventListener('touchstart', rememberTouch, {passive: true});
      header.addEventListener('touchmove', containScroll, {passive: false});
      header.addEventListener('wheel', containScroll, {passive: false});
    } else {
      header.removeEventListener('touchstart', rememberTouch);
      header.removeEventListener('touchmove', containScroll);
      header.removeEventListener('wheel', containScroll);
    }
    for (const element of inactive) element.inert = open;
    if (!open) inactive = [];
    root.classList.toggle('gd-menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
    menu.hidden = !open;
    if (open) menu.scrollTop = 0;
    if (restoreFocus) toggle.focus({preventScroll: true});
  }

  toggle.addEventListener('click', () => setOpen(menu.hidden));
  shade.addEventListener('click', () => setOpen(false, true));
  header.addEventListener('click', event => {
    if (event.target.closest('a')) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (menu.hidden) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false, true);
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey || (event.key === ' ' && event.target === toggle)) return;
    const up = ['ArrowUp', 'PageUp', 'Home'].includes(event.key) || (event.key === ' ' && event.shiftKey);
    const down = ['ArrowDown', 'PageDown', 'End', ' '].includes(event.key);
    if ((up || down) && !canScroll(event.target, up ? -1 : 1)) event.preventDefault();
  });
  const reset = () => setOpen(false);
  if (mobile.addEventListener) mobile.addEventListener('change', reset);
  else mobile.addListener(reset);
  window.addEventListener('pagehide', reset);
})();

document.querySelectorAll('[data-current-year]').forEach(n=>n.textContent=new Date().getFullYear());
// Both forms use the same FormSubmit endpoint and wait for an explicit acknowledgement.
async function sendGuddisRequest(sourceForm, data) {
  const recipient = sourceForm.dataset.recipient;
  if (!recipient || sourceForm.elements.namedItem('_honey').value) throw new Error('Invalid request');
  if (!/^https?:$/.test(location.protocol)) throw new Error('Local preview');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    data.set('_template', 'table');
    const response = await fetch('https://formsubmit.co/ajax/' + encodeURIComponent(recipient).replace('%40', '@'), {
      method: 'POST',
      body: data,
      headers: { Accept: 'application/json' },
      credentials: 'omit',
      referrerPolicy: 'strict-origin-when-cross-origin',
      signal: controller.signal
    });
    if (!response.ok) throw new Error('HTTP');
    const reply = await response.json();
    if (/activat|confirm your (?:email|form)/i.test(reply.message || '')) throw new Error('Activation pending');
    if (reply.success !== true && reply.success !== 'true') throw new Error('FormSubmit');
  } finally {
    clearTimeout(timer);
  }
}

const form = document.querySelector('#inquiry');
if (form) {
  const fields = form.elements;
  const service = fields.namedItem('service');
  const param = new URLSearchParams(location.search).get('leistung');
  const requested = param === 'umzuege' ? 'umzug' : param;
  if (requested && [...service.options].some(option => option.value === requested)) {
    service.value = requested;
  }
  const recipient = (form.dataset.recipient || '').trim();
  const button = form.querySelector('button[type="submit"]');
  const caption = button.querySelector('[data-submit-label]');
  const notice = form.querySelector('[data-mail-notice]');
  const status = form.querySelector('[role="status"]');
  const emailLink = document.querySelector('[data-contact-email]');
  const ready = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(recipient);
  let sending = false;

  if (ready) {
    emailLink.href = 'mailto:' + recipient;
    emailLink.textContent = recipient;
    emailLink.hidden = false;
    notice.hidden = true;
    button.disabled = false;
  }

  function showStatus(state, message) {
    status.dataset.state = state;
    status.textContent = message;
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!ready || sending || !form.reportValidity() || fields.namedItem('_honey').value) return;
    const value = name => fields.namedItem(name).value.trim();
    const label = service.selectedOptions[0].textContent.trim();
    const date = value('date').split('-').reverse().join('.');
    const data = new FormData();
    data.set('_subject', 'GUDDIS – Anfrage für ' + label);
    data.set('name', value('name'));
    data.set('email', value('email'));
    data.set('Leistung', label);
    data.set('Abholort / Einsatzort', value('from'));
    if (value('phone')) data.set('Telefon', value('phone'));
    if (value('to')) data.set('Zielort', value('to'));
    if (value('floor')) data.set('Etage / Aufzug', value('floor'));
    if (date) data.set('Wunschtermin', date);
    data.set('Nachricht', value('message'));
    sending = true;
    form.inert = true;
    button.disabled = true;
    form.setAttribute('aria-busy', 'true');
    caption.textContent = 'Wird gesendet …';
    showStatus('', '');
    try {
      await sendGuddisRequest(form, data);
      form.reset();
      if (requested && [...service.options].some(option => option.value === requested)) service.value = requested;
      showStatus('success', 'Vielen Dank! Ihre Anfrage wurde übermittelt.');
    } catch (error) {
      showStatus('error', error.message === 'Local preview'
        ? 'Der E-Mail-Versand ist erst auf der hochgeladenen Website möglich.'
        : 'Der Versand konnte nicht bestätigt werden. Ihre Angaben bleiben im Formular erhalten.');
      const direct = document.createElement('a');
      direct.href = 'mailto:' + recipient;
      direct.textContent = recipient;
      status.append(' Sie erreichen mich auch direkt unter ', direct, '.');
    } finally {
      form.inert = false;
      sending = false;
      button.disabled = false;
      form.removeAttribute('aria-busy');
      caption.textContent = 'Anfrage per E-Mail senden';
    }
  });
}
