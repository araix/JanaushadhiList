import { createSearchEngine } from './search.js';

const PAGE_SIZE = 36;
const SHORTLIST_KEY = 'jansearch_shortlist_v1';
const THEME_KEY = 'color-scheme';
const BASE_TITLE = 'Janaushadhi List - Generic Medicine Search & Price List';
const BASE_DESC = 'Search 2,453 Janaushadhi generic medicines, active salts, symptoms, supplements, and surgical items with MRP prices, pack sizes, and drug codes.';

const TYPE_LABELS = {
  medicine: 'Medicine',
  supplement: 'Supplement',
  consumable: 'Consumable',
  device: 'Device',
  topical_care: 'Topical Care',
  ayurvedic: 'Ayurvedic',
  vaccine: 'Vaccine',
};

const TYPE_SHORT = {
  medicine: 'Meds',
  supplement: 'Vitamins',
  consumable: 'Supplies',
  device: 'Devices',
  topical_care: 'Topical',
  ayurvedic: 'Ayurveda',
  vaccine: 'Vaccines',
};

const TYPE_ORDER = ['medicine', 'supplement', 'consumable', 'device', 'topical_care', 'ayurvedic', 'vaccine'];

// Clean inline SVG path sets (16x16 viewBox, stroke-based)
const SVG_NS = 'http://www.w3.org/2000/svg';
function svgIcon(paths, size = 14) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 20 20');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.8');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  for (const d of paths) {
    const p = document.createElementNS(SVG_NS, 'path');
    p.setAttribute('d', d);
    svg.append(p);
  }
  return svg;
}

const TYPE_ICON_PATHS = {
  all: ['M4 4h5v5H4z', 'M11 4h5v5h-5z', 'M4 11h5v5H4z', 'M11 11h5v5h-5z'],
  medicine: ['m7.5 12.5 5-5', 'M5.8 9.2a3.6 3.6 0 0 1 5-5l3.4 3.4a3.6 3.6 0 0 1-5 5Z'],
  supplement: ['M10 16.5s-5.5-2.6-5.5-8.5c0-3.2 2.4-4.5 5.5-4.5s5.5 1.3 5.5 4.5c0 5.9-5.5 8.5-5.5 8.5Z', 'M10 7.5v5'],
  consumable: ['M3.5 7.5h13v5a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-5Z', 'M7 7.5V5.5a3 3 0 0 1 6 0v2'],
  device: ['M2.5 10h3l2-4.5 3.2 9 2-4.5h4.8'],
  topical_care: ['M10 3.2s5 5.4 5 9a5 5 0 0 1-10 0c0-3.6 5-9 5-9Z'],
  ayurvedic: ['M4 15.5c4.5 0 10.5-3.5 12-11.5-8 1.5-11.5 7.5-12 11.5Z', 'M4 15.5l6.5-6.5'],
  vaccine: ['m12.5 3.5 4 4', 'm11 5 4 4', 'm6.5 13.5 5.8-5.8 2 2-5.8 5.8H6.5v-2Z', 'm4 16 2.5-2.5'],
};

const FLASK_PATHS = ['M7.5 3h5', 'M8.8 3v4.4L4.7 14a1.6 1.6 0 0 0 1.4 2.4h7.8a1.6 1.6 0 0 0 1.4-2.4l-4.1-6.6V3'];
const COPY_PATHS = ['M7 7h8v8H7z', 'M13 7V5H5v8h2'];
const CHECK_PATHS = ['m4.5 10.5 3.5 3.5 7.5-8'];
const TRASH_PATHS = ['M4 5.5h12', 'M7.5 5.5V4h5v1.5', 'M5.5 5.5l.9 10.5h7.2l.9-10.5'];

function formIconPaths(dosageForm) {
  const f = (dosageForm || '').toLowerCase();
  if (f.includes('injection') || f.includes('infusion') || f.includes('syringe') || f.includes('needle') || f.includes('vaccine')) {
    return TYPE_ICON_PATHS.vaccine;
  }
  if (f.includes('drop') || f.includes('syrup') || f.includes('solution') || f.includes('suspension') || f.includes('liquid')) {
    return TYPE_ICON_PATHS.topical_care;
  }
  if (f.includes('cream') || f.includes('gel') || f.includes('ointment') || f.includes('lotion') || f.includes('shampoo')) {
    return ['M5.5 13.5h9l1-7h-11l1 7Z', 'M7.5 6.5v-2h5v2'];
  }
  if (f.includes('inhaler') || f.includes('spray') || f.includes('rotacap') || f.includes('respule')) {
    return ['M6 4h5v12H6z', 'M11 6.5h4.5M11 9.5h3.5'];
  }
  if (f.includes('capsule')) {
    return ['m7.5 12.5 5-5', 'M5.8 9.2a3.6 3.6 0 0 1 5-5l3.4 3.4a3.6 3.6 0 0 1-5 5Z'];
  }
  if (f.includes('tablet')) {
    return ['M10 3.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13Z', 'M6 10h8'];
  }
  if (f.includes('device') || f.includes('monitor') || f.includes('oximeter') || f.includes('thermometer')) {
    return TYPE_ICON_PATHS.device;
  }
  return ['M4.5 6.5h11v7.5a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5V6.5Z', 'M4.5 6.5 7 3.5h6l2.5 3'];
}

function createBookmarkSvg(filled) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 20 20');
  svg.setAttribute('width', '15');
  svg.setAttribute('height', '15');
  svg.setAttribute('fill', filled ? 'currentColor' : 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.8');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(SVG_NS, 'path');
  p.setAttribute('d', 'M5 3.5h10a1 1 0 0 1 1 1V17l-6-3.5L4 17V4.5a1 1 0 0 1 1-1Z');
  svg.append(p);
  return svg;
}

const state = {
  metadata: null,
  products: [],
  byCode: new Map(),
  engine: null,
  query: '',
  type: '',
  group: '',
  route: '',
  form: '',
  price: '',
  savedOnly: false,
  sort: 'relevance',
  view: 'grid',
  shownCount: PAGE_SIZE,
  shortlist: new Set(),
  lastSearch: null,
  filtered: [],
  activeProduct: null,
};

