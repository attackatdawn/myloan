'use strict';
const { today, plus, month, gap, pad, key, cn, week, fmt, customers, compare, account, sum } = LoanModel;
const $ = (sel) => document.querySelector(sel);
const dialog = $('#panel');

let acc = account(customers[0]),
  hidden = false,
  scene = 'home',
  cursor = acc.next.date,
  filter = 'all';
let lastFocus, toastTimer;
const reminders = new Map(),
  seen = new Set();
const money = (x) => (hidden ? '••••••' : fmt(x));
const yen = (x) => (hidden ? '••••••' : '¥' + fmt(x));
const reminderKey = () => acc.c.id + '-' + acc.next.id + '-' + key(acc.next.date);
const savedReminder = () => acc.next && reminders.get(reminderKey());
const upcoming = (r) =>
  gap(r.date) < 0
    ? '已逾期 ' + -gap(r.date) + ' 天'
    : gap(r.date)
      ? '还有 ' + gap(r.date) + ' 天'
      : '今日还款';
const shortDate = (d) => pad(d.getMonth() + 1) + '/' + pad(d.getDate());
const dateFull = (d) => d.getFullYear() + '年' + cn(d);
const pill = (t, cls = '') => `<span class="badge ${cls}">${t}</span>`;
const jump = (id, txt, cls = 'link') =>
  `<button class="${cls}" data-go="${id}">${txt}${ic('right', 14)}</button>`;

const nav = [
  ['home', '首页', 'home'],
  ['loans', '贷款', 'list'],
  ['dates', '日历', 'calendar'],
  ['toolbox', '工具', 'tools'],
  ['mine', '我的', 'user'],
];
const services = [
  ['calc', '贷款计算器'],
  ['save', '提前还款'],
  ['subsidy', '贴息测算'],
  ['reminder', '还款提醒'],
  ['house', '住房日历'],
  ['benefits', '成长权益'],
];
const compactServices = [
  ['calc', '贷款计算'],
  ['save', '提前还款'],
  ['subsidy', '贴息测算'],
  ['toolbox', '全部服务'],
];
glyphs.support =
  '<path d="M3 14v-2a9 9 0 1 1 18 0v4a5 5 0 0 1-5 5h-3"/><rect x="3" y="11" width="4.5" height="7" rx="2"/><rect x="16.5" y="11" width="4.5" height="7" rx="2"/><path d="M11 21h2" stroke-width="3"/>';
const allArt =
  '<svg aria-hidden="true" class="art" viewBox="0 0 48 48"><defs><linearGradient id="tint" x2="0.6" y2="1"><stop stop-color="#ac9aff"/><stop offset="1" stop-color="#6653df"/></linearGradient></defs><g fill="url(#tint)"><rect x="4" y="4" width="18" height="18" rx="6"/><rect x="4" y="26" width="18" height="18" rx="6"/><rect x="26" y="26" width="18" height="18" rx="6"/></g><rect x="26" y="4" width="18" height="18" rx="6" fill="#9183fa" transform="rotate(20 35 13)"/></svg>';
