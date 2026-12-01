/* =========================================================
   GLOBAL PILGRIM TRADE — Data & Market Engine
   Owner: Olawale Abdul-Ganiyu Adeshina
   NOTE: This is a front-end simulation/demo. No real funds.
   ========================================================= */
window.GPT = window.GPT || {};
(function (G) {
  'use strict';

  /* ---------------- utilities ---------------- */
  const U = G.util = {
    fmt(n, d = 2) {
      if (n === null || n === undefined || isNaN(n)) return '0.00';
      return Number(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
    },
    usd(n, d = 2) { return '$' + U.fmt(n, d); },
    compact(n) {
      if (n >= 1e12) return '$' + (n / 1e12).toFixed(2) + 'T';
      if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
      if (n >= 1e6) return '$' + (n / 1e6).toFixed(2) + 'M';
      if (n >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
      return '$' + U.fmt(n, 2);
    },
    pct(n, d = 2) { return (n >= 0 ? '+' : '') + Number(n).toFixed(d) + '%'; },
    price(n) {
      if (n >= 1000) return U.fmt(n, 2);
      if (n >= 1) return U.fmt(n, 2);
      if (n >= 0.01) return U.fmt(n, 4);
      return U.fmt(n, 5);
    },
    uid(p = 'ID') { return p + '-' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase(); },
    now() { return Date.now(); },
    dt(ts) {
      const d = new Date(ts);
      return d.toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false });
    },
    dts(ts) {
      const d = new Date(ts);
      return d.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
    },
    clamp(n, a, b) { return Math.min(b, Math.max(a, n)); },
    rnd(a, b) { return a + Math.random() * (b - a); },
    hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; },
    seeded(seed) { let s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; },
    initials(name) { return name.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase(); },
    esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); },
    timeAgo(ts) {
      const s = Math.floor((Date.now() - ts) / 1000);
      if (s < 60) return s + 's ago';
      if (s < 3600) return Math.floor(s / 60) + 'm ago';
      if (s < 86400) return Math.floor(s / 3600) + 'h ago';
      return Math.floor(s / 86400) + 'd ago';
    }
  };

  /* ---------------- icons ---------------- */
  const I = G.icons = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 20h18"/><path d="M6 16V9M11 16V4M16 16v-5M21 16V7"/></svg>',
    candles: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M7 4v3M7 17v3M17 3v4M17 15v6"/><rect x="4.5" y="7" width="5" height="10" rx="1"/><rect x="14.5" y="7" width="5" height="8" rx="1"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    wallet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10h18"/><circle cx="17" cy="14.5" r="1.2"/></svg>',
    bot: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="4" y="8" width="16" height="11" rx="3"/><path d="M12 4v4M8 13h.01M16 13h.01M9 16.5h6"/><circle cx="12" cy="3" r="1"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>',
    earn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="M12 7v10M9.5 9.5h4a1.8 1.8 0 0 1 0 3.6h-3a1.8 1.8 0 0 0 0 3.6h4"/></svg>',
    funding: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 3v13M7 11l5 5 5-5"/><path d="M4 21h16"/></svg>',
    p2p: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="8" cy="8" r="3"/><circle cx="17" cy="16" r="3"/><path d="M11 8h4a2 2 0 0 1 2 2v3M8 11v3a2 2 0 0 0 2 2h4"/></svg>',
    history: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M18 9a6 6 0 1 0-12 0c0 5-2 6-2 6h16s-2-1-2-6"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3Z"/><path d="m9 12 2 2 4-4"/></svg>',
    help: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.7"/><path d="M12 17h.01"/></svg>',
    grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
    users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 3-5.5 6.5-5.5s6.5 2 6.5 5.5"/><path d="M16 5.2a3.5 3.5 0 0 1 0 6.6M18 14.7c2.2.6 3.5 2.3 3.5 5.3"/></svg>',
    card: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19"/><path d="M6 15h4"/></svg>',
    logout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M14 4h5v16h-5"/><path d="M10 8l-4 4 4 4M6 12h9"/></svg>',
    arrowUp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
    arrowDown: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>',
    globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3Z"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="4" y="10" width="16" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.6"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 4v11M7 10l5 5 5-5M4 20h16"/></svg>',
    swap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 8h13l-3-3M20 16H7l3 3"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="m21 3-9 18-2.5-7.5L2 11 21 3Z"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m4 12 5 5L20 6"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',
    trend: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/></svg>',
    layers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3 2 21h20L12 3Z"/><path d="M12 9v5M12 17h.01"/></svg>',
    settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2 2 2 0 1 1-4 0 1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15a2 2 0 1 1 0-4 1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 4.1a2 2 0 1 1 4 0 1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 21 11a2 2 0 1 1 0 4Z"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5V5.5Z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5"/></svg>',
    satellite: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="m8 8 8 8"/><rect x="2.5" y="9.5" width="5" height="5" rx="1" transform="rotate(-45 5 12)"/><rect x="16.5" y="9.5" width="5" height="5" rx="1" transform="rotate(-45 19 12)"/><path d="M14 4a6 6 0 0 1 6 6"/><path d="M13 1a9 9 0 0 1 9 9"/></svg>',
    lock2: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 2 4 5v6c0 5 3.5 8.5 8 11 4.5-2.5 8-6 8-11V5l-8-3Z"/><path d="M9 12h6"/></svg>'
  };

  /* ---------------- market universe ---------------- */
  const COINS = [
    { sym: 'BTC', name: 'Bitcoin', price: 67842.15, chg: 2.41, vol: 38200000000, mcap: 1338000000000, net: 'Bitcoin', cat: 'Major', color: '#f7931a', glyph: '₿' },
    { sym: 'ETH', name: 'Ethereum', price: 3512.48, chg: 1.86, vol: 19400000000, mcap: 422000000000, net: 'Ethereum', cat: 'Smart Contract', color: '#627eea', glyph: 'Ξ' },
    { sym: 'SOL', name: 'Solana', price: 178.42, chg: 4.72, vol: 4900000000, mcap: 83000000000, net: 'Solana', cat: 'Smart Contract', color: '#14f195', glyph: 'S' },
    { sym: 'BNB', name: 'BNB', price: 592.18, chg: -0.84, vol: 2100000000, mcap: 87000000000, net: 'BNB Chain', cat: 'Smart Contract', color: '#f3ba2f', glyph: 'B' },
    { sym: 'XRP', name: 'XRP', price: 0.6124, chg: 3.15, vol: 1800000000, mcap: 34000000000, net: 'XRP Ledger', cat: 'Payment', color: '#23292f', glyph: 'X' },
    { sym: 'LTC', name: 'Litecoin', price: 84.26, chg: 1.12, vol: 620000000, mcap: 6300000000, net: 'Litecoin', cat: 'Major', color: '#bfbbbb', glyph: 'Ł' },
    { sym: 'XLM', name: 'Stellar', price: 0.1124, chg: -1.42, vol: 210000000, mcap: 3200000000, net: 'Stellar', cat: 'Payment', color: '#7d00ff', glyph: '✶' },
    { sym: 'USDT', name: 'Tether', price: 1.0002, chg: 0.01, vol: 52000000000, mcap: 112000000000, net: 'Tron', cat: 'Stablecoin', color: '#26a17b', glyph: '₮' },
    { sym: 'USDC', name: 'USD Coin', price: 0.9998, chg: -0.01, vol: 6800000000, mcap: 34000000000, net: 'Ethereum', cat: 'Stablecoin', color: '#2775ca', glyph: '$' },
    { sym: 'TON', name: 'Toncoin', price: 6.842, chg: 2.94, vol: 410000000, mcap: 17000000000, net: 'TON', cat: 'Other', color: '#0098ea', glyph: '◈' },
    { sym: 'PGC', name: 'Pilgrim Coin', price: 12.45, chg: 6.28, vol: 86000000, mcap: 1240000000, net: 'Global Pilgrim Network', cat: 'Project Coin', color: '#f2c14e', glyph: 'P' },
    { sym: 'ADA', name: 'Cardano', price: 0.482, chg: -2.18, vol: 380000000, mcap: 17000000000, net: 'Cardano', cat: 'Smart Contract', color: '#0033ad', glyph: 'A' },
    { sym: 'DOGE', name: 'Dogecoin', price: 0.1324, chg: 5.42, vol: 1400000000, mcap: 19000000000, net: 'Dogecoin', cat: 'Payment', color: '#c2a633', glyph: 'Ð' },
    { sym: 'AVAX', name: 'Avalanche', price: 32.14, chg: -1.04, vol: 420000000, mcap: 13000000000, net: 'Avalanche', cat: 'Smart Contract', color: '#e84142', glyph: 'A' },
    { sym: 'LINK', name: 'Chainlink', price: 15.26, chg: 3.62, vol: 510000000, mcap: 9300000000, net: 'Ethereum', cat: 'Smart Contract', color: '#2a5ada', glyph: '⬡' },
    { sym: 'DOT', name: 'Polkadot', price: 6.42, chg: 0.94, vol: 240000000, mcap: 8800000000, net: 'Polkadot', cat: 'Other', color: '#e6007a', glyph: '●' },
    { sym: 'TRX', name: 'TRON', price: 0.1284, chg: 1.28, vol: 620000000, mcap: 11000000000, net: 'Tron', cat: 'Smart Contract', color: '#ff060a', glyph: 'T' },
    { sym: 'MATIC', name: 'Polygon', price: 0.7214, chg: -0.62, vol: 310000000, mcap: 7100000000, net: 'Polygon', cat: 'Smart Contract', color: '#8247e5', glyph: 'M' },
    { sym: 'AAPL', name: 'Apple Inc.', price: 228.52, chg: 0.84, vol: 48000000, mcap: 3460000000000, net: 'NASDAQ', cat: 'Stock', color: '#a2aaad', glyph: '' },
    { sym: 'TSLA', name: 'Tesla Inc.', price: 244.18, chg: -2.12, vol: 92000000, mcap: 780000000000, net: 'NASDAQ', cat: 'Stock', color: '#e82127', glyph: 'T' },
    { sym: 'NVDA', name: 'NVIDIA Corp.', price: 138.42, chg: 3.42, vol: 210000000, mcap: 3390000000000, net: 'NASDAQ', cat: 'Stock', color: '#76b900', glyph: 'N' },
    { sym: 'MSFT', name: 'Microsoft Corp.', price: 424.16, chg: 0.42, vol: 22000000, mcap: 3150000000000, net: 'NASDAQ', cat: 'Stock', color: '#00a4ef', glyph: 'M' },
    { sym: 'XAU', name: 'Gold Spot', price: 2648.42, chg: 0.62, vol: 128000000, mcap: 0, net: 'COMEX', cat: 'Commodity', color: '#d4af37', glyph: 'Au' },
    { sym: 'EURUSD', name: 'Euro / US Dollar', price: 1.0862, chg: -0.14, vol: 940000000, mcap: 0, net: 'FX', cat: 'Forex', color: '#4f8cff', glyph: '€' },
    { sym: 'USDJPY', name: 'US Dollar / Yen', price: 154.28, chg: 0.28, vol: 780000000, mcap: 0, net: 'FX', color: '#ea3943', glyph: '¥' },
    { sym: 'GBPUSD', name: 'Pound / US Dollar', price: 1.2714, chg: 0.11, vol: 410000000, mcap: 0, net: 'FX', cat: 'Forex', color: '#2dd4bf', glyph: '£' }
  ];
  G.coins = COINS;
  G.coinMap = {}; COINS.forEach(c => G.coinMap[c.sym] = c);

  /* sparkline history */
  COINS.forEach(c => {
    const r = U.seeded(U.hash(c.sym));
    c.hist = [];
    let p = c.price * (1 - c.chg / 100);
    for (let i = 0; i < 60; i++) { p = p * (1 + (r() - 0.48) * 0.006); c.hist.push(p); }
    c.hist[c.hist.length - 1] = c.price;
    c.open24 = c.price / (1 + c.chg / 100);
  });

  G.TF = { '1s': 1, '1m': 60, '3m': 180, '5m': 300, '15m': 900, '30m': 1800, '1h': 3600, '2h': 7200, '4h': 14400, '1d': 86400, '1w': 604800, '1M': 2592000 };

  /* ---------------- candle builder ---------------- */
  G.buildCandles = function (sym, tfKey, n = 160) {
    const c = G.coinMap[sym] || COINS[0];
    const step = (G.TF[tfKey] || 60) * 1000;
    const now = Date.now();
    const seed = U.hash(sym + tfKey + Math.floor(now / (step * 4)));
    const r = U.seeded(seed);
    const vol = c.cat === 'Stablecoin' ? 0.0004 : (c.cat === 'Forex' ? 0.0016 : (c.sym === 'BTC' ? 0.006 : 0.012));
    let p = c.price * (1 - vol * 6 * (r() - 0.35));
    const out = [];
    for (let i = n - 1; i >= 0; i--) {
      const t = now - i * step;
      const drift = (r() - 0.48) * vol * p;
      const o = p;
      const cl = Math.max(p * 0.5, o + drift);
      const hi = Math.max(o, cl) * (1 + r() * vol * 0.55);
      const lo = Math.min(o, cl) * (1 - r() * vol * 0.55);
      const v = (0.4 + r() * 1.6) * (c.vol / 86400) * (step / 60);
      out.push({ t, o, h: hi, l: lo, c: cl, v });
      p = cl;
    }
    const diff = c.price / out[out.length - 1].c;
    out.forEach(k => { k.o *= diff; k.h *= diff; k.l *= diff; k.c *= diff; });
    return out;
  };

  /* ---------------- state ---------------- */
  const KEY = 'gpt_state_v3';

  function seedState() {
    const now = Date.now();
    const mkCust = (id, name, email, pass, phone, country, bal, joined, status = 'Active', kyc = 'Verified') => ({
      id, name, email, password: pass, phone, country, joined, status, kyc,
      role: 'customer',
      balances: { spot: bal.spot, futures: bal.futures, margin: bal.margin, funding: bal.funding, earn: bal.earn, p2p: bal.p2p },
      pnl: { unrealized: bal.unrealized || 0, realized: bal.realized || 0, today: bal.today || 0, roi: bal.roi || 0 },
      positions: [], orders: [], history: [],
      bot: { active: false, strategy: 'Momentum 6s', symbol: 'BTC', stake: 250, leverage: 10, interval: 6, trades: 0, wins: 0, lastSide: null, lastPrice: null, startedAt: null, logs: [] },
      security: { twoFA: true, sms: true, email: true, whitelist: false, antiPhish: 'PILGRIM-2026' },
      notifications: [
        { id: U.uid('NT'), ts: now - 3600000, title: 'Welcome to Global Pilgrim Trade', body: 'Your account has been created by the platform administrator.', read: false },
        { id: U.uid('NT'), ts: now - 7200000, title: 'Market volatility notice', body: 'BTC 24h volatility is elevated. Manage your risk accordingly.', read: true }
      ]
    });

    const demo = mkCust('GPT-1001', 'David Okafor', 'demo@pilgrim.trade', 'demo123', '+234 803 555 0142', 'Nigeria',
      { spot: 18420.55, futures: 12480.32, margin: 4200, funding: 1850.2, earn: 2100, p2p: 640, unrealized: 323.95, realized: 1840.62, today: 647.83, roi: 7.96 }, now - 86400000 * 62);
    demo.positions = [
      { id: 'POS-8841', sym: 'BTC', side: 'LONG', lev: 20, size: 1000, entry: 66842.1, mark: 67842.15, margin: 500, opened: now - 5400000 },
      { id: 'POS-8842', sym: 'ETH', side: 'SHORT', lev: 10, size: 600, entry: 3560.2, mark: 3512.48, margin: 300, opened: now - 1800000 }
    ];
    demo.positions.forEach(p => { const c = G.coinMap[p.sym]; p.mark = c.price; p.pnl = (p.side === 'LONG' ? (p.mark - p.entry) / p.entry : (p.entry - p.mark) / p.entry) * p.size * p.lev; });

    const c2 = mkCust('GPT-1002', 'Amara Nwosu', 'amara@pilgrim.trade', 'pilgrim2026', '+234 806 220 7781', 'Nigeria',
      { spot: 6420.1, futures: 3110.4, margin: 900, funding: 420, earn: 300, p2p: 120, unrealized: -84.2, realized: 412.5, today: 96.2, roi: 3.1 }, now - 86400000 * 31, 'Active', 'Pending');
    const c3 = mkCust('GPT-1003', 'Ibrahim Sule', 'ibrahim@pilgrim.trade', 'pilgrim2026', '+234 811 908 4410', 'Nigeria',
      { spot: 22400, futures: 8600, margin: 1200, funding: 2000, earn: 0, p2p: 0, unrealized: 142.6, realized: 920.4, today: 210.5, roi: 5.2 }, now - 86400000 * 18, 'Active', 'Verified');
    const c4 = mkCust('GPT-1004', 'Chinelo Eze', 'chinelo@pilgrim.trade', 'pilgrim2026', '+234 802 441 9930', 'Nigeria',
      { spot: 980.4, futures: 300, margin: 0, funding: 0, earn: 0, p2p: 0, unrealized: 0, realized: 18.2, today: 0, roi: 0.8 }, now - 86400000 * 6, 'Suspended', 'Unverified');

    const customers = [demo, c2, c3, c4];

    const tx = [];
    const addTx = (cust, type, amount, status, method, ts, note) => tx.push({
      id: U.uid('TX'), customerId: cust.id, customerName: cust.name, type, amount, status, method,
      ts, note: note || '', entries: G.ledgerEntries(type, amount, cust.name)
    });
    addTx(demo, 'Deposit', 25000, 'Completed', 'Bank Transfer', now - 86400000 * 60, 'Initial funding');
    addTx(demo, 'Deposit', 5000, 'Completed', 'USDT (TRC20)', now - 86400000 * 21, 'Crypto deposit');
    addTx(demo, 'Withdrawal', 1200, 'Approved', 'Bank Transfer', now - 86400000 * 9, 'SMS alert delivered');
    addTx(demo, 'Trade PnL', 1840.62, 'Completed', 'Spot Engine', now - 86400000 * 2, 'Realized trading profit');
    addTx(c2, 'Deposit', 8000, 'Completed', 'Card', now - 86400000 * 28, 'Card payment');
    addTx(c2, 'Withdrawal', 450, 'Pending', 'Bank Transfer', now - 3600000 * 5, 'Awaiting admin approval');
    addTx(c3, 'Deposit', 30000, 'Completed', 'Bank Transfer', now - 86400000 * 17, 'Wire transfer');
    addTx(c4, 'Deposit', 1200, 'Pending', 'Card', now - 3600000 * 2, 'Card authorization pending');

    return {
      version: 3,
      owner: { name: 'Olawale Abdul-Ganiyu Adeshina', title: 'Founder & Chief Executive', company: 'Global Pilgrim Trading', email: 'owner@globalpilgrim.trade' },
      admin: { email: 'admin@globalpilgrim.trade', password: 'admin123', name: 'Olawale Abdul-Ganiyu Adeshina', role: 'Owner' },
      broker: { name: 'Global Pilgrim Network', infra: 'Vacuum Satellite Network', status: 'Connected', latency: 18 },
      customers, transactions: tx,
      audit: [
        { id: U.uid('AU'), ts: now - 86400000 * 60, actor: 'System', action: 'Platform initialised', detail: 'Global Pilgrim Trade environment provisioned', ip: '10.0.0.1' },
        { id: U.uid('AU'), ts: now - 86400000 * 28, actor: 'Owner', action: 'Customer account created', detail: 'GPT-1002 · Amara Nwosu', ip: '102.89.44.12' },
        { id: U.uid('AU'), ts: now - 3600000 * 5, actor: 'Customer', action: 'Withdrawal requested', detail: 'GPT-1002 · $450.00 · Bank Transfer', ip: '105.112.8.90' },
        { id: U.uid('AU'), ts: now - 3600000 * 2, actor: 'Customer', action: 'Deposit initiated', detail: 'GPT-1004 · $1,200.00 · Card', ip: '197.210.70.4' }
      ],
      adminLedger: { robotProfit: 18420.75, commission: 3260.4, secretary: 326.04, withdrawalsPaid: 84200, deposits: 128400 },
      settings: {
        commission: 10, secretary: 1, botInterval: 6, maintenance: false,
        depositMethods: ['Bank Transfer', 'Card', 'USDT (TRC20)', 'BTC', 'PGC'],
        withdrawMethods: ['Bank Transfer', 'USDT (TRC20)', 'BTC', 'PGC'],
        minDeposit: 50, minWithdraw: 20, kycRequired: true, smsAlerts: true, twoFA: true
      },
      markets: COINS.map(c => ({ sym: c.sym, enabled: true, maxLev: c.cat === 'Stock' || c.cat === 'Forex' ? 20 : 100 }))
    };
  }

  G.ledgerEntries = function (type, amount, name) {
    const amt = Number(amount) || 0;
    switch (type) {
      case 'Deposit': return [
        { account: 'Platform Clearing Account', dr: amt, cr: 0 },
        { account: `Customer Wallet · ${name}`, dr: 0, cr: amt }
      ];
      case 'Withdrawal': return [
        { account: `Customer Wallet · ${name}`, dr: amt, cr: 0 },
        { account: 'Platform Settlement Account', dr: 0, cr: amt }
      ];
      case 'Trade PnL': return [
        { account: 'Trading Engine PnL', dr: amt, cr: 0 },
        { account: `Customer Wallet · ${name}`, dr: 0, cr: amt }
      ];
      case 'Robot Profit': return [
        { account: 'Robot Execution Pool', dr: amt, cr: 0 },
        { account: 'Admin Robot Profit Balance', dr: 0, cr: amt }
      ];
      case 'Commission': return [
        { account: `Customer Wallet · ${name}`, dr: amt, cr: 0 },
        { account: 'Secretary Charges / Commission', dr: 0, cr: amt }
      ];
      default: return [
        { account: 'Adjustment Suspense', dr: amt, cr: 0 },
        { account: `Customer Wallet · ${name}`, dr: 0, cr: amt }
      ];
    }
  };

  G.load = function () {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const s = JSON.parse(raw);
        if (s && s.version === 3 && s.customers) return s;
      }
    } catch (e) { console.warn('state load failed', e); }
    const s = seedState();
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
    return s;
  };
  G.save = function () {
    try { localStorage.setItem(KEY, JSON.stringify(G.state)); } catch (e) { console.warn('save failed', e); }
  };
  G.reset = function () {
    localStorage.removeItem(KEY);
    G.state = seedState();
    G.save();
  };

  G.state = G.load();
  G.session = null;
  G.customer = function (id) { return G.state.customers.find(c => c.id === id); };

  /* ---------------- live tick engine ---------------- */
  G.tickListeners = [];
  G.onTick = fn => G.tickListeners.push(fn);

  G.tickMarket = function () {
    COINS.forEach(c => {
      const vol = c.cat === 'Stablecoin' ? 0.00008 : (c.cat === 'Forex' ? 0.00035 : (c.sym === 'BTC' ? 0.0011 : 0.0022));
      const drift = (Math.random() - 0.5) * vol;
      const old = c.price;
      c.price = Math.max(0.00001, c.price * (1 + drift));
      c.chg = ((c.price - c.open24) / c.open24) * 100;
      c.hist.push(c.price);
      if (c.hist.length > 90) c.hist.shift();
      c.lastDelta = (c.price - old) / old * 100;
    });
    G.state.customers.forEach(cu => {
      (cu.positions || []).forEach(p => {
        const c = G.coinMap[p.sym]; if (!c) return;
        p.mark = c.price;
        p.pnl = (p.side === 'LONG' ? (p.mark - p.entry) / p.entry : (p.entry - p.mark) / p.entry) * p.size * p.lev;
      });
    });
    G.tickListeners.forEach(fn => { try { fn(); } catch (e) {} });
  };

  setInterval(G.tickMarket, 2000);
  setInterval(() => { G.save(); }, 15000);

  /* ---------------- robot engine (6 second cycle) ---------------- */
  G.robotListeners = [];
  G.onRobot = fn => G.robotListeners.push(fn);

  G.robotCycle = function () {
    const now = Date.now();
    const settings = G.state.settings;
    let changed = false;
    G.state.customers.forEach(cu => {
      const bot = cu.bot;
      if (!bot || !bot.active) return;
      const c = G.coinMap[bot.symbol || 'BTC'];
      const prev = bot.lastPrice || c.price;
      const movePct = (c.price - prev) / prev * 100;
      const up = movePct >= 0;
      const side = up ? 'BUY' : 'SELL';
      const gross = Math.max(0.85, Math.abs(movePct) * bot.stake * (bot.leverage / 10) * 0.9 + (Math.random() * 1.6));
      const commission = gross * (settings.commission / 100);
      const secretary = commission * (settings.secretary / 100);
      const netAdmin = gross - commission - secretary;

      G.state.adminLedger.robotProfit += netAdmin;
      G.state.adminLedger.commission += commission;
      G.state.adminLedger.secretary += secretary;

      bot.trades += 1;
      if (up) bot.wins += 1;
      bot.lastSide = side;
      bot.lastPrice = c.price;
      bot.lastProfit = gross;
      bot.sessionProfit = (bot.sessionProfit || 0) + gross;
      bot.lastExec = now;
      bot.logs.unshift({ ts: now, side, sym: c.sym, move: movePct, profit: gross, price: c.price });
      if (bot.logs.length > 40) bot.logs.pop();

      G.state.transactions.unshift({
        id: U.uid('TX'), customerId: cu.id, customerName: cu.name, type: 'Robot Profit',
        amount: gross, status: 'Completed', method: 'Auto-Robot · ' + bot.strategy, ts: now,
        note: `${side} ${c.sym} · 6s momentum · routed to admin`,
        entries: [
          { account: 'Robot Execution Pool', dr: gross, cr: 0 },
          { account: 'Admin Robot Profit Balance', dr: 0, cr: netAdmin },
          { account: 'Secretary Charges / Commission', dr: 0, cr: commission },
          { account: 'Secretary Charges / Commission', dr: 0, cr: secretary }
        ]
      });
      changed = true;
    });
    if (changed) {
      G.save();
      G.robotListeners.forEach(fn => { try { fn(); } catch (e) {} });
    }
  };
  setInterval(G.robotCycle, 6000);

  /* ---------------- notifications ---------------- */
  G.notify = function (customerId, title, body) {
    const cu = G.customer(customerId); if (!cu) return;
    cu.notifications = cu.notifications || [];
    cu.notifications.unshift({ id: U.uid('NT'), ts: Date.now(), title, body, read: false });
    G.save();
  };

  G.audit = function (actor, action, detail) {
    G.state.audit.unshift({ id: U.uid('AU'), ts: Date.now(), actor, action, detail, ip: '102.89.' + Math.floor(Math.random() * 250) + '.' + Math.floor(Math.random() * 250) });
    if (G.state.audit.length > 300) G.state.audit.pop();
    G.save();
  };

})(window.GPT);