const $ = (id) => document.getElementById(id);
const els = {
  brandReset: $('brand-reset'),
  themeToggleBtn: $('theme-toggle-btn'),
  infoBtn: $('info-btn'),
  infoPopover: $('info-popover'),
  infoPopTitle: $('info-pop-title'),
  infoPopStats: $('info-pop-stats'),
  infoPopNote: $('info-pop-note'),
  openShortlistBtn: $('open-shortlist-btn'),
  shortlistCount: $('shortlist-count'),
  searchForm: $('search-form'),
  searchInput: $('search-input'),
  clearSearchBtn: $('clear-search-btn'),
  typePills: $('type-pills'),
  filterToggleBtn: $('filter-toggle-btn'),
  filtersPanel: $('filters-panel'),
  activeFilterCount: $('active-filter-count'),
  resetFiltersBtn: $('reset-filters-btn'),
  filterGroup: $('filter-group'),
  filterRoute: $('filter-route'),
  filterForm: $('filter-form'),
  filterPrice: $('filter-price'),
  filterSavedOnly: $('filter-saved-only'),
  resultsCount: $('results-count'),
  sortSelect: $('sort-select'),
  viewGridBtn: $('view-grid-btn'),
  viewTableBtn: $('view-table-btn'),
  fallbackBanner: $('fallback-banner'),
  activeFiltersBar: $('active-filters-bar'),
  loadError: $('load-error'),
  loadErrorMsg: $('load-error-msg'),
  manualFileInput: $('manual-file-input'),
  loadingState: $('loading-state'),
  emptyState: $('empty-state'),
  emptyStateMsg: $('empty-state-msg'),
  emptyResetBtn: $('empty-reset-btn'),
  resultsGrid: $('results-grid'),
  resultsTableWrap: $('results-table-wrap'),
  resultsTableBody: $('results-table-body'),
  paginationWrap: $('pagination-wrap'),
  loadMoreBtn: $('load-more-btn'),
  paginationInfo: $('pagination-info'),
  footerCount: $('footer-count'),
  footerCatBtn: $('footer-cat-btn'),
  footerFaqBtn: $('footer-faq-btn'),
  categoriesPanel: $('categories-panel'),
  faqPanel: $('faq-panel'),
  directoryCount: $('directory-count'),
  categoryDirectory: $('category-directory'),
  detailDialog: $('detail-dialog'),
  detailBadges: $('detail-badges'),
  detailSaveBtn: $('detail-save-btn'),
  detailShareBtn: $('detail-share-btn'),
  detailCloseBtn: $('detail-close-btn'),
  detailTitle: $('detail-title'),
  detailToast: $('detail-toast'),
  detailClass: $('detail-class'),
  detailPrice: $('detail-price'),
  detailUnit: $('detail-unit'),
  copyCodeBtn: $('copy-code-btn'),
  detailCode: $('detail-code'),
  detailDesc: $('detail-desc'),
  detailSpecs: $('detail-specs'),
  detailSaltsSec: $('detail-salts-sec'),
  detailSalts: $('detail-salts'),
  detailConditionsSec: $('detail-conditions-sec'),
  detailConditions: $('detail-conditions'),
  detailSymptomsSec: $('detail-symptoms-sec'),
  detailSymptoms: $('detail-symptoms'),
  detailKeywordsSec: $('detail-keywords-sec'),
  detailKeywords: $('detail-keywords'),
  detailRelatedSec: $('detail-related-sec'),
  detailRelated: $('detail-related'),
  shortlistDialog: $('shortlist-dialog'),
  copyShortlistBtn: $('copy-shortlist-btn'),
  clearShortlistBtn: $('clear-shortlist-btn'),
  shortlistCloseBtn: $('shortlist-close-btn'),
  shortlistItems: $('shortlist-items'),
  shortlistFooter: $('shortlist-footer'),
  shortlistTotal: $('shortlist-total'),
  shortlistToast: $('shortlist-toast'),
  tooltip: $('ui-tooltip'),
};

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'className') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k === 'dataset') {
      for (const [dk, dv] of Object.entries(v)) node.dataset[dk] = dv;
    } else if (k.startsWith('on') && typeof v === 'function') {
      node.addEventListener(k.slice(2).toLowerCase(), v);
    } else if (v === true) node.setAttribute(k, '');
    else node.setAttribute(k, String(v));
  }
  const list = Array.isArray(children) ? children : [children];
  for (const child of list) {
    if (child === null || child === undefined || child === false) continue;
    node.append(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return node;
}

function formatMRP(mrp) {
  if (mrp === 0 || mrp === null || mrp === undefined) return 'Unlisted';
  const num = Number(mrp);
  const formatted = Number.isInteger(num) ? num.toString() : num.toFixed(2).replace(/\.00$/, '');
  return `₹${formatted}`;
}

function typeLabel(t) {
  return TYPE_LABELS[t] || t;
}

// ------------------------------------------------------------
// Floating Tooltip (hover, keyboard focus, Esc dismiss, hoverable)
// ------------------------------------------------------------
let tipTimer;
let tipHideTimer;
let activeTipTarget = null;

function positionTooltip(target) {
  const tip = els.tooltip;
  const r = target.getBoundingClientRect();
  tip.hidden = false;
  tip.style.left = '0px';
  tip.style.top = '0px';
  const tr = tip.getBoundingClientRect();
  const pad = 8;
  let left = r.left + r.width / 2 - tr.width / 2;
  left = Math.max(pad, Math.min(window.innerWidth - tr.width - pad, left));
  let top = r.top - tr.height - 6;
  if (top < pad) top = r.bottom + 6;
  tip.style.left = `${Math.round(left)}px`;
  tip.style.top = `${Math.round(top)}px`;
}

function showTooltip(target) {
  const text = target?.getAttribute('data-tooltip');
  if (!text) return;
  clearTimeout(tipHideTimer);
  activeTipTarget = target;
  els.tooltip.textContent = text;
  positionTooltip(target);
}

function hideTooltip() {
  clearTimeout(tipTimer);
  clearTimeout(tipHideTimer);
  els.tooltip.hidden = true;
  activeTipTarget = null;
}

function scheduleHideTooltip() {
  clearTimeout(tipTimer);
  tipHideTimer = setTimeout(hideTooltip, 120);
}

function wireTooltips() {
  const isFine = () => window.matchMedia('(hover: hover)').matches;
  document.addEventListener('pointerover', (e) => {
    if (!isFine()) return;
    if (e.target.closest('#ui-tooltip')) {
      clearTimeout(tipHideTimer);
      return;
    }
    const target = e.target.closest('[data-tooltip]');
    if (!target) return;
    if (target === activeTipTarget) {
      clearTimeout(tipHideTimer);
      return;
    }
    clearTimeout(tipTimer);
    tipTimer = setTimeout(() => showTooltip(target), 180);
  });

  document.addEventListener('pointerout', (e) => {
    if (!isFine()) return;
    if (e.target.closest('[data-tooltip], #ui-tooltip')) {
      scheduleHideTooltip();
    }
  });

  document.addEventListener('focusin', (e) => {
    const target = e.target.closest('[data-tooltip]');
    if (target && target.matches(':focus-visible')) showTooltip(target);
  });
  document.addEventListener('focusout', () => hideTooltip());
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !els.tooltip.hidden) hideTooltip();
  });
  document.addEventListener('pointerdown', () => {
    if (!els.tooltip.hidden) hideTooltip();
  }, { passive: true });
  document.addEventListener('scroll', () => {
    if (!els.tooltip.hidden) hideTooltip();
  }, { passive: true });
}

