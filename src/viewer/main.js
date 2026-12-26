import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { setupStudio, STUDIO_PRESETS } from './studio.js';
import { instruments as collection, loadInstrument } from '../collection.js';
import { optimizeModel } from './optimizeModel.js';

// =========================================================================
// 1. RENDERER, SCENE, CAMERA & CONTROLS
// =========================================================================
const container = document.getElementById('canvas-container');
document.getElementById('setup').open = window.innerWidth >= 900;
const hint = document.getElementById('hint');

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance'
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(0x040507, 1);
renderer.toneMapping = THREE.AgXToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
  34,
  window.innerWidth / window.innerHeight,
  0.02,
  30
);
camera.position.set(0.0, 0.08, 2.32);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.enableRotate = false;
controls.enablePan = false;
controls.minDistance = 0.38;
controls.maxDistance = 3.8;
controls.zoomSpeed = 0.9;
controls.target.set(0.0, 0.02, -0.01);
controls.update();

let hintHidden = false;
function hideHint() {
  if (!hintHidden) {
    hintHidden = true;
    hint.classList.add('hidden');
  }
}
controls.addEventListener('start', () => {
  hideHint();
  requestRender(false);
});

// =========================================================================
// 2. ARCHITECTURAL STUDIO ENVIRONMENT, PLANAR REFLECTOR & 16-BIT HDR OPTICS
// =========================================================================
const studio = setupStudio(renderer, scene, camera);

let rafId = 0;
let needsRender = false;
let lastTime = performance.now();
let catalogOpen = false;

function requestRender(dirtyShadows = false) {
  if (dirtyShadows) studio.markShadowsDirty();
  needsRender = true;
  if (!rafId && !catalogOpen) {
    lastTime = performance.now();
    rafId = requestAnimationFrame(animate);
  }
}

const presetKeys = Object.keys(STUDIO_PRESETS);
let presetIdx = 0;
const studioLabelEl = document.getElementById('studio-label');
document.getElementById('cycle-studio').onclick = () => {
  presetIdx = (presetIdx + 1) % presetKeys.length;
  const key = presetKeys[presetIdx];
  studio.applyPreset(key);
  studioLabelEl.textContent = STUDIO_PRESETS[key].label;
  requestRender(true);
};

// =========================================================================
// 3. COLLECTION STAGE, CATALOG OVERLAY & DEMAND-DRIVEN RENDERING
// =========================================================================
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

