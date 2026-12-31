/* Show only after scrolling past most of the first viewport. */
(() => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'rd-to-top';
  button.hidden = true;
  button.setAttribute('aria-label', '回到顶部');
  button.title = '回到顶部';
  button.innerHTML = '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  document.body.append(button);

  function update() {
    const hide = window.scrollY < window.innerHeight * 0.75;
    if (button.hidden !== hide) button.hidden = hide;
  }
  button.addEventListener('click', () => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const first = document.querySelector('nav a, a.back, a.back-link, a.book-back, a.site-return-link, a.site-back');
    first?.focus({ preventScroll: true });
    window.scrollTo({top: 0, behavior: reduced ? 'instant' : 'smooth'});
  });
  window.addEventListener('scroll', update, {passive: true});
  window.addEventListener('resize', update);
  window.addEventListener('pageshow', update);
  update();
})();