// ------------------------------------------------------------
// Dynamic SEO metadata
// ------------------------------------------------------------
function updateDocumentMeta() {
  const descMeta = document.querySelector('meta[name="description"]');
  if (state.activeProduct) {
    const p = state.activeProduct;
    document.title = `${p.genericName} (Code ${p.drugCode}) - Janaushadhi List`;
    if (descMeta) descMeta.content = `${p.genericName} - ${formatMRP(p.mrp)} (${p.unitSize}). ${p.description}`;
    return;
  }
  if (state.query.trim()) {
    document.title = `${state.query.trim()} - Janaushadhi List`;
    if (descMeta) descMeta.content = `Search results for ${state.query.trim()} in the Janaushadhi generic medicine list.`;
    return;
  }
  if (state.group) {
    document.title = `${state.group} - Janaushadhi List`;
    if (descMeta) descMeta.content = `Browse Janaushadhi generic medicines and prices in ${state.group}.`;
    return;
  }
  if (state.type) {
    document.title = `${typeLabel(state.type)}s - Janaushadhi List`;
    if (descMeta) descMeta.content = `Browse Janaushadhi ${typeLabel(state.type).toLowerCase()} items with MRP prices and drug codes.`;
    return;
  }
  document.title = BASE_TITLE;
  if (descMeta) descMeta.content = BASE_DESC;
}

// ------------------------------------------------------------
// Theme toggle (two-state meta-driven)
// ------------------------------------------------------------
const themeMeta = document.querySelector('meta[name="color-scheme"]');
const darkMedia = window.matchMedia('(prefers-color-scheme: dark)');

function getStoredTheme() {
  try {
    const val = localStorage.getItem(THEME_KEY);
    return val === 'light' || val === 'dark' ? val : null;
  } catch {
    return null;
  }
}

function applyThemeMeta(stored) {
  themeMeta.content = stored ?? 'light dark';
}

function syncThemeTooltip() {
  const rendered = getStoredTheme() ?? (darkMedia.matches ? 'dark' : 'light');
  els.themeToggleBtn.setAttribute('data-tooltip', rendered === 'dark' ? 'Light theme' : 'Dark theme');
}

function toggleTheme() {
  const sysTheme = darkMedia.matches ? 'dark' : 'light';
  const currentRendered = getStoredTheme() ?? sysTheme;
  const target = currentRendered === 'dark' ? 'light' : 'dark';
  const nextStored = target === sysTheme ? null : target;
  try {
    if (nextStored) localStorage.setItem(THEME_KEY, nextStored);
    else localStorage.removeItem(THEME_KEY);
  } catch {}
  applyThemeMeta(nextStored);
  syncThemeTooltip();
}

darkMedia.addEventListener('change', syncThemeTooltip);
window.addEventListener('storage', (e) => {
  if (e.key === THEME_KEY) {
    applyThemeMeta(e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : null);
    syncThemeTooltip();
  }
});

// Fallback for popover="hint" in browsers without hint support (Safari)
const hintProbe = document.createElement('div');
if ('popover' in hintProbe) {
  hintProbe.popover = 'hint';
  if (hintProbe.popover !== 'hint') {
    document.addEventListener('beforetoggle', ({ target, newState }) => {
      if (newState === 'open' && target.getAttribute('popover') === 'hint') {
        target.popover = 'auto';
      }
    }, true);
  }
}

// Dialog exit and light-dismiss fallbacks
let supportsDisplayTransition;
function canTransitionDisplay() {
  if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
  if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) return false;
  const probe = document.createElement('div');
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = 'none';
  supportsDisplayTransition = getComputedStyle(probe).display === 'block';
  probe.remove();
  return supportsDisplayTransition;
}

function supportsTopLayerExit() {
  return Boolean(window.CSS?.supports?.('overlay', 'auto')) && canTransitionDisplay();
}

async function closeTopLayer(dialog) {
  if (!dialog.open) return;
  hideTooltip();
  if (!supportsTopLayerExit()) {
    dialog.setAttribute('data-closing', '');
    const anims = dialog.getAnimations({ subtree: true });
    if (anims.length > 0) {
      await Promise.race([
        Promise.allSettled(anims.map((a) => a.finished)),
        new Promise((r) => setTimeout(r, 280)),
      ]);
    }
    if (!dialog.hasAttribute('data-closing')) return;
    dialog.removeAttribute('data-closing');
  }
  dialog.close();
}

function wireDialogEnhancements(dialog) {
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeTopLayer(dialog);
  });

  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const outside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e); });
    dialog.addEventListener('pointerup', (e) => { if (pressedOutside && outside(e)) closeTopLayer(dialog); });
  }

  dialog.addEventListener('close', () => {
    dialog.returnValue = '';
    if (dialog === els.detailDialog) {
      state.activeProduct = null;
      updateDocumentMeta();
      syncUrl();
    }
  });
}

// Saved list
function loadShortlist() {
  try {
    const raw = localStorage.getItem(SHORTLIST_KEY);
    if (!raw) return;
    const arr = JSON.parse(raw);
    if (Array.isArray(arr)) state.shortlist = new Set(arr.map(String));
  } catch {}
}

function saveShortlist() {
  try {
    localStorage.setItem(SHORTLIST_KEY, JSON.stringify(Array.from(state.shortlist)));
  } catch {}
  updateShortlistBadge();
}

function updateShortlistBadge() {
  const n = state.shortlist.size;
  els.shortlistCount.textContent = String(n);
  els.shortlistCount.hidden = n === 0;
  els.openShortlistBtn.setAttribute('data-tooltip', n > 0 ? `Saved (${n})` : 'Saved list');
}

function toggleSaved(code) {
  const key = String(code);
  if (state.shortlist.has(key)) state.shortlist.delete(key);
  else state.shortlist.add(key);
  saveShortlist();
  for (const btn of document.querySelectorAll(`.save-icon-btn[data-code="${CSS.escape(key)}"]`)) {
    const saved = state.shortlist.has(key);
    btn.setAttribute('aria-pressed', String(saved));
    btn.setAttribute('aria-label', saved ? 'Remove from saved' : 'Save');
    btn.setAttribute('data-tooltip', saved ? 'Saved' : 'Save');
    btn.replaceChildren(createBookmarkSvg(saved));
  }
  if (state.activeProduct && state.activeProduct.drugCode === key) {
    updateDetailSaveBtn(key);
  }
  if (state.savedOnly) applyFiltersAndRender({ resetPage: false });
  if (els.shortlistDialog.open) renderShortlistDialog();
}

function updateDetailSaveBtn(code) {
  const saved = state.shortlist.has(String(code));
  els.detailSaveBtn.classList.toggle('is-saved', saved);
  els.detailSaveBtn.setAttribute('aria-pressed', String(saved));
  els.detailSaveBtn.setAttribute('aria-label', saved ? 'Remove from saved' : 'Save to list');
  els.detailSaveBtn.setAttribute('data-tooltip', saved ? 'Saved' : 'Save');
  els.detailSaveBtn.replaceChildren(createBookmarkSvg(saved));
}

