(() => {
  const normalize = text => text.toLocaleLowerCase('ru').replaceAll('ё', 'е').replace(/\s+/g, ' ').trim();
  const content = document.querySelector('.next-prices-content');
  const groups = [...document.querySelectorAll('.next-prices-group')];
  const links = [...document.querySelectorAll('[data-price-category]')];
  const filters = [...document.querySelectorAll('[data-audience]')];
  const search = document.querySelector('.next-prices-search input');
  const status = document.querySelector('[data-prices-status]');
  const empty = document.querySelector('[data-prices-empty]');
  let audience = 'all';
  let selected = groups[0].id;
  const rows = new Map(groups.map(group => [group, [...group.querySelectorAll('[data-price-audience]')].map(row => ({ element:row, text:normalize(group.querySelector('h2').textContent + ' ' + row.textContent), audiences:row.dataset.priceAudience.split(' ') }))]));

  function render(save = true) {
    const query = normalize(search.value);
    const available = [];
    for (const group of groups) {
      let count = 0;
      for (const row of rows.get(group)) {
        row.element.hidden = !(audience === 'all' || row.audiences.includes(audience)) || !row.text.includes(query);
        if (!row.element.hidden) count++;
      }
      if (count) available.push(group);
      links.find(link => link.dataset.priceCategory === group.id).hidden = count === 0;
    }
    if (!available.some(group => group.id === selected) && available.length) selected = available[0].id;
    let visibleRows = 0;
    for (const group of groups) {
      group.hidden = !available.includes(group) || (!query && group.id !== selected);
      if (!group.hidden) visibleRows += rows.get(group).filter(row => !row.element.hidden).length;
    }
    for (const link of links) {
      if (link.dataset.priceCategory === selected) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
    for (const filter of filters) filter.setAttribute('aria-pressed', String(filter.dataset.audience === audience));
    empty.hidden = available.length > 0;
    status.textContent = visibleRows ? `Показано позиций: ${visibleRows}` : 'Услуги не найдены';
    if (save) {
      const url = new URL(location.href);
      if (audience === 'all') url.searchParams.delete('audience');
      else url.searchParams.set('audience', audience);
      if (search.value.trim()) url.searchParams.set('q', search.value.trim());
      else url.searchParams.delete('q');
      url.hash = selected;
      history.replaceState(null, '', url);
    }
  }
  function restore() {
    const url = new URL(location.href);
    audience = ['children', 'adults'].includes(url.searchParams.get('audience')) ? url.searchParams.get('audience') : 'all';
    search.value = url.searchParams.get('q') || '';
    selected = groups.find(group => '#' + group.id === url.hash)?.id || groups[0].id;
    render(false);
  }
  for (const filter of filters) filter.addEventListener('click', () => { audience = filter.dataset.audience; render(); });
  for (const link of links) link.addEventListener('click', event => {
    event.preventDefault();
    selected = link.dataset.priceCategory;
    search.value = '';
    render();
    document.getElementById(selected + '-title').focus({ preventScroll:true });
  });
  search.form.addEventListener('submit', event => event.preventDefault());
  search.addEventListener('input', () => render());
  window.addEventListener('popstate', restore);
  window.addEventListener('hashchange', restore);
  content.classList.add('is-enhanced');
  document.body.classList.add('next-prices-page-ready');
  restore();
})();
