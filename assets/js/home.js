(() => {
  const archive = document.querySelector('.publication-archive');
  const papers = [...archive.querySelectorAll('[data-paper]')];
  const years = [...archive.querySelectorAll('[data-work-year]')];
  const query = archive.querySelector('[data-paper-query]');
  const resultCount = archive.querySelector('[data-paper-count]');
  const emptyResult = archive.querySelector('[data-paper-empty]');
  const searchText = papers.map(paper => (
    paper.dataset.shortTitle + ' ' + paper.textContent
  ).toLowerCase());

  function filterPapers() {
    const terms = query.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    let visible = 0;
    papers.forEach((paper, index) => {
      paper.hidden = !terms.every(term => searchText[index].includes(term));
      if (!paper.hidden) visible += 1;
    });
    for (const year of years) {
      year.hidden = !year.querySelector('[data-paper]:not([hidden])');
    }
    resultCount.textContent = visible === 1 ? '1 work' : visible + ' works';
    emptyResult.hidden = visible > 0;
  }

  query.closest('label').hidden = false;
  query.addEventListener('input', filterPapers);

  function revealLinkedItem() {
    let id;
    try {
      id = decodeURIComponent(window.location.hash.slice(1));
    } catch {
      return;
    }
    const target = document.getElementById(id);
    if (!target) return;

    let needsScroll = false;
    if (query.value && (target.matches('[data-work-year]') || (target.matches('[data-paper]') && target.hidden))) {
      query.value = '';
      filterPapers();
      needsScroll = true;
    }

    for (let panel = target.closest('details'); panel; panel = panel.parentElement.closest('details')) {
      if (panel.open) continue;
      panel.open = true;
      needsScroll = true;
    }

    if (needsScroll) {
      requestAnimationFrame(() => target.scrollIntoView({ block: 'start', behavior: 'instant' }));
    }
  }

  revealLinkedItem();
  window.addEventListener('hashchange', revealLinkedItem);

  const roadmap = document.querySelector('[data-roadmap]');

  for (const stage of roadmap.querySelectorAll('.roadmap-stage')) {
    const detail = stage.querySelector('.roadmap-detail');
    const links = [...stage.querySelectorAll('[data-map-node]')];

    for (const link of links) {
      const template = document.getElementById('map-detail-' + link.dataset.mapNode);
      if (!template) continue;
      link.setAttribute('aria-controls', detail.id);
      link.setAttribute('aria-expanded', 'false');

      link.addEventListener('click', event => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();

        const open = link.getAttribute('aria-expanded') !== 'true';
        for (const other of links) other.setAttribute('aria-expanded', String(other === link && open));
        detail.hidden = !open;
        detail.replaceChildren(...(open ? [template.content.cloneNode(true)] : []));
        if (open && detail.getBoundingClientRect().bottom > window.innerHeight) {
          detail.scrollIntoView({ block: 'nearest' });
        }
      });
    }
  }

  const navLinks = [...document.querySelectorAll('.site-nav a')];
  const navSections = navLinks.map(link => document.getElementById(link.hash.slice(1)));
  const header = document.querySelector('.site-header');
  let framePending = false;

  function updateNavigation() {
    const offset = header.getBoundingClientRect().bottom + 24;
    let current = -1;
    navSections.forEach((section, index) => {
      if (section && section.getBoundingClientRect().top <= offset) current = index;
    });
    navLinks.forEach((link, index) => {
      if (index === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    framePending = false;
  }

  function scheduleNavigation() {
    if (framePending) return;
    framePending = true;
    requestAnimationFrame(updateNavigation);
  }

  window.addEventListener('scroll', scheduleNavigation, { passive: true });
  window.addEventListener('resize', scheduleNavigation, { passive: true });
  document.addEventListener('toggle', scheduleNavigation, true);
  updateNavigation();

  const dialog = document.querySelector('.publication-lightbox');
  const dialogImage = dialog.querySelector('.lightbox-image');
  const dialogTitle = dialog.querySelector('#lightbox-title');
  const dialogCaption = dialog.querySelector('#lightbox-caption');
  const source = dialog.querySelector('.lightbox-source');
  let imageTrigger;

  document.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link) return;
    if (link.getAttribute('href')?.startsWith('#') && link.hash === window.location.hash) {
      revealLinkedItem();
    }
    if (!link.matches('[data-publication-image]') || typeof dialog.showModal !== 'function') return;
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    event.preventDefault();
    imageTrigger = link;
    const thumb = link.querySelector('img');
    dialogImage.alt = thumb.alt;
    dialogImage.src = link.href;
    dialogTitle.textContent = link.dataset.title;
    dialogCaption.textContent = link.dataset.caption;
    source.href = link.dataset.source;
    source.textContent = link.dataset.sourceLabel + ' ↗';
    dialog.showModal();
    document.body.classList.add('image-viewer-open');
  });

  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    document.body.classList.remove('image-viewer-open');
    if (imageTrigger) imageTrigger.focus({ preventScroll: true });
  });

  let printState = [];
  window.addEventListener('beforeprint', () => {
    const collapsible = [...document.querySelectorAll('.news-archive')];
    printState = collapsible.map(details => [details, details.open]);
    for (const [details] of printState) details.open = true;
    for (const paper of papers) paper.hidden = false;
    for (const year of years) year.hidden = false;
  });
  window.addEventListener('afterprint', () => {
    for (const [details, open] of printState) details.open = open;
    printState = [];
    filterPapers();
  });
})();
