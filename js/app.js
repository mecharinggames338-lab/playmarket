// ============================================================
//  PlayMarket — бизнес-логика приложения
// ============================================================

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

const LS_KEYS = {
  balance: 'plak_balance',
  orders: 'plak_orders',
  reviews: 'plak_reviews',
  custom: 'plak_custom_products',
  favorites: 'plak_favorites',
  transactions: 'plak_transactions',
  sellerStats: 'plak_seller_stats',
  theme: 'plak_theme'
};

const state = {
  selectedGame: 'all',
  category: 'all',
  search: '',
  priceMin: null,
  priceMax: null,
  chips: { instant: false, online: false, discount: false },
  sort: 'popular',
  balance: 2000,
  orders: [],
  reviews: {},
  customProducts: [],
  currentProductId: null,
  currentOrderId: null,
  selectedPayment: 'sbp',
  selectedCoverStyle: 0,
  botReplyIndex: {},
  favorites: [],
  transactions: [],
  sellerStats: { sold: 0, earned: 0 },
  onlyFavorites: false,
  appliedPromo: null,
  theme: 'light'
};

// ---------- localStorage ----------
function lsLoad() {
  try {
    const b = localStorage.getItem(LS_KEYS.balance);
    if (b !== null) state.balance = Number(b);
    const o = localStorage.getItem(LS_KEYS.orders);
    if (o) state.orders = JSON.parse(o);
    const r = localStorage.getItem(LS_KEYS.reviews);
    if (r) state.reviews = JSON.parse(r);
    const c = localStorage.getItem(LS_KEYS.custom);
    if (c) state.customProducts = JSON.parse(c);
    const f = localStorage.getItem(LS_KEYS.favorites);
    if (f) state.favorites = JSON.parse(f);
    const t = localStorage.getItem(LS_KEYS.transactions);
    if (t) state.transactions = JSON.parse(t);
    const ss = localStorage.getItem(LS_KEYS.sellerStats);
    if (ss) state.sellerStats = JSON.parse(ss);
    const th = localStorage.getItem(LS_KEYS.theme);
    if (th === 'dark' || th === 'light') state.theme = th;
  } catch (e) {
    console.warn('Не удалось загрузить данные из localStorage', e);
  }
}

function lsSaveBalance() { localStorage.setItem(LS_KEYS.balance, String(state.balance)); }
function lsSaveOrders() { localStorage.setItem(LS_KEYS.orders, JSON.stringify(state.orders)); }
function lsSaveReviews() { localStorage.setItem(LS_KEYS.reviews, JSON.stringify(state.reviews)); }
function lsSaveCustom() { localStorage.setItem(LS_KEYS.custom, JSON.stringify(state.customProducts)); }
function lsSaveFavorites() { localStorage.setItem(LS_KEYS.favorites, JSON.stringify(state.favorites)); }
function lsSaveTransactions() { localStorage.setItem(LS_KEYS.transactions, JSON.stringify(state.transactions)); }
function lsSaveSellerStats() { localStorage.setItem(LS_KEYS.sellerStats, JSON.stringify(state.sellerStats)); }
function lsSaveTheme() { localStorage.setItem(LS_KEYS.theme, state.theme); }

// ---------- Утилиты ----------
function esc(str) {
  const div = document.createElement('div');
  div.textContent = String(str ?? '');
  return div.innerHTML;
}

function fmtPrice(n) {
  return Number(n).toLocaleString('ru-RU') + ' ₽';
}

function gameById(id) { return GAMES.find(g => g.id === id) || GAMES[0]; }
function catById(id) { return CATEGORIES.find(c => c.id === id) || CATEGORIES[0]; }

function discountPercent(p) {
  if (!p.oldPrice || p.oldPrice <= p.price) return 0;
  return Math.round((1 - p.price / p.oldPrice) * 100);
}

function allProducts() {
  return [...state.customProducts, ...PRODUCTS];
}

function findProduct(id) {
  return allProducts().find(p => p.id === id) || null;
}

function timeNow() {
  return new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
}

function refreshIcons() {
  if (window.lucide) window.lucide.createIcons();
}

function pluralize(n, forms) {
  const abs = Math.abs(n) % 100;
  const d = abs % 10;
  if (abs > 10 && abs < 20) return forms[2];
  if (d > 1 && d < 5) return forms[1];
  if (d === 1) return forms[0];
  return forms[2];
}

// ---------- История операций кошелька ----------
function addTransaction(type, amount, title) {
  state.transactions.unshift({
    id: 'tx-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
    type: type,
    amount: amount,
    title: title,
    date: new Date().toLocaleDateString('ru-RU'),
    time: timeNow()
  });
  if (state.transactions.length > 60) state.transactions.length = 60;
  lsSaveTransactions();
}

const TX_META = {
  topup:    { icon: '➕', label: 'Пополнение баланса' },
  purchase: { icon: '🛒', label: 'Покупка' },
  sale:     { icon: '💰', label: 'Доход от продажи' },
  withdraw: { icon: '📤', label: 'Вывод средств' }
};

function renderTxHistory() {
  const box = $('#txHistory');
  if (!box) return;
  if (state.transactions.length === 0) {
    box.innerHTML = '<div class="text-xs text-slate-400 text-center py-4">Операций пока не было</div>';
    return;
  }
  box.innerHTML = state.transactions.map(tx => {
    const meta = TX_META[tx.type] || { icon: '•', label: tx.type };
    const pos = tx.amount >= 0;
    return '<div class="tx-item">' +
      '<span class="tx-icon" style="background:' + (pos ? 'rgba(22,163,74,.12)' : 'rgba(220,38,38,.12)') + '">' + meta.icon + '</span>' +
      '<span class="min-w-0 flex-1">' +
      '<span class="block text-xs font-semibold text-slate-700 truncate">' + esc(tx.title || meta.label) + '</span>' +
      '<span class="block text-[10px] text-slate-400">' + esc(tx.date) + ' • ' + esc(tx.time) + '</span>' +
      '</span>' +
      '<span class="text-sm font-extrabold shrink-0 ' + (pos ? 'tx-pos' : 'tx-neg') + '">' + (pos ? '+' : '−') + fmtPrice(Math.abs(tx.amount)) + '</span>' +
      '</div>';
  }).join('');
}

// ---------- Генерация SVG-обложек ----------
function makeCover(colors, emoji, variant) {
  const [c1, c2] = colors;
  let shapes = '';
  const v = variant % 3;
  if (v === 0) {
    shapes = '<circle cx="330" cy="35" r="90" fill="rgba(255,255,255,.12)"/><circle cx="55" cy="195" r="60" fill="rgba(255,255,255,.10)"/><circle cx="120" cy="30" r="24" fill="rgba(255,255,255,.14)"/>';
  } else if (v === 1) {
    shapes = '<rect x="255" y="-45" width="170" height="170" rx="36" transform="rotate(24 340 40)" fill="rgba(255,255,255,.13)"/><circle cx="65" cy="185" r="52" fill="rgba(255,255,255,.10)"/><rect x="20" y="150" width="70" height="70" rx="18" transform="rotate(-15 55 185)" fill="rgba(255,255,255,.10)"/>';
  } else {
    shapes = '<path d="M0 165 Q100 105 200 150 T400 125 V220 H0 Z" fill="rgba(255,255,255,.13)"/><circle cx="345" cy="55" r="42" fill="rgba(255,255,255,.15)"/><circle cx="290" cy="120" r="18" fill="rgba(255,255,255,.12)"/>';
  }
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="225" viewBox="0 0 400 225">' +
    '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/>' +
    '</linearGradient></defs>' +
    '<rect width="400" height="225" fill="url(#g)"/>' + shapes +
    '<text x="200" y="138" font-size="76" text-anchor="middle">' + emoji + '</text></svg>';
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}

function coverFor(p) {
  if (p.customColors) return makeCover(p.customColors, p.coverEmoji || '🎁', p.coverVariant || 0);
  const g = gameById(p.gameId);
  return makeCover(g.colors, p.coverEmoji || '🎁', p.coverVariant || 0);
}

// ---------- Тосты ----------
function toast(message, type = 'info') {
  const wrap = $('#toast');
  const el = document.createElement('div');
  el.className = 'toast-item ' + (type === 'success' ? 'success' : type === 'error' ? 'error' : '');
  el.innerHTML = '<span>' + (type === 'success' ? '✅' : type === 'error' ? '⚠️' : 'ℹ️') + '</span><span>' + esc(message) + '</span>';
  wrap.appendChild(el);
  setTimeout(() => {
    el.style.transition = 'opacity .3s ease, transform .3s ease';
    el.style.opacity = '0';
    el.style.transform = 'translateX(24px)';
    setTimeout(() => el.remove(), 320);
  }, 2600);
}