// URL sync
function readUrlState() {
  const params = new URLSearchParams(window.location.search);
  state.query = params.get('q') || '';
  state.type = params.get('type') || '';
  state.group = params.get('group') || '';
  state.route = params.get('route') || '';
  state.form = params.get('form') || '';
  state.price = params.get('price') || '';
  state.sort = params.get('sort') || 'relevance';
  state.savedOnly = params.get('saved') === '1';
  return params.get('code') || '';
}

function syncUrl() {
  if (window.location.protocol === 'file:') return;
  const params = new URLSearchParams();
  if (state.query.trim()) params.set('q', state.query.trim());
  if (state.type) params.set('type', state.type);
  if (state.group) params.set('group', state.group);
  if (state.route) params.set('route', state.route);
  if (state.form) params.set('form', state.form);
  if (state.price) params.set('price', state.price);
  if (state.savedOnly) params.set('saved', '1');
  if (state.sort && state.sort !== 'relevance') params.set('sort', state.sort);
  if (state.activeProduct) params.set('code', state.activeProduct.drugCode);
  const qs = params.toString();
  history.replaceState(null, '', qs ? `${window.location.pathname}?${qs}` : window.location.pathname);
}

// Facets & directory
function populateSelect(selectEl, countsMap, allLabel) {
  const frag = document.createDocumentFragment();
  frag.append(el('option', { value: '', text: allLabel }));
  const sorted = Array.from(countsMap.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  for (const [val, count] of sorted) {
    frag.append(el('option', { value: val, text: `${val} (${count})` }));
  }
  selectEl.replaceChildren(frag);
}

function populateFacetControls() {
  const groupCounts = new Map();
  const routeCounts = new Map();
  const formCounts = new Map();
  const typeCounts = new Map();

  for (const p of state.products) {
    groupCounts.set(p.group, (groupCounts.get(p.group) || 0) + 1);
    routeCounts.set(p.route, (routeCounts.get(p.route) || 0) + 1);
    formCounts.set(p.dosageForm, (formCounts.get(p.dosageForm) || 0) + 1);
    typeCounts.set(p.productType, (typeCounts.get(p.productType) || 0) + 1);
  }

  populateSelect(els.filterGroup, groupCounts, 'Category: All');
  populateSelect(els.filterRoute, routeCounts, 'Route: All');
  populateSelect(els.filterForm, formCounts, 'Form: All');

  // Icon type pills with count tooltips
  const pillFrag = document.createDocumentFragment();
  pillFrag.append(
    el('button', {
      type: 'button',
      className: 'type-pill',
      'aria-pressed': String(state.type === ''),
      'data-tooltip': `All (${state.products.length.toLocaleString('en-IN')})`,
      dataset: { type: '' },
      onClick: () => setTypeFilter(''),
    }, [
      svgIcon(TYPE_ICON_PATHS.all, 13),
      el('span', { text: 'All' }),
    ])
  );
  for (const t of TYPE_ORDER) {
    const count = typeCounts.get(t);
    if (!count) continue;
    pillFrag.append(
      el('button', {
        type: 'button',
        className: 'type-pill',
        'aria-pressed': String(state.type === t),
        'data-tooltip': `${typeLabel(t)} (${count.toLocaleString('en-IN')})`,
        dataset: { type: t },
        onClick: () => setTypeFilter(t),
      }, [
        svgIcon(TYPE_ICON_PATHS[t] || TYPE_ICON_PATHS.medicine, 13),
        el('span', { text: TYPE_SHORT[t] || typeLabel(t) }),
      ])
    );
  }
  els.typePills.replaceChildren(pillFrag);

  // Category links inside collapsed footer disclosure (SEO friendly, zero rest bloat)
  const sortedGroups = Array.from(groupCounts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  els.directoryCount.textContent = `(${sortedGroups.length})`;
  const dirFrag = document.createDocumentFragment();
  for (const [grp, count] of sortedGroups) {
    dirFrag.append(
      el('a', {
        href: `?group=${encodeURIComponent(grp)}`,
        className: 'cat-link',
        onClick: (e) => {
          e.preventDefault();
          state.query = '';
          state.type = '';
          state.route = '';
          state.form = '';
          state.price = '';
          state.savedOnly = false;
          state.group = grp;
          els.searchInput.value = '';
          els.clearSearchBtn.hidden = true;
          els.filterGroup.value = grp;
          els.filterRoute.value = '';
          els.filterForm.value = '';
          els.filterPrice.value = '';
          els.filterSavedOnly.checked = false;
          for (const btn of els.typePills.querySelectorAll('.type-pill')) {
            btn.setAttribute('aria-pressed', String(btn.dataset.type === ''));
          }
          applyFiltersAndRender({ resetPage: true });
          window.scrollTo({ top: 0, behavior: 'smooth' });
        },
      }, [
        el('span', { text: grp }),
        el('span', { className: 'cat-count', text: String(count) }),
      ])
    );
  }
  els.categoryDirectory.replaceChildren(dirFrag);

  els.searchInput.value = state.query;
  els.clearSearchBtn.hidden = !state.query;
  els.filterGroup.value = state.group;
  els.filterRoute.value = state.route;
  els.filterForm.value = state.form;
  els.filterPrice.value = state.price;
  els.filterSavedOnly.checked = state.savedOnly;
  els.sortSelect.value = state.sort;
}

function setTypeFilter(type) {
  state.type = type;
  for (const btn of els.typePills.querySelectorAll('.type-pill')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.type === type));
  }
  applyFiltersAndRender({ resetPage: true });
}

function matchesPrice(mrp, bucket) {
  const val = Number(mrp) || 0;
  switch (bucket) {
    case 'under25': return val > 0 && val < 25;
    case '25to100': return val >= 25 && val <= 100;
    case '100to500': return val > 100 && val <= 500;
    case 'over500': return val > 500;
    case 'listed': return val > 0;
    default: return true;
  }
}

function getActiveFilterEntries() {
  const list = [];
  if (state.group) list.push({ label: state.group, clear: () => { state.group = ''; els.filterGroup.value = ''; applyFiltersAndRender({ resetPage: true }); } });
  if (state.route) list.push({ label: state.route, clear: () => { state.route = ''; els.filterRoute.value = ''; applyFiltersAndRender({ resetPage: true }); } });
  if (state.form) list.push({ label: state.form, clear: () => { state.form = ''; els.filterForm.value = ''; applyFiltersAndRender({ resetPage: true }); } });
  if (state.price) {
    const map = { under25: '< ₹25', '25to100': '₹25 to ₹100', '100to500': '₹100 to ₹500', over500: '> ₹500', listed: 'Listed MRP' };
    list.push({ label: map[state.price] || state.price, clear: () => { state.price = ''; els.filterPrice.value = ''; applyFiltersAndRender({ resetPage: true }); } });
  }
  if (state.savedOnly) list.push({ label: 'Saved', clear: () => { state.savedOnly = false; els.filterSavedOnly.checked = false; applyFiltersAndRender({ resetPage: true }); } });
  return list;
}

