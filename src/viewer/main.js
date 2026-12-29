import { instruments as collection } from '../collection.js';
import { inches, installedSpecs } from '../specifications.js';
import { catalogItem, filterLabel, filters, modelName, queryCatalog } from './catalog.js';
import { HOTSPOT_ORDER, HOTSPOT_VIEWS, hotspotLabel, hotspotSpec } from './hotspots.js';
import { createLuthierPanel } from './luthier.js';
import { createExhibition } from './exhibition.js';
import { skeletonFamily, skeletonPaths } from './skeletons.js';

const container = document.getElementById('canvas-container');
const viewer = document.getElementById('viewer');
const setup = document.getElementById('setup');
const tools = document.getElementById('tools');
const neighbors = document.getElementById('neighbors');
const camera = document.getElementById('camera');
const cameraViews = document.getElementById('camera-views');
const views = [...cameraViews.querySelectorAll('button')];
const hotspotsEl = document.getElementById('hotspots');
const hotspotsToggle = document.getElementById('hotspots-toggle');
const hotspotCardEl = document.getElementById('hotspot-card');
const hotspotCategoryEl = document.getElementById('hotspot-category');
const hotspotTitleEl = document.getElementById('hotspot-title');
const hotspotSubtitleEl = document.getElementById('hotspot-subtitle');
const hotspotSpecsEl = document.getElementById('hotspot-specs');
const hint = document.getElementById('hint');
const luthierToggle = document.getElementById('luthier-toggle');
const luthier = createLuthierPanel(showLuthierView, () => closeLuthier(true));
let currentView = 'home';
let previousView = 'home';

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
let hotspotsEnabled = false;
let activeHotspot = null;
let lastHotspotPositions = null;
let lastHotspotWidth = 0;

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
const catalogSort = document.getElementById('catalog-sort');
const catalogClear = document.getElementById('catalog-clear');
const toggleFilters = document.getElementById('toggle-filters');
const cardTemplate = document.getElementById('catalog-card');
const catalogItems = collection.map(catalogItem);

const CATEGORY_META = [
  { key: '6-string', label: '6-String Electric' },
  { key: '7-string', label: '7-String / Extended Range' },
  { key: 'nylon', label: 'Nylon / Hybrid' }
];

// Resolve the link before building the first set of visible models.
const requested = new URLSearchParams(location.search).get('guitar')?.trim().toLowerCase();
let current = Math.max(0, collection.findIndex(entry => entry.id === requested));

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

function thumbnailUrl(entry) {
  return new URL(`./thumbnails/${entry.id}.webp`, document.baseURI).href;
}