const toolsGrid = (items = services) =>
  `<div class="grid-services">${items.map(([k, label]) => `<button data-go="${k}">${k === 'toolbox' ? allArt : art(k)}${label}</button>`).join('')}</div>`;
{
  $('#screen').insertAdjacentHTML(
    'afterbegin',
    `<div class="signal" aria-hidden="true"><time></time><svg viewBox="0 0 69 15" width="69" height="15" fill="currentColor">
    <rect y="9" width="3" height="4" rx=".7"/><rect x="4.4" y="7" width="3" height="6" rx=".7"/><rect x="8.8" y="4" width="3" height="9" rx=".7"/><rect x="13.2" y="1" width="3" height="12" rx=".7"/>
    <path d="M21 5q8-7 16 0l-2 2q-6-5.4-12 0zM24 8q5-4 10 0l-2 2q-3-2.5-6 0zM27 11q2-2 4 0l-2 2.5z"/>
    <rect x="43" y="2" width="22" height="11" rx="3" stroke="currentColor" stroke-opacity=".6" fill="none"/><rect x="44.7" y="3.7" width="18.6" height="7.6" rx="1.5"/><rect x="66" y="5.8" width="1.5" height="3.5" rx=".7"/></svg></div>`
  );
  function clock() {
    const now = new Date();
    $('.signal time').textContent = now.getHours() + ':' + pad(now.getMinutes());
  }
  clock();
  setInterval(clock, 30000);
}
function customer() {
  return `<div class="hello"><button class="persona" data-go="switch" aria-label="切换演示客户，当前${acc.c.name}">您好，${acc.c.name}${ic('down', 16)}</button>${retailBadge()}</div>`;
}
function loanRow(l) {
  return `<button data-detail="${l.id}" class="loan-row"><span class="token ${l.id}">${art(l.id)}</span><span class="loan-name"><b>${l.title}</b><small>${l.done ? '已结清 · 尾号 ' + l.end : gap(l.next.date) < 0 ? '已逾期 ' + Math.abs(gap(l.next.date)) + ' 天' : '已还 ' + l.count + ' / ' + l.plan.length + ' 期'}</small></span><span class="loan-value"><b>${l.done ? '已结清' : yen(l.balance)}</b><small>${l.done ? key(l.closedAt ?? l.plan.at(-1).date) : '年利率 ' + l.rate.toFixed(2) + '%'}</small></span>${ic('right', 15)}</button>`;
}
function heroPhone() {
  const { c, next: r, short, settled } = acc;
  if (!r)
    return `<div class="sky"><div class="m-width">${customer()}<h1 class="no-dues">${settled ? '贷款已全部结清' : '先算算每月还多少'}</h1><div class="sky-sub">${settled ? '当前没有待还款项' : '选择适合自己的贷款期限'}</div></div></div>
    <div class="box task">${receiptRow()}<button class="primary" data-go="${settled ? 'loans' : 'calc'}">${settled ? '查看历史贷款' : '试算每月还款'}${ic('arrow')}</button></div>`;
  const late = gap(r.date) < 0;
  const due = dueToday();
  const amount = money(r.amount).split('.');
  return `<div class="sky"><div class="m-width">${customer()}
    <div class="due-label">${late ? '逾期应还' : due ? '今日应还' : '下笔应还'}（元）${eye()}</div>
    <h1 class="figures">${amount[0]}${hidden ? '' : `<span>.${amount[1]}</span>`}</h1>
    <div class="sky-sub">${ic('calendar', 16)}${cn(r.date)}<i></i>${r.title}${due ? '<span class="demo-label">演示</span>' : ''}</div>
    </div></div>
    <section class="box task">${receiptRow()}<button class="fund-info" data-go="funds">
      <span class="paymark">${art('card')}</span><span class="paymeta"><b>还款卡 <span>（6688）</span></b><small>可用余额 ${yen(c.cash)}</small></span>
      <span class="paydiff ${short ? '' : 'ok'}"><b>${short ? '还差 ' + yen(short) : '余额充足'}</b><small>${upcoming(r)}</small></span>${ic('right', 15)}</button>
      <div class="pay-action">
      ${due ? '<button data-go="pay" class="primary">立即还款</button><button data-go="plan" class="soft-button">还款计划</button>' : `<button data-go="plan" class="primary">查看还款计划</button><button class="soft-button" data-go="${late ? 'help' : 'reminder'}">${ic(late ? 'chat' : 'bell', 17)}${late ? '还款帮助' : savedReminder() ? '已设提醒' : '设置提醒'}</button>`}</div>
    </section>`;
}
function accountBox() {
  if (!acc.active.length) return '';
  return `<section class="box holdings"><div class="box-title"><h2>我的贷款</h2>${jump('loans', '查看全部')}</div>
  <div class="m-total">剩余本金合计<strong>${yen(acc.balance)}</strong></div>${acc.active.map(loanRow).join('')}</section>`;
}
function allLoans() {
  const list = acc.loans.filter((l) => filter === 'all' || (l.done ? 'done' : 'active') === filter);
  return `<section class="m-summary"><div>剩余本金合计（元）${eye()}</div><b>${money(acc.balance)}</b><small>还款中 ${acc.active.length} 笔　·　已结清 ${acc.loans.length - acc.active.length} 笔</small></section>
    <section class="box details-card"><div class="tabs">${[
      ['all', '全部'],
      ['active', '还款中'],
      ['done', '已结清'],
    ]
      .map(([k, v]) => `<button data-filter="${k}" aria-pressed="${filter === k}">${v}</button>`)
      .join('')}</div>
    ${list.length ? list.map(loanRow).join('') : '<div class="blank">' + art('bag') + '暂无此类贷款</div>'}</section>
    ${primary('查看还款日历', 'dates')}`;
}
function monthPage() {
  const rows = acc.events.filter((r) => key(r.date).slice(0, 7) === key(cursor).slice(0, 7));
  return `<div class="box calendar">${calendar()}</div><div class="box details-card">
    <div class="box-title"><h2>${cursor.getMonth() + 1}月待还</h2><strong>${yen(sum(rows, 'amount'))}</strong></div>
    ${rows.length ? rows.map((r) => `<button class="loan-row" data-plan="${r.id}" data-period="${r.period}"><span class="token ${r.id}">${art(r.id)}</span><span class="loan-name"><b>${r.title}</b><small>${cn(r.date)} · 第 ${r.period} 期</small></span><b>${yen(r.amount)}</b>${ic('right', 15)}</button>`).join('') : '<div class="blank">本月暂无待还账单</div>'}</div>`;
}
const helpCard = () =>
  `<button class="box manager" data-go="help">${portraits(true)}<span class="flex1"><b>饶经理 · 专属客户经理</b><small>上海分行营业部</small></span>${ic('chat', 21)}</button>`;