function runSearchAndFilter() {
  const searchRes = state.engine.search(state.query);
  state.lastSearch = searchRes;

  let items = searchRes.results.filter(({ product }) => {
    if (state.type && product.productType !== state.type) return false;
    if (state.group && product.group !== state.group) return false;
    if (state.route && product.route !== state.route) return false;
    if (state.form && product.dosageForm !== state.form) return false;
    if (state.price && !matchesPrice(product.mrp, state.price)) return false;
    if (state.savedOnly && !state.shortlist.has(product.drugCode)) return false;
    return true;
  });

  const hasQuery = state.query.trim().length > 0;
  const sortMode = state.sort;
  if (sortMode === 'name-asc') items = [...items].sort((a, b) => a.product.genericName.localeCompare(b.product.genericName));
  else if (sortMode === 'name-desc') items = [...items].sort((a, b) => b.product.genericName.localeCompare(a.product.genericName));
  else if (sortMode === 'price-asc') {
    items = [...items].sort((a, b) => {
      const pa = Number(a.product.mrp) || 0;
      const pb = Number(b.product.mrp) || 0;
      if ((pa === 0) !== (pb === 0)) return pa === 0 ? 1 : -1;
      return pa !== pb ? pa - pb : a.product.genericName.localeCompare(b.product.genericName);
    });
  } else if (sortMode === 'price-desc') {
    items = [...items].sort((a, b) => (Number(b.product.mrp) || 0) - (Number(a.product.mrp) || 0));
  } else if (sortMode === 'code-asc') {
    items = [...items].sort((a, b) => (Number(a.product.drugCode) || 0) - (Number(b.product.drugCode) || 0));
  } else if (!hasQuery) {
    items = [...items].sort((a, b) => a.product.genericName.localeCompare(b.product.genericName));
  }
  state.filtered = items;
}

function renderActiveFilters() {
  const active = getActiveFilterEntries();
  els.activeFilterCount.textContent = String(active.length);
  els.activeFilterCount.hidden = active.length === 0;
  els.resetFiltersBtn.hidden = active.length === 0 && !state.query.trim() && !state.type;

  if (active.length === 0) {
    els.activeFiltersBar.hidden = true;
    els.activeFiltersBar.replaceChildren();
    return;
  }

  const frag = document.createDocumentFragment();
  for (const item of active) {
    frag.append(
      el('button', {
        type: 'button',
        className: 'active-filter-chip',
        'aria-label': `Remove ${item.label}`,
        'data-tooltip': 'Remove filter',
        onClick: item.clear,
      }, [
        el('span', { text: item.label }),
        el('span', { text: '×', 'aria-hidden': 'true' }),
      ])
    );
  }
  els.activeFiltersBar.replaceChildren(frag);
  els.activeFiltersBar.hidden = false;
}

async function copyWithIconFeedback(text, btn) {
  let ok = true;
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    ok = false;
  }
  if (!btn) return ok;
  if (ok) {
    const origChildren = Array.from(btn.childNodes).map((n) => n.cloneNode(true));
    const origTip = btn.getAttribute('data-tooltip');
    btn.setAttribute('data-copied', '');
    btn.setAttribute('data-tooltip', 'Copied');
    btn.replaceChildren(svgIcon(CHECK_PATHS, 12), el('span', { text: btn.dataset.code || '' }));
    if (activeTipTarget === btn) showTooltip(btn);
    setTimeout(() => {
      btn.removeAttribute('data-copied');
      if (origTip) btn.setAttribute('data-tooltip', origTip);
      btn.replaceChildren(...origChildren);
    }, 1500);
  }
  return ok;
}

function createCard(item, index) {
  const { product: p, reasons } = item;
  const saved = state.shortlist.has(p.drugCode);
  const mrpUnlisted = !Number(p.mrp);
  const saltText = p.salts.length > 0 ? p.salts.join(' + ') : p.therapeuticClass;

  const badges = [
    el('span', {
      className: `type-icon-pill type-${p.productType}`,
      'data-tooltip': `${typeLabel(p.productType)} · ${p.group}`,
      'aria-label': typeLabel(p.productType),
    }, [svgIcon(TYPE_ICON_PATHS[p.productType] || TYPE_ICON_PATHS.medicine, 13)]),
  ];
  if (state.query.trim() && reasons && reasons.length > 0) {
    badges.push(el('span', {
      className: 'match-badge',
      'data-tooltip': `Matched: ${reasons.join(', ')}`,
      text: reasons[0],
    }));
  }

  return el('article', {
    className: index >= 6 ? 'result-card deferred-card' : 'result-card',
    onClick: (e) => {
      if (e.target.closest('button')) return;
      openDetail(p);
    },
  }, [
    el('div', { className: 'card-top' }, [
      el('div', { className: 'card-badges' }, badges),
      el('button', {
        type: 'button',
        className: 'save-icon-btn',
        'aria-pressed': String(saved),
        'aria-label': saved ? 'Remove from saved' : 'Save',
        'data-tooltip': saved ? 'Saved' : 'Save',
        dataset: { code: p.drugCode },
        onClick: (e) => {
          e.stopPropagation();
          toggleSaved(p.drugCode);
        },
      }, [createBookmarkSvg(saved)]),
    ]),
    el('button', {
      type: 'button',
      className: 'card-title-btn',
      text: p.genericName,
      onClick: () => openDetail(p),
    }),
    el('div', {
      className: 'card-meta-line',
      'data-tooltip': `${saltText} (${p.therapeuticClass})`,
    }, [
      svgIcon(FLASK_PATHS, 13),
      el('span', { text: saltText }),
    ]),
    el('p', { className: 'card-desc', text: p.description }),
    el('div', { className: 'card-footer' }, [
      el('div', { className: 'price-block' }, [
        el('span', {
          className: mrpUnlisted ? 'price-unlisted' : 'price-value',
          'data-tooltip': mrpUnlisted ? 'MRP is 0 in source CSV' : `MRP per ${p.unitSize}`,
          text: formatMRP(p.mrp),
        }),
        el('span', { className: 'unit-label', 'data-tooltip': p.unitSize, text: p.unitSize }),
      ]),
      el('div', { className: 'foot-right' }, [
        el('span', {
          className: 'form-icon-tag',
          'data-tooltip': `${p.dosageForm} (${p.route})`,
          'aria-label': `${p.dosageForm}, ${p.route}`,
        }, [svgIcon(formIconPaths(p.dosageForm), 13)]),
        el('button', {
          type: 'button',
          className: 'mini-code-btn',
          dataset: { code: p.drugCode },
          'aria-label': `Copy code ${p.drugCode}`,
          'data-tooltip': `Copy code ${p.drugCode}`,
          onClick: (e) => {
            e.stopPropagation();
            copyWithIconFeedback(p.drugCode, e.currentTarget);
          },
        }, [el('span', { text: `#${p.drugCode}` })]),
      ]),
    ]),
  ]);
}