// Compact SVG mask data URIs for crisp per-body silhouette cards (zero WebGL cost)
function svgMaskUri(pathD) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 56"><path fill="white" d="${pathD}"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
const SILHOUETTE_MASKS = {
  iceman: {
    neck: svgMaskUri('M18.2 26 L18.5 7 L15 2.5 L21.5 1.5 L21.5 7 L21.8 26 Z'),
    body: svgMaskUri('M17.5 23 C14 24 10 25 8.5 28 C7.5 31 10 34 9.5 38 C7 42 5.5 47 8.5 50.5 C12 53.5 17 53.5 20.5 55 C21.5 52.5 26 52 29.5 50 C33 48 33 43.5 30 39 C28.5 36.5 29.5 33 32 28 C34 24 34 20.5 31.5 20.5 C29.5 20.5 28 22.5 27.5 23.8 C28.5 24 27 25.5 25.5 27.5 C24 29 22.5 28.5 22.2 23 Z')
  },
  rg: {
    neck: svgMaskUri('M18 25 L18.4 7 L16.2 4.5 L22.2 1.2 L23 3.2 L21.6 7 L22 25 Z'),
    body: svgMaskUri('M17.6 22 C16.5 25 14 25 13 21.5 C12 18.5 10 19.5 9.2 23.5 C8.5 27.5 10.5 31.5 10.2 35 C8.5 39 7 44 8.5 48 C10.5 52 15 53.5 20 53.5 C25 53.5 29.5 52 31.5 48 C33 44 31.5 39 29.8 35 C29.5 31.5 31.5 28.5 31 24.5 C30.5 21 28.5 21.5 27.5 24.5 C26.5 27 23.5 27 22.4 23 Z')
  },
  slim: {
    neck: svgMaskUri('M18 25 L18.4 7 L16.5 4.2 L22.4 1.5 L23 3.5 L21.6 7 L22 25 Z'),
    body: svgMaskUri('M17.6 23 C16.2 25.5 14 25 13 22 C12 19 9.8 20.5 9.4 24.5 C9 28.5 11.2 32 10.8 35.5 C9 39.5 7.6 44.5 9.5 48.5 C11.5 52 15.5 53.5 20 53.5 C24.5 53.5 28.5 52 30.5 48.5 C32.4 44.5 31 39.5 29.2 35.5 C28.8 32 30.8 29 30.5 25.2 C30 22 28.2 22.2 27.2 25 C26 27.5 23.5 27.5 22.4 23.5 Z')
  },
  strat: {
    neck: svgMaskUri('M18.2 25 L18.4 7.5 C16.5 6.5 17 2.2 20 1.6 C22.8 1.1 24.4 3.4 23.2 5.8 L21.8 8 L21.8 25 Z'),
    body: svgMaskUri('M17.6 22.5 C16 25 14.2 24.5 13.4 21 C12.4 17.8 10 18.2 9.2 22.5 C8.5 26.5 10.8 31.5 10.4 35.5 C8.5 39.5 7.2 44.5 9.2 48.8 C11.2 52.5 15.5 53.8 20.5 53.5 C25.5 53.2 29.8 51.2 31.6 47 C33.2 43 31.2 38.5 29.5 34.5 C29.2 31.2 31.4 28.5 30.8 25 C30.2 22.2 28 22.5 27 25.2 C25.8 27.5 23.6 27 22.4 23.5 Z')
  },
  blade: {
    neck: svgMaskUri('M17.8 25 L18.2 7 L15.5 5 L22.5 1 L23.5 3 L21.8 7 L22.2 25 Z'),
    body: svgMaskUri('M17.4 23.5 L14.5 26 L11 19 L7.5 25.5 L10.8 35.5 L6.5 46 L10.5 52 L20 54 L29.5 52 L33.5 46 L29.2 35.5 L32 27 L29 21.5 L25.5 27.5 L22.6 24.5 Z')
  },
  headless: {
    neck: svgMaskUri('M17.8 25 L18.3 6 L21.7 6 L22.2 25 Z'),
    body: svgMaskUri('M17.5 22.5 C15 21 12.5 20.5 10.8 22.8 C9 25.5 9.5 31 10.5 34.5 C9 38.5 8 44 10 48.2 C11.8 51.5 14.5 52.5 16.8 52.5 L17.6 50.5 L22.4 50.5 L23.2 52.5 C26 52.5 28.8 51 30.2 47.8 C31.8 43.8 30.5 38.5 29.2 35 C29.2 31.5 31.2 28 29.8 25.2 C28.5 23.2 26 24.5 24.5 26.5 C23.2 27.5 22.5 25.5 22.2 23.5 Z')
  },
  jp: {
    neck: svgMaskUri('M17.8 25 L18.2 7 L16.2 4.5 L20 1.8 L23.6 4.2 L21.8 7 L22.2 25 Z'),
    body: svgMaskUri('M17.5 22.5 C16 25 13.8 24.2 12.8 20.2 C11.8 17.5 9.5 18.8 9.2 23.2 C8.8 27.5 10.8 31.5 10.5 35.5 C8.5 40 7.2 45 9.4 49 C11.4 52.4 15.5 53.8 20 53.8 C24.8 53.8 29 52.2 31 48.5 C32.8 44.5 31 39.2 29.5 35.2 C29.2 31.5 31.2 28.5 30.4 24.8 C29.6 22 27.8 22.8 26.8 25.4 C25.6 27.6 23.5 27 22.4 23.5 Z')
  },
  nylon: {
    neck: svgMaskUri('M17.8 23 L18 8 L16.8 2.5 L23.2 2.5 L22 8 L22.2 23 Z'),
    body: svgMaskUri('M17.6 21.5 C13 21.5 9.8 24.5 9.8 29 C9.8 32 11.2 34.2 11.2 36.2 C9 39.5 7.4 43.8 9 48 C10.8 52 15 53.8 20 53.8 C25 53.8 29.2 52 31 48 C32.6 43.8 31 39.5 28.8 36.2 C28.8 34.2 30.2 32 30.2 29 C30.2 25.2 27.5 23.5 25.5 25.5 C24.2 26.8 22.8 25.5 22.4 22.5 Z')
  },
  single: {
    neck: svgMaskUri('M18 24 L18.2 7.5 L16.4 2.2 L23.6 2.2 L21.8 7.5 L22 24 Z'),
    body: svgMaskUri('M17.6 22 C12.5 22 9.4 25.5 9.6 30.2 C9.8 33 11.4 34.8 11.2 36.8 C9 40 7.6 44.5 9.4 48.5 C11.2 52.2 15.2 53.8 20 53.8 C24.8 53.8 28.8 52.2 30.6 48.5 C32.4 44.5 31 40 28.8 36.8 C28.6 34.8 30.5 32.2 30.2 28.5 C29.8 25.8 27.6 25.2 26.5 27.2 C25.2 29 23 27.8 22.4 23.5 Z')
  },
  double: {
    neck: svgMaskUri('M18 25 L18.3 7 L16.6 4.2 L20 1.8 L23.4 4.2 L21.7 7 L22 25 Z'),
    body: svgMaskUri('M17.6 22.5 C16 25 14 24.5 13 20.8 C12 18 9.8 18.8 9.2 23 C8.6 27 10.8 31.5 10.4 35.5 C8.5 39.8 7.5 44.8 9.5 48.8 C11.5 52.2 15.5 53.6 20 53.6 C24.5 53.6 28.5 52.2 30.5 48.8 C32.5 44.8 31.5 39.8 29.6 35.5 C29.2 31.5 31.4 28 30.6 24.5 C29.8 21.8 27.8 22.2 26.8 25 C25.6 27.2 23.4 27 22.4 23.5 Z')
  }
};