const actionRow = (icon, title, dest, desc = '') =>
  `<button class="action-row" data-go="${dest}">${ic(icon, 21)}<b>${title}</b><small>${desc}</small>${ic('right', 16)}</button>`;
function profile() {
  return `<button class="persona-card box" data-go="switch">${portraits()}<span class="flex1"><b>${acc.c.name}</b><small>演示客户 · ${customerStatus(acc.c, acc)}</small></span>切换${ic('swap', 18)}</button>
  ${levelCards()}
  ${demoAccounts.has(acc.c.id) ? '<div class="box details-card">' + receiptRow() + actionRow('swap', acc.prepayments.length || acc.c.due !== 0 ? '重置还款演示' : '重新体验今日还款', 'replay') + '</div>' : ''}
  <div class="box details-card">${actionRow('bell', '消息中心', 'messages', !seen.has(acc.c.id) && (acc.next || hasReceipts()) ? '有新消息' : '')}${actionRow('calendar', '还款提醒', 'reminder', savedReminder() ? '已设置' : '')}${actionRow('list', '我的贷款', 'loans')}${actionRow(hidden ? 'off' : 'eye', '账户金额', 'visibility', hidden ? '已隐藏' : '显示中')}</div>${helpCard()}`;
}
function render() {
  document.body.dataset.scene = scene;
  document.querySelector('meta[name="theme-color"]').content = scene === 'home' ? '#144cbf' : '#ffffff';
  if (scene === 'prepay') return Prepayment.renderPage();
  $('#pay-bar').replaceChildren();
  $('#main-nav').innerHTML = nav
    .map(
      ([id, title, icon]) =>
        `<button data-go="${id}" ${scene === id ? 'aria-current="page"' : ''}>${ic(icon, 23)}<span>${title}</span></button>`
    )
    .join('');
  const titles = { loans: '我的贷款', dates: '还款日历', toolbox: '贷款工具', mine: '我的' };
  $('#tools').innerHTML =
    `${scene === 'home' ? '<button data-go="help" aria-label="还款帮助">' + ic('support', 22) + '</button>' : '<button class="back-home" data-go="home" aria-label="返回首页">' + ic('left', 22) + '</button><h1>' + titles[scene] + '</h1>'}<button class="bell ${(acc.next || hasReceipts()) && !seen.has(acc.c.id) ? 'new' : ''}" aria-label="消息中心" data-go="messages">${ic('bell', 23)}</button>`;
  const view = $('#view');
  switch (scene) {
    case 'home':
      view.innerHTML =
        heroPhone() +
        `<div class="shortcuts">${toolsGrid(compactServices)}</div>${accountBox()}${banner()}${helpCard()}`;
      break;
    case 'loans':
      view.innerHTML = allLoans();
      break;
    case 'dates':
      view.innerHTML = '<section id="calendar" aria-label="还款日历">' + monthPage() + '</section>';
      break;
    case 'toolbox':
      view.innerHTML = `<button class="box trial" data-go="trial"><b>提前还款怎么算？</b><small>比较缩短期限与减少月供</small><span>开始试算 ${ic('arrow', 16)}</span>${art('save')}</button><div class="box details-card"><h2>常用工具</h2>${toolsGrid()}</div><div class="box details-card">${actionRow('plan', '还款计划', 'plan')}${actionRow('chat', '还款帮助', 'help')}</div>`;
      break;
    case 'mine':
      view.innerHTML = profile();
      break;
  }
}

