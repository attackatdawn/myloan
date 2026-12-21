'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../mobile/model.js');

function account(id, cash = 1_000_000) {
  const customer = M.customers.find((c) => c.id === id);
  assert.ok(customer, id);
  return M.account({ ...customer, cash });
}

const loan = (a, id) => a.loans.find((l) => l.id === id);

for (const mode of ['shorter', 'lower']) {
  test('部分提前还款 · ' + (mode === 'shorter' ? '缩短期限' : '减少月供') + '，计划、日历和回单一致', () => {
    const before = account('zhang');
    const original = loan(before, 'home');
    const q = M.quotePrepayment(before, 'home', mode, 200_000);
    assert.deepEqual([q.principal, q.due, q.total, q.balance], [200_000, 0, 200_000, 690212.34]);
    if (mode === 'shorter') {
      assert.equal(q.periods, 147);
      assert.equal(q.monthly, original.next.amount);
    } else {
      assert.equal(q.periods, original.plan.length - original.count);
      assert.equal(q.monthly, 4476.73);
    }

    const paid = M.payPrepayment(before, q);
    const updated = loan(paid, 'home');
    const future = updated.plan.slice(updated.count);
    assert.equal(updated.count, original.count);
    assert.deepEqual(updated.plan.slice(0, updated.count), original.plan.slice(0, original.count));
    assert.equal(updated.balance, q.balance);
    assert.equal(future.length, q.periods);
    assert.equal(updated.next.amount, q.monthly);
    assert.equal(future.at(-1).balance, 0);
    // 缩期只截去尾部，不能改变剩余各期的原合同日或重排已还期次。
    future.forEach((r, i) => {
      const previous = original.plan[original.count + i];
      assert.deepEqual([r.period, r.date, r.paid], [previous.period, previous.date, false]);
    });
    const oldInterest = M.sum(original.plan.slice(original.count), 'rawInterest');
    assert.ok(q.saved > 0);
    assert.ok(Math.abs(oldInterest - M.sum(future, 'rawInterest') - q.saved) < 0.011);
    assert.deepEqual(
      paid.events.filter((r) => r.id === 'home'),
      future
    );
    assert.deepEqual(paid.next, updated.next);
    assert.deepEqual(loan(paid, 'flash'), loan(before, 'flash'));
    assert.equal(paid.balance, M.cents(before.balance - q.principal));
    assert.equal(paid.c.cash, before.c.cash - q.total);
    const [receipt] = paid.prepayments;
    assert.deepEqual([receipt.id, receipt.mode, receipt.total], ['home', mode, q.total]);
    assert.deepEqual([receipt.before, receipt.after], [before.c.cash, paid.c.cash]);
    assert.equal(M.key(receipt.paidAt), M.key(M.today));
    assert.deepEqual(before, account('zhang'));
  });
}

test('当日合并扣本期与提前本金，和先还本期再提前还款的结果一致', () => {
  const a = account('today');
  const quote = M.quotePrepayment(a, 'home', 'lower', 10_000);
  assert.equal(quote.due, a.next.amount);
  assert.equal(quote.total, M.cents(a.next.amount + 10_000));
  assert.equal(quote.balance, M.cents(a.next.balance - 10_000));
  const combined = M.payPrepayment(a, quote);
  const home = loan(combined, 'home');
  assert.equal(home.count, a.next.period);
  assert.equal(home.plan[home.count - 1].paid, true);
  assert.equal(home.next.period, a.next.period + 1);
  assert.throws(() => M.payToday(combined, a.next));

  const regular = M.payToday(a, a.next);
  const second = M.quotePrepayment(regular, 'home', 'lower', 10_000);
  assert.equal(second.due, 0);
  const split = M.payPrepayment(regular, second);
  assert.equal(split.c.cash, combined.c.cash);
  assert.deepEqual(split.events, combined.events);
  assert.deepEqual(split.receipt, regular.receipt);
});

test('提前结清只处理所选合同，其他合同的今日账单仍可正常归还', () => {
  const a = account('today');
  const q = M.quotePrepayment(a, 'flash', 'full');
  assert.deepEqual([q.principal, q.due, q.total], [18500, 0, 18500]);
  assert.deepEqual([q.periods, q.monthly, q.balance], [0, 0, 0]);
  const paid = M.payPrepayment(a, q);
  const closed = loan(paid, 'flash');
  assert.ok(closed.done && !closed.next && closed.balance === 0);
  assert.deepEqual(
    paid.events,
    a.events.filter((r) => r.id !== 'flash')
  );
  assert.deepEqual(paid.active, [loan(a, 'home')]);
  assert.equal(paid.balance, loan(a, 'home').balance);
  assert.throws(() => M.quotePrepayment(paid, 'flash', 'full'));
  const regular = M.payToday(paid, paid.next);
  assert.deepEqual(regular.prepayments, paid.prepayments);
  assert.equal(regular.c.cash, M.cents(a.c.cash - q.total - a.next.amount));
});

test('部分提前还款后按新余额结清，最后一笔结清后没有待还事件', () => {
  const a = account('today');
  const partial = M.payPrepayment(a, M.quotePrepayment(a, 'home', 'shorter', 30_000));
  const q = M.quotePrepayment(partial, 'home', 'full');
  assert.equal(q.due, 0);
  assert.equal(q.total, M.cents(a.next.balance - 30_000));
  const paid = M.payPrepayment(partial, q);
  assert.equal(paid.next.id, 'flash');
  assert.equal(paid.prepayments[0].mode, 'full');
  assert.deepEqual(paid.prepayments[1], partial.prepayments[0]);
  const done = M.payPrepayment(paid, M.quotePrepayment(paid, 'flash', 'full'));
  assert.ok(done.settled && !done.next);
  assert.deepEqual([done.active.length, done.events.length, done.short, done.balance], [0, 0, 0, 0]);
});

test('今日全部提前结清可模拟补足，补足不能代替重新核对和确认', () => {
  const a = account('todayLow', 1280);
  const q = M.quotePrepayment(a, 'home', 'full');
  assert.equal(q.principal, a.next.balance);
  assert.equal(q.total, M.cents(a.next.balance + a.next.amount));
  assert.equal(q.short, M.cents(q.total - a.c.cash));
  assert.throws(() => M.payPrepayment(a, q));
  const funded = M.coverPrepayment(a, q);
  assert.equal(funded.c.cash, q.total);
  assert.deepEqual(funded.loans, a.loans);
  assert.deepEqual(funded.prepayments, []);
  assert.throws(() => M.payPrepayment(funded, q));
  const fresh = M.quotePrepayment(funded, 'home', 'full');
  assert.equal(fresh.short, 0);
  const paid = M.payPrepayment(funded, fresh);
  assert.equal(paid.c.cash, 0);
  assert.equal(paid.next.id, 'flash');
  assert.equal(loan(paid, 'home').balance, 0);
  assert.throws(() => M.payToday(paid, a.next));
});

test('跨客户、过期快照和重复提交不能扣款', () => {
  const a = account('today');
  const q = M.quotePrepayment(a, 'home', 'shorter', 10_000);
  assert.throws(() => M.payPrepayment(account('todayLow'), q));
  assert.throws(() => M.payPrepayment(M.payToday(a, a.next), q));
  const paid = M.payPrepayment(a, q);
  assert.throws(() => M.payPrepayment(paid, q));
  assert.throws(() => M.payPrepayment(a, q));
});

test('部分本金须为有效金额且小于可还余额，逾期、已结清或无贷款不能试算', () => {
  const a = account('today');
  for (const bad of [0, -1, NaN, Infinity, 1.234, a.next.balance, a.next.balance + 1]) {
    assert.throws(() => M.quotePrepayment(a, 'home', 'lower', bad));
  }
  for (const id of ['wang', 'li', 'sun']) {
    assert.throws(() => M.quotePrepayment(account(id), 'home', 'full'));
  }
});
