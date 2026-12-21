'use strict';

// 仅在当前页面内按客户保存演示快照。切换客户不会丢失回单或串账，刷新即重置。
// 不连接支付接口，不采集卡号、验证码或密码。
const demoAccounts = new Map();
const dueToday = () => acc.next && gap(acc.next.date) === 0;
let pendingBill = null;

function chooseCustomer(id, reset = false) {
  const customer = customers.find((item) => item.id === id);
  if (!customer) return;
  if (reset) {
    demoAccounts.delete(id);
    seen.delete(id);
    for (const k of reminders.keys()) if (k.startsWith(id + '-')) reminders.delete(k);
  }
  pendingBill = null;
  acc = demoAccounts.get(id) || account(customer);
  cursor = hasReceipts() ? today : acc.next?.date || today;
  page('home');
  toast(reset ? '已恢复该客户的初始账单' : '当前演示客户 · ' + customer.name);
}

function customerStatus(c, snapshot) {
  if (!snapshot) return c.status;
  if (snapshot.settled) return '已全部结清';
  if (snapshot.next && gap(snapshot.next.date) === 0) {
    return snapshot.short ? '今日到期 · 余额不足' : '今日到期 · 余额充足';
  }
  if (snapshot.prepayments.length)
    return snapshot.prepayments[0].mode === 'full' ? '已提前结清一笔' : '已部分提前还款';
  if (snapshot.receipt) return '今日已还';
  return snapshot.next && gap(snapshot.next.date) < 0 ? '已逾期' : '还款中';
}

function selectUser() {
  const choices = customers.map((c) => {
    const updated = demoAccounts.get(c.id);
    const selected = acc.c.id === c.id;
    const status = customerStatus(c, updated);
    return `<button class="choice" data-person="${c.id}" aria-pressed="${selected}">
      <span class="initial">${c.name[0]}</span>
      <span class="flex1"><b>${c.name}</b><small>${status}</small></span>
      <span>${LoanLevels.retailFor(c.aum)?.name ?? ''}</span>${selected ? ic('check', 20) : ic('right', 15)}
    </button>`;
  });
  show(
    '切换演示客户',
    '<p class="muted">前两位客户今天到期，可分别体验直接还款和余额不足。</p>' + choices.join('')
  );
}

function retailBadge() {
  // 只呈现层级名称，不把资产和规则拼进页面、提示或无障碍文案。
  if (!acc.retail) return '';
  return `<span class="retail-badge ${acc.retail.key}" aria-label="零售客户层级，${acc.retail.name}">
    <svg aria-hidden="true" viewBox="0 0 20 18" width="15" height="14">
      <path fill="currentColor" d="M1 6 5 1h10l4 5-9 11Z"/>
      <path fill="#fff" opacity=".68" d="m5 1 2 5 3-5 3 5 2-5ZM1 6h6l3 11Z"/>
      <path fill="#fff" opacity=".32" d="M7 6h6l-3 11Z"/>
    </svg>${acc.retail.name}</span>`;
}

function levelCards() {
  const retail = acc.retail ? `<div><small>零售客户层级</small><b>${acc.retail.name}</b></div>` : '';
  return `<section class="box level-pair" aria-label="层级与权益">
    ${retail}
    <button data-go="benefits"><small>成长权益层级</small><b>${acc.benefit.name}${ic('right', 15)}</b></button>
  </section>`;
}

// 仅显示权益名称和当前可用状态。基础还款服务不受权益层级或暂停状态影响。
function showBenefits() {
  const { c, benefit } = acc;
  const paused = c.due < 0;
  const rows = LoanLevels.benefitTiers
    .map(
      (t) => `<li class="${t === benefit ? 'current' : ''}">
    <span>${t.name}</span><span>${t.perk}</span>
    <small>${c.score < t.min ? '待解锁' : paused ? '已暂停' : '已解锁'}</small></li>`
    )
    .join('');
  show(
    '成长权益',
    `<div class="note">当前权益层级<strong>${benefit.name}</strong>成长值 ${c.score}</div>
    <h3>我的权益</h3><ul class="tier-list">${rows}</ul>
    <p class="muted">权益内容仅供演示，基础还款服务始终可用。</p>
    ${primary('知道了', 'close')}`
  );
}

