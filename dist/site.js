const form = document.querySelector('[data-filter]');
if (form) {
  const entries = [...document.querySelectorAll('[data-project]')];
  const category = form.elements.area;
  const search = form.elements.q;
  const count = document.querySelector('[data-count]');
  const empty = document.querySelector('[data-empty]');
  const normalize = value => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
  const params = new URLSearchParams(location.search);
  const initialCategory = params.get('area');
  if ([...category.options].some(option => option.value === initialCategory)) category.value = initialCategory;
  search.value = params.get('q') ?? '';

  function update(writeUrl) {
    const terms = normalize(search.value).split(/\s+/);
    let shown = 0;
    for (const entry of entries) {
      const text = normalize(entry.textContent + ' ' + entry.dataset.tech);
      entry.hidden = Boolean(category.value && entry.dataset.project !== category.value) ||
        terms.some(term => !text.includes(term));
      shown += Number(!entry.hidden);
    }
    count.textContent = shown === 1 ? '1 ficha' : shown + ' fichas';
    empty.hidden = shown > 0;
    if (writeUrl) {
      const url = new URL(location.href);
      for (const control of [category, search]) {
        if (control.value.trim()) url.searchParams.set(control.name, control.value.trim());
        else url.searchParams.delete(control.name);
      }
      history.replaceState(history.state, '', url);
    }
  }

  form.hidden = false;
  form.addEventListener('input', () => update(true));
  form.addEventListener('submit', event => {
    event.preventDefault();
    update(true);
  });
  form.addEventListener('reset', () => queueMicrotask(() => update(true)));
  document.querySelector('[data-clear]').addEventListener('click', () => {
    form.reset();
    search.focus();
  });
  update(false);
}