function createTableRow(item) {
  const { product: p } = item;
  const saved = state.shortlist.has(p.drugCode);
  const mrpUnlisted = !Number(p.mrp);

  return el('tr', {}, [
    el('td', {}, [
      el('button', {
        type: 'button',
        className: 'mini-code-btn',
        dataset: { code: p.drugCode },
        'aria-label': `Copy code ${p.drugCode}`,
        'data-tooltip': `Copy code ${p.drugCode}`,
        onClick: (e) => copyWithIconFeedback(p.drugCode, e.currentTarget),
      }, [el('span', { text: p.drugCode })]),
    ]),
    el('td', {}, [
      el('button', {
        type: 'button',
        className: 'table-name-btn',
        text: p.genericName,
        onClick: () => openDetail(p),
      }),
      el('div', { className: 'table-sub', text: p.salts.length > 0 ? p.salts.join(' + ') : p.therapeuticClass }),
    ]),
    el('td', {}, [
      el('span', {
        className: 'form-icon-tag',
        'data-tooltip': `${p.dosageForm} (${p.route})`,
        'aria-label': `${p.dosageForm}, ${p.route}`,
      }, [svgIcon(formIconPaths(p.dosageForm), 13)]),
    ]),
    el('td', { text: p.unitSize }),
    el('td', { className: 'num-col' }, [
      el('span', {
        className: mrpUnlisted ? 'price-unlisted' : '',
        'data-tooltip': mrpUnlisted ? 'MRP is 0 in source CSV' : null,
        text: formatMRP(p.mrp),
      }),
    ]),
    el('td', {}, [
      el('button', {
        type: 'button',
        className: 'save-icon-btn',
        'aria-pressed': String(saved),
        'aria-label': saved ? 'Remove from saved' : 'Save',
        'data-tooltip': saved ? 'Saved' : 'Save',
        dataset: { code: p.drugCode },
        onClick: () => toggleSaved(p.drugCode),
      }, [createBookmarkSvg(saved)]),
    ]),
  ]);
}

function applyFiltersAndRender({ resetPage = true } = {}) {
  if (!state.engine) return;
  if (resetPage) state.shownCount = PAGE_SIZE;

  runSearchAndFilter();
  renderActiveFilters();

  const total = state.filtered.length;
  const hasQuery = state.query.trim().length > 0;
  els.resultsCount.textContent = total.toLocaleString('en-IN');
  els.resultsCount.setAttribute('data-tooltip', `${total.toLocaleString('en-IN')} matching ${total === 1 ? 'item' : 'items'}`);

  const searchInfo = state.lastSearch;
  if (hasQuery && total > 0 && (searchInfo.isPartialFallback || searchInfo.usedFuzzy)) {
    const msgs = [];
    if (searchInfo.usedFuzzy) msgs.push('closest spelling');
    if (searchInfo.isPartialFallback) msgs.push('partial match');
    els.fallbackBanner.textContent = `Showing ${msgs.join(' + ')}.`;
    els.fallbackBanner.hidden = false;
  } else {
    els.fallbackBanner.hidden = true;
  }

  els.loadingState.hidden = true;
  els.loadError.hidden = true;

  if (total === 0) {
    els.resultsGrid.hidden = true;
    els.resultsTableWrap.hidden = true;
    els.paginationWrap.hidden = true;
    els.emptyState.hidden = false;
    els.emptyStateMsg.textContent = state.savedOnly ? 'No saved matches' : 'No matches';
    updateDocumentMeta();
    syncUrl();
    return;
  }

  els.emptyState.hidden = true;
  const slice = state.filtered.slice(0, state.shownCount);

  if (state.view === 'grid') {
    const frag = document.createDocumentFragment();
    slice.forEach((item, idx) => frag.append(createCard(item, idx)));
    els.resultsGrid.replaceChildren(frag);
    els.resultsGrid.hidden = false;
    els.resultsTableWrap.hidden = true;
  } else {
    const frag = document.createDocumentFragment();
    slice.forEach((item) => frag.append(createTableRow(item)));
    els.resultsTableBody.replaceChildren(frag);
    els.resultsTableWrap.hidden = false;
    els.resultsGrid.hidden = true;
  }

  const remaining = total - slice.length;
  els.paginationWrap.hidden = false;
  if (remaining > 0) {
    els.loadMoreBtn.hidden = false;
    els.loadMoreBtn.textContent = `+${Math.min(PAGE_SIZE, remaining)} more`;
    els.paginationInfo.textContent = `${slice.length.toLocaleString('en-IN')} / ${total.toLocaleString('en-IN')}`;
  } else {
    els.loadMoreBtn.hidden = true;
    els.paginationInfo.textContent = `${total.toLocaleString('en-IN')} / ${total.toLocaleString('en-IN')}`;
  }

  updateDocumentMeta();
  syncUrl();
}

function setView(mode) {
  state.view = mode;
  els.viewGridBtn.setAttribute('aria-pressed', String(mode === 'grid'));
  els.viewTableBtn.setAttribute('aria-pressed', String(mode === 'table'));
  applyFiltersAndRender({ resetPage: false });
}

function runNewQuery(q) {
  state.query = q;
  els.searchInput.value = q;
  els.clearSearchBtn.hidden = !q;
  if (q.trim() && state.sort !== 'relevance') {
    state.sort = 'relevance';
    els.sortSelect.value = 'relevance';
  }
  applyFiltersAndRender({ resetPage: true });
}

function resetAll() {
  state.query = '';
  state.type = '';
  state.group = '';
  state.route = '';
  state.form = '';
  state.price = '';
  state.savedOnly = false;
  state.sort = 'relevance';
  els.searchInput.value = '';
  els.clearSearchBtn.hidden = true;
  els.filterGroup.value = '';
  els.filterRoute.value = '';
  els.filterForm.value = '';
  els.filterPrice.value = '';
  els.filterSavedOnly.checked = false;
  els.sortSelect.value = 'relevance';
  for (const btn of els.typePills.querySelectorAll('.type-pill')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.type === ''));
  }
  applyFiltersAndRender({ resetPage: true });
}

// Detail dialog
let toastTimer;
function showToast(targetEl, msg) {
  targetEl.textContent = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { targetEl.textContent = ''; }, 2000);
}

