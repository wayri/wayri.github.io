(() => {
    'use strict';
    const input = document.getElementById('plugin-search');
    const rows = [...document.querySelectorAll('.wayricad-tool')];
    const groups = [...document.querySelectorAll('.wayricad-tool-group')];
    const count = document.getElementById('plugin-count');
    const empty = document.getElementById('plugin-empty');
    const categories = document.getElementById('wc-categories');
    let category = '';
    if (categories) {
        categories.hidden = false;
        categories.addEventListener('click', event => {
            const button = event.target.closest('button[data-category]');
            if (!button) return;
            category = button.dataset.category;
            for (const option of categories.children) {
                option.setAttribute('aria-pressed', String(option === button));
            }
            filter();
        });
    }
    function filter() {
        const terms = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
        let visible = 0;
        rows.forEach(row => {
            const text = row.dataset.search.toLowerCase();
            const matchesGroup = !category || row.closest('.wayricad-tool-group').getAttribute('aria-labelledby') === 'group-' + category;
            row.hidden = !matchesGroup || !terms.every(term => text.includes(term));
            if (!row.hidden) visible++;
        });
        groups.forEach(group => { group.hidden = ![...group.querySelectorAll('.wayricad-tool')].some(row => !row.hidden); });
        count.textContent = `${visible} of ${rows.length} tools shown.`;
        empty.hidden = visible !== 0;
    }
    if (input && count && empty) { input.addEventListener('input', filter); filter(); }
    const copy = document.getElementById('copy-pcm');
    if (copy) copy.addEventListener('click', async () => {
        const feed = document.getElementById('pcm-feed');
        const status = document.getElementById('copy-status');
        try {
            await navigator.clipboard.writeText(feed.value);
            status.textContent = 'Repository URL copied.';
        } catch {
            feed.focus(); feed.select();
            status.textContent = 'Copy is unavailable here. The URL is selected for manual copying.';
        }
    });
    const board = document.getElementById('marble');
    if (!board) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    for (const tip of document.querySelectorAll('.wc-tip')) {
        const details = tip.closest('details');
        const link = tip.querySelector('a[data-alt]');
        const control = tip.querySelector('button');
        const still = link.href;
        let image;
        function display(play) {
            if (!details.open) return;
            const animate = play && !!control;
            if (!image) {
                image = new Image();
                image.alt = link.dataset.alt;
                image.decoding = 'async';
                link.prepend(image);
            }
            link.href = animate ? link.dataset.motion : still;
            link.querySelector('span').textContent = animate ? 'Open full GIF ↗' : 'Open full image ↗';
            image.src = link.href;
            if (control) {
                control.hidden = false;
                control.textContent = animate ? 'Show still' : 'Play demo';
            }
        }
        function toggle() {
            if (details.open) display(!reducedMotion.matches);
            else {
                link.href = still;
                image?.remove();
                image = null;
            }
        }
        details.addEventListener('toggle', toggle);
        if (control) {
            control.addEventListener('click', () => display(link.href === still));
            reducedMotion.addEventListener('change', () => {
                if (reducedMotion.matches) display(false);
            });
        }
        if (details.open) toggle();
    }
    function revealTopic() {
        const target = document.getElementById(location.hash.slice(1));
        if (target?.matches('.wc-more details')) target.open = true;
    }
    window.addEventListener('hashchange', revealTopic);
    revealTopic();
    const sides = document.getElementById('wc-sides');
    const views = board.querySelectorAll('.wc-scene a');
    const reading = document.getElementById('wc-reading');
    sides.hidden = false;
    [...sides.children].forEach((button, index) => button.addEventListener('click', () => {
        views.forEach((view, i) => {
            view.hidden = i !== index;
            sides.children[i].setAttribute('aria-pressed', String(i === index));
        });
        reading.firstChild.textContent = index ? 'U37 · Regulator ' : 'U1 · FPGA package ';
        reading.querySelector('strong').textContent = index ? '54.5 °C' : '50.6 °C';
    }));

    const switches = document.querySelector('.wc-show .wc-switches');
    const studies = document.querySelectorAll('[data-study]');
    studies.forEach((study, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = study.dataset.study;
        button.setAttribute('aria-controls', study.id);
        button.setAttribute('aria-pressed', String(index === 0));
        study.hidden = index !== 0;
        button.addEventListener('click', () => {
            studies.forEach((panel, i) => {
                panel.hidden = i !== index;
                switches.children[i].setAttribute('aria-pressed', String(i === index));
            });
        });
        switches.append(button);
    });
    switches.hidden = false;

    const dialog = document.getElementById('wc-tour');
    const play = document.querySelector('.wc-play');
    const video = dialog.querySelector('video');
    if (dialog.showModal) {
        play.addEventListener('click', event => {
            event.preventDefault();
            if (!video.src) video.src = play.href;
            dialog.showModal();
            video.play().catch(() => {});
        });
        dialog.addEventListener('close', () => video.pause());
        dialog.addEventListener('click', event => {
            if (event.target === dialog) dialog.close();
        });
    }
})();