function eye() {
  return `<button data-go="visibility" class="eye" aria-label="${hidden ? '显示' : '隐藏'}账户金额" aria-pressed="${hidden}">${ic(hidden ? 'off' : 'eye', 20)}</button>`;
}

function calendar() {
  let y = cursor.getFullYear(),
    m = cursor.getMonth();
  const first = new Date(y, m, 1, 12),
    start = (first.getDay() + 6) % 7;
  const num = new Date(y, m + 1, 0).getDate(),
    size = Math.ceil((num + start) / 7) * 7;
  const matches = acc.events.filter((r) => key(r.date) === key(cursor));
  const localEvents = acc.events.filter((r) => r.date.getFullYear() === y && r.date.getMonth() === m);
  const dates = new Set(acc.events.map((r) => key(r.date)));
  const paidDay = hasReceipts() && key(today);
  let buttons = '';
  for (let i = 0; i < size; i++) {
    const d = plus(first, i - start),
      active = key(d) === key(cursor),
      now = key(d) === key(today),
      event = dates.has(key(d)),
      paid = paidDay === key(d);
    buttons += `<button class="day ${m === d.getMonth() ? '' : 'outside'} ${now ? 'now' : ''} ${event ? 'due' : paid ? 'cleared' : ''}" aria-label="${dateFull(d)}${event ? ' 有还款' : ''}${paid ? ' 已还款' : ''}" aria-pressed="${active}" data-day="${key(d)}"><span>${d.getDate()}</span></button>`;
  }
  return `<div class="box-title"><button class="calendar-today" data-go="now">今天</button><div class="months"><button data-month="-1" aria-label="上个月">${ic('left', 16)}</button><b>${y}年${m + 1}月</b><button data-month="1" aria-label="下个月">${ic('right', 16)}</button></div></div>
    <div class="days" style="--rows:${size / 7}">${[...'一二三四五六日'].map((x) => '<span>' + x + '</span>').join('')}${buttons}</div>
    <div class="cal-foot" aria-live="polite">${paidDay === key(cursor) ? receiptRow() : ''}${matches.length ? matches.map((r) => `<button data-plan="${r.id}" data-period="${r.period}"><i></i><b>${shortDate(cursor)}</b> ${r.title}<strong>${yen(r.amount)}</strong>${ic('right', 15)}</button>`).join('') : paidDay === key(cursor) ? '' : `<div>${cn(cursor)} 暂无还款${localEvents.length ? `<button class="link" data-day="${key(localEvents[0].date)}">本月账单 ${ic('right', 14)}</button>` : acc.next ? jump('next', '最近一笔') : ''}</div>`}</div>`;
}

