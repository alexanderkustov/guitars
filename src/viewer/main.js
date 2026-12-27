import { instruments as collection } from '../collection.js';

const container = document.getElementById('canvas-container');
const viewer = document.getElementById('viewer');
const setup = document.getElementById('setup');
const tools = document.getElementById('tools');
const neighbors = document.getElementById('neighbors');
const hint = document.getElementById('hint');

let hintHidden = false;
function hideHint() {
  if (!hintHidden) {
    hintHidden = true;
    hint.classList.add('hidden');
  }
}
let catalogOpen = false;
let stage;
let unavailable = false;
let loadingTimer;

const position = document.getElementById('position');
const instrumentEl = document.getElementById('instrument');
const prevNameEl = document.getElementById('prev-name');
const nextNameEl = document.getElementById('next-name');
const setupSummary = document.getElementById('setup-summary');
const setupList = document.getElementById('setup-list');
const swatchRail = document.getElementById('swatch-rail');
const swatchTip = document.getElementById('swatch-tip');
const openCatalogBtn = document.getElementById('open-catalog');
const catalogOverlay = document.getElementById('catalog-overlay');
const catalogCloseBtn = document.getElementById('catalog-close');
const catalogCountEl = document.getElementById('catalog-count');
const catalogSearchEl = document.getElementById('catalog-search');
const catalogSearchClearBtn = document.getElementById('catalog-search-clear');
const catalogFiltersEl = document.getElementById('catalog-filters');
const catalogBodyEl = document.getElementById('catalog-body');
const groupTypeBtn = document.getElementById('group-type');
const groupBrandBtn = document.getElementById('group-brand');

const CATEGORY_META = [
  { key: '6-string', label: '6-String Electric' },
  { key: '7-string', label: '7-String / Extended Range' },
  { key: 'nylon', label: 'Nylon / Hybrid' }
];

// Resolve the link before building the first set of visible models.
const requested = new URLSearchParams(location.search).get('guitar')?.trim().toLowerCase();
let current = Math.max(0, collection.findIndex(entry => entry.id === requested));
let activeFilter = 'all';
let groupMode = 'type';
let searchQuery = '';

function renderDetails(entry) {
  document.getElementById('setup-title').textContent = entry.name;
  setupSummary.textContent = entry.summary || 'Guitar details';
  setupList.replaceChildren();
  for (const [label, value] of (entry.details || [])) {
    const dt = document.createElement('dt');
    dt.textContent = label;
    const dd = document.createElement('dd');
    dd.textContent = value;
    setupList.append(dt, dd);
  }
}

function entrySearchText(entry) {
  if (!entry._searchText) {
    const parts = [
      entry.name,
      entry.brand,
      entry.category,
      entry.summary,
      ...(entry.tags || []),
      entry.placeholder ? 'placeholder awaiting photos' : 'modeled',
      ...(entry.details || []).flat()
    ];
    entry._searchText = parts.filter(Boolean).join(' ').toLowerCase();
  }
  return entry._searchText;
}

function matchesFilter(entry, filterKey) {
  if (filterKey === 'all') return true;
  if (filterKey === 'placeholders') return Boolean(entry.placeholder);
  if (filterKey === 'ibanez') return entry.brand === 'Ibanez';
  return entry.category === filterKey;
}