const CATEGORY_META = [
  { key: '6-string', label: '6-String Electric' },
  { key: '7-string', label: '7-String / Extended Range' },
  { key: 'nylon', label: 'Nylon / Hybrid' }
];

// Resolve the link before building the first set of visible models.
const requested = new URLSearchParams(location.search).get('guitar')?.trim().toLowerCase();
let current = Math.max(0, collection.findIndex(entry => entry.id === requested));
let showNeighbors = true;
let targetSpinX = 0;
let targetSpinY = 0;
let activeFilter = 'all';
let groupMode = 'type';
let searchQuery = '';
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

function ensureSlot(index) {
  const entry = collection[index];
  if (entry.slot) return Promise.resolve(entry);
  if (!entry.slotPromise) {
    entry.slotPromise = loadInstrument(entry)
      .then(model => {
        optimizeModel(model);
        entry.model = model;
        const slot = new THREE.Group();
        slot.add(model);
        slot.userData.collectionIndex = index;
        entry.slot = slot;
        entry.target = { x: 0, y: 0, z: 0, rotX: 0, rotY: 0, scale: 1 };
        return entry;
      })
      .catch(err => {
        entry.slotPromise = null;
        console.error(`Failed to load instrument "${entry.id}"`, err);
        return null;
      });
  }
  return entry.slotPromise;
}

function renderDetails(entry) {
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

function slotTransform(role) {
  if (role === 0) return { x: 0, y: 0, z: 0, rotX: 0, rotY: 0, scale: 1 };
  return {
    x: role * 0.68,
    y: -0.025,
    z: -0.68,
    rotX: 0,
    rotY: -role * 0.28,
    scale: 0.76
  };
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
      renderCatalogFilters();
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
  const silWrap = document.createElement('div');
  silWrap.className = 'card-sil-wrap';
  const masks = SILHOUETTE_MASKS[entry.shape] || SILHOUETTE_MASKS.rg;

  const neck = document.createElement('div');
  neck.className = 'card-sil-neck';
  neck.style.webkitMaskImage = masks.neck;
  neck.style.maskImage = masks.neck;

  const body = document.createElement('div');
  body.className = 'card-sil-body';
  body.style.webkitMaskImage = masks.body;
  body.style.maskImage = masks.body;
  body.style.background = entry.swatch || '#888';

  silWrap.append(neck, body);
  thumb.appendChild(silWrap);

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
    requestRender(false);
  }
}

function getActiveRoles() {
  const n = collection.length;
  const prevIdx = (current - 1 + n) % n;
  const nextIdx = (current + 1) % n;
  // Put current guitar first so it always loads and renders ahead of neighbors.
  return showNeighbors
    ? new Map([[current, 0], [prevIdx, -1], [nextIdx, 1]])
    : new Map([[current, 0]]);
}