// “立即还款”只打开核对页。缺钱时必须先手动模拟补足，再单独确认。
// 金额隐藏时保留脱敏，要求主动显示本笔金额后才能继续模拟。
function confirmBill(covered = 0) {
  const row = acc.next;
  pendingBill = null;
  if (!dueToday()) return acc.receipt ? showReceipt() : plan();
  if (hidden) {
    return show(
      '核对还款金额',
      '<p>账户金额已隐藏，请先显示金额并核对本期账单。</p>' +
        primary('显示金额并核对', 'unmask') +
        cancelPayment()
    );
  }
  pendingBill = row;
  const shortage = acc.short > 0;
  const info = shortage
    ? `<div class="shortage">${ic('alert')}余额不足，还差 ${yen(acc.short)}</div>`
    : line('还款后卡内余额', yen(LoanModel.cents(acc.c.cash - row.amount)));
  show(
    shortage ? '还款卡余额不足' : '确认当日还款',
    `<div class="pay-amount">
    <span>本期应还（元）</span><strong>${money(row.amount)}</strong>
    <small>${row.title} · 第 ${row.period} 期 · ${key(row.date)}</small></div>
    <div class="bill-lines">
      ${line('本金', yen(row.principal))}${line('利息', yen(row.interest))}
      ${line('还款卡', '兴业银行 · 尾号 6688')}${line('可用余额', yen(acc.c.cash))}${info}
    </div>
    <p class="muted demo-notice">${covered ? '已模拟补足 ' + yen(covered) + '，尚未还款。' : shortage ? '补足后还需确认还款。' : '本次将一次还清本期本息。'}仅演示，不发生真实资金变动。</p>
    ${shortage ? primary('模拟补足差额', 'cover') : primary('确认模拟还款', 'confirm')}
    ${cancelPayment()}`
  );
}

function cancelPayment() {
  return '<button class="download cancel-pay" data-go="close">暂不还款</button>';
}

function submitBill(coverOnly) {
  if (!pendingBill || !dialog.open) return;
  // 先消费确认时保留的账单，避免连点重复记账。模拟补足不会触发还款。
  const row = pendingBill;
  const shortfall = acc.short;
  pendingBill = null;
  try {
    acc = coverOnly ? LoanModel.coverShortfall(acc, row) : LoanModel.payToday(acc, row);
  } catch (error) {
    show('本次未扣款', '<p>' + error.message + '</p>' + primary('返回首页', 'home'));
    return;
  }
  demoAccounts.set(acc.c.id, acc);
  if (!coverOnly) {
    seen.delete(acc.c.id);
    cursor = today;
  }
  render();
  if (coverOnly) return confirmBill(shortfall);
  showReceipt(true);
}

const hasReceipts = () => !!acc.receipt || acc.prepayments.length > 0;

// 按实际提交次数汇总。合并收取的到期本息已经在提前还款总额内，不重复计入。
function receiptRow() {
  if (!hasReceipts()) return '';
  const total = LoanModel.cents((acc.receipt?.amount ?? 0) + sum(acc.prepayments, 'total'));
  return `<button class="receipt-link" data-go="receipt">${ic('check', 18)}<b>今日已还 ${yen(total)}</b>
    <span>查看回单</span>${ic('right', 15)}</button>`;
}

function receiptList(loanId) {
  const payments = acc.prepayments.filter((r) => !loanId || r.id === loanId);
  if (!loanId && acc.receipt) payments.push(acc.receipt);
  payments.sort((a, b) => b.paidAt - a.paidAt);
  const viewReceipt = (r) => (r.mode ? Prepayment.receipt(r) : showReceipt());
  if (payments.length === 1) return viewReceipt(payments[0]);
  show(
    '今日还款回单',
    payments
      .map(
        (r, i) => `<button class="choice" data-receipt="${i}">
    <span class="flex1"><b>${r.title} · ${r.end}</b><small>${r.mode ? Prepayment.labels[r.mode] : '第 ' + r.period + ' 期还款'}</small></span><b>${yen(r.total ?? r.amount)}</b>${ic('right', 15)}</button>`
      )
      .join('')
  );
  dialog
    .querySelectorAll('[data-receipt]')
    .forEach((b) => (b.onclick = () => viewReceipt(payments[b.dataset.receipt])));
}

function showReceipt(success = false) {
  const r = acc.receipt;
  if (!r) return;
  const time = key(r.paidAt) + ' ' + pad(r.paidAt.getHours()) + ':' + pad(r.paidAt.getMinutes());
  show(
    success ? '模拟还款成功' : '模拟还款回单',
    `<div class="pay-amount paid">
    <div class="success-check">${ic('check', 27)}</div>
    <strong>${yen(r.amount)}</strong><small>${r.title} · 第 ${r.period} 期已还清</small>
    </div>
    ${line('还款时间', time)}${line('还款卡', '尾号 6688')}
    ${line('本金', yen(r.principal))}${line('利息', yen(r.interest))}
    ${line('还款后卡内余额', yen(r.after))}${line('该笔贷款剩余本金', yen(r.balance))}
    ${r.nextDate ? line('当时下期还款日', key(r.nextDate)) : ''}
    <p class="muted">本回单仅供演示，不产生真实扣款。刷新页面可重新体验。</p>
    ${primary('完成', 'home')}<button class="download" data-plan="${r.id}" data-period="${r.period}">查看本期还款记录</button>`
  );
}