function makeSearchChips(items, container, section, className = 'search-chip') {
  if (!items || items.length === 0) {
    section.hidden = true;
    container.replaceChildren();
    return;
  }
  section.hidden = false;
  const frag = document.createDocumentFragment();
  for (const text of items) {
    frag.append(
      el('button', {
        type: 'button',
        className,
        text,
        'data-tooltip': `Search "${text}"`,
        onClick: async () => {
          await closeTopLayer(els.detailDialog);
          state.type = '';
          state.group = '';
          state.route = '';
          state.form = '';
          state.price = '';
          state.savedOnly = false;
          els.filterGroup.value = '';
          els.filterRoute.value = '';
          els.filterForm.value = '';
          els.filterPrice.value = '';
          els.filterSavedOnly.checked = false;
          for (const btn of els.typePills.querySelectorAll('.type-pill')) {
            btn.setAttribute('aria-pressed', String(btn.dataset.type === ''));
          }
          runNewQuery(text);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        },
      })
    );
  }
  container.replaceChildren(frag);
}

function openDetail(product) {
  hideTooltip();
  state.activeProduct = product;
  els.detailToast.textContent = '';

  els.detailBadges.replaceChildren(
    el('span', { className: `type-badge type-${product.productType}` }, [
      svgIcon(TYPE_ICON_PATHS[product.productType] || TYPE_ICON_PATHS.medicine, 12),
      el('span', { text: typeLabel(product.productType) }),
    ]),
    el('span', { className: 'cat-link', text: product.group })
  );

  els.detailTitle.textContent = product.genericName;
  els.detailClass.textContent = product.therapeuticClass;

  const mrpUnlisted = !Number(product.mrp);
  els.detailPrice.textContent = mrpUnlisted ? 'Unlisted (0)' : formatMRP(product.mrp);
  els.detailUnit.textContent = product.unitSize;
  els.detailCode.textContent = product.drugCode;
  els.copyCodeBtn.setAttribute('data-tooltip', `Copy code ${product.drugCode}`);
  updateDetailSaveBtn(product.drugCode);
  els.detailDesc.textContent = product.description;

  const specs = [
    ['Strength', product.strength || 'Not specified'],
    ['Form', product.dosageForm],
    ['Route', product.route],
    ['Group', product.groupRaw && product.groupRaw !== product.group
      ? `${product.group} (raw: ${product.groupRaw})`
      : product.group],
  ];
  const specFrag = document.createDocumentFragment();
  for (const [label, value] of specs) {
    specFrag.append(el('div', {}, [el('dt', { text: label }), el('dd', { text: value })]));
  }
  els.detailSpecs.replaceChildren(specFrag);

  makeSearchChips(product.salts, els.detailSalts, els.detailSaltsSec, 'search-chip salt-chip');
  makeSearchChips(product.conditions, els.detailConditions, els.detailConditionsSec);
  makeSearchChips(product.symptoms, els.detailSymptoms, els.detailSymptomsSec);
  makeSearchChips(product.keywords, els.detailKeywords, els.detailKeywordsSec);

  const related = state.engine.findRelated(product, 8);
  if (related.length > 0) {
    els.detailRelatedSec.hidden = false;
    const relFrag = document.createDocumentFragment();
    for (const r of related) {
      relFrag.append(
        el('button', {
          type: 'button',
          className: 'related-item',
          onClick: () => {
            openDetail(r);
            els.detailDialog.scrollTop = 0;
          },
        }, [
          el('span', {}, [
            el('span', { className: 'related-item-name', text: r.genericName }),
            el('span', { className: 'related-item-sub', text: `${r.dosageForm} | ${r.unitSize} | #${r.drugCode}` }),
          ]),
          el('span', { className: 'related-item-price', text: formatMRP(r.mrp) }),
        ])
      );
    }
    els.detailRelated.replaceChildren(relFrag);
  } else {
    els.detailRelatedSec.hidden = true;
    els.detailRelated.replaceChildren();
  }

  updateDocumentMeta();
  syncUrl();
  if (!els.detailDialog.open) els.detailDialog.showModal();
  els.detailDialog.scrollTop = 0;
}

// Saved dialog
function renderShortlistDialog() {
  const items = Array.from(state.shortlist)
    .map((code) => state.byCode.get(code))
    .filter(Boolean);

  const hasItems = items.length > 0;
  els.copyShortlistBtn.hidden = !hasItems;
  els.clearShortlistBtn.hidden = !hasItems;

  if (!hasItems) {
    els.shortlistItems.replaceChildren(
      el('p', { className: 'shortlist-empty', text: 'No saved items' })
    );
    els.shortlistFooter.hidden = true;
    return;
  }

  let total = 0;
  let unlistedCount = 0;
  const frag = document.createDocumentFragment();
  for (const p of items) {
    const mrp = Number(p.mrp) || 0;
    if (mrp > 0) total += mrp;
    else unlistedCount += 1;

    frag.append(
      el('div', { className: 'shortlist-row' }, [
        el('div', { className: 'shortlist-row-info' }, [
          el('button', {
            type: 'button',
            className: 'shortlist-row-name',
            text: p.genericName,
            onClick: async () => {
              await closeTopLayer(els.shortlistDialog);
              openDetail(p);
            },
          }),
          el('div', {
            className: 'shortlist-row-meta',
            text: `#${p.drugCode} | ${p.unitSize} | ${formatMRP(p.mrp)}`,
          }),
        ]),
        el('button', {
          type: 'button',
          className: 'icon-btn sm danger-icon',
          'aria-label': `Remove ${p.genericName}`,
          'data-tooltip': 'Remove',
          onClick: () => toggleSaved(p.drugCode),
        }, [svgIcon(TRASH_PATHS, 14)]),
      ])
    );
  }
  els.shortlistItems.replaceChildren(frag);
  els.shortlistFooter.hidden = false;
  const formattedTotal = Number.isInteger(total) ? total : total.toFixed(2);
  els.shortlistTotal.textContent = unlistedCount > 0
    ? `₹${formattedTotal} (+${unlistedCount} unlisted)`
    : `₹${formattedTotal} (${items.length})`;
}

async function copyText(text, toastEl, okMsg) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(toastEl, okMsg);
  } catch {
    showToast(toastEl, 'Copy failed');
  }
}

// Data loading
function initializeWithData(data) {
  const products = Array.isArray(data) ? data : data.products;
  if (!Array.isArray(products) || products.length === 0) {
    throw new Error('Missing products array.');
  }

  state.metadata = Array.isArray(data) ? null : data.metadata || null;
  state.products = products;
  state.byCode = new Map(products.map((p) => [String(p.drugCode), p]));
  state.engine = createSearchEngine(products);

  const saltsCount = state.metadata?.uniqueSalts;
  const groupCount = state.metadata?.uniqueGroups;
  els.footerCount.textContent = `${products.length.toLocaleString('en-IN')} items`;
  els.infoPopStats.textContent = saltsCount && groupCount
    ? `${products.length.toLocaleString('en-IN')} items, ${saltsCount.toLocaleString('en-IN')} salts, ${groupCount} categories.`
    : `${products.length.toLocaleString('en-IN')} items.`;
  if (state.metadata?.disclaimer) {
    els.infoPopNote.textContent = state.metadata.disclaimer;
  }

  const initialCode = readUrlState();
  populateFacetControls();
  // Auto-open filters strip if URL already has non-type filters
  if (state.group || state.route || state.form || state.price || state.savedOnly) {
    els.filtersPanel.hidden = false;
    els.filterToggleBtn.setAttribute('aria-expanded', 'true');
  }
  applyFiltersAndRender({ resetPage: true });

  if (initialCode && state.byCode.has(initialCode)) {
    openDetail(state.byCode.get(initialCode));
  }
}

