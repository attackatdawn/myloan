'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../levels.js');
const M = require('../mobile/model.js');

function account(id, changes = {}) {
  const customer = M.customers.find((c) => c.id === id);
  assert.ok(customer, '缺少演示客户 ' + id);
  return M.account({ ...customer, ...changes });
}

test('当月金融资产和成长值各自按档位下限（含）生效', () => {
  const rules = [
    [
      L.retailTiers,
      L.retailFor,
      0.01,
      [
        ['一般核心', 10000],
        ['白银', 50000],
        ['黄金', 100000],
        ['白金', 1000000],
        ['黑金', 3000000],
        ['钻石', 6000000],
      ],
    ],
    [
      L.benefitTiers,
      L.benefitFor,
      1,
      [
        ['启航', 0],
        ['扬帆', 100],
        ['乘风', 300],
        ['远航', 600],
        ['领航', 1000],
      ],
    ],
  ];
  for (const [tiers, lookup, step, expected] of rules) {
    assert.deepEqual(
      tiers.map((t) => [t.name, t.min]),
      expected
    );
    expected.forEach(([name, min], i) => {
      assert.equal(lookup(min).name, name);
      if (i) assert.equal(lookup(min - step).name, expected[i - 1][0]);
    });
  }
});

test('客户层级只随当月金融资产变动，权益只随成长值变动', () => {
  function names(aum, score) {
    const a = account('zhang', { aum, score });
    return [a.retail.name, a.benefit.name];
  }
  assert.deepEqual(names(10000, 0), ['一般核心', '启航']);
  assert.deepEqual(names(6000000, 0), ['钻石', '启航']);
  assert.deepEqual(names(10000, 1000), ['一般核心', '领航']);
});

test('不足首档不展示虚构层级，演示客户覆盖全部六档', () => {
  assert.equal(L.retailFor(0), null);
  assert.equal(L.retailFor(9999.99), null);
  assert.equal(account('today', { aum: 9999 }).retail, null);
  assert.deepEqual(
    new Set(M.customers.map((c) => M.account(c).retail.name)),
    new Set(L.retailTiers.map((t) => t.name))
  );
});

test('当日还款扣本息、冲本金，并同步回执、还款计划与日历', () => {
  const before = account('today');
  const row = before.next;
  assert.equal(M.key(row.date), M.key(M.today));
  assert.equal(before.short, 0);
  const paid = M.payToday(before, row);
  const loan = paid.loans.find((l) => l.id === row.id);
  const { id, period, amount } = paid.receipt;
  assert.deepEqual([id, period, amount], [row.id, row.period, row.amount]);
  assert.equal(paid.c.cash, M.cents(before.c.cash - row.amount));
  assert.equal(loan.balance, row.balance);
  // 分项和余额分别舍入，展示值最多相差一分。
  assert.ok(Math.abs(M.cents(before.balance - paid.balance - row.principal)) <= 0.01);
  assert.equal(loan.count, row.period);
  assert.equal(loan.plan[row.period - 1].paid, true);
  assert.equal(loan.next.period, row.period + 1);
  assert.equal(M.key(loan.next.date), M.key(M.month(row.date, 1)));
  assert.deepEqual(paid.events, before.events.slice(1));
  assert.deepEqual(paid.next, paid.events[0]);
  assert.equal(paid.short, Math.max(0, M.cents(paid.next.amount - paid.c.cash)));
  assert.deepEqual([paid.retail, paid.benefit], [before.retail, before.benefit]);
  assert.throws(() => M.payToday(paid, row));
  assert.deepEqual(account('today'), before);
});

test('当日余额不足不可扣款，恰好够还则允许', () => {
  const low = account('todayLow');
  assert.equal(M.key(low.next.date), M.key(M.today));
  assert.ok(low.short > 0);
  assert.equal(low.short, M.cents(low.next.amount - low.c.cash));
  assert.throws(() => M.payToday(low, low.next));
  assert.deepEqual(low, account('todayLow'));
  const exact = account('today', { cash: account('today').next.amount });
  assert.equal(M.payToday(exact, exact.next).c.cash, 0);
});

test('模拟补足差额只更新卡内余额，仍需另行确认本期还款', () => {
  const original = account('todayLow');
  const row = original.next;
  assert.equal(original.short, 4493.94);
  const funded = M.coverShortfall(original, row);
  assert.equal(funded.c.cash, row.amount);
  assert.equal(funded.short, 0);
  assert.equal(funded.receipt, null);
  assert.equal(funded.next, row);
  assert.equal(funded.balance, original.balance);
  assert.equal(funded.c.aum, original.c.aum);
  assert.equal(funded.c.score, original.c.score);
  assert.deepEqual(original, account('todayLow'));
  assert.throws(() => M.coverShortfall(funded, row));
  const paid = M.payToday(funded, row);
  assert.equal(paid.c.cash, 0);
  assert.equal(paid.receipt.amount, row.amount);
  assert.throws(() => M.payToday(paid, row));
});

test('跨客户、非当日、已结清与空账单不进入当日还款流程', () => {
  const due = account('today');
  assert.throws(() => M.payToday(due, account('todayLow').next));
  for (const id of ['zhang', 'wang', 'li', 'sun']) {
    const a = account(id, { cash: 100000 });
    assert.throws(() => M.payToday(a, a.next), id);
  }
});