function banner() {
  if (acc.next && gap(acc.next.date) < 0)
    return `<button class="box housing" data-go="help"><b>还款遇到困难？</b><small>查看常见问题和还款说明</small><span>查看帮助 ${ic('arrow', 15)}</span></button>`;
  const isHome = ['zhang', 'chen', 'zhao'].includes(acc.c.id);
  return `<button class="box housing" data-go="${isHome ? 'house' : 'calc'}"><b>${isHome ? '距离交房还有 <em>18</em> 天' : '每月还款，提前心里有数'}</b><small>${isHome ? '预计 ' + dateFull(plus(today, 18)) + ' 交房' : '调整金额与期限，比较两种还款方式'}</small><span>${isHome ? '查看住房日历' : '打开贷款计算器'} ${ic('arrow', 16)}</span></button>`;
}

function show(title, html) {
  if (!dialog.open) lastFocus = document.activeElement;
  dialog.innerHTML = `<div class="panel-head"><h2 id="panel-title">${title}</h2><button aria-label="关闭" data-go="close">${ic('close', 21)}</button></div><div class="panel-body">${html}</div>`;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  dialog.querySelector('[data-go=close]').focus({ preventScroll: true });
}
function toast(msg) {
  clearTimeout(toastTimer);
  $('#toast').textContent = msg;
  $('#toast').classList.add('visible');
  toastTimer = setTimeout(() => $('#toast').classList.remove('visible'), 2300);
}
const line = (a, b) => `<div class="line"><span>${a}</span><b>${b}</b></div>`;
const primary = (txt, go) => `<button class="primary" data-go="${go}">${txt}</button>`;
const loanBy = (id) => acc.loans.find((l) => l.id === id);
function noSchedule(title) {
  show(
    title,
    `<div class="blank">${art('house')}<b>${acc.settled ? '贷款已全部结清' : '暂无贷款记录'}</b>目前没有待还款项。</div>` +
      primary(acc.settled ? '查看历史记录' : '试算月供', acc.settled ? 'loans' : 'calc')
  );
}
function prepayHistory(l) {
  const records = acc.prepayments.filter((r) => r.id === l.id);
  if (!records.length) return '';
  return `<button class="receipt-link" data-history="${l.id}">${ic('check', 18)}<b>提前还款记录 · ${records.length} 笔</b><span>查看回单</span>${ic('right', 15)}</button>`;
}