async function fetchCatalog() {
  const candidates = ['./data/products.min.json', './products.json'];
  let lastErr;
  for (const url of candidates) {
    try {
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      return await resp.json();
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr;
}

async function boot() {
  syncThemeTooltip();
  loadShortlist();
  updateShortlistBadge();
  wireTooltips();
  wireDialogEnhancements(els.detailDialog);
  wireDialogEnhancements(els.shortlistDialog);
  wireEvents();

  try {
    const data = await fetchCatalog();
    initializeWithData(data);
  } catch (err) {
    els.loadingState.hidden = true;
    els.resultsCount.textContent = '0';
    els.loadError.hidden = false;
    if (window.location.protocol !== 'file:') {
      els.loadErrorMsg.textContent = `Could not load catalog (${err.message}).`;
    }
  }
}

function wireEvents() {
  els.themeToggleBtn.addEventListener('click', toggleTheme);
  els.brandReset.addEventListener('click', (e) => {
    e.preventDefault();
    resetAll();
  });

  let debounceTimer;
  els.searchInput.addEventListener('input', () => {
    const val = els.searchInput.value;
    els.clearSearchBtn.hidden = !val;
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      state.query = val;
      if (val.trim() && state.sort !== 'relevance') {
        state.sort = 'relevance';
        els.sortSelect.value = 'relevance';
      }
      applyFiltersAndRender({ resetPage: true });
    }, 100);
  });

  // IME-safe Enter handling
  els.searchInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      if (event.isComposing || event.keyCode === 229) return;
      clearTimeout(debounceTimer);
      els.searchForm.requestSubmit();
    }
  });

  els.searchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    clearTimeout(debounceTimer);
    runNewQuery(els.searchInput.value);
  });

  els.clearSearchBtn.addEventListener('click', () => {
    clearTimeout(debounceTimer);
    runNewQuery('');
    els.searchInput.focus();
  });

  document.addEventListener('keydown', (e) => {
    if (els.detailDialog.open || els.shortlistDialog.open) return;
    const tag = document.activeElement?.tagName;
    if ((e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
      e.preventDefault();
      els.searchInput.focus();
      els.searchInput.select();
    }
  });

  const toggleFooterPanel = (target) => {
    const isCat = target === 'cat';
    const activePanel = isCat ? els.categoriesPanel : els.faqPanel;
    const otherPanel = isCat ? els.faqPanel : els.categoriesPanel;
    const activeBtn = isCat ? els.footerCatBtn : els.footerFaqBtn;
    const otherBtn = isCat ? els.footerFaqBtn : els.footerCatBtn;
    const nextOpen = activePanel.hidden;
    otherPanel.hidden = true;
    otherBtn.setAttribute('aria-expanded', 'false');
    activePanel.hidden = !nextOpen;
    activeBtn.setAttribute('aria-expanded', String(nextOpen));
    if (nextOpen) {
      requestAnimationFrame(() => activePanel.scrollIntoView({ behavior: 'smooth', block: 'end' }));
    }
  };
  els.footerCatBtn.addEventListener('click', () => toggleFooterPanel('cat'));
  els.footerFaqBtn.addEventListener('click', () => toggleFooterPanel('faq'));

  els.filterToggleBtn.addEventListener('click', () => {
    const nextOpen = els.filtersPanel.hidden;
    els.filtersPanel.hidden = !nextOpen;
    els.filterToggleBtn.setAttribute('aria-expanded', String(nextOpen));
  });

  els.filterGroup.addEventListener('change', () => { state.group = els.filterGroup.value; applyFiltersAndRender({ resetPage: true }); });
  els.filterRoute.addEventListener('change', () => { state.route = els.filterRoute.value; applyFiltersAndRender({ resetPage: true }); });
  els.filterForm.addEventListener('change', () => { state.form = els.filterForm.value; applyFiltersAndRender({ resetPage: true }); });
  els.filterPrice.addEventListener('change', () => { state.price = els.filterPrice.value; applyFiltersAndRender({ resetPage: true }); });
  els.filterSavedOnly.addEventListener('change', () => { state.savedOnly = els.filterSavedOnly.checked; applyFiltersAndRender({ resetPage: true }); });

  els.resetFiltersBtn.addEventListener('click', resetAll);
  els.emptyResetBtn.addEventListener('click', resetAll);

  els.sortSelect.addEventListener('change', () => { state.sort = els.sortSelect.value; applyFiltersAndRender({ resetPage: true }); });
  els.viewGridBtn.addEventListener('click', () => setView('grid'));
  els.viewTableBtn.addEventListener('click', () => setView('table'));
  els.loadMoreBtn.addEventListener('click', () => { state.shownCount += PAGE_SIZE; applyFiltersAndRender({ resetPage: false }); });

  els.manualFileInput.addEventListener('change', async () => {
    const file = els.manualFileInput.files?.[0];
    if (!file) return;
    try {
      initializeWithData(JSON.parse(await file.text()));
    } catch (err) {
      els.loadErrorMsg.textContent = `Invalid JSON: ${err.message}`;
    }
  });

  els.detailCloseBtn.addEventListener('click', () => closeTopLayer(els.detailDialog));
  els.copyCodeBtn.addEventListener('click', () => {
    if (!state.activeProduct) return;
    copyText(state.activeProduct.drugCode, els.detailToast, `Copied #${state.activeProduct.drugCode}`);
  });
  els.detailSaveBtn.addEventListener('click', () => {
    if (!state.activeProduct) return;
    toggleSaved(state.activeProduct.drugCode);
  });
  els.detailShareBtn.addEventListener('click', () => {
    copyText(window.location.href, els.detailToast, 'Link copied');
  });

  els.openShortlistBtn.addEventListener('click', () => {
    els.shortlistToast.textContent = '';
    renderShortlistDialog();
    els.shortlistDialog.showModal();
  });
  els.shortlistCloseBtn.addEventListener('click', () => closeTopLayer(els.shortlistDialog));
  els.copyShortlistBtn.addEventListener('click', () => {
    const lines = Array.from(state.shortlist)
      .map((code) => state.byCode.get(code))
      .filter(Boolean)
      .map((p, i) => `${i + 1}. #${p.drugCode}: ${p.genericName} (${p.unitSize}) - ${formatMRP(p.mrp)}`);
    copyText(lines.join('\n'), els.shortlistToast, 'Copied');
  });
  els.clearShortlistBtn.addEventListener('click', () => {
    state.shortlist.clear();
    saveShortlist();
    renderShortlistDialog();
    applyFiltersAndRender({ resetPage: false });
  });
}

boot();
