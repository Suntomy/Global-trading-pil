/* =========================================================
   GLOBAL PILGRIM TRADE — Customer Application
   ========================================================= */
(function (G) {
  'use strict';
  const U = G.util, S = G.state;
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));

  const UI = G.UI = {
    sym: 'BTC', mode: 'futures', tf: '15m', side: 'buy', ordType: 'market',
    lev: 20, chart: null, route: '', walletTab: 'spot', historyTab: 'all', marketCat: 'All',
    search: '', botSym: 'BTC', botStrat: 'Momentum 6s'
  };

  /* ---------------- toast / modal ---------------- */
  G.toast = function (title, msg, type) {
    const el = document.createElement('div');
    el.className = 'toast' + (type === 'err' ? ' err' : type === 'warn' ? ' warn' : '');
    el.innerHTML = `<b>${U.esc(title)}</b><span>${U.esc(msg || '')}</span>`;
    $('#toasts').appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateX(16px)'; el.style.transition = '.25s'; setTimeout(() => el.remove(), 260); }, 4200);
  };

  G.modal = function (title, body, footer) {
    const root = $('#modalRoot');
    root.innerHTML = `<div class="modal"><div class="modal-head"><h3>${title}</h3><button class="x" onclick="GPT.closeModal()">${G.icons.x}</button></div>
      <div class="modal-body">${body}</div>${footer ? `<div class="modal-foot">${footer}</div>` : ''}</div>`;
    root.classList.add('open');
    root.onclick = e => { if (e.target === root) G.closeModal(); };
  };
  G.closeModal = function () { $('#modalRoot').classList.remove('open'); $('#modalRoot').innerHTML = ''; };

  /* ---------------- session ---------------- */
  function saveSession(s) { try { sessionStorage.setItem('gpt_session', JSON.stringify(s)); } catch (e) {} }
  function readSession() { try { return JSON.parse(sessionStorage.getItem('gpt_session') || 'null'); } catch (e) { return null; } }

  G.login = function (role, email, pass) {
    if (role === 'admin') {
      if (email.trim().toLowerCase() === S.admin.email && pass === S.admin.password) {
        G.session = { role: 'admin', name: S.admin.name, email: S.admin.email };
        saveSession(G.session); enterApp(); return true;
      }
    } else {
      const cu = S.customers.find(c => c.email.toLowerCase() === email.trim().toLowerCase() && c.password === pass);
      if (cu) {
        if (cu.status !== 'Active') { showLoginErr('This account is suspended. Contact the administrator.'); return false; }
        G.session = { role: 'customer', id: cu.id, name: cu.name, email: cu.email };
        saveSession(G.session); enterApp(); return true;
      }
    }
    showLoginErr('Invalid credentials. Accounts are issued by the platform administrator.');
    return false;
  };
  function showLoginErr(m) { const e = $('#loginErr'); e.textContent = m; e.classList.remove('hidden'); }
  G.logout = function () {
    G.session = null; sessionStorage.removeItem('gpt_session');
    $('#app').classList.add('hidden'); $('#cover').style.display = 'flex';
    location.hash = ''; window.scrollTo(0, 0);
  };

  /* ---------------- nav ---------------- */
  const CUST_NAV = [
    { label: 'Overview', items: [
      { r: 'dashboard', t: 'Home', i: 'home' },
      { r: 'markets', t: 'Markets', i: 'chart' },
      { r: 'spot', t: 'Spot Trading', i: 'candles' },
      { r: 'futures', t: 'Futures', i: 'trend', pill: '100×' },
      { r: 'margin', t: 'Margin', i: 'layers' }
    ]},
    { label: 'Automation', items: [
      { r: 'bots', t: 'Trading Bots', i: 'bot', pill: 'LIVE', hot: true },
      { r: 'copy', t: 'Copy Trading', i: 'copy' },
      { r: 'earn', t: 'Earn', i: 'earn' }
    ]},
    { label: 'Finance', items: [
      { r: 'wallet', t: 'Wallet', i: 'wallet' },
      { r: 'funding', t: 'Funding', i: 'funding' },
      { r: 'p2p', t: 'P2P Trading', i: 'p2p' },
      { r: 'history', t: 'History', i: 'history' }
    ]},
    { label: 'Account', items: [
      { r: 'notifications', t: 'Notifications', i: 'bell' },
      { r: 'profile', t: 'Profile', i: 'user' },
      { r: 'security', t: 'Security', i: 'shield' },
      { r: 'help', t: 'Help & Support', i: 'help' }
    ]}
  ];
  const ADMIN_NAV = [
    { label: 'Command Centre', items: [
      { r: 'admin', t: 'Overview', i: 'grid' },
      { r: 'admin-users', t: 'Customers', i: 'users' },
      { r: 'admin-deposits', t: 'Deposits', i: 'card', pill: '2', hot: true },
      { r: 'admin-withdrawals', t: 'Withdrawals', i: 'send', pill: '1', hot: true }
    ]},
    { label: 'Trading Operations', items: [
      { r: 'admin-robot', t: 'Robot Desk', i: 'bot', pill: 'LIVE', hot: true },
      { r: 'admin-markets', t: 'Markets & Pairs', i: 'candles' },
      { r: 'admin-ledger', t: 'Double-Entry Ledger', i: 'book' },
      { r: 'admin-audit', t: 'Audit Log', i: 'history' }
    ]},
    { label: 'Governance', items: [
      { r: 'admin-security', t: 'Security Centre', i: 'shield' },
      { r: 'admin-settings', t: 'System Settings', i: 'settings' }
    ]}
  ];

  function renderNav() {
    const nav = G.session.role === 'admin' ? ADMIN_NAV : CUST_NAV;
    $('#nav').innerHTML = nav.map(sec => `<div class="nav-label">${sec.label}</div>` +
      sec.items.map(it => `<a class="nav-item" data-route="${it.r}" href="#/${it.r}">${G.icons[it.i] || G.icons.grid}<span>${it.t}</span>${it.pill ? `<span class="pill ${it.hot ? 'hot' : ''}">${it.pill}</span>` : ''}</a>`).join('')
    ).join('');
    markNav();
  }
  function markNav() {
    const cur = (location.hash.replace('#/', '') || (G.session.role === 'admin' ? 'admin' : 'dashboard'));
    $$('.nav-item').forEach(a => a.classList.toggle('active', a.dataset.route === cur));
  }

  function renderTop() {
    const cu = G.session.role === 'customer' ? G.customer(G.session.id) : null;
    const unread = cu ? (cu.notifications || []).filter(n => !n.read).length : 0;
    if (G.session.role === 'admin') {
      $('#topRight').innerHTML = `
        <div class="top-chip hide-sm"><span class="pulse-dot"></span> ${S.broker.name}</div>
        <div class="top-chip"><span style="color:#7f8da6">Latency</span> <b>${S.broker.latency}ms</b></div>
        <button class="icon-btn" onclick="GPT.go('admin-audit')">${G.icons.bell}<span class="dot"></span></button>
        <button class="icon-btn" onclick="GPT.logout()" title="Sign out">${G.icons.logout}</button>
        <div class="avatar gold" title="${S.owner.name}">${U.initials(S.owner.name)}</div>`;
    } else {
      $('#topRight').innerHTML = `
        <div class="top-chip hide-sm"><span style="color:#7f8da6">Total</span> <b data-live-total>${U.usd(totalBalance(cu))}</b></div>
        <button class="btn btn-gold btn-sm" onclick="GPT.openDeposit()">${G.icons.plus} Deposit</button>
        <button class="icon-btn" onclick="GPT.go('notifications')">${G.icons.bell}${unread ? '<span class="dot"></span>' : ''}</button>
        <button class="icon-btn" onclick="GPT.logout()" title="Sign out">${G.icons.logout}</button>
        <div class="avatar">${U.initials(cu.name)}</div>`;
    }
  }
  function renderSideUser() {
    if (G.session.role === 'admin') {
      $('#sideUser').innerHTML = `<div class="avatar gold">${U.initials(S.owner.name)}</div><div style="min-width:0"><div class="su-name">${S.owner.name.split(' ')[0]} A.</div><div class="su-role">Owner · Full access</div></div>${G.icons.shield}`;
    } else {
      const cu = G.customer(G.session.id);
      $('#sideUser').innerHTML = `<div class="avatar">${U.initials(cu.name)}</div><div style="min-width:0"><div class="su-name">${U.esc(cu.name)}</div><div class="su-role">${cu.id} · ${cu.kyc}</div></div>${G.icons.user}`;
    }
  }

  function enterApp() {
    $('#cover').style.display = 'none';
    $('#app').classList.remove('hidden');
    renderNav(); renderSideUser(); renderTop();
    if (!location.hash || location.hash === '#/') location.hash = G.session.role === 'admin' ? '#/admin' : '#/dashboard';
    route();
  }

  G.go = function (r) { location.hash = '#/' + r; };

  /* ---------------- router ---------------- */
  function route() {
    if (!G.session) return;
    const r = location.hash.replace('#/', '') || (G.session.role === 'admin' ? 'admin' : 'dashboard');
    UI.route = r;
    const view = $('#view');
    const cu = G.session.role === 'customer' ? G.customer(G.session.id) : null;
    if (G.session.role === 'admin' && !r.startsWith('admin')) { location.hash = '#/admin'; return; }
    if (G.session.role === 'customer' && r.startsWith('admin')) { location.hash = '#/dashboard'; return; }

    const map = {
      dashboard: () => viewDashboard(cu), markets: () => viewMarkets(cu), spot: () => viewTerminal(cu, 'spot'),
      futures: () => viewTerminal(cu, 'futures'), margin: () => viewTerminal(cu, 'margin'), bots: () => viewBots(cu),
      copy: () => viewCopy(cu), earn: () => viewEarn(cu), wallet: () => viewWallet(cu), funding: () => viewFunding(cu),
      p2p: () => viewP2P(cu), history: () => viewHistory(cu), notifications: () => viewNotifications(cu),
      profile: () => viewProfile(cu), security: () => viewSecurity(cu), help: () => viewHelp(cu),
      admin: () => G.renderAdmin('overview'), 'admin-users': () => G.renderAdmin('users'),
      'admin-deposits': () => G.renderAdmin('deposits'), 'admin-withdrawals': () => G.renderAdmin('withdrawals'),
      'admin-robot': () => G.renderAdmin('robot'), 'admin-ledger': () => G.renderAdmin('ledger'),
      'admin-markets': () => G.renderAdmin('markets'), 'admin-audit': () => G.renderAdmin('audit'),
      'admin-security': () => G.renderAdmin('security'), 'admin-settings': () => G.renderAdmin('settings')
    };
    (map[r] || map.dashboard)();
    markNav(); renderTop(); renderSideUser();
    window.scrollTo({ top: 0, behavior: 'instant' });
    $('#sidebar').classList.remove('open');
  }
  window.addEventListener('hashchange', route);

  /* ---------------- helpers ---------------- */
  function totalBalance(cu) {
    if (!cu) return 0;
    return Object.values(cu.balances).reduce((a, b) => a + b, 0);
  }
  G.totalBalance = totalBalance;

  function coinIcon(sym, size) {
    const c = G.coinMap[sym] || { color: '#2a3852', glyph: sym.slice(0, 1) };
    const st = size ? `width:${size}px;height:${size}px;font-size:${Math.round(size * .38)}px` : '';
    return `<span class="coin-ico" style="background:${c.color};color:${lightColor(c.color)};${st}">${c.glyph || c.sym.slice(0, 1)}</span>`;
  }
  function lightColor(hex) {
    const h = hex.replace('#', '');
    const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    return (r * 0.299 + g * 0.587 + b * 0.114) > 150 ? '#101418' : '#fff';
  }
  G.coinIcon = coinIcon;

  function chgTag(v) { return `<span class="${v >= 0 ? 'up' : 'down'}">${U.pct(v)}</span>`; }
  function statusTag(st) {
    const m = { Completed: 'green', Approved: 'green', Active: 'green', Verified: 'green', Pending: 'gold', Processing: 'blue', Rejected: 'red', Suspended: 'red', Unverified: 'grey', Failed: 'red' };
    return `<span class="tag ${m[st] || 'grey'}">${st}</span>`;
  }
  G.statusTag = statusTag;
  G.chgTag = chgTag;

  function pageHead(title, sub, actions) {
    return `<div class="page-head"><div><h1>${title}</h1><p>${sub}</p></div><div class="page-actions">${actions || ''}</div></div>`;
  }

  function qrSVG(seed) {
    const n = 21, r = U.seeded(U.hash(seed));
    let cells = '';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const finder = (x < 7 && y < 7) || (x > n - 8 && y < 7) || (x < 7 && y > n - 8);
      let on = finder ? ((x % 6 === 0 || y % 6 === 0 || (x > 1 && x < 5 && y > 1 && y < 5) || (x > n - 7 && x < n - 3 && y > 1 && y < 5) || (x > 1 && x < 5 && y > n - 7 && y < n - 3))) : r() > 0.52;
      if (on) cells += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
    }
    return `<svg viewBox="0 0 ${n} ${n}" style="width:118px;height:118px;background:#fff;padding:6px;border-radius:8px" shape-rendering="crispEdges"><g fill="#0a101b">${cells}</g></svg>`;
  }

  /* =========================================================
     DASHBOARD
     ========================================================= */
  function viewDashboard(cu) {
    const total = totalBalance(cu);
    const posPnl = (cu.positions || []).reduce((a, p) => a + (p.pnl || 0), 0);
    const today = cu.pnl.today;
    const hour = new Date().getHours();
    const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

    const posRows = (cu.positions || []).map(p => {
      const c = G.coinMap[p.sym];
      return `<tr>
        <td><div class="coin-cell">${coinIcon(p.sym)}<div><div class="cc-name">${p.sym}/USDT</div><div class="cc-sub">${p.side} · ${p.lev}×</div></div></div></td>
        <td class="num">${U.usd(p.size, 0)}</td>
        <td class="num">${U.price(p.entry)}</td>
        <td class="num">${U.price(p.mark)}</td>
        <td class="num ${p.pnl >= 0 ? 'up' : 'down'}" data-pos-pnl="${p.id}">${p.pnl >= 0 ? '+' : ''}${U.usd(p.pnl)}</td>
        <td class="num"><button class="btn btn-ghost btn-xs" onclick="GPT.closePosition('${p.id}')">Close</button></td>
      </tr>`;
    }).join('');

    const recent = S.transactions.filter(t => t.customerId === cu.id).slice(0, 5).map(t => `<tr>
      <td>${t.type}</td><td class="num">${U.usd(t.amount)}</td><td>${statusTag(t.status)}</td>
      <td class="muted">${U.dt(t.ts)}</td></tr>`).join('');

    const marketsMini = ['BTC', 'ETH', 'SOL', 'PGC', 'BNB', 'XRP'].map(sym => {
      const c = G.coinMap[sym];
      return `<tr onclick="GPT.openAsset('${sym}')" style="cursor:pointer">
        <td><div class="coin-cell">${coinIcon(sym)}<div><div class="cc-name">${c.name}</div><div class="cc-sub">${c.sym} · ${c.net}</div></div></div></td>
        <td class="num" data-live-price="${sym}">${U.price(c.price)}</td>
        <td class="num" data-live-chg="${sym}">${chgTag(c.chg)}</td>
        <td>${G.sparkSVG(c.hist, c.chg >= 0)}</td>
      </tr>`;
    }).join('');

    $('#view').innerHTML = `
      ${pageHead(`${greet}, ${cu.name.split(' ')[0]}`, 'Here is your portfolio overview and live market activity.',
        `<button class="btn btn-ghost" onclick="GPT.openTransfer()">${G.icons.swap} Transfer</button>
         <button class="btn btn-ghost" onclick="GPT.openWithdraw()">${G.icons.arrowUp} Withdraw</button>
         <button class="btn btn-gold" onclick="GPT.openDeposit()">${G.icons.plus} Deposit</button>`)}

      <div class="grid g-3-1" style="margin-bottom:14px">
        <div class="bal-hero">
          <div class="bh-top">
            <div>
              <div class="bh-label">Total account value <span class="tag green">LIVE</span></div>
              <div class="bh-value" data-live-total>${U.usd(total)}</div>
              <div class="bh-sub">Available <b>${U.usd(cu.balances.spot + cu.balances.futures)}</b> · Margin used <b>${U.usd(cu.balances.margin)}</b></div>
            </div>
            <div style="text-align:right">
              <div class="bh-label" style="justify-content:flex-end">Today's PnL</div>
              <div class="mono ${today >= 0 ? 'up' : 'down'}" style="font-size:20px;font-weight:700">${today >= 0 ? '+' : ''}${U.usd(today)}</div>
              <div class="bh-sub">ROI <b class="${cu.pnl.roi >= 0 ? 'up' : 'down'}">${U.pct(cu.pnl.roi)}</b></div>
            </div>
          </div>
          <div class="bh-actions">
            <button class="btn btn-gold btn-sm" onclick="GPT.go('futures')">Trade now</button>
            <button class="btn btn-ghost btn-sm" onclick="GPT.openDeposit()">Deposit</button>
            <button class="btn btn-ghost btn-sm" onclick="GPT.openWithdraw()">Withdraw</button>
            <button class="btn btn-ghost btn-sm" onclick="GPT.openTransfer()">Transfer</button>
            <button class="btn btn-ghost btn-sm" onclick="GPT.openSwap()">Swap</button>
          </div>
          <div class="bh-mini">
            <div class="m"><span>Wallet balance</span><b data-live-wallet>${U.usd(cu.balances.spot + cu.balances.funding)}</b></div>
            <div class="m"><span>Margin balance</span><b>${U.usd(cu.balances.margin)}</b></div>
            <div class="m"><span>Unrealized PnL</span><b class="${posPnl >= 0 ? 'up' : 'down'}" data-live-upnl>${posPnl >= 0 ? '+' : ''}${U.usd(posPnl)}</b></div>
          </div>
        </div>

        <div class="card">
          <div class="card-head"><h3>Asset allocation</h3><span class="sub">6 wallets</span></div>
          <div class="donut-wrap">
            <div class="donut" style="background:conic-gradient(var(--gold) 0 ${pctOf(cu.balances.spot, total)}%,var(--teal) ${pctOf(cu.balances.spot, total)}% ${pctOf(cu.balances.spot + cu.balances.futures, total)}%,var(--blue) ${pctOf(cu.balances.spot + cu.balances.futures, total)}% ${pctOf(cu.balances.spot + cu.balances.futures + cu.balances.margin, total)}%,var(--purple) ${pctOf(cu.balances.spot + cu.balances.futures + cu.balances.margin, total)}% 92%,#2a3852 92% 100%)">
              <div class="dn-center"><div><b>${U.compact(total)}</b><span>Total</span></div></div>
            </div>
            <div class="legend">
              <div class="lg"><i style="background:var(--gold)"></i>Spot <b>${U.usd(cu.balances.spot, 0)}</b></div>
              <div class="lg"><i style="background:var(--teal)"></i>Futures <b>${U.usd(cu.balances.futures, 0)}</b></div>
              <div class="lg"><i style="background:var(--blue)"></i>Margin <b>${U.usd(cu.balances.margin, 0)}</b></div>
              <div class="lg"><i style="background:var(--purple)"></i>Earn <b>${U.usd(cu.balances.earn, 0)}</b></div>
              <div class="lg"><i style="background:#2a3852"></i>Funding / P2P <b>${U.usd(cu.balances.funding + cu.balances.p2p, 0)}</b></div>
            </div>
          </div>
          <div style="border-top:1px solid #16223a;margin-top:14px;padding-top:12px">
            <div class="kv"><span>Realized PnL</span><b class="${cu.pnl.realized >= 0 ? 'up' : 'down'}">${U.usd(cu.pnl.realized)}</b></div>
            <div class="kv"><span>Account tier</span><b>${total > 20000 ? 'Platinum' : total > 5000 ? 'Gold' : 'Standard'}</b></div>
          </div>
        </div>
      </div>

      <div class="grid g4" style="margin-bottom:14px">
        ${statCard('Available balance', U.usd(cu.balances.spot + cu.balances.futures), 'Ready to trade', 'wallet', 'gold')}
        ${statCard('Unrealized PnL', (posPnl >= 0 ? '+' : '') + U.usd(posPnl), `${(cu.positions || []).length} open positions`, 'trend', posPnl >= 0 ? 'green' : 'red')}
        ${statCard('Realized PnL', U.usd(cu.pnl.realized), 'Closed positions', 'check', 'green')}
        ${statCard('ROI', U.pct(cu.pnl.roi), 'Since account opening', 'chart', 'blue')}
      </div>

      <div class="grid g-2-1" style="margin-bottom:14px">
        <div class="card">
          <div class="card-head"><h3>Open positions</h3><button class="btn btn-ghost btn-xs" onclick="GPT.go('futures')">Open terminal</button></div>
          <div class="table-wrap"><table>
            <thead><tr><th>Pair</th><th class="num">Size</th><th class="num">Entry</th><th class="num">Mark</th><th class="num">PnL</th><th></th></tr></thead>
            <tbody>${posRows || `<tr><td colspan="6"><div class="empty"><span class="ei">📉</span>No open positions. Open the terminal to place your first trade.</div></td></tr>`}</tbody>
          </table></div>
        </div>
        <div class="card">
          <div class="card-head"><h3>Auto-Robot</h3><span class="tag ${cu.bot.active ? 'green' : 'grey'}">${cu.bot.active ? 'RUNNING' : 'IDLE'}</span></div>
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px">
            <div style="width:42px;height:42px;border-radius:12px;display:grid;place-items:center;background:rgba(45,212,191,.12);border:1px solid rgba(45,212,191,.3);color:#2dd4bf">${G.icons.bot}</div>
            <div><b style="font-size:12.5px">${cu.bot.strategy}</b><div class="muted" style="font-size:10.5px">Executes every ${cu.bot.interval}s on ${cu.bot.symbol}/USDT</div></div>
          </div>
          <div class="kv"><span>Execution cycles</span><b>${cu.bot.trades}</b></div>
          <div class="kv"><span>Win rate</span><b>${cu.bot.trades ? Math.round(cu.bot.wins / cu.bot.trades * 100) : 0}%</b></div>
          <div class="kv"><span>Last signal</span><b class="${cu.bot.lastSide === 'BUY' ? 'up' : cu.bot.lastSide === 'SELL' ? 'down' : ''}">${cu.bot.lastSide || '—'}</b></div>
          <button class="btn ${cu.bot.active ? 'btn-ghost' : 'btn-green'} btn-block btn-sm" style="margin-top:12px" onclick="GPT.go('bots')">${cu.bot.active ? 'Manage robot' : 'Activate robot'}</button>
        </div>
      </div>

      <div class="grid g-2-1">
        <div class="card">
          <div class="card-head"><h3>Market watch</h3><button class="btn btn-ghost btn-xs" onclick="GPT.go('markets')">All markets</button></div>
          <div class="table-wrap"><table>
            <thead><tr><th>Asset</th><th class="num">Price</th><th class="num">24h</th><th>Trend</th></tr></thead>
            <tbody>${marketsMini}</tbody>
          </table></div>
        </div>
        <div class="card">
          <div class="card-head"><h3>Recent activity</h3><button class="btn btn-ghost btn-xs" onclick="GPT.go('history')">History</button></div>
          <div class="table-wrap"><table><tbody>${recent || '<tr><td class="empty">No activity yet</td></tr>'}</tbody></table></div>
          <div class="risk-note" style="margin-top:12px"><b>Risk notice:</b> Leverage magnifies both profits and losses. Automated strategies do not guarantee returns.</div>
        </div>
      </div>`;
  }

  function pctOf(v, total) { return total ? Math.max(0, Math.min(100, (v / total) * 100)) : 0; }
  function statCard(label, value, foot, icon, tone) {
    return `<div class="card stat"><div class="st-icon">${G.icons[icon]}</div>
      <div class="st-label">${label}</div>
      <div class="st-value ${tone === 'green' ? 'up' : tone === 'red' ? 'down' : tone === 'gold' ? 'gold' : ''}">${value}</div>
      <div class="st-foot">${foot}</div></div>`;
  }

  /* =========================================================
     MARKETS
     ========================================================= */
  function viewMarkets(cu) {
    const cats = ['All', 'Major', 'Smart Contract', 'Payment', 'Stablecoin', 'Project Coin', 'Stock', 'Commodity', 'Forex'];
    const nets = ['ETH', 'SOL', 'BNB', 'XRP'];
    const list = G.coins.filter(c => {
      const q = UI.search.toLowerCase();
      const okQ = !q || c.name.toLowerCase().includes(q) || c.sym.toLowerCase().includes(q) || c.net.toLowerCase().includes(q);
      const okC = UI.marketCat === 'All' || c.cat === UI.marketCat;
      return okQ && okC;
    });
    const rows = list.map(c => `<tr onclick="GPT.openAsset('${c.sym}')" style="cursor:pointer">
      <td><div class="coin-cell">${coinIcon(c.sym)}<div><div class="cc-name">${c.name}</div><div class="cc-sub">${c.sym} · ${c.cat}</div></div></div></td>
      <td class="num" data-live-price="${c.sym}">${U.price(c.price)}</td>
      <td class="num" data-live-chg="${c.sym}">${chgTag(c.chg)}</td>
      <td class="num">${U.compact(c.vol)}</td>
      <td class="num">${c.mcap ? U.compact(c.mcap) : '—'}</td>
      <td>${G.sparkSVG(c.hist, c.chg >= 0)}</td>
      <td><button class="btn btn-ghost btn-xs" onclick="event.stopPropagation();GPT.tradeSymbol('${c.sym}')">Trade</button></td>
    </tr>`).join('');

    $('#view').innerHTML = `
      ${pageHead('Markets', 'Search assets by name, ticker or blockchain network across 26 live markets.', `<button class="btn btn-ghost" onclick="GPT.go('futures')">${G.icons.candles} Advanced terminal</button>`)}
      <div class="card" style="margin-bottom:14px">
        <div class="market-toolbar">
          <div class="search-big">
            ${G.icons.search}
            <input id="marketSearch" placeholder="Search coin name, ticker symbol, network or contract…" value="${U.esc(UI.search)}">
          </div>
          <span class="tag blue">Found: <b id="foundCount">${list.length}</b></span>
          <span class="tag green"><span class="pulse-dot" style="width:6px;height:6px"></span> Network live</span>
        </div>
        <div class="net-tiles">
          ${nets.map(s => { const c = G.coinMap[s]; return `<div class="net-tile" onclick="GPT.tradeSymbol('${s}')">${coinIcon(s)}<div><b>${c.name}</b><span>${c.net}</span></div><span class="nt-chg ${c.chg >= 0 ? 'up' : 'down'}">${U.pct(c.chg)}</span></div>`; }).join('')}
          <div class="net-tile" onclick="GPT.tradeSymbol('PGC')" style="border-color:rgba(242,193,78,.35);background:rgba(242,193,78,.05)">${coinIcon('PGC')}<div><b>Pilgrim Coin</b><span>Project coin</span></div><span class="nt-chg up">${U.pct(G.coinMap.PGC.chg)}</span></div>
        </div>
        <div class="market-toolbar">
          ${cats.map(c => `<button class="chip ${UI.marketCat === c ? 'active' : ''}" onclick="GPT.setCat('${c}')">${c}</button>`).join('')}
        </div>
        <div class="table-wrap"><table>
          <thead><tr><th>Asset</th><th class="num">Last price</th><th class="num">24h change</th><th class="num">24h volume</th><th class="num">Market cap</th><th>7d trend</th><th></th></tr></thead>
          <tbody id="marketRows">${rows || `<tr><td colspan="7"><div class="empty"><span class="ei">🔍</span>No assets match your search.</div></td></tr>`}</tbody>
        </table></div>
      </div>
      <div class="grid g3">
        <div class="card"><div class="card-head"><h3>${coinIcon('PGC', 22)} Pilgrim Coin</h3><span class="tag gold">PROJECT</span></div>
          <div class="mono" style="font-size:22px;font-weight:700" data-live-price="PGC">${U.price(G.coinMap.PGC.price)}</div>
          <div style="margin:4px 0 10px" data-live-chg="PGC">${chgTag(G.coinMap.PGC.chg)}</div>
          <div class="kv"><span>Network</span><b>Global Pilgrim</b></div>
          <div class="kv"><span>Contract</span><b style="font-size:10px">0xPGC7f…a91c</b></div>
          <button class="btn btn-gold btn-block btn-sm" style="margin-top:10px" onclick="GPT.tradeSymbol('PGC')">Trade PGC</button>
        </div>
        <div class="card"><div class="card-head"><h3>Market pulse</h3><span class="sub">24h</span></div>
          <div class="kv"><span>Advancing</span><b class="up">${G.coins.filter(c => c.chg > 0).length}</b></div>
          <div class="kv"><span>Declining</span><b class="down">${G.coins.filter(c => c.chg < 0).length}</b></div>
          <div class="kv"><span>Top gainer</span><b class="up">${[...G.coins].sort((a, b) => b.chg - a.chg)[0].sym}</b></div>
          <div class="kv"><span>Top loser</span><b class="down">${[...G.coins].sort((a, b) => a.chg - b.chg)[0].sym}</b></div>
          <div class="kv"><span>Feed status</span><b class="up">Streaming</b></div>
        </div>
        <div class="card"><div class="card-head"><h3>Asset coverage</h3></div>
          <div class="kv"><span>Cryptocurrencies</span><b>18</b></div>
          <div class="kv"><span>Stocks</span><b>4</b></div>
          <div class="kv"><span>Commodities</span><b>1</b></div>
          <div class="kv"><span>Forex pairs</span><b>3</b></div>
          <div class="risk-note" style="margin-top:10px">Prices are simulated for demonstration and are not executable quotes.</div>
        </div>
      </div>`;

    const inp = $('#marketSearch');
    if (inp) inp.addEventListener('input', e => {
      UI.search = e.target.value;
      const q = UI.search.toLowerCase();
      const filtered = G.coins.filter(c => (!q || c.name.toLowerCase().includes(q) || c.sym.toLowerCase().includes(q) || c.net.toLowerCase().includes(q)) && (UI.marketCat === 'All' || c.cat === UI.marketCat));
      $('#foundCount').textContent = filtered.length;
      $('#marketRows').innerHTML = filtered.map(c => `<tr onclick="GPT.openAsset('${c.sym}')" style="cursor:pointer">
        <td><div class="coin-cell">${coinIcon(c.sym)}<div><div class="cc-name">${c.name}</div><div class="cc-sub">${c.sym} · ${c.cat}</div></div></div></td>
        <td class="num" data-live-price="${c.sym}">${U.price(c.price)}</td>
        <td class="num" data-live-chg="${c.sym}">${chgTag(c.chg)}</td>
        <td class="num">${U.compact(c.vol)}</td><td class="num">${c.mcap ? U.compact(c.mcap) : '—'}</td>
        <td>${G.sparkSVG(c.hist, c.chg >= 0)}</td>
        <td><button class="btn btn-ghost btn-xs" onclick="event.stopPropagation();GPT.tradeSymbol('${c.sym}')">Trade</button></td></tr>`).join('') || `<tr><td colspan="7"><div class="empty"><span class="ei">🔍</span>No assets match your search.</div></td></tr>`;
    });
  }
  G.setCat = function (c) { UI.marketCat = c; route(); };

  G.tradeSymbol = function (sym) {
    UI.sym = sym; G.closeModal();
    if (G.session.role === 'admin') return;
    G.go('futures');
  };

  G.openAsset = function (sym) {
    const c = G.coinMap[sym];
    const cu = G.session.role === 'customer' ? G.customer(G.session.id) : null;
    G.modal(`${coinIcon(sym, 30)} <span style="margin-left:8px">${c.name} (${c.sym})</span>`, `
      <div style="display:flex;align-items:flex-end;justify-content:space-between;margin-bottom:14px">
        <div><div class="mono" style="font-size:28px;font-weight:700">${U.price(c.price)}</div><div style="margin-top:4px">${chgTag(c.chg)} <span class="muted" style="font-size:11px">24h</span></div></div>
        <div style="text-align:right;font-size:11px;color:#7f8da6">${c.cat}<br><span class="tag grey">${c.net}</span></div>
      </div>
      <div class="grid g2" style="gap:8px;margin-bottom:12px">
        <div class="card pad-sm"><div class="muted" style="font-size:10px">24h high</div><b class="mono">${U.price(c.price * 1.031)}</b></div>
        <div class="card pad-sm"><div class="muted" style="font-size:10px">24h low</div><b class="mono">${U.price(c.price * 0.972)}</b></div>
        <div class="card pad-sm"><div class="muted" style="font-size:10px">24h volume</div><b class="mono">${U.compact(c.vol)}</b></div>
        <div class="card pad-sm"><div class="muted" style="font-size:10px">Market cap</div><b class="mono">${c.mcap ? U.compact(c.mcap) : '—'}</b></div>
      </div>
      <div class="kv"><span>Blockchain network</span><b>${c.net}</b></div>
      <div class="kv"><span>Contract address</span><b style="font-size:10px">0x${U.hash(c.sym).toString(16)}a91c…7f</b></div>
      <div class="kv"><span>Explorer</span><b class="gold" style="font-size:10.5px">View on explorer ↗</b></div>
      ${cu ? `<div class="kv"><span>Your wallet balance</span><b>${U.usd(cu.balances.spot)}</b></div>` : ''}
      <div class="risk-note" style="margin-top:12px">Market data is simulated. Always verify contract addresses before transferring assets.</div>`,
      `<button class="btn btn-ghost" onclick="GPT.closeModal()">Close</button>
       ${cu ? `<button class="btn btn-ghost" onclick="GPT.openDeposit('${c.sym}')">Deposit</button>` : ''}
       <button class="btn btn-gold" onclick="GPT.tradeSymbol('${c.sym}')">Open trade</button>`);
  };

  /* =========================================================
     TRADING TERMINAL
     ========================================================= */
  function viewTerminal(cu, mode) {
    UI.mode = mode;
    const c = G.coinMap[UI.sym];
    const walletKey = mode === 'spot' ? 'spot' : mode === 'futures' ? 'futures' : 'margin';
    const avail = cu.balances[walletKey];
    const tfs = Object.keys(G.TF);
    const inds = ['EMA', 'SMA', 'BOLL', 'VWAP', 'RSI', 'MACD', 'Stoch', 'ATR'];
    const pos = (cu.positions || []).filter(p => p.mode === mode);

    $('#view').innerHTML = `
      ${pageHead(mode === 'spot' ? 'Spot Trading' : mode === 'futures' ? 'Futures Trading' : 'Margin Trading',
        mode === 'spot' ? 'Buy and sell digital assets for immediate settlement.' : mode === 'futures' ? 'Perpetual contracts with leverage. Liquidation applies.' : 'Borrow against collateral and trade with margin.',
        `<div class="seg" style="width:auto"><button class="${mode === 'spot' ? 'active' : ''}" onclick="GPT.go('spot')">Spot</button><button class="${mode === 'futures' ? 'active' : ''}" onclick="GPT.go('futures')">Futures</button><button class="${mode === 'margin' ? 'active' : ''}" onclick="GPT.go('margin')">Margin</button></div>`)}

      <div class="term-grid">
        <div class="term-main">
          <div class="card pad-sm">
            <div class="term-head">
              <div class="term-pair">
                ${coinIcon(UI.sym, 34)}
                <div><h2>${UI.sym}/USDT <span style="font-size:10px;color:#7f8da6">▾</span></h2><div class="tp-sub">${c.name} · ${mode === 'futures' ? 'Perpetual' : mode === 'margin' ? 'Cross Margin' : 'Spot'}</div></div>
              </div>
              <div>
                <div class="term-price" data-live-price="${UI.sym}">${U.price(c.price)}</div>
                <div class="term-chg" data-live-chg="${UI.sym}">${chgTag(c.chg)}</div>
              </div>
              <div class="term-stats">
                <div class="ts"><span>24h high</span><b>${U.price(c.price * 1.031)}</b></div>
                <div class="ts"><span>24h low</span><b>${U.price(c.price * 0.972)}</b></div>
                <div class="ts"><span>24h volume</span><b>${U.compact(c.vol)}</b></div>
                <div class="ts"><span>Bid</span><b class="up">${U.price(c.price * 0.9997)}</b></div>
                <div class="ts"><span>Ask</span><b class="down">${U.price(c.price * 1.0003)}</b></div>
                <div class="ts"><span>Spread</span><b>0.06%</b></div>
              </div>
            </div>
            <div class="tf-row" style="margin-top:12px">
              ${tfs.map(tf => `<button class="tf ${UI.tf === tf ? 'active' : ''}" data-tf="${tf}">${tf}</button>`).join('')}
              <span style="margin-left:auto;font-size:10px;color:#5d6a80;display:flex;align-items:center;gap:5px"><span class="pulse-dot" style="width:6px;height:6px"></span> Live feed</span>
            </div>
            <div class="chart-shell" style="margin-top:8px">
              <canvas id="chart"></canvas>
              <div class="chart-tools">
                <button class="ctool active" title="Candlesticks">${G.icons.candles}</button>
                <button class="ctool" title="Indicators" onclick="document.getElementById('indBar').scrollIntoView({behavior:'smooth'})">${G.icons.chart}</button>
                <button class="ctool" title="Reset zoom" onclick="GPT.resetChart()">${G.icons.grid}</button>
              </div>
              <div class="chart-legend" id="chartLegend">
                <span><i style="background:#f2c14e"></i>EMA 9</span>
                <span><i style="background:#4f8cff"></i>EMA 21</span>
                <span style="color:#5d6a80">Vol</span>
              </div>
              <div class="chart-tip" id="chartTip"></div>
            </div>
            <div class="ind-bar" id="indBar">
              ${inds.map(i => `<button class="ind ${['EMA'].includes(i) ? 'active' : ''}" data-ind="${i}">${i}</button>`).join('')}
              <span style="margin-left:auto;font-size:9.5px;color:#5d6a80;padding:3px 4px">Scroll to zoom · drag to pan</span>
            </div>
          </div>

          <div class="card pad-sm">
            <div class="card-head"><h3>Open positions</h3><span class="sub">${mode.toUpperCase()} · ${pos.length} active</span></div>
            <div class="table-wrap"><table>
              <thead><tr><th>Pair</th><th>Side</th><th class="num">Size</th><th class="num">Entry</th><th class="num">Mark</th><th class="num">Liq.</th><th class="num">PnL</th><th></th></tr></thead>
              <tbody>${pos.length ? pos.map(p => {
                const liq = p.side === 'LONG' ? p.entry * (1 - 0.9 / p.lev) : p.entry * (1 + 0.9 / p.lev);
                return `<tr>
                  <td><div class="coin-cell">${coinIcon(p.sym, 24)}<b>${p.sym}</b></div></td>
                  <td><span class="tag ${p.side === 'LONG' ? 'green' : 'red'}">${p.side} ${p.lev}×</span></td>
                  <td class="num">${U.usd(p.size, 0)}</td><td class="num">${U.price(p.entry)}</td>
                  <td class="num" data-mark="${p.id}">${U.price(p.mark)}</td><td class="num down">${U.price(liq)}</td>
                  <td class="num ${p.pnl >= 0 ? 'up' : 'down'}" data-pos-pnl="${p.id}">${p.pnl >= 0 ? '+' : ''}${U.usd(p.pnl)}</td>
                  <td><button class="btn btn-ghost btn-xs" onclick="GPT.closePosition('${p.id}')">Close</button></td></tr>`;
              }).join('') : `<tr><td colspan="8"><div class="empty"><span class="ei">📊</span>No open ${mode} positions.</div></td></tr>`}</tbody>
            </table></div>
          </div>

          <div class="grid g2">
            <div class="card pad-sm"><div class="card-head"><h3>Open orders</h3></div>
              <div class="table-wrap"><table><thead><tr><th>Pair</th><th>Type</th><th class="num">Price</th><th class="num">Amount</th><th></th></tr></thead>
              <tbody>${(cu.orders || []).filter(o => o.status === 'Open').slice(0, 4).map(o => `<tr><td>${o.sym}</td><td>${o.side} ${o.type}</td><td class="num">${U.price(o.price)}</td><td class="num">${U.usd(o.amount, 0)}</td><td><button class="btn btn-ghost btn-xs" onclick="GPT.cancelOrder('${o.id}')">Cancel</button></td></tr>`).join('') || '<tr><td colspan="5" class="empty" style="padding:18px">No open orders</td></tr>'}</tbody></table></div>
            </div>
            <div class="card pad-sm"><div class="card-head"><h3>Order history</h3></div>
              <div class="table-wrap"><table><thead><tr><th>Pair</th><th>Side</th><th class="num">Amount</th><th>Status</th></tr></thead>
              <tbody>${(cu.orders || []).filter(o => o.status !== 'Open').slice(0, 4).map(o => `<tr><td>${o.sym}</td><td class="${o.side === 'Buy' ? 'up' : 'down'}">${o.side}</td><td class="num">${U.usd(o.amount, 0)}</td><td>${statusTag(o.status)}</td></tr>`).join('') || '<tr><td colspan="4" class="empty" style="padding:18px">No filled orders</td></tr>'}</tbody></table></div>
            </div>
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:12px">
          <div class="card pad-sm">
            <div class="seg"><button class="${UI.ordType === 'market' ? 'active' : ''}" data-otype="market">Market</button><button class="${UI.ordType === 'limit' ? 'active' : ''}" data-otype="limit">Limit</button><button class="${UI.ordType === 'stop' ? 'active' : ''}" data-otype="stop">Stop</button></div>
            <div class="side-toggle">
              <button class="buy ${UI.side === 'buy' ? 'active' : ''}" data-side="buy">Buy / Long</button>
              <button class="sell ${UI.side === 'sell' ? 'active' : ''}" data-side="sell">Sell / Short</button>
            </div>
            <div class="ord-row"><span>Available</span><b>${U.usd(avail)}</b></div>
            <div class="ord-row"><span>${UI.ordType === 'market' ? 'Market price' : 'Order price'}</span><b id="ordPriceLabel">${UI.ordType === 'market' ? '≈ ' + U.price(c.price) : U.price(c.price)}</b></div>
            <div class="ord-input" style="margin-bottom:8px">
              <input id="ordPrice" type="number" step="any" value="${c.price.toFixed(2)}" ${UI.ordType === 'market' ? 'disabled' : ''} placeholder="Price">
              <span>USDT</span>
            </div>
            <div class="ord-input">
              <input id="ordAmount" type="number" step="any" placeholder="Amount" value="">
              <span>USDT</span>
            </div>
            <div class="pct-row">
              <button onclick="GPT.setAmt(25)">25%</button><button onclick="GPT.setAmt(50)">50%</button>
              <button onclick="GPT.setAmt(75)">75%</button><button onclick="GPT.setAmt(100)">MAX</button>
            </div>
            ${mode !== 'spot' ? `
            <div class="ord-row"><span>Leverage</span><b id="levLabel">${UI.lev}×</b></div>
            <input class="lev-slider" type="range" min="1" max="100" value="${UI.lev}" id="levRange">
            <div class="lev-marks"><span>1×</span><span>10×</span><span>25×</span><span>50×</span><span>100×</span></div>
            <div class="ord-row" style="margin-top:10px"><span>Margin mode</span><b>${mode === 'futures' ? 'Cross' : 'Isolated'}</b></div>` : ''}
            <div class="ord-total" style="margin:10px 0"><span>Order value</span><b id="ordTotal">$0.00</b></div>
            <div class="ord-total" style="margin-bottom:10px"><span>Est. fee (0.10%)</span><b id="ordFee">$0.00</b></div>
            <button class="btn ${UI.side === 'buy' ? 'btn-green' : 'btn-red'} btn-block" id="submitOrder" onclick="GPT.placeOrder()">
              ${UI.side === 'buy' ? 'Buy / Long' : 'Sell / Short'} ${UI.sym}
            </button>
            <div style="font-size:9.5px;color:#5d6a80;margin-top:8px;line-height:1.6">Orders execute against simulated liquidity. Leverage magnifies losses; positions may be liquidated.</div>
          </div>

          <div class="card pad-sm">
            <div class="card-head"><h3>Order book</h3><span class="sub">0.1</span></div>
            <div class="ob" id="orderBook">${orderBookHTML(c)}</div>
          </div>
          <div class="card pad-sm">
            <div class="card-head"><h3>Recent trades</h3></div>
            <div class="trades" id="recentTrades">${recentTradesHTML(c)}</div>
          </div>
        </div>
      </div>`;

    // chart
    UI.chart = new G.Chart($('#chart'));
    UI.chart.setSymbol(UI.sym, UI.tf);
    UI.chart.indicators = new Set(['EMA']);
    UI.chart.draw();

    $$('[data-tf]').forEach(b => b.onclick = () => {
      UI.tf = b.dataset.tf;
      $$('[data-tf]').forEach(x => x.classList.toggle('active', x === b));
      UI.chart.setTF(UI.tf);
    });
    $$('[data-ind]').forEach(b => b.onclick = () => {
      const name = b.dataset.ind;
      UI.chart.toggleIndicator(name);
      b.classList.toggle('active', UI.chart.indicators.has(name));
    });
    $$('[data-otype]').forEach(b => b.onclick = () => { UI.ordType = b.dataset.otype; route(); });
    $$('[data-side]').forEach(b => b.onclick = () => {
      UI.side = b.dataset.side;
      $$('[data-side]').forEach(x => x.classList.toggle('active', x === b));
      const btn = $('#submitOrder');
      btn.className = 'btn ' + (UI.side === 'buy' ? 'btn-green' : 'btn-red') + ' btn-block';
      btn.textContent = (UI.side === 'buy' ? 'Buy / Long ' : 'Sell / Short ') + UI.sym;
    });
    const amt = $('#ordAmount');
    if (amt) amt.oninput = updateOrderTotals;
    const pr = $('#ordPrice');
    if (pr) pr.oninput = updateOrderTotals;
    const lr = $('#levRange');
    if (lr) lr.oninput = () => {
      UI.lev = parseInt(lr.value, 10);
      $('#levLabel').textContent = UI.lev + '×';
      updateOrderTotals();
    };
  }

  G.resetChart = function () { if (UI.chart) { UI.chart.visible = 90; UI.chart.offset = 0; UI.chart.draw(); } };

  function updateOrderTotals() {
    const a = parseFloat($('#ordAmount')?.value) || 0;
    const p = parseFloat($('#ordPrice')?.value) || G.coinMap[UI.sym].price;
    const val = a;
    const fee = val * 0.001;
    if ($('#ordTotal')) $('#ordTotal').textContent = U.usd(val);
    if ($('#ordFee')) $('#ordFee').textContent = U.usd(fee);
  }
  G.setAmt = function (pct) {
    const cu = G.customer(G.session.id);
    const key = UI.mode === 'spot' ? 'spot' : UI.mode === 'futures' ? 'futures' : 'margin';
    const v = cu.balances[key] * (pct / 100);
    const el = $('#ordAmount'); if (el) { el.value = v.toFixed(2); updateOrderTotals(); }
  };

  function orderBookHTML(c) {
    const r = U.seeded(U.hash(c.sym + Math.floor(Date.now() / 8000)));
    let asks = '', bids = '';
    for (let i = 10; i >= 1; i--) {
      const p = c.price * (1 + i * 0.0004);
      const q = (0.2 + r() * 4).toFixed(3);
      const w = 15 + r() * 80;
      asks += `<div class="ob-row sell"><span class="bar" style="width:${w}%"></span><span class="down">${U.price(p)}</span><span>${q}</span><span>${(p * q).toFixed(1)}</span></div>`;
    }
    for (let i = 1; i <= 10; i++) {
      const p = c.price * (1 - i * 0.0004);
      const q = (0.2 + r() * 4).toFixed(3);
      const w = 15 + r() * 80;
      bids += `<div class="ob-row buy"><span class="bar" style="width:${w}%"></span><span class="up">${U.price(p)}</span><span>${q}</span><span>${(p * q).toFixed(1)}</span></div>`;
    }
    return `<div class="ob-head"><span>Price (USDT)</span><span>Amount</span><span>Total</span></div>${asks}
      <div class="ob-mid"><b class="mono ${c.chg >= 0 ? 'up' : 'down'}" data-live-price="${c.sym}">${U.price(c.price)}</b><span class="muted" style="font-size:9px">Spread 0.06%</span></div>${bids}`;
  }
  function recentTradesHTML(c) {
    const r = U.seeded(U.hash(c.sym + Math.floor(Date.now() / 5000)));
    let out = '';
    for (let i = 0; i < 14; i++) {
      const up = r() > 0.5;
      const p = c.price * (1 + (r() - 0.5) * 0.0012);
      out += `<div class="tr-row"><span class="${up ? 'up' : 'down'}">${U.price(p)}</span><span>${(0.01 + r() * 1.8).toFixed(3)}</span><span class="muted">${new Date(Date.now() - i * 4000).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span></div>`;
    }
    return out;
  }

  G.placeOrder = function () {
    const cu = G.customer(G.session.id);
    const c = G.coinMap[UI.sym];
    const amt = parseFloat($('#ordAmount')?.value) || 0;
    const key = UI.mode === 'spot' ? 'spot' : UI.mode === 'futures' ? 'futures' : 'margin';
    if (amt < 1) return G.toast('Invalid amount', 'Enter an order amount of at least $1.00', 'err');
    if (amt > cu.balances[key]) return G.toast('Insufficient balance', `Available in ${key} wallet: ${U.usd(cu.balances[key])}`, 'err');
    const lev = UI.mode === 'spot' ? 1 : UI.lev;
    const price = UI.ordType === 'market' ? c.price : (parseFloat($('#ordPrice').value) || c.price);

    cu.balances[key] -= amt;
    const pos = {
      id: U.uid('POS'), sym: UI.sym, side: UI.side === 'buy' ? 'LONG' : 'SHORT', lev,
      size: amt, entry: price, mark: c.price, margin: amt, opened: Date.now(), mode: UI.mode, wallet: key
    };
    pos.pnl = (pos.side === 'LONG' ? (pos.mark - pos.entry) / pos.entry : (pos.entry - pos.mark) / pos.entry) * pos.size * pos.lev;
    cu.positions = cu.positions || [];
    cu.positions.unshift(pos);
    cu.orders = cu.orders || [];
    cu.orders.unshift({ id: U.uid('ORD'), sym: UI.sym, side: UI.side === 'buy' ? 'Buy' : 'Sell', type: UI.ordType, price, amount: amt, status: 'Filled', ts: Date.now(), mode: UI.mode });
    cu.history = cu.history || [];
    cu.history.unshift({ id: U.uid('TR'), ts: Date.now(), sym: UI.sym, side: pos.side, amount: amt, price, mode: UI.mode });

    S.transactions.unshift({
      id: U.uid('TX'), customerId: cu.id, customerName: cu.name, type: 'Trade Open', amount: amt,
      status: 'Completed', method: `${UI.mode.toUpperCase()} · ${pos.side} ${lev}×`, ts: Date.now(),
      note: `${UI.sym}/USDT @ ${U.price(price)}`,
      entries: [
        { account: `Customer ${key} wallet · ${cu.name}`, dr: amt, cr: 0 },
        { account: 'Trading Engine Margin', dr: 0, cr: amt }
      ]
    });
    G.audit('Customer', 'Order executed', `${cu.id} · ${pos.side} ${UI.sym} ${U.usd(amt)} @ ${U.price(price)}`);
    G.save();
    G.toast('Order filled', `${pos.side} ${UI.sym} · ${U.usd(amt)} at ${U.price(price)}`);
    route();
  };

  G.closePosition = function (id) {
    const cu = G.customer(G.session.id);
    const p = (cu.positions || []).find(x => x.id === id); if (!p) return;
    const c = G.coinMap[p.sym];
    p.mark = c.price;
    const pnl = (p.side === 'LONG' ? (p.mark - p.entry) / p.entry : (p.entry - p.mark) / p.entry) * p.size * p.lev;
    const wallet = p.wallet || 'futures';
    const commission = pnl > 0 ? pnl * (S.settings.commission / 100) : 0;
    const net = pnl - commission;
    cu.balances[wallet] = Math.max(0, cu.balances[wallet] + p.size + net);
    cu.pnl.realized += net;
    cu.pnl.today += net;
    cu.pnl.unrealized = (cu.positions || []).filter(x => x.id !== id).reduce((a, x) => a + (x.pnl || 0), 0);
    cu.positions = cu.positions.filter(x => x.id !== id);

    S.transactions.unshift({
      id: U.uid('TX'), customerId: cu.id, customerName: cu.name, type: 'Trade PnL', amount: pnl,
      status: 'Completed', method: `${p.mode || 'futures'} close`, ts: Date.now(),
      note: `${p.side} ${p.sym} closed @ ${U.price(p.mark)}`,
      entries: [
        { account: 'Trading Engine PnL', dr: Math.max(pnl, 0), cr: Math.max(-pnl, 0) },
        { account: `Customer ${wallet} wallet · ${cu.name}`, dr: Math.max(-pnl, 0), cr: Math.max(pnl, 0) }
      ]
    });
    if (commission > 0) {
      S.adminLedger.commission += commission;
      S.transactions.unshift({
        id: U.uid('TX'), customerId: cu.id, customerName: cu.name, type: 'Commission', amount: commission,
        status: 'Completed', method: '10% profit commission', ts: Date.now(), note: `Commission on ${p.sym} profit`,
        entries: G.ledgerEntries('Commission', commission, cu.name)
      });
    }
    G.audit('Customer', 'Position closed', `${cu.id} · ${p.side} ${p.sym} · PnL ${U.usd(pnl)} · commission ${U.usd(commission)}`);
    G.save();
    G.toast(pnl >= 0 ? 'Position closed in profit' : 'Position closed', `PnL ${U.usd(pnl)} · commission ${U.usd(commission)}`, pnl >= 0 ? '' : 'warn');
    route();
  };

  G.cancelOrder = function (id) {
    const cu = G.customer(G.session.id);
    const o = (cu.orders || []).find(x => x.id === id); if (!o) return;
    o.status = 'Cancelled'; G.save(); G.toast('Order cancelled', `${o.side} ${o.sym}`); route();
  };

  /* =========================================================
     BOTS
     ========================================================= */
  function viewBots(cu) {
    const bot = cu.bot;
    const runtime = bot.startedAt ? Math.floor((Date.now() - bot.startedAt) / 1000) : 0;
    const hh = String(Math.floor(runtime / 3600)).padStart(2, '0');
    const mm = String(Math.floor((runtime % 3600) / 60)).padStart(2, '0');
    const ss = String(runtime % 60).padStart(2, '0');
    const strategies = [
      { n: 'Grid Trading', d: 'Places layered buy/sell orders inside a price range.', i: 'grid' },
      { n: 'DCA', d: 'Accumulates positions at fixed intervals to average entry.', i: 'layers' },
      { n: 'Momentum 6s', d: 'Reads 6-second price direction and executes instantly.', i: 'trend' },
      { n: 'RSI Strategy', d: 'Enters on oversold/overbought RSI reversals.', i: 'chart' },
      { n: 'MACD Strategy', d: 'Trades momentum crossovers on the MACD histogram.', i: 'candles' },
      { n: 'Arbitrage', d: 'Monitors price gaps across connected venues.', i: 'swap' }
    ];

    $('#view').innerHTML = `
      ${pageHead('Automated Trading Robots', 'Six-second momentum execution with live risk controls and full activity logging.',
        `<button class="btn btn-ghost" onclick="GPT.go('markets')">${G.icons.chart} Market watch</button>`)}

      <div class="bot-hero" style="margin-bottom:14px">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:14px;flex-wrap:wrap;position:relative;z-index:1">
          <div>
            <div class="bot-status"><span class="bot-orb ${bot.active ? 'on' : ''}"></span> ${bot.active ? 'ROBOT EXECUTING' : 'ROBOT STANDBY'} <span class="tag ${bot.active ? 'green' : 'grey'}">${bot.active ? 'LIVE' : 'IDLE'}</span></div>
            <h2 style="font-size:21px;margin:8px 0 4px;letter-spacing:-.4px">${bot.strategy}</h2>
            <div class="muted" style="font-size:11.5px">${bot.symbol}/USDT · executes every <b class="gold">${bot.interval} seconds</b> · ${bot.leverage}× leverage</div>
          </div>
          <div style="display:flex;gap:8px;align-items:center">
            <button class="btn ${bot.active ? 'btn-ghost' : 'btn-green'}" onclick="GPT.toggleBot()">${bot.active ? 'Stop robot' : 'Start robot'}</button>
            <button class="btn btn-red btn-sm" onclick="GPT.emergencyStop()">Emergency stop</button>
          </div>
        </div>
        <div class="bot-metrics">
          <div class="bm"><span>Execution cycles</span><b data-bot-trades>${bot.trades}</b></div>
          <div class="bm"><span>Win rate</span><b data-bot-win>${bot.trades ? Math.round(bot.wins / bot.trades * 100) : 0}%</b></div>
          <div class="bm"><span>Uptime</span><b data-bot-runtime>${hh}:${mm}:${ss}</b></div>
          <div class="bm"><span>Profit routing</span><b style="font-size:11px">Administrator</b></div>
        </div>
        <div class="notice gold" style="margin-top:14px;position:relative;z-index:1">
          ${G.icons.shield} <div><b>Profit routing disclosure.</b> Per the platform agreement, profits generated by automated execution are credited to the administrator's profit balance. Customers see execution activity and audit references only. The administrator applies a ${S.settings.commission}% commission and ${S.settings.secretary}% secretary charge to platform profits.</div>
        </div>
      </div>

      <div class="grid g-2-1" style="margin-bottom:14px">
        <div class="card">
          <div class="card-head"><h3>Robot configuration</h3><span class="sub">Changes apply to the next cycle</span></div>
          <div class="form-row">
            <div class="field"><label>Trading pair</label>
              <select class="input" id="botSym" onchange="GPT.setBotField('symbol', this.value)">
                ${G.coins.filter(c => ['BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'PGC'].includes(c.sym)).map(c => `<option value="${c.sym}" ${bot.symbol === c.sym ? 'selected' : ''}>${c.sym}/USDT — ${c.name}</option>`).join('')}
              </select></div>
            <div class="field"><label>Strategy</label>
              <select class="input" id="botStrat" onchange="GPT.setBotField('strategy', this.value)">
                ${strategies.map(s => `<option ${bot.strategy === s.n ? 'selected' : ''}>${s.n}</option>`).join('')}
              </select></div>
          </div>
          <div class="form-row">
            <div class="field"><label>Stake per cycle (USDT)</label><input class="input" type="number" id="botStake" value="${bot.stake}" onchange="GPT.setBotField('stake', parseFloat(this.value)||100)"></div>
            <div class="field"><label>Leverage</label>
              <select class="input" onchange="GPT.setBotField('leverage', parseInt(this.value))">
                ${[1, 2, 3, 5, 10, 20, 50, 100].map(l => `<option ${bot.leverage === l ? 'selected' : ''}>${l}</option>`).join('')}
              </select></div>
          </div>
          <div class="field"><label>Execution interval</label>
            <div class="ord-input" style="max-width:180px"><input value="6" disabled><span>seconds (fixed)</span></div>
          </div>
          <div class="risk-note">The robot reads six-second price direction. Upward movement triggers a buy; downward movement triggers a sell. Simulated execution only — no live exchange orders are transmitted.</div>
        </div>

        <div class="card">
          <div class="card-head"><h3>Live execution log</h3><span class="tag ${bot.active ? 'green' : 'grey'}">${bot.active ? 'STREAMING' : 'PAUSED'}</span></div>
          <div class="bot-log" id="botLog">
            ${(bot.logs || []).length ? bot.logs.map(l => `<div class="bl-row"><span class="bl-time">${new Date(l.ts).toLocaleTimeString('en-GB', { hour12: false })}</span><span class="bl-side ${l.side === 'BUY' ? 'up' : 'down'}">${l.side}</span><span class="bl-desc">${l.sym} @ ${U.price(l.price)} · ${U.pct(l.move, 3)}</span><span class="tag grey">EXEC</span></div>`).join('') : `<div class="empty"><span class="ei">🤖</span>No executions yet. Start the robot to begin.</div>`}
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-head"><h3>Strategy library</h3><span class="sub">Select a strategy to load into the robot</span></div>
        <div class="grid g3">
          ${strategies.map(s => `<div class="card pad-sm" style="background:#0a111d">
            <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">
              <div style="width:32px;height:32px;border-radius:9px;display:grid;place-items:center;background:#101a2b;border:1px solid #1b2941;color:#93a1b8">${G.icons[s.i]}</div>
              <b style="font-size:12.5px">${s.n}</b>${bot.strategy === s.n ? '<span class="tag green" style="margin-left:auto">ACTIVE</span>' : ''}
            </div>
            <div class="muted" style="font-size:11px;line-height:1.6;min-height:34px">${s.d}</div>
            <button class="btn btn-ghost btn-xs" style="margin-top:8px" onclick="GPT.setBotField('strategy','${s.n}');GPT.toast('Strategy loaded','${s.n} is now the active strategy')">Load strategy</button>
          </div>`).join('')}
        </div>
      </div>`;
  }

  G.setBotField = function (k, v) {
    const cu = G.customer(G.session.id);
    cu.bot[k] = v; G.save();
    G.toast('Robot updated', `${k}: ${v}`);
  };
  G.toggleBot = function () {
    const cu = G.customer(G.session.id);
    const bot = cu.bot;
    if (!bot.active) {
      if (cu.balances.futures < bot.stake) return G.toast('Insufficient futures balance', 'Fund your futures wallet to activate the robot.', 'err');
      bot.active = true; bot.startedAt = Date.now(); bot.lastPrice = G.coinMap[bot.symbol].price;
      G.audit('Customer', 'Robot activated', `${cu.id} · ${bot.strategy} · ${bot.symbol}`);
      G.toast('Robot activated', `${bot.strategy} is now executing every ${bot.interval}s`);
    } else {
      bot.active = false;
      G.audit('Customer', 'Robot stopped', `${cu.id} · ${bot.trades} cycles`);
      G.toast('Robot stopped', 'Automated execution has been paused.', 'warn');
    }
    G.save(); route();
  };
  G.emergencyStop = function () {
    const cu = G.customer(G.session.id);
    cu.bot.active = false; G.save();
    G.audit('Customer', 'Emergency stop', `${cu.id} · all automation halted`);
    G.toast('Emergency stop engaged', 'All automated execution halted immediately.', 'err');
    route();
  };

  /* =========================================================
     WALLET
     ========================================================= */
  function viewWallet(cu) {
    const tabs = [['spot', 'Spot'], ['futures', 'Futures'], ['margin', 'Margin'], ['funding', 'Funding'], ['earn', 'Earn'], ['p2p', 'P2P']];
    const tab = UI.walletTab;
    const bal = cu.balances[tab];
    const txs = S.transactions.filter(t => t.customerId === cu.id).slice(0, 12);

    $('#view').innerHTML = `
      ${pageHead('Wallet', 'Multi-wallet custody with deposit addresses, transfers and full transaction history.',
        `<button class="btn btn-ghost" onclick="GPT.openTransfer()">${G.icons.swap} Transfer</button>
         <button class="btn btn-ghost" onclick="GPT.openWithdraw()">${G.icons.arrowUp} Withdraw</button>
         <button class="btn btn-gold" onclick="GPT.openDeposit()">${G.icons.plus} Deposit</button>`)}

      <div class="grid g4" style="margin-bottom:14px">
        ${statCard('Total assets', U.usd(totalBalance(cu)), 'Across 6 wallets', 'wallet', 'gold')}
        ${statCard('Available', U.usd(cu.balances.spot + cu.balances.futures + cu.balances.funding), 'Withdrawable / tradable', 'check', 'green')}
        ${statCard('Frozen / margin', U.usd(cu.balances.margin), 'Allocated to margin', 'lock', 'blue')}
        ${statCard('Earn balance', U.usd(cu.balances.earn), 'Accruing rewards', 'earn', 'gold')}
      </div>

      <div class="card" style="margin-bottom:14px">
        <div class="wallet-tabs">
          ${tabs.map(([k, n]) => `<button class="chip ${tab === k ? 'active' : ''}" onclick="GPT.setWalletTab('${k}')">${n}</button>`).join('')}
        </div>
        <div class="grid g-2-1">
          <div>
            <div class="muted" style="font-size:10.5px;letter-spacing:1.2px;text-transform:uppercase">${tab} wallet balance</div>
            <div class="mono" style="font-size:32px;font-weight:750;letter-spacing:-1px;margin:4px 0">${U.usd(bal)}</div>
            <div class="muted" style="font-size:11px">≈ ${U.usd(bal * 1)} USD · ${tab === 'futures' ? 'Cross margin mode' : 'Available for withdrawal'}</div>
            <div style="display:flex;gap:8px;margin-top:16px;flex-wrap:wrap">
              <button class="btn btn-gold btn-sm" onclick="GPT.openDeposit()">Deposit</button>
              <button class="btn btn-ghost btn-sm" onclick="GPT.openWithdraw()">Withdraw</button>
              <button class="btn btn-ghost btn-sm" onclick="GPT.openTransfer()">Transfer</button>
            </div>
          </div>
          <div style="display:flex;gap:16px;align-items:center;justify-content:flex-end;flex-wrap:wrap">
            <div style="text-align:center">
              ${qrSVG(cu.id + tab)}
              <div class="muted" style="font-size:9px;margin-top:6px">Scan to deposit</div>
            </div>
            <div style="font-size:10.5px;line-height:1.9">
              <div class="muted">Deposit address (${tab === 'futures' ? 'TRC20' : 'ERC20'})</div>
              <div class="mono" style="font-size:10px;word-break:break-all;max-width:180px">0x${U.hash(cu.id + tab).toString(16)}7f9a${U.hash(cu.email).toString(16).slice(0, 8)}</div>
              <div class="muted" style="margin-top:4px">Network · <b style="color:#c6d2e4">${tab === 'futures' ? 'Tron' : 'Ethereum'}</b></div>
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-head"><h3>Transaction history</h3><button class="btn btn-ghost btn-xs" onclick="GPT.go('history')">View all</button></div>
        <div class="table-wrap"><table>
          <thead><tr><th>Reference</th><th>Type</th><th>Method</th><th class="num">Amount</th><th>Status</th><th>Date</th></tr></thead>
          <tbody>${txs.map(t => `<tr><td class="mono" style="font-size:10px">${t.id}</td><td>${t.type}</td><td class="muted">${t.method}</td>
            <td class="num ${t.type === 'Withdrawal' ? 'down' : 'up'}">${t.type === 'Withdrawal' ? '-' : '+'}${U.usd(t.amount)}</td>
            <td>${statusTag(t.status)}</td><td class="muted">${U.dt(t.ts)}</td></tr>`).join('') || '<tr><td colspan="6" class="empty">No transactions</td></tr>'}</tbody>
        </table></div>
      </div>`;
  }
  G.setWalletTab = function (t) { UI.walletTab = t; route(); };

  /* ---- deposit / withdraw / transfer / swap modals ---- */
  G.openDeposit = function (preset) {
    const cu = G.customer(G.session.id);
    const methods = S.settings.depositMethods;
    G.modal('Deposit funds', `
      <div class="notice">${G.icons.shield}<div>Every deposit creates a <b>double-entry ledger record</b> and is routed to the administrator for approval before funds are credited.</div></div>
      <div class="field" style="margin-top:14px"><label>Payment method</label>
        <select class="input" id="depMethod">${methods.map(m => `<option ${preset && m.includes(preset) ? 'selected' : ''}>${m}</option>`).join('')}</select></div>
      <div class="field"><label>Amount (USD)</label><input class="input" type="number" id="depAmount" placeholder="Minimum ${S.settings.minDeposit}.00" min="${S.settings.minDeposit}"></div>
      <div class="field"><label>Destination wallet</label>
        <select class="input" id="depWallet"><option value="spot">Spot wallet</option><option value="futures">Futures wallet</option><option value="funding">Funding wallet</option></select></div>
      <div class="field"><label>Reference / transaction hash (optional)</label><input class="input" id="depRef" placeholder="e.g. 0x… or bank reference"></div>
      <div class="risk-note">Deposits are credited after administrator confirmation. Card and bank rails are simulated in this environment.</div>`,
      `<button class="btn btn-ghost" onclick="GPT.closeModal()">Cancel</button>
       <button class="btn btn-gold" onclick="GPT.submitDeposit()">Submit deposit request</button>`);
  };
  G.submitDeposit = function () {
    const cu = G.customer(G.session.id);
    const amount = parseFloat($('#depAmount').value) || 0;
    const method = $('#depMethod').value, wallet = $('#depWallet').value, ref = $('#depRef').value;
    if (amount < S.settings.minDeposit) return G.toast('Amount too low', `Minimum deposit is ${U.usd(S.settings.minDeposit, 0)}`, 'err');
    S.transactions.unshift({
      id: U.uid('TX'), customerId: cu.id, customerName: cu.name, type: 'Deposit', amount, status: 'Pending',
      method, ts: Date.now(), note: ref || 'Awaiting administrator approval', wallet,
      entries: G.ledgerEntries('Deposit', amount, cu.name)
    });
    G.notify(cu.id, 'Deposit submitted', `Your ${U.usd(amount)} deposit via ${method} is awaiting approval.`);
    G.audit('Customer', 'Deposit requested', `${cu.id} · ${U.usd(amount)} · ${method}`);
    G.save(); G.closeModal();
    G.toast('Deposit submitted', 'The administrator has been notified for approval.', 'warn');
    route();
  };

  G.openWithdraw = function () {
    const cu = G.customer(G.session.id);
    G.modal('Request withdrawal', `
      <div class="notice gold">${G.icons.alert}<div>Withdrawals require administrator approval. You will receive an <b>SMS alert</b> once the transfer is released. Destination details cannot be edited after submission.</div></div>
      <div class="field" style="margin-top:14px"><label>Withdrawal method</label>
        <select class="input" id="wdMethod">${S.settings.withdrawMethods.map(m => `<option>${m}</option>`).join('')}</select></div>
      <div class="field"><label>Amount (USD)</label><input class="input" type="number" id="wdAmount" placeholder="Available ${U.usd(cu.balances.spot)}"></div>
      <div class="field"><label>Destination account / wallet address</label><input class="input" id="wdDest" placeholder="Bank account number or wallet address"></div>
      <div class="field"><label>Account name</label><input class="input" id="wdName" value="${U.esc(cu.name)}" readonly></div>
      <div class="risk-note">A ${S.settings.commission}% commission applies to realised profits. Withdrawal network fees are deducted by the receiving rail.</div>`,
      `<button class="btn btn-ghost" onclick="GPT.closeModal()">Cancel</button>
       <button class="btn btn-gold" onclick="GPT.submitWithdraw()">Submit withdrawal request</button>`);
  };
  G.submitWithdraw = function () {
    const cu = G.customer(G.session.id);
    const amount = parseFloat($('#wdAmount').value) || 0;
    const method = $('#wdMethod').value, dest = $('#wdDest').value.trim();
    if (amount < S.settings.minWithdraw) return G.toast('Amount too low', `Minimum withdrawal is ${U.usd(S.settings.minWithdraw, 0)}`, 'err');
    if (amount > cu.balances.spot) return G.toast('Insufficient balance', `Available: ${U.usd(cu.balances.spot)}`, 'err');
    if (!dest) return G.toast('Destination required', 'Enter a bank account or wallet address.', 'err');
    cu.balances.spot -= amount;
    S.transactions.unshift({
      id: U.uid('TX'), customerId: cu.id, customerName: cu.name, type: 'Withdrawal', amount, status: 'Pending',
      method, ts: Date.now(), note: `Destination: ${dest} · SMS alert pending`, dest,
      entries: G.ledgerEntries('Withdrawal', amount, cu.name)
    });
    G.notify(cu.id, 'Withdrawal requested', `${U.usd(amount)} via ${method} is pending administrator approval.`);
    G.audit('Customer', 'Withdrawal requested', `${cu.id} · ${U.usd(amount)} · ${method} · ${dest}`);
    G.save(); G.closeModal();
    G.toast('Withdrawal requested', 'Sent to the administrator terminal for approval.', 'warn');
    route();
  };

  G.openTransfer = function () {
    const cu = G.customer(G.session.id);
    G.modal('Internal transfer', `
      <div class="notice">${G.icons.swap}<div>Move funds instantly between your own wallets. Internal transfers are recorded as double-entry ledger movements.</div></div>
      <div class="form-row" style="margin-top:14px">
        <div class="field"><label>From</label><select class="input" id="trFrom">
          <option value="spot">Spot (${U.usd(cu.balances.spot)})</option><option value="futures">Futures (${U.usd(cu.balances.futures)})</option>
          <option value="margin">Margin (${U.usd(cu.balances.margin)})</option><option value="funding">Funding (${U.usd(cu.balances.funding)})</option></select></div>
        <div class="field"><label>To</label><select class="input" id="trTo">
          <option value="futures">Futures</option><option value="spot">Spot</option><option value="margin">Margin</option><option value="funding">Funding</option></select></div>
      </div>
      <div class="field"><label>Amount (USD)</label><input class="input" type="number" id="trAmount" placeholder="0.00"></div>`,
      `<button class="btn btn-ghost" onclick="GPT.closeModal()">Cancel</button>
       <button class="btn btn-gold" onclick="GPT.submitTransfer()">Confirm transfer</button>`);
  };
  G.submitTransfer = function () {
    const cu = G.customer(G.session.id);
    const from = $('#trFrom').value, to = $('#trTo').value, amt = parseFloat($('#trAmount').value) || 0;
    if (from === to) return G.toast('Invalid transfer', 'Choose two different wallets.', 'err');
    if (amt <= 0 || amt > cu.balances[from]) return G.toast('Insufficient balance', `Available: ${U.usd(cu.balances[from])}`, 'err');
    cu.balances[from] -= amt; cu.balances[to] += amt;
    S.transactions.unshift({
      id: U.uid('TX'), customerId: cu.id, customerName: cu.name, type: 'Transfer', amount: amt, status: 'Completed',
      method: `${from} → ${to}`, ts: Date.now(), note: 'Internal wallet transfer',
      entries: [{ account: `Customer ${from} wallet · ${cu.name}`, dr: amt, cr: 0 }, { account: `Customer ${to} wallet · ${cu.name}`, dr: 0, cr: amt }]
    });
    G.audit('Customer', 'Internal transfer', `${cu.id} · ${U.usd(amt)} · ${from} → ${to}`);
    G.save(); G.closeModal(); G.toast('Transfer complete', `${U.usd(amt)} moved to ${to} wallet.`); route();
  };

  G.openSwap = function () {
    const cu = G.customer(G.session.id);
    G.modal('Swap assets', `
      <div class="notice">${G.icons.swap}<div>Convert between supported assets at the live simulated rate. A 0.25% swap fee applies.</div></div>
      <div class="form-row" style="margin-top:14px">
        <div class="field"><label>From</label><select class="input" id="swFrom">${['USDT', 'BTC', 'ETH', 'PGC', 'SOL'].map(s => `<option>${s}</option>`).join('')}</select></div>
        <div class="field"><label>To</label><select class="input" id="swTo">${['PGC', 'BTC', 'ETH', 'USDT', 'SOL'].map(s => `<option>${s}</option>`).join('')}</select></div>
      </div>
      <div class="field"><label>Amount</label><input class="input" type="number" id="swAmount" placeholder="0.00"></div>
      <div class="risk-note">Swap rates update with the live feed and are not guaranteed between quote and execution.</div>`,
      `<button class="btn btn-ghost" onclick="GPT.closeModal()">Cancel</button>
       <button class="btn btn-gold" onclick="GPT.submitSwap()">Swap now</button>`);
  };
  G.submitSwap = function () {
    const cu = G.customer(G.session.id);
    const from = $('#swFrom').value, to = $('#swTo').value, amt = parseFloat($('#swAmount').value) || 0;
    if (from === to) return G.toast('Invalid pair', 'Choose two different assets.', 'err');
    if (amt <= 0 || amt > cu.balances.spot) return G.toast('Insufficient balance', `Spot balance: ${U.usd(cu.balances.spot)}`, 'err');
    const fee = amt * 0.0025;
    cu.balances.spot -= amt;
    const credited = amt - fee;
    cu.balances.spot += credited;
    S.transactions.unshift({
      id: U.uid('TX'), customerId: cu.id, customerName: cu.name, type: 'Swap', amount: amt, status: 'Completed',
      method: `${from} → ${to}`, ts: Date.now(), note: `Fee ${U.usd(fee)}`,
      entries: [{ account: `Customer spot wallet · ${cu.name}`, dr: fee, cr: 0 }, { account: 'Platform Swap Fee', dr: 0, cr: fee }]
    });
    G.audit('Customer', 'Asset swap', `${cu.id} · ${from} → ${to} · ${U.usd(amt)}`);
    G.save(); G.closeModal(); G.toast('Swap executed', `${from} → ${to} at live rate.`); route();
  };

  /* =========================================================
     COPY / EARN / FUNDING / P2P
     ========================================================= */
  function viewCopy(cu) {
    const traders = [
      { n: 'Tunde A.', roi: 128.4, win: 74, dd: 12.6, f: 1240, risk: 'Moderate', s: 'BTC · ETH · SOL' },
      { n: 'Grace M.', roi: 96.2, win: 68, dd: 9.4, f: 890, risk: 'Low', s: 'BTC · PGC' },
      { n: 'Samuel O.', roi: 212.7, win: 81, dd: 22.1, f: 2310, risk: 'High', s: 'Altcoins · Futures' },
      { n: 'Fatima B.', roi: 64.8, win: 71, dd: 6.2, f: 640, risk: 'Low', s: 'Majors · FX' }
    ];
    $('#view').innerHTML = `
      ${pageHead('Copy Trading', 'Follow verified strategies with transparent performance history and defined risk limits.', '')}
      <div class="notice" style="margin-bottom:14px">${G.icons.shield}<div>Copy trading uses permissioned strategy records. Past performance does not guarantee future results. Maximum drawdown is shown for every trader.</div></div>
      <div class="grid g4">
        ${traders.map(t => `<div class="card">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px">
            <div class="avatar gold">${U.initials(t.n)}</div>
            <div><b style="font-size:12.5px">${t.n}</b><div class="muted" style="font-size:10px">${t.s}</div></div>
            <span class="tag ${t.risk === 'Low' ? 'green' : t.risk === 'High' ? 'red' : 'gold'}" style="margin-left:auto">${t.risk}</span>
          </div>
          <div class="mono up" style="font-size:24px;font-weight:700">+${t.roi}%</div>
          <div class="muted" style="font-size:10px;margin-bottom:10px">Total ROI · 12 months</div>
          <div class="kv"><span>Win rate</span><b>${t.win}%</b></div>
          <div class="kv"><span>Max drawdown</span><b class="down">${t.dd}%</b></div>
          <div class="kv"><span>Followers</span><b>${U.fmt(t.f, 0)}</b></div>
          <button class="btn btn-gold btn-block btn-sm" style="margin-top:12px" onclick="GPT.copyTrader('${t.n}')">Copy trader</button>
        </div>`).join('')}
      </div>`;
  }
  G.copyTrader = function (name) {
    const cu = G.customer(G.session.id);
    G.modal('Copy ' + name, `
      <div class="notice">${G.icons.copy}<div>Allocate capital to mirror this trader. Profit sharing is ${S.settings.commission}% to the platform. You can stop copying at any time.</div></div>
      <div class="field" style="margin-top:14px"><label>Allocation (USD)</label><input class="input" type="number" id="copyAmt" placeholder="Minimum $100"></div>
      <div class="field"><label>Maximum investment limit</label><input class="input" type="number" id="copyMax" placeholder="e.g. 5000"></div>
      <div class="risk-note">Copy trading carries the same market risk as manual trading. Drawdown can exceed expectations.</div>`,
      `<button class="btn btn-ghost" onclick="GPT.closeModal()">Cancel</button>
       <button class="btn btn-gold" onclick="GPT.submitCopy('${name}')">Start copying</button>`);
  };
  G.submitCopy = function (name) {
    const cu = G.customer(G.session.id);
    const amt = parseFloat($('#copyAmt').value) || 0;
    if (amt < 100) return G.toast('Amount too low', 'Minimum copy allocation is $100.', 'err');
    if (amt > cu.balances.spot) return G.toast('Insufficient balance', 'Fund your spot wallet first.', 'err');
    cu.balances.spot -= amt;
    S.transactions.unshift({
      id: U.uid('TX'), customerId: cu.id, customerName: cu.name, type: 'Copy Allocation', amount: amt, status: 'Completed',
      method: 'Copy Trading · ' + name, ts: Date.now(), note: 'Allocated to copy strategy',
      entries: [{ account: `Customer spot wallet · ${cu.name}`, dr: amt, cr: 0 }, { account: 'Copy Trading Pool', dr: 0, cr: amt }]
    });
    G.audit('Customer', 'Copy trading started', `${cu.id} · ${name} · ${U.usd(amt)}`);
    G.save(); G.closeModal(); G.toast('Copy trading active', `Following ${name} with ${U.usd(amt)}.`); route();
  };

  function viewEarn(cu) {
    const products = [
      { n: 'Flexible Savings', a: '5.20%', t: 'Flexible', min: 50, risk: 'Low' },
      { n: 'Fixed 30-Day', a: '8.40%', t: '30 days', min: 500, risk: 'Low' },
      { n: 'Fixed 90-Day', a: '11.60%', t: '90 days', min: 1000, risk: 'Medium' },
      { n: 'PGC Staking', a: '14.80%', t: '60 days', min: 250, risk: 'Medium' },
      { n: 'BTC Yield', a: '3.90%', t: 'Flexible', min: 100, risk: 'Low' },
      { n: 'USDT Vault', a: '7.10%', t: 'Flexible', min: 100, risk: 'Low' }
    ];
    $('#view').innerHTML = `
      ${pageHead('Earn & Investment', 'Flexible savings, fixed-term products and staking with transparent reward accrual.', '')}
      <div class="grid g4" style="margin-bottom:14px">
        ${statCard('Earn balance', U.usd(cu.balances.earn), 'Active subscriptions', 'earn', 'gold')}
        ${statCard('Accrued rewards', U.usd(cu.balances.earn * 0.042), 'This period', 'trend', 'green')}
        ${statCard('Average APR', '8.5%', 'Across products', 'chart', 'blue')}
        ${statCard('Products available', '6', 'Flexible & fixed', 'layers', 'gold')}
      </div>
      <div class="grid g3">
        ${products.map(p => `<div class="card">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:10px">
            <div><b style="font-size:13px">${p.n}</b><div class="muted" style="font-size:10.5px">${p.t} · Min ${U.usd(p.min, 0)}</div></div>
            <span class="tag ${p.risk === 'Low' ? 'green' : 'gold'}">${p.risk}</span>
          </div>
          <div class="mono up" style="font-size:26px;font-weight:700">${p.a}</div>
          <div class="muted" style="font-size:10px;margin-bottom:12px">Estimated annual percentage rate</div>
          <div class="progress" style="margin-bottom:12px"><i style="width:${parseFloat(p.a) * 5}%"></i></div>
          <button class="btn btn-ghost btn-block btn-sm" onclick="GPT.subscribeEarn('${p.n}','${p.a}')">Subscribe</button>
        </div>`).join('')}
      </div>
      <div class="risk-note" style="margin-top:14px"><b>Risk disclosure:</b> Yield products are subject to custody and counterparty risk. Rates are variable unless fixed-term. This environment is a demonstration.</div>`;
  }
  G.subscribeEarn = function (name, apr) {
    const cu = G.customer(G.session.id);
    G.modal('Subscribe · ' + name, `
      <div class="notice">${G.icons.earn}<div>Estimated APR <b>${apr}</b>. Rewards accrue daily and are credited to your Earn wallet.</div></div>
      <div class="field" style="margin-top:14px"><label>Amount (USD)</label><input class="input" type="number" id="earnAmt" placeholder="0.00"></div>
      <div class="risk-note">Early redemption of fixed-term products may forfeit accrued rewards.</div>`,
      `<button class="btn btn-ghost" onclick="GPT.closeModal()">Cancel</button>
       <button class="btn btn-gold" onclick="GPT.submitEarn('${name}')">Confirm subscription</button>`);
  };
  G.submitEarn = function (name) {
    const cu = G.customer(G.session.id);
    const amt = parseFloat($('#earnAmt').value) || 0;
    if (amt <= 0 || amt > cu.balances.spot) return G.toast('Insufficient balance', `Available: ${U.usd(cu.balances.spot)}`, 'err');
    cu.balances.spot -= amt; cu.balances.earn += amt;
    S.transactions.unshift({
      id: U.uid('TX'), customerId: cu.id, customerName: cu.name, type: 'Earn Subscription', amount: amt, status: 'Completed',
      method: name, ts: Date.now(), note: 'Subscribed to yield product',
      entries: [{ account: `Customer spot wallet · ${cu.name}`, dr: amt, cr: 0 }, { account: `Earn product · ${name}`, dr: 0, cr: amt }]
    });
    G.audit('Customer', 'Earn subscription', `${cu.id} · ${name} · ${U.usd(amt)}`);
    G.save(); G.closeModal(); G.toast('Subscription active', `${U.usd(amt)} allocated to ${name}.`); route();
  };

  function viewFunding(cu) {
    const rates = ['BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'PGC'].map((s, i) => ({ s, r: (0.001 + i * 0.0037) * (i % 2 ? -1 : 1), next: 8 - (new Date().getUTCHours() % 8) }));
    $('#view').innerHTML = `
      ${pageHead('Funding', 'Perpetual funding rates, countdowns and funding wallet management.', `<button class="btn btn-ghost" onclick="GPT.openTransfer()">Transfer to futures</button>`)}
      <div class="grid g4" style="margin-bottom:14px">
        ${statCard('Funding wallet', U.usd(cu.balances.funding), 'Available for transfers', 'funding', 'gold')}
        ${statCard('Next funding', `${rates[0].next}h`, 'Countdown to settlement', 'clock', 'blue')}
        ${statCard('Highest rate', '0.0193%', 'PGC/USDT', 'trend', 'green')}
        ${statCard('Open interest', '$4.82B', 'Platform-wide', 'chart', 'gold')}
      </div>
      <div class="card">
        <div class="card-head"><h3>Funding rates</h3><span class="sub">8-hour interval</span></div>
        <div class="table-wrap"><table>
          <thead><tr><th>Contract</th><th class="num">Funding rate</th><th class="num">Annualised</th><th class="num">Next settlement</th><th class="num">Open interest</th></tr></thead>
          <tbody>${rates.map(r => `<tr><td><div class="coin-cell">${coinIcon(r.s, 24)}<b>${r.s}/USDT</b></div></td>
            <td class="num ${r.r >= 0 ? 'up' : 'down'}">${r.r >= 0 ? '+' : ''}${r.r.toFixed(4)}%</td>
            <td class="num">${(r.r * 3 * 365).toFixed(1)}%</td><td class="num">${r.next}h 00m</td><td class="num">${U.compact(1.2e9 / (r.r * 100 + 2))}</td></tr>`).join('')}</tbody>
        </table></div>
      </div>`;
  }

  function viewP2P(cu) {
    const ads = [
      { n: 'PilgrimMerchant', t: 'Buy', p: 1.0, lim: '100 – 5,000', pay: 'Bank Transfer', rate: 99.2, orders: 1840 },
      { n: 'LagosLiquidity', t: 'Sell', p: 1.004, lim: '50 – 2,500', pay: 'Bank Transfer', rate: 98.4, orders: 920 },
      { n: 'SatelliteOTC', t: 'Buy', p: 0.998, lim: '200 – 20,000', pay: 'USDT / Bank', rate: 99.8, orders: 3410 },
      { n: 'PGC Desk', t: 'Sell', p: 12.52, lim: '100 – 10,000', pay: 'PGC Wallet', rate: 97.9, orders: 410 }
    ];
    $('#view').innerHTML = `
      ${pageHead('P2P Trading', 'Peer-to-peer marketplace with escrow-protected orders and verified merchants.', '')}
      <div class="notice" style="margin-bottom:14px">${G.icons.lock}<div>Escrow holds seller assets until payment confirmation. Disputes are reviewed by the administrator with full audit trail.</div></div>
      <div class="card">
        <div class="card-head"><h3>Merchant advertisements</h3><span class="tag green">4 online</span></div>
        <div class="table-wrap"><table>
          <thead><tr><th>Merchant</th><th>Side</th><th class="num">Price</th><th>Limits (USD)</th><th>Payment</th><th class="num">Completion</th><th></th></tr></thead>
          <tbody>${ads.map(a => `<tr>
            <td><div class="coin-cell"><div class="avatar" style="width:26px;height:26px;font-size:9px">${U.initials(a.n)}</div><div><div class="cc-name">${a.n}</div><div class="cc-sub">${U.fmt(a.orders, 0)} orders</div></div></div></td>
            <td><span class="tag ${a.t === 'Buy' ? 'green' : 'red'}">${a.t}</span></td>
            <td class="num">${a.p.toFixed(3)}</td><td class="muted">${a.lim}</td><td class="muted">${a.pay}</td>
            <td class="num up">${a.rate}%</td>
            <td><button class="btn btn-ghost btn-xs" onclick="GPT.p2pOrder('${a.n}','${a.t}')">Trade</button></td></tr>`).join('')}</tbody>
        </table></div>
      </div>`;
  }
  G.p2pOrder = function (name, side) {
    G.modal(`${side} via ${name}`, `
      <div class="notice">${G.icons.lock}<div>Funds are held in escrow. Release occurs only after payment confirmation. Never release before verifying your bank alert.</div></div>
      <div class="field" style="margin-top:14px"><label>Amount (USD)</label><input class="input" type="number" id="p2pAmt" placeholder="0.00"></div>
      <div class="field"><label>Payment method</label><select class="input"><option>Bank Transfer</option><option>USDT</option><option>PGC Wallet</option></select></div>
      <div class="risk-note">P2P trades are between users. The platform provides escrow and dispute resolution only.</div>`,
      `<button class="btn btn-ghost" onclick="GPT.closeModal()">Cancel</button>
       <button class="btn btn-gold" onclick="GPT.submitP2P('${name}','${side}')">Create escrow order</button>`);
  };
  G.submitP2P = function (name, side) {
    const cu = G.customer(G.session.id);
    const amt = parseFloat($('#p2pAmt').value) || 0;
    if (amt <= 0) return G.toast('Invalid amount', 'Enter an order amount.', 'err');
    S.transactions.unshift({
      id: U.uid('TX'), customerId: cu.id, customerName: cu.name, type: 'P2P Order', amount: amt, status: 'Processing',
      method: `${side} · ${name}`, ts: Date.now(), note: 'Escrow order created',
      entries: [{ account: `Customer spot wallet · ${cu.name}`, dr: amt, cr: 0 }, { account: 'P2P Escrow', dr: 0, cr: amt }]
    });
    G.audit('Customer', 'P2P order created', `${cu.id} · ${side} · ${name} · ${U.usd(amt)}`);
    G.save(); G.closeModal(); G.toast('Escrow order created', 'Awaiting counterparty payment confirmation.'); route();
  };

  /* =========================================================
     HISTORY / NOTIFICATIONS / PROFILE / SECURITY / HELP
     ========================================================= */
  function viewHistory(cu) {
    const tabs = ['all', 'Deposit', 'Withdrawal', 'Trade PnL', 'Robot Profit', 'Transfer'];
    let txs = S.transactions.filter(t => t.customerId === cu.id);
    if (UI.historyTab !== 'all') txs = txs.filter(t => t.type === UI.historyTab);
    $('#view').innerHTML = `
      ${pageHead('History', 'Complete record of deposits, withdrawals, trades and transfers.', `<button class="btn btn-ghost" onclick="GPT.exportCSV()">${G.icons.download} Export CSV</button>`)}
      <div class="card">
        <div class="tabs-line">${tabs.map(t => `<button class="${UI.historyTab === t ? 'active' : ''}" onclick="GPT.setHistoryTab('${t}')">${t === 'all' ? 'All activity' : t}</button>`).join('')}</div>
        <div class="table-wrap"><table>
          <thead><tr><th>Reference</th><th>Type</th><th>Method</th><th class="num">Amount</th><th>Status</th><th>Date</th></tr></thead>
          <tbody>${txs.map(t => `<tr><td class="mono" style="font-size:10px">${t.id}</td><td>${t.type}</td><td class="muted">${t.method}</td>
            <td class="num ${['Withdrawal', 'Commission'].includes(t.type) ? 'down' : 'up'}">${U.usd(t.amount)}</td>
            <td>${statusTag(t.status)}</td><td class="muted">${U.dts(t.ts)}</td></tr>`).join('') || '<tr><td colspan="6" class="empty">No records</td></tr>'}</tbody>
        </table></div>
      </div>`;
  }
  G.setHistoryTab = function (t) { UI.historyTab = t; route(); };
  G.exportCSV = function () {
    const cu = G.customer(G.session.id);
    const rows = [['Reference', 'Type', 'Method', 'Amount', 'Status', 'Date']];
    S.transactions.filter(t => t.customerId === cu.id).forEach(t => rows.push([t.id, t.type, t.method, t.amount, t.status, new Date(t.ts).toISOString()]));
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `global-pilgrim-${cu.id}-statement.csv`; a.click();
    G.toast('Statement exported', 'CSV downloaded.');
  };

  function viewNotifications(cu) {
    const list = cu.notifications || [];
    $('#view').innerHTML = `
      ${pageHead('Notifications', 'Account, market and security alerts.', `<button class="btn btn-ghost" onclick="GPT.markAllRead()">Mark all as read</button>`)}
      <div class="card">
        ${list.length ? list.map(n => `<div class="alert-row" style="align-items:flex-start;padding:13px">
          <span class="ar-dot ${n.read ? '' : 'green'}" style="margin-top:5px"></span>
          <div><b style="font-size:12px">${U.esc(n.title)}</b><div class="muted" style="font-size:11px;margin-top:2px">${U.esc(n.body)}</div></div>
          <span class="ar-time">${U.timeAgo(n.ts)}</span></div>`).join('') : `<div class="empty"><span class="ei">🔔</span>No notifications</div>`}
      </div>`;
  }
  G.markAllRead = function () {
    const cu = G.customer(G.session.id);
    (cu.notifications || []).forEach(n => n.read = true); G.save(); route(); renderTop();
    G.toast('Notifications cleared', 'All alerts marked as read.');
  };

  function viewProfile(cu) {
    const total = totalBalance(cu);
    $('#view').innerHTML = `
      ${pageHead('Profile', 'Your account information. Changes require administrator approval.', `<button class="btn btn-ghost" onclick="GPT.requestChange()">Request a change</button>`)}
      <div class="grid g-2-1">
        <div class="card">
          <div style="display:flex;align-items:center;gap:14px;margin-bottom:18px">
            <div class="avatar gold" style="width:58px;height:58px;font-size:18px">${U.initials(cu.name)}</div>
            <div><h2 style="font-size:19px">${U.esc(cu.name)}</h2><div class="muted" style="font-size:11.5px">${cu.id} · Joined ${new Date(cu.joined).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}</div></div>
            <span class="tag ${cu.status === 'Active' ? 'green' : 'red'}" style="margin-left:auto">${cu.status}</span>
          </div>
          <div class="kv"><span>Email address</span><b>${U.esc(cu.email)}</b></div>
          <div class="kv"><span>Phone number</span><b>${U.esc(cu.phone)}</b></div>
          <div class="kv"><span>Country</span><b>${U.esc(cu.country)}</b></div>
          <div class="kv"><span>KYC status</span><b>${statusTag(cu.kyc)}</b></div>
          <div class="kv"><span>Account tier</span><b>${total > 20000 ? 'Platinum' : total > 5000 ? 'Gold' : 'Standard'}</b></div>
          <div class="kv"><span>Two-factor authentication</span><b class="${cu.security.twoFA ? 'up' : 'down'}">${cu.security.twoFA ? 'Enabled' : 'Disabled'}</b></div>
          <div class="risk-note" style="margin-top:14px">Account details are read-only. Submit a change request and the administrator will review it against your KYC record.</div>
        </div>
        <div class="card">
          <div class="card-head"><h3>Account summary</h3></div>
          <div class="kv"><span>Total balance</span><b>${U.usd(total)}</b></div>
          <div class="kv"><span>Realized PnL</span><b class="up">${U.usd(cu.pnl.realized)}</b></div>
          <div class="kv"><span>Open positions</span><b>${(cu.positions || []).length}</b></div>
          <div class="kv"><span>Robot status</span><b>${cu.bot.active ? 'Running' : 'Idle'}</b></div>
          <div class="kv"><span>Anti-phishing code</span><b class="gold">${cu.security.antiPhish}</b></div>
          <button class="btn btn-ghost btn-block btn-sm" style="margin-top:12px" onclick="GPT.go('security')">Security settings</button>
        </div>
      </div>`;
  }
  G.requestChange = function () {
    const cu = G.customer(G.session.id);
    G.modal('Request account change', `
      <div class="notice">${G.icons.shield}<div>Requests are logged and reviewed by the administrator. You cannot edit account records directly.</div></div>
      <div class="field" style="margin-top:14px"><label>Field to change</label><select class="input" id="chField"><option>Phone number</option><option>Email address</option><option>Country</option><option>KYC document</option></select></div>
      <div class="field"><label>New value / details</label><textarea class="input" id="chValue" rows="3" placeholder="Provide the new value and reason"></textarea></div>`,
      `<button class="btn btn-ghost" onclick="GPT.closeModal()">Cancel</button>
       <button class="btn btn-gold" onclick="GPT.submitChange()">Submit request</button>`);
  };
  G.submitChange = function () {
    const cu = G.customer(G.session.id);
    const f = $('#chField').value, v = $('#chValue').value.trim();
    if (!v) return G.toast('Details required', 'Describe the change you need.', 'err');
    G.audit('Customer', 'Account change requested', `${cu.id} · ${f} · ${v}`);
    G.notify(cu.id, 'Change request received', `Your request to update ${f} is under administrator review.`);
    G.closeModal(); G.toast('Request submitted', 'The administrator will review your request.');
  };

  function viewSecurity(cu) {
    const s = cu.security;
    $('#view').innerHTML = `
      ${pageHead('Security Settings', 'Protect your account with 2FA, device controls and withdrawal whitelists.', '')}
      <div class="grid g-2-1">
        <div class="card">
          <div class="card-head"><h3>Authentication</h3></div>
          <div class="sec-grid">
            ${secItem('Two-factor authentication', 'Authenticator app required at login', 'lock', s.twoFA, 'twoFA')}
            ${secItem('SMS alerts', 'Withdrawal and login notifications', 'bell', s.sms, 'sms')}
            ${secItem('Email alerts', 'Transaction receipts and reports', 'mail', s.email, 'email')}
            ${secItem('Withdrawal whitelist', 'Only approved addresses may receive funds', 'shield', s.whitelist, 'whitelist')}
          </div>
          <div class="card-head" style="margin-top:18px"><h3>Change password</h3></div>
          <div class="form-row">
            <div class="field"><label>Current password</label><input class="input" type="password" id="pwCur" placeholder="••••••••"></div>
            <div class="field"><label>New password</label><input class="input" type="password" id="pwNew" placeholder="••••••••"></div>
          </div>
          <button class="btn btn-gold btn-sm" onclick="GPT.changePassword()">Update password</button>
        </div>
        <div class="card">
          <div class="card-head"><h3>Active sessions</h3></div>
          <div class="alert-row"><span class="ar-dot green"></span><div><b style="font-size:11.5px">This device</b><div class="muted" style="font-size:10px">Chrome · Lagos, NG</div></div><span class="ar-time">Now</span></div>
          <div class="alert-row"><span class="ar-dot"></span><div><b style="font-size:11.5px">iPhone 15</b><div class="muted" style="font-size:10px">Safari · Lagos, NG</div></div><span class="ar-time">2h ago</span></div>
          <div class="card-head" style="margin-top:16px"><h3>Anti-phishing code</h3></div>
          <div class="ord-input"><input value="${s.antiPhish}" readonly></div>
          <div class="risk-note" style="margin-top:12px">Global Pilgrim will never ask for your password or 2FA code. Always verify the anti-phishing code in official emails.</div>
          <div class="card-head" style="margin-top:16px"><h3>KYC verification</h3></div>
          <div class="kv"><span>Status</span><b>${statusTag(cu.kyc)}</b></div>
          <div class="kv"><span>Document</span><b>National ID</b></div>
          <button class="btn btn-ghost btn-block btn-sm" style="margin-top:10px" onclick="GPT.toast('KYC','Document upload is handled by the administrator.')">Upload document</button>
        </div>
      </div>`;
  }
  function secItem(title, sub, icon, on, key) {
    return `<div class="sec-item"><div class="si-ico">${G.icons[icon]}</div><div><b>${title}</b><span>${sub}</span></div>
      <div class="switch ${on ? 'on' : ''}" onclick="GPT.toggleSecurity('${key}')"></div></div>`;
  }
  G.toggleSecurity = function (key) {
    const cu = G.customer(G.session.id);
    cu.security[key] = !cu.security[key]; G.save();
    G.audit('Customer', 'Security setting changed', `${cu.id} · ${key} → ${cu.security[key]}`);
    G.toast('Security updated', `${key} is now ${cu.security[key] ? 'enabled' : 'disabled'}.`);
    route();
  };
  G.changePassword = function () {
    const cu = G.customer(G.session.id);
    const cur = $('#pwCur').value, nw = $('#pwNew').value;
    if (cur !== cu.password) return G.toast('Incorrect password', 'Your current password does not match.', 'err');
    if (nw.length < 6) return G.toast('Password too short', 'Use at least 6 characters.', 'err');
    cu.password = nw; G.save();
    G.audit('Customer', 'Password changed', cu.id);
    G.toast('Password updated', 'Use your new password next time you sign in.');
  };

  function viewHelp(cu) {
    const faqs = [
      ['How do I deposit funds?', 'Open Wallet → Deposit, choose a method and submit. The administrator approves every deposit before it is credited.'],
      ['Why is my withdrawal pending?', 'Withdrawals require administrator approval and an SMS confirmation. You will be notified once released.'],
      ['How does the robot work?', 'The robot reads six-second price direction. Upward movement triggers a buy, downward movement triggers a sell. Profits are routed to the administrator per the platform agreement.'],
      ['Can I edit my account details?', 'No. Account records are administrator-controlled. Submit a change request from your profile.'],
      ['What is the commission?', `A ${S.settings.commission}% commission applies to realised profits, plus a ${S.settings.secretary}% secretary charge.`],
      ['Is leverage risky?', 'Yes. Leverage magnifies losses as well as gains and can result in liquidation of your margin.']
    ];
    $('#view').innerHTML = `
      ${pageHead('Help & Support', 'Answers to common questions and a direct line to the administrator.', '')}
      <div class="grid g-2-1">
        <div class="card">
          <div class="card-head"><h3>Frequently asked questions</h3></div>
          ${faqs.map(([q, a]) => `<div style="padding:12px 0;border-bottom:1px solid #111a2a">
            <b style="font-size:12.5px">${q}</b><div class="muted" style="font-size:11.5px;margin-top:4px;line-height:1.7">${a}</div></div>`).join('')}
        </div>
        <div class="card">
          <div class="card-head"><h3>Contact support</h3></div>
          <div class="kv"><span>Owner</span><b>${S.owner.name}</b></div>
          <div class="kv"><span>Company</span><b>${S.owner.company}</b></div>
          <div class="kv"><span>Email</span><b style="font-size:10.5px">support@globalpilgrim.trade</b></div>
          <div class="kv"><span>Broker</span><b>${S.broker.name}</b></div>
          <div class="kv"><span>Infrastructure</span><b style="font-size:10px">${S.broker.infra}</b></div>
          <div class="field" style="margin-top:14px"><label>Message</label><textarea class="input" rows="4" id="helpMsg" placeholder="Describe your issue"></textarea></div>
          <button class="btn btn-gold btn-block btn-sm" onclick="GPT.sendSupport()">Send to administrator</button>
        </div>
      </div>`;
  }
  G.sendSupport = function () {
    const cu = G.customer(G.session.id);
    const m = $('#helpMsg').value.trim();
    if (!m) return G.toast('Message required', 'Describe your issue first.', 'err');
    G.audit('Customer', 'Support message', `${cu.id} · ${m}`);
    G.notify(cu.id, 'Support message received', 'The administrator will respond shortly.');
    G.toast('Message sent', 'The administrator has been notified.');
    $('#helpMsg').value = '';
  };

  /* =========================================================
     LIVE UPDATES
     ========================================================= */
  function refreshLive() {
    if (!G.session) return;
    $$('[data-live-price]').forEach(el => {
      const c = G.coinMap[el.dataset.livePrice]; if (!c) return;
      el.textContent = U.price(c.price);
    });
    $$('[data-live-chg]').forEach(el => {
      const c = G.coinMap[el.dataset.liveChg]; if (!c) return;
      el.innerHTML = chgTag(c.chg);
    });
    if (UI.route === 'futures' || UI.route === 'spot' || UI.route === 'margin') {
      if (UI.chart) UI.chart.onTick();
    }
    if (G.session.role === 'customer') {
      const cu = G.customer(G.session.id);
      if (cu) {
        $$('[data-live-total]').forEach(el => el.textContent = U.usd(totalBalance(cu)));
        $$('[data-live-wallet]').forEach(el => el.textContent = U.usd(cu.balances.spot + cu.balances.funding));
        $$('[data-live-upnl]').forEach(el => {
          const v = (cu.positions || []).reduce((a, p) => a + (p.pnl || 0), 0);
          el.textContent = (v >= 0 ? '+' : '') + U.usd(v);
          el.className = v >= 0 ? 'up' : 'down';
        });
        (cu.positions || []).forEach(p => {
          $$(`[data-pos-pnl="${p.id}"]`).forEach(el => {
            el.textContent = (p.pnl >= 0 ? '+' : '') + U.usd(p.pnl);
            el.className = 'num ' + (p.pnl >= 0 ? 'up' : 'down');
          });
          $$(`[data-mark="${p.id}"]`).forEach(el => el.textContent = U.price(p.mark));
        });
      }
    }
    if (G.session.role === 'admin' && G.adminTick) G.adminTick();
  }
  G.onTick(refreshLive);

  /* bot live log */
  G.onRobot(() => {
    if (!G.session) return;
    if (G.session.role === 'customer' && UI.route === 'bots') {
      const cu = G.customer(G.session.id), bot = cu.bot;
      const log = $('#botLog');
      if (log) {
        log.innerHTML = (bot.logs || []).map(l => `<div class="bl-row"><span class="bl-time">${new Date(l.ts).toLocaleTimeString('en-GB', { hour12: false })}</span><span class="bl-side ${l.side === 'BUY' ? 'up' : 'down'}">${l.side}</span><span class="bl-desc">${l.sym} @ ${U.price(l.price)} · ${U.pct(l.move, 3)}</span><span class="tag grey">EXEC</span></div>`).join('') || `<div class="empty"><span class="ei">🤖</span>No executions yet.</div>`;
      }
      const t = document.querySelector('[data-bot-trades]'); if (t) t.textContent = bot.trades;
      const w = document.querySelector('[data-bot-win]'); if (w) w.textContent = (bot.trades ? Math.round(bot.wins / bot.trades * 100) : 0) + '%';
    }
    if (G.session.role === 'admin' && G.adminTick) G.adminTick();
  });

  /* =========================================================
     BOOT
     ========================================================= */
  function boot() {
    // login tabs
    let role = 'customer';
    $$('.login-tabs button').forEach(b => b.onclick = () => {
      $$('.login-tabs button').forEach(x => x.classList.toggle('active', x === b));
      role = b.dataset.role;
      $('#loginEmail').value = role === 'admin' ? 'admin@globalpilgrim.trade' : 'demo@pilgrim.trade';
      $('#loginPass').value = role === 'admin' ? 'admin123' : 'demo123';
      $('#loginErr').classList.add('hidden');
    });
    $('#loginEmail').value = 'demo@pilgrim.trade';
    $('#loginPass').value = 'demo123';

    $('#togglePass').onclick = () => {
      const p = $('#loginPass');
      p.type = p.type === 'password' ? 'text' : 'password';
    };
    $('#loginForm').addEventListener('submit', e => {
      e.preventDefault();
      $('#loginErr').classList.add('hidden');
      G.login(role, $('#loginEmail').value, $('#loginPass').value);
    });
    $('#menuBtn').onclick = () => $('#sidebar').classList.toggle('open');
    $('#globalSearch').addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        UI.search = e.target.value;
        if (G.session) { UI.marketCat = 'All'; G.go('markets'); }
      }
    });
    document.addEventListener('keydown', e => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('#globalSearch').focus(); }
      if (e.key === 'Escape') G.closeModal();
    });

    const s = readSession();
    if (s && (s.role === 'admin' || (s.role === 'customer' && G.customer(s.id)))) {
      G.session = s; enterApp();
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

})(window.GPT);
