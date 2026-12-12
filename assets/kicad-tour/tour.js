(() => {
  const video = document.querySelector('#demo-video video');
  const clips = document.querySelectorAll('#demo-video a');
  const play = () => video.play().catch(() => { /* Native controls remain available. */ });
  for (const clip of clips) {
    clip.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      clips.forEach(link => link.removeAttribute('aria-current'));
      clip.setAttribute('aria-current', 'true');
      video.poster = clip.querySelector('img').src;
      video.src = clip.href;
      video.setAttribute('aria-label', clip.querySelector('strong').textContent);
      play();
    });
  }
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && !navigator.connection?.saveData && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        observer.disconnect();
        if (video.readyState === 0) play();
      }
    });
    observer.observe(video);
  }

  const search = document.querySelector('#capabilities input');
  const status = document.querySelector('#capabilities [role=status]');
  const groups = [...document.querySelectorAll('.catalog details')];
  const targets = { '#fast-analysis': 'fast-dc-drop', '#cutting-edge': 'capabilities' };
  function filter() {
    const terms = search.value.trim().toLowerCase().split(/\s+/);
    let count = 0;
    for (const group of groups) {
      const content = group.textContent.toLowerCase();
      group.hidden = !terms.every(term => content.includes(term));
      if (!group.hidden) count++;
    }
    status.textContent = !count ? 'No matches. Try a file extension or a view name.' : '';
  }
  function reveal() {
    const target = document.getElementById(targets[location.hash] || location.hash.slice(1));
    if (!target) return;
    if (groups.includes(target)) {
      search.value = '';
      filter();
    }
    if (target.matches('details')) target.open = true;
    if (target.matches('details') || targets[location.hash]) target.scrollIntoView();
  }
  search.hidden = false;
  search.addEventListener('input', filter);
  window.addEventListener('hashchange', reveal);
  reveal();
})();