function placeSlot(idx, role, step = 0, immediate = false) {
  const entry = collection[idx];
  if (!entry.slot) return;
  const target = slotTransform(role);
  entry.target = target;
  const wasInScene = entry.slot.parent === scene;
  if (!wasInScene) {
    scene.add(entry.slot);
    if (immediate || reducedMotion || step === 0) {
      entry.slot.position.set(target.x, target.y, target.z);
      entry.slot.rotation.set(target.rotX, target.rotY, 0);
      entry.slot.scale.setScalar(target.scale);
    } else {
      // Enter smoothly from off-stage in the direction of travel
      const enterDir = step > 0 ? 1 : -1;
      const enterPos = slotTransform(role + enterDir);
      entry.slot.position.set(enterPos.x * 1.45, enterPos.y - 0.04, enterPos.z - 0.45);
      entry.slot.rotation.set(0, enterPos.rotY, 0);
      entry.slot.scale.setScalar(0.62);
    }
  } else if (immediate || reducedMotion) {
    entry.slot.position.set(target.x, target.y, target.z);
    entry.slot.rotation.set(target.rotX, target.rotY, 0);
    entry.slot.scale.setScalar(target.scale);
  }
  requestRender(true);
}

function updateStage(step = 0, immediate = false) {
  const n = collection.length;
  const prevIdx = (current - 1 + n) % n;
  const nextIdx = (current + 1) % n;
  const activeRoles = getActiveRoles();

  // Remove guitars no longer in the active window
  for (let i = 0; i < n; i++) {
    const entry = collection[i];
    if (entry.slot && !activeRoles.has(i) && entry.slot.parent === scene) {
      scene.remove(entry.slot);
    }
  }

  // Place cached active guitars immediately and lazy-load any uncached ones
  for (const [idx, role] of activeRoles.entries()) {
    const entry = collection[idx];
    if (entry.slot) {
      placeSlot(idx, role, step, immediate);
    } else {
      ensureSlot(idx).then(loaded => {
        if (!loaded) return;
        const liveRoles = getActiveRoles();
        if (!liveRoles.has(idx)) return;
        placeSlot(idx, liveRoles.get(idx), step, immediate);
      });
    }
  }

  const entry = collection[current];
  document.title = `${entry.name} — Guitar Collection`;
  instrumentEl.textContent = entry.name;
  prevNameEl.textContent = collection[prevIdx].name;
  nextNameEl.textContent = collection[nextIdx].name;
  renderDetails(entry);
  position.value = [current + 1, n]
    .map(num => String(num).padStart(2, '0')).join(' / ');
  updateSwatchRail();
  if (catalogOpen) renderCatalogGrid();
  requestRender(true);
}

updateStage(0, true);

function selectInstrument(targetIndex, stepHint = null) {
  const n = collection.length;
  const next = ((targetIndex % n) + n) % n;
  if (next === current) return;
  const forward = (next - current + n) % n;
  const backward = (current - next + n) % n;
  const dir = stepHint ?? (forward <= backward ? 1 : -1);
  targetSpinX = 0;
  targetSpinY = 0;
  current = next;
  updateStage(dir, false);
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

// Drag rotates ONLY the active center guitar; clicking side guitars switches to them
const raycaster = new THREE.Raycaster();
const pointerNdc = new THREE.Vector2();
const activePointers = new Set();
let dragState = null;

function hitNeighborIndex(clientX, clientY) {
  if (!showNeighbors) return null;
  const rect = renderer.domElement.getBoundingClientRect();
  pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNdc, camera);
  const n = collection.length;
  const neighborIndices = [(current - 1 + n) % n, (current + 1) % n];
  const targets = neighborIndices
    .map(idx => collection[idx].slot)
    .filter(slot => slot && slot.parent === scene);
  const hits = raycaster.intersectObjects(targets, true);
  if (!hits.length) return null;
  let obj = hits[0].object;
  while (obj && obj.userData.collectionIndex === undefined) obj = obj.parent;
  return obj ? obj.userData.collectionIndex : null;
}

renderer.domElement.addEventListener('pointerdown', e => {
  activePointers.add(e.pointerId);
  if (activePointers.size > 1) {
    dragState = null;
    return;
  }
  renderer.domElement.setPointerCapture(e.pointerId);
  dragState = {
    id: e.pointerId,
    startX: e.clientX,
    startY: e.clientY,
    lastX: e.clientX,
    lastY: e.clientY,
    moved: false
  };
});

