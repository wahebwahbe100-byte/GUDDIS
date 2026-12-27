'use strict';
const toggle=document.querySelector('.menu-toggle'), menu=document.querySelector('#mobile-nav');
if(toggle&&menu){const setMenu=(open)=>{toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',open?'Menü schließen':'Menü öffnen');menu.hidden=!open;};toggle.addEventListener('click',()=>setMenu(menu.hidden));menu.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>setMenu(false)));document.addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false);});window.matchMedia('(min-width: 981px)').addEventListener('change',()=>setMenu(false));}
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
