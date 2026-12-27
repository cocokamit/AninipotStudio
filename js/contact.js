// The site has no server, so the form hands a filled-in message to the visitor's email app.
(() => {
  const address = document.querySelector('.email a').textContent;
  const form = document.getElementById('contact-form');
  const status = document.getElementById('form-status');
  const copy = document.getElementById('copy');

  document.getElementById('year').textContent = new Date().getFullYear();

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const name = data.get('name').trim();
    const subject = `${data.get('type')} enquiry from ${name}`;
    const body = `${data.get('details').trim()}\r\n\r\n${name}`;
    location.href = `mailto:${address}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    status.textContent = `Your message isn’t sent until you send it from your email app. If nothing opened, write to ${address}.`;
  });

  if (navigator.clipboard) {
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(address);
        copy.textContent = 'Email address copied';
      } catch {
        copy.textContent = 'Couldn’t copy. Select the address above';
      }
      setTimeout(() => { copy.textContent = 'Copy email address'; }, 3000);
    });
  }
})();