renderer.domElement.addEventListener('pointermove', e => {
  if (activePointers.size > 1) {
    requestRender(false);
    return;
  }
  if (dragState && dragState.id === e.pointerId) {
    const dx = e.clientX - dragState.lastX;
    const dy = e.clientY - dragState.lastY;
    dragState.lastX = e.clientX;
    dragState.lastY = e.clientY;
    if (!dragState.moved) {
      const totalDx = e.clientX - dragState.startX;
      const totalDy = e.clientY - dragState.startY;
      if (totalDx * totalDx + totalDy * totalDy > 16) {
        dragState.moved = true;
        hideHint();
      }
    }
    if (dragState.moved) {
      targetSpinY += dx * 0.0085;
      targetSpinX = THREE.MathUtils.clamp(targetSpinX + dy * 0.0065, -1.15, 1.15);
      requestRender(true);
    }
    return;
  }
  if (e.buttons) return;
  const idx = hitNeighborIndex(e.clientX, e.clientY);
  container.style.cursor = idx !== null ? 'pointer' : '';
});

function endDrag(e) {
  activePointers.delete(e.pointerId);
  if (!dragState || dragState.id !== e.pointerId) return;
  const wasClick = !dragState.moved;
  dragState = null;
  if (!wasClick) return;
  const idx = hitNeighborIndex(e.clientX, e.clientY);
  if (idx === null) return;
  const n = collection.length;
  if (idx === (current - 1 + n) % n) navigate(-1);
  else if (idx === (current + 1) % n) navigate(1);
}

renderer.domElement.addEventListener('pointerup', endDrag);
renderer.domElement.addEventListener('pointercancel', endDrag);
renderer.domElement.addEventListener('dblclick', () => {
  targetSpinX = 0;
  targetSpinY = 0;
  requestRender(true);
});

// =========================================================================
// 4. DEMAND-DRIVEN RENDER LOOP & RESIZE HANDLING
// =========================================================================
function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  studio.resize(window.innerWidth, window.innerHeight);
  requestRender(false);
}
window.addEventListener('resize', onResize);

function animate(now = performance.now()) {
  rafId = 0;
  if (catalogOpen) return;

  const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;
  const alpha = reducedMotion ? 1 : 1 - Math.exp(-10 * dt);
  let stageMoving = false;
  let stageChanged = false;

  for (let i = 0; i < collection.length; i++) {
    const entry = collection[i];
    if (!entry.slot || entry.slot.parent !== scene || !entry.target) continue;
    const s = entry.slot;
    const t = entry.target;
    const isCurrent = i === current;
    const goalRotX = isCurrent ? targetSpinX : t.rotX;
    const goalRotY = isCurrent ? targetSpinY : t.rotY;

    const dx = t.x - s.position.x;
    const dy = t.y - s.position.y;
    const dz = t.z - s.position.z;
    const drx = goalRotX - s.rotation.x;
    const dry = goalRotY - s.rotation.y;
    const dsc = t.scale - s.scale.x;
    const maxDelta = Math.max(
      Math.abs(dx), Math.abs(dy), Math.abs(dz),
      Math.abs(drx), Math.abs(dry), Math.abs(dsc)
    );

    if (maxDelta > 1e-4) {
      stageChanged = true;
      if (alpha >= 1) {
        s.position.set(t.x, t.y, t.z);
        s.rotation.set(goalRotX, goalRotY, 0);
        s.scale.setScalar(t.scale);
      } else {
        s.position.x += dx * alpha;
        s.position.y += dy * alpha;
        s.position.z += dz * alpha;
        s.rotation.x += drx * alpha;
        s.rotation.y += dry * alpha;
        s.scale.setScalar(s.scale.x + dsc * alpha);
        stageMoving = true;
      }
    } else if (maxDelta > 0) {
      s.position.set(t.x, t.y, t.z);
      s.rotation.set(goalRotX, goalRotY, 0);
      s.scale.setScalar(t.scale);
      stageChanged = true;
    }
  }

  if (stageChanged) studio.markShadowsDirty();
  needsRender = false;
  const controlsMoved = controls.update();
  studio.render(0);

  if (stageMoving || controlsMoved || needsRender) {
    rafId = requestAnimationFrame(animate);
  }
}
requestRender(true);
