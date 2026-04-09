<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>PSE Portfolio Tracker</title>
<link href="https://fonts.googleapis.com/css2?family=DM+Mono:ital,wght@0,300;0,400;0,500;1,300&family=DM+Serif+Display:ital@0;1&display=swap" rel="stylesheet">
<style>
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

:root {
  --bg: #0e0e0c;
  --bg2: #141412;
  --surface: #1a1a17;
  --surface2: #222220;
  --surface3: #2a2a27;
  --border: rgba(255,255,255,0.07);
  --border2: rgba(255,255,255,0.13);
  --text: #f0ede6;
  --text2: #9e9b92;
  --text3: #5c5a54;
  --green: #4ade80;
  --green-dim: #1a4a2e;
  --green-text: #86efac;
  --red: #f87171;
  --red-dim: #4a1a1a;
  --red-text: #fca5a5;
  --amber: #fbbf24;
  --amber-dim: #3a2a08;
  --amber-text: #fcd34d;
  --blue: #60a5fa;
  --blue-dim: #0f1f3a;
  --blue-text: #93c5fd;
  --accent: #c9a84c;
  --accent-dim: #2a2010;
  --radius: 12px;
  --radius-sm: 7px;
}

body {
  background: var(--bg);
  color: var(--text);
  font-family: 'DM Mono', monospace;
  font-size: 13px;
  min-height: 100vh;
  line-height: 1.6;
}

/* ── Layout ── */
.app { display: grid; grid-template-columns: 240px 1fr; min-height: 100vh; }

/* ── Sidebar ── */
.sidebar {
  background: var(--bg2);
  border-right: 0.5px solid var(--border2);
  padding: 1.5rem 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  position: sticky;
  top: 0;
  height: 100vh;
  overflow-y: auto;
}
.logo {
  font-family: 'DM Serif Display', serif;
  font-size: 20px;
  color: var(--accent);
  padding: 0.5rem 0.75rem 1.5rem;
  letter-spacing: -0.3px;
}
.logo span { display: block; font-size: 11px; font-family: 'DM Mono', monospace; color: var(--text3); font-style: italic; margin-top: 2px; }

.nav-section { font-size: 10px; color: var(--text3); letter-spacing: 0.12em; text-transform: uppercase; padding: 1rem 0.75rem 0.4rem; }

.nav-btn {
  display: flex; align-items: center; gap: 10px;
  padding: 0.6rem 0.75rem;
  border-radius: var(--radius-sm);
  cursor: pointer;
  color: var(--text2);
  font-size: 13px;
  font-family: 'DM Mono', monospace;
  border: none; background: none; width: 100%; text-align: left;
  transition: background 0.15s, color 0.15s;
}
.nav-btn:hover { background: var(--surface2); color: var(--text); }
.nav-btn.active { background: var(--surface3); color: var(--text); }
.nav-btn .dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }

.stock-ticker { font-size: 11px; color: var(--text3); margin-left: auto; }
.stock-pnl { font-size: 11px; margin-left: auto; }
.stock-pnl.up { color: var(--green); }
.stock-pnl.down { color: var(--red); }

.add-stock-btn {
  margin-top: auto;
  padding: 0.6rem 0.75rem;
  border: 0.5px dashed var(--border2);
  border-radius: var(--radius-sm);
  background: none;
  color: var(--text3);
  cursor: pointer;
  font-family: 'DM Mono', monospace;
  font-size: 12px;
  text-align: left;
  transition: border-color 0.15s, color 0.15s;
}
.add-stock-btn:hover { border-color: var(--accent); color: var(--accent); }

/* ── Main ── */
.main { padding: 2rem; overflow-y: auto; }

.page { display: none; }
.page.active { display: block; }

.page-header { margin-bottom: 2rem; }
.page-header h2 { font-family: 'DM Serif Display', serif; font-size: 28px; font-weight: normal; color: var(--text); letter-spacing: -0.5px; margin-bottom: 4px; }
.page-header p { color: var(--text3); font-size: 12px; }

/* ── Metric cards ── */
.metric-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; margin-bottom: 1.5rem; }
.metric-card {
  background: var(--surface);
  border: 0.5px solid var(--border);
  border-radius: var(--radius);
  padding: 1.25rem;
  transition: border-color 0.2s;
}
.metric-card:hover { border-color: var(--border2); }
.metric-card .label { font-size: 10px; color: var(--text3); text-transform: uppercase; letter-spacing: 0.1em; margin-bottom: 8px; }
.metric-card .value { font-family: 'DM Serif Display', serif; font-size: 26px; color: var(--text); letter-spacing: -0.5px; }
.metric-card .value.up { color: var(--green-text); }
.metric-card .value.down { color: var(--red-text); }
.metric-card .sub { font-size: 11px; color: var(--text3); margin-top: 4px; }
.metric-card .sub.up { color: var(--green); }
.metric-card .sub.down { color: var(--red); }

/* ── Card ── */
.card {
  background: var(--surface);
  border: 0.5px solid var(--border);
  border-radius: var(--radius);
  padding: 1.25rem 1.5rem;
  margin-bottom: 1rem;
}
.card-label { font-size: 10px; color: var(--text3); text-transform: uppercase; letter-spacing: 0.1em; margin-bottom: 1rem; }

/* ── Forms ── */
.form-grid { display: grid; gap: 10px; }
.form-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 10px; align-items: end; }
.fg { display: flex; flex-direction: column; gap: 5px; }
.fg label { font-size: 10px; color: var(--text3); text-transform: uppercase; letter-spacing: 0.08em; }
input, select {
  background: var(--surface2);
  border: 0.5px solid var(--border2);
  border-radius: var(--radius-sm);
  padding: 8px 10px;
  font-size: 13px;
  color: var(--text);
  font-family: 'DM Mono', monospace;
  outline: none;
  width: 100%;
  transition: border-color 0.15s;
}
input:focus, select:focus { border-color: var(--accent); }
select option { background: var(--surface2); }

.btn {
  padding: 9px 18px;
  border-radius: var(--radius-sm);
  font-family: 'DM Mono', monospace;
  font-size: 12px;
  cursor: pointer;
  border: 0.5px solid var(--border2);
  background: var(--surface2);
  color: var(--text2);
  transition: background 0.15s, color 0.15s, border-color 0.15s;
  white-space: nowrap;
}
.btn:hover { background: var(--surface3); color: var(--text); border-color: var(--border2); }
.btn-primary { background: var(--accent-dim); color: var(--accent); border-color: var(--accent); }
.btn-primary:hover { background: var(--accent); color: var(--bg); }
.btn-danger { background: none; border: none; color: var(--text3); cursor: pointer; font-size: 16px; padding: 2px 6px; transition: color 0.1s; font-family: 'DM Mono', monospace; }
.btn-danger:hover { color: var(--red); }

/* ── Tables ── */
.tbl { width: 100%; border-collapse: collapse; font-size: 12px; }
.tbl th { font-size: 10px; color: var(--text3); text-transform: uppercase; letter-spacing: 0.08em; text-align: left; padding: 6px 10px; border-bottom: 0.5px solid var(--border); }
.tbl td { padding: 10px; border-bottom: 0.5px solid var(--border); color: var(--text2); vertical-align: middle; }
.tbl tr:last-child td { border-bottom: none; }
.tbl tr:hover td { background: var(--surface2); }
.tbl td.num { text-align: right; font-variant-numeric: tabular-nums; }
.tbl td.up { color: var(--green); }
.tbl td.down { color: var(--red); }
.tbl td strong { color: var(--text); }

/* ── Badges ── */
.badge { display: inline-block; font-size: 10px; padding: 2px 8px; border-radius: 20px; letter-spacing: 0.05em; text-transform: uppercase; }
.badge-buy { background: var(--green-dim); color: var(--green-text); }
.badge-sell { background: var(--red-dim); color: var(--red-text); }

/* ── Profit table ── */
.ptbl { width: 100%; border-collapse: collapse; font-size: 12px; }
.ptbl th { font-size: 10px; color: var(--text3); text-transform: uppercase; letter-spacing: 0.08em; text-align: left; padding: 6px 10px; border-bottom: 0.5px solid var(--border); }
.ptbl td { padding: 9px 10px; border-bottom: 0.5px solid var(--border); font-variant-numeric: tabular-nums; }
.ptbl tr:last-child td { border-bottom: none; }
.ptbl .r-breakeven td { background: var(--amber-dim); color: var(--amber-text); }
.ptbl .r-current td { background: var(--blue-dim); color: var(--blue-text); }
.ptbl .r-target td:first-child { color: var(--green); }
.ptbl .r-target:hover td { background: var(--surface2); }

/* ── Portfolio overview table ── */
.port-row-gain td { color: var(--green); }
.port-row-loss td { color: var(--red); }

/* ── Overview chart bars ── */
.alloc-bar { height: 6px; border-radius: 3px; background: var(--accent); margin-top: 4px; transition: width 0.4s ease; }

/* ── Empty state ── */
.empty { text-align: center; padding: 3rem 1rem; color: var(--text3); font-size: 12px; font-style: italic; }

/* ── Modal ── */
.modal-bg {
  display: none;
  position: fixed; inset: 0;
  background: rgba(0,0,0,0.7);
  z-index: 100;
  align-items: center;
  justify-content: center;
}
.modal-bg.open { display: flex; }
.modal {
  background: var(--surface);
  border: 0.5px solid var(--border2);
  border-radius: var(--radius);
  padding: 1.5rem;
  width: 400px;
  max-width: 95vw;
}
.modal h3 { font-family: 'DM Serif Display', serif; font-size: 20px; font-weight: normal; margin-bottom: 1.25rem; }
.modal-footer { display: flex; gap: 8px; justify-content: flex-end; margin-top: 1.25rem; }

/* ── Animations ── */
@keyframes fadeIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
.page.active { animation: fadeIn 0.2s ease; }

/* ── Scrollbar ── */
::-webkit-scrollbar { width: 4px; height: 4px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: var(--border2); border-radius: 2px; }

/* ── Responsive ── */
@media (max-width: 700px) {
  .app { grid-template-columns: 1fr; }
  .sidebar { position: static; height: auto; flex-direction: row; flex-wrap: wrap; padding: 1rem; }
  .logo { width: 100%; padding-bottom: 0.5rem; }
  .main { padding: 1rem; }
}
</style>
</head>
<body>
<div class="app">

  <!-- Sidebar -->
  <aside class="sidebar">
    <div class="logo">Bolsa<span>PSE Portfolio Tracker · PH</span></div>

    <div class="nav-section">Views</div>
    <button class="nav-btn active" onclick="showPage('overview')" id="nav-overview">
      <span style="font-size:14px">▦</span> Overview
    </button>
    <button class="nav-btn" onclick="showPage('capital')" id="nav-capital">
      <span style="font-size:14px">◈</span> Capital
    </button>

    <div class="nav-section">Stocks</div>
    <div id="stockNavList"></div>

    <button class="add-stock-btn" onclick="openAddStock()">+ add stock</button>
  </aside>

  <!-- Main -->
  <main class="main">

    <!-- Overview Page -->
    <div class="page active" id="page-overview">
      <div class="page-header">
        <h2>Portfolio Overview</h2>
        <p id="overviewDate">—</p>
      </div>

      <div class="metric-grid">
        <div class="metric-card">
          <div class="label">initial capital</div>
          <div class="value" id="ov-capital">₱0</div>
          <div class="sub">total deployed</div>
        </div>
        <div class="metric-card">
          <div class="label">total invested</div>
          <div class="value" id="ov-invested">₱0</div>
          <div class="sub" id="ov-invested-pct">of capital</div>
        </div>
        <div class="metric-card">
          <div class="label">market value</div>
          <div class="value" id="ov-mktval">₱0</div>
          <div class="sub">at current prices</div>
        </div>
        <div class="metric-card">
          <div class="label">unrealized P&L</div>
          <div class="value" id="ov-pnl">₱0</div>
          <div class="sub" id="ov-pnl-pct">vs cost basis</div>
        </div>
        <div class="metric-card">
          <div class="label">cash remaining</div>
          <div class="value" id="ov-cash">₱0</div>
          <div class="sub" id="ov-cash-pct">undeployed</div>
        </div>
        <div class="metric-card">
          <div class="label">total return</div>
          <div class="value" id="ov-return">0%</div>
          <div class="sub">vs initial capital</div>
        </div>
      </div>

      <div class="card">
        <div class="card-label">holdings</div>
        <div id="holdingsTable"><div class="empty">No stocks tracked yet. Add a stock from the sidebar.</div></div>
      </div>

      <div class="card">
        <div class="card-label">allocation</div>
        <div id="allocTable"><div class="empty">—</div></div>
      </div>
    </div>

    <!-- Capital Page -->
    <div class="page" id="page-capital">
      <div class="page-header">
        <h2>Capital</h2>
        <p>Set your starting capital and track cash deployment</p>
      </div>

      <div class="card">
        <div class="card-label">initial capital</div>
        <div class="form-row" style="max-width:400px">
          <div class="fg">
            <label>amount (₱)</label>
            <input type="number" id="capitalInput" placeholder="e.g. 500000" step="1000" oninput="saveCapital()">
          </div>
        </div>
        <p style="margin-top:12px; font-size:12px; color:var(--text3)">This is the total cash you started with. Invested amounts are deducted automatically.</p>
      </div>

      <div class="metric-grid">
        <div class="metric-card">
          <div class="label">initial capital</div>
          <div class="value" id="cap-initial">₱0</div>
        </div>
        <div class="metric-card">
          <div class="label">total cost basis</div>
          <div class="value" id="cap-basis">₱0</div>
          <div class="sub">all open positions</div>
        </div>
        <div class="metric-card">
          <div class="label">cash remaining</div>
          <div class="value" id="cap-cash">₱0</div>
          <div class="sub" id="cap-cash-pct">—</div>
        </div>
        <div class="metric-card">
          <div class="label">realized gains</div>
          <div class="value" id="cap-realized">₱0</div>
          <div class="sub">from closed trades</div>
        </div>
      </div>
    </div>

    <!-- Stock Detail Pages (generated dynamically) -->
    <div id="stockPages"></div>

  </main>
</div>

<!-- Add Stock Modal -->
<div class="modal-bg" id="addStockModal">
  <div class="modal">
    <h3>Add Stock</h3>
    <div class="form-grid">
      <div class="fg">
        <label>PSE ticker</label>
        <select id="newStockTicker">
          <option value="">— select —</option>
          <optgroup label="Property">
            <option value="SMPH">SMPH – SM Prime Holdings</option>
            <option value="ALI">ALI – Ayala Land</option>
            <option value="MEG">MEG – Megaworld Corp</option>
            <option value="RLC">RLC – Robinsons Land</option>
            <option value="VREIT">VREIT – VISTA REIT</option>
            <option value="CREIT">CREIT – Citicore REIT</option>
            <option value="DDMP">DDMP – DDMP REIT</option>
          </optgroup>
          <optgroup label="Banking">
            <option value="BDO">BDO – BDO Unibank</option>
            <option value="BPI">BPI – Bank of the Phil. Islands</option>
            <option value="MBT">MBT – Metrobank</option>
            <option value="PNB">PNB – Philippine National Bank</option>
            <option value="SECB">SECB – Security Bank</option>
          </optgroup>
          <optgroup label="Conglomerates">
            <option value="SM">SM – SM Investments</option>
            <option value="AC">AC – Ayala Corporation</option>
            <option value="AGI">AGI – Alliance Global</option>
            <option value="JFC">JFC – Jollibee Foods</option>
            <option value="URC">URC – Universal Robina</option>
          </optgroup>
          <optgroup label="Telco & Utilities">
            <option value="TEL">TEL – PLDT</option>
            <option value="GLO">GLO – Globe Telecom</option>
            <option value="MER">MER – Manila Electric</option>
            <option value="AP">AP – Aboitiz Power</option>
          </optgroup>
          <optgroup label="Mining & Oil">
            <option value="PX">PX – Philex Mining</option>
            <option value="AT">AT – Atlas Consolidated</option>
            <option value="OV">OV – OceanaGold Philippines</option>
          </optgroup>
          <optgroup label="Other">
            <option value="CUSTOM">✎ Custom ticker…</option>
          </optgroup>
        </select>
      </div>
      <div class="fg" id="customTickerGroup" style="display:none">
        <label>custom ticker</label>
        <input type="text" id="customTicker" placeholder="e.g. ICT" maxlength="8" style="text-transform:uppercase">
      </div>
      <div class="fg">
        <label>current price (₱)</label>
        <input type="number" id="newStockPrice" placeholder="e.g. 21.00" step="0.01">
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn" onclick="closeAddStock()">Cancel</button>
      <button class="btn btn-primary" onclick="confirmAddStock()">Add Stock</button>
    </div>
  </div>
</div>

<script>
// ─── State ───────────────────────────────────────────────────────────────────
let state = {
  capital: 0,
  stocks: {}  // { ticker: { name, color, price, transactions: [] } }
};

const COLORS = ['#c9a84c','#60a5fa','#4ade80','#f87171','#a78bfa','#fb923c','#34d399','#f472b6','#38bdf8','#facc15'];
let colorIdx = 0;

function nextColor() { return COLORS[colorIdx++ % COLORS.length]; }

// ─── Persistence ─────────────────────────────────────────────────────────────
function save() { try { localStorage.setItem('bolsa_v2', JSON.stringify(state)); } catch(e){} }
function load() {
  try {
    const d = localStorage.getItem('bolsa_v2');
    if (d) { state = JSON.parse(d); colorIdx = Object.keys(state.stocks).length; }
  } catch(e){}
}

// ─── Navigation ──────────────────────────────────────────────────────────────
let currentPage = 'overview';
function showPage(id) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  const page = document.getElementById('page-' + id);
  if (page) { page.classList.add('active'); currentPage = id; }
  const nav = document.getElementById('nav-' + id);
  if (nav) nav.classList.add('active');
  renderAll();
}

// ─── Capital ─────────────────────────────────────────────────────────────────
function saveCapital() {
  const v = parseFloat(document.getElementById('capitalInput').value) || 0;
  state.capital = v;
  save();
  renderAll();
}

// ─── Add Stock Modal ──────────────────────────────────────────────────────────
function openAddStock() { document.getElementById('addStockModal').classList.add('open'); }
function closeAddStock() {
  document.getElementById('addStockModal').classList.remove('open');
  document.getElementById('newStockTicker').value = '';
  document.getElementById('newStockPrice').value = '';
  document.getElementById('customTicker').value = '';
  document.getElementById('customTickerGroup').style.display = 'none';
}
document.getElementById('newStockTicker').addEventListener('change', function() {
  document.getElementById('customTickerGroup').style.display = this.value === 'CUSTOM' ? 'block' : 'none';
});
function confirmAddStock() {
  let ticker = document.getElementById('newStockTicker').value;
  if (ticker === 'CUSTOM') ticker = document.getElementById('customTicker').value.toUpperCase().trim();
  const price = parseFloat(document.getElementById('newStockPrice').value) || 0;
  if (!ticker) { alert('Please select or enter a ticker.'); return; }
  if (state.stocks[ticker]) { alert(ticker + ' is already in your tracker.'); return; }

  const select = document.getElementById('newStockTicker');
  const optionText = select.options[select.selectedIndex]?.text || ticker;
  const namePart = optionText.includes('–') ? optionText.split('–')[1].trim() : ticker;

  state.stocks[ticker] = { name: namePart, color: nextColor(), price: price || 0, transactions: [] };
  save();
  renderSidebar();
  createStockPage(ticker);
  closeAddStock();
  showPage('stock-' + ticker);
}

// ─── Stock Pages ──────────────────────────────────────────────────────────────
function createStockPage(ticker) {
  const container = document.getElementById('stockPages');
  const div = document.createElement('div');
  div.className = 'page';
  div.id = 'page-stock-' + ticker;
  div.innerHTML = stockPageHTML(ticker);
  container.appendChild(div);

  // Nav button
  const nav = document.createElement('button');
  nav.className = 'nav-btn';
  nav.id = 'nav-stock-' + ticker;
  nav.onclick = () => showPage('stock-' + ticker);
  nav.innerHTML = `<span class="dot" style="background:${state.stocks[ticker].color}"></span>${ticker}<span class="stock-pnl" id="nav-pnl-${ticker}"></span>`;
  document.getElementById('stockNavList').appendChild(nav);
}

function stockPageHTML(ticker) {
  return `
  <div class="page-header">
    <h2 id="sh-title-${ticker}">${ticker}</h2>
    <p id="sh-sub-${ticker}" style="color:var(--text3)">—</p>
  </div>

  <div style="display:flex; gap:10px; align-items:center; margin-bottom:1.5rem; flex-wrap:wrap;">
    <div class="fg" style="flex:0 0 180px;">
      <label style="font-size:10px;color:var(--text3);text-transform:uppercase;letter-spacing:.08em;">current price (₱)</label>
      <input type="number" id="price-${ticker}" placeholder="21.00" step="0.01" value="${state.stocks[ticker].price||''}" oninput="updatePrice('${ticker}')">
    </div>
    <button class="btn btn-danger" onclick="removeStock('${ticker}')" style="margin-top:18px;font-size:12px;border:0.5px solid var(--border2);padding:8px 12px;color:var(--red);background:var(--red-dim);">Remove Stock</button>
  </div>

  <div class="metric-grid" id="sm-${ticker}"></div>

  <div class="card">
    <div class="card-label">add transaction</div>
    <div class="form-row">
      <div class="fg"><label>type</label><select id="tx-type-${ticker}"><option value="buy">Buy</option><option value="sell">Sell</option></select></div>
      <div class="fg"><label>shares</label><input type="number" id="tx-shares-${ticker}" placeholder="1000" min="1" step="1"></div>
      <div class="fg"><label>price / share (₱)</label><input type="number" id="tx-price-${ticker}" placeholder="21.00" step="0.01"></div>
      <div class="fg"><label>fees (₱)</label><input type="number" id="tx-fees-${ticker}" placeholder="0.00" step="0.01" value="0"></div>
      <div class="fg" style="justify-content:flex-end"><label>&nbsp;</label><button class="btn btn-primary" onclick="addTx('${ticker}')">+ Add</button></div>
    </div>
  </div>

  <div class="card">
    <div class="card-label">transaction log</div>
    <div id="txlog-${ticker}"><div class="empty">No transactions yet.</div></div>
  </div>

  <div class="card">
    <div class="card-label">profit targets — breakeven to +10%</div>
    <div id="ptbl-${ticker}"><div class="empty">Add buy transactions to see targets.</div></div>
  </div>`;
}

// ─── Transactions ─────────────────────────────────────────────────────────────
let txId = 1;
function addTx(ticker) {
  const type = document.getElementById('tx-type-' + ticker).value;
  const shares = parseFloat(document.getElementById('tx-shares-' + ticker).value);
  const price = parseFloat(document.getElementById('tx-price-' + ticker).value);
  const fees = parseFloat(document.getElementById('tx-fees-' + ticker).value) || 0;
  if (!shares || !price || shares <= 0 || price <= 0) { alert('Enter valid shares and price.'); return; }
  state.stocks[ticker].transactions.push({ id: txId++, type, shares, price, fees, date: new Date().toLocaleDateString('en-PH') });
  document.getElementById('tx-shares-' + ticker).value = '';
  document.getElementById('tx-price-' + ticker).value = '';
  document.getElementById('tx-fees-' + ticker).value = '0';
  save();
  renderStock(ticker);
  renderOverview();
  renderCapitalPage();
  renderSidebar();
}

function removeTx(ticker, id) {
  state.stocks[ticker].transactions = state.stocks[ticker].transactions.filter(t => t.id !== id);
  save();
  renderStock(ticker);
  renderOverview();
  renderCapitalPage();
  renderSidebar();
}

function updatePrice(ticker) {
  state.stocks[ticker].price = parseFloat(document.getElementById('price-' + ticker).value) || 0;
  save();
  renderStock(ticker);
  renderOverview();
  renderSidebar();
}

function removeStock(ticker) {
  if (!confirm(`Remove ${ticker} from your tracker? All transactions will be lost.`)) return;
  delete state.stocks[ticker];
  save();
  document.getElementById('page-stock-' + ticker)?.remove();
  document.getElementById('nav-stock-' + ticker)?.remove();
  showPage('overview');
}

// ─── Compute ──────────────────────────────────────────────────────────────────
function computeStock(ticker) {
  const txs = state.stocks[ticker].transactions;
  let netShares = 0, costBasis = 0, realized = 0;
  for (const t of txs) {
    if (t.type === 'buy') {
      costBasis += t.shares * t.price + t.fees;
      netShares += t.shares;
    } else {
      const avg = netShares > 0 ? costBasis / netShares : 0;
      realized += (t.price - avg) * t.shares - t.fees;
      costBasis -= avg * t.shares;
      netShares -= t.shares;
    }
  }
  if (netShares < 0) netShares = 0;
  if (costBasis < 0) costBasis = 0;
  const breakeven = netShares > 0 ? costBasis / netShares : 0;
  const mktPrice = state.stocks[ticker].price || 0;
  const mktVal = netShares * mktPrice;
  const unrealized = mktVal - costBasis;
  return { netShares, costBasis, breakeven, realized, mktVal, unrealized, mktPrice };
}

// ─── Formatters ───────────────────────────────────────────────────────────────
function f(n, d=2) { return '₱' + Math.abs(n).toLocaleString('en-PH', { minimumFractionDigits: d, maximumFractionDigits: d }); }
function fs(n, d=2) { return (n>=0?'+₱':'-₱') + Math.abs(n).toLocaleString('en-PH', { minimumFractionDigits: d, maximumFractionDigits: d }); }
function fn(n, d=0) { return n.toLocaleString('en-PH', { minimumFractionDigits: d, maximumFractionDigits: d }); }
function pct(n) { return (n>=0?'+':'')+n.toFixed(2)+'%'; }

function set(id, val) { const el = document.getElementById(id); if (el) el.textContent = val; }
function setClass(id, cls) { const el = document.getElementById(id); if (el) el.className = cls; }

// ─── Render Stock ─────────────────────────────────────────────────────────────
function renderStock(ticker) {
  const s = state.stocks[ticker];
  if (!s) return;
  const c = computeStock(ticker);

  set('sh-title-' + ticker, `${ticker} — ${s.name}`);
  set('sh-sub-' + ticker, c.netShares > 0 ? `${fn(c.netShares)} shares · breakeven ${f(c.breakeven)}` : 'No open position');

  const pnlPct = c.costBasis > 0 ? (c.unrealized / c.costBasis * 100) : 0;
  const smHtml = `
    <div class="metric-card"><div class="label">shares held</div><div class="value">${c.netShares > 0 ? fn(c.netShares) : '—'}</div></div>
    <div class="metric-card"><div class="label">cost basis</div><div class="value">${c.costBasis > 0 ? f(c.costBasis) : '—'}</div><div class="sub">total invested</div></div>
    <div class="metric-card"><div class="label">breakeven</div><div class="value">${c.breakeven > 0 ? f(c.breakeven) : '—'}</div><div class="sub">per share</div></div>
    <div class="metric-card"><div class="label">market value</div><div class="value">${c.mktVal > 0 ? f(c.mktVal) : '—'}</div></div>
    <div class="metric-card"><div class="label">unrealized P&L</div><div class="value ${c.unrealized >= 0 ? 'up' : 'down'}">${c.costBasis > 0 ? fs(c.unrealized) : '—'}</div><div class="sub ${c.unrealized >= 0 ? 'up' : 'down'}">${c.costBasis > 0 ? pct(pnlPct) : ''}</div></div>
    <div class="metric-card"><div class="label">realized gains</div><div class="value ${c.realized >= 0 ? 'up' : 'down'}">${c.realized !== 0 ? fs(c.realized) : '₱0'}</div><div class="sub">closed trades</div></div>`;
  const smEl = document.getElementById('sm-' + ticker);
  if (smEl) smEl.innerHTML = smHtml;

  // Transaction log
  const logEl = document.getElementById('txlog-' + ticker);
  if (logEl) {
    if (!s.transactions.length) { logEl.innerHTML = '<div class="empty">No transactions yet.</div>'; }
    else {
      let html = '<table class="tbl"><thead><tr><th>date</th><th>type</th><th>shares</th><th>price</th><th>fees</th><th>gross</th><th></th></tr></thead><tbody>';
      for (const t of s.transactions) {
        html += `<tr><td>${t.date}</td><td><span class="badge badge-${t.type}">${t.type}</span></td><td class="num">${fn(t.shares)}</td><td class="num">${f(t.price)}</td><td class="num">${f(t.fees)}</td><td class="num ${t.type==='buy'?'up':'down'}">${f(t.shares*t.price)}</td><td><button class="btn-danger" onclick="removeTx('${ticker}',${t.id})">×</button></td></tr>`;
      }
      html += '</tbody></table>';
      logEl.innerHTML = html;
    }
  }

  // Profit targets
  const ptblEl = document.getElementById('ptbl-' + ticker);
  if (ptblEl) {
    if (c.netShares <= 0 || c.breakeven <= 0) { ptblEl.innerHTML = '<div class="empty">Add buy transactions to see targets.</div>'; }
    else {
      let html = '<table class="ptbl"><thead><tr><th>target</th><th>price</th><th>gain/share</th><th>total gain</th><th>total value</th></tr></thead><tbody>';
      html += `<tr class="r-breakeven"><td>Breakeven</td><td>${f(c.breakeven)}</td><td>₱0.00</td><td>₱0.00</td><td>${f(c.breakeven*c.netShares)}</td></tr>`;
      for (let p = 1; p <= 10; p++) {
        const tp = c.breakeven * (1 + p/100);
        const gps = tp - c.breakeven;
        html += `<tr class="r-target"><td>+${p}%</td><td>${f(tp)}</td><td>${f(gps)}</td><td>${f(gps*c.netShares)}</td><td>${f(tp*c.netShares)}</td></tr>`;
      }
      if (c.mktPrice > 0) {
        const cgps = c.mktPrice - c.breakeven;
        const cpct = c.breakeven > 0 ? ((c.mktPrice-c.breakeven)/c.breakeven*100).toFixed(2) : 0;
        html += `<tr class="r-current"><td>Current (${cgps>=0?'+':''}${cpct}%)</td><td>${f(c.mktPrice)}</td><td>${fs(cgps)}</td><td>${fs(cgps*c.netShares)}</td><td>${f(c.mktPrice*c.netShares)}</td></tr>`;
      }
      html += '</tbody></table>';
      ptblEl.innerHTML = html;
    }
  }
}

// ─── Render Overview ──────────────────────────────────────────────────────────
function renderOverview() {
  const tickers = Object.keys(state.stocks);
  let totalCost = 0, totalMkt = 0, totalRealized = 0;
  for (const tk of tickers) {
    const c = computeStock(tk);
    totalCost += c.costBasis;
    totalMkt += c.mktVal;
    totalRealized += c.realized;
  }
  const totalPnl = totalMkt - totalCost;
  const pnlPct = totalCost > 0 ? (totalPnl / totalCost * 100) : 0;
  const cash = state.capital - totalCost;
  const totalReturn = state.capital > 0 ? ((totalMkt + cash - state.capital) / state.capital * 100) : 0;

  set('ov-capital', state.capital > 0 ? f(state.capital) : '—');
  set('ov-invested', f(totalCost));
  set('ov-invested-pct', state.capital > 0 ? (totalCost/state.capital*100).toFixed(1) + '% of capital' : 'set capital to track');
  set('ov-mktval', f(totalMkt));

  const pnlEl = document.getElementById('ov-pnl');
  if (pnlEl) { pnlEl.textContent = fs(totalPnl); pnlEl.className = 'value ' + (totalPnl >= 0 ? 'up' : 'down'); }
  const pnlPctEl = document.getElementById('ov-pnl-pct');
  if (pnlPctEl) { pnlPctEl.textContent = pct(pnlPct); pnlPctEl.className = 'sub ' + (totalPnl >= 0 ? 'up' : 'down'); }

  const cashEl = document.getElementById('ov-cash');
  if (cashEl) { cashEl.textContent = state.capital > 0 ? f(cash) : '—'; cashEl.className = 'value ' + (cash >= 0 ? '' : 'down'); }
  set('ov-cash-pct', state.capital > 0 ? (cash/state.capital*100).toFixed(1)+'% undeployed' : '—');

  const retEl = document.getElementById('ov-return');
  if (retEl) { retEl.textContent = state.capital > 0 ? pct(totalReturn) : '—'; retEl.className = 'value ' + (totalReturn >= 0 ? 'up' : 'down'); }

  set('overviewDate', 'Last updated: ' + new Date().toLocaleString('en-PH'));

  // Holdings table
  const htEl = document.getElementById('holdingsTable');
  if (htEl) {
    if (!tickers.length) { htEl.innerHTML = '<div class="empty">No stocks tracked. Add one from the sidebar.</div>'; }
    else {
      let html = '<table class="tbl"><thead><tr><th>ticker</th><th>shares</th><th>avg cost</th><th>mkt price</th><th>cost basis</th><th>mkt value</th><th>unrealized P&L</th><th>%</th></tr></thead><tbody>';
      for (const tk of tickers) {
        const s = state.stocks[tk];
        const c = computeStock(tk);
        const upct = c.costBasis > 0 ? (c.unrealized/c.costBasis*100) : 0;
        html += `<tr onclick="showPage('stock-${tk}')" style="cursor:pointer">
          <td><strong><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${s.color};margin-right:8px;vertical-align:middle"></span>${tk}</strong></td>
          <td class="num">${c.netShares > 0 ? fn(c.netShares) : '—'}</td>
          <td class="num">${c.breakeven > 0 ? f(c.breakeven) : '—'}</td>
          <td class="num">${c.mktPrice > 0 ? f(c.mktPrice) : '—'}</td>
          <td class="num">${c.costBasis > 0 ? f(c.costBasis) : '—'}</td>
          <td class="num">${c.mktVal > 0 ? f(c.mktVal) : '—'}</td>
          <td class="num ${c.unrealized >= 0 ? 'up' : 'down'}">${c.costBasis > 0 ? fs(c.unrealized) : '—'}</td>
          <td class="num ${upct >= 0 ? 'up' : 'down'}">${c.costBasis > 0 ? pct(upct) : '—'}</td>
        </tr>`;
      }
      html += '</tbody></table>';
      htEl.innerHTML = html;
    }
  }

  // Allocation
  const alEl = document.getElementById('allocTable');
  if (alEl) {
    if (!tickers.length || totalCost === 0) { alEl.innerHTML = '<div class="empty">—</div>'; }
    else {
      let html = '<div style="display:grid;gap:10px;">';
      for (const tk of tickers) {
        const s = state.stocks[tk];
        const c = computeStock(tk);
        if (c.costBasis <= 0) continue;
        const sharePct = totalCost > 0 ? (c.costBasis/totalCost*100) : 0;
        html += `<div onclick="showPage('stock-${tk}')" style="cursor:pointer">
          <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:3px;">
            <span style="color:var(--text2)"><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${s.color};margin-right:6px;vertical-align:middle"></span>${tk}</span>
            <span style="color:var(--text3)">${f(c.costBasis)} · ${sharePct.toFixed(1)}%</span>
          </div>
          <div style="background:var(--surface2);border-radius:3px;height:6px;overflow:hidden;"><div style="width:${sharePct}%;height:100%;border-radius:3px;background:${s.color};transition:width .4s ease;"></div></div>
        </div>`;
      }
      html += '</div>';
      alEl.innerHTML = html;
    }
  }
}

// ─── Render Capital Page ───────────────────────────────────────────────────────
function renderCapitalPage() {
  const tickers = Object.keys(state.stocks);
  let totalCost = 0, totalRealized = 0;
  for (const tk of tickers) {
    const c = computeStock(tk);
    totalCost += c.costBasis;
    totalRealized += c.realized;
  }
  const cash = state.capital - totalCost;

  const capInput = document.getElementById('capitalInput');
  if (capInput && !capInput.matches(':focus')) capInput.value = state.capital || '';
  set('cap-initial', state.capital > 0 ? f(state.capital) : '—');
  set('cap-basis', f(totalCost));
  const cashEl2 = document.getElementById('cap-cash');
  if (cashEl2) { cashEl2.textContent = state.capital > 0 ? f(cash) : '—'; cashEl2.className = 'value ' + (cash >= 0 ? '' : 'down'); }
  set('cap-cash-pct', state.capital > 0 ? (cash/state.capital*100).toFixed(1) + '% of capital' : '—');
  const realEl = document.getElementById('cap-realized');
  if (realEl) { realEl.textContent = fs(totalRealized); realEl.className = 'value ' + (totalRealized >= 0 ? 'up' : 'down'); }
}

// ─── Render Sidebar ───────────────────────────────────────────────────────────
function renderSidebar() {
  for (const tk of Object.keys(state.stocks)) {
    const c = computeStock(tk);
    const navPnl = document.getElementById('nav-pnl-' + tk);
    if (navPnl) {
      if (c.costBasis > 0) {
        const pnlPct2 = (c.unrealized/c.costBasis*100);
        navPnl.textContent = (pnlPct2 >= 0 ? '+' : '') + pnlPct2.toFixed(1) + '%';
        navPnl.className = 'stock-pnl ' + (pnlPct2 >= 0 ? 'up' : 'down');
      } else {
        navPnl.textContent = '';
      }
    }
  }
}

// ─── Render All ───────────────────────────────────────────────────────────────
function renderAll() {
  renderOverview();
  renderCapitalPage();
  for (const tk of Object.keys(state.stocks)) renderStock(tk);
  renderSidebar();
}

// ─── Init ─────────────────────────────────────────────────────────────────────
load();
// Re-create pages for existing stocks
for (const ticker of Object.keys(state.stocks)) createStockPage(ticker);
renderAll();
</script>
</body>
</html>