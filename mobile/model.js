// 本地交互稿。使用相对日期模拟不同客户状态，不连接银行服务。
const LoanModel = (() => {
  const levels = typeof module !== 'undefined' ? require('../levels.js') : LoanLevels;
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const plus = (day, n) => new Date(day.getFullYear(), day.getMonth(), day.getDate() + n, 12);
  const month = (day, n) => {
    const m = day.getMonth() + n,
      y = day.getFullYear();
    return new Date(y, m, Math.min(day.getDate(), new Date(y, m + 1, 0).getDate()), 12);
  };
  const gap = (d) => Math.round((d - today) / 86400000);
  const pad = (x) => String(x).padStart(2, '0');
  const key = (d) => [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-');
  const cn = (d) => d.getMonth() + 1 + '月' + d.getDate() + '日';
  const week = (d) => '日一二三四五六'[d.getDay()];
  const cents = (x) => Math.round((x + Number.EPSILON * Math.abs(x)) * 100) / 100;
  const fmt = (x) => x.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  // due 是相对今天的天数，0 是当日到期，null 才是没有待还款项。
  // 还款卡可用余额 cash、贷款成长值 score 和当月金融资产 aum 是三个独立字段。
  const customers = [
    ['today', '林女士', '今日到期 · 余额充足', 0, 12800, 320, 1186, 3800000],
    ['todayLow', '许先生', '今日到期 · 余额不足', 0, 1280, 650, 920, 80000],
    ['zhang', '张先生', '近期还款', 5, 1280, 320, 1186, 3800000],
    ['chen', '陈女士', '临期余额不足', 3, 680, 410, 531, 1200000],
    ['wang', '王先生', '已逾期', -12, 0, 260, 964, 650000],
    ['zhao', '赵先生', '余额充足', 18, 26000, 1280, 2135, 12500000],
    ['zhou', '周先生', '正常还款', 9, 30000, 520, 430, 2200000],
    ['li', '李女士', '已结清', null, 0, 210, 742, 280000],
    ['sun', '孙女士', '新客户', null, 0, 0, 0, 30000],
  ].map(([id, name, status, due, cash, score, days, aum]) => ({
    id,
    name,
    status,
    due,
    cash,
    score,
    days,
    aum,
  }));
  function schedule(p, rate, n, type = 'fixed', keep = 0) {
    if (
      !Number.isFinite(p) ||
      p < 0 ||
      !Number.isFinite(rate) ||
      rate < 0 ||
      !Number.isInteger(n) ||
      n < 1 ||
      n > 1200 ||
      !['principal', 'fixed'].includes(type)
    )
      throw new RangeError('请核对本金、年利率、还款方式和期数');
    const r = rate / 1200,
      annuity = r ? (p * r) / -Math.expm1(-n * Math.log1p(r)) : p / n;
    let b = p,
      result = [];
    for (let i = 1; i <= n && b > 1e-6; i++) {
      const interest = b * r;
      const base = type === 'fixed' ? (keep || annuity) - interest : keep || p / n;
      const principal = i === n ? b : Math.min(b, base);
      b = Math.max(0, b - principal);
      const amount = cents(principal + interest);
      result.push({
        period: i,
        amount,
        interest: cents(interest),
        principal: cents(amount - cents(interest)),
        balance: cents(b),
        rawInterest: interest,
        rawBase: base,
        rawPayment: interest + principal,
      });
    }
    return result;
  }
  const sum = (arr, field) => cents(arr.reduce((t, row) => t + row[field], 0));
  function compare(p, rate, n, type, advance) {
    if (p <= 0 || !Number.isFinite(advance) || advance < 0 || advance > p)
      throw new RangeError('请核对剩余本金和提前还款金额');
    const original = schedule(p, rate, n, type);
    const payment = type === 'fixed' ? original[0].rawPayment : original[0].rawBase;
    const shorter = schedule(p - advance, rate, n, type, payment);
    const lower = schedule(p - advance, rate, n, type);
    const raw = (rows) => rows.reduce((t, r) => t + r.rawInterest, 0);
    const interest = cents(raw(original));
    const saved = (rows) => Math.max(0, cents(raw(original) - raw(rows)));
    return { original, interest, shorter, lower, saveTerm: saved(shorter), savePay: saved(lower) };
  }
  function account(c) {
    const settled = c.id === 'li',
      fresh = c.id === 'sun';
    const make = (id, title, end, rate, paid, rows, offset) => {
      const done = settled || rows.length === paid;
      const count = done ? rows.length : paid;
      const due = plus(today, done ? -217 : offset);
      const anchor = done ? count - 1 : count;
      const plan = rows.map((r, i) => ({
        ...r,
        date: month(due, i - anchor),
        paid: i < count,
        id,
        title,
        end,
      }));
      return {
        id,
        title,
        end,
        rate,
        count,
        plan,
        done,
        balance: done ? 0 : rows[count - 1].balance,
        next: plan[count],
      };
    };
    // 兴闪贷示例保留余额、利率和剩余期数，按等额本息反推初始本金。
    const flashFactor = schedule(1, 6.3, 12)
      .slice(0, 3)
      .reduce((b, r) => b - r.rawBase, 1);
    const loans = fresh
      ? []
      : [
          make('home', '个人住房贷款', '3386', 3.45, 36, schedule(1000000, 3.45, 240), c.due),
          make('flash', '兴闪贷', '7726', 6.3, 3, schedule(18500 / flashFactor, 6.3, 12), 12),
          make('bag', '个人消费贷款', '9012', 4.35, 36, schedule(200000, 4.35, 36), null),
        ];
    return summarize(c, loans);
  }

  // 首页、计划、日历只读这份合同快照。还款后从原计划推进期次，不能以成交当天
  // 重新推算所有日期，否则跨月、月末及其他合同的还款日会被改变。
  function summarize(c, loans, receipt = null, prepayments = []) {
    const active = loans.filter((l) => !l.done).sort((a, b) => a.next.date - b.next.date);
    const events = active.flatMap((l) => l.plan.slice(l.count)).sort((a, b) => a.date - b.date);
    const next = events[0],
      short = next ? Math.max(0, cents(next.amount - c.cash)) : 0;
    const retail = levels.retailFor(c.aum);
    const benefit = levels.benefitFor(c.score);
    const fresh = loans.length === 0,
      settled = !fresh && active.length === 0;
    return {
      c,
      settled,
      fresh,
      loans,
      active,
      events,
      next,
      short,
      balance: sum(active, 'balance'),
      retail,
      benefit,
      receipt,
      prepayments,
    };
  }

  function validateBill(account, row) {
    // 只接受当前客户当前快照的下一期。换客、重复点击、跨日、已还清后的旧单均失效。
    if (!row || row !== account.next || row.paid || key(row.date) !== key(new Date())) {
      throw new Error('这笔账单已更新或不在今日到期，请刷新后重新核对。');
    }
  }

  // 补足仅替换当前演示客户的卡余额，绝不发起充值、转账或自动扣款。
  function coverShortfall(account, row) {
    validateBill(account, row);
    if (!account.short) throw new Error('余额已充足，请核对还款金额。');
    return summarize({ ...account.c, cash: row.amount }, account.loans, account.receipt, account.prepayments);
  }

  function payToday(account, row) {
    validateBill(account, row);
    if (account.c.cash < row.amount) throw new Error('还款卡余额不足，本次未扣款。');

    // 模拟全额归还当期本息。卡扣本息合计，贷款本金只冲减本金部分。
    // 采用计划表的期末余额，避免将展示时分项取整产生的尾差累积到后续各期。
    const loans = account.loans.map((loan) => {
      if (loan.id !== row.id) return loan;
      const plan = loan.plan.map((item) => (item === row ? { ...item, paid: true } : item));
      const next = plan[row.period];
      return { ...loan, plan, next, count: row.period, done: !next, balance: row.balance };
    });
    const cash = cents(account.c.cash - row.amount);
    const receipt = {
      ...row,
      paid: true,
      paidAt: new Date(),
      before: account.c.cash,
      after: cash,
      nextDate: loans.find((l) => l.id === row.id).next?.date,
    };
    return summarize({ ...account.c, cash }, loans, receipt, account.prepayments);
  }

  // 模拟口径：所选合同如有今日账单，先归还当期本息，再用期末余额做提前还款。
  // 其他日期假设在下一计息周期开始前冲减本金，不另计日息、手续费或违约金。
  // 原合同已还记录和后续各还款日保持不变。只在确认成功后替换未还部分。
  const offers = new WeakMap();
  function quotePrepayment(account, id, mode, amount) {
    const loan = account.active.find((l) => l.id === id);
    if (!loan || gap(loan.next.date) < 0 || key(today) !== key(new Date())) {
      throw new Error('当前贷款无法提前还款，请重新核对账单。');
    }
    const current = gap(loan.next.date) === 0 ? loan.next : null;
    const count = loan.count + (current ? 1 : 0);
    const future = loan.plan.slice(count);
    const available = current ? current.balance : loan.balance;
    const full = mode === 'full';
    const principal = full ? available : amount;
    if (!future.length || !available) throw new Error('仅剩今日最后一期，请使用立即还款。');
    if (!['shorter', 'lower', 'full'].includes(mode)) throw new Error('请选择还款方案。');
    if (!Number.isFinite(principal) || principal <= 0 || cents(principal) !== principal) {
      throw new RangeError('请输入大于 0 的金额，最多保留两位小数。');
    }
    if (!full && principal >= available)
      throw new RangeError('部分还款须小于可还本金，全部归还请选全部提前结清。');
    const balance = cents(available - principal);
    // 缩期沿用这份合同的原月供，末期按余额收尾。降月供固定剩余期数。
    const keep = mode === 'shorter' ? future[0].rawPayment : 0;
    const rows = full ? [] : schedule(balance, loan.rate, future.length, 'fixed', keep);
    if (rows.some((r) => r.amount === 0))
      throw new RangeError('剩余本金过少，请调低提前还款金额或选择全部结清。');
    const due = current?.amount ?? 0;
    const total = cents(due + principal);
    const quote = Object.freeze({
      id,
      mode,
      principal,
      due,
      total,
      balance,
      title: loan.title,
      end: loan.end,
      duePeriod: current?.period,
      dueInterest: current?.interest ?? 0,
      periods: rows.length,
      monthly: rows[0]?.amount ?? 0,
      oldPeriods: future.length,
      oldMonthly: future[0].amount,
      nextDate: rows.length ? future[0].date : null,
      lastDate: rows.length ? future[rows.length - 1].date : today,
      oldLastDate: future.at(-1).date,
      saved: Math.max(0, cents(sum(future, 'rawInterest') - sum(rows, 'rawInterest'))),
      short: Math.max(0, cents(total - account.c.cash)),
    });
    // 核对页只拿展示信息，真正提交使用与该客户、该余额快照绑定的计划。
    offers.set(quote, { account, loan, current, count, rows });
    return quote;
  }

  function checkOffer(account, quote) {
    const offer = offers.get(quote);
    if (!offer || offer.account !== account || key(today) !== key(new Date())) {
      throw new Error('账单或余额已变化，请重新核对。');
    }
    return offer;
  }

  function coverPrepayment(account, quote) {
    checkOffer(account, quote);
    if (!quote.short) throw new Error('余额已充足，无需补足。');
    offers.delete(quote);
    return summarize(
      { ...account.c, cash: quote.total },
      account.loans,
      account.receipt,
      account.prepayments
    );
  }

  function payPrepayment(account, quote) {
    const { loan, current, count, rows } = checkOffer(account, quote);
    if (quote.short) throw new Error('还款卡余额不足，本次未扣款。');
    offers.delete(quote);
    const past = loan.plan.slice(0, loan.count);
    if (current) past.push({ ...current, paid: true });
    const plan = past.concat(
      rows.map((row, i) => ({
        ...loan.plan[count + i],
        ...row,
        period: count + i + 1,
      }))
    );
    const paidAt = new Date();
    // 结清日期独立保存，不能把此前正常归还的最后一期当成结清日。
    const done = quote.mode === 'full';
    const updated = {
      ...loan,
      count,
      plan,
      next: plan[count],
      balance: quote.balance,
      done,
      closedAt: done ? paidAt : undefined,
    };
    const cash = cents(account.c.cash - quote.total);
    const receipt = { ...quote, paidAt, before: account.c.cash, after: cash };
    return summarize(
      { ...account.c, cash },
      account.loans.map((l) => (l === loan ? updated : l)),
      account.receipt,
      [receipt, ...account.prepayments]
    );
  }
  return {
    today,
    plus,
    month,
    gap,
    pad,
    key,
    cn,
    week,
    cents,
    fmt,
    customers,
    schedule,
    compare,
    account,
    sum,
    coverShortfall,
    payToday,
    quotePrepayment,
    coverPrepayment,
    payPrepayment,
  };
})();
if (typeof module !== 'undefined') module.exports = LoanModel;
