'use strict';

const quoteForm = document.querySelector('#quote-form');
if (quoteForm) {
  const query = new URLSearchParams(location.search);
  const service = quoteForm.elements.service;
  const proposed = query.get('service');
  if ([...service.options].some(option => option.value === proposed)) service.value = proposed;
  if (query.get('intent') === 'demo') quoteForm.elements.intent.value = 'demo';
  const output = document.querySelector('#quote-output');
  const brief = document.querySelector('#quote-brief');
  const status = document.querySelector('#quote-status');
  const fieldLabels = {
    name:'Name', business:'Business or organization', email:'Email', country:'Country', businessType:'Business type',
    productInterest:'Product of interest', industry:'Industry', software:'Existing software',
    customization:'Customization requirements', problem:'Current business problem', result:'Expected result',
    volume:'Transaction volume', date:'Preferred delivery date', budget:'Estimated budget'
  };
  quoteForm.addEventListener('input', event => {
    event.target.setCustomValidity?.('');
    output.hidden = true;
    brief.value = '';
    status.textContent = '';
  });
  quoteForm.addEventListener('submit', event => {
    event.preventDefault();
    for (const field of quoteForm.querySelectorAll('input[required]:not([type=checkbox]),textarea[required]')) {
      if (!field.value.trim()) field.setCustomValidity('Enter a value for this field.');
    }
    if (!quoteForm.reportValidity()) return;
    const data = new FormData(quoteForm);
    const intent = data.get('intent') === 'demo' ? 'Demonstration' : 'Quotation';
    const lines = [intent + ' enquiry for BGM Digital Solutions', 'Service — ' + service.selectedOptions[0].textContent];
    for (const [name,label] of Object.entries(fieldLabels)) {
      const value = String(data.get(name) || '').trim();
      if (value) lines.push(label + ' — ' + value);
    }
    lines.push('Consent — BGM may contact me about this enquiry.');
    const nextBrief = lines.join('\n\n');
    if (!output.hidden && brief.value === nextBrief) return;
    brief.value = nextBrief;
    const contactMethod = data.get('contactMethod') || 'email';
    const share = document.querySelector('#share-brief');
    const message = encodeURIComponent(nextBrief);
    share.href = contactMethod === 'whatsapp'
      ? 'https://wa.me/2349031921294?text=' + message
      : 'mailto:bgmsolutionsdigital@gmail.com?subject=' + encodeURIComponent('Custom workflow enquiry') + '&body=' + message;
    const analytics = (eventName, properties) => {
      if (typeof fetch !== 'function') return;
      fetch('/api/store-status', {
        method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event: eventName, ...properties })
      }).catch(() => {});
    };
    analytics('service_enquiry_brief_prepared', { serviceId: String(data.get('service')) });
    share.onclick = () => analytics('service_enquiry_contact_opened', {
      serviceId: String(data.get('service')), contactMethod
    });
    output.hidden = false;
    status.textContent = 'Brief prepared on this device. Share it with BGM to make the enquiry.';
    brief.focus();
  });
  quoteForm.querySelector('[type=submit]').disabled = false;
  document.querySelector('#save-brief').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([brief.value], { type:'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'bgm-enquiry-brief.txt';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
}
