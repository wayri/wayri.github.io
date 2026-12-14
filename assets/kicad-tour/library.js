(() => {
  const section = document.querySelector('#demos');
  const modal = section.querySelector('dialog');
  if (!modal.showModal) return;
  const player = modal.querySelector('video');
  const title = modal.querySelector('a');
  const tour = document.querySelector('#demo-video video');
  for (const link of section.querySelectorAll('.demo-play')) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const guide = link.nextElementSibling;
      title.href = guide.href;
      title.textContent = guide.textContent + ' guide';
      player.setAttribute('aria-label', guide.textContent);
      player.poster = link.querySelector('img').src;
      player.src = link.href;
      tour?.pause();
      modal.showModal();
      player.play().catch(() => { /* Keep native playback controls available. */ });
    });
  }
  modal.addEventListener('click', event => {
    if (event.target === modal) modal.close();
  });
  modal.addEventListener('close', () => {
    player.pause();
    player.removeAttribute('src');
    player.load();
  });
})();