function showSwatchTip(btn, entry, num) {
  if (btn.contains(swatchTip) && !swatchTip.hidden) return;
  const thumb = swatchTip.querySelector('.tip-thumb');
  const image = new Image();
  image.alt = '';
  image.onerror = () => image.remove();
  image.src = thumbnailUrl(entry);
  thumb.style.background = entry.swatch;
  thumb.replaceChildren(image);
  const model = modelName(entry);
  const title = entry.finish && model.endsWith(entry.finish)
    ? model.slice(0, -entry.finish.length).replace(/ · $/, '').trimEnd() : model;
  swatchTip.querySelector('.tip-maker').textContent = `${num} · ${entry.brand}`;
  swatchTip.querySelector('.tip-model').textContent = title;
  swatchTip.querySelector('.tip-finish').textContent = entry.finish;
  btn.append(swatchTip);
  swatchTip.hidden = false;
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
    const finish = entry.finish && !entry.name.includes(entry.finish) ? `, ${entry.finish}` : '';
    btn.setAttribute('aria-label', `${num} ${entry.name}${finish}`);

    const pill = document.createElement('span');
    pill.className = 'swatch-pill';
    pill.style.background = entry.swatch || '#888';
    btn.appendChild(pill);

    const showTip = () => showSwatchTip(btn, entry, num);
    const hideTip = () => {
      if (btn.contains(swatchTip)) swatchTip.hidden = true;
    };
    btn.addEventListener('mouseenter', showTip);
    btn.addEventListener('mouseleave', hideTip);
    btn.addEventListener('focus', showTip);
    btn.addEventListener('blur', hideTip);
    btn.addEventListener('click', () => {
      hideTip();
      selectInstrument(idx);
    });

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

const menus = {};
for (const [key, label] of Object.entries(filters)) {
  const wrap = document.createElement('label');
  wrap.className = 'catalog-filter';
  const caption = document.createElement('span');
  caption.setAttribute('aria-hidden', 'true');
  const menu = document.createElement('select');
  menu.id = `filter-${key}`;
  menu.setAttribute('aria-label', label);
  menu.add(new Option('All', ''));
  const values = [...new Set(catalogItems.map(item => item.fields[key]))];
  values.sort((a, b) => filterLabel(key, a).localeCompare(filterLabel(key, b), 'en'));
  for (const value of values) menu.add(new Option(filterLabel(key, value), value));
  menus[key] = { menu, caption, wrap };
  wrap.append(caption, menu);
  catalogClear.before(wrap);
}

function createCatalogCard({ entry, index, model, fields, date }) {
  const btn = cardTemplate.content.firstElementChild.cloneNode(true);
  const active = index === current;
  if (active) {
    btn.classList.add('is-current');
    btn.setAttribute('aria-current', 'true');
  }
  const image = btn.querySelector('img');
  image.onerror = () => {
    btn.querySelector('.card-thumb').style.background = entry.swatch;
    image.remove();
  };
  image.src = thumbnailUrl(entry);
  btn.querySelector('.card-status').textContent = active ? 'On stage'
    : entry.placeholder ? 'Awaiting photos' : String(index + 1).padStart(2, '0');
  btn.querySelector('.card-maker').textContent = entry.manufacturer;
  btn.querySelector('.card-name').textContent = model;
  btn.querySelector('.card-country').textContent = entry.country;
  btn.querySelector('.card-date').textContent = date ?? '';
  btn.querySelector('.card-specs').textContent = [
    `${entry.strings}-string${entry.category === 'nylon' ? ' nylon' : ''}`,
    filterLabel('pickups', fields.pickups), filterLabel('bridge', fields.bridge)
  ].join(' · ');
  btn.addEventListener('click', () => {
    setCatalogOpen(false);
    selectInstrument(index);
  });
  return btn;
}

function catalogSections(results) {
  if (catalogSort.value === 'brand') {
    const byBrand = new Map();
    for (const item of results) {
      const brand = item.entry.manufacturer;
      if (!byBrand.has(brand)) byBrand.set(brand, []);
      byBrand.get(brand).push(item);
    }
    return [...byBrand].sort(([a, left], [b, right]) =>
      right.length - left.length || a.localeCompare(b));
  }
  if (catalogSort.value === 'type') {
    const sections = CATEGORY_META.map(({ key, label }) =>
      [label, results.filter(({ entry }) => !entry.placeholder && entry.category === key)]);
    sections.push(['Awaiting photos', results.filter(item => item.entry.placeholder)]);
    return sections.filter(([, items]) => items.length);
  }
  return [[null, results]];
}

function renderCatalogGrid() {
  const query = catalogSearchEl.value;
  const selected = Object.fromEntries(Object.entries(menus).map(([key, { menu }]) => [key, menu.value]));
  const { results, counts } = queryCatalog(catalogItems, query, selected, catalogSort.value);
  const active = Object.values(selected).filter(Boolean).length;
  document.getElementById('filter-count').textContent = active || '';
  catalogClear.disabled = !active && !query;
  catalogSearchClearBtn.hidden = !query;
  catalogCountEl.textContent = results.length === collection.length
    ? `${collection.length} guitars`
    : `${results.length} of ${collection.length} guitars`;

  for (const [key, { menu, caption, wrap }] of Object.entries(menus)) {
    wrap.classList.toggle('active', Boolean(menu.value));
    caption.textContent = menu.value ? filterLabel(key, menu.value) : filters[key];
    const total = [...counts[key].values()].reduce((sum, count) => sum + count, 0);
    for (const option of menu.options) {
      const label = option.value ? filterLabel(key, option.value) : 'All';
      const count = option.value ? counts[key].get(option.value) ?? 0 : total;
      option.text = `${label} (${count})`;
    }
  }

  catalogBodyEl.replaceChildren();
  catalogBodyEl.scrollTop = 0;
  if (!results.length) {
    const empty = document.createElement('div');
    empty.className = 'catalog-empty';
    empty.textContent = 'No guitars match your search and filters.';
    const clear = document.createElement('button');
    clear.type = 'button';
    clear.textContent = 'Clear search and filters';
    clear.addEventListener('click', clearCatalog);
    empty.append(clear);
    catalogBodyEl.append(empty);
    return;
  }

  for (const [label, items] of catalogSections(results)) {
    const wrap = document.createElement('section');
    if (label) {
      const head = document.createElement('h3');
      head.className = 'catalog-section-head';
      head.textContent = `${label} (${items.length})`;
      wrap.append(head);
    }
    const grid = document.createElement('div');
    grid.className = 'catalog-grid';
    grid.append(...items.map(createCatalogCard));
    wrap.append(grid);
    catalogBodyEl.append(wrap);
  }
}

function setCatalogOpen(open, focusSearch = false) {
  if (open) {
    swatchTip.hidden = true;
    dismissBootSplash();
    cameraViews.hidePopover?.();
  }
  catalogOpen = open;
  viewer.inert = open;
  stage?.setPaused(open);
  catalogOverlay.classList.toggle('open', open);
  catalogOverlay.setAttribute('aria-hidden', String(!open));
  openCatalogBtn.setAttribute('aria-expanded', String(open));
  if (open) {
    hideHint();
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

function renderFacts(entry) {
  const { scaleLengthMm: scale, fretCount, pickups, bridge } = installedSpecs(entry);
  const type = entry.category === 'nylon' ? 'Nylon hybrid' : `${entry.strings}-string`;
  let length;
  if (scale) {
    if (typeof scale === 'object') length = `${inches(scale.bass)}″–${inches(scale.treble)}″`;
    else length = entry.category === 'nylon' ? `${scale} mm` : `${inches(scale)}″`;
  }
  const configuration = pickups && filterLabel('pickups', pickups.configuration);
  const facts = [
    type, length && `${length} scale`,
    entry.tuning?.name || (fretCount && `${fretCount} frets`)
  ].filter(Boolean);
  // A reference to the labelled list only announces its label in some browsers.
  document.getElementById('stage-summary').textContent = [
    entry.summary, facts.join(', '), configuration && `Pickup configuration ${configuration}`, bridge?.model
  ].filter(Boolean).join('. ');
  if (configuration) facts.push(configuration);
  document.getElementById('facts').replaceChildren(...facts.map(text => {
    const item = document.createElement('li');
    item.textContent = text;
    return item;
  }));
}

function updateStage(step = 0) {
  swatchTip.hidden = true;
  const n = collection.length;
  const prevIdx = (current - 1 + n) % n;
  const nextIdx = (current + 1) % n;
  const entry = collection[current];
  luthier.available(entry);
  cameraViews.querySelector('[data-view="headstock"] span').textContent =
    entry.shape === 'headless' ? 'String locks' : 'Headstock';
  cameraViews.querySelector('[data-view="pickups"] span').textContent =
    entry.category === 'nylon' ? 'Piezo saddles' : 'Pickups';
  document.title = `${entry.name} — The Vault`;
  // Preserve the catalogue name even when the maker is an extra label (e.g. Dean).
  instrumentEl.setAttribute('aria-label', entry.name);
  document.getElementById('maker').textContent = entry.brand;
  const name = modelName(entry);
  instrumentEl.className = name.length > 18 ? 'wide' : name.length > 14 ? 'long' : '';
  const model = document.getElementById('model');
  const [title, variant] = name.split(' · ');
  model.textContent = title;
  if (variant) {
    const suffix = document.createElement('span');
    suffix.textContent = variant;
    model.append(' ', suffix);
  }
  renderFacts(entry);
  prevNameEl.textContent = collection[prevIdx].name;
  nextNameEl.textContent = collection[nextIdx].name;
  renderDetails(entry);
  updateHotspotLabels(entry);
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
  closeLuthier();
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
function clearCatalog() {
  for (const { menu } of Object.values(menus)) menu.value = '';
  catalogSearchEl.value = '';
  renderCatalogGrid();
  catalogSearchEl.focus();
}
catalogClear.addEventListener('click', clearCatalog);
catalogFiltersEl.addEventListener('change', renderCatalogGrid);
catalogSort.addEventListener('change', renderCatalogGrid);
toggleFilters.addEventListener('click', () => {
  const expanded = catalogFiltersEl.classList.toggle('expanded');
  toggleFilters.setAttribute('aria-expanded', String(expanded));
});
catalogSearchEl.addEventListener('input', renderCatalogGrid);
catalogSearchEl.addEventListener('keydown', event => {
  if (event.isComposing || (event.key !== 'ArrowDown' && event.key !== 'Enter')) return;
  const first = catalogBodyEl.querySelector('.catalog-card');
  if (!first) return;
  // Selecting restores focus to Browse all. Don't activate that button with the same Enter.
  event.preventDefault();
  if (event.key === 'ArrowDown') first.focus();
  else first.click();
});
catalogSearchClearBtn.addEventListener('click', () => {
  catalogSearchEl.value = '';
  renderCatalogGrid();
  catalogSearchEl.focus();
});
catalogBodyEl.addEventListener('keydown', event => {
  if (!event.target.matches('.catalog-card') || event.altKey || event.ctrlKey || event.metaKey) return;
  if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
  event.preventDefault();
  const cards = [...catalogBodyEl.querySelectorAll('.catalog-card')];
  const index = cards.indexOf(event.target);
  if (event.key === 'ArrowLeft') return cards[index - 1]?.focus();
  if (event.key === 'ArrowRight') return cards[index + 1]?.focus();

  // Groups can have incomplete rows. Find the closest column in the adjacent row.
  const step = event.key === 'ArrowUp' ? -1 : 1;
  let next;
  for (let i = index + step; cards[i]; i += step) {
    const card = cards[i];
    if (card.offsetTop === event.target.offsetTop) continue;
    if (next && card.offsetTop !== next.offsetTop) break;
    next = card;
    if (step * (card.offsetLeft - event.target.offsetLeft) >= 0) break;
  }
  next?.focus();
});

const hotspotPins = new Map();
for (const key of HOTSPOT_ORDER) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'hotspot-pin';
  btn.dataset.hotspot = key;
  btn.setAttribute('aria-pressed', 'false');
  btn.hidden = true;
  const dot = document.createElement('span');
  dot.className = 'hotspot-dot';
  dot.setAttribute('aria-hidden', 'true');
  const tag = document.createElement('span');
  tag.className = 'hotspot-tag';
  btn.append(dot, tag);
  btn.addEventListener('click', () => selectHotspot(key));
  hotspotsEl.appendChild(btn);
  hotspotPins.set(key, { btn, tag, x: NaN, y: NaN, visible: false, behind: false, alignLeft: false });
}

function renderHotspotCard(entry, key) {
  const spec = hotspotSpec(entry, key);
  const idx = HOTSPOT_ORDER.indexOf(key) + 1;
  hotspotCategoryEl.textContent = spec.label;
  hotspotTitleEl.textContent = spec.title;
  hotspotSubtitleEl.textContent = `${entry.name} · ${idx} / ${HOTSPOT_ORDER.length}`;
  hotspotSpecsEl.replaceChildren();
  for (const [label, value] of spec.rows) {
    const dt = document.createElement('dt');
    dt.textContent = label;
    const dd = document.createElement('dd');
    dd.textContent = value;
    hotspotSpecsEl.append(dt, dd);
  }
}

function updateHotspotLabels(entry) {
  for (const [key, { btn, tag }] of hotspotPins) {
    const label = hotspotLabel(entry, key);
    btn.setAttribute('aria-label', `Inspect ${label.toLowerCase()}`);
    tag.textContent = label;
  }
  if (activeHotspot) renderHotspotCard(entry, activeHotspot);
}

function syncHotspotsVisibility() {
  const show = container.dataset.view === 'interactive' && hotspotsEnabled && !viewer.classList.contains('lineup');
  hotspotsEl.hidden = !show;
  if (!show && activeHotspot) clearHotspot();
  else if (show && lastHotspotPositions) updateHotspotPositions(lastHotspotPositions, lastHotspotWidth);
}

function clearHotspot(restoreFocus = false) {
  const previous = activeHotspot;
  activeHotspot = null;
  for (const { btn } of hotspotPins.values()) btn.setAttribute('aria-pressed', 'false');
  hotspotCardEl.hidden = true;
  viewer.classList.remove('inspecting');
  if (lastHotspotPositions) updateHotspotPositions(lastHotspotPositions, lastHotspotWidth);
  if (restoreFocus && previous) {
    const pin = hotspotPins.get(previous);
    if (pin && !pin.btn.hidden && !hotspotsEl.hidden) pin.btn.focus();
  }
}

function selectHotspot(key) {
  if (activeHotspot === key) {
    clearHotspot();
    return;
  }
  if (!hotspotsEnabled) setHotspotsEnabled(true);
  if (viewer.classList.contains('lineup')) setNeighbors(false);
  cameraViews.hidePopover?.();
  hideHint();
  activeHotspot = key;
  for (const [pinKey, { btn }] of hotspotPins) {
    btn.setAttribute('aria-pressed', String(pinKey === key));
  }
  renderHotspotCard(collection[current], key);
  hotspotCardEl.hidden = false;
  hotspotCardEl.scrollTop = 0;
  viewer.classList.add('inspecting');
  const targetView = HOTSPOT_VIEWS[key];
  const matching = views.find(button => button.dataset.view === targetView) ?? null;
  markView(matching, targetView);
  stage?.setView(targetView);
}

function stepHotspot(delta) {
  const index = activeHotspot ? HOTSPOT_ORDER.indexOf(activeHotspot) : 0;
  const next = HOTSPOT_ORDER[(index + delta + HOTSPOT_ORDER.length) % HOTSPOT_ORDER.length];
  selectHotspot(next);
}

function setHotspotsEnabled(enabled) {
  if (enabled) closeLuthier();
  if (enabled && viewer.classList.contains('lineup')) setNeighbors(false);
  hotspotsEnabled = enabled;
  hotspotsToggle.setAttribute('aria-checked', String(enabled));
  if (!enabled) clearHotspot();
  stage?.setHotspotsEnabled(enabled);
  syncHotspotsVisibility();
  hideHint();
}

const wordmarkEl = document.querySelector('.wordmark');

function overlapsRect(x, y, rect, pad = 10) {
  return rect && x >= rect.left - pad && x <= rect.right + pad &&
    y >= rect.top - pad && y <= rect.bottom + pad;
}

function updateHotspotPositions(positions, viewportWidth) {
  lastHotspotPositions = positions;
  lastHotspotWidth = viewportWidth;
  if (hotspotsEl.hidden) return;
  const maxY = hotspotsEl.clientHeight - 16;
  const blockers = [
    wordmarkEl.getBoundingClientRect(),
    openCatalogBtn.getBoundingClientRect(),
    !hotspotsToggle.hidden && hotspotsToggle.getBoundingClientRect(),
    !light.hidden && light.getBoundingClientRect(),
    !tools.hidden && tools.getBoundingClientRect(),
    !hotspotCardEl.hidden && hotspotCardEl.getBoundingClientRect()
  ].filter(Boolean);
  for (const [key, state] of hotspotPins) {
    const pos = positions.get(key);
    const occluded = Boolean(pos && blockers.some(rect => overlapsRect(pos.x, pos.y, rect)));
    const visible = Boolean(pos?.visible && pos.y <= maxY && !occluded);
    const behind = Boolean(pos?.behind);
    const alignLeft = Boolean(pos && pos.x > viewportWidth - 210);
    if (state.visible !== visible) {
      state.visible = visible;
      state.btn.hidden = !visible;
    }
    if (!visible) continue;
    if (state.x !== pos.x || state.y !== pos.y) {
      state.x = pos.x;
      state.y = pos.y;
      state.btn.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
    }
    if (state.behind !== behind) {
      state.behind = behind;
      state.btn.classList.toggle('is-behind', behind);
    }
    if (state.alignLeft !== alignLeft) {
      state.alignLeft = alignLeft;
      state.btn.classList.toggle('align-left', alignLeft);
    }
  }
}

function markView(button, viewName = button?.dataset.view) {
  currentView = viewName ?? 'home';
  if (luthier.open) luthier.cameraChanged(currentView);
  for (const view of views) view.setAttribute('aria-pressed', String(view === button));
  camera.classList.toggle('active', Boolean(button));
  viewer.classList.toggle('detail', ['body', 'headstock', 'tuners', 'pickups', 'bridge', 'fretboard', 'controls', 'exploded'].includes(viewName));
}

function showLuthierView(key) {
  markView(views.find(button => button.dataset.view === key), key);
  stage?.setView(key);
}

function closeLuthier(restoreFocus = false) {
  if (!luthier.open) return;
  luthier.stop();
  showLuthierView(previousView);
  if (restoreFocus) luthierToggle.focus({ preventScroll: true });
}

function toggleLuthier() {
  if (luthier.open) return closeLuthier(true);
  if (tools.hidden || luthierToggle.hidden) return;
  cameraViews.hidePopover?.();
  if (viewer.classList.contains('lineup')) setNeighbors(false);
  if (hotspotsEnabled) setHotspotsEnabled(false);
  previousView = currentView;
  luthier.start(collection[current], stage);
}
luthierToggle.onclick = toggleLuthier;

function chooseView(button) {
  cameraViews.hidePopover?.();
  if (viewer.classList.contains('lineup')) setNeighbors(false);
  clearHotspot();
  markView(button);
  stage?.setView(button.dataset.view);
}

views.forEach((button, index) => {
  button.setAttribute('aria-keyshortcuts', String(index + 1));
  button.querySelector('kbd').setAttribute('aria-hidden', 'true');
  button.addEventListener('click', () => chooseView(button));
});
cameraViews.addEventListener('toggle', () => {
  if (cameraViews.matches(':popover-open')) {
    (cameraViews.querySelector('[aria-pressed="true"]') ?? views[0]).focus();
  }
});
cameraViews.addEventListener('keydown', event => {
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
  event.preventDefault();
  const index = views.indexOf(event.target) + (event.key === 'ArrowDown' ? 1 : -1);
  views[(index + views.length) % views.length].focus();
});

let beforeExhibition;
const exhibition = createExhibition({
  viewer, container, navigate,
  setRotation: enabled => stage?.setAutoRotate(enabled),
  onEnter() {
    cameraViews.hidePopover?.();
    closeLuthier();
    beforeExhibition = { view: currentView, lineup: viewer.classList.contains('lineup'), hotspotsEnabled };
    if (beforeExhibition.lineup) setNeighbors(false);
    if (hotspotsEnabled) setHotspotsEnabled(false);
    chooseView(views[0]);
  },
  onExit() {
    if (unavailable) return;
    const { view, lineup, hotspotsEnabled } = beforeExhibition;
    markView(views.find(button => button.dataset.view === view), view);
    stage?.setView(view);
    if (lineup && neighbors.offsetWidth) setNeighbors(true);
    if (hotspotsEnabled) setHotspotsEnabled(true);
  }
});

window.addEventListener('keydown', event => {
  if (event.altKey || event.metaKey || event.ctrlKey) return;
  if (exhibition.active) return exhibition.handleKey(event);
  if (event.key === 'Escape' && !swatchTip.hidden) {
    swatchTip.hidden = true;
    return;
  }
  if (setup.open) return;
  const inInput = event.target instanceof HTMLElement && event.target.matches('input, textarea');
  if (event.key === 'Escape' && catalogOpen) {
    event.preventDefault();
    setCatalogOpen(false);
    return;
  }
  if (inInput && !event.target.matches('#luthier input')) return;
  if (luthier.open && event.key === 'Escape' && !catalogOpen && !(cameraViews.hidePopover && cameraViews.matches(':popover-open'))) {
    closeLuthier(true);
    return;
  }
  if (inInput && event.key.toLowerCase() !== 'l') return;
  if ((event.key === 'g' || event.key === 'G') && !(event.target instanceof HTMLSelectElement)) {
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
  if (!event.repeat && event.key.toLowerCase() === 'e') return exhibition.enter();
  if (!tools.hidden && /^[1-8]$/.test(event.key)) {
    if (!event.repeat) chooseView(views[Number(event.key) - 1]);
    return;
  }
  if (cameraViews.hidePopover && cameraViews.matches(':popover-open')) return;
  if (!event.repeat && event.key.toLowerCase() === 'l') toggleLuthier();
  if (event.key === 'Escape' && activeHotspot) {
    event.preventDefault();
    clearHotspot(true);
    return;
  }
  if (!tools.hidden && !event.repeat && event.key.toLowerCase() === 'h') setHotspotsEnabled(!hotspotsEnabled);
  if (!tools.hidden && !event.repeat && event.key.toLowerCase() === 'i') stage?.toggleInspection();
  if (event.key === 'ArrowLeft') navigate(-1);
  if (event.key === 'ArrowRight') navigate(1);
});

// Catalogue controls stay available while the optional 3D stage starts or fails.
const preview = document.getElementById('preview');
const bootSplash = document.getElementById('boot-splash');
const stageLoader = document.getElementById('stage-loader');
const skeletonBody = document.getElementById('skeleton-body');
const skeletonClipPath = document.getElementById('skeleton-clip-path');
const skeletonDetails = document.getElementById('skeleton-details');
const stagePoster = stageLoader.querySelector('.stage-poster');
const notice = document.getElementById('viewer-notice');
const status = document.getElementById('viewer-status');
const retry = document.getElementById('retry');
const light = document.getElementById('cycle-studio');

let bootDismissed = false;
const bootTimer = setTimeout(() => dismissBootSplash(), 2500);

function dismissBootSplash() {
  if (bootDismissed || !bootSplash) return;
  bootDismissed = true;
  clearTimeout(bootTimer);
  bootSplash.classList.add('is-dismissed');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    bootSplash.hidden = true;
  } else {
    bootSplash.addEventListener('transitionend', event => {
      if (event.target === bootSplash) bootSplash.hidden = true;
    }, { once: true });
    setTimeout(() => { bootSplash.hidden = true; }, 520);
  }
}

let posterId = null;
let posterRequestId = 0;

function updateSkeleton(entry) {
  const family = skeletonFamily(entry.shape);
  if (stageLoader.dataset.shape === family) return;
  const { body, details } = skeletonPaths(entry.shape);
  stageLoader.dataset.shape = family;
  skeletonBody.setAttribute('d', body);
  skeletonClipPath.setAttribute('d', body);
  skeletonDetails.setAttribute('d', details);
}

function clearPoster() {
  posterRequestId++;
  posterId = null;
  stageLoader.classList.remove('has-poster');
  stagePoster.classList.remove('loaded');
  stagePoster.onload = stagePoster.onerror = null;
  stagePoster.removeAttribute('src');
}

function loadPoster(entry) {
  if (posterId === entry.id && stageLoader.classList.contains('has-poster')) return;
  const requestId = ++posterRequestId;
  posterId = entry.id;
  stageLoader.classList.remove('has-poster');
  stagePoster.classList.remove('loaded');
  const url = thumbnailUrl(entry);
  const reveal = () => {
    if (requestId !== posterRequestId || container.dataset.view !== 'loading') return;
    stageLoader.classList.add('has-poster');
    stagePoster.classList.add('loaded');
  };
  stagePoster.onload = reveal;
  stagePoster.onerror = () => {
    if (requestId !== posterRequestId) return;
    posterId = null;
    stageLoader.classList.remove('has-poster');
    stagePoster.classList.remove('loaded');
  };
  stagePoster.src = url;
  if (stagePoster.complete && stagePoster.naturalWidth) reveal();
}

function setView(view, message = '') {
  clearTimeout(loadingTimer);
  if (view !== 'loading') {
    posterRequestId++;
    if (!bootDismissed) {
      if (view === 'interactive' && !matchMedia('(prefers-reduced-motion: reduce)').matches && document.fonts?.ready) {
        Promise.race([document.fonts.ready, new Promise(resolve => setTimeout(resolve, 150))]).then(dismissBootSplash);
      } else {
        dismissBootSplash();
      }
    }
  }
  container.dataset.view = view;
  exhibition.refresh();
  container.setAttribute('aria-busy', String(view === 'loading'));
  notice.hidden = !message;
  notice.classList.toggle('is-loading', view === 'loading');
  status.textContent = message;
  retry.hidden = view !== 'static';
  light.hidden = hotspotsToggle.hidden = hint.hidden = tools.hidden = view !== 'interactive';
  if (tools.hidden) cameraViews.hidePopover?.();
  if (view === 'static') {
    luthier.stop();
    markView(null);
  }
  if (view === 'static' && neighbors.getAttribute('aria-pressed') === 'true') setNeighbors(false);
  syncHotspotsVisibility();
}

function showPreview() {
  const entry = collection[current];
  updateSkeleton(entry);
  if (posterId !== entry.id) clearPoster();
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
  updateSkeleton(entry);
  if (unavailable) return showPreview();
  preview.replaceChildren();
  if (!entry.slot || container.dataset.view !== 'interactive') {
    setView('loading', `Loading ${entry.name}…`);
    if (!entry.slot) loadPoster(entry);
    else clearPoster();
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
  exhibition.exit();
  if (error) console.warn('3D viewer unavailable', error);
  showPreview();
  container.querySelector('canvas')?.remove();
  const failedStage = stage;
  stage = null;
  failedStage?.stop();
}

function probeWebGL2() {
  try {
    const canvas = document.createElement('canvas');
    canvas.addEventListener('webglcontextlost', () => disableStage(), { once: true });
    const context = canvas.getContext('webgl2', { powerPreference: 'high-performance' });
    // The HDR scene, bloom and mirror need renderable half-float targets.
    if (!context || !(context.getExtension('EXT_color_buffer_float') ||
        context.getExtension('EXT_color_buffer_half_float'))) return null;
    return { canvas, context };
  } catch {
    return null;
  }
}

async function startStage({ canvas, context }) {
  try {
    const { createStage } = await import('./stage.js');
    if (unavailable) return;
    container.appendChild(canvas);
    stage = createStage(canvas, context, {
      navigate, hideHint,
      onHotspotsUpdate: updateHotspotPositions,
      onReady(view) {
        markView(views.find(button => button.dataset.view === view) ?? null, view);
        preview.replaceChildren();
        setView('interactive');
      },
      onModelFailure: showPreview,
      onFailure: disableStage
    });
    stage.setHotspotsEnabled(hotspotsEnabled);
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
document.getElementById('reset-view').onclick = () => {
  luthier.stop();
  clearHotspot();
  markView(null);
  stage?.reset();
};
hotspotsToggle.onclick = () => setHotspotsEnabled(!hotspotsEnabled);
document.getElementById('hotspot-prev').onclick = () => stepHotspot(-1);
document.getElementById('hotspot-next').onclick = () => stepHotspot(1);
document.getElementById('hotspot-close').onclick = () => clearHotspot(true);
function setNeighbors(show) {
  if (show) {
    closeLuthier();
    if (hotspotsEnabled) setHotspotsEnabled(false);
    else clearHotspot();
    markView(null);
  }
  viewer.classList.toggle('lineup', show);
  neighbors.setAttribute('aria-pressed', String(show));
  neighbors.setAttribute('aria-label', show ? 'Hide side guitars' : 'Show side guitars');
  stage?.setNeighbors(show);
  syncHotspotsVisibility();
  hideHint();
}
neighbors.onclick = () => setNeighbors(!viewer.classList.contains('lineup'));
matchMedia('(max-aspect-ratio: 1/1), (max-height: 540px)').addEventListener('change', event => {
  if (event.matches && viewer.classList.contains('lineup')) setNeighbors(false);
});
light.onclick = () => stage?.cycleStudio();
retry.onclick = () => location.reload();
const webgl = probeWebGL2();
if (!webgl) unavailable = true;
updateStage();
if (webgl) startStage(webgl);
