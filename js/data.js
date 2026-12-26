// ============================================================
//  PlayMarket — база данных: игры, категории, товары, продавцы
// ============================================================

const GAMES = [
  { id: 'standoff2',  name: 'Standoff 2',      emoji: '🔫', colors: ['#1e3a8a', '#3b82f6'], tag: 'Шутер' },
  { id: 'brawlstars', name: 'Brawl Stars',     emoji: '⭐', colors: ['#f59e0b', '#ef4444'], tag: 'MOBA' },
  { id: 'roblox',     name: 'Roblox',          emoji: '🧱', colors: ['#dc2626', '#7c3aed'], tag: 'Песочница' },
  { id: 'minecraft',  name: 'Minecraft',       emoji: '⛏️', colors: ['#16a34a', '#84cc16'], tag: 'Песочница' },
  { id: 'genshin',    name: 'Genshin Impact',  emoji: '🌙', colors: ['#0ea5e9', '#8b5cf6'], tag: 'RPG' },
  { id: 'pubg',       name: 'PUBG Mobile',     emoji: '🎯', colors: ['#f97316', '#eab308'], tag: 'Шутер' }
];

const CATEGORIES = [
  { id: 'all',      name: 'Все' },
  { id: 'currency', name: 'Голда / Валюта' },
  { id: 'accounts', name: 'Аккаунты' },
  { id: 'skins',    name: 'Скины / Наборы' },
  { id: 'id',       name: 'Донат по ID' },
  { id: 'services', name: 'Буст / Услуги' }
];

const SELLERS = {
  skinlord:   { name: 'SkinLord_777',   color: '#8b5cf6', online: true,  rating: 4.9, reviews: 312, joined: 'март 2022',   success: 98 },
  goldmaster: { name: 'GoldMaster',     color: '#f59e0b', online: true,  rating: 4.8, reviews: 1042, joined: 'январь 2021', success: 99 },
  nightfox:   { name: 'NightFox',       color: '#0ea5e9', online: false, rating: 4.7, reviews: 189, joined: 'июль 2023',   success: 96 },
  protrade:   { name: 'ProTrade',       color: '#16a34a', online: true,  rating: 5.0, reviews: 87,  joined: 'февраль 2024', success: 100 },
  diamond:    { name: 'DiamondShop',    color: '#ec4899', online: true,  rating: 4.6, reviews: 456, joined: 'сентябрь 2022', success: 97 },
  boosters:   { name: 'BoostersHub',    color: '#ef4444', online: false, rating: 4.8, reviews: 231, joined: 'август 2023', success: 98 },
  cyber:      { name: 'CyberGoods',     color: '#6366f1', online: true,  rating: 4.9, reviews: 620, joined: 'декабрь 2021', success: 99 },
  lucky:      { name: 'LuckyMarket',    color: '#14b8a6', online: true,  rating: 4.5, reviews: 98,  joined: 'август 2023', success: 95 }
};

