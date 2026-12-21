/* 8T SRAM interactive teaching site — cell sim, waveform, SNM lab, array */
'use strict';
const $ = id => document.getElementById(id);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const VDD = 1.8;

/* ================= LAB 1 — LIVE CELL ================= */
const cell = { q: null, wl: 0, wbl: null, wblb: null, rwl: 0, rbl: 1.8, sense: null };
const TRANSISTORS = ['PU0', 'PU1', 'PD0', 'PD1', 'AX0', 'AX1', 'RA', 'RD'];
const strip = $('transistorStrip');
TRANSISTORS.forEach(t => {
  const c = document.createElement('span');
  c.className = 'tchip'; c.id = 'chip-' + t; c.textContent = t + ' · OFF';
  strip.appendChild(c);
});
function conduction() {
  const q = cell.q, qb = q === null ? null : 1 - q;
  return {
    PU0: qb === 0, PD0: qb === 1, PU1: q === 0, PD1: q === 1,
    AX0: cell.wl === 1, AX1: cell.wl === 1, RA: cell.rwl === 1, RD: q === 1 && cell.rwl === 1 ? true : (q === 1)
  };
}
function narrate(html) { $('narrate').innerHTML = html; }
function renderCell() {
  const on = conduction();
  TRANSISTORS.forEach(t => {
    const el = $('t-' + t); if (el) el.classList.toggle('on', !!on[t]);
    const chip = $('chip-' + t);
    chip.classList.toggle('on', !!on[t]);
    chip.textContent = t + (on[t] ? ' · ON' : ' · OFF');
  });
  const qn = $('node-Q'), qbn = $('node-QB');
  const col = v => v === null ? '#94a3b8' : (v === 1 ? '#f87171' : '#38bdf8');
  qn.setAttribute('fill', col(cell.q)); qbn.setAttribute('fill', col(cell.q === null ? null : 1 - cell.q));
  $('wl-state').textContent = cell.wl;
  $('sig-WL').textContent = 'WL ' + cell.wl;
  $('sig-WL').classList.toggle('live-high', cell.wl === 1);
  $('sig-RWL').textContent = 'RWL ' + cell.rwl;
  $('sig-RWL').classList.toggle('live-violet', cell.rwl === 1);
  $('sig-WBL').textContent = 'WBL ' + (cell.wbl === null ? '—' : cell.wbl.toFixed(1) + 'V');
  $('sig-WBLB').textContent = 'WBLB ' + (cell.wblb === null ? '—' : cell.wblb.toFixed(1) + 'V');
  $('sig-WBL').classList.toggle('live-high', cell.wbl === 1.8);
  $('ro-q').textContent = cell.q === null ? '?' : cell.q;
  $('ro-qb').textContent = cell.q === null ? '?' : 1 - cell.q;
  $('ro-qv').textContent = cell.q === null ? '— V (unwritten)' : (cell.q * VDD).toFixed(1) + ' V';
  $('ro-qbv').textContent = cell.q === null ? '— V' : ((1 - cell.q) * VDD).toFixed(1) + ' V';
  $('ro-rbl').textContent = cell.rbl.toFixed(2);
  $('rbl-bar').style.width = (cell.rbl / VDD * 100) + '%';
  $('ro-sense').textContent = cell.sense === null ? '—' : cell.sense;
}
function animateRBL(target, ms) {
  return new Promise(res => {
    const start = cell.rbl, t0 = performance.now();
    (function tick(now) {
      const k = Math.min(1, (now - t0) / ms);
      cell.rbl = start + (target - start) * k;
      renderCell();
      if (k < 1) requestAnimationFrame(tick); else res();
    })(t0);
  });
}
async function doWrite(val) {
  cell.wbl = val ? VDD : 0; cell.wblb = val ? 0 : VDD; cell.wl = 1; cell.sense = null;
  if (cell.q === null) narrate(`<b>Writing ${val}.</b> WBL=${cell.wbl.toFixed(1)}V, WBLB=${cell.wblb.toFixed(1)}V. WL↑ turns AX0+AX1 ON — watch them glow. They will force Q=${val}, QB=${1 - val} against the pull-ups…`);
  else narrate(`<b>Writing ${val}.</b> WL↑ — AX0/AX1 overpower the PMOS pull-ups and drag the latch to the new state…`);
  renderCell();
  await sleep(600);
  cell.q = val;
  narrate(`<b>Flipped!</b> Q is now <b>${val}</b> (${(val * VDD).toFixed(1)} V), QB = ${1 - val}. One PU + one PD of each inverter pair are ON, regenerating the bit.`);
  renderCell();
  await sleep(700);
  cell.wl = 0; renderCell();
  narrate(`<b>Hold.</b> WL↓ — AX0/AX1 OFF. The cross-coupled pair keeps Q/QB at opposite rails forever, with zero refresh. Now press <b>Precharge RBL</b>, then <b>READ</b>.`);
  renderCell();
}
async function doPrecharge() {
  narrate('<b>Precharging RBL to VDD (1.8 V)</b> through the PMOS header. The read bitline is now armed: any discharge path to ground will be visible.');
  await animateRBL(1.8, 600);
  narrate('<b>RBL = 1.8 V.</b> Now pulse <b>READ</b> (RWL↑). If the stored Q = 1, RD conducts and RBL falls. If Q = 0, RD stays off and RBL stays high. Either way, Q itself is never connected to RBL.');
}
async function doRead() {
  if (cell.q === null) { narrate('<b>Nothing stored yet!</b> Press <b>Write 1</b> or <b>Write 0</b> first — an unwritten cell is metastable, shown grey.'); return; }
  if (cell.rbl < 1.7) { narrate('<b>RBL is discharged from the last read.</b> Press <b>Precharge RBL</b> first, then READ again.'); return; }
  cell.rwl = 1; cell.sense = null; renderCell();
  narrate(`<b>READ:</b> RWL↑ turns RA ON${cell.q === 1 ? '. Q = 1, so RD is ON too — RBL is discharging through RA → RD → VSS. Watch the RBL bar fall…' : '. Q = 0, so RD stays OFF — the series path is broken and RBL holds at 1.8 V.'}`);
  if (cell.q === 1) await animateRBL(0, 900); else await sleep(900);
  cell.sense = cell.q; cell.rwl = 0; renderCell();
  narrate(cell.q === 1
    ? '<b>Sense amp says “1”.</b> RBL fell to ~0 V — <em>and Q never moved</em>. The read current travelled RBL→RA→RD→GND, touching Q only through RD’s gate. That is decoupled-read immunity.'
    : '<b>Sense amp says “0”.</b> RBL stayed at 1.8 V because RD is off. Q never moved — in a 6T cell this read would have pulled Q up toward the bitline and risked flipping it.');
  await sleep(400); renderCell();
}
let touring = false;
async function guidedTour() {
  if (touring) return; touring = true;
  const btn = $('btn-tour'); btn.textContent = 'Tour running… watch the schematic 💡';
  narrate('<b>Guided tour starting.</b> Step 1: write a 1.');
  await doWrite(1); await sleep(500);
  await doPrecharge(); await sleep(500);
  await doRead(); await sleep(700);
  narrate('<b>Step 2: now write a 0 and read it back.</b>');
  await doWrite(0); await sleep(500);
  await doPrecharge(); await sleep(500);
  await doRead();
  narrate('<b>Tour complete.</b> Two writes, two reads — Q flipped only when WL was high, and never during a read. <b>That is the entire 8T advantage.</b> Now drive the cell yourself, or jump to the waveform below.');
  btn.textContent = '▶ Guided tour — teach me in 10 seconds';
  touring = false;
}
$('btn-write1').onclick = () => doWrite(1);
$('btn-write0').onclick = () => doWrite(0);
$('btn-precharge').onclick = () => doPrecharge();
$('btn-read').onclick = () => doRead();
$('btn-tour').onclick = () => guidedTour();
renderCell();

/* ================= LAB 2 — WAVEFORM ================= */
const wc = $('waveCanvas'), wctx = wc.getContext('2d');
const T_END = 200;
function smooth(a, b, t) { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); }
function sigVal(name, t) {
  if (name === 'WL') return ((t >= 10 && t < 30) || (t >= 110 && t < 130)) ? 1 : 0;
  if (name === 'WBL') return t < 105 ? 1 : 0; // differential WBL (WBLB is its complement)
  if (name === 'Q') return t < 20 ? 0 : (t < 120 ? smooth(19, 22, t) : 1 - smooth(119, 122, t));
  if (name === 'RWL') return ((t >= 50 && t < 70) || (t >= 150 && t < 170)) ? 1 : 0;
  if (name === 'RBL') {
    if (t < 52) return 1;
    if (t < 64) return 1 - smooth(52, 64, t);
    if (t < 96) return 0;
    if (t < 102) return smooth(96, 102, t);
    return 1;
  }
  return 0;
}
const LANES = [
  { name: 'WL', color: '#f59e0b' }, { name: 'WBL∕B', key: 'WBL', color: '#34d399' },
  { name: 'Q', color: '#22d3ee' }, { name: 'RWL', color: '#a78bfa' }, { name: 'RBL', color: '#f472b6' }
];
function phaseAt(t) {
  if (t >= 8 && t < 32) return '① WRITE 1 — WL↑, WBL=1 → Q flips to 1';
  if (t >= 32 && t < 48) return '② HOLD — latch regenerates, nothing moves';
  if (t >= 48 && t < 72) return '③ READ 1 — RWL↑, Q=1 → RBL discharges to 0';
  if (t >= 72 && t < 108) return '④ RECHARGE + HOLD — RBL back to VDD';
  if (t >= 108 && t < 132) return '⑤ WRITE 0 — WL↑, WBL=0 → Q flips to 0';
  if (t >= 132 && t < 148) return '⑥ HOLD — QB=1 now';
  if (t >= 148 && t < 172) return '⑦ READ 0 — RWL↑, Q=0 → RD off, RBL stays 1.8 V';
  if (t >= 172) return '✓ DONE — Q never changed during either read';
  return 'Ready — press Play';
}
function drawWave(tNow) {
  const W = wc.width, H = wc.height, L = 78, R = W - 18, T = 16, B = H - 38;
  wctx.clearRect(0, 0, W, H);
  wctx.fillStyle = '#0a1226'; wctx.fillRect(0, 0, W, H);
  const laneH = (B - T) / LANES.length;
  const X = t => L + (t / T_END) * (R - L);
  // grid
  wctx.strokeStyle = 'rgba(148,163,184,.16)'; wctx.fillStyle = '#8ea2c9'; wctx.font = '12px JetBrains Mono, monospace';
  for (let t = 0; t <= T_END; t += 20) {
    wctx.beginPath(); wctx.moveTo(X(t), T); wctx.lineTo(X(t), B); wctx.stroke();
    wctx.fillText(t + '', X(t) - 8, H - 14);
  }
  wctx.fillText('time (ns)', R - 90, H - 14);
  LANES.forEach((lane, i) => {
    const yHigh = T + i * laneH + 8, yLow = T + (i + 1) * laneH - 10;
    wctx.fillStyle = '#cbd5f5'; wctx.font = 'bold 15px JetBrains Mono, monospace';
    wctx.fillText(lane.name, 8, (yHigh + yLow) / 2 + 5);
    wctx.strokeStyle = 'rgba(148,163,184,.25)';
    wctx.beginPath(); wctx.moveTo(L, yLow); wctx.lineTo(R, yLow); wctx.stroke();
    wctx.beginPath(); wctx.moveTo(L, yHigh); wctx.lineTo(R, yHigh); wctx.stroke();
    wctx.strokeStyle = lane.color; wctx.lineWidth = 3; wctx.shadowColor = lane.color; wctx.shadowBlur = 6;
    wctx.beginPath();
    for (let t = 0; t <= tNow; t += 0.5) {
      const v = sigVal(lane.key || lane.name, t);
      const y = yLow - v * (yLow - yHigh);
      t === 0 ? wctx.moveTo(X(t), y) : wctx.lineTo(X(t), y);
    }
    wctx.stroke(); wctx.shadowBlur = 0;
  });
  // playhead
  wctx.strokeStyle = '#fff'; wctx.lineWidth = 2; wctx.setLineDash([6, 5]);
  wctx.beginPath(); wctx.moveTo(X(tNow), T); wctx.lineTo(X(tNow), B); wctx.stroke(); wctx.setLineDash([]);
  $('wave-phase').textContent = phaseAt(tNow);
  $('wave-time').textContent = 't = ' + tNow.toFixed(0) + ' ns';
}
let waveT = 0, wavePlaying = false, waveLast = 0;
function waveLoop(now) {
  if (!wavePlaying) return;
  const dt = (now - waveLast) / 1000; waveLast = now;
  waveT += dt * 16 * parseFloat($('wave-speed').value) / 1.6;
  if (waveT >= T_END) { waveT = T_END; wavePlaying = false; $('wave-play').textContent = '▶ Play again'; }
  $('wave-scrub').value = waveT;
  drawWave(waveT);
  if (wavePlaying) requestAnimationFrame(waveLoop);
}
$('wave-play').onclick = () => {
  if (wavePlaying) { wavePlaying = false; $('wave-play').textContent = '▶ Resume'; return; }
  if (waveT >= T_END) waveT = 0;
  wavePlaying = true; waveLast = performance.now();
  $('wave-play').textContent = '⏸ Pause';
  requestAnimationFrame(waveLoop);
};
$('wave-restart').onclick = () => { wavePlaying = false; waveT = 0; $('wave-scrub').value = 0; $('wave-play').textContent = '▶ Play'; drawWave(0); };
$('wave-scrub').addEventListener('input', e => { wavePlaying = false; $('wave-play').textContent = '▶ Play'; waveT = parseFloat(e.target.value); drawWave(waveT); });
drawWave(0);

/* ================= LAB 3 — SNM BUTTERFLY ================= */
const sc = $('snmCanvas'), sctx = sc.getContext('2d');
function vtcParams(vdd, cr, pr) {
  return { vm: vdd / 2 + (pr - 0.67) * 0.10 * (vdd / 1.8), w: Math.max(0.04, Math.min(0.18, (0.14 - 0.03 * (cr - 1.33)) * (vdd / 1.8))) };
}
function makeF(vdd, vm, w) { return v => vdd / (1 + Math.exp(Math.max(-30, Math.min(30, (v - vm) / w)))); }
function makeFinv(vdd, vm, w) {
  return y => { const c = Math.max(0.001, Math.min(vdd - 0.001, y)); return Math.max(0, Math.min(vdd, vm + w * Math.log(vdd / c - 1))); };
}
function lobeSNM(vdd, cr, pr, disturb, side) {
  const { vm, w } = vtcParams(vdd, cr, pr), f = makeF(vdd, vm, w), finv = makeFinv(vdd, vm, w);
  const curves = x => {
    const c1 = f(x), c2 = Math.max(0, Math.min(vdd, finv(x) - disturb));
    return [Math.min(c1, c2), Math.max(c1, c2)];
  };
  const xmin = side === 'L' ? 0 : vm, xmax = side === 'L' ? vm : vdd;
  for (let s = vdd * 0.45; s > 0; s -= 0.005) {
    if (s > xmax - xmin) continue;
    for (let x0 = xmin; x0 <= xmax - s + 1e-9; x0 += 0.01) {
      let maxlo = -1, minhi = 1e9, ok = true;
      for (let k = 0; k <= 8; k++) {
        const [lo, hi] = curves(x0 + s * k / 8);
        if (hi - lo < s) { ok = false; break; }
        maxlo = Math.max(maxlo, lo); minhi = Math.min(minhi, hi);
      }
      if (ok && minhi - maxlo >= s) return { s, x: x0, y: maxlo };
    }
  }
  return { s: 0, x: 0, y: 0 };
}
function snmAll(vdd, cr, pr) {
  const holdL = lobeSNM(vdd, cr, pr, 0, 'L'), holdR = lobeSNM(vdd, cr, pr, 0, 'R');
  const hold = Math.min(holdL.s, holdR.s);
  const sq = holdL.s <= holdR.s ? holdL : holdR;
  const d = 0.24 * (1.33 / cr) * (vdd / 1.8);
  const r6 = Math.min(lobeSNM(vdd, cr, pr, d, 'L').s, lobeSNM(vdd, cr, pr, d, 'R').s);
  return { hold, sq, r6, r8: hold };
}
function drawSNM() {
  const vdd = parseFloat($('snm-vdd').value), cr = parseFloat($('snm-cr').value), pr = parseFloat($('snm-pr').value);
  $('v-vdd').textContent = vdd.toFixed(2) + ' V'; $('v-cr').textContent = cr.toFixed(2); $('v-pr').textContent = pr.toFixed(2);
  const { vm, w } = vtcParams(vdd, cr, pr), f = makeF(vdd, vm, w), finv = makeFinv(vdd, vm, w);
  const res = snmAll(vdd, cr, pr);
  const W = sc.width, H = sc.height, L = 64, R = W - 28, Tp = 24, B = H - 58;
  const X = v => L + (v / vdd) * (R - L), Y = v => B - (v / vdd) * (B - Tp);
  sctx.clearRect(0, 0, W, H);
  sctx.fillStyle = '#0a1226'; sctx.fillRect(0, 0, W, H);
  sctx.strokeStyle = 'rgba(148,163,184,.18)'; sctx.fillStyle = '#8ea2c9'; sctx.font = '12px JetBrains Mono, monospace';
  for (let i = 0; i <= 4; i++) {
    const g = vdd * i / 4;
    sctx.beginPath(); sctx.moveTo(X(g), Tp); sctx.lineTo(X(g), B); sctx.stroke();
    sctx.beginPath(); sctx.moveTo(L, Y(g)); sctx.lineTo(R, Y(g)); sctx.stroke();
    sctx.fillText(g.toFixed(1), X(g) - 10, B + 20); sctx.fillText(g.toFixed(1), L - 34, Y(g) + 4);
  }
  sctx.fillStyle = '#cbd5f5'; sctx.font = 'bold 13px Inter, sans-serif';
  sctx.fillText('QB →', R - 60, B + 42); sctx.fillText('Q ↑', L - 44, Tp + 4);
  // diagonal
  sctx.strokeStyle = 'rgba(226,232,240,.35)'; sctx.setLineDash([5, 5]);
  sctx.beginPath(); sctx.moveTo(X(0), Y(0)); sctx.lineTo(X(vdd), Y(vdd)); sctx.stroke(); sctx.setLineDash([]);
  // 6T read disturbed mirror (pink dashed)
  const d = 0.24 * (1.33 / cr) * (vdd / 1.8);
  sctx.strokeStyle = '#f472b6'; sctx.lineWidth = 2.5; sctx.setLineDash([8, 6]); sctx.shadowColor = '#f472b6'; sctx.shadowBlur = 5;
  sctx.beginPath();
  for (let i = 0; i <= 200; i++) { const x = vdd * i / 200, y = Math.max(0, Math.min(vdd, finv(x) - d)); i === 0 ? sctx.moveTo(X(x), Y(y)) : sctx.lineTo(X(x), Y(y)); }
  sctx.stroke(); sctx.setLineDash([]); sctx.shadowBlur = 0;
  // hold curves (cyan)
  sctx.strokeStyle = '#22d3ee'; sctx.lineWidth = 3.5; sctx.shadowColor = '#22d3ee'; sctx.shadowBlur = 7;
  [['f', f], ['finv', finv]].forEach(([, fn]) => {
    sctx.beginPath();
    for (let i = 0; i <= 200; i++) { const x = vdd * i / 200; i === 0 ? sctx.moveTo(X(x), Y(fn(x))) : sctx.lineTo(X(x), Y(fn(x))); }
    sctx.stroke();
  });
  sctx.shadowBlur = 0;
  // inscribed square
  const sq = res.sq;
  if (sq.s > 0) {
    sctx.fillStyle = 'rgba(245,158,11,.28)'; sctx.strokeStyle = '#f59e0b'; sctx.lineWidth = 3;
    sctx.fillRect(X(sq.x), Y(sq.y + sq.s), X(sq.x + sq.s) - X(sq.x), Y(sq.y) - Y(sq.y + sq.s));
    sctx.strokeRect(X(sq.x), Y(sq.y + sq.s), X(sq.x + sq.s) - X(sq.x), Y(sq.y) - Y(sq.y + sq.s));
    sctx.fillStyle = '#fbbf24'; sctx.font = 'bold 14px JetBrains Mono, monospace';
    sctx.fillText('SNM ' + Math.round(res.hold * 1000) + ' mV', X(sq.x) + 6, Y(sq.y + sq.s) - 10);
  }
  const mv = v => Math.round(v * 1000) + ' mV';
  $('snm-hold').textContent = mv(res.hold);
  $('snm-8t').textContent = mv(res.r8);
  $('snm-6t').textContent = mv(res.r6);
  const pct = res.hold > 0 ? Math.round(res.r6 / res.hold * 100) : 0;
  $('snm-verdict').innerHTML = `At VDD=${vdd.toFixed(2)} V the 8T read keeps <b>100%</b> of hold margin; the 6T read keeps only <b>~${pct}%</b>. ` +
    (vdd < 1.1 ? '⚠️ Margin is thin everywhere now — this is why low-voltage designs use 8T + assists.' : 'Raise CR (stronger pull-down) helps the 6T read but starves the write — the trade-off 8T deletes.');
  $('stat-snm').textContent = '≈' + Math.round(res.hold * 1000) + ' mV';
}
['snm-vdd', 'snm-cr', 'snm-pr'].forEach(id => $(id).addEventListener('input', drawSNM));
drawSNM();

/* ================= LAB 4 — ARRAY ================= */
const ROWS = 8, COLS = 8;
let mem = Array.from({ length: ROWS }, (_, r) => Array.from({ length: COLS }, (_, c) => (r + c) % 2));
let selCell = { r: 2, c: 3 };
const grid = $('arrayGrid');
function renderArray(readingRow = -1) {
  grid.innerHTML = '';
  mem.forEach((row, r) => row.forEach((v, c) => {
    const b = document.createElement('button');
    b.className = 'acell' + (v ? ' is1' : '') + (selCell.r === r && selCell.c === c ? ' sel' : '') + (readingRow === r ? ' reading' : '');
    b.textContent = v; b.setAttribute('role', 'gridcell');
    b.setAttribute('aria-label', `row ${r} col ${c} stored ${v}`);
    b.onclick = () => {
      if (selCell.r === r && selCell.c === c) mem[r][c] = 1 - mem[r][c]; // double-click same cell toggles = write opposite
      selCell = { r, c }; renderArray();
      $('array-status').textContent = `Selected row ${r}, col ${c} — stored ${mem[r][c]}. Click it again to flip (write), or Read row ${r}.`;
    };
    grid.appendChild(b);
  }));
}
document.querySelectorAll('[data-fill]').forEach(btn => btn.onclick = () => {
  const mode = btn.dataset.fill;
  mem = mem.map((row, r) => row.map((_, c) => mode === '1' ? 1 : mode === '0' ? 0 : (r + c) % 2));
  renderArray();
  $('array-status').textContent = mode === 'checker' ? 'Checkerboard written. Now Read row 2.' : `All cells written to ${mode}. Read any row to verify.`;
});
$('array-read').onclick = async () => {
  const r = selCell.r;
  $('array-status').textContent = `Reading row ${r}… RWL[${r}]↑, each column's RBL discharges or holds…`;
  for (let c = 0; c < COLS; c++) {
    renderArray(r);
    await sleep(140);
    const cells = grid.children;
    if (cells[r * COLS + c]) cells[r * COLS + c].style.boxShadow = mem[r][c] ? '0 0 0 3px #f472b6' : '0 0 0 3px #22d3ee';
  }
  $('array-status').textContent = `Row ${r} read through sense amps: ${mem[r].join(' ')}  (pink ring = RBL discharged = stored 1)`;
  renderArray();
};
renderArray();

/* ================= tabs + misc ================= */
document.querySelectorAll('.tab').forEach(tab => tab.onclick = () => {
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.flow-panel').forEach(p => p.classList.remove('active'));
  tab.classList.add('active');
  $('flow-' + tab.dataset.tab).classList.add('active');
});
$('copy-cmd').onclick = async () => {
  try { await navigator.clipboard.writeText($('run-cmd').innerText); $('copy-cmd').textContent = 'Copied ✓'; }
  catch (e) { $('copy-cmd').textContent = 'Select & copy manually'; }
  setTimeout(() => $('copy-cmd').textContent = 'Copy', 2000);
};
