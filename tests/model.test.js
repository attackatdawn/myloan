'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  account,
  customers,
  compare,
  schedule,
  cents,
  today,
  plus,
  month,
  key,
  gap,
} = require('../mobile/model.js');

function scenario(id, overrides = {}) {
  const customer = customers.find((c) => c.id === id);
  assert.ok(customer, id);
  return account({ ...customer, ...overrides });
}

test('总余额合并两笔在贷本金，备款缺口仅计算最近一笔', () => {
  const a = scenario('zhang');
  assert.deepEqual(
    a.active.map((l) => [l.id, l.balance]),
    [
      ['home', 890212.34],
      ['flash', 18500],
    ]
  );
  assert.equal(a.balance, 908712.34);
  assert.equal(a.next.amount, 5773.94);
  assert.equal(a.short, 4493.94);
  assert.equal(scenario('chen').short, 5093.94);
  assert.equal(scenario('zhang', { cash: 5773.93 }).short, 0.01);
  assert.equal(scenario('zhang', { cash: 5773.94 }).short, 0);
  assert.equal(scenario('zhou').short, 0);
});

test('首页和计划使用同一期，区分今天、未来和已逾期', () => {
  for (const [id, days] of [
    ['zhang', 5],
    ['chen', 3],
    ['wang', -12],
    ['zhou', 9],
    ['zhao', 18],
  ]) {
    const a = scenario(id);
    const home = a.loans.find((l) => l.id === 'home');
    assert.equal(home.next.period, 37);
    assert.equal(gap(home.next.date), days);
    assert.equal(key(home.next.date), key(plus(today, days)));
    assert.equal(a.next.id, days > 12 ? 'flash' : 'home');
    assert.equal(gap(a.next.date), Math.min(days, 12));
  }
  assert.equal(gap(scenario('zhang', { due: 0 }).next.date), 0);
  assert.equal(scenario('wang').short, 5773.94);
});

test('还款日跨年、闰日及月末按原合同日对齐', () => {
  const jan = new Date(2024, 0, 31, 12);
  assert.equal(key(month(jan, -1)), '2023-12-31');
  assert.equal(key(month(jan, 1)), '2024-02-29');
  assert.equal(key(month(jan, 2)), '2024-03-31');
  assert.equal(key(month(jan, 13)), '2025-02-28');
  assert.equal(key(plus(new Date(2026, 11, 31, 12), 1)), '2027-01-01');
  assert.equal(key(jan), '2024-01-31');
});

test('还款日历只含未还期次，按日期合并两份合同，结清记录不参与', () => {
  const a = scenario('zhao');
  assert.equal(a.events.length, 240 - 36 + (12 - 3));
  assert.ok(a.events.every((r, i) => !r.paid && (!i || r.date >= a.events[i - 1].date)));
  assert.deepEqual([a.next.id, a.next.period, a.next.amount], ['flash', 4, 2109.89]);
  for (const l of a.loans) {
    assert.ok(l.plan.every((r, i) => r.id === l.id && r.paid === i < l.count));
    assert.equal(l.plan.at(-1).balance, 0);
    assert.deepEqual(
      a.events.filter((r) => r.id === l.id),
      l.plan.slice(l.count)
    );
  }
});

test('结清客户保留历史，新客没有合同，两者都不产生应还或提醒缺口', () => {
  const li = scenario('li'),
    sun = scenario('sun');
  assert.ok(li.settled && li.loans.length > 0);
  assert.ok(sun.fresh && sun.loans.length === 0);
  for (const a of [li, sun]) {
    assert.deepEqual([a.balance, a.short, a.active.length, a.events.length], [0, 0, 0, 0]);
    assert.equal(a.next, undefined);
    assert.ok(a.loans.every((l) => l.done && !l.next && l.balance === 0 && l.plan.every((r) => r.paid)));
  }
});

test('不同客户及重复打开同一客户都独立生成计划，互不改写', () => {
  const a = scenario('zhang'),
    b = scenario('chen');
  a.next.amount = 0;
  a.next.date.setDate(a.next.date.getDate() + 1);
  a.active.pop();
  assert.deepEqual([b.next.amount, gap(b.next.date), b.active.length], [5773.94, 3, 2]);
  const again = scenario('zhang');
  assert.deepEqual([again.next.amount, gap(again.next.date), again.active.length], [5773.94, 5, 2]);
});

test('100 万、20 年、3.45% 等额本息提前还 20 万，两种方案分别算到结清', () => {
  const r = compare(1_000_000, 3.45, 240, 'fixed', 200_000);
  assert.equal(r.interest, 385744.92);
  assert.equal(r.shorter.length, 177);
  assert.equal(r.shorter[0].amount, 5773.94);
  assert.equal(r.shorter.at(-1).amount, 5614.72);
  assert.equal(r.lower.length, 240);
  assert.equal(r.lower[0].amount, 4619.15);
  // 总利息先后取整的差异最多为一分。
  assert.ok(Math.abs(r.saveTerm - 163917.25655) < 0.01);
  assert.ok(Math.abs(r.savePay - 77148.98442) < 0.01);
  assert.ok([r.original, r.shorter, r.lower].every((rows) => rows.at(-1).balance === 0));
});

test('等额本金缩期维持每期本金，降月供维持原期数', () => {
  const r = compare(1_000_000, 3.45, 240, 'principal', 200_000);
  assert.equal(r.shorter.length, 192);
  assert.equal(cents(r.shorter[0].principal), cents(r.original[0].principal));
  assert.equal(r.lower.length, 240);
  assert.equal(cents(r.lower[0].principal), 3333.33);
  assert.ok(r.lower[0].amount > r.lower[1].amount);
  assert.deepEqual([r.saveTerm, r.savePay], [124487.5, 69287.5]);
});

for (const type of ['fixed', 'principal']) {
  test(type + ' 零提前还款不缩期，全额结清无后续月供，零利率和单期可计算', () => {
    const none = compare(1_000_000, 3.45, 240, type, 0);
    assert.deepEqual([none.shorter.length, none.lower.length, none.saveTerm, none.savePay], [240, 240, 0, 0]);
    const all = compare(1_000_000, 3.45, 240, type, 1_000_000);
    assert.deepEqual([all.shorter.length, all.lower.length], [0, 0]);
    assert.equal(all.saveTerm, all.interest);
    assert.equal(all.savePay, all.interest);
    const free = compare(12000, 0, 12, type, 3000);
    assert.deepEqual([free.shorter.length, free.lower[0].amount, free.interest], [9, 750, 0]);
    const [single] = schedule(1000, 12, 1, type);
    assert.deepEqual([single.amount, single.interest, single.balance], [1010, 10, 0]);
  });
}

test('拒绝错误的本金、期数和提前还款金额', () => {
  for (const bad of [-10, 1000001, Infinity, NaN])
    assert.throws(() => compare(1e6, 3.45, 240, 'fixed', bad), RangeError);
  assert.throws(() => compare(0, 3.45, 240, 'fixed', 0), RangeError);
  for (const n of [0, 2.5, Infinity, NaN]) assert.throws(() => schedule(10000, 3.45, n), RangeError);
  assert.equal(compare(1e6, 3.45, 240, 'fixed', 200000).saveTerm, 163917.26);
});