// autoDelivery: null — обычной продавцом; { data: '...' } — мгновенная автовыдача кода
const PRODUCTS = [
  // ---------- Standoff 2 ----------
  {
    id: 'so2-1', gameId: 'standoff2', category: 'currency',
    title: '5 000 золота Standoff 2 — пополнение на аккаунт',
    price: 349, oldPrice: 449, instant: true,
    seller: SELLERS.goldmaster, coverEmoji: '💰', coverVariant: 0,
    autoDelivery: { data: 'Код пополнения: SO2-4821-9917-XKCD\nСумма: 5 000 золота\nДействителен 72 часа' },
    description: 'Мгновенное пополнение золота на аккаунт Standoff 2. Выдаётся автоматически сразу после оплаты. Гарантия — если код не сработает, деньги вернутся на баланс сделки.'
  },
  {
    id: 'so2-2', gameId: 'standoff2', category: 'accounts',
    title: 'Аккаунт Standoff 2 с глоблом и 40+ кейсами',
    price: 4990, oldPrice: null, instant: false,
    seller: SELLERS.skinlord, coverEmoji: '🔫', coverVariant: 1,
    autoDelivery: null,
    description: 'Прокачанный аккаунт: глобальный рейтинг, 40+ закрытых кейсов, редкие ножи и перчатки. Полная смена почты и привязок. Передача данных через безопасную сделку.'
  },
  {
    id: 'so2-3', gameId: 'standoff2', category: 'skins',
    title: 'Скин АК-40 «Океания» MN + набор стикеров',
    price: 899, oldPrice: 1199, instant: false,
    seller: SELLERS.cyber, coverEmoji: '🌊', coverVariant: 2,
    autoDelivery: null,
    description: 'Мгновенно активированный скин АК-40 «Океания» Mag-Normal с 4 стикерами. Отправляется в подарок через обмен в игре. Проверка перед отправкой.'
  },

  // ---------- Brawl Stars ----------
  {
    id: 'bs-1', gameId: 'brawlstars', category: 'currency',
    title: '1 000 кристаллов Brawl Stars',
    price: 549, oldPrice: null, instant: true,
    seller: SELLERS.goldmaster, coverEmoji: '💎', coverVariant: 1,
    autoDelivery: { data: 'Гифт-код Brawl Stars:\nBS-GIFT-7K2M-4QQT\nВведите в магазине игры: Настройки → Подарки' },
    description: 'Официальный гифт-код на 1 000 кристаллов. Приходит в чат сделки автоматически за 1–2 минуты. Работает во всех регионах.'
  },
  {
    id: 'bs-2', gameId: 'brawlstars', category: 'accounts',
    title: 'Аккаунт Brawl Stars: 80 000 кубков, 3000 трофеев на бравлерах',
    price: 2490, oldPrice: 2990, instant: false,
    seller: SELLERS.diamond, coverEmoji: '🏆', coverVariant: 0,
    autoDelivery: null,
    description: 'Мощный аккаунт: 80к кубков, 90+ бравлеров, мифики и гиперзарядки. Почта от привязки чистая. Передача через сделку с проверкой.'
  },
  {
    id: 'bs-3', gameId: 'brawlstars', category: 'services',
    title: 'Буст аккаунта Brawl Stars до 30 000 кубков',
    price: 1290, oldPrice: 1700, instant: false,
    seller: SELLERS.boosters, coverEmoji: '🚀', coverVariant: 2,
    autoDelivery: null,
    description: 'Профессиональный буст кубков с вашим уровнем скилла. Играют бустеры с 8к+ кубков. Отчёт о прогрессе в чате сделки каждый день.'
  },

  // ---------- Roblox ----------
  {
    id: 'rbx-1', gameId: 'roblox', category: 'currency',
    title: '800 Робуксов — пополнение баланса Roblox',
    price: 799, oldPrice: 949, instant: true,
    seller: SELLERS.cyber, coverEmoji: '💳', coverVariant: 0,
    autoDelivery: { data: 'Промокод Roblox eCard:\nRBX-8842-LOOT-2210\nАктивируйте: roblox.com/redeem' },
    description: 'Официальная eCard на 800 Робуксов. Код приходит в чат мгновенно после оплаты. Регион — глобальный.'
  },
  {
    id: 'rbx-2', gameId: 'roblox', category: 'accounts',
    title: 'Аккаунт Roblox Premium 450 + редкие предметы',
    price: 1490, oldPrice: null, instant: false,
    seller: SELLERS.nightfox, coverEmoji: '👕', coverVariant: 1,
    autoDelivery: null,
    description: 'Аккаунт с подпиской Premium 450 (активна 30 дней), лимитированными предметами и кастомным аватаром. Смена почты и пароля после покупки.'
  },
  {
    id: 'rbx-3', gameId: 'roblox', category: 'skins',
    title: 'Набор лимитированных скинов и аксессуаров',
    price: 649, oldPrice: 849, instant: false,
    seller: SELLERS.lucky, coverEmoji: '🎩', coverVariant: 2,
    autoDelivery: null,
    description: 'Коллекционный набор: 5 лимитированных аксессуаров и 2 UGC-предмета. Передача через обмен. Скриншоты инвентаря в чате до покупки.'
  },

  // ---------- Minecraft ----------
  {
    id: 'mc-1', gameId: 'minecraft', category: 'currency',
    title: 'Гифт-карта Minecraft 1 500 монет (Java + Bedrock)',
    price: 699, oldPrice: null, instant: true,
    seller: SELLERS.goldmaster, coverEmoji: '🎁', coverVariant: 2,
    autoDelivery: { data: 'Майнкрафт-код активации:\nMC-GIFT-91PL-3MXZ\nАктивация: minecraft.net/redeem' },
    description: 'Официальный код на 1 500 монет Minecraft. Подходит для Java и Bedrock Edition. Автовыдача кода в чат сделки сразу после оплаты.'
  },
  {
    id: 'mc-2', gameId: 'minecraft', category: 'accounts',
    title: 'Лицензионный аккаунт Minecraft Java + Bedrock',
    price: 990, oldPrice: 1290, instant: false,
    seller: SELLERS.protrade, coverEmoji: '⛏️', coverVariant: 0,
    autoDelivery: null,
    description: 'Полностью лицензионный аккаунт с доступом к Java и Bedrock версиям. Проверенная почта, чек об оплате. Изменение данных после передачи.'
  },
  {
    id: 'mc-3', gameId: 'minecraft', category: 'id',
    title: 'Донат по нику: алмазный сет + зачарованные инструменты',
    price: 399, oldPrice: null, instant: true,
    seller: SELLERS.diamond, coverEmoji: '💠', coverVariant: 1,
    autoDelivery: { data: 'Сервер: play.myserver.net\nНику отправлены:\n— Алмазный сет (Защита IV)\n— Алмазный меч (Острота V)\n— Кирка (Эффективность V, Прочность III)' },
    description: 'Отправим алмазный сет и зачарованные инструменты на ваш ник указанного сервера. Укажите ник в чате сделки — выдача за 10 минут.'
  },

  // ---------- Genshin Impact ----------
  {
    id: 'gi-1', gameId: 'genshin', category: 'currency',
    title: '3 280 Кристаллов Genesis — пополнение аккаунта',
    price: 2890, oldPrice: 3490, instant: true,
    seller: SELLERS.cyber, coverEmoji: '✨', coverVariant: 0,
    autoDelivery: { data: 'Код пополнения Genesis:\nGI-CRY-5528-7TQU-91LM\nВведите: UID + код в центре пополнения' },
    description: 'Пополнение кристаллов Genesis по UID. Бонус первого пополнения сохраняется. Автовыдача кода в чат сделки, активация за 5 минут.'
  },
  {
    id: 'gi-2', gameId: 'genshin', category: 'accounts',
    title: 'Аккаунт Genshin AR 55: 5 звёздных персонажей, Конды',
    price: 5990, oldPrice: null, instant: false,
    seller: SELLERS.nightfox, coverEmoji: '🌟', coverVariant: 1,
    autoDelivery: null,
    description: 'Аккаунт приключения 55: Raiden Shogun, Nahida, Hu Tao и другие 5★, ключевые конды и оружие. Почта miHoYo переносится на покупателя.'
  },
  {
    id: 'gi-3', gameId: 'genshin', category: 'services',
    title: 'Буст приключения Genshin до AR 60 + все квесты',
    price: 1990, oldPrice: 2490, instant: false,
    seller: SELLERS.boosters, coverEmoji: '🗺️', coverVariant: 2,
    autoDelivery: null,
    description: 'Прокачаем аккаунт до AR 60: все архонты квесты, сундуки, статui. Безопасный буст без риска бана, отчёт в чате каждый час.'
  },

  // ---------- PUBG Mobile ----------
  {
    id: 'pubg-1', gameId: 'pubg', category: 'currency',
    title: '600 UC PUBG Mobile — пополнение по ID',
    price: 699, oldPrice: 849, instant: true,
    seller: SELLERS.goldmaster, coverEmoji: '🆔', coverVariant: 1,
    autoDelivery: { data: 'Код UC-пополнения:\nPUBG-UC-3391-KKLM\nВведите ID игрока в чате — пополним за 10 минут' },
    description: 'Пополнение 600 UC по игровому ID. Укажите свой ID в чате сделки сразу после покупки — зачислим в течение 10 минут.'
  },
  {
    id: 'pubg-2', gameId: 'pubg', category: 'accounts',
    title: 'Аккаунт PUBG Mobile Conqueror + редкий сет',
    price: 3490, oldPrice: 4200, instant: false,
    seller: SELLERS.skinlord, coverEmoji: '👑', coverVariant: 0,
    autoDelivery: null,
    description: 'Аккаунт со званием Conqueror, редким комплектом Phantom и 12 lv.9-оружием. Привязка к соцсетям меняется на покупателя.'
  },
  {
    id: 'pubg-3', gameId: 'pubg', category: 'skins',
    title: 'Сет M416 «Ледниковый шторм» + парашют',
    price: 549, oldPrice: 699, instant: false,
    seller: SELLERS.lucky, coverEmoji: '❄️', coverVariant: 2,
    autoDelivery: null,
    description: 'Полный лимитированный сет M416 Glacial Storm с парашютом и шлемом 2-го уровня. Активация через обмен внутри игры.'
  }
];