// Build compact finish-swatch rail once
const swatchButtons = [];
{
  let prevGroup = null;
  collection.forEach((entry, idx) => {
    const groupKey = entry.placeholder ? 'placeholder' : entry.category;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'swatch-btn';
    if (entry.placeholder) btn.classList.add('is-placeholder');
    if (prevGroup && prevGroup !== groupKey) btn.classList.add('group-gap');
    prevGroup = groupKey;
    const num = String(idx + 1).padStart(2, '0');
    btn.setAttribute('aria-label', `${num} ${entry.name}`);

    const pill = document.createElement('span');
    pill.className = 'swatch-pill';
    pill.style.background = entry.swatch || '#888';
    btn.appendChild(pill);

    const showTip = () => {
      swatchTip.textContent = `${num} · ${entry.name}`;
      swatchTip.classList.add('visible');
    };
    const hideTip = () => {
      swatchTip.classList.remove('visible');
    };
    btn.addEventListener('mouseenter', showTip);
    btn.addEventListener('mouseleave', hideTip);
    btn.addEventListener('focus', showTip);
    btn.addEventListener('blur', hideTip);
    btn.addEventListener('click', () => selectInstrument(idx));

    swatchRail.appendChild(btn);
    swatchButtons.push(btn);
  });
}

function updateSwatchRail() {
  swatchButtons.forEach((btn, idx) => {
    if (idx === current) btn.setAttribute('aria-current', 'true');
    else btn.removeAttribute('aria-current');
  });
}

const FILTER_DEFS = [
  { key: 'all', label: 'All' },
  { key: '6-string', label: '6-String' },
  { key: '7-string', label: '7-String' },
  { key: 'nylon', label: 'Nylon' },
  { key: 'ibanez', label: 'Ibanez' },
  { key: 'placeholders', label: 'Awaiting Photos' }
];

function renderCatalogFilters() {
  catalogFiltersEl.replaceChildren();
  for (const f of FILTER_DEFS) {
    const count = collection.filter(e => matchesFilter(e, f.key)).length;
    if (f.key === 'placeholders' && count === 0) continue;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'filter-chip';
    btn.setAttribute('aria-pressed', String(activeFilter === f.key));
    btn.innerHTML = `<span>${f.label}</span><span class="chip-count">${count}</span>`;
    btn.addEventListener('click', () => {
      activeFilter = f.key;
      for (const chip of catalogFiltersEl.children) {
        chip.setAttribute('aria-pressed', String(chip === btn));
      }
      renderCatalogGrid();
    });
    catalogFiltersEl.appendChild(btn);
  }
}

function createCatalogCard(entry, idx) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'catalog-card';
  if (idx === current) btn.classList.add('is-current');
  if (entry.placeholder) btn.classList.add('is-placeholder');

  const thumb = document.createElement('div');
  thumb.className = 'card-thumb';
  const image = new Image();
  image.alt = ''; // The card already names the instrument.
  image.decoding = 'async';
  image.draggable = false;
  image.onerror = () => {
    image.remove();
    thumb.style.background = entry.swatch;
  };
  image.src = new URL(`./thumbnails/${entry.id}.webp`, document.baseURI).href;
  thumb.appendChild(image);

  const info = document.createElement('div');
  info.className = 'card-info';

  const top = document.createElement('div');
  top.className = 'card-top';
  const num = document.createElement('span');
  num.className = 'card-num';
  num.textContent = String(idx + 1).padStart(2, '0');
  const brand = document.createElement('span');
  brand.textContent = entry.brand || 'Guitar';
  top.append(num, brand);

  if (idx === current) {
    const badge = document.createElement('span');
    badge.className = 'card-status active';
    badge.textContent = 'Viewing';
    top.appendChild(badge);
  } else if (entry.placeholder) {
    const badge = document.createElement('span');
    badge.className = 'card-status placeholder';
    badge.textContent = 'Placeholder';
    top.appendChild(badge);
  }

  const name = document.createElement('div');
  name.className = 'card-name';
  name.textContent = entry.name;

  const sub = document.createElement('div');
  sub.className = 'card-sub';
  sub.textContent = entry.summary || '';

  const tagsWrap = document.createElement('div');
  tagsWrap.className = 'card-tags';
  for (const t of (entry.tags || []).slice(0, 3)) {
    const tag = document.createElement('span');
    tag.className = 'card-tag';
    tag.textContent = t;
    tagsWrap.appendChild(tag);
  }

  info.append(top, name, sub, tagsWrap);
  btn.append(thumb, info);

  btn.addEventListener('click', () => {
    selectInstrument(idx);
    setCatalogOpen(false);
  });
  return btn;
}

function renderCatalogGrid() {
  const q = searchQuery.trim().toLowerCase();
  const matched = collection
    .map((entry, idx) => ({ entry, idx }))
    .filter(({ entry }) => matchesFilter(entry, activeFilter))
    .filter(({ entry }) => !q || entrySearchText(entry).includes(q));

  catalogCountEl.textContent = matched.length === collection.length
    ? `${collection.length} guitars`
    : `${matched.length} of ${collection.length} guitars`;

  catalogBodyEl.replaceChildren();
  if (!matched.length) {
    const empty = document.createElement('div');
    empty.className = 'catalog-empty';
    empty.textContent = 'No guitars match that filter or search.';
    catalogBodyEl.appendChild(empty);
    return;
  }

  const sections = [];
  if (groupMode === 'brand') {
    const byBrand = new Map();
    for (const item of matched) {
      const b = item.entry.brand || 'Other';
      if (!byBrand.has(b)) byBrand.set(b, []);
      byBrand.get(b).push(item);
    }
    const sortedBrands = [...byBrand.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
    for (const [brand, items] of sortedBrands) {
      sections.push({ label: `${brand} (${items.length})`, items });
    }
  } else {
    const modeled = matched.filter(({ entry }) => !entry.placeholder);
    const placeholders = matched.filter(({ entry }) => entry.placeholder);
    for (const cat of CATEGORY_META) {
      const items = modeled.filter(({ entry }) => entry.category === cat.key);
      if (items.length) sections.push({ label: `${cat.label} (${items.length})`, items });
    }
    if (placeholders.length) {
      sections.push({ label: `Awaiting Photos (${placeholders.length})`, items: placeholders });
    }
  }

  for (const sec of sections) {
    const wrap = document.createElement('section');
    const head = document.createElement('div');
    head.className = 'catalog-section-head';
    head.textContent = sec.label;
    const grid = document.createElement('div');
    grid.className = 'catalog-grid';
    for (const { entry, idx } of sec.items) {
      grid.appendChild(createCatalogCard(entry, idx));
    }
    wrap.append(head, grid);
    catalogBodyEl.appendChild(wrap);
  }
}

function setCatalogOpen(open, focusSearch = false) {
  catalogOpen = open;
  viewer.inert = open;
  stage?.setPaused(open);
  catalogOverlay.classList.toggle('open', open);
  catalogOverlay.setAttribute('aria-hidden', String(!open));
  openCatalogBtn.setAttribute('aria-expanded', String(open));
  if (open) {
    hideHint();
    renderCatalogFilters();
    renderCatalogGrid();
    if (focusSearch) {
      requestAnimationFrame(() => {
        if (!catalogOpen) return;
        catalogSearchEl.focus();
        catalogSearchEl.select();
      });
    } else {
      const activeCard = catalogBodyEl.querySelector('.catalog-card.is-current');
      if (activeCard) {
        activeCard.scrollIntoView({ block: 'nearest' });
        activeCard.focus({ preventScroll: true });
      } else {
        catalogCloseBtn.focus();
      }
    }
  } else {
    openCatalogBtn.focus();
  }
}

function updateStage(step = 0) {
  const n = collection.length;
  const prevIdx = (current - 1 + n) % n;
  const nextIdx = (current + 1) % n;
  const entry = collection[current];
  document.title = `${entry.name} — Guitar Collection`;
  instrumentEl.textContent = entry.name;
  document.getElementById('maker').textContent = entry.brand;
  const model = document.getElementById('model');
  const name = entry.name.startsWith(entry.brand + ' ') ? entry.name.slice(entry.brand.length + 1) : entry.name;
  model.textContent = name.replace(' · ', ' ');
  model.className = name.length > 18 ? 'wide' : name.length > 14 ? 'long' : '';
  const type = entry.category === 'nylon' ? 'Nylon hybrid' : `${entry.strings}-string electric`;
  const { fretCount } = entry.factory;
  const detail = entry.tuning?.name || (fretCount && `${fretCount} frets`);
  const facts = [type, detail].filter(Boolean).map(text => {
    const span = document.createElement('span');
    span.textContent = text;
    return span;
  });
  document.getElementById('facts').replaceChildren(...facts);
  prevNameEl.textContent = collection[prevIdx].name;
  nextNameEl.textContent = collection[nextIdx].name;
  renderDetails(entry);
  const number = document.createElement('b');
  number.textContent = String(current + 1).padStart(2, '0');
  position.replaceChildren(number, ' / ' + String(n).padStart(2, '0'));
  updateSwatchRail();
  if (catalogOpen) renderCatalogGrid();
  showInstrument(entry, step);
}

function selectInstrument(targetIndex, stepHint = null) {
  const n = collection.length;
  const next = ((targetIndex % n) + n) % n;
  if (next === current) return;
  const forward = (next - current + n) % n;
  const backward = (current - next + n) % n;
  const dir = stepHint ?? (forward <= backward ? 1 : -1);
  current = next;
  updateStage(dir);
  // Keep the current view shareable without adding a history entry per click.
  const url = new URL(location.href);
  url.searchParams.set('guitar', collection[current].id);
  history.replaceState(history.state, '', url);
}

function navigate(step) {
  selectInstrument(current + step, step);
}

document.getElementById('prev').onclick = () => navigate(-1);
document.getElementById('next').onclick = () => navigate(1);
openCatalogBtn.onclick = () => setCatalogOpen(!catalogOpen);
catalogCloseBtn.onclick = () => setCatalogOpen(false);
catalogOverlay.addEventListener('click', e => {
  if (e.target === catalogOverlay) setCatalogOpen(false);
});
catalogSearchEl.addEventListener('input', () => {
  searchQuery = catalogSearchEl.value;
  catalogSearchClearBtn.classList.toggle('visible', searchQuery.length > 0);
  renderCatalogGrid();
});
catalogSearchClearBtn.addEventListener('click', () => {
  searchQuery = '';
  catalogSearchEl.value = '';
  catalogSearchClearBtn.classList.remove('visible');
  renderCatalogGrid();
  catalogSearchEl.focus();
});
groupTypeBtn.addEventListener('click', () => {
  groupMode = 'type';
  groupTypeBtn.setAttribute('aria-pressed', 'true');
  groupBrandBtn.setAttribute('aria-pressed', 'false');
  renderCatalogGrid();
});
groupBrandBtn.addEventListener('click', () => {
  groupMode = 'brand';
  groupBrandBtn.setAttribute('aria-pressed', 'true');
  groupTypeBtn.setAttribute('aria-pressed', 'false');
  renderCatalogGrid();
});

window.addEventListener('keydown', event => {
  if (setup.open) return;
  if (event.altKey || event.metaKey || event.ctrlKey) return;
  const inInput = event.target instanceof HTMLElement && event.target.matches('input, textarea');
  if (event.key === 'Escape' && catalogOpen) {
    event.preventDefault();
    setCatalogOpen(false);
    return;
  }
  if (inInput) return;
  if (event.key === 'g' || event.key === 'G') {
    event.preventDefault();
    setCatalogOpen(!catalogOpen);
    return;
  }
  if (event.key === '/') {
    event.preventDefault();
    setCatalogOpen(true, true);
    return;
  }
  if (catalogOpen) return;
  if (event.key === 'ArrowLeft') navigate(-1);
  if (event.key === 'ArrowRight') navigate(1);
});

// Catalogue controls stay available while the optional 3D stage starts or fails.
const preview = document.getElementById('preview');
const notice = document.getElementById('viewer-notice');
const status = document.getElementById('viewer-status');
const retry = document.getElementById('retry');
const light = document.getElementById('cycle-studio');

function setView(view, message = '') {
  clearTimeout(loadingTimer);
  container.dataset.view = view;
  container.setAttribute('aria-busy', String(view === 'loading'));
  notice.hidden = !message;
  status.textContent = message;
  retry.hidden = view !== 'static';
  light.hidden = hint.hidden = tools.hidden = view !== 'interactive';
  if (view === 'static' && neighbors.getAttribute('aria-pressed') === 'true') setNeighbors(false);
}

function showPreview() {
  const entry = collection[current];
  const image = new Image();
  image.alt = entry.name;
  image.hidden = true;
  preview.replaceChildren(image);
  setView('loading', 'Loading preview…');
  image.onload = () => {
    if (!image.isConnected) return;
    image.hidden = false;
    setView('static', unavailable ? '3D unavailable · Static view' : '3D model unavailable · Static view');
  };
  image.onerror = () => {
    if (!image.isConnected) return;
    image.remove();
    setView('static', 'Preview unavailable. You can still browse the collection.');
  };
  image.src = new URL(`./fallbacks/${entry.id}.webp`, document.baseURI).href;
}

function showInstrument(entry, step) {
  if (unavailable) return showPreview();
  preview.replaceChildren();
  if (!entry.slot || container.dataset.view !== 'interactive') {
    setView('loading', `Loading ${entry.name}…`);
    // A stalled chunk should not leave the user waiting indefinitely.
    loadingTimer = setTimeout(() => {
      if (!entry.slot) showPreview();
    }, 12000);
  }
  stage?.select(current, step);
}

function disableStage(error) {
  if (unavailable) return;
  unavailable = true;
  if (error) console.warn('3D viewer unavailable', error);
  showPreview();
  container.querySelector('canvas')?.remove();
  const failedStage = stage;
  stage = null;
  failedStage?.stop();
}

async function startStage() {
  try {
    const canvas = document.createElement('canvas');
    canvas.addEventListener('webglcontextlost', () => disableStage(), { once: true });
    const context = canvas.getContext('webgl2', { powerPreference: 'high-performance' });
    // The HDR scene, bloom and mirror need renderable half-float targets.
    if (!context || !(context.getExtension('EXT_color_buffer_float') ||
        context.getExtension('EXT_color_buffer_half_float'))) return disableStage();
    const { createStage } = await import('./stage.js');
    if (unavailable) return;
    container.appendChild(canvas);
    stage = createStage(canvas, context, {
      navigate, hideHint,
      onReady() {
        preview.replaceChildren();
        setView('interactive');
      },
      onModelFailure: showPreview,
      onFailure: disableStage
    });
    stage.setPaused(catalogOpen);
    stage.select(current);
  } catch (error) {
    disableStage(error);
  }
}

document.getElementById('open-setup').onclick = () => {
  setup.showModal();
  setup.scrollTop = 0;
};
setup.addEventListener('click', event => {
  if (event.target === setup && event.clientX > setup.getBoundingClientRect().right) setup.close();
});
document.getElementById('zoom-in').onclick = () => stage?.zoom(0.8);
document.getElementById('zoom-out').onclick = () => stage?.zoom(1.25);
document.getElementById('reset-view').onclick = () => stage?.reset();
function setNeighbors(show) {
  viewer.classList.toggle('lineup', show);
  neighbors.setAttribute('aria-pressed', String(show));
  neighbors.setAttribute('aria-label', show ? 'Hide side guitars' : 'Show side guitars');
  stage?.setNeighbors(show);
  hideHint();
}
neighbors.onclick = () => setNeighbors(!viewer.classList.contains('lineup'));
matchMedia('(max-aspect-ratio: 1/1), (max-height: 540px)').addEventListener('change', event => {
  if (event.matches && viewer.classList.contains('lineup')) setNeighbors(false);
});
light.onclick = () => stage?.cycleStudio();
retry.onclick = () => location.reload();
updateStage();
startStage();