// ---------- Модалки ----------
function openModal(id) {
  $('#' + id).classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeModal(id) {
  const el = id ? $('#' + id) : null;
  if (!el) return;
  el.classList.add('hidden');
  document.body.style.overflow = '';
  if (id === 'orderModal') state.currentOrderId = null;
}

function closeAllModals() {
  ['productModal', 'orderModal', 'sellModal', 'topupModal', 'myItemsModal', 'sellerModal'].forEach(closeModal);
}
// ---------- Шапка: баланс и счётчики ----------
function renderHeader() {
  $('#balanceValue').textContent = fmtPrice(state.balance);
  const pb = $('#purchasesBadge');
  pb.textContent = String(state.orders.length);
  pb.classList.toggle('hidden', state.orders.length === 0);
  pb.classList.toggle('flex', state.orders.length > 0);
  const unread = state.orders.reduce((s, o) => s + (o.unread || 0), 0);
  const cb = $('#chatBadge');
  cb.textContent = String(unread);
  cb.classList.toggle('hidden', unread === 0);
  cb.classList.toggle('flex', unread > 0);
  const mb = $('#myItemsBadge');
  mb.textContent = String(state.customProducts.length);
  mb.classList.toggle('hidden', state.customProducts.length === 0);
  mb.classList.toggle('flex', state.customProducts.length > 0);
  const fb = $('#favBadge');
  fb.textContent = String(state.favorites.length);
  fb.classList.toggle('hidden', state.favorites.length === 0);
  fb.classList.toggle('flex', state.favorites.length > 0);
  $('#favBtn').classList.toggle('active', state.onlyFavorites);
}

// ---------- Лента игр ----------
function renderGames() {
  const strip = $('#gamesStrip');
  const items = [{ id: 'all', name: 'Все игры', emoji: '🎮', colors: ['#475569', '#1e293b'], tag: '' }, ...GAMES];
  strip.innerHTML = items.map(g => {
    const active = state.selectedGame === g.id ? 'active' : '';
    return '<div class="game-card ' + active + '" data-game="' + g.id + '" style="background:linear-gradient(135deg,' + g.colors[0] + ',' + g.colors[1] + ')">' +
      '<span class="game-deco" style="width:70px;height:70px;top:-20px;right:-20px"></span>' +
      '<span class="game-deco" style="width:40px;height:40px;bottom:-12px;right:24px"></span>' +
      '<div class="game-emoji mb-2">' + g.emoji + '</div>' +
      '<div class="font-bold text-sm leading-tight">' + esc(g.name) + '</div>' +
      (g.tag ? '<div class="text-[11px] text-white/70 mt-0.5">' + esc(g.tag) + '</div>' : '') +
      '</div>';
  }).join('');
  strip.querySelectorAll('.game-card').forEach(card => {
    card.addEventListener('click', () => {
      state.selectedGame = card.dataset.game;
      state.category = 'all';
      renderGames();
      renderCategories();
      renderProducts();
    });
  });
}

// ---------- Категории ----------
function renderCategories() {
  const wrap = $('#categoriesPills');
  const g = state.selectedGame === 'all' ? null : gameById(state.selectedGame);
  $('#categoryTitle').textContent = g ? 'Категории — ' + g.name : 'Категории';
  wrap.innerHTML = CATEGORIES.map(c => {
    const active = state.category === c.id ? 'active' : '';
    return '<button class="cat-pill ' + active + '" data-cat="' + c.id + '">' + esc(c.name) + '</button>';
  }).join('');
  wrap.querySelectorAll('.cat-pill').forEach(pill => {
    pill.addEventListener('click', () => {
      state.category = pill.dataset.cat;
      renderCategories();
      renderProducts();
    });
  });
}

// ---------- Фильтрация и сортировка ----------
function getFilteredProducts() {
  let list = allProducts();
  // Снятые с продажи лоты пользователя не показываем на витрине
  list = list.filter(p => !(String(p.id).startsWith('custom-') && p.active === false));
  if (state.onlyFavorites) list = list.filter(p => state.favorites.includes(p.id));
  if (state.selectedGame !== 'all') list = list.filter(p => p.gameId === state.selectedGame);
  if (state.category !== 'all') list = list.filter(p => p.category === state.category);
  if (state.search.trim()) {
    const q = state.search.trim().toLowerCase();
    list = list.filter(p => {
      const g = gameById(p.gameId);
      return p.title.toLowerCase().includes(q) || g.name.toLowerCase().includes(q) ||
             catById(p.category).name.toLowerCase().includes(q) || p.seller.name.toLowerCase().includes(q);
    });
  }
  if (state.priceMin !== null) list = list.filter(p => p.price >= state.priceMin);
  if (state.priceMax !== null) list = list.filter(p => p.price <= state.priceMax);
  if (state.chips.instant) list = list.filter(p => p.instant);
  if (state.chips.online) list = list.filter(p => p.seller.online);
  if (state.chips.discount) list = list.filter(p => discountPercent(p) > 0);

  const sorted = [...list];
  switch (state.sort) {
    case 'cheap': sorted.sort((a, b) => a.price - b.price); break;
    case 'expensive': sorted.sort((a, b) => b.price - a.price); break;
    case 'rating': sorted.sort((a, b) => b.seller.rating - a.seller.rating || b.seller.reviews - a.seller.reviews); break;
    default: sorted.sort((a, b) => (b.seller.reviews * b.seller.rating) - (a.seller.reviews * a.seller.rating));
  }
  // Свежие лоты пользователя (кастомные) всегда закрепляются в начале витрины
  const isCustom = p => String(p.id).startsWith('custom-');
  sorted.sort((a, b) => Number(isCustom(b)) - Number(isCustom(a)));
  return sorted;
}

function updateActiveFiltersInfo() {
  const parts = [];
  if (state.selectedGame !== 'all') parts.push('игра: ' + gameById(state.selectedGame).name);
  if (state.category !== 'all') parts.push('категория: ' + catById(state.category).name);
  if (state.search.trim()) parts.push('поиск: «' + state.search.trim() + '»');
  if (state.priceMin !== null || state.priceMax !== null) {
    parts.push('цена: ' + (state.priceMin ?? '0') + ' — ' + (state.priceMax ?? '∞') + ' ₽');
  }
  if (state.chips.instant) parts.push('⚡ моментальная');
  if (state.chips.online) parts.push('🟢 онлайн');
  if (state.chips.discount) parts.push('🔥 со скидкой');
  if (state.onlyFavorites) parts.push('❤️ только избранное');
  const info = $('#activeFiltersInfo');
  info.classList.toggle('hidden', parts.length === 0);
  info.classList.toggle('flex', parts.length > 0);
  $('#activeFiltersText').textContent = parts.join(' • ');
}

function resetAllFilters() {
  state.selectedGame = 'all';
  state.category = 'all';
  state.search = '';
  state.priceMin = null;
  state.priceMax = null;
  state.chips = { instant: false, online: false, discount: false };
  state.sort = 'popular';
  state.onlyFavorites = false;
  $('#searchInput').value = '';
  $('#searchClear').classList.add('hidden');
  $('#priceMin').value = '';
  $('#priceMax').value = '';
  $('#sortSelect').value = 'popular';
  $$('.chip').forEach(c => c.classList.remove('active'));
  renderGames();
  renderCategories();
  renderProducts();
}
// ---------- Витрина товаров ----------
function sellerRowHtml(p) {
  const s = p.seller;
  const initial = esc(s.name.charAt(0).toUpperCase());
  return '<div class="seller-row flex items-center gap-2 mt-auto pt-2 border-t border-slate-100" data-seller="' + esc(s.name) + '" title="Профиль продавца">' +
    '<span class="seller-avatar" style="background:' + s.color + '">' + initial +
    (s.online ? '<span class="online-dot"></span>' : '') + '</span>' +
    '<span class="text-xs font-medium text-slate-600 truncate">' + esc(s.name) + '</span>' +
    '<span class="flex items-center gap-0.5 ml-auto shrink-0 text-xs font-bold text-slate-700">' +
    '<i data-lucide="star" class="w-3.5 h-3.5 text-amber-400 fill-amber-400"></i>' + s.rating.toFixed(1) +
    '<span class="text-slate-400 font-normal">(' + s.reviews + ')</span></span>' +
    '</div>';
}

function productCardHtml(p, index) {
  const g = gameById(p.gameId);
  const disc = discountPercent(p);
  const sticker = disc > 0
    ? '<span class="discount-sticker ' + (disc >= 25 ? 'violet' : '') + '">-' + disc + '%</span>' : '';
  return '<article class="product-card" data-product="' + p.id + '" style="animation-delay:' + Math.min(index * 40, 400) + 'ms">' +
    '<div class="product-cover">' +
    '<img src="' + coverFor(p) + '" alt="' + esc(p.title) + '" loading="lazy">' +
    '<span class="game-badge">' + g.emoji + ' ' + esc(g.name) + '</span>' + sticker +
    (p.instant ? '<span class="instant-badge"><i data-lucide="zap" class="w-3 h-3"></i> Моментально</span>' : '') +
    '<button class="fav-btn' + (state.favorites.includes(p.id) ? ' active' : '') + '" data-fav="' + p.id + '" title="В избранное" aria-label="В избранное"><i data-lucide="heart" class="w-4 h-4"></i></button>' +
    '</div>' +
    '<div class="p-3.5 flex flex-col gap-2 flex-1">' +
    '<h3 class="font-semibold text-sm text-slate-800 leading-snug line-clamp-2">' + esc(p.title) + '</h3>' +
    '<div class="flex items-baseline gap-2 flex-wrap">' +
    '<span class="text-lg font-extrabold text-slate-900">' + fmtPrice(p.price) + '</span>' +
    (p.oldPrice ? '<span class="text-xs text-slate-400 line-through">' + fmtPrice(p.oldPrice) + '</span>' : '') +
    '</div>' +
    sellerRowHtml(p) +
    '</div></article>';
}

function renderProducts() {
  const list = getFilteredProducts();
  const grid = $('#productsGrid');
  const g = state.selectedGame === 'all' ? null : gameById(state.selectedGame);
  $('#showcaseTitle').textContent = g ? g.name + ' — товары' : 'Свежие лоты на витрине';
  $('#productsCount').textContent = list.length + ' ' + pluralize(list.length, ['товар', 'товара', 'товаров']);
  grid.innerHTML = list.map((p, i) => productCardHtml(p, i)).join('');
  grid.querySelectorAll('.product-card').forEach(card => {
    card.addEventListener('click', () => openProductModal(card.dataset.product));
    const fav = card.querySelector('.fav-btn');
    if (fav) {
      fav.addEventListener('click', e => {
        e.stopPropagation();
        toggleFavorite(fav.dataset.fav);
      });
    }
    const srow = card.querySelector('.seller-row');
    if (srow) {
      srow.addEventListener('click', e => {
        e.stopPropagation();
        openSellerModal(srow.dataset.seller);
      });
    }
  });
  $('#emptyState').classList.toggle('hidden', list.length > 0);
  updateActiveFiltersInfo();
  refreshIcons();
}

// ---------- Подсказки поиска ----------
function renderSuggestions() {
  const box = $('#searchSuggestions');
  const q = state.search.trim().toLowerCase();
  if (!q) { hideSuggestions(); return; }
  const matches = allProducts().filter(p => {
    const g = gameById(p.gameId);
    return p.title.toLowerCase().includes(q) || g.name.toLowerCase().includes(q);
  }).slice(0, 7);
  if (matches.length === 0) {
    box.innerHTML = '<div class="suggestion-item text-slate-400 cursor-default">Ничего не найдено по запросу «' + esc(state.search.trim()) + '»</div>';
  } else {
    box.innerHTML = matches.map(p => {
      const g = gameById(p.gameId);
      return '<div class="suggestion-item" data-suggest="' + p.id + '">' +
        '<span class="text-lg">' + g.emoji + '</span>' +
        '<span class="min-w-0"><span class="block text-sm font-medium text-slate-700 truncate">' + esc(p.title) + '</span>' +
        '<span class="block text-xs text-slate-400">' + esc(g.name) + ' • ' + fmtPrice(p.price) + '</span></span>' +
        '<i data-lucide="arrow-up-left" class="w-4 h-4 text-slate-300 ml-auto shrink-0"></i></div>';
    }).join('');
    box.querySelectorAll('[data-suggest]').forEach(item => {
      item.addEventListener('mousedown', e => {
        e.preventDefault();
        openProductModal(item.dataset.suggest);
        hideSuggestions();
      });
    });
  }
  box.classList.remove('hidden');
  refreshIcons();
}

function hideSuggestions() {
  $('#searchSuggestions').classList.add('hidden');
}
// ---------- Модалка товара ----------
function openProductModal(id) {
  const p = findProduct(id);
  if (!p) return;
  state.currentProductId = id;
  state.appliedPromo = null;
  const g = gameById(p.gameId);
  const c = catById(p.category);
  const disc = discountPercent(p);
  const s = p.seller;
  const body = $('#productModalBody');
  body.innerHTML =
    '<div class="relative">' +
    '<img src="' + coverFor(p) + '" alt="' + esc(p.title) + '" class="w-full h-52 object-cover rounded-t-2xl">' +
    '<button data-close="productModal" class="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 hover:bg-white shadow flex items-center justify-center transition-colors"><i data-lucide="x" class="w-5 h-5 text-slate-600"></i></button>' +
    (disc > 0 ? '<span class="discount-sticker ' + (disc >= 25 ? 'violet' : '') + '">-' + disc + '%</span>' : '') +
    '</div>' +
    '<div class="p-5 space-y-4">' +
    '<div class="flex items-center gap-2 flex-wrap">' +
    '<span class="status-pill bg-blue-50 text-[#2563EB]">' + g.emoji + ' ' + esc(g.name) + '</span>' +
    '<span class="status-pill bg-slate-100 text-slate-600">' + esc(c.name) + '</span>' +
    (p.instant ? '<span class="status-pill bg-emerald-50 text-emerald-600"><i data-lucide="zap" class="w-3.5 h-3.5"></i> Моментальная выдача</span>' : '') +
    '</div>' +
    '<h2 class="text-xl font-extrabold text-slate-900 leading-tight">' + esc(p.title) + '</h2>' +
    '<div class="flex items-baseline gap-3">' +
    '<span id="modalPrice" class="text-3xl font-extrabold text-slate-900">' + fmtPrice(p.price) + '</span>' +
    (p.oldPrice ? '<span id="modalOldPrice" class="text-base text-slate-400 line-through">' + fmtPrice(p.oldPrice) + '</span>' : '') +
    '</div>' +
    '<div class="seller-row" data-seller="' + esc(s.name) + '" title="Профиль продавца">' +
    '<div class="flex items-center gap-3 p-3 rounded-xl bg-slate-50">' +
    '<span class="seller-avatar w-10 h-10 text-base" style="background:' + s.color + '">' + esc(s.name.charAt(0).toUpperCase()) + (s.online ? '<span class="online-dot"></span>' : '') + '</span>' +
    '<div class="min-w-0"><div class="font-semibold text-sm text-slate-800 truncate">' + esc(s.name) + '</div>' +
    '<div class="text-xs text-slate-500 flex items-center gap-1"><i data-lucide="star" class="w-3.5 h-3.5 text-amber-400 fill-amber-400"></i>' + s.rating.toFixed(1) + ' • ' + s.reviews + ' ' + pluralize(s.reviews, ['отзыв', 'отзыва', 'отзывов']) + (s.online ? ' • <span class="text-emerald-600 font-medium">онлайн</span>' : '') + '</div></div>' +
    '</div></div>' +
    '<div><div class="text-sm font-semibold text-slate-700 mb-1">Описание</div>' +
    '<p class="text-sm text-slate-600 leading-relaxed">' + esc(p.description) + '</p></div>' +
    (p.autoDelivery ? '<div class="flex items-start gap-2 p-3 rounded-xl border border-dashed border-emerald-300 bg-emerald-50/50 text-sm text-emerald-700"><i data-lucide="bot" class="w-4 h-4 mt-0.5 shrink-0"></i><span>Автовыдача: бот пришлёт данные сразу после оплаты, 24/7.</span></div>' : '') +
    '<div><div class="text-sm font-semibold text-slate-700 mb-2">Способ оплаты</div>' +
    '<div class="grid grid-cols-3 gap-2" id="payOptions">' +
    [['sbp', 'banknote', 'СБП'], ['card', 'credit-card', 'Карта'], ['yoomoney', 'wallet', 'ЮMoney']].map(function (o) {
      return '<button type="button" data-pay="' + o[0] + '" class="pay-option flex-col !items-center !gap-1.5' + (state.selectedPayment === o[0] ? ' active' : '') + '">' +
        '<i data-lucide="' + o[1] + '" class="w-5 h-5"></i><span class="text-xs">' + o[2] + '</span></button>';
    }).join('') +
    '</div></div>' +
    '<div class="p-3.5 rounded-xl bg-slate-50 border border-dashed border-slate-200">' +
    '<div class="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-1.5"><i data-lucide="ticket-percent" class="w-4 h-4 text-[#2563EB]"></i> Есть промокод?</div>' +
    '<div class="flex gap-2">' +
    '<input id="promoInput" type="text" maxlength="16" placeholder="PLAY10" class="form-input flex-1 uppercase font-mono">' +
    '<button id="promoApply" type="button" class="px-4 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-sm font-bold transition-colors shrink-0">Применить</button>' +
    '</div>' +
    '<div id="promoResult" class="hidden mt-2"></div>' +
    '</div>' +
    '<button id="buyBtn" class="w-full py-3.5 rounded-xl bg-[#2563EB] hover:bg-[#1d4ed8] active:scale-[.98] text-white font-bold text-base transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-500/25">' +
    '<i data-lucide="shopping-bag" class="w-5 h-5"></i> <span id="buyBtnLabel">Купить за ' + fmtPrice(p.price) + '</span></button>' +
    '</div>';
  body.querySelector('#buyBtn').addEventListener('click', () => buyProduct(p.id));
  Array.from(body.querySelectorAll('#payOptions [data-pay]')).forEach(btn => {
    btn.addEventListener('click', () => {
      state.selectedPayment = btn.dataset.pay;
      Array.from(body.querySelectorAll('#payOptions [data-pay]')).forEach(b => b.classList.toggle('active', b === btn));
    });
  });
  body.querySelector('#promoApply').addEventListener('click', () => applyPromo(p.id));
  body.querySelector('#promoInput').addEventListener('keydown', e => { if (e.key === 'Enter') applyPromo(p.id); });
  const srow = body.querySelector('.seller-row');
  if (srow) srow.addEventListener('click', () => openSellerModal(srow.dataset.seller));
  openModal('productModal');
  refreshIcons();
}

// ---------- Покупка ----------
function buyProduct(id) {
  const p = findProduct(id);
  if (!p) return;
  const price = finalPriceOf(p);
  if (state.balance < price) {
    toast('Недостаточно средств. Пополните баланс!', 'error');
    closeModal('productModal');
    openTopup();
    return;
  }
  state.balance -= price;
  lsSaveBalance();
  const promoCode = state.appliedPromo;
  addTransaction('purchase', -price, 'Покупка: ' + p.title);
  const order = {
    id: 'order-' + Date.now(),
    productId: p.id,
    title: p.title,
    price: price,
    promo: promoCode,
    createdAt: timeNow(),
    status: p.instant ? 'delivered' : 'waiting',
    payment: state.selectedPayment,
    unread: 0,
    messages: [{ from: 'system', text: 'Заказ создан. Баланс списан: ' + fmtPrice(price) + (promoCode ? ' (промокод ' + promoCode + ')' : '') + '.', time: timeNow() }],
    reviewed: false
  };
  if (p.instant && p.autoDelivery) {
    order.messages.push({ from: 'bot', text: '⚡ Автовыдача: ваш лот «' + p.title + '» готов!', time: timeNow() });
    order.messages.push({ from: 'bot', text: '🔐 Секретные данные: ' + p.autoDelivery.data, time: timeNow(), secret: true });
    order.messages.push({ from: 'seller', text: 'Проверьте данные и подтвердите получение. Если что-то не подошло — напишите, решим вопрос!', time: timeNow() });
  } else {
    order.messages.push({ from: 'seller', text: 'Здравствуйте! Вижу ваш заказ «' + p.title + '». Уточню детали и вернусь через минуту.', time: timeNow() });
    // Персональное приветствие уже заменено первым сообщением бота — стартуем со второго
    state.botReplyIndex[order.id] = 1;
  }
  state.orders.unshift(order);
  state.appliedPromo = null;
  state.currentOrderId = order.id;
  lsSaveOrders();
  renderHeader();
  closeModal('productModal');
  renderOrderModal(order.id);
  openModal('orderModal');
  refreshIcons();
  toast('Покупка оформлена! Открываю чат сделки.', 'success');
  if (!p.instant) scheduleBotReply(order.id);
}

function scheduleBotReply(orderId) {
  const order = state.orders.find(o => o.id === orderId);
  if (!order) return;
  const idx = state.botReplyIndex[orderId] || 0;
  const delay = 2500 + idx * 1500;
  setTimeout(() => {
    const text = BOT_REPLIES[Math.min(idx, BOT_REPLIES.length - 1)];
    state.botReplyIndex[orderId] = idx + 1;
    order.messages.push({ from: 'seller', text: text, time: timeNow() });
    if (state.currentOrderId !== orderId) order.unread = (order.unread || 0) + 1;
    lsSaveOrders();
    renderHeader();
    if (state.currentOrderId === orderId) renderOrderModal(orderId, true);
  }, delay);
}
// ---------- Модалка сделки ----------
function paymentLabel(key) {
  const map = { sbp: 'СБП', card: 'Банковская карта', yoomoney: 'ЮMoney' };
  return map[key] || key;
}

function openOrderModal(orderId) {
  state.currentOrderId = orderId;
  const order = state.orders.find(o => o.id === orderId);
  if (!order) return;
  order.unread = 0;
  lsSaveOrders();
  renderHeader();
  renderOrderModal(orderId);
  openModal('orderModal');
  refreshIcons();
}

function renderOrderModal(orderId, keepScroll) {
  const order = state.orders.find(o => o.id === orderId);
  if (!order) return;
  const p = findProduct(order.productId);
  const body = $('#orderModalBody');
  const statusMap = {
    waiting: '<span class="status-pill bg-amber-50 text-amber-600"><span class="pulse-dot"></span> Ожидает выдачи</span>',
    delivered: '<span class="status-pill bg-emerald-50 text-emerald-600"><i data-lucide="check-check" class="w-3.5 h-3.5"></i> Выдано</span>',
    confirmed: '<span class="status-pill bg-blue-50 text-[#2563EB]"><i data-lucide="badge-check" class="w-3.5 h-3.5"></i> Сделка закрыта</span>'
  };
  const statusHtml = statusMap[order.status] || statusMap.waiting;
  const messagesHtml = order.messages.map(m => {
    if (m.from === 'system') {
      return '<div class="text-center"><span class="inline-block text-[11px] text-slate-400 bg-slate-100 rounded-full px-3 py-1">' + esc(m.text) + ' • ' + m.time + '</span></div>';
    }
    const mine = m.from === 'me';
    const isBot = m.from === 'bot';
    const isBuyer = m.from === 'buyer';
    const bubble = '<div class="chat-bubble ' + (mine ? 'mine' : '') + (isBot ? ' !bg-violet-50 !text-violet-800' : '') + (isBuyer ? ' buyer' : '') + '">' +
      (isBot ? '<div class="text-[10px] font-bold text-violet-500 mb-0.5 flex items-center gap-1"><i data-lucide="bot" class="w-3 h-3"></i> БОТ PLAYMARKET</div>' : '') +
      (isBuyer ? '<div class="text-[10px] font-bold text-blue-500 mb-0.5 flex items-center gap-1"><i data-lucide="user" class="w-3 h-3"></i> ПОКУПАТЕЛЬ</div>' : '') +
      '<div class="text-sm leading-relaxed">' + esc(m.text) + '</div>' +
      (m.secret ? '<div class="secret-block mt-2"><i data-lucide="key-round" class="w-3.5 h-3.5 shrink-0 mt-0.5"></i><code class="text-xs break-all">' + esc(m.text.replace('🔐 Секретные данные: ', '')) + '</code></div>' : '') +
      '<div class="text-[10px] opacity-60 mt-1 ' + (mine ? 'text-right' : '') + '">' + m.time + '</div></div>';
    return '<div class="flex ' + (mine ? 'justify-end' : 'justify-start') + '">' + bubble + '</div>';
  }).join('');
  const confirmHtml = !order.incoming && order.status === 'delivered'
    ? '<div class="p-3 border-t border-slate-100 bg-emerald-50/40"><button id="confirmBtn" class="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-sm transition-colors flex items-center justify-center gap-2"><i data-lucide="badge-check" class="w-4 h-4"></i> Подтвердить получение</button></div>'
    : '';
  const reviewHtml = order.incoming
    ? '<div class="p-3 border-t border-slate-100 bg-blue-50/40 text-center text-xs text-slate-500">Входящий заказ • покупатель: ' + esc(order.buyer || 'бот-покупатель') + ' • оплата получена</div>'
    : (order.status === 'confirmed' && !order.reviewed
      ? '<div class="p-3 border-t border-slate-100 bg-amber-50/40 space-y-2">' +
        '<div class="text-sm font-semibold text-slate-700">Оставьте отзыв продавцу</div>' +
        '<div class="flex gap-1" id="reviewStars">' +
        [1, 2, 3, 4, 5].map(n => '<button data-star="' + n + '" class="star-btn" aria-label="' + n + '"><i data-lucide="star" class="w-6 h-6"></i></button>').join('') +
        '</div>' +
        '<textarea id="reviewText" rows="2" placeholder="Как прошла сделка?" class="form-input w-full text-sm"></textarea>' +
        '<button id="reviewSubmit" class="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-white font-bold text-sm transition-colors">Отправить отзыв</button></div>'
      : (order.status === 'confirmed' && order.reviewed
        ? '<div class="p-3 border-t border-slate-100 text-center text-xs text-slate-400">Спасибо за отзыв! Сделка завершена.</div>' : ''));

  body.innerHTML =
    '<div class="flex items-center gap-3 p-4 border-b border-slate-100">' +
    '<button data-close="orderModal" class="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center transition-colors shrink-0"><i data-lucide="arrow-left" class="w-5 h-5 text-slate-500"></i></button>' +
    '<div class="min-w-0 flex-1">' +
    '<div class="font-bold text-sm text-slate-800 truncate">Сделка • ' + esc(order.createdAt) + '</div>' +
    '<div class="text-xs text-slate-500 truncate">' + (p ? esc(p.seller.name) : 'Продавец') + ' • оплата: ' + paymentLabel(order.payment) + '</div>' +
    '</div>' + statusHtml + '</div>' +
    '<div class="px-4 pt-3">' +
    '<div class="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50">' +
    (p ? '<img src="' + coverFor(p) + '" class="w-14 h-10 rounded-lg object-cover shrink-0" alt="">' : '') +
    '<div class="min-w-0"><div class="font-bold text-sm truncate">' + esc(order.title) + '</div>' +
    '<div class="text-xs text-slate-500">' + fmtPrice(order.price) + '</div></div></div></div>' +
    '<div id="chatMessages" class="chat-scroll flex-1 overflow-y-auto p-4 space-y-2.5 flex flex-col min-h-[220px]">' + messagesHtml + '</div>' +
    '<div class="p-3 border-t border-slate-100 flex gap-2">' +
    '<input id="chatInput" type="text" placeholder="Написать продавцу..." class="form-input flex-1">' +
    '<button id="chatSend" class="px-4 rounded-xl bg-[#2563EB] hover:bg-[#1d4ed8] text-white transition-colors shrink-0"><i data-lucide="send" class="w-4 h-4"></i></button>' +
    '</div>' + confirmHtml + reviewHtml;

  const chatBox = $('#chatMessages');
  chatBox.scrollTop = chatBox.scrollHeight;
  bindOrderChat(order, orderId, p);
  bindOrderActions(order, orderId);
  refreshIcons();
}

function bindOrderChat(order, orderId, p) {
  const input = $('#chatInput');
  const send = () => {
    const text = input.value.trim();
    if (!text) return;
    order.messages.push({ from: 'me', text: text, time: timeNow() });
    input.value = '';
    lsSaveOrders();
    renderOrderModal(orderId, true);
    if (order.status !== 'confirmed' && !order.incoming) scheduleBotReply(orderId);
  };
  $('#chatSend').addEventListener('click', send);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') send(); });
}
function bindOrderActions(order, orderId) {
  const confirmBtn = $('#confirmBtn');
  if (confirmBtn) {
    confirmBtn.addEventListener('click', () => {
      order.status = 'confirmed';
      order.messages.push({ from: 'system', text: 'Покупатель подтвердил получение. Деньги переведены продавцу.', time: timeNow() });
      lsSaveOrders();
      renderOrderModal(orderId, true);
      toast('Сделка успешно закрыта! 🎉', 'success');
    });
  }
  const starsWrap = $('#reviewStars');
  if (starsWrap) {
    let rating = 0;
    const stars = Array.from(starsWrap.querySelectorAll('[data-star]'));
    const paint = (n) => stars.forEach((s, i) => s.classList.toggle('active', i < n));
    stars.forEach(s => {
      s.addEventListener('click', () => { rating = Number(s.dataset.star); paint(rating); });
      s.addEventListener('mouseenter', () => paint(Number(s.dataset.star)));
    });
    starsWrap.addEventListener('mouseleave', () => paint(rating));
    $('#reviewSubmit').addEventListener('click', () => {
      if (!rating) { toast('Поставьте оценку звёздами', 'error'); return; }
      order.reviewed = true;
      state.reviews[order.productId] = state.reviews[order.productId] || [];
      state.reviews[order.productId].push({ rating: rating, text: $('#reviewText').value.trim(), time: timeNow() });
      lsSaveReviews();
      renderOrderModal(orderId, true);
      renderProducts();
      toast('Спасибо! Ваш отзыв сохранён.', 'success');
    });
  }
}

// ---------- Форма «Продать товар» ----------
function initSellForm() {
  $('#sellGame').innerHTML = GAMES.map(g => '<option value="' + g.id + '">' + esc(g.name) + '</option>').join('');
  $('#sellCategory').innerHTML = CATEGORIES.filter(c => c.id !== 'all')
    .map(c => '<option value="' + c.id + '">' + esc(c.name) + '</option>').join('');
  $('#sellCoverStyles').innerHTML = COVER_STYLES.map(s =>
    '<button type="button" class="cover-style ' + (s.id === state.selectedCoverStyle ? 'active' : '') + '" data-style="' + s.id + '" title="' + esc(s.name) + '" style="background:linear-gradient(135deg,' + s.colors[0] + ',' + s.colors[1] + ')"></button>'
  ).join('');
  Array.from(document.querySelectorAll('#sellCoverStyles .cover-style')).forEach(btn => {
    btn.addEventListener('click', () => {
      state.selectedCoverStyle = Number(btn.dataset.style);
      Array.from(document.querySelectorAll('#sellCoverStyles .cover-style')).forEach(b => b.classList.toggle('active', b === btn));
    });
  });
  $('#sellAuto').addEventListener('change', e => {
    $('#sellAutoBlock').classList.toggle('hidden', !e.target.checked);
  });
  $('#sellForm').addEventListener('submit', e => {
    e.preventDefault();
    const title = $('#sellTitle').value.trim();
    const price = Number($('#sellPrice').value);
    const oldPriceRaw = $('#sellOldPrice').value.trim();
    const oldPrice = oldPriceRaw ? Number(oldPriceRaw) : null;
    const auto = $('#sellAuto').checked;
    const autoData = $('#sellAutoData').value.trim();
    if (!title || !price || price <= 0) { toast('Заполните название и корректную цену', 'error'); return; }
    if (oldPrice !== null && oldPrice <= price) { toast('Старая цена должна быть больше новой', 'error'); return; }
    if (auto && !autoData) { toast('Укажите секретные данные для автовыдачи', 'error'); return; }
    const style = COVER_STYLES.find(s => s.id === state.selectedCoverStyle) || COVER_STYLES[0];
    const product = {
      id: 'custom-' + Date.now(),
      gameId: $('#sellGame').value,
      category: $('#sellCategory').value,
      title: title,
      price: price,
      oldPrice: oldPrice,
      instant: auto,
      seller: { name: 'Вы (продавец)', color: '#2563eb', online: true, rating: 5.0, reviews: 0 },
      coverEmoji: $('#sellEmoji').value.trim() || '🎁',
      coverVariant: style.id % 3,
      customColors: style.colors,
      autoDelivery: auto ? { data: autoData } : null,
      description: $('#sellDescription').value.trim() || 'Частное объявление игрока. Условия уточняются в чате сделки.',
      active: true,
      createdAt: new Date().toLocaleDateString('ru-RU')
    };
    state.customProducts.unshift(product);
    lsSaveCustom();
    closeModal('sellModal');
    $('#sellForm').reset();
    $('#sellEmoji').value = '🎁';
    $('#sellAutoBlock').classList.add('hidden');
    state.selectedGame = 'all';
    state.category = 'all';
    state.sort = 'popular';
    $('#sortSelect').value = 'popular';
    renderGames();
    renderCategories();
    renderProducts();
    toast('Товар опубликован! Он первым появился на витрине.', 'success');
    window.scrollTo({ top: document.querySelector('#productsGrid').offsetTop - 120, behavior: 'smooth' });
  });
}
// ---------- Пополнение баланса ----------
let topupAmount = 0;
function initTopup() {
  Array.from(document.querySelectorAll('#topupAmounts .topup-amt')).forEach(btn => {
    btn.addEventListener('click', () => {
      topupAmount = Number(btn.dataset.amount);
      $('#topupCustom').value = '';
      Array.from(document.querySelectorAll('#topupAmounts .topup-amt')).forEach(b => {
        b.classList.toggle('!bg-blue-100', b === btn);
        b.classList.toggle('!text-[#2563EB]', b === btn);
      });
    });
  });
  $('#topupCustom').addEventListener('input', () => {
    topupAmount = 0;
    Array.from(document.querySelectorAll('#topupAmounts .topup-amt')).forEach(b => { b.classList.remove('!bg-blue-100', '!text-[#2563EB]'); });
  });
  $('#topupSubmit').addEventListener('click', () => {
    const custom = Number($('#topupCustom').value);
    const amount = topupAmount || custom;
    if (!amount || amount <= 0) { toast('Выберите сумму пополнения', 'error'); return; }
    state.balance += amount;
    lsSaveBalance();
    addTransaction('topup', amount, 'Пополнение баланса');
    renderHeader();
    closeModal('topupModal');
    $('#topupCustom').value = '';
    topupAmount = 0;
    Array.from(document.querySelectorAll('#topupAmounts .topup-amt')).forEach(b => b.classList.remove('!bg-blue-100', '!text-[#2563EB]'));
    toast('Баланс пополнен на ' + fmtPrice(amount), 'success');
  });
  // Вкладки кошелька
  Array.from(document.querySelectorAll('.wallet-tab')).forEach(btn => {
    btn.addEventListener('click', () => switchWalletTab(btn.dataset.wtab));
  });
  // Вывод средств
  $('#withdrawAmount').addEventListener('input', updateWithdrawFeeInfo);
  $('#withdrawSubmit').addEventListener('click', submitWithdraw);
}

function openTopup() {
  $('#topupCurrent').textContent = fmtPrice(state.balance);
  $('#topupCustom').value = '';
  $('#withdrawCard').value = '';
  $('#withdrawAmount').value = '';
  $('#withdrawFeeInfo').classList.add('hidden');
  switchWalletTab('topup');
  renderTxHistory();
  openModal('topupModal');
}

function switchWalletTab(tab) {
  Array.from(document.querySelectorAll('.wallet-tab')).forEach(b => b.classList.toggle('active', b.dataset.wtab === tab));
  $('#walletTabTopup').classList.toggle('hidden', tab !== 'topup');
  $('#walletTabWithdraw').classList.toggle('hidden', tab !== 'withdraw');
}

function withdrawFees() {
  const amount = parseInt($('#withdrawAmount').value, 10) || 0;
  const fee = Math.round(amount * 0.03);
  return { amount: amount, fee: fee, net: amount - fee };
}

function updateWithdrawFeeInfo() {
  const { amount, fee, net } = withdrawFees();
  const box = $('#withdrawFeeInfo');
  if (!amount || amount < 100) { box.classList.add('hidden'); return; }
  box.classList.remove('hidden');
  box.innerHTML =
    '<div class="flex justify-between"><span>Сумма вывода</span><b>' + fmtPrice(amount) + '</b></div>' +
    '<div class="flex justify-between"><span>Комиссия 3%</span><b class="text-red-500">−' + fmtPrice(fee) + '</b></div>' +
    '<div class="flex justify-between border-t border-slate-200 pt-1"><span>К зачислению</span><b class="text-emerald-600">' + fmtPrice(net) + '</b></div>';
}

function submitWithdraw() {
  const card = $('#withdrawCard').value.trim();
  const { amount, fee, net } = withdrawFees();
  if (card.length < 5) { toast('Укажите номер карты или СБП (минимум 5 символов)', 'error'); return; }
  if (!amount || amount < 100) { toast('Минимальная сумма вывода — 100 ₽', 'error'); return; }
  if (amount > state.balance) { toast('Недостаточно средств на балансе', 'error'); return; }
  state.balance -= amount;
  lsSaveBalance();
  addTransaction('withdraw', -amount, 'Вывод на ' + card);
  $('#topupCurrent').textContent = fmtPrice(state.balance);
  $('#withdrawCard').value = '';
  $('#withdrawAmount').value = '';
  $('#withdrawFeeInfo').classList.add('hidden');
  renderTxHistory();
  renderHeader();
  toast('Выведено ' + fmtPrice(amount) + ' • комиссия ' + fmtPrice(fee) + ' • на карту поступит ' + fmtPrice(net), 'success');
}

// ---------- Промокоды ----------
const PROMOS = {
  PLAY10: { type: 'percent', value: 10, desc: 'скидка 10% на любой товар' },
  START100: { type: 'fixed', value: 100, min: 300, desc: 'скидка 100 ₽ при цене от 300 ₽' },
  VIP20: { type: 'percent', value: 20, desc: 'скидка 20%' }
};

function promoDiscountOf(code, price) {
  const promo = PROMOS[code];
  if (!promo) return 0;
  if (promo.type === 'percent') return Math.round(price * promo.value / 100);
  if (promo.min && price < promo.min) return 0;
  return Math.min(promo.value, price);
}

function finalPriceOf(p) {
  const d = state.appliedPromo ? promoDiscountOf(state.appliedPromo, p.price) : 0;
  return Math.max(1, p.price - d);
}

function applyPromo(productId) {
  const p = findProduct(productId);
  if (!p) return;
  const input = $('#promoInput');
  const code = input.value.trim().toUpperCase();
  const result = $('#promoResult');
  if (!code) { toast('Введите промокод', 'error'); return; }
  const promo = PROMOS[code];
  if (!promo) {
    result.classList.remove('hidden');
    result.innerHTML = '<div class="promo-plaque" style="background:#fef2f2;border-color:#fecaca;color:#b91c1c">Промокод не найден или истёк</div>';
    state.appliedPromo = null;
    updateModalPrice(p);
    return;
  }
  const discount = promoDiscountOf(code, p.price);
  if (discount === 0) {
    result.classList.remove('hidden');
    result.innerHTML = '<div class="promo-plaque" style="background:#fffbeb;border-color:#fde68a;color:#b45309">Промокод ' + code + ' не действует: ' + esc(promo.desc) + '</div>';
    state.appliedPromo = null;
    updateModalPrice(p);
    return;
  }
  state.appliedPromo = code;
  result.classList.remove('hidden');
  result.innerHTML = '<div class="promo-plaque"><i data-lucide="badge-check" class="w-4 h-4 shrink-0"></i>' +
    '<span>' + code + ': выгода ' + fmtPrice(discount) + '</span>' +
    '<button class="promo-reset" id="promoReset" title="Сбросить промокод"><i data-lucide="x" class="w-3.5 h-3.5"></i></button></div>';
  result.querySelector('#promoReset').addEventListener('click', () => resetPromo(p.id));
  updateModalPrice(p);
  refreshIcons();
  toast('Промокод ' + code + ' применён: −' + fmtPrice(discount), 'success');
}

function resetPromo(productId) {
  state.appliedPromo = null;
  const p = findProduct(productId);
  if (!p) return;
  $('#promoInput').value = '';
  $('#promoResult').classList.add('hidden');
  $('#promoResult').innerHTML = '';
  updateModalPrice(p);
  toast('Промокод сброшен');
}

function updateModalPrice(p) {
  const price = finalPriceOf(p);
  const priceEl = $('#modalPrice');
  const oldEl = $('#modalOldPrice');
  const label = $('#buyBtnLabel');
  if (!priceEl || !label) return;
  if (price < p.price) {
    priceEl.innerHTML = fmtPrice(price) + ' <span class="text-sm font-bold text-emerald-600 align-middle">−' + fmtPrice(p.price - price) + '</span>';
    if (oldEl) oldEl.textContent = fmtPrice(p.price);
    label.textContent = 'Купить за ' + fmtPrice(price);
  } else {
    priceEl.textContent = fmtPrice(p.price);
    if (oldEl) oldEl.textContent = p.oldPrice ? fmtPrice(p.oldPrice) : '';
    label.textContent = 'Купить за ' + fmtPrice(p.price);
  }
}

// ---------- Избранное ----------
function toggleFavorite(id) {
  const idx = state.favorites.indexOf(id);
  const p = findProduct(id);
  if (idx >= 0) {
    state.favorites.splice(idx, 1);
    toast('Удалено из избранного');
  } else {
    state.favorites.push(id);
    toast('Добавлено в избранное: ' + (p ? p.title : ''), 'success');
  }
  lsSaveFavorites();
  renderHeader();
  renderProducts();
}

// ---------- Тема ----------
function applyTheme() {
  document.documentElement.classList.toggle('dark', state.theme === 'dark');
  const btn = $('#themeBtn');
  if (btn) {
    btn.innerHTML = state.theme === 'dark'
      ? '<i data-lucide="sun" class="w-5 h-5 text-amber-400"></i>'
      : '<i data-lucide="moon" class="w-5 h-5 text-slate-600"></i>';
    btn.title = state.theme === 'dark' ? 'Светлая тема' : 'Тёмная тема';
  }
  refreshIcons();
}

function toggleTheme() {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  lsSaveTheme();
  applyTheme();
  toast(state.theme === 'dark' ? 'Включена тёмная тема' : 'Включена светлая тема');
}

// ---------- Профиль продавца ----------
function sellerSuccessRate(seller) {
  if (seller && seller.success) return seller.success;
  return 98;
}

function sellerReviews(seller) {
  const mine = [];
  allProducts().forEach(p => {
    if (p.seller.name === seller.name) {
      (state.reviews[p.id] || []).forEach(r => mine.push(r));
    }
  });
  const seed = SEED_REVIEWS.filter(r => r.seller === seller.name);
  return mine.concat(seed);
}

function findSellerByName(name) {
  if (name === 'Вы (продавец)') {
    return { name: name, color: '#2563eb', online: true, rating: 5.0, reviews: state.sellerStats.sold, joined: '', success: 100, isMe: true };
  }
  return Object.values(SELLERS).find(s => s.name === name) || null;
}

function openSellerModal(name) {
  const body = $('#sellerBody');
  const seller = findSellerByName(name);
  if (!seller) { toast('Продавец не найден'); return; }
  const items = allProducts().filter(p => p.seller.name === name && !(String(p.id).startsWith('custom-') && p.active === false));
  const reviews = sellerReviews(seller).slice(0, 5);
  const rate = sellerSuccessRate(seller);
  const reviewsHtml = reviews.length === 0
    ? '<div class="text-xs text-slate-400 text-center py-3">Отзывов пока нет</div>'
    : reviews.map(r =>
        '<div class="p-2.5 rounded-xl bg-slate-50 border border-slate-100">' +
        '<div class="flex items-center justify-between"><b class="text-xs text-slate-700">' + esc(r.author || 'Покупатель PlayMarket') + '</b>' +
        '<span class="text-xs text-amber-500">' + '★'.repeat(r.rating) + '☆'.repeat(5 - r.rating) + '</span></div>' +
        '<div class="text-xs text-slate-500 mt-1">' + esc(r.text) + '</div>' +
        '<div class="text-[10px] text-slate-400 mt-1">' + esc(r.time || '') + '</div></div>'
      ).join('');
  const itemsHtml = items.length === 0
    ? '<div class="text-xs text-slate-400 text-center py-3">У продавца нет активных товаров</div>'
    : items.map(p =>
        '<button class="w-full flex items-center gap-2.5 p-2 rounded-xl hover:bg-slate-50 transition-colors text-left" data-seller-item="' + p.id + '">' +
        '<span class="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center text-lg shrink-0">' + gameById(p.gameId).emoji + '</span>' +
        '<span class="min-w-0 flex-1"><span class="block text-xs font-semibold text-slate-700 truncate">' + esc(p.title) + '</span>' +
        '<span class="block text-[10px] text-slate-400">' + esc(gameById(p.gameId).name) + '</span></span>' +
        '<span class="text-sm font-extrabold text-slate-900 shrink-0">' + fmtPrice(p.price) + '</span></button>'
      ).join('');
  body.innerHTML =
    '<div class="flex items-center gap-4">' +
    '<div class="relative shrink-0"><div class="w-16 h-16 rounded-2xl text-white flex items-center justify-center text-2xl font-extrabold" style="background:' + seller.color + '">' + esc(seller.name.charAt(0).toUpperCase()) + '</div>' +
    (seller.online ? '<span class="online-dot"></span>' : '') + '</div>' +
    '<div class="min-w-0"><div class="text-lg font-extrabold text-slate-900 truncate">' + esc(seller.name) + '</div>' +
    '<div class="text-xs text-slate-500 mt-0.5">' + (seller.isMe ? 'Ваш профиль продавца на PlayMarket' : 'На PlayMarket с ' + esc(seller.joined)) + '</div>' +
    '<div class="flex items-center gap-1 mt-1 text-xs font-semibold ' + (rate >= 90 ? 'text-emerald-600' : 'text-amber-600') + '"><i data-lucide="trending-up" class="w-3.5 h-3.5"></i> ' + rate + '% успешных сделок</div></div></div>' +
    '<div class="grid grid-cols-2 gap-2 mt-4">' +
    '<div class="stat-card text-center"><div class="text-xl font-extrabold text-slate-900">' + items.length + '</div><div class="text-[11px] text-slate-500">товаров на витрине</div></div>' +
    '<div class="stat-card text-center"><div class="text-xl font-extrabold text-slate-900">' + seller.reviews + '</div><div class="text-[11px] text-slate-500">отзывов покупателей</div></div></div>' +
    '<div class="mt-4"><div class="text-sm font-bold text-slate-700 mb-2 flex items-center gap-1.5"><i data-lucide="store" class="w-4 h-4 text-slate-400"></i> Товары продавца</div>' +
    '<div class="space-y-1 max-h-44 overflow-y-auto custom-scroll pr-1">' + itemsHtml + '</div></div>' +
    '<div class="mt-4"><div class="text-sm font-bold text-slate-700 mb-2 flex items-center gap-1.5"><i data-lucide="message-square-heart" class="w-4 h-4 text-slate-400"></i> Последние отзывы</div>' +
    '<div class="space-y-1.5 max-h-44 overflow-y-auto custom-scroll pr-1">' + reviewsHtml + '</div></div>';
  body.querySelectorAll('[data-seller-item]').forEach(btn => {
    btn.addEventListener('click', () => {
      closeModal('sellerModal');
      openProductModal(btn.dataset.sellerItem);
    });
  });
  openModal('sellerModal');
}

// ---------- Кабинет продавца «Мои товары» ----------
function openMyItems() {
  renderMyItems();
  openModal('myItemsModal');
}

function renderMyItems() {
  const body = $('#myItemsBody');
  const items = state.customProducts;
  const activeCount = items.filter(p => p.active !== false).length;
  const sold = state.sellerStats.sold;
  const earned = state.sellerStats.earned;
  const listHtml = items.length === 0
    ? '<div class="text-center py-8 text-sm text-slate-400">Вы ещё ничего не продаёте.<br>Нажмите «+ Продать» на любом товаре, чтобы создать свой лот!</div>'
    : items.map(p => {
        const on = p.active !== false;
        return '<div class="my-item' + (on ? '' : ' inactive') + '">' +
          '<div class="w-14 h-14 rounded-xl bg-slate-100 flex items-center justify-center text-2xl shrink-0">' + gameById(p.gameId).emoji + '</div>' +
          '<div class="min-w-0 flex-1">' +
          '<div class="text-sm font-bold text-slate-800 truncate">' + esc(p.title) + '</div>' +
          '<div class="text-[11px] text-slate-400">' + esc(gameById(p.gameId).name) + ' • добавлен ' + esc(p.createdAt || 'недавно') + '</div>' +
          '<div class="flex items-center gap-2 mt-2 flex-wrap">' +
          '<input type="number" min="1" value="' + p.price + '" data-price="' + p.id + '" class="form-input !w-24 !py-1.5 text-sm font-bold" title="Цена лота, ₽">' +
          '<button class="status-toggle ' + (on ? 'on' : 'off') + '" data-toggle="' + p.id + '">' + (on ? '● В продаже' : '○ Снято с продажи') + '</button>' +
          '<button class="status-toggle off" data-del="' + p.id + '" title="Удалить лот"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>' +
          '</div></div></div>';
      }).join('');
  body.innerHTML =
    '<div class="flex items-center justify-between gap-3 flex-wrap">' +
    '<h3 class="text-xl font-extrabold flex items-center gap-2"><i data-lucide="package" class="w-5 h-5 text-violet-600"></i> Мои товары</h3>' +
    '<button id="simulateSaleBtn" class="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-bold transition-colors flex items-center gap-2" ' + (activeCount === 0 ? 'disabled style="opacity:.5;cursor:not-allowed"' : '') + '>' +
    '<i data-lucide="bot" class="w-4 h-4"></i> Симулировать покупку моего товара</button></div>' +
    '<div class="grid grid-cols-3 gap-2 mt-4">' +
    '<div class="stat-card text-center"><div class="text-xl font-extrabold text-slate-900">' + activeCount + '</div><div class="text-[11px] text-slate-500">активных лотов</div></div>' +
    '<div class="stat-card text-center"><div class="text-xl font-extrabold text-slate-900">' + sold + '</div><div class="text-[11px] text-slate-500">продано раз</div></div>' +
    '<div class="stat-card text-center"><div class="text-xl font-extrabold text-emerald-600">' + fmtPrice(earned) + '</div><div class="text-[11px] text-slate-500">заработано всего</div></div></div>' +
    '<div class="mt-4 space-y-2 max-h-80 overflow-y-auto custom-scroll pr-1">' + listHtml + '</div>';
  bindMyItemsEvents(body);
  refreshIcons();
}

function bindMyItemsEvents(body) {
  body.querySelectorAll('[data-price]').forEach(inp => {
    inp.addEventListener('change', () => {
      const v = Math.max(1, parseInt(inp.value, 10) || 1);
      const p = state.customProducts.find(x => x.id === inp.dataset.price);
      if (p) { p.price = v; lsSaveCustom(); renderProducts(); toast('Цена обновлена: ' + fmtPrice(v)); }
    });
  });
  body.querySelectorAll('[data-toggle]').forEach(btn => {
    btn.addEventListener('click', () => {
      const p = state.customProducts.find(x => x.id === btn.dataset.toggle);
      if (!p) return;
      p.active = p.active === false;
      lsSaveCustom();
      renderMyItems();
      renderProducts();
      renderHeader();
      toast(p.active === false ? 'Лот снят с продажи' : 'Лот снова в продаже');
    });
  });
  body.querySelectorAll('[data-del]').forEach(btn => {
    btn.addEventListener('click', () => {
      const p = state.customProducts.find(x => x.id === btn.dataset.del);
      state.customProducts = state.customProducts.filter(x => x.id !== btn.dataset.del);
      lsSaveCustom();
      renderMyItems();
      renderProducts();
      renderHeader();
      toast('Лот удалён: ' + (p ? p.title : ''));
    });
  });
  const sim = body.querySelector('#simulateSaleBtn');
  if (sim) sim.addEventListener('click', simulateSale);
}

// ---------- Симуляция продажи ----------
const BOT_BUYERS = ['Дарья К.', 'Игорь П.', 'Максим S.', 'Аня В.', 'Тимур Р.', 'Лена М.', 'Кирилл Д.'];
const BOT_REVIEW_TEXTS = [
  'Всё пришло мгновенно, продавец отличный!',
  'Покупал не первый раз, всё как на картинке. Рекомендую!',
  'Оперативно и выгодно, спасибо большое!',
  'Товар топ, сделка заняла пару минут.',
  'Лучший продавец на маркетплейсе!'
];

function simulateSale() {
  const active = state.customProducts.filter(p => p.active !== false);
  if (active.length === 0) { toast('Нет активных лотов для продажи', 'error'); return; }
  const p = active[Math.floor(Math.random() * active.length)];
  const buyer = BOT_BUYERS[Math.floor(Math.random() * BOT_BUYERS.length)];
  const reviewText = BOT_REVIEW_TEXTS[Math.floor(Math.random() * BOT_REVIEW_TEXTS.length)];
  state.balance += p.price;
  lsSaveBalance();
  state.sellerStats.sold += 1;
  state.sellerStats.earned += p.price;
  lsSaveSellerStats();
  addTransaction('sale', p.price, 'Продажа: ' + p.title);
  state.reviews[p.id] = state.reviews[p.id] || [];
  state.reviews[p.id].push({ rating: 5, text: reviewText, time: timeNow(), author: buyer });
  lsSaveReviews();
  const order = {
    id: 'order-' + Date.now(),
    productId: p.id,
    title: p.title,
    price: p.price,
    createdAt: timeNow(),
    status: 'confirmed',
    payment: 'sbp',
    unread: 1,
    incoming: true,
    buyer: buyer,
    messages: [
      { from: 'buyer', text: 'Здравствуйте! Брал(а) у вас «' + p.title + '» — всё отлично, оплата ' + fmtPrice(p.price) + ' отправлена вам на баланс.', time: timeNow() },
      { from: 'system', text: 'Сделка завершена. На ваш баланс зачислено ' + fmtPrice(p.price) + '.', time: timeNow() }
    ],
    reviewed: true
  };
  state.orders.unshift(order);
  lsSaveOrders();
  renderHeader();
  renderProducts();
  renderMyItems();
  toast('💸 ' + buyer + ' купил(а) «' + p.title + '» за ' + fmtPrice(p.price) + '!', 'success');
}

// ---------- Список покупок ----------
function openPurchases() {
  if (state.orders.length === 0) {
    toast('Покупок пока нет — выберите товар на витрине');
    return;
  }
  const latest = state.orders[0];
  openOrderModal(latest.id);
  toast('Открыт последний заказ из ' + state.orders.length);
}

// ---------- Привязка событий ----------
function bindEvents() {
  const searchInput = $('#searchInput');
  searchInput.addEventListener('input', () => {
    state.search = searchInput.value;
    $('#searchClear').classList.toggle('hidden', !state.search);
    renderSuggestions();
    renderProducts();
  });
  searchInput.addEventListener('focus', renderSuggestions);
  $('#searchClear').addEventListener('click', () => {
    searchInput.value = '';
    state.search = '';
    $('#searchClear').classList.add('hidden');
    hideSuggestions();
    renderProducts();
  });
  document.addEventListener('click', e => {
    const wrap = $('#searchWrap');
    if (wrap && !wrap.contains(e.target)) hideSuggestions();
  });

  $('#logoLink').addEventListener('click', e => { e.preventDefault(); resetAllFilters(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  $('#allGamesBtn').addEventListener('click', () => { state.selectedGame = 'all'; state.category = 'all'; renderGames(); renderCategories(); renderProducts(); });

  $('#priceMin').addEventListener('input', e => { state.priceMin = e.target.value ? Number(e.target.value) : null; renderProducts(); });
  $('#priceMax').addEventListener('input', e => { state.priceMax = e.target.value ? Number(e.target.value) : null; renderProducts(); });
  Array.from(document.querySelectorAll('.chip')).forEach(chip => {
    chip.addEventListener('click', () => {
      const key = chip.dataset.chip;
      state.chips[key] = !state.chips[key];
      chip.classList.toggle('active', state.chips[key]);
      renderProducts();
    });
  });
  $('#sortSelect').addEventListener('change', e => { state.sort = e.target.value; renderProducts(); });
  $('#resetFilters').addEventListener('click', resetAllFilters);
  $('#emptyResetBtn').addEventListener('click', resetAllFilters);

  $('#sellBtn').addEventListener('click', () => openModal('sellModal'));
  $('#purchasesBtn').addEventListener('click', openPurchases);
  $('#chatBtn').addEventListener('click', openPurchases);
  $('#balanceBtn').addEventListener('click', openTopup);
  $('#myItemsBtn').addEventListener('click', openMyItems);
  $('#favBtn').addEventListener('click', () => {
    if (state.favorites.length === 0 && !state.onlyFavorites) { toast('В избранном пока пусто — нажмите ❤️ на карточке товара'); return; }
    state.onlyFavorites = !state.onlyFavorites;
    renderHeader();
    renderProducts();
    toast(state.onlyFavorites ? 'Показаны только избранные товары' : 'Показаны все товары');
  });
  $('#themeBtn').addEventListener('click', toggleTheme);

  document.addEventListener('click', e => {
    const closer = e.target.closest('[data-close]');
    if (closer) closeModal(closer.dataset.close);
    if (e.target.classList && e.target.classList.contains('modal-backdrop')) closeModal(e.target.id);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeAllModals();
  });
}

// ---------- Инициализация ----------
function init() {
  lsLoad();
  applyTheme();
  renderHeader();
  renderGames();
  renderCategories();
  renderProducts();
  initSellForm();
  initTopup();
  bindEvents();
  refreshIcons();
}

document.addEventListener('DOMContentLoaded', init);