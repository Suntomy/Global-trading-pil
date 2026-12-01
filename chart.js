/* =========================================================
   GLOBAL PILGRIM TRADE — Candlestick Chart Engine (Canvas)
   ========================================================= */
(function (G) {
  'use strict';
  const U = G.util;

  /* small sparkline path generator (SVG) */
  G.sparkPath = function (hist, w = 74, h = 26) {
    if (!hist || hist.length < 2) return '';
    const min = Math.min(...hist), max = Math.max(...hist);
    const rng = (max - min) || 1;
    return hist.map((v, i) => {
      const x = (i / (hist.length - 1)) * w;
      const y = h - 2 - ((v - min) / rng) * (h - 4);
      return (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
    }).join(' ');
  };

  G.sparkSVG = function (hist, up, w = 74, h = 26) {
    const color = up ? '#16c784' : '#ea3943';
    const path = G.sparkPath(hist, w, h);
    return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><path d="${path}" fill="none" stroke="${color}" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
  };

  function ema(vals, period) {
    const k = 2 / (period + 1); const out = []; let prev = vals[0];
    vals.forEach((v, i) => { prev = i === 0 ? v : v * k + prev * (1 - k); out.push(prev); });
    return out;
  }
  function sma(vals, period) {
    return vals.map((_, i) => {
      if (i < period - 1) return null;
      let s = 0; for (let j = i - period + 1; j <= i; j++) s += vals[j];
      return s / period;
    });
  }
  function rsi(vals, period = 14) {
    const out = new Array(vals.length).fill(null);
    let gain = 0, loss = 0;
    for (let i = 1; i < vals.length; i++) {
      const d = vals[i] - vals[i - 1];
      const g = Math.max(d, 0), l = Math.max(-d, 0);
      if (i <= period) { gain += g; loss += l; if (i === period) { gain /= period; loss /= period; out[i] = 100 - 100 / (1 + gain / (loss || 1e-9)); } }
      else { gain = (gain * (period - 1) + g) / period; loss = (loss * (period - 1) + l) / period; out[i] = 100 - 100 / (1 + gain / (loss || 1e-9)); }
    }
    return out;
  }
  function macd(vals) {
    const e12 = ema(vals, 12), e26 = ema(vals, 26);
    const line = vals.map((_, i) => e12[i] - e26[i]);
    const sig = ema(line, 9);
    return { line, sig, hist: line.map((v, i) => v - sig[i]) };
  }
  function stoch(candles, period = 14) {
    return candles.map((c, i) => {
      if (i < period - 1) return null;
      let hi = -Infinity, lo = Infinity;
      for (let j = i - period + 1; j <= i; j++) { hi = Math.max(hi, candles[j].h); lo = Math.min(lo, candles[j].l); }
      return ((c.c - lo) / ((hi - lo) || 1e-9)) * 100;
    });
  }
  function atr(candles, period = 14) {
    const trs = candles.map((c, i) => {
      if (!i) return c.h - c.l;
      const pc = candles[i - 1].c;
      return Math.max(c.h - c.l, Math.abs(c.h - pc), Math.abs(c.l - pc));
    });
    return ema(trs, period);
  }
  function boll(vals, period = 20, mult = 2) {
    const mid = sma(vals, period);
    const up = [], lo = [];
    vals.forEach((_, i) => {
      if (i < period - 1) { up.push(null); lo.push(null); return; }
      let s = 0; for (let j = i - period + 1; j <= i; j++) s += (vals[j] - mid[i]) ** 2;
      const sd = Math.sqrt(s / period);
      up.push(mid[i] + mult * sd); lo.push(mid[i] - mult * sd);
    });
    return { mid, up, lo };
  }

  class Chart {
    constructor(canvas) {
      this.cv = canvas;
      this.ctx = canvas.getContext('2d');
      this.symbol = 'BTC';
      this.tf = '15m';
      this.candles = [];
      this.indicators = new Set(['EMA']);
      this.visible = 90;
      this.offset = 0;
      this.hover = null;
      this.drag = null;
      this.tip = document.getElementById('chartTip');
      this._bind();
      this.resize();
      window.addEventListener('resize', () => { this.resize(); this.draw(); });
    }
    _bind() {
      const cv = this.cv;
      cv.addEventListener('mousemove', e => {
        const r = cv.getBoundingClientRect();
        this.hover = { x: e.clientX - r.left, y: e.clientY - r.top };
        if (this.drag) {
          const dx = this.hover.x - this.drag.x;
          const per = this.plotW / this.visible;
          const shift = Math.round(dx / per);
          this.offset = U.clamp(this.drag.off + shift, 0, Math.max(0, this.candles.length - 20));
          this.draw();
        } else this.draw();
      });
      cv.addEventListener('mouseleave', () => { this.hover = null; this.drag = null; if (this.tip) this.tip.style.display = 'none'; this.draw(); });
      cv.addEventListener('mousedown', e => {
        const r = cv.getBoundingClientRect();
        this.drag = { x: e.clientX - r.left, off: this.offset };
        cv.style.cursor = 'grabbing';
      });
      window.addEventListener('mouseup', () => { this.drag = null; cv.style.cursor = 'crosshair'; });
      cv.addEventListener('wheel', e => {
        e.preventDefault();
        const dir = e.deltaY > 0 ? 1 : -1;
        this.visible = U.clamp(Math.round(this.visible * (dir > 0 ? 1.12 : 0.89)), 20, 220);
        this.draw();
      }, { passive: false });
      cv.addEventListener('dblclick', () => { this.visible = 90; this.offset = 0; this.draw(); });
    }
    resize() {
      const dpr = window.devicePixelRatio || 1;
      const r = this.cv.getBoundingClientRect();
      this.w = r.width || 800;
      this.h = r.height || 430;
      this.cv.width = this.w * dpr;
      this.cv.height = this.h * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.plotW = this.w - 66;
      this.plotH = this.h - 22;
    }
    setSymbol(sym, tf) {
      this.symbol = sym;
      if (tf) this.tf = tf;
      this.candles = G.buildCandles(sym, this.tf, 220);
      this.offset = 0;
      this.visible = 90;
      this.draw();
    }
    setTF(tf) {
      this.tf = tf;
      this.candles = G.buildCandles(this.symbol, tf, 220);
      this.offset = 0;
      this.draw();
    }
    toggleIndicator(name) {
      if (this.indicators.has(name)) this.indicators.delete(name); else this.indicators.add(name);
      this.draw();
    }
    onTick() {
      if (!this.candles.length) return;
      const c = G.coinMap[this.symbol];
      const last = this.candles[this.candles.length - 1];
      last.c = c.price;
      last.h = Math.max(last.h, c.price);
      last.l = Math.min(last.l, c.price);
      last.v *= 1.004;
      this.draw();
    }
    getVisible() {
      const end = this.candles.length - this.offset;
      const start = Math.max(0, end - this.visible);
      return this.candles.slice(start, end);
    }
    draw() {
      const ctx = this.ctx, W = this.w, H = this.h;
      if (!W) return;
      ctx.clearRect(0, 0, W, H);
      const data = this.getVisible();
      if (!data.length) return;
      const volH = 58;
      const subOn = ['RSI', 'MACD', 'Stoch', 'ATR'].some(i => this.indicators.has(i));
      const subH = subOn ? 62 : 0;
      const priceTop = 8, priceBottom = H - 22 - volH - subH - 6;
      const priceH = priceBottom - priceTop;
      const pw = this.plotW;

      const closes = data.map(c => c.c);
      const ind = {};
      if (this.indicators.has('EMA')) { ind.ema9 = ema(closes, 9); ind.ema21 = ema(closes, 21); }
      if (this.indicators.has('SMA')) ind.sma50 = sma(closes, 50);
      if (this.indicators.has('BOLL')) ind.boll = boll(closes);
      if (this.indicators.has('VWAP')) {
        let cumPV = 0, cumV = 0;
        ind.vwap = data.map(c => { const tp = (c.h + c.l + c.c) / 3; cumPV += tp * c.v; cumV += c.v; return cumPV / (cumV || 1); });
      }
      if (this.indicators.has('RSI')) ind.rsi = rsi(closes);
      if (this.indicators.has('MACD')) ind.macd = macd(closes);
      if (this.indicators.has('Stoch')) ind.stoch = stoch(data);
      if (this.indicators.has('ATR')) ind.atr = atr(data);

      let min = Infinity, max = -Infinity;
      data.forEach(c => { min = Math.min(min, c.l); max = Math.max(max, c.h); });
      if (ind.boll) { ind.boll.up.forEach(v => { if (v != null) max = Math.max(max, v); }); ind.boll.lo.forEach(v => { if (v != null) min = Math.min(min, v); }); }
      const pad = (max - min) * 0.08 || 1;
      min -= pad; max += pad;
      const y = v => priceTop + (1 - (v - min) / (max - min)) * priceH;
      const cw = pw / data.length;
      const bw = Math.max(1.2, Math.min(11, cw * 0.62));

      ctx.font = '10px "JetBrains Mono", monospace';
      ctx.textBaseline = 'middle';
      for (let i = 0; i <= 5; i++) {
        const yy = priceTop + (priceH / 5) * i;
        ctx.strokeStyle = 'rgba(255,255,255,.045)';
        ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(pw, yy); ctx.stroke();
        const val = max - ((max - min) / 5) * i;
        ctx.fillStyle = '#5d6a80'; ctx.textAlign = 'left';
        ctx.fillText(U.price(val), pw + 8, yy);
      }
      const gridN = 6;
      for (let i = 0; i <= gridN; i++) {
        const xx = (pw / gridN) * i;
        ctx.strokeStyle = 'rgba(255,255,255,.03)';
        ctx.beginPath(); ctx.moveTo(xx, priceTop); ctx.lineTo(xx, H - 22); ctx.stroke();
        const idx = Math.floor((i / gridN) * (data.length - 1));
        const t = data[idx] ? data[idx].t : Date.now();
        ctx.fillStyle = '#4f5d73'; ctx.textAlign = 'center';
        ctx.fillText(this.fmtTime(t), xx, H - 10);
      }

      data.forEach((c, i) => {
        const x = i * cw + cw / 2;
        const up = c.c >= c.o;
        const col = up ? '#16c784' : '#ea3943';
        ctx.strokeStyle = col; ctx.fillStyle = col;
        ctx.globalAlpha = .85;
        ctx.beginPath(); ctx.moveTo(x, y(c.h)); ctx.lineTo(x, y(c.l)); ctx.lineWidth = 1; ctx.stroke();
        const yo = y(c.o), yc = y(c.c);
        const top = Math.min(yo, yc), hh = Math.max(1.2, Math.abs(yc - yo));
        ctx.fillRect(x - bw / 2, top, bw, hh);
        ctx.globalAlpha = 1;
      });

      const vTop = priceBottom + 8;
      const vMax = Math.max(...data.map(c => c.v)) || 1;
      data.forEach((c, i) => {
        const x = i * cw + cw / 2;
        const bh = (c.v / vMax) * (volH - 8);
        ctx.fillStyle = c.c >= c.o ? 'rgba(22,199,132,.32)' : 'rgba(234,57,67,.3)';
        ctx.fillRect(x - bw / 2, vTop + (volH - 8) - bh, bw, bh);
      });

      const line = (arr, color, width = 1.3, dash = []) => {
        ctx.beginPath(); let started = false;
        arr.forEach((v, i) => {
          if (v == null) return;
          const x = i * cw + cw / 2, yy = y(v);
          if (!started) { ctx.moveTo(x, yy); started = true; } else ctx.lineTo(x, yy);
        });
        ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash); ctx.stroke(); ctx.setLineDash([]);
      };
      if (ind.ema9) line(ind.ema9, '#f2c14e', 1.4);
      if (ind.ema21) line(ind.ema21, '#4f8cff', 1.4);
      if (ind.sma50) line(ind.sma50, '#8b7cf6', 1.4);
      if (ind.boll) { line(ind.boll.up, 'rgba(139,124,246,.55)', 1, [3, 3]); line(ind.boll.mid, 'rgba(139,124,246,.8)', 1); line(ind.boll.lo, 'rgba(139,124,246,.55)', 1, [3, 3]); }
      if (ind.vwap) line(ind.vwap, '#2dd4bf', 1.4, [4, 3]);

      const last = data[data.length - 1];
      const lp = y(last.c);
      ctx.strokeStyle = 'rgba(242,193,78,.45)'; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(0, lp); ctx.lineTo(pw, lp); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#f2c14e'; ctx.fillRect(pw + 2, lp - 8, 62, 16);
      ctx.fillStyle = '#141005'; ctx.textAlign = 'center'; ctx.font = 'bold 10px "JetBrains Mono", monospace';
      ctx.fillText(U.price(last.c), pw + 33, lp);

      if (subOn) {
        const sTop = vTop + volH + 2, sH = subH - 10;
        ctx.strokeStyle = 'rgba(255,255,255,.06)'; ctx.beginPath(); ctx.moveTo(0, sTop); ctx.lineTo(pw, sTop); ctx.stroke();
        if (ind.rsi) {
          const ry = v => sTop + (1 - v / 100) * sH;
          ctx.strokeStyle = 'rgba(255,255,255,.08)';
          [30, 70].forEach(l => { ctx.beginPath(); ctx.moveTo(0, ry(l)); ctx.lineTo(pw, ry(l)); ctx.stroke(); });
          ctx.beginPath(); let st = false;
          ind.rsi.forEach((v, i) => { if (v == null) return; const x = i * cw + cw / 2, yy = ry(v); if (!st) { ctx.moveTo(x, yy); st = true; } else ctx.lineTo(x, yy); });
          ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 1.3; ctx.stroke();
          ctx.fillStyle = '#5d6a80'; ctx.textAlign = 'left'; ctx.font = '9px "JetBrains Mono", monospace';
          ctx.fillText('RSI 14', 6, sTop + 8);
        } else if (ind.macd) {
          const all = [...ind.macd.line, ...ind.macd.sig, ...ind.macd.hist].filter(v => v != null);
          const mx = Math.max(...all.map(Math.abs)) || 1;
          const my = v => sTop + sH / 2 - (v / mx) * (sH / 2 - 4);
          ind.macd.hist.forEach((v, i) => {
            const x = i * cw + cw / 2;
            ctx.fillStyle = v >= 0 ? 'rgba(22,199,132,.5)' : 'rgba(234,57,67,.5)';
            ctx.fillRect(x - bw / 2, Math.min(my(0), my(v)), bw, Math.max(1, Math.abs(my(v) - my(0))));
          });
          const l2 = (arr, col) => { ctx.beginPath(); let st = false; arr.forEach((v, i) => { if (v == null) return; const x = i * cw + cw / 2, yy = my(v); if (!st) { ctx.moveTo(x, yy); st = true; } else ctx.lineTo(x, yy); }); ctx.strokeStyle = col; ctx.lineWidth = 1.2; ctx.stroke(); };
          l2(ind.macd.line, '#4f8cff'); l2(ind.macd.sig, '#f2c14e');
          ctx.fillStyle = '#5d6a80'; ctx.textAlign = 'left'; ctx.font = '9px "JetBrains Mono", monospace'; ctx.fillText('MACD 12 26 9', 6, sTop + 8);
        } else if (ind.stoch) {
          const sy = v => sTop + (1 - v / 100) * sH;
          ctx.strokeStyle = 'rgba(255,255,255,.08)'; [20, 80].forEach(l => { ctx.beginPath(); ctx.moveTo(0, sy(l)); ctx.lineTo(pw, sy(l)); ctx.stroke(); });
          ctx.beginPath(); let st = false;
          ind.stoch.forEach((v, i) => { if (v == null) return; const x = i * cw + cw / 2, yy = sy(v); if (!st) { ctx.moveTo(x, yy); st = true; } else ctx.lineTo(x, yy); });
          ctx.strokeStyle = '#2dd4bf'; ctx.lineWidth = 1.3; ctx.stroke();
          ctx.fillStyle = '#5d6a80'; ctx.textAlign = 'left'; ctx.font = '9px "JetBrains Mono", monospace'; ctx.fillText('Stochastic 14', 6, sTop + 8);
        } else if (ind.atr) {
          const mx = Math.max(...ind.atr) || 1;
          ctx.beginPath(); let st = false;
          ind.atr.forEach((v, i) => { const x = i * cw + cw / 2, yy = sTop + sH - (v / mx) * (sH - 4); if (!st) { ctx.moveTo(x, yy); st = true; } else ctx.lineTo(x, yy); });
          ctx.strokeStyle = '#8b7cf6'; ctx.lineWidth = 1.3; ctx.stroke();
          ctx.fillStyle = '#5d6a80'; ctx.textAlign = 'left'; ctx.font = '9px "JetBrains Mono", monospace'; ctx.fillText('ATR 14', 6, sTop + 8);
        }
      }

      if (this.hover && this.hover.x < pw && this.hover.y < H - 22) {
        const hx = this.hover.x, hy = this.hover.y;
        ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.moveTo(hx, 0); ctx.lineTo(hx, H - 22); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, hy); ctx.lineTo(pw, hy); ctx.stroke(); ctx.setLineDash([]);
        const idx = U.clamp(Math.floor(hx / cw), 0, data.length - 1);
        const c = data[idx];
        if (c) {
          const pv = max - ((hy - priceTop) / priceH) * (max - min);
          ctx.fillStyle = '#22304a'; ctx.fillRect(pw + 2, hy - 8, 62, 16);
          ctx.fillStyle = '#dbe6f7'; ctx.textAlign = 'center'; ctx.font = 'bold 10px "JetBrains Mono", monospace';
          ctx.fillText(U.price(pv), pw + 33, hy);
          if (this.tip) {
            this.tip.style.display = 'block';
            const up = c.c >= c.o;
            this.tip.innerHTML =
              `<b>${this.symbol} · ${this.tf}</b><br>` +
              `O ${U.price(c.o)}  H ${U.price(c.h)}<br>` +
              `L ${U.price(c.l)}  C <span style="color:${up ? '#3ee0a3' : '#ff7c84'}">${U.price(c.c)}</span><br>` +
              `Vol ${U.compact(c.v)}`;
            const tw = 168;
            this.tip.style.left = Math.min(hx + 14, pw - tw) + 'px';
            this.tip.style.top = Math.max(6, Math.min(hy + 14, H - 110)) + 'px';
          }
        }
      } else if (this.tip) this.tip.style.display = 'none';
    }
    fmtTime(t) {
      const d = new Date(t);
      if (this.tf === '1d' || this.tf === '1w' || this.tf === '1M') return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
      if (this.tf === '1s' || this.tf === '1m' || this.tf === '3m' || this.tf === '5m') return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: this.tf === '1s' ? '2-digit' : undefined });
      return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    }
  }

  G.Chart = Chart;
})(window.GPT);
