/* ============================================================
   401k Calculator USA 2025
   Author: DarnOsint
   License: MIT
   ============================================================ */

'use strict';

// ─── 2025 IRS LIMITS ────────────────────────────────────────
const IRS = {
  EMPLOYEE_LIMIT_UNDER_50:   23500,   // 2025 elective deferral limit
  EMPLOYEE_LIMIT_50_PLUS:    31000,   // includes $7,500 catch-up
  CATCH_UP:                   7500,
  TOTAL_LIMIT_UNDER_50:      70000,   // 415(c) total limit
  TOTAL_LIMIT_50_PLUS:       77500,
  EARLY_WITHDRAWAL_AGE:      59.5,
  RMD_START_AGE:             73,
  SS_EARLY:                  62,
  SS_FULL:                   67,
  SS_MAX:                    70,
};

// ─── STATE ───────────────────────────────────────────────────
let accountType = 'traditional'; // 'traditional' | 'roth'
let chartInstance = null;

// ─── HELPERS ─────────────────────────────────────────────────
const fmt = (n, decimals = 0) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(n);

const pct = (n) => `${n.toFixed(1)}%`;

const el = (id) => document.getElementById(id);

const get = (id) => parseFloat(el(id).value) || 0;

// ─── TOGGLE TYPE ─────────────────────────────────────────────
function setType(type) {
  accountType = type;

  const btnTrad = el('btn-traditional');
  const btnRoth = el('btn-roth');

  btnTrad.classList.remove('active', 'roth-active');
  btnRoth.classList.remove('active', 'roth-active');

  if (type === 'traditional') {
    btnTrad.classList.add('active');
    el('type-badge').textContent  = 'Traditional';
    el('type-badge').style.color  = 'var(--blue)';
    el('type-badge').style.background = 'var(--blue-bg)';
    el('type-badge').style.borderColor = 'var(--blue)';
    el('tax-label').textContent   = 'Annual Tax Savings (Traditional)';
    el('tax-sub').textContent     = 'Pre-tax contributions reduce your taxable income';
    el('taxRateField').style.display = '';
  } else {
    btnRoth.classList.add('active', 'roth-active');
    el('type-badge').textContent  = 'Roth';
    el('type-badge').style.color  = 'var(--green)';
    el('type-badge').style.background = 'var(--green-bg)';
    el('type-badge').style.borderColor = 'var(--green)';
    el('tax-label').textContent   = 'Tax-Free Retirement Benefit (Roth)';
    el('tax-sub').textContent     = 'Qualified withdrawals are 100% tax-free';
    el('taxRateField').style.display = '';
  }

  calculate();
}

// ─── COMPOUND GROWTH ─────────────────────────────────────────
// FV = currentBalance × (1+r)^n + annualContrib × ((1+r)^n − 1) / r × (1+r)
function futureValue(currentBalance, annualContrib, rateDecimal, years) {
  if (years <= 0) return currentBalance;
  if (rateDecimal === 0) return currentBalance + annualContrib * years;

  const r = rateDecimal;
  const n = years;
  const growth = Math.pow(1 + r, n);
  return currentBalance * growth + annualContrib * ((growth - 1) / r) * (1 + r);
}

// ─── MAIN CALCULATE ──────────────────────────────────────────
function calculate() {
  const currentAge    = Math.round(get('currentAge'));
  const retirementAge = Math.round(get('retirementAge'));
  const salary        = get('salary');
  const empPct        = get('empContrib') / 100;
  const currentBal    = get('currentBalance');
  const matchRate     = get('matchPercent') / 100;
  const matchUpToPct  = get('matchUpTo') / 100;
  const returnRate    = get('returnRate') / 100;
  const taxRate       = get('taxRate') / 100;

  // ── Derived values ──
  const years         = Math.max(0, retirementAge - currentAge);
  const isAge50Plus   = currentAge >= 50;
  const empLimit      = isAge50Plus ? IRS.EMPLOYEE_LIMIT_50_PLUS : IRS.EMPLOYEE_LIMIT_UNDER_50;
  const totalLimit    = isAge50Plus ? IRS.TOTAL_LIMIT_50_PLUS    : IRS.TOTAL_LIMIT_UNDER_50;

  const rawEmpContrib     = salary * empPct;
  const cappedEmpContrib  = Math.min(rawEmpContrib, empLimit);

  // Employer matches up to matchUpToPct of salary, at matchRate rate
  const matchableBase    = Math.min(salary * empPct, salary * matchUpToPct);
  const employerMatch    = salary * matchUpToPct > 0 ? matchableBase * matchRate : 0;

  // Total 415(c) limit check
  const totalAnnual       = cappedEmpContrib + employerMatch;
  const cappedTotal       = Math.min(totalAnnual, totalLimit);
  const effectiveEmployer = Math.max(0, cappedTotal - cappedEmpContrib);

  const annualSavings     = cappedEmpContrib + effectiveEmployer;

  // Projection
  const projectedBalance  = futureValue(currentBal, annualSavings, returnRate, years);

  // Monthly income (4% rule)
  const monthlyIncome     = (projectedBalance * 0.04) / 12;

  // Tax calculations
  let taxNow   = 0; // Traditional: tax savings today
  let taxRetire = 0; // Roth: estimate of tax-free value

  if (accountType === 'traditional') {
    taxNow = cappedEmpContrib * taxRate; // annual pre-tax benefit
  } else {
    // Roth: the tax-free withdrawal benefit at retirement
    // Estimate: what the monthly income would owe if taxed at retirementTaxRate (assume ~15%)
    const estRetireTaxRate = 0.15;
    taxRetire = monthlyIncome * 12 * estRetireTaxRate;
  }

  // ── Alerts ──
  renderAlerts({
    currentAge, retirementAge, years, isAge50Plus,
    rawEmpContrib, cappedEmpContrib, empLimit,
    totalAnnual, totalLimit,
    employerMatch, matchUpToPct, empPct,
    cappedTotal,
  });

  // ── Tiles ──
  el('res-emp-contrib').textContent    = fmt(cappedEmpContrib);
  el('res-employer-match').textContent = fmt(effectiveEmployer);
  el('res-total-annual').textContent   = fmt(annualSavings);
  el('res-projected').textContent      = fmt(projectedBalance);
  el('res-monthly').textContent        = fmt(monthlyIncome);

  if (accountType === 'traditional') {
    el('res-tax').textContent = fmt(taxNow);
  } else {
    el('res-tax').textContent = `~${fmt(taxRetire)}/yr`;
  }

  // ── Comparison block ──
  renderComparison({
    currentBal, annualSavings, returnRate, years,
    cappedEmpContrib, taxRate, monthlyIncome, projectedBalance,
  });

  // ── SS block ──
  el('ss-block').style.display    = 'block';

  // ── Year-by-year table ──
  renderTable({
    currentAge, retirementAge, years,
    currentBal, cappedEmpContrib, effectiveEmployer,
    annualSavings, returnRate,
  });

  // ── Chart ──
  renderChart({ currentAge, retirementAge, years, currentBal, annualSavings, returnRate });
}

// ─── ALERTS ──────────────────────────────────────────────────
function renderAlerts({ currentAge, retirementAge, years, isAge50Plus,
  rawEmpContrib, cappedEmpContrib, empLimit,
  totalAnnual, totalLimit, employerMatch, matchUpToPct, empPct, cappedTotal }) {

  const container = el('alerts');
  container.innerHTML = '';

  const add = (cls, icon, msg) => {
    const div = document.createElement('div');
    div.className = `alert ${cls}`;
    div.innerHTML = `<span>${icon}</span><span>${msg}</span>`;
    container.appendChild(div);
  };

  if (years <= 0) {
    add('alert-err', '⚠️', 'Retirement age must be greater than your current age.');
    return;
  }

  // IRS employee limit exceeded
  if (rawEmpContrib > empLimit) {
    const limitLabel = isAge50Plus ? '$31,000 (age 50+ with catch-up)' : '$23,500';
    add('alert-err', '🚫',
      `Your contribution of ${fmt(rawEmpContrib)} exceeds the 2025 IRS employee deferral limit of ${limitLabel}. ` +
      `Calculation uses the capped amount of ${fmt(cappedEmpContrib)}.`);
  }

  // Total 415(c) limit
  if (totalAnnual > totalLimit) {
    add('alert-warn', '⚠️',
      `Combined employee + employer contributions (${fmt(totalAnnual)}) exceed the 2025 IRS total limit of ` +
      `${fmt(totalLimit)}. Capped to ${fmt(cappedTotal)}.`);
  }

  // Employer match left on the table
  if (employerMatch > 0 && empPct < matchUpToPct) {
    const leftover = (matchUpToPct - empPct) * 100;
    add('alert-warn', '💸',
      `You're leaving free employer match money on the table! ` +
      `Increase your contribution by ${leftover.toFixed(1)}% of salary to capture the full match.`);
  }

  // No employer match
  if (employerMatch === 0 && matchUpToPct > 0) {
    add('alert-info', 'ℹ️', 'Your contribution is $0 — you\'re forfeiting all employer match. Even a small contribution captures free money.');
  }

  // Catch-up reminder
  if (currentAge >= 48 && currentAge < 50) {
    add('alert-info', '📅',
      `At age 50 you can make catch-up contributions — increasing your limit by $7,500/year (to $31,000 total for 2025).`);
  }

  // Early withdrawal warning
  if (retirementAge < IRS.EARLY_WITHDRAWAL_AGE) {
    add('alert-warn', '⚠️',
      `Withdrawing before age 59½ incurs a 10% early withdrawal penalty plus ordinary income tax (Traditional) on the distribution.`);
  }

  // RMD note
  add('alert-info', '📋',
    `Required Minimum Distributions (RMDs) begin at age ${IRS.RMD_START_AGE} per the SECURE 2.0 Act. ` +
    (accountType === 'roth' ? 'Roth 401(k) accounts are exempt from RMDs after 2024.' : 'Traditional 401(k) accounts are subject to RMDs.'));
}

// ─── COMPARISON BLOCK ────────────────────────────────────────
function renderComparison({ currentBal, annualSavings, returnRate, years,
  cappedEmpContrib, taxRate, monthlyIncome, projectedBalance }) {

  el('comparison-block').style.display = 'block';

  // Both types have same projected balance (contributions identical, only tax timing differs)
  const tradBalance  = projectedBalance;
  const rothBalance  = projectedBalance; // same gross; tax treatment differs at withdrawal

  // Traditional: after-tax monthly (assume 20% blended rate in retirement)
  const retireBlendedTax = 0.20;
  const tradAfterTax = monthlyIncome * (1 - retireBlendedTax);
  const rothAfterTax = monthlyIncome; // fully tax-free (qualified distributions)

  // Traditional: tax savings now
  const tradTaxSavingsNow = cappedEmpContrib * taxRate;

  el('comp-trad-tax-now').textContent  = `+${fmt(tradTaxSavingsNow)}/yr`;
  el('comp-trad-balance').textContent  = fmt(tradBalance);
  el('comp-trad-monthly').textContent  = `${fmt(tradAfterTax)}/mo`;

  el('comp-roth-balance').textContent  = fmt(rothBalance);
  el('comp-roth-monthly').textContent  = `${fmt(rothAfterTax)}/mo`;

  // Recommendation
  const diff = rothAfterTax - tradAfterTax;
  const noteEl = el('comp-recommendation');
  if (taxRate >= 0.24) {
    noteEl.textContent =
      `At your current ${pct(taxRate * 100)} tax rate, Traditional 401(k) provides ` +
      `${fmt(tradTaxSavingsNow)}/year in immediate tax savings. ` +
      `Roth may be advantageous if you expect a higher tax rate in retirement. ` +
      `After-tax income advantage of Roth: +${fmt(diff)}/month.`;
  } else {
    noteEl.textContent =
      `At your current ${pct(taxRate * 100)} tax rate, Roth 401(k) may provide better long-term value ` +
      `through tax-free withdrawals — especially if your tax rate rises. ` +
      `Roth after-tax monthly income is +${fmt(diff)}/month more than Traditional after taxes.`;
  }
}

// ─── YEAR-BY-YEAR TABLE ──────────────────────────────────────
function renderTable({ currentAge, retirementAge, years, currentBal,
  cappedEmpContrib, effectiveEmployer, annualSavings, returnRate }) {

  el('table-block').style.display = 'block';

  const tbody = el('yearTableBody');
  tbody.innerHTML = '';

  let balance       = currentBal;
  let totalContribs = 0;
  const now         = new Date().getFullYear();

  for (let y = 0; y <= years; y++) {
    const age  = currentAge + y;
    const year = now + y;

    let growth      = 0;
    let empC        = 0;
    let empM        = 0;

    if (y === 0) {
      // Starting year — just show current balance, no contrib yet
    } else {
      growth        = balance * returnRate;
      empC          = cappedEmpContrib;
      empM          = effectiveEmployer;
      balance       = balance + growth + empC + empM;
      totalContribs += empC + empM;
    }

    const tr  = document.createElement('tr');
    const isR = age === retirementAge;
    if (isR) tr.classList.add('row-retirement');

    tr.innerHTML = `
      <td>${year}${isR ? ' 🎉' : ''}</td>
      <td>${age}${isR ? ' (Retire)' : ''}</td>
      <td>${y === 0 ? '—' : fmt(empC)}</td>
      <td>${y === 0 ? '—' : fmt(empM)}</td>
      <td>${y === 0 ? '—' : fmt(growth)}</td>
      <td><strong>${fmt(balance)}</strong></td>
    `;

    tbody.appendChild(tr);
  }
}

// ─── CHART ───────────────────────────────────────────────────
function renderChart({ currentAge, retirementAge, years, currentBal, annualSavings, returnRate }) {
  el('chart-block').style.display = 'block';

  const canvas  = el('growthChart');
  const ctx     = canvas.getContext('2d');

  // Set canvas dimensions
  const dpr    = window.devicePixelRatio || 1;
  const W      = canvas.offsetWidth  || canvas.parentElement.clientWidth || 600;
  const H      = 260;

  canvas.width  = W * dpr;
  canvas.height = H * dpr;
  canvas.style.width  = W + 'px';
  canvas.style.height = H + 'px';
  ctx.scale(dpr, dpr);

  // Build data points
  const labels      = [];
  const balances    = [];
  const contribLine = [];

  let balance     = currentBal;
  let totalContrib = currentBal;

  for (let y = 0; y <= years; y++) {
    labels.push(currentAge + y);

    if (y > 0) {
      const growth = balance * returnRate;
      balance      = balance + growth + annualSavings;
      totalContrib += annualSavings;
    }

    balances.push(balance);
    contribLine.push(totalContrib);
  }

  const maxVal  = Math.max(...balances) * 1.05 || 1;
  const pad     = { top: 20, right: 16, bottom: 36, left: 64 };
  const chartW  = W - pad.left - pad.right;
  const chartH  = H - pad.top - pad.bottom;

  // Clear
  ctx.clearRect(0, 0, W, H);

  // Grid lines
  const gridLines = 5;
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = 'rgba(48,54,61,0.8)';
  ctx.lineWidth = 1;

  for (let i = 0; i <= gridLines; i++) {
    const y = pad.top + (chartH / gridLines) * i;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(pad.left + chartW, y);
    ctx.stroke();

    // Y-axis labels
    const val = maxVal * (1 - i / gridLines);
    ctx.fillStyle = 'rgba(139,148,158,0.85)';
    ctx.font = '11px -apple-system, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(fmtK(val), pad.left - 6, y + 4);
  }

  ctx.setLineDash([]);

  // Helper to map data → canvas coords
  const xPos = (i)   => pad.left + (i / (balances.length - 1 || 1)) * chartW;
  const yPos = (val) => pad.top + chartH - (val / maxVal) * chartH;

  // Contribution fill area
  ctx.beginPath();
  ctx.moveTo(xPos(0), yPos(contribLine[0]));
  for (let i = 1; i < contribLine.length; i++) {
    ctx.lineTo(xPos(i), yPos(contribLine[i]));
  }
  ctx.lineTo(xPos(contribLine.length - 1), pad.top + chartH);
  ctx.lineTo(xPos(0), pad.top + chartH);
  ctx.closePath();
  const contribGrad = ctx.createLinearGradient(0, 0, 0, H);
  contribGrad.addColorStop(0, 'rgba(88,166,255,0.18)');
  contribGrad.addColorStop(1, 'rgba(88,166,255,0.02)');
  ctx.fillStyle = contribGrad;
  ctx.fill();

  // Contribution line
  ctx.beginPath();
  ctx.moveTo(xPos(0), yPos(contribLine[0]));
  for (let i = 1; i < contribLine.length; i++) {
    ctx.lineTo(xPos(i), yPos(contribLine[i]));
  }
  ctx.strokeStyle = 'rgba(88,166,255,0.7)';
  ctx.lineWidth   = 1.5;
  ctx.stroke();

  // Balance fill area
  ctx.beginPath();
  ctx.moveTo(xPos(0), yPos(balances[0]));
  for (let i = 1; i < balances.length; i++) {
    ctx.lineTo(xPos(i), yPos(balances[i]));
  }
  ctx.lineTo(xPos(balances.length - 1), pad.top + chartH);
  ctx.lineTo(xPos(0), pad.top + chartH);
  ctx.closePath();
  const balGrad = ctx.createLinearGradient(0, pad.top, 0, pad.top + chartH);
  balGrad.addColorStop(0, 'rgba(227,179,65,0.25)');
  balGrad.addColorStop(1, 'rgba(227,179,65,0.02)');
  ctx.fillStyle = balGrad;
  ctx.fill();

  // Balance line
  ctx.beginPath();
  ctx.moveTo(xPos(0), yPos(balances[0]));
  for (let i = 1; i < balances.length; i++) {
    ctx.lineTo(xPos(i), yPos(balances[i]));
  }
  ctx.strokeStyle = 'rgba(227,179,65,0.95)';
  ctx.lineWidth   = 2.5;
  ctx.lineJoin    = 'round';
  ctx.stroke();

  // X-axis labels (show every N years)
  ctx.fillStyle   = 'rgba(139,148,158,0.85)';
  ctx.font        = '11px -apple-system, sans-serif';
  ctx.textAlign   = 'center';
  const labelStep = Math.max(1, Math.floor(labels.length / 8));

  for (let i = 0; i < labels.length; i += labelStep) {
    ctx.fillText(`${labels[i]}`, xPos(i), H - 8);
  }
  // Always show last
  if ((labels.length - 1) % labelStep !== 0) {
    ctx.fillText(`${labels[labels.length - 1]}`, xPos(labels.length - 1), H - 8);
  }

  // End dot
  const lastX = xPos(balances.length - 1);
  const lastY = yPos(balances[balances.length - 1]);
  ctx.beginPath();
  ctx.arc(lastX, lastY, 5, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(227,179,65,1)';
  ctx.fill();
}

function fmtK(n) {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000)     return `$${(n / 1_000).toFixed(0)}K`;
  return `$${Math.round(n)}`;
}

// ─── LIVE INPUTS ─────────────────────────────────────────────
function setupLiveInputs() {
  const ids = ['currentAge', 'retirementAge', 'salary', 'empContrib',
    'currentBalance', 'matchPercent', 'matchUpTo', 'returnRate', 'taxRate'];

  ids.forEach((id) => {
    const input = el(id);
    if (!input) return;
    input.addEventListener('input', () => {
      // Update age hint
      if (id === 'currentAge' || id === 'retirementAge') updateAgeHint();
      // Update contrib limit hint
      if (id === 'currentAge' || id === 'empContrib' || id === 'salary') updateContribHint();
      calculate();
    });
  });
}

function updateAgeHint() {
  const age     = Math.round(get('currentAge'));
  const retAge  = Math.round(get('retirementAge'));
  const years   = retAge - age;
  const hintEl  = el('age-hint');

  if (years <= 0) {
    hintEl.textContent = 'Retirement age must be greater than current age.';
    hintEl.className   = 'hint error';
  } else {
    hintEl.textContent = `${years} years until retirement`;
    hintEl.className   = 'hint';
  }

  if (age >= 50) {
    hintEl.textContent += ` · Catch-up eligible (+$7,500)`;
  }
}

function updateContribHint() {
  const age      = Math.round(get('currentAge'));
  const salary   = get('salary');
  const empPct   = get('empContrib') / 100;
  const limit    = age >= 50 ? IRS.EMPLOYEE_LIMIT_50_PLUS : IRS.EMPLOYEE_LIMIT_UNDER_50;
  const contrib  = salary * empPct;
  const hintEl   = el('contrib-limit-hint');

  if (contrib > limit) {
    hintEl.textContent = `Exceeds 2025 IRS limit of ${fmt(limit)}`;
    hintEl.className   = 'hint error';
  } else {
    const remaining = limit - contrib;
    hintEl.textContent = `${fmt(remaining)} remaining of ${fmt(limit)} limit`;
    hintEl.className   = 'hint';
  }
}

// ─── RESIZE CHART ────────────────────────────────────────────
let resizeTimer = null;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(calculate, 180);
});

// ─── INIT ────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  setupLiveInputs();
  updateAgeHint();
  updateContribHint();
  calculate();
});
