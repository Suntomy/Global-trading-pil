/* =========================================================
   GLOBAL PILGRIM TRADE — Administrator Command Center
   Owner: Olawale Abdul-Ganiyu Adeshina · Global Pilgrim Trading
   ========================================================= */
window.GPT = window.GPT || {};
(function (G) {
  'use strict';
  const U = G.util;
  const S = G.state;
  const $ = s => document.querySelector(s);

  const ADM = G.adminUI = { view: 'overview', ledgerFilter: 'All', auditFilter: 'All', userFilter: 'All' };

  /* ---------------- shared bits ---------------- */
  function banner() {
    const b = S.broker;
    return `<div class="admin-banner">${G.icons.shield}
      <div><b>Owner terminal</b> · ${U.esc(S.owner.name)} · ${U.esc(S.owner.company)} — full read/write authority over every account.</div>
      <div class="ab-right">${U.esc(b.name)} · ${U.esc(b.infra)} · ${b.status} · ${b.latency}ms</div></div>`;
  }
  function head(title, sub, actions) {
    return `<div class="page-head"><div><h1>${title}</h1><p>${sub}</p></div><div class="page-actions">${actions || ''}</div></div>`;
  }
  function statCard(label, value, foot, icon, tone) {
    return `<div class="card stat"><div class="st-label">${label}</div>
      <div class="st-value ${tone || ''}" ${arguments[5] || ''}>${value}</div>
      <div class="st-foot">${foot || ''}</div>
      <div class="st-icon">${icon || G.icons.trend}</div></div>`;
  }
  function avatar(name, gold) {
    return `<span class="avatar ${gold ? 'gold' : ''}" style="width:30px;height:30px;font-size:10px">${U.initials(name)}</span>`;
  }
  function custCell(cu) {
    return `<div style="display:flex;align-items:center;gap:9px">${avatar(cu.name)}<div><div class="cc-name">${U.esc(cu.name)}</div><div class="cc-sub">${cu.id} · ${U.esc(cu.country)}</div></div></div>`;
  }
  const pendingDeposits = () => S.transactions.filter(t => t.type === 'Deposit' && t.status === 'Pending');
  const pendingWithdrawals = () => S.transactions.filter(t => t.type === 'Withdrawal' && t.status === 'Pending');
  const activeBots = () => S.customers.filter(c => c.bot && c.bot.active);

  /* =========================================================
     OVERVIEW
     ========================================================= */
  function viewOverview() {
    const totalFunds = S.customers.reduce((a, c) => a + G.totalBalance(c), 0);
    const pd = pendingDeposits(), pw = pendingWithdrawals();
    const feed = S.audit.slice(0, 14).map(a => `<div class="alert-row">
        <span class="ar-dot ${/reject|suspend|fail/i.test(a.action) ? 'red' : /approve|created|completed/i.test(a.action) ? 'green' : ''}"></span>
        <div><b>${U.esc(a.actor)}</b> · ${U.esc(a.action)}<div style="color:#7f8da6;font-size:10.5px">${U.esc(a.detail)}</div></div>
        <span class="ar-time">${U.timeAgo(a.ts)}</span></div>`).join('');

    const queue = [...pd.map(t => ({ ...t, kind: 'Deposit' })), ...pw.map(t => ({ ...t, kind: 'Withdrawal' }))]
      .sort((a, b) => b.ts - a.ts).slice(0, 6).map(t => `<div class="alert-row">
        <span class="ar-dot"></span>
        <div><b>${U.esc(t.customerName)}</b> · ${t.kind} ${U.usd(t.amount)}
          <div style="color:#7f8da6;font-size:10.5px">${U.esc(t.method)} · ${U.timeAgo(t.ts)}</div></div>
        <button class="btn btn-gold btn-xs" style="margin-left:auto" onclick="GPT.go('admin-${t.kind === 'Deposit' ? 'deposits' : 'withdrawals'}')">Review</button>
      </div>`).join('') || `<div class="empty" style="padding:18px;color:#65738b;font-size:12px">No approvals waiting. Queue is clear.</div>`;

    const rows = S.customers.map(cu => `<tr>
      <td>${custCell(cu)}</td>
      <td class="num">${U.usd(G.totalBalance(cu))}</td>
      <td class="num ${cu.pnl.today >= 0 ? 'up' : 'down'}">${cu.pnl.today >= 0 ? '+' : ''}${U.usd(cu.pnl.today)}</td>
      <td>${G.statusTag(cu.kyc)}</td>
      <td>${cu.bot && cu.bot.active ? '<span class="tag green">Running</span>' : '<span class="tag grey">Idle</span>'}</td>
      <td>${G.statusTag(cu.status)}</td>
      <td class="num"><button class="btn btn-ghost btn-xs" onclick="GPT.admViewCustomer('${cu.id}')">Open</button></td>
    </tr>`).join('');

    $('#view').innerHTML = `
      ${banner()}
      ${head('Command Centre', 'Every customer, every naira, every robot cycle — monitored from one owner terminal.',
        `<button class="btn btn-ghost btn-sm" onclick="GPT.admExportCSV()">${G.icons.download} Export ledger</button>
         <button class="btn btn-gold btn-sm" onclick="GPT.admCreateCustomer()">${G.icons.plus} Create customer</button>`)}
      <div class="grid g4" style="margin-bottom:14px">
        ${statCard('Customer funds under custody', U.usd(totalFunds), `${S.customers.length} accounts · ${activeBots().length} robots live`, G.icons.wallet)}
        ${statCard('Robot profit balance', U.usd(S.adminLedger.robotProfit), 'Auto-routed · customer-invisible', G.icons.bot, 'up', 'data-adm-robot')}
        ${statCard('Commission earned (10%)', U.usd(S.adminLedger.commission), 'Charged on every customer profit', G.icons.card, 'up', 'data-adm-comm')}
        ${statCard('Secretary charges', U.usd(S.adminLedger.secretary), `${S.settings.secretary}% of commission · retained`, G.icons.book, 'up', 'data-adm-sec')}
      </div>
      <div class="grid g4" style="margin-bottom:16px">
        ${statCard('Pending deposits', String(pd.length), pd.length ? 'Awaiting credit approval' : 'All cleared', G.icons.arrowDown, pd.length ? 'gold' : '', 'data-adm-pd')}
        ${statCard('Pending withdrawals', String(pw.length), pw.length ? 'SMS alerts queued' : 'All cleared', G.icons.arrowUp, pw.length ? 'gold' : '', 'data-adm-pw')}
        ${statCard('Deposits settled', U.usd(S.adminLedger.deposits), 'Lifetime platform inflow', G.icons.trend)}
        ${statCard('Withdrawals paid', U.usd(S.adminLedger.withdrawalsPaid), 'Lifetime settlement outflow', G.icons.send)}
      </div>
      <div class="grid g-3-1" style="margin-bottom:16px">
        <div class="card">
          <div class="card-head"><h3>Live monitoring feed</h3><span class="sub">Audit stream · real time</span></div>
          <div style="max-height:330px;overflow:auto">${feed}</div>
        </div>
        <div>
          <div class="card" style="margin-bottom:14px">
            <div class="card-head"><h3>Approval queue</h3><span class="tag gold">${pd.length + pw.length}</span></div>
            ${queue}
          </div>
          <div class="card">
            <div class="card-head"><h3>Broker link</h3><span class="tag green">${S.broker.status}</span></div>
            <div class="kv"><span>Network</span><b>${U.esc(S.broker.name)}</b></div>
            <div class="kv"><span>Infrastructure</span><b>${U.esc(S.broker.infra)}</b></div>
            <div class="kv"><span>Latency</span><b>${S.broker.latency} ms</b></div>
            <div class="kv"><span>Robot interval</span><b>${S.settings.botInterval}s</b></div>
            <div class="kv"><span>Maintenance</span><b>${S.settings.maintenance ? 'ON' : 'OFF'}</b></div>
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-head"><h3>Customer book</h3><span class="sub">Balances update live</span></div>
        <div class="table-wrap"><table>
          <thead><tr><th>Customer</th><th class="num">Total balance</th><th class="num">Today PnL</th><th>KYC</th><th>Robot</th><th>Status</th><th></th></tr></thead>
          <tbody>${rows}</tbody></table></div>
      </div>`;
  }

  /* =========================================================
     CUSTOMERS
     ========================================================= */
  function viewUsers() {
    const f = ADM.userFilter;
    const list = S.customers.filter(c => f === 'All' || (f === 'Active' ? c.status === 'Active' : f === 'Suspended' ? c.status === 'Suspended' : c.kyc === 'Pending'));
    const rows = list.map(cu => `<tr>
      <td>${custCell(cu)}</td>
      <td>${U.esc(cu.email)}<div class="cc-sub">${U.esc(cu.phone)}</div></td>
      <td class="num">${U.usd(cu.balances.spot)}</td>
      <td class="num">${U.usd(G.totalBalance(cu))}</td>
      <td>${G.statusTag(cu.kyc)}</td>
      <td>${G.statusTag(cu.status)}</td>
      <td>${cu.bot && cu.bot.active ? `<span class="tag green">${cu.bot.strategy}</span>` : '<span class="tag grey">Idle</span>'}</td>
      <td class="muted">${U.dt(cu.joined)}</td>
      <td class="num" style="display:flex;gap:5px;justify-content:flex-end">
        <button class="btn btn-ghost btn-xs" onclick="GPT.admViewCustomer('${cu.id}')">View</button>
        <button class="btn btn-ghost btn-xs" onclick="GPT.admAdjust('${cu.id}')">Credit / Debit</button>
        <button class="btn ${cu.status === 'Active' ? 'btn-red' : 'btn-green'} btn-xs" onclick="GPT.admToggleUser('${cu.id}')">${cu.status === 'Active' ? 'Suspend' : 'Activate'}</button>
      </td>
    </tr>`).join('') || `<tr><td colspan="9" style="color:#65738b">No customers in this filter.</td></tr>`;

    $('#view').innerHTML = `
      ${banner()}
      ${head('Customer Management', 'Only the owner can create accounts. Customers may request changes — never edit their own record.',
        `<button class="btn btn-ghost btn-sm" onclick="GPT.admExportCSV()">${G.icons.download} Export</button>
         <button class="btn btn-gold btn-sm" onclick="GPT.admCreateCustomer()">${G.icons.plus} Create customer account</button>`)}
      <div class="grid g4" style="margin-bottom:16px">
        ${statCard('Total customers', String(S.customers.length), 'All accounts provisioned by owner', G.icons.users)}
        ${statCard('Active', String(S.customers.filter(c => c.status === 'Active').length), 'Trading enabled', G.icons.check)}
        ${statCard('Pending KYC', String(S.customers.filter(c => c.kyc === 'Pending').length), 'Awaiting document review', G.icons.shield, 'gold')}
        ${statCard('Suspended', String(S.customers.filter(c => c.status === 'Suspended').length), 'Access revoked', G.icons.lock, 'down')}
      </div>
      <div class="market-toolbar">
        ${['All', 'Active', 'Suspended', 'Pending KYC'].map(x => `<button class="chip ${f === x ? 'active' : ''}" onclick="GPT.admUserFilter('${x}')">${x}</button>`).join('')}
      </div>
      <div class="card">
        <div class="table-wrap"><table>
          <thead><tr><th>Customer</th><th>Contact</th><th class="num">Spot</th><th class="num">Total</th><th>KYC</th><th>Status</th><th>Robot</th><th>Joined</th><th></th></tr></thead>
          <tbody>${rows}</tbody></table></div>
      </div>`;
  }

  G.admUserFilter = function (f) { ADM.userFilter = f; G.renderAdmin('users'); };

  G.admCreateCustomer = function () {
    G.modal('Create customer account', `
      <div class="notice gold">${G.icons.lock}<div>Accounts can only be created from this owner terminal. The customer receives credentials and cannot alter their own profile or balances.</div></div>
      <div class="form-row" style="margin-top:14px">
        <div class="field"><label>Full name</label><input class="input" id="ncName" placeholder="e.g. Adebayo Johnson"></div>
        <div class="field"><label>Email address</label><input class="input" id="ncEmail" placeholder="customer@email.com"></div>
      </div>
      <div class="form-row">
        <div class="field"><label>Phone (SMS alerts)</label><input class="input" id="ncPhone" placeholder="+234 ..."></div>
        <div class="field"><label>Country</label><input class="input" id="ncCountry" value="Nigeria"></div>
      </div>
      <div class="form-row">
        <div class="field"><label>Temporary password</label><input class="input" id="ncPass" value="pilgrim2026"></div>
        <div class="field"><label>Opening deposit (USD)</label><input class="input" type="number" id="ncBal" placeholder="0.00"></div>
      </div>
      <div class="field"><label>KYC status</label><select class="input" id="ncKyc"><option>Pending</option><option>Verified</option><option>Unverified</option></select></div>`,
      `<button class="btn btn-ghost" onclick="GPT.closeModal()">Cancel</button>
       <button class="btn btn-gold" onclick="GPT.admSubmitCustomer()">Create account</button>`);
  };

  G.admSubmitCustomer = function () {
    const name = $('#ncName').value.trim(), email = $('#ncEmail').value.trim().toLowerCase();
    const phone = $('#ncPhone').value.trim(), country = $('#ncCountry').value.trim() || 'Nigeria';
    const pass = $('#ncPass').value || 'pilgrim2026', bal = parseFloat($('#ncBal').value) || 0;
    const kyc = $('#ncKyc').value;
    if (!name || !email) return G.toast('Missing details', 'Name and email are required.', 'err');
    if (S.customers.some(c => c.email.toLowerCase() === email)) return G.toast('Email already used', 'Choose a different address.', 'err');
    const num = Math.max(...S.customers.map(c => parseInt(c.id.split('-')[1], 10) || 1000)) + 1;
    const id = 'GPT-' + num;
    const cu = {
      id, name, email, password: pass, phone, country, joined: Date.now(), status: 'Active', kyc, role: 'customer',
      balances: { spot: bal, futures: 0, margin: 0, funding: 0, earn: 0, p2p: 0 },
      pnl: { unrealized: 0, realized: 0, today: 0, roi: 0 },
      positions: [], orders: [], history: [],
      bot: { active: false, strategy: 'Momentum 6s', symbol: 'BTC', stake: 250, leverage: 10, interval: 6, trades: 0, wins: 0, lastSide: null, lastPrice: null, startedAt: null, logs: [] },
      security: { twoFA: true, sms: true, email: true, whitelist: false, antiPhish: 'PILGRIM-' + num },
      notifications: [{ id: U.uid('NT'), ts: Date.now(), title: 'Welcome to Global Pilgrim Trade', body: 'Your account was created by the platform owner.', read: false }]
    };
    S.customers.push(cu);
    if (bal > 0) {
      S.transactions.unshift({
        id: U.uid('TX'), customerId: id, customerName: name, type: 'Deposit', amount: bal, status: 'Completed',
        method: 'Owner opening credit', ts: Date.now(), note: 'Opening balance credited by owner',
        entries: G.ledgerEntries('Deposit', bal, name)
      });
      S.adminLedger.deposits += bal;
    }
    G.audit('Owner', 'Customer account created', `${id} · ${name} · ${email}`);
    G.notify(id, 'Account activated', `Welcome ${name}. Your Global Pilgrim Trade account is live.`);
    G.save(); G.closeModal();
    G.toast('Account created', `${name} · ${id} · login ${email}`, '');
    G.renderAdmin('users');
  };

  G.admToggleUser = function (id) {
    const cu = G.customer(id); if (!cu) return;
    cu.status = cu.status === 'Active' ? 'Suspended' : 'Active';
    G.audit('Owner', cu.status === 'Active' ? 'Account activated' : 'Account suspended', `${id} · ${cu.name}`);
    G.notify(id, 'Account status changed', `Your account is now ${cu.status}.`);
    G.save(); G.renderAdmin('users');
    G.toast('Status updated', `${cu.name} → ${cu.status}`, cu.status === 'Active' ? '' : 'warn');
  };

  G.admAdjust = function (id) {
    const cu = G.customer(id); if (!cu) return;
    G.modal(`Credit / debit · ${U.esc(cu.name)}`, `
      <div class="notice">${G.icons.book}<div>Every adjustment writes a balanced double-entry transaction and an audit record. Customers cannot reverse it.</div></div>
      <div class="form-row" style="margin-top:14px">
        <div class="field"><label>Direction</label><select class="input" id="ajType"><option>Credit</option><option>Debit</option></select></div>
        <div class="field"><label>Wallet</label><select class="input" id="ajWallet">
          <option value="spot">Spot (${U.usd(cu.balances.spot)})</option>
          <option value="futures">Futures (${U.usd(cu.balances.futures)})</option>
          <option value="margin">Margin (${U.usd(cu.balances.margin)})</option>
          <option value="funding">Funding (${U.usd(cu.balances.funding)})</option>
          <option value="earn">Earn (${U.usd(cu.balances.earn)})</option>
        </select></div>
      </div>
      <div class="field"><label>Amount (USD)</label><input class="input" type="number" id="ajAmt" placeholder="0.00"></div>
      <div class="field"><label>Reason / memo</label><input class="input" id="ajNote" placeholder="e.g. Manual settlement correction"></div>`,
      `<button class="btn btn-ghost" onclick="GPT.closeModal()">Cancel</button>
       <button class="btn btn-gold" onclick="GPT.admSubmitAdjust('${id}')">Post adjustment</button>`);
  };

  G.admSubmitAdjust = function (id) {
    const cu = G.customer(id); if (!cu) return;
    const type = $('#ajType').value, wallet = $('#ajWallet').value;
    const amt = parseFloat($('#ajAmt').value) || 0, note = $('#ajNote').value.trim() || 'Owner adjustment';
    if (amt <= 0) return G.toast('Invalid amount', 'Enter an amount greater than zero.', 'err');
    if (type === 'Debit' && amt > cu.balances[wallet]) return G.toast('Insufficient balance', `${wallet} holds ${U.usd(cu.balances[wallet])}.`, 'err');
    cu.balances[wallet] += type === 'Credit' ? amt : -amt;
    const entries = type === 'Credit'
      ? [{ account: 'Adjustment Suspense', dr: amt, cr: 0 }, { account: `Customer ${wallet} wallet · ${cu.name}`, dr: 0, cr: amt }]
      : [{ account: `Customer ${wallet} wallet · ${cu.name}`, dr: amt, cr: 0 }, { account: 'Adjustment Suspense', dr: 0, cr: amt }];
    S.transactions.unshift({
      id: U.uid('TX'), customerId: id, customerName: cu.name, type: 'Adjustment', amount: amt,
      status: 'Completed', method: `${type} · ${wallet}`, ts: Date.now(), note, entries
    });
    if (type === 'Credit') S.adminLedger.deposits += amt;
    G.audit('Owner', `Balance ${type.toLowerCase()}`, `${id} · ${wallet} · ${U.usd(amt)} · ${note}`);
    G.notify(id, `Balance ${type.toLowerCase()}`, `${U.usd(amt)} was ${type === 'Credit' ? 'credited to' : 'debited from'} your ${wallet} wallet.`);
    G.save(); G.closeModal();
    G.toast('Adjustment posted', `${type} ${U.usd(amt)} · ${cu.name}`, '');
    G.renderAdmin('users');
  };

  G.admViewCustomer = function (id) {
    const cu = G.customer(id); if (!cu) return;
    const pos = (cu.positions || []).map(p => `<div class="kv"><span>${p.side} ${p.sym} ${p.lev}×</span><b class="${p.pnl >= 0 ? 'up' : 'down'}">${U.usd(p.pnl)}</b></div>`).join('') || `<div style="color:#65738b;font-size:12px;padding:6px 0">No open positions</div>`;
    const tx = S.transactions.filter(t => t.customerId === id).slice(0, 8).map(t => `<div class="kv"><span>${t.type} · ${U.dt(t.ts)}</span><b>${U.usd(t.amount)} · ${t.status}</b></div>`).join('') || `<div style="color:#65738b;font-size:12px;padding:6px 0">No transactions</div>`;
    G.modal(`Customer file · ${U.esc(cu.name)}`, `
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px">
        ${avatar(cu.name, true)}
        <div><div style="font-weight:700">${U.esc(cu.name)}</div><div class="cc-sub">${cu.id} · ${U.esc(cu.email)} · ${U.esc(cu.phone)}</div></div>
        <div style="margin-left:auto;display:flex;gap:6px">${G.statusTag(cu.kyc)}${G.statusTag(cu.status)}</div>
      </div>
      <div class="grid g2" style="gap:14px">
        <div class="card pad-sm">
          <div class="card-head"><h3>Wallets</h3></div>
          ${Object.entries(cu.balances).map(([k, v]) => `<div class="kv"><span>${k}</span><b>${U.usd(v)}</b></div>`).join('')}
          <div class="kv"><span>Total</span><b>${U.usd(G.totalBalance(cu))}</b></div>
        </div>
        <div class="card pad-sm">
          <div class="card-head"><h3>Robot</h3>${cu.bot.active ? '<span class="tag green">Running</span>' : '<span class="tag grey">Idle</span>'}</div>
          <div class="kv"><span>Strategy</span><b>${U.esc(cu.bot.strategy)}</b></div>
          <div class="kv"><span>Pair</span><b>${cu.bot.symbol}</b></div>
          <div class="kv"><span>Cycles</span><b>${cu.bot.trades}</b></div>
          <div class="kv"><span>Session gross</span><b>${U.usd(cu.bot.sessionProfit || 0)}</b></div>
          <div class="kv"><span>Profit routing</span><b>Admin balance</b></div>
        </div>
      </div>
      <div class="grid g2" style="gap:14px;margin-top:14px">
        <div class="card pad-sm"><div class="card-head"><h3>Open positions</h3></div>${pos}</div>
        <div class="card pad-sm"><div class="card-head"><h3>Recent transactions</h3></div>${tx}</div>
      </div>
      <div style="display:flex;gap:8px;margin-top:14px">
        <button class="btn btn-ghost btn-sm" onclick="GPT.admAdjust('${id}')">Credit / Debit</button>
        <button class="btn btn-ghost btn-sm" onclick="GPT.admKYC('${id}')">Set KYC verified</button>
        <button class="btn ${cu.status === 'Active' ? 'btn-red' : 'btn-green'} btn-sm" onclick="GPT.admToggleUser('${id}');GPT.closeModal()">${cu.status === 'Active' ? 'Suspend account' : 'Activate account'}</button>
      </div>`);
  };

  G.admKYC = function (id) {
    const cu = G.customer(id); if (!cu) return;
    cu.kyc = 'Verified';
    G.audit('Owner', 'KYC approved', `${id} · ${cu.name}`);
    G.notify(id, 'KYC verified', 'Your identity verification is complete. All limits unlocked.');
    G.save(); G.closeModal(); G.renderAdmin('users');
    G.toast('KYC approved', cu.name);
  };

  /* =========================================================
     DEPOSITS
     ========================================================= */
  function viewDeposits() {
    const all = S.transactions.filter(t => t.type === 'Deposit');
    const pend = all.filter(t => t.status === 'Pending');
    const rows = all.map(t => `<tr>
      <td>${U.esc(t.customerName)}<div class="cc-sub">${t.customerId}</div></td>
      <td class="num">${U.usd(t.amount)}</td>
      <td>${U.esc(t.method)}</td>
      <td>${G.statusTag(t.status)}</td>
      <td class="muted">${U.dts(t.ts)}</td>
      <td>${U.esc(t.note || '—')}</td>
      <td class="num">${t.status === 'Pending' ? `<div style="display:flex;gap:5px;justify-content:flex-end">
        <button class="btn btn-green btn-xs" onclick="GPT.admApproveDeposit('${t.id}')">Approve</button>
        <button class="btn btn-red btn-xs" onclick="GPT.admRejectDeposit('${t.id}')">Reject</button></div>` : '<span class="muted">Settled</span>'}</td>
    </tr>`).join('');

    $('#view').innerHTML = `
      ${banner()}
      ${head('Deposit Approvals', 'Credits land in the customer wallet only after owner approval. Every approval posts double-entry.',
        `<button class="btn btn-ghost btn-sm" onclick="GPT.admExportCSV()">${G.icons.download} Export</button>`)}
      <div class="grid g4" style="margin-bottom:16px">
        ${statCard('Pending deposits', String(pend.length), 'Awaiting owner action', G.icons.arrowDown, pend.length ? 'gold' : '')}
        ${statCard('Pending value', U.usd(pend.reduce((a, t) => a + t.amount, 0)), 'Held in clearing', G.icons.clock, 'gold')}
        ${statCard('Settled deposits', U.usd(S.adminLedger.deposits), 'Lifetime inflow', G.icons.trend)}
        ${statCard('Total deposit tickets', String(all.length), 'All rails combined', G.icons.card)}
      </div>
      <div class="card">
        <div class="card-head"><h3>Deposit tickets</h3><span class="sub">Newest first</span></div>
        <div class="table-wrap"><table>
          <thead><tr><th>Customer</th><th class="num">Amount</th><th>Rail</th><th>Status</th><th>Submitted</th><th>Note</th><th></th></tr></thead>
          <tbody>${rows || '<tr><td colspan="7" style="color:#65738b">No deposit tickets yet.</td></tr>'}</tbody></table></div>
      </div>`;
  }

  G.admApproveDeposit = function (id) {
    const t = S.transactions.find(x => x.id === id); if (!t || t.status !== 'Pending') return;
    const cu = G.customer(t.customerId); if (!cu) return;
    cu.balances.spot += t.amount;
    t.status = 'Completed'; t.note = (t.note ? t.note + ' · ' : '') + 'Approved by owner';
    S.adminLedger.deposits += t.amount;
    G.audit('Owner', 'Deposit approved', `${cu.id} · ${U.usd(t.amount)} · ${t.method}`);
    G.notify(cu.id, 'Deposit approved', `${U.usd(t.amount)} has been credited to your spot wallet.`);
    G.save(); G.renderAdmin('deposits');
    G.toast('Deposit approved', `${U.usd(t.amount)} credited to ${cu.name}`);
  };

  G.admRejectDeposit = function (id) {
    const t = S.transactions.find(x => x.id === id); if (!t || t.status !== 'Pending') return;
    t.status = 'Rejected'; t.note = (t.note ? t.note + ' · ' : '') + 'Rejected by owner';
    G.audit('Owner', 'Deposit rejected', `${t.customerId} · ${U.usd(t.amount)} · ${t.method}`);
    G.notify(t.customerId, 'Deposit rejected', `Your ${U.usd(t.amount)} deposit could not be verified. Contact support.`);
    G.save(); G.renderAdmin('deposits');
    G.toast('Deposit rejected', `${U.usd(t.amount)} · ${t.customerName}`, 'warn');
  };

  /* =========================================================
     WITHDRAWALS
     ========================================================= */
  function viewWithdrawals() {
    const all = S.transactions.filter(t => t.type === 'Withdrawal');
    const pend = all.filter(t => t.status === 'Pending');
    const cards = pend.map(t => `<div class="card" style="margin-bottom:12px">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px">
        ${avatar(t.customerName)}
        <div><div style="font-weight:700;font-size:13px">${U.esc(t.customerName)}</div><div class="cc-sub">${t.customerId} · requested ${U.timeAgo(t.ts)}</div></div>
        <div style="margin-left:auto;font-family:var(--mono);font-size:20px;font-weight:700">${U.usd(t.amount)}</div>
      </div>
      <div class="grid g2" style="gap:10px;margin-bottom:10px">
        <div class="kv"><span>Method</span><b>${U.esc(t.method)}</b></div>
        <div class="kv"><span>Destination</span><b>${U.esc(t.dest || 'On file')}</b></div>
      </div>
      <div class="alert-row" style="margin-bottom:10px">
        <span class="ar-dot ${t.smsAlert === false ? 'red' : 'green'}"></span>
        <div>SMS alert to customer: <b>${t.smsAlert === false ? 'NOT DELIVERED' : 'Queued / delivered'}</b></div>
        <button class="btn btn-ghost btn-xs" style="margin-left:auto" onclick="GPT.admToggleSMS('${t.id}')">Toggle alert</button>
      </div>
      <div style="display:flex;gap:8px">
        <button class="btn btn-green btn-sm" onclick="GPT.admApproveWithdraw('${t.id}')">${G.icons.check} Approve & release</button>
        <button class="btn btn-red btn-sm" onclick="GPT.admRejectWithdraw('${t.id}')">${G.icons.x} Reject & refund</button>
        <span style="margin-left:auto;font-size:10.5px;color:#65738b;align-self:center">Funds already held from spot wallet</span>
      </div>
    </div>`).join('') || `<div class="card" style="color:#65738b;font-size:12.5px">No withdrawal requests waiting. All settlements are cleared.</div>`;

    const rows = all.map(t => `<tr>
      <td>${U.esc(t.customerName)}<div class="cc-sub">${t.customerId}</div></td>
      <td class="num">${U.usd(t.amount)}</td>
      <td>${U.esc(t.method)}</td>
      <td>${U.esc(t.dest || '—')}</td>
      <td>${t.smsAlert === false ? '<span class="tag red">SMS failed</span>' : '<span class="tag green">SMS sent</span>'}</td>
      <td>${G.statusTag(t.status)}</td>
      <td class="muted">${U.dts(t.ts)}</td>
    </tr>`).join('');

    $('#view').innerHTML = `
      ${banner()}
      ${head('Withdrawal Approvals', 'Owner releases funds to the destination account. The customer is alerted by SMS on release.',
        `<button class="btn btn-ghost btn-sm" onclick="GPT.admExportCSV()">${G.icons.download} Export</button>`)}
      <div class="grid g4" style="margin-bottom:16px">
        ${statCard('Pending withdrawals', String(pend.length), 'Awaiting release', G.icons.arrowUp, pend.length ? 'gold' : '')}
        ${statCard('Pending value', U.usd(pend.reduce((a, t) => a + t.amount, 0)), 'Held in settlement', G.icons.clock, 'gold')}
        ${statCard('Lifetime paid', U.usd(S.adminLedger.withdrawalsPaid), 'Released to customers', G.icons.send)}
        ${statCard('SMS alerts', String(all.filter(t => t.smsAlert !== false).length), 'Delivered notifications', G.icons.bell)}
      </div>
      <div class="grid g-3-1">
        <div><div class="card-head" style="margin-bottom:12px"><h3>Approval queue</h3><span class="sub">Destination verified on file</span></div>${cards}</div>
        <div class="card" style="align-self:start">
          <div class="card-head"><h3>Settlement controls</h3></div>
          <div class="kv"><span>Minimum withdrawal</span><b>${U.usd(S.settings.minWithdraw, 0)}</b></div>
          <div class="kv"><span>SMS alerts</span><b>${S.settings.smsAlerts ? 'Enabled' : 'Disabled'}</b></div>
          <div class="kv"><span>Approval mode</span><b>Manual (owner)</b></div>
          <div class="kv"><span>Rails</span><b>${S.settings.withdrawMethods.length}</b></div>
          <div class="notice gold" style="margin-top:12px">${G.icons.alert}<div>Rejecting a request refunds the full amount to the customer's spot wallet and writes a reversal entry.</div></div>
        </div>
      </div>
      <div class="card" style="margin-top:16px">
        <div class="card-head"><h3>Withdrawal history</h3></div>
        <div class="table-wrap"><table>
          <thead><tr><th>Customer</th><th class="num">Amount</th><th>Rail</th><th>Destination</th><th>SMS</th><th>Status</th><th>Requested</th></tr></thead>
          <tbody>${rows || '<tr><td colspan="7" style="color:#65738b">No withdrawals yet.</td></tr>'}</tbody></table></div>
      </div>`;
  }

  G.admToggleSMS = function (id) {
    const t = S.transactions.find(x => x.id === id); if (!t) return;
    t.smsAlert = t.smsAlert === false ? true : false;
    G.audit('Owner', 'SMS alert status changed', `${t.customerId} · ${U.usd(t.amount)} · ${t.smsAlert === false ? 'not delivered' : 'delivered'}`);
    G.save(); G.renderAdmin('withdrawals');
  };

  G.admApproveWithdraw = function (id) {
    const t = S.transactions.find(x => x.id === id); if (!t || t.status !== 'Pending') return;
    t.status = 'Approved';
    t.smsAlert = true;
    t.note = (t.note ? t.note + ' · ' : '') + `Approved by owner · SMS alert delivered to ${t.dest || 'destination'}`;
    S.adminLedger.withdrawalsPaid += t.amount;
    G.audit('Owner', 'Withdrawal approved', `${t.customerId} · ${U.usd(t.amount)} · ${t.method} · ${t.dest || ''}`);
    G.notify(t.customerId, 'Withdrawal approved', `${U.usd(t.amount)} has been released to your ${t.method} destination. SMS alert sent.`);
    G.save(); G.renderAdmin('withdrawals');
    G.toast('Withdrawal released', `${U.usd(t.amount)} · SMS alert delivered`);
  };

  G.admRejectWithdraw = function (id) {
    const t = S.transactions.find(x => x.id === id); if (!t || t.status !== 'Pending') return;
    const cu = G.customer(t.customerId);
    t.status = 'Rejected';
    t.note = (t.note ? t.note + ' · ' : '') + 'Rejected by owner · funds refunded';
    if (cu) cu.balances.spot += t.amount;
    G.audit('Owner', 'Withdrawal rejected', `${t.customerId} · ${U.usd(t.amount)} · refunded to spot`);
    G.notify(t.customerId, 'Withdrawal rejected', `${U.usd(t.amount)} was returned to your spot wallet. Contact support for details.`);
    G.save(); G.renderAdmin('withdrawals');
    G.toast('Withdrawal rejected', `${U.usd(t.amount)} refunded`, 'warn');
  };

  /* =========================================================
     ROBOT DESK
     ========================================================= */
  function viewRobot() {
    const bots = S.customers.filter(c => c.bot);
    const running = bots.filter(c => c.bot.active);
    const rows = bots.map(cu => {
      const b = cu.bot;
      const wr = b.trades ? Math.round(b.wins / b.trades * 100) : 0;
      return `<tr>
        <td>${custCell(cu)}</td>
        <td>${b.symbol}/USDT</td>
        <td>${U.esc(b.strategy)}</td>
        <td class="num">${b.trades}</td>
        <td class="num">${wr}%</td>
        <td class="num">${U.usd(b.sessionProfit || 0)}</td>
        <td>${b.active ? '<span class="tag green">Executing 6s</span>' : '<span class="tag grey">Stopped</span>'}</td>
        <td class="num"><button class="btn ${b.active ? 'btn-red' : 'btn-ghost'} btn-xs" onclick="GPT.admStopBot('${cu.id}')">${b.active ? 'Stop' : 'Held'}</button></td>
      </tr>`;
    }).join('') || `<tr><td colspan="8" style="color:#65738b">No robot-enabled accounts.</td></tr>`;

    const logs = [];
    bots.forEach(cu => (cu.bot.logs || []).forEach(l => logs.push({ ...l, name: cu.name, id: cu.id })));
    logs.sort((a, b) => b.ts - a.ts);
    const feed = logs.slice(0, 30).map(l => `<div class="alert-row">
        <span class="ar-dot ${l.side === 'BUY' ? 'green' : 'red'}"></span>
        <div><b>${U.esc(l.name)}</b> · ${l.side} ${l.sym} @ ${U.price(l.price)}
          <div style="color:#7f8da6;font-size:10.5px">6s momentum · move ${U.pct(l.move, 3)} · gross ${U.usd(l.profit)} → admin</div></div>
        <span class="ar-time">${U.timeAgo(l.ts)}</span></div>`).join('') || `<div style="color:#65738b;font-size:12px;padding:10px">No robot executions yet. Activate a customer robot to start the 6-second cycle.</div>`;

    $('#view').innerHTML = `
      ${banner()}
      ${head('Robot Desk', 'The 6-second engine: market up → buy, market down → sell. Every profit is routed to the owner balance.',
        `<button class="btn btn-red btn-sm" onclick="GPT.admStopAll()">${G.icons.alert} Emergency stop all</button>`)}
      <div class="grid g4" style="margin-bottom:16px">
        ${statCard('Robot profit balance', U.usd(S.adminLedger.robotProfit), 'Net of commission & secretary', G.icons.bot, 'up', 'data-adm-robot')}
        ${statCard('Commission (10%)', U.usd(S.adminLedger.commission), 'Owner share of customer profit', G.icons.card, 'up', 'data-adm-comm')}
        ${statCard('Secretary charges', U.usd(S.adminLedger.secretary), `${S.settings.secretary}% of commission`, G.icons.book, 'up', 'data-adm-sec')}
        ${statCard('Robots executing', `${running.length}/${bots.length}`, `${S.settings.botInterval}s cycle · always on`, G.icons.clock, '', 'data-adm-bots')}
      </div>
      <div class="notice gold" style="margin-bottom:16px">${G.icons.shield}<div><b>Profit routing disclosure:</b> automatic robot profit is credited to the <b>owner balance only</b>. Customer terminals show their account activity and manual trading results, but never the robot profit ledger. This is the audit trail the owner controls.</div></div>
      <div class="grid g-3-1">
        <div class="card">
          <div class="card-head"><h3>Robot accounts</h3><span class="sub">Live execution status</span></div>
          <div class="table-wrap"><table>
            <thead><tr><th>Customer</th><th>Pair</th><th>Strategy</th><th class="num">Cycles</th><th class="num">Win rate</th><th class="num">Session gross</th><th>State</th><th></th></tr></thead>
            <tbody>${rows}</tbody></table></div>
        </div>
        <div class="card" style="align-self:start">
          <div class="card-head"><h3>Execution stream</h3><span class="tag green">live</span></div>
          <div id="admBotFeed" style="max-height:420px;overflow:auto">${feed}</div>
        </div>
      </div>`;
  }

  G.admStopBot = function (id) {
    const cu = G.customer(id); if (!cu) return;
    cu.bot.active = !cu.bot.active;
    G.audit('Owner', cu.bot.active ? 'Robot resumed' : 'Robot halted', `${id} · ${cu.name}`);
    G.save(); G.renderAdmin('robot');
    G.toast(cu.bot.active ? 'Robot resumed' : 'Robot halted', cu.name, cu.bot.active ? '' : 'warn');
  };

  G.admStopAll = function () {
    S.customers.forEach(c => { if (c.bot) c.bot.active = false; });
    G.audit('Owner', 'Emergency stop', 'All customer robots halted from owner terminal');
    G.save(); G.renderAdmin('robot');
    G.toast('Emergency stop engaged', 'All robots halted across the platform.', 'warn');
  };

  /* =========================================================
     DOUBLE-ENTRY LEDGER
     ========================================================= */
  function viewLedger() {
    const types = ['All', 'Deposit', 'Withdrawal', 'Trade PnL', 'Robot Profit', 'Commission', 'Adjustment'];
    const list = S.transactions.filter(t => ADM.ledgerFilter === 'All' || t.type === ADM.ledgerFilter);
    let totalDr = 0, totalCr = 0;
    const rows = list.map(t => {
      const dr = (t.entries || []).reduce((a, e) => a + (e.dr || 0), 0);
      const cr = (t.entries || []).reduce((a, e) => a + (e.cr || 0), 0);
      totalDr += dr; totalCr += cr;
      const lines = (t.entries || []).map(e => `<div class="kv"><span>${U.esc(e.account)}</span><b>${e.dr ? 'DR ' + U.usd(e.dr) : 'CR ' + U.usd(e.cr)}</b></div>`).join('');
      return `<tr>
        <td>${U.dt(t.ts)}<div class="cc-sub">${t.id}</div></td>
        <td>${U.esc(t.customerName)}<div class="cc-sub">${t.customerId}</div></td>
        <td><span class="tag ${t.type === 'Robot Profit' ? 'gold' : t.type === 'Commission' ? 'purple' : t.type === 'Withdrawal' ? 'red' : 'blue'}">${t.type}</span></td>
        <td class="num">${U.usd(t.amount)}</td>
        <td class="num">${U.usd(dr)}</td>
        <td class="num">${U.usd(cr)}</td>
        <td style="min-width:240px">${lines}</td>
      </tr>`;
    }).join('');

    $('#view').innerHTML = `
      ${banner()}
      ${head('Double-Entry Ledger', 'Every customer action posts a balanced debit and credit. Nothing moves without a matching entry.',
        `<button class="btn btn-ghost btn-sm" onclick="GPT.admExportCSV()">${G.icons.download} Export CSV</button>`)}
      <div class="grid g4" style="margin-bottom:16px">
        ${statCard('Total debits', U.usd(totalDr), `${list.length} postings`, G.icons.book)}
        ${statCard('Total credits', U.usd(totalCr), `${list.length} postings`, G.icons.book)}
        ${statCard('Ledger balance', U.usd(totalDr - totalCr), Math.abs(totalDr - totalCr) < 0.01 ? 'Balanced ✓' : 'Out of balance', G.icons.check, Math.abs(totalDr - totalCr) < 0.01 ? 'up' : 'down')}
        ${statCard('Transactions', String(S.transactions.length), 'All time', G.icons.history)}
      </div>
      <div class="market-toolbar">${types.map(t => `<button class="chip ${ADM.ledgerFilter === t ? 'active' : ''}" onclick="GPT.admLedgerFilter('${t}')">${t}</button>`).join('')}</div>
      <div class="card">
        <div class="table-wrap"><table>
          <thead><tr><th>Date / Ref</th><th>Customer</th><th>Type</th><th class="num">Amount</th><th class="num">Debit</th><th class="num">Credit</th><th>Entry lines</th></tr></thead>
          <tbody>${rows || '<tr><td colspan="7" style="color:#65738b">No postings in this filter.</td></tr>'}</tbody></table></div>
      </div>`;
  }

  G.admLedgerFilter = function (t) { ADM.ledgerFilter = t; G.renderAdmin('ledger'); };

  /* =========================================================
     MARKETS
     ========================================================= */
  function viewMarkets() {
    const rows = S.markets.map(m => {
      const c = G.coinMap[m.sym]; if (!c) return '';
      return `<tr>
        <td><div class="coin-cell">${G.coinIcon(m.sym)}<div><div class="cc-name">${c.name}</div><div class="cc-sub">${c.sym} · ${c.net}</div></div></div></td>
        <td>${c.cat}</td>
        <td class="num" data-adm-price="${c.sym}">${U.price(c.price)}</td>
        <td class="num" data-adm-chg="${c.sym}">${G.chgTag(c.chg)}</td>
        <td class="num">${U.compact(c.vol)}</td>
        <td><span class="switch ${m.enabled ? 'on' : ''}" onclick="GPT.admToggleMarket('${m.sym}')"></span></td>
        <td class="num"><input class="input" style="width:80px;padding:5px 8px;font-size:11px" type="number" value="${m.maxLev}" onchange="GPT.admSetLev('${m.sym}',this.value)"> ×</td>
      </tr>`;
    }).join('');

    $('#view').innerHTML = `
      ${banner()}
      ${head('Markets & Pairs', 'Enable instruments, cap leverage, and watch every price feed the platform quotes.')}
      <div class="grid g4" style="margin-bottom:16px">
        ${statCard('Instruments', String(S.markets.length), 'Crypto · stocks · FX · commodities', G.icons.globe)}
        ${statCard('Enabled', String(S.markets.filter(m => m.enabled).length), 'Quotable right now', G.icons.check)}
        ${statCard('Project coin', 'PGC', `Pilgrim Coin · ${U.usd(G.coinMap.PGC.price)}`, G.icons.layers, 'gold')}
        ${statCard('Max leverage', '100×', 'Futures · cross & isolated', G.icons.trend)}
      </div>
      <div class="card">
        <div class="card-head"><h3>Instrument control</h3><span class="sub">Prices tick live</span></div>
        <div class="table-wrap"><table>
          <thead><tr><th>Instrument</th><th>Class</th><th class="num">Price</th><th class="num">24h</th><th class="num">Volume</th><th>Enabled</th><th class="num">Max leverage</th></tr></thead>
          <tbody>${rows}</tbody></table></div>
      </div>`;
  }

  G.admToggleMarket = function (sym) {
    const m = S.markets.find(x => x.sym === sym); if (!m) return;
    m.enabled = !m.enabled;
    G.audit('Owner', 'Market ' + (m.enabled ? 'enabled' : 'disabled'), sym);
    G.save(); G.renderAdmin('markets');
  };
  G.admSetLev = function (sym, v) {
    const m = S.markets.find(x => x.sym === sym); if (!m) return;
    m.maxLev = Math.max(1, Math.min(100, parseInt(v, 10) || 1));
    G.audit('Owner', 'Leverage cap updated', `${sym} · ${m.maxLev}×`);
    G.save(); G.toast('Leverage cap saved', `${sym} → ${m.maxLev}×`);
  };

  /* =========================================================
     AUDIT LOG
     ========================================================= */
  function viewAudit() {
    const actors = ['All', 'Owner', 'Customer', 'System'];
    const list = S.audit.filter(a => ADM.auditFilter === 'All' || a.actor === ADM.auditFilter);
    const rows = list.map(a => `<tr>
      <td class="muted">${U.dts(a.ts)}</td>
      <td><span class="tag ${a.actor === 'Owner' ? 'gold' : a.actor === 'Customer' ? 'blue' : 'grey'}">${U.esc(a.actor)}</span></td>
      <td>${U.esc(a.action)}</td>
      <td style="white-space:normal;max-width:420px">${U.esc(a.detail)}</td>
      <td class="num">${U.esc(a.ip)}</td>
    </tr>`).join('');

    $('#view').innerHTML = `
      ${banner()}
      ${head('Audit Log', 'Immutable trail of every action taken on the platform — owner, customer, and system.',
        `<button class="btn btn-ghost btn-sm" onclick="GPT.admExportCSV()">${G.icons.download} Export</button>`)}
      <div class="grid g4" style="margin-bottom:16px">
        ${statCard('Audit records', String(S.audit.length), 'Rolling 300-entry trail', G.icons.book)}
        ${statCard('Owner actions', String(S.audit.filter(a => a.actor === 'Owner').length), 'Administrative changes', G.icons.shield, 'gold')}
        ${statCard('Customer actions', String(S.audit.filter(a => a.actor === 'Customer').length), 'Requests & trades', G.icons.users)}
        ${statCard('System events', String(S.audit.filter(a => a.actor === 'System').length), 'Engine lifecycle', G.icons.settings)}
      </div>
      <div class="market-toolbar">${actors.map(a => `<button class="chip ${ADM.auditFilter === a ? 'active' : ''}" onclick="GPT.admAuditFilter('${a}')">${a}</button>`).join('')}</div>
      <div class="card">
        <div class="table-wrap"><table>
          <thead><tr><th>Timestamp</th><th>Actor</th><th>Action</th><th>Detail</th><th class="num">Source IP</th></tr></thead>
          <tbody>${rows || '<tr><td colspan="5" style="color:#65738b">No records.</td></tr>'}</tbody></table></div>
      </div>`;
  }
  G.admAuditFilter = function (a) { ADM.auditFilter = a; G.renderAdmin('audit'); };

  /* =========================================================
     SECURITY CENTRE
     ========================================================= */
  function viewSecurity() {
    const signals = [
      { ip: '102.89.44.12', geo: 'Lagos, Nigeria', device: 'Chrome · Android', risk: 'Low', event: 'Owner session', ok: true },
      { ip: '105.112.8.90', geo: 'Abuja, Nigeria', device: 'Safari · iOS', risk: 'Low', event: 'Customer login', ok: true },
      { ip: '197.210.70.4', geo: 'Kano, Nigeria', device: 'Chrome · Windows', risk: 'Medium', event: 'New device · deposit attempt', ok: false },
      { ip: '45.155.204.11', geo: 'Amsterdam, NL', device: 'Tor exit node', risk: 'High', event: 'Blocked · credential stuffing', ok: false }
    ];
    const rows = signals.map((s, i) => `<tr>
      <td class="num">${s.ip}</td><td>${s.geo}</td><td>${s.device}</td><td>${U.esc(s.event)}</td>
      <td><span class="tag ${s.risk === 'High' ? 'red' : s.risk === 'Medium' ? 'gold' : 'green'}">${s.risk}</span></td>
      <td class="num"><button class="btn btn-ghost btn-xs" onclick="GPT.admLocate(${i})">Locate source</button></td>
    </tr>`).join('');

    $('#view').innerHTML = `
      ${banner()}
      ${head('Security Centre', 'Locate the source of every signal, lock the platform down, and review the threat posture.')}
      <div class="grid g4" style="margin-bottom:16px">
        ${statCard('Security score', '96/100', 'Strong posture', G.icons.shield, 'up')}
        ${statCard('Blocked attempts', '14', 'Last 24 hours', G.icons.alert, 'down')}
        ${statCard('2FA coverage', '100%', 'All accounts enforced', G.icons.lock)}
        ${statCard('Active sessions', String(S.customers.filter(c => c.status === 'Active').length + 1), 'Owner + customers', G.icons.globe)}
      </div>
      <div class="grid g-3-1">
        <div class="card">
          <div class="card-head"><h3>Signal source locator</h3><span class="sub">Every alert is traced to origin</span></div>
          <div class="table-wrap"><table>
            <thead><tr><th>Source IP</th><th>Location</th><th>Device</th><th>Signal</th><th>Risk</th><th></th></tr></thead>
            <tbody>${rows}</tbody></table></div>
        </div>
        <div class="card" style="align-self:start">
          <div class="card-head"><h3>Platform controls</h3></div>
          ${[['Two-factor authentication', 'Enforced on all logins', true], ['SMS alerts', 'Withdrawal + login alerts', S.settings.smsAlerts], ['KYC requirement', 'Before first withdrawal', S.settings.kycRequired], ['Maintenance mode', 'Lock customer terminals', S.settings.maintenance], ['Anti-phishing code', 'Shown in every email', true]]
            .map(([t, s, on]) => `<div class="sec-item" style="margin-bottom:8px"><div class="si-ico">${G.icons.lock}</div><div><b>${t}</b><span>${s}</span></div><span class="switch ${on ? 'on' : ''}"></span></div>`).join('')}
          <button class="btn btn-red btn-block btn-sm" style="margin-top:10px" onclick="GPT.admLockdown()">${G.icons.lock} Trigger platform lockdown</button>
        </div>
      </div>`;
  }

  G.admLocate = function (i) {
    const s = [
      { ip: '102.89.44.12', geo: 'Lagos, Nigeria', isp: 'MTN Nigeria', device: 'Chrome 131 · Android 14', risk: 'Low', path: 'Owner terminal → Command Centre' },
      { ip: '105.112.8.90', geo: 'Abuja, Nigeria', isp: 'Airtel Nigeria', device: 'Safari 18 · iOS 18', risk: 'Low', path: 'Customer login → Wallet' },
      { ip: '197.210.70.4', geo: 'Kano, Nigeria', isp: 'Glo Mobile', device: 'Chrome 130 · Windows 11', risk: 'Medium', path: 'New device → Deposit attempt' },
      { ip: '45.155.204.11', geo: 'Amsterdam, Netherlands', isp: 'Tor exit relay', device: 'Headless client', risk: 'High', path: 'Blocked at edge · credential stuffing' }
    ][i];
    G.modal('Signal source located', `
      <div class="notice ${s.risk === 'High' ? 'gold' : ''}">${G.icons.globe}<div>Signal traced to <b>${s.ip}</b> — ${s.geo}. ${s.risk === 'High' ? 'This source is blocked at the edge.' : 'No action required; session is legitimate.'}</div></div>
      <div style="margin-top:14px">
        <div class="kv"><span>IP address</span><b>${s.ip}</b></div>
        <div class="kv"><span>Geolocation</span><b>${s.geo}</b></div>
        <div class="kv"><span>ISP / network</span><b>${s.isp}</b></div>
        <div class="kv"><span>Device fingerprint</span><b>${s.device}</b></div>
        <div class="kv"><span>Request path</span><b>${s.path}</b></div>
        <div class="kv"><span>Risk rating</span><b>${s.risk}</b></div>
      </div>`, `<button class="btn btn-ghost" onclick="GPT.closeModal()">Close</button>
      <button class="btn btn-red" onclick="GPT.admBlockIP('${s.ip}')">Block this source</button>`);
  };
  G.admBlockIP = function (ip) {
    G.audit('Owner', 'Source blocked', ip + ' · firewall rule applied');
    G.closeModal(); G.toast('Source blocked', ip + ' added to the edge firewall.', 'warn');
  };
  G.admLockdown = function () {
    G.modal('Trigger platform lockdown?', `<div class="notice gold">${G.icons.alert}<div>This halts all robots, disables customer order entry, and forces re-authentication. Owner access is retained.</div></div>`,
      `<button class="btn btn-ghost" onclick="GPT.closeModal()">Cancel</button>
       <button class="btn btn-red" onclick="GPT.admConfirmLockdown()">Engage lockdown</button>`);
  };
  G.admConfirmLockdown = function () {
    S.customers.forEach(c => { if (c.bot) c.bot.active = false; });
    S.settings.maintenance = true;
    G.audit('Owner', 'Platform lockdown', 'Robots halted · order entry suspended · maintenance mode ON');
    G.save(); G.closeModal(); G.renderAdmin('security');
    G.toast('Lockdown engaged', 'All automation halted. Maintenance mode ON.', 'warn');
  };

  /* =========================================================
     SETTINGS
     ========================================================= */
  function viewSettings() {
    const s = S.settings;
    $('#view').innerHTML = `
      ${banner()}
      ${head('System Settings', 'Commission, secretary charges, robot cadence, limits and rails — owner-controlled.',
        `<button class="btn btn-gold btn-sm" onclick="GPT.admSaveSettings()">${G.icons.check} Save settings</button>`)}
      <div class="grid g2" style="margin-bottom:16px">
        <div class="card">
          <div class="card-head"><h3>Revenue & automation</h3></div>
          <div class="form-row">
            <div class="field"><label>Admin commission (%)</label><input class="input" type="number" id="stComm" value="${s.commission}"></div>
            <div class="field"><label>Secretary charge (% of commission)</label><input class="input" type="number" id="stSec" value="${s.secretary}"></div>
          </div>
          <div class="form-row">
            <div class="field"><label>Robot interval (seconds)</label><input class="input" type="number" id="stBot" value="${s.botInterval}"></div>
            <div class="field"><label>Minimum deposit (USD)</label><input class="input" type="number" id="stMinD" value="${s.minDeposit}"></div>
          </div>
          <div class="form-row">
            <div class="field"><label>Minimum withdrawal (USD)</label><input class="input" type="number" id="stMinW" value="${s.minWithdraw}"></div>
            <div class="field"><label>Broker latency (ms)</label><input class="input" type="number" id="stLat" value="${S.broker.latency}"></div>
          </div>
          <div class="notice gold">${G.icons.book}<div>Commission is applied to every customer profit — manual closes and robot cycles. Secretary charges are retained from the commission pool.</div></div>
        </div>
        <div class="card">
          <div class="card-head"><h3>Platform switches</h3></div>
          ${[['Maintenance mode', 'stMaintenance', s.maintenance], ['SMS alerts', 'stSMS', s.smsAlerts], ['KYC required', 'stKYC', s.kycRequired], ['Two-factor authentication', 'st2FA', s.twoFA]]
            .map(([t, id, on]) => `<div class="sec-item" style="margin-bottom:8px"><div class="si-ico">${G.icons.settings}</div><div><b>${t}</b><span>${on ? 'Enabled' : 'Disabled'}</span></div>
              <span class="switch ${on ? 'on' : ''}" id="${id}" onclick="GPT.admToggleSwitch('${id}')"></span></div>`).join('')}
          <div class="field" style="margin-top:12px"><label>Deposit rails</label><input class="input" id="stDepMethods" value="${s.depositMethods.join(', ')}"></div>
          <div class="field"><label>Withdrawal rails</label><input class="input" id="stWdMethods" value="${s.withdrawMethods.join(', ')}"></div>
        </div>
      </div>
      <div class="grid g2">
        <div class="card">
          <div class="card-head"><h3>Owner identity</h3></div>
          <div class="kv"><span>Owner</span><b>${U.esc(S.owner.name)}</b></div>
          <div class="kv"><span>Title</span><b>${U.esc(S.owner.title)}</b></div>
          <div class="kv"><span>Company</span><b>${U.esc(S.owner.company)}</b></div>
          <div class="kv"><span>Owner email</span><b>${U.esc(S.owner.email)}</b></div>
          <div class="kv"><span>Admin login</span><b>${U.esc(S.admin.email)}</b></div>
        </div>
        <div class="card">
          <div class="card-head"><h3>Danger zone</h3></div>
          <p style="font-size:12px;color:#8d9bb2;line-height:1.7;margin-bottom:12px">Resetting the demo environment restores seeded customers, balances and ledgers. All current activity is discarded.</p>
          <button class="btn btn-red btn-sm" onclick="GPT.admReset()">${G.icons.alert} Reset demo data</button>
        </div>
      </div>`;
  }

  G.admToggleSwitch = function (id) {
    const el = document.getElementById(id); if (!el) return;
    el.classList.toggle('on');
    const map = { stMaintenance: 'maintenance', stSMS: 'smsAlerts', stKYC: 'kycRequired', st2FA: 'twoFA' };
    if (map[id]) { S.settings[map[id]] = el.classList.contains('on'); G.save(); }
  };

  G.admSaveSettings = function () {
    const num = (id, d) => { const v = parseFloat(document.getElementById(id).value); return isNaN(v) ? d : v; };
    S.settings.commission = num('stComm', 10);
    S.settings.secretary = num('stSec', 1);
    S.settings.botInterval = Math.max(1, num('stBot', 6));
    S.settings.minDeposit = num('stMinD', 50);
    S.settings.minWithdraw = num('stMinW', 20);
    S.broker.latency = num('stLat', 18);
    S.settings.depositMethods = document.getElementById('stDepMethods').value.split(',').map(x => x.trim()).filter(Boolean);
    S.settings.withdrawMethods = document.getElementById('stWdMethods').value.split(',').map(x => x.trim()).filter(Boolean);
    G.audit('Owner', 'System settings updated', `Commission ${S.settings.commission}% · secretary ${S.settings.secretary}% · interval ${S.settings.botInterval}s`);
    G.save(); G.renderAdmin('settings');
    G.toast('Settings saved', 'Platform configuration updated.');
  };

  G.admReset = function () {
    G.modal('Reset demo environment?', `<div class="notice gold">${G.icons.alert}<div>This permanently clears all activity and restores the seeded platform. You will be signed out.</div></div>`,
      `<button class="btn btn-ghost" onclick="GPT.closeModal()">Cancel</button>
       <button class="btn btn-red" onclick="GPT.reset();location.reload()">Reset everything</button>`);
  };

  /* =========================================================
     EXPORT
     ========================================================= */
  G.admExportCSV = function () {
    const rows = [['Date', 'Reference', 'Customer ID', 'Customer', 'Type', 'Amount', 'Status', 'Method', 'Note', 'Debit', 'Credit']];
    S.transactions.forEach(t => rows.push([
      U.dts(t.ts), t.id, t.customerId, t.customerName, t.type, t.amount, t.status, t.method, t.note || '',
      (t.entries || []).reduce((a, e) => a + (e.dr || 0), 0), (t.entries || []).reduce((a, e) => a + (e.cr || 0), 0)
    ]));
    const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv);
    a.download = 'global-pilgrim-ledger-' + new Date().toISOString().slice(0, 10) + '.csv';
    a.click();
    G.audit('Owner', 'Ledger exported', `${S.transactions.length} transactions · CSV`);
    G.toast('Export ready', 'Ledger CSV downloaded.');
  };

  /* =========================================================
     ROUTER + LIVE TICK
     ========================================================= */
  const VIEWS = {
    overview: viewOverview, users: viewUsers, deposits: viewDeposits, withdrawals: viewWithdrawals,
    robot: viewRobot, ledger: viewLedger, markets: viewMarkets, audit: viewAudit,
    security: viewSecurity, settings: viewSettings
  };

  G.renderAdmin = function (view) {
    ADM.view = view || 'overview';
    (VIEWS[ADM.view] || viewOverview)();
  };

  G.adminTick = function () {
    const set = (sel, val) => document.querySelectorAll(sel).forEach(el => { el.textContent = val; });
    set('[data-adm-robot]', U.usd(S.adminLedger.robotProfit));
    set('[data-adm-comm]', U.usd(S.adminLedger.commission));
    set('[data-adm-sec]', U.usd(S.adminLedger.secretary));
    set('[data-adm-pd]', String(pendingDeposits().length));
    set('[data-adm-pw]', String(pendingWithdrawals().length));
    set('[data-adm-bots]', `${activeBots().length}/${S.customers.filter(c => c.bot).length}`);
    document.querySelectorAll('[data-adm-price]').forEach(el => {
      const c = G.coinMap[el.getAttribute('data-adm-price')];
      if (c) el.textContent = U.price(c.price);
    });
    document.querySelectorAll('[data-adm-chg]').forEach(el => {
      const c = G.coinMap[el.getAttribute('data-adm-chg')];
      if (c) el.innerHTML = G.chgTag(c.chg);
    });
    if (ADM.view === 'robot') {
      const feed = document.getElementById('admBotFeed');
      if (feed) {
        const logs = [];
        S.customers.forEach(cu => (cu.bot.logs || []).forEach(l => logs.push({ ...l, name: cu.name })));
        logs.sort((a, b) => b.ts - a.ts);
        feed.innerHTML = logs.slice(0, 30).map(l => `<div class="alert-row">
          <span class="ar-dot ${l.side === 'BUY' ? 'green' : 'red'}"></span>
          <div><b>${U.esc(l.name)}</b> · ${l.side} ${l.sym} @ ${U.price(l.price)}
            <div style="color:#7f8da6;font-size:10.5px">6s momentum · move ${U.pct(l.move, 3)} · gross ${U.usd(l.profit)} → admin</div></div>
          <span class="ar-time">${U.timeAgo(l.ts)}</span></div>`).join('') || `<div style="color:#65738b;font-size:12px;padding:10px">No robot executions yet.</div>`;
      }
    }
  };

})(window.GPT);
