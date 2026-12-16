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

  // Use the archive as the source for all paper details. Without JS, the
  // milestone links still point to the original, shareable article IDs.
  function enableTimeline(row) {
    const panel = row.querySelector('.milestone-panel');
    const copy = panel.querySelector('.milestone-copy');
    let selected;

    function closePanel(restoreFocus = false) {
      if (!selected) return;
      selected.setAttribute('aria-expanded', 'false');
      panel.hidden = true;
      if (restoreFocus) selected.focus({ preventScroll: true });
      selected = null;
    }

    // Keep all dates in view on phones while one year's work fills the width.
    const timeline = row.querySelector('.research-milestones');
    const steps = [...timeline.children];
    const years = document.createElement('div');
    years.className = 'timeline-years';
    years.setAttribute('role', 'group');
    years.setAttribute('aria-labelledby', timeline.getAttribute('aria-labelledby'));
    const controls = steps.map(step => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'milestone-year';
      button.setAttribute('aria-controls', step.id);
      button.append(step.querySelector('time').cloneNode(true));
      button.addEventListener('click', () => timeline.scrollTo({ left: step.offsetLeft }));
      years.append(button);
      return button;
    });
    timeline.before(years);
    function showYear(current) {
      if (!steps[current] || steps[current].classList.contains('is-current')) return;
      controls.forEach((control, i) => {
        steps[i].classList.toggle('is-current', i === current);
        control.setAttribute('aria-pressed', String(i === current));
      });
      if (selected && !steps[current].contains(selected)) closePanel();
    }
    showYear(0);
    timeline.addEventListener('scroll', () => {
      const range = timeline.scrollWidth - timeline.clientWidth;
      if (!range) return;
      showYear(Math.round(timeline.scrollLeft / range * (steps.length - 1)));
    });

    for (const link of row.querySelectorAll('a.milestone-work')) {
      const article = document.getElementById(link.hash.slice(1));
      const details = article?.querySelector('.archive-paper-copy');
      if (!details) continue;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = link.className;
      button.append(...link.childNodes);
      button.setAttribute('aria-expanded', 'false');
      button.setAttribute('aria-controls', panel.id);
      link.replaceWith(button);
      button.addEventListener('click', () => {
        const collapse = selected === button;
        closePanel();
        if (collapse) return;
        selected = button;
        button.setAttribute('aria-expanded', 'true');
        const parts = details.querySelectorAll('h4, .publication-summary, .work-links');
        copy.replaceChildren(...Array.from(parts, part => part.cloneNode(true)));
        panel.hidden = false;
      });
    }
    panel.querySelector('.milestone-close').addEventListener('click', () => closePanel(true));
    row.addEventListener('keydown', event => {
      if (event.key === 'Escape') closePanel(true);
    });
  }
  document.querySelectorAll('.research-row').forEach(enableTimeline);

  // Filter the curated catalog by first release. The full archive retains
  // its venue dates and independent text search.
  const releaseYear = document.querySelector('[data-release-year]');
  const selectedCount = document.querySelector('[data-selected-count]');
  const curated = [...document.querySelectorAll('[data-research-work]')];
  const groups = [...document.querySelectorAll('.roadmap-thread')].map(group => ({
    group,
    count: group.querySelector('[data-thread-count]'),
    rows: [...group.querySelectorAll('[data-research-work]')]
  }));
  const firstYear = row => row.querySelector('time').dateTime.slice(0, 4);
  for (const year of [...new Set(curated.map(firstYear))].sort().reverse()) {
    releaseYear.add(new Option(year, year));
  }
  releaseYear.closest('label').hidden = false;
  document.querySelector('.archive-jump').hidden = false;

  function filterByRelease(year) {
    releaseYear.value = year;
    for (const row of curated) row.hidden = !!year && firstYear(row) !== year;
    for (const item of groups) {
      const count = item.rows.filter(row => !row.hidden).length;
      if (year && item.wasOpen === undefined) item.wasOpen = item.group.open;
      item.group.hidden = count === 0;
      item.group.open = year ? count > 0 : item.wasOpen;
      if (!year) delete item.wasOpen;
      item.count.textContent = count + (count === 1 ? ' work' : ' works');
    }
    selectedCount.textContent = curated.filter(row => !row.hidden).length + ' selected';
  }
  releaseYear.addEventListener('change', () => filterByRelease(releaseYear.value));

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
    if (releaseYear.value && target.closest('.roadmap-catalog')) {
      filterByRelease('');
      needsScroll = true;
    }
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

  const newsFilters = document.querySelector('.news-filters');
  const newsButtons = [...newsFilters.querySelectorAll('button')];
  const recentNews = document.querySelector('.news-panel > ul');
  const newsArchive = document.querySelector('.news-archive');
  const earlierNews = newsArchive?.querySelector('ul');
  const recentLimit = recentNews.children.length;
  const newsItems = [...document.querySelectorAll('[data-news-kind]')];

  // Keep the first screen of each category in date order, including older releases.
  function showNews(kind) {
    const matches = newsItems.filter(item => kind === 'all' || item.dataset.newsKind === kind);
    recentNews.replaceChildren(...matches.slice(0, recentLimit));
    if (newsArchive) {
      earlierNews.replaceChildren(...matches.slice(recentLimit));
      newsArchive.hidden = matches.length <= recentLimit;
      newsArchive.open = false;
    }
    for (const button of newsButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.newsFilter === kind));
    }
  }
  for (const button of newsButtons) {
    button.addEventListener('click', () => showNews(button.dataset.newsFilter));
  }
  newsFilters.hidden = false;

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
  let printNews;
  window.addEventListener('beforeprint', () => {
    const collapsible = [...document.querySelectorAll('.full-work-archive, .news-archive')];
    printState = collapsible.map(details => [details, details.open]);
    printNews = newsFilters.querySelector('[aria-pressed="true"]').dataset.newsFilter;
    showNews('all');
    for (const [details] of printState) details.open = true;
    for (const paper of papers) paper.hidden = false;
    for (const year of years) year.hidden = false;
  });
  window.addEventListener('afterprint', () => {
    if (printNews) showNews(printNews);
    for (const [details, open] of printState) details.open = open;
    printState = [];
    filterPapers();
  });
})();