function detail(l) {
  show(
    l.title,
    `<div class="note">${l.done ? '贷款已结清' : '剩余本金（元）'}<strong>${l.done ? key(l.closedAt ?? l.plan.at(-1).date) : money(l.balance)}</strong>贷款尾号 ${l.end}</div>
    ${line('还款方式', '等额本息')}${line('执行年利率', l.rate.toFixed(2) + '%')}${line('已还期数', l.closedAt ? l.count + ' 期（已提前结清）' : l.count + ' / ' + l.plan.length + ' 期')}
    ${l.next ? line(gap(l.next.date) < 0 ? '逾期应还' : '下笔应还', yen(l.next.amount)) + line('约定还款日', key(l.next.date)) : ''}
    ${prepayHistory(l)}
    ${dueToday() && l.next === acc.next ? primary('立即还款', 'pay') : ''}
    ${Prepayment.eligible(l) ? `<button class="soft-button pre-entry-point" data-prepay="${l.id}">提前还款</button>` : ''}
    <button class="primary" data-plan="${l.id}">${l.done ? '查看历史还款' : '查看还款计划'}</button>`
  );
}
function plan(id, period) {
  const l = loanBy(id) || acc.active[0];
  if (!l) return noSchedule('还款计划');
  const n = l.plan.length,
    from = period || l.next?.period || Math.max(1, n - 11);
  const rows = l.plan.slice(from - 1, from + 11);
  const choices = acc.active
    .map((x) => `<button data-plan="${x.id}" aria-pressed="${x === l}">${x.title}</button>`)
    .join('');
  const list = rows
    .map(
      (r) => `<details class="period ${l.next === r ? 'current' : ''}" ${r.period === from ? 'open' : ''}>
    <summary><span>第 ${r.period} 期<small>${key(r.date)}</small></span>${r.paid ? pill('已还') : r === l.next ? pill(gap(r.date) < 0 ? '逾期' : '下笔', gap(r.date) < 0 ? 'red' : 'marked') : ''}<b>${yen(r.amount)}</b>${ic('down', 16)}</summary>
    <div>${line('本金', yen(r.principal))}${line('利息', yen(r.interest))}${line('还款后剩余本金', yen(r.balance))}</div></details>`
    )
    .join('');
  show(
    l.done ? '历史还款' : '还款计划',
    `${l.done ? '' : `<div class="tabs">${choices}</div>`}
    <div class="under"><b>${l.title} · ${l.end}</b><small>共 ${n} 期</small></div>
    ${dueToday() && l.next === acc.next && from === l.next.period ? primary('立即还款', 'pay') : ''}
    ${prepayHistory(l)}${list}
    <div class="pagination"><button data-plan="${l.id}" data-period="${Math.max(1, from - 12)}" ${from === 1 ? 'disabled' : ''}>${ic('left', 15)}前 12 期</button>
    <button data-plan="${l.id}">${l.done ? '最近一期' : '回到下笔'}</button>
    <button data-plan="${l.id}" data-period="${from + 12}" ${from + 12 > n ? 'disabled' : ''}>后 12 期${ic('right', 15)}</button></div>
    <p class="muted">模拟等额本息计划，分项四舍五入可能有分位差异。</p>`
  );
}
function funds() {
  if (dueToday()) return confirmBill();
  const { next: r, short, c } = acc;
  const warning = gap(r.date) < 0;
  show(
    '还款卡明细',
    `<div class="note ${short ? 'warm' : ''}">${short ? '本笔还差（元）' : '本笔余额充足'}<strong>${short ? money(short) : '已备足'}</strong>${r.title} · ${key(r.date)}</div>
  ${line('本笔应还', yen(r.amount))}${line('还款卡', '兴业银行 · 尾号 6688')}${line('卡内可用余额', yen(c.cash))}
  <p class="muted">${warning ? '本期已逾期，以上金额未计可能产生的其他费用，请核对账单。' : short ? '请在还款日前将差额存入这张卡。演示页不会转账或扣款。' : '本次比较仅包含下一笔应还金额，余额变化后需重新核对。'}</p>
  ${warning ? primary('查看逾期账单', 'plan') : primary(savedReminder() ? '管理提醒' : '设置还款提醒', 'reminder')}`
  );
}
function reminder() {
  const r = acc.next;
  if (!r) return noSchedule('还款提醒');
  if (dueToday()) return confirmBill();
  if (gap(r.date) < 0)
    return show('还款提醒', '<p>本笔已到还款日，请先核对账单。</p>' + primary('查看账单', 'plan'));
  const days = savedReminder();
  show(
    '还款提醒',
    `<div class="note">${r.title} · 尾号 ${r.end}<strong>${dateFull(r.date)}</strong>应还 ${yen(r.amount)}</div>
    <h3>提前几天提醒我</h3>
    <div class="tabs remind">${[1, 3, 5]
      .filter((x) => x <= gap(r.date))
      .map((x) => `<button data-early="${x}" aria-pressed="${x === (days || 1)}">${x} 天</button>`)
      .join('')}</div>
    <p class="muted">仅在当前演示页面记录，刷新后清除。需要系统提醒时，可下载日历文件后自行导入。文件不含金额、姓名和卡号。</p>
    ${primary(days ? '更新提醒' : '保存提醒', 'remember')}
    <button class="download" data-go="ics">${ic('download', 16)} 下载日历文件</button>
    ${days ? '<button class="download cancel" data-go="forget">取消本笔提醒</button>' : ''}`
  );
}
function calendarFile(n) {
  const d = plus(acc.next.date, -n);
  const compact = (d) => key(d).replaceAll('-', '');
  const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const data = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//MyLoan//CN//ZH',
    'BEGIN:VEVENT',
    'UID:' + compact(acc.next.date) + '-reminder@myloan.local',
    'DTSTAMP:' + stamp,
    'DTSTART:' + compact(d) + 'T090000',
    'DTEND:' + compact(d) + 'T091500',
    'SUMMARY:核对还款卡余额（演示）',
    'BEGIN:VALARM',
    'TRIGGER:PT0S',
    'ACTION:DISPLAY',
    'DESCRIPTION:还款提醒',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([data], { type: 'text/calendar;charset=utf-8' }));
  a.download = '还款提醒-' + key(d) + '.ics';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function messages() {
  seen.add(acc.c.id);
  $('.bell').classList.remove('new');
  if (!acc.next) return hasReceipts() ? show('消息中心', receiptRow()) : noSchedule('消息中心');
  const r = acc.next;
  show(
    '消息中心',
    `${receiptRow()}<button class="notification" data-go="funds">${art('card')}<span><b>${r.title} · ${upcoming(r)}</b><small>${cn(r.date)}应还 ${yen(r.amount)}，${acc.short ? '还差 ' + yen(acc.short) : '卡内余额充足'}。</small></span>${ic('right')}</button>
  ${savedReminder() ? `<button class="notification" data-go="reminder">${art('reminder')}<span><b>已设置还款提醒</b><small>${cn(plus(r.date, -savedReminder()))} 核对还款卡余额</small></span>${ic('right')}</button>` : ''}`
  );
}
function house() {
  const available = ['zhang', 'chen', 'zhao'].includes(acc.c.id);
  show(
    '住房日历',
    available
      ? `<div class="note picture">距离交房<strong>18 天</strong>${dateFull(plus(today, 18))}</div>
  <ol class="steps"><li><b>今天</b>核对交房通知、整理合同与资料</li><li><b>${cn(plus(today, 18))}</b>预计交房，记录验房和交接事项</li><li><b>交房后</b>核对装修预算及每月支出</li></ol>
  <p class="muted">日期和节点均为演示，以实际交房通知为准。</p>${primary('测算装修贷款月供', 'calc')}`
      : '<div class="blank">' + art('home') + '当前客户暂无交房安排</div>' + primary('试算月供', 'calc')
  );
}
function help() {
  show(
    '还款帮助',
    `<div class="adviser"><div>${portraits(true)}<div><b>饶经理 · 专属客户经理</b><small>上海分行营业部</small></div></div></div>
    <h3>常见问题</h3>
    ${[
      ['还款卡余额不足怎么办？', '先核对账单和还款卡尾号，在约定还款日前备足资金。页面只展示模拟金额。'],
      ['如何查看本期本金和利息？', '在还款计划中选择对应贷款，再点开期次查看本金、利息及剩余本金。'],
      ['如何核对逾期账单？', '先核对原约定还款日，再通过银行官方渠道确认当前应还总额和还款方式。'],
    ]
      .map(([q, a]) => `<details class="faq"><summary>${q}${ic('down', 16)}</summary><p>${a}</p></details>`)
      .join('')}
    <p class="muted">设计稿只提供常见问题解答，不会拨号或联系真实客户经理。</p>`
  );
}

