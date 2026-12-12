(() => {
  const page = document.querySelector('.wv-landing');
  if (!page) return;

  // Also reveal nested targets for bookmarks, browser history and shared view links.
  function reveal() {
    const linked = new URLSearchParams(location.search).get('demo-panel') === 'linked';
    const target = location.hash.startsWith('#kicad-view=')
      ? page.querySelector(linked ? '#capability-demos' : '#workspace')
      : document.getElementById(location.hash.slice(1));
    if (!target || !page.contains(target)) return;
    const group = target.closest('.wv-group');
    if (group && !group.open) {
      group.open = true;
      requestAnimationFrame(() => target.scrollIntoView({block: 'start'}));
    }
  }
  window.addEventListener('hashchange', reveal);
  page.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (link && link.hash === location.hash) reveal();
  });
  reveal();

  const copy = page.querySelector('.wv-install button');
  if (!navigator.clipboard) return;
  copy.hidden = false;
  let reset;
  copy.addEventListener('click', async () => {
    const command = copy.previousElementSibling;
    try {
      await navigator.clipboard.writeText(command.textContent);
      copy.textContent = 'Copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(command);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      copy.textContent = 'Selected';
    }
    clearTimeout(reset);
    reset = setTimeout(() => { copy.textContent = 'Copy'; }, 2000);
  });
})();
