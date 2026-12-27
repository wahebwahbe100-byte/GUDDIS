(() => {
  'use strict';
  const card = document.getElementById('angebot');
  if (!card) return;

  const form = card.querySelector('.quote-form');
  const progress = card.querySelector('.quote-progress');
  const tabs = [...progress.querySelectorAll('button')];
  const steps = [...form.querySelectorAll('.quote-step')];
  const last = steps.length - 1;
  const back = form.querySelector('.quote-back');
  const next = form.querySelector('.quote-next');
  const submit = form.querySelector('.quote-submit');
  const result = form.querySelector('.quote-result');
  const whatsapp = card.querySelector('.quote-fallback a[href^="https://wa.me/"]');
  const summary = form.querySelector('.quote-summary dl');
  const contact = steps[last];
  let current = 0;
  let visited = 0;

  // Allow the visitor to review a completed step, without skipping a missing answer.
  function answered(index) {
    return !!steps[index].querySelector('input:checked');
  }

  function updateNavigation() {
    const firstMissing = steps.findIndex((step, i) => i < last && !answered(i));
    tabs.forEach((tab, i) => {
      tab.disabled = i === current || i > visited || (firstMissing !== -1 && i > firstMissing);
      if (i === current) tab.setAttribute('aria-current', 'step');
      else tab.removeAttribute('aria-current');
    });
    next.disabled = current === last || !answered(current);
    progress.style.setProperty('--progress', (current + 1) * 100 / steps.length + '%');
  }

  function selections() {
    const data = new FormData(form);
    return steps.slice(0, last).map(step => {
      const field = step.querySelector('input').name;
      return [field, data.getAll(field).join(', ')];
    });
  }

  function updateSummary() {
    summary.replaceChildren();
    for (const [label, answer] of selections()) {
      const title = document.createElement('dt');
      const detail = document.createElement('dd');
      title.textContent = label;
      detail.textContent = answer;
      summary.append(title, detail);
    }
  }

  function showStep(index, initial = false) {
    status.hidden = true;
    current = index;
    visited = Math.max(index, visited);
    steps.forEach((step, i) => { step.hidden = i !== index; });
    // Leave previous choices enabled for FormData. Only validate contact fields on the final step.
    contact.disabled = index !== last;
    back.hidden = index === 0;
    next.hidden = index === last;
    submit.hidden = index !== last;
    result.hidden = true;
    updateNavigation();
    if (index === last) updateSummary();
    form.querySelector('.quote-sr').textContent = 'Schritt ' + (index + 1) + ' von ' + steps.length;
    if (!initial) {
      steps[index].querySelector('legend').focus({ preventScroll: true });
      const top = card.getBoundingClientRect().top;
      const header = document.querySelector('.site-header').getBoundingClientRect().bottom;
      if (top < header || top > header + 48) {
        card.scrollIntoView({ block: 'start', behavior: 'instant' });
      }
    }
  }

  form.addEventListener('change', updateNavigation);
  form.addEventListener('input', event => {
    result.hidden = true;
    if (event.target.name === 'Telefon') {
      const value = event.target.value.trim();
      const digits = value.replace(/\D/g, '');
      const valid = !value || (/^\+?[\d\s().\/-]+$/.test(value) && digits.length >= 5 && digits.length <= 18);
      event.target.setCustomValidity(valid ? '' : 'Bitte prüfen Sie die Telefonnummer.');
    }
  });
  tabs.forEach((tab, i) => tab.addEventListener('click', () => showStep(i)));
  next.addEventListener('click', () => { if (!next.disabled) showStep(current + 1); });
  back.addEventListener('click', () => { if (current > 0) showStep(current - 1); });

  const method = contact.querySelector('[name="Versand"][value="whatsapp"]');
  const email = contact.querySelector('input[type="email"]');
  const label = submit.querySelector('span');
  const status = form.querySelector('.quote-status');
  const success = card.querySelector('.quote-success');
  let sending = false;

  function setMethod() {
    const viaChat = method.checked;
    email.required = !viaChat;
    contact.querySelector('[data-email-note]').textContent = viaChat ? '(optional)' : '*';
    contact.querySelector('[data-email-info]').hidden = viaChat;
    contact.querySelector('[data-whatsapp-info]').hidden = !viaChat;
    label.textContent = viaChat ? 'WhatsApp öffnen' : 'Anfrage senden';
    submit.classList.toggle('via-chat', viaChat);
  }

  contact.addEventListener('change', event => {
    if (event.target.name === 'Versand') setMethod();
  });
  form.addEventListener('input', () => { status.hidden = true; });
  success.querySelector('button').addEventListener('click', () => {
    success.hidden = true;
    form.hidden = progress.hidden = false;
    showStep(0);
  });

  function openWhatsApp(lines) {
    const message = lines.join('\n');
    const link = new URL(whatsapp.href);
    link.searchParams.set('text', message);
    window.open(link.href, '_blank', 'noopener,noreferrer');
    result.querySelector('textarea').value = message;
    result.hidden = false;
    result.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending || current !== last || !form.reportValidity() || form.elements.namedItem('_honey').value) return;
    const missing = steps.findIndex((step, i) => i < last && !answered(i));
    if (missing !== -1) return showStep(missing);
    const data = new FormData(form);
    const read = field => String(data.get(field) || '').trim();
    const name = read('Vorname') + ' ' + read('Nachname');
    const locationText = [read('PLZ'), read('Ort')].filter(Boolean).join(' ');
    const answers = selections();
    result.hidden = status.hidden = true;
    if (method.checked) {
      const lines = [
        'Hallo GUDDIS,',
        'ich möchte ein kostenloses Angebot für eine Entrümpelung anfragen.',
        '',
        ...answers.map(([field, answer]) => field + ': ' + answer),
        'Einsatzort: ' + locationText,
        '',
        'Name: ' + name
      ];
      for (const field of ['Telefon', 'E-Mail', 'Nachricht']) {
        if (read(field)) lines.push(field + ': ' + read(field));
      }
      openWhatsApp(lines);
      return;
    }

    const mail = new FormData();
    mail.set('_subject', 'GUDDIS – Angebotsanfrage für Entrümpelung');
    mail.set('name', name);
    mail.set('email', read('E-Mail'));
    if (read('Telefon')) mail.set('Telefon', read('Telefon'));
    mail.set('Leistung', 'Entrümpelung');
    for (const [field, answer] of answers) mail.set(field, answer);
    mail.set('PLZ', read('PLZ'));
    if (read('Ort')) mail.set('Ort', read('Ort'));
    if (read('Nachricht')) mail.set('Nachricht', read('Nachricht'));

    sending = true;
    submit.disabled = true;
    form.inert = progress.inert = true;
    form.setAttribute('aria-busy', 'true');
    label.textContent = 'Wird gesendet …';
    try {
      await sendGuddisRequest(form, mail);
      form.reset();
      form.querySelector('.quote-summary').open = false;
      result.querySelector('textarea').value = '';
      summary.replaceChildren();
      visited = 0;
      form.hidden = progress.hidden = true;
      success.hidden = false;
      success.focus({ preventScroll: true });
      card.scrollIntoView({ block: 'start', behavior: 'instant' });
    } catch (error) {
      status.querySelector('span').textContent = error.message === 'Local preview'
        ? 'Der E-Mail-Versand ist erst auf der hochgeladenen Website möglich.'
        : 'Der Versand konnte nicht bestätigt werden. Ihre Angaben bleiben im Formular erhalten.';
      status.hidden = false;
      status.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    } finally {
      sending = false;
      form.inert = progress.inert = false;
      submit.disabled = false;
      form.removeAttribute('aria-busy');
      setMethod();
    }
  });
  setMethod();
  window.addEventListener('pageshow', setMethod);
  result.querySelector('textarea').addEventListener('focus', event => event.target.select());

  window.addEventListener('pageshow', updateNavigation);

  card.querySelector('.quote-fallback').hidden = true;
  form.hidden = progress.hidden = false;
  showStep(0, true);
})();