function page(id) {
  if (dialog.open) dialog.close();
  scene = id;
  filter = 'all';
  render();
  (document.body.classList.contains('desktop') ? $('#phone') : window).scrollTo(0, 0);
}
function updateCalendar(date, focus) {
  cursor = date;
  $('#calendar').innerHTML = monthPage();
  if (focus) $('#calendar ' + focus)?.focus({ preventScroll: true });
}
function go(id) {
  switch (id) {
    case 'home':
    case 'loans':
    case 'dates':
    case 'toolbox':
    case 'mine':
      page(id);
      break;
    case 'close':
      pendingBill = null;
      dialog.close();
      break;
    case 'switch':
      selectUser();
      break;
    case 'plan':
      plan();
      break;
    case 'messages':
      messages();
      break;
    case 'funds':
      funds();
      break;
    case 'benefits':
      showBenefits();
      break;
    case 'pay':
      confirmBill();
      break;
    case 'unmask':
      hidden = false;
      render();
      confirmBill();
      break;
    case 'cover':
      submitBill(true);
      break;
    case 'confirm':
      submitBill(false);
      break;
    case 'receipt':
      receiptList();
      break;
    case 'replay':
      chooseCustomer(acc.c.id, true);
      break;
    case 'tools':
      show('贷款工具与服务', toolsGrid() + primary('查看还款计划', 'plan'));
      break;
    case 'save':
      Prepayment.open();
      break;
    case 'trial':
      calculator('save');
      break;
    case 'calc':
    case 'subsidy':
      calculator(id);
      break;
    case 'reminder':
      reminder();
      break;
    case 'house':
      house();
      break;
    case 'help':
      help();
      break;
    case 'visibility':
      hidden = !hidden;
      render();
      $('.eye')?.focus({ preventScroll: true });
      break;
    case 'now':
      updateCalendar(today, '[data-go="now"]');
      break;
    case 'next':
      updateCalendar(acc.next.date, '[aria-pressed=true]');
      break;
    case 'remember':
    case 'forget':
    case 'ics': {
      const n = Number($('.remind [aria-pressed="true"]').dataset.early);
      if (id === 'ics') {
        calendarFile(n);
        break;
      }
      if (id === 'remember') reminders.set(reminderKey(), n);
      else reminders.delete(reminderKey());
      dialog.close();
      render();
      toast(id === 'remember' ? '已记录 ' + cn(plus(acc.next.date, -n)) + ' 的演示提醒' : '已取消本笔提醒');
      break;
    }
  }
}
document.addEventListener('click', (e) => {
  const button = e.target.closest('button');
  if (!button) return;
  const d = button.dataset;
  // 连点“补足”时，第二次点击可能落在刚出现的确认键上。
  if (d.go === 'confirm' && e.detail > 1) return;
  if (d.go) go(d.go);
  if (d.person) chooseCustomer(d.person);
  if (d.day) updateCalendar(new Date(d.day + 'T12:00:00'), '[aria-pressed=true]');
  if (d.month) {
    const date = month(cursor, Number(d.month)),
      first = acc.events.find((r) => key(r.date).slice(0, 7) === key(date).slice(0, 7));
    updateCalendar(
      first?.date || new Date(date.getFullYear(), date.getMonth(), 1, 12),
      '[data-month="' + d.month + '"]'
    );
  }
  if (d.plan) plan(d.plan, Number(d.period));
  if (d.detail) detail(loanBy(d.detail));
  if (d.prepay) Prepayment.open(d.prepay);
  if (d.history) receiptList(d.history);
  if (d.filter) {
    filter = d.filter;
    render();
    $('[data-filter="' + filter + '"]').focus({ preventScroll: true });
  }
  if (d.early)
    document
      .querySelectorAll('[data-early]')
      .forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
});
dialog.addEventListener('click', (e) => {
  if (e.target === dialog) {
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      dialog.close();
  }
});
dialog.addEventListener('close', () => {
  if (!dialog.open) pendingBill = null;
  if (!dialog.open && lastFocus?.isConnected) lastFocus.focus({ preventScroll: true });
});
render();