// Готовые стили обложек для формы «Продать товар»
const COVER_STYLES = [
  { id: 0, name: 'Индиго',  colors: ['#2563eb', '#7c3aed'] },
  { id: 1, name: 'Закат',   colors: ['#f97316', '#ef4444'] },
  { id: 2, name: 'Изумруд', colors: ['#16a34a', '#0ea5e9'] },
  { id: 3, name: 'Роза',    colors: ['#ec4899', '#8b5cf6'] },
  { id: 4, name: 'Ночь',    colors: ['#0f172a', '#334155'] }
];

// Фразы бота-продавца для товаров без автовыдачи
const BOT_REPLIES = [
  'Здравствуйте! Вижу ваш заказ, минуту — проверю наличие товара 😊',
  'Отлично, всё в наличии! Готовлю передачу, это займёт пару минут.',
  'Сейчас всё отправлю, подтвердите, пожалуйста, получение, когда всё проверите.',
  'Спасибо за покупку! Если возникнут вопросы — я на связи в чате сделки 🤝',
  'Товар передан! Деньги будут заморожены до вашего подтверждения получения.'
];

// Стартовые отзывы покупателей для мини-профиля продавца
const SEED_REVIEWS = [
  { seller: 'goldmaster', rating: 5, text: 'Золото пришло за минуту, всё честно и по делу!', time: '12.11' },
  { seller: 'goldmaster', rating: 4, text: 'Немного задержалась выдача, но продавец всегда на связи.', time: '03.12' },
  { seller: 'skinlord',   rating: 5, text: 'Аккаунт полностью как описано, привязки сменили сразу.', time: '28.11' },
  { seller: 'cyber',      rating: 5, text: 'Скин активировали моментально, спасибо большое!', time: '19.12' },
  { seller: 'nightfox',   rating: 4, text: 'Аккаунт хороший, торговаться не любил, но всё ок.', time: '07.12' },
  { seller: 'diamond',    rating: 5, text: 'Донат по нику пришёл за 10 минут, даже быстрее обещанного.', time: '22.12' },
  { seller: 'boosters',   rating: 5, text: 'Буст сделали быстро, отчёты в чат каждый день.', time: '15.12' },
  { seller: 'lucky',      rating: 4, text: 'Набор лимиток, всё как на скриншотах до покупки.', time: '30.11' },
  { seller: 'protrade',   rating: 5, text: 'Лицензионный аккаунт, чек об оплате предоставили.', time: '11.12' }
];