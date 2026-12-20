'use strict';

const calcCSS = `
.calc-root{font-size:14px;color:var(--ink);font-variant-numeric:tabular-nums;line-height:1.55}
.calc-root .tabs{margin:0 0 16px;display:flex}
.calc-root .tabs>button{flex:1;min-height:40px}
.calc-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.calc-field{display:grid;gap:5px;color:#52647f;font-size:13px}
.calc-field:first-child,.calc-field:last-child:nth-child(even){grid-column:1/-1}
.calc-input{display:flex;align-items:center;background:#fff;border:1px solid var(--line);border-radius:10px;padding:0 12px;gap:4px;white-space:nowrap}
.calc-input:focus-within{border-color:var(--blue);box-shadow:0 0 0 3px #1767df15}
.calc-input:has([aria-invalid=true]){border-color:#c34a30}
.calc-input input{min-width:0;width:100%;height:42px;appearance:textfield;background:none;font:inherit;font-size:16px;font-weight:600;color:var(--ink);padding:0;border:0;outline:none}
.calc-input input::-webkit-inner-spin-button,.calc-input input::-webkit-outer-spin-button{-webkit-appearance:none}
.calc-result{margin:18px 0 12px}
.calc-main{border-radius:16px;background:linear-gradient(115deg,#edf5ff,#f6f9ff);padding:16px;color:#36547c;font-size:13px}
.calc-main strong{display:block;font-size:clamp(21px,6vw,29px);font-weight:700;line-height:1.5;color:var(--blue);overflow-wrap:anywhere}
.calc-line{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin:12px 0;color:#52647f;flex-wrap:wrap}
.calc-line b{color:var(--ink);margin-left:auto}
.calc-table{margin:10px 0;border-collapse:collapse;font-size:13px;width:100%;table-layout:fixed}
.calc-table :is(th,td){padding:10px 2px;border-bottom:1px solid var(--line);text-align:right;overflow-wrap:anywhere}
.calc-table th{font-weight:500;color:#52647f}
.calc-table thead th,.calc-table tbody tr:last-child td{color:var(--blue);font-weight:650}
.calc-table tr>:first-child{text-align:left;width:26%}
.calc-note,.calc-err{font-size:12px;line-height:1.75;margin:10px 0 0;color:#62738a}
.calc-err{font-size:14px;color:#ae3922}
@media(max-width:420px){.calc-table{font-size:12px}.calc-fields{gap:10px}.calc-input{padding:0 9px}}
`;

function calculator(kind) {
  if (!$('#calc-styles')) {
    const style = document.createElement('style');
    style.id = 'calc-styles';
    style.textContent = calcCSS;
    document.head.append(style);
  }
  const saving = kind === 'save',
    subsidy = kind === 'subsidy';
  const title = saving ? '提前还款对比' : subsidy ? '贴息测算' : '贷款计算器';
  const fields = [
    ['amount', saving ? '剩余本金' : '贷款金额', '万元', 100, 0.01, 10000, 0.01],
    ['years', saving ? '剩余期限' : '贷款期限', '年', 20, 1, 50, 1],
    ['rate', '年利率', '%', 3.45, 0, 24, 0.01],
  ];
  if (saving) fields.push(['advance', '提前还款金额', '万元', 20, 0, 10000, 0.01]);
  if (subsidy)
    fields.push(
      ['ratio', '利息补贴比例', '%', 30, 0, 100, 0.01],
      ['period', '贴息期限', '年', 3, 1, 50, 1],
      ['cap', '补贴总上限', '元', 30000, 0, 100000000, 0.01]
    );
  const fieldHTML = fields
    .map(
      ([name, label, unit, value, min, max, step]) =>
        `<label class="calc-field">${label}<span class="calc-input"><input type="number" name="${name}" value="${value}" aria-label="${label}（${unit}）" min="${min}" max="${max}" step="${step}" inputmode="${step === 1 ? 'numeric' : 'decimal'}" required>${unit}</span></label>`
    )
    .join('');
  const note = saving
    ? '假设本期计息前归还部分或全部本金，不计手续费。缩期方案保持原月供（等额本息）或每期本金（等额本金），末期按实际余额结清。'
    : subsidy
      ? '从首期起按实际利息的自设比例补贴，最长不超过贷款期限，累计不超过补贴总上限。参数仅作示例，不代表实际政策。'
      : '按固定年利率、每月一期测算，不含其他费用。等额本息的月供基本相同，等额本金的月供逐月减少。';
  show(
    title,
    `<div class="calc-root">
    <div class="tabs" role="group" aria-label="还款方式">
      <button data-calc="fixed" aria-pressed="true">等额本息</button>
      <button data-calc="principal" aria-pressed="false">等额本金</button>
    </div>
    <div class="calc-fields">${fieldHTML}</div>
    <div class="calc-result" aria-live="polite" aria-atomic="true"></div>
    <p class="calc-note">${note} 合计按未舍入金额计算，逐期显示可能有尾差。</p>
  </div>`
  );

  const root = $('#panel .calc-root');
  const result = root.querySelector('.calc-result');
  const price = (n) => '¥' + fmt(n);
  const summary = (label, value, detail) =>
    `<div class="calc-main">${label}<strong>${value}</strong>${detail}</div>`;
  const line = (label, value) => `<div class="calc-line"><span>${label}</span><b>${value}</b></div>`;
  let type = 'fixed';

  function refresh() {
    const values = {};
    let error = '';
    for (const [name, label, unit, , min, max, step] of fields) {
      const input = root.querySelector(`[name="${name}"]`);
      const number = input.valueAsNumber;
      values[name] = number;
      const excessive = name === 'advance' && number > values.amount;
      const valid = input.validity.valid && !excessive;
      input.setAttribute('aria-invalid', String(!valid));
      if (!valid && !error) {
        error = excessive
          ? '提前还款金额不能超过剩余本金。'
          : `${label}请输入 ${min} 至 ${max} ${unit}，${step === 1 ? '限整数' : '最多两位小数'}。`;
      }
    }
    if (error) {
      result.innerHTML = `<p class="calc-err">${error}</p>`;
      return;
    }
    const { amount, years, rate, advance, ratio, period, cap } = values;
    const p = Math.round(amount * 10000),
      n = years * 12;
    const fixed = type === 'fixed';
    if (saving) {
      const paid = Math.round(advance * 10000);
      const r = compare(p, rate, n, type, paid);
      const info =
        paid === p
          ? '一次结清，后续无需还款'
          : paid === 0
            ? '尚未提前还款，两个方案保持原计划'
            : `缩期后少还 ${n - r.shorter.length} 期，降月供后首期少还 ${price(r.original[0].amount - r.lower[0].amount)}`;
      const row = (label, a, b) => `<tr><th scope="row">${label}</th><td>${a}</td><td>${b}</td></tr>`;
      result.innerHTML =
        summary('提前还款后剩余本金', price(p - paid), info) +
        `<table class="calc-table" aria-label="两种方案对比"><thead><tr><th scope="col">方案</th><th scope="col">缩短期限</th><th scope="col">减少月供</th></tr></thead><tbody>
        ${row('剩余期数', r.shorter.length + ' 期', r.lower.length + ' 期')}
        ${row('首期月供', price(r.shorter[0]?.amount ?? 0), price(r.lower[0]?.amount ?? 0))}
        ${row('剩余利息', price(sum(r.shorter, 'rawInterest')), price(sum(r.lower, 'rawInterest')))}
        ${row('节省利息', price(r.saveTerm), price(r.savePay))}
        </tbody></table>` +
        line('原计划总利息', price(r.interest));
      return;
    }
    const rows = LoanModel.schedule(p, rate, n, type);
    const interest = sum(rows, 'rawInterest');
    if (subsidy) {
      const months = Math.min(n, period * 12);
      const raw = rows.slice(0, months).reduce((s, r) => s + r.rawInterest, 0);
      const grant = Math.min(cap, LoanModel.cents((raw * ratio) / 100));
      result.innerHTML =
        summary(
          '预计累计贴息',
          price(grant),
          `覆盖前 ${months} 期 · ${grant === cap ? '已达到补贴上限' : '补贴比例 ' + ratio + '%'}`
        ) +
        line('覆盖期内利息', price(raw)) +
        line('原计划总利息', price(interest)) +
        line('贴息后总利息', price(interest - grant));
    } else {
      result.innerHTML =
        summary(
          fixed ? '预计每月还款' : '预计首月还款',
          price(rows[0].amount),
          `共 ${n} 期 · ${fixed ? '每月等额还款' : '末期还款 ' + price(rows.at(-1).amount)}`
        ) +
        line('首期本金', price(rows[0].principal)) +
        line('首期利息', price(rows[0].interest)) +
        line('总利息', price(interest)) +
        line('本息合计', price(p + interest));
    }
  }
  root.addEventListener('input', refresh);
  const options = root.querySelectorAll('[data-calc]');
  options.forEach((button) =>
    button.addEventListener('click', () => {
      type = button.dataset.calc;
      options.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
      refresh();
    })
  );
  refresh();
}
