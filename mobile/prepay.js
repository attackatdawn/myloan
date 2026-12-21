'use strict';

// 提前还款只使用当前客户的模拟合同。自定义试算仍单独保留，试算结果不能直接扣款。
const Prepayment = (() => {
  const labels = { shorter: '缩短期限', lower: '减少月供', full: '全部提前结清' };
  let draft;
  const price = (n) => '¥' + fmt(n);
  const eligible = (l) => !l.done && gap(l.next.date) >= 0 && (gap(l.next.date) > 0 || l.next.balance > 0);

  function open(id) {
    const loan = id ? loanBy(id) : acc.loans.find(eligible);
    if (!loan || !eligible(loan)) {
      return show(
        '提前还款',
        `<div class="blank">${art('house')}<b>暂无可提前还款的贷款</b>
        ${acc.settled ? '贷款已全部结清' : acc.fresh ? '当前客户没有在还贷款' : '请先核对到期或逾期账单'}</div>
        ${primary('切换演示客户', 'switch')}${primary('自定义试算', 'trial')}`
      );
    }
    if (hidden) {
      show(
        '核对贷款金额',
        '<p>账户金额已隐藏，显示后可查看本金和还款方案。</p>' +
          '<button class="primary" id="unmask-loan">显示金额并继续</button>' +
          cancelPayment()
      );
      $('#unmask-loan').onclick = () => {
        hidden = false;
        open(loan.id);
      };
      return;
    }
    if (key(today) !== key(new Date())) {
      return show(
        '账单已过期',
        '<p>日期已变更，请刷新页面后再核对最新账单。</p>' + primary('知道了', 'close')
      );
    }
    const full = LoanModel.quotePrepayment(acc, loan.id, 'full');
    const chips = (loan.id === 'home' ? [10000, 50000, 100000, 200000] : [1000, 3000, 5000, 10000]).filter(
      (n) => n < full.principal
    );
    const initial = chips[2] ?? chips.at(-1) ?? LoanModel.cents(full.principal / 2);
    draft = {
      id: loan.id,
      source: scene === 'prepay' ? draft.source : scene,
      chips,
      full,
      amount: String(initial),
      mode: 'shorter',
      all: full.principal <= 0.01,
    };
    page('prepay');
  }

  function chooseLoan() {
    const choices = acc.active.map(
      (l) =>
        `<button class="choice" data-prepay="${l.id}" aria-pressed="${l.id === draft.id}" ${eligible(l) ? '' : 'disabled'}>
        ${art(l.id)}<span class="flex1"><b>${l.title} · ${l.end}</b><small>${eligible(l) ? '剩余本金 ' + yen(l.balance) : '请先处理本期账单'}</small></span>
        ${ic(l.id === draft.id ? 'check' : 'right', 18)}</button>`
    );
    show('选择贷款', choices.join(''));
  }

  function renderPage() {
    const l = loanBy(draft.id);
    const { full, all } = draft;
    $('#tools').innerHTML = `<button aria-label="返回" data-go="${draft.source}">${ic('left', 22)}</button>
      <h1>提前还款</h1><button class="pre-trial" data-go="trial">试算</button>`;
    $('#view').innerHTML = `<section class="pre-loan">
      <div><b>${l.title} · ${l.end}</b>${acc.active.length > 1 ? `<button id="pick-loan">${ic('swap', 16)}切换贷款</button>` : ''}</div>
      <small>剩余本金（元）</small><strong>${fmt(l.balance)}</strong>
      <div>年利率 ${l.rate.toFixed(2)}%<i></i>月供 ${price(l.next.amount)}<i></i>剩余 ${l.plan.length - l.count} 期</div>
    </section>
    <section class="box pre-editor">
      <div class="tabs" role="group" aria-label="提前还款方式">
        <button id="part-mode" aria-pressed="${!all}" ${full.principal <= 0.01 ? 'disabled' : ''}>部分提前还款</button>
        <button id="full-mode" aria-pressed="${all}">全部提前结清</button>
      </div>
      ${all ? settlement(full) : partialForm()}
    </section>
    <div class="pre-note">${ic('alert', 15)}<span>模拟测算，不另计日息及费用，不发生真实扣款。</span></div>`;
    $('#pay-bar').innerHTML =
      `<div aria-live="polite"><small>本次合计（元）</small><strong id="pay-total"></strong></div>
      <button class="primary" id="review-prepay">${all ? '核对结清' : '核对还款'}</button>`;
    $('#pick-loan')?.addEventListener('click', chooseLoan);
    $('#part-mode').onclick = () => switchMode(false);
    $('#full-mode').onclick = () => switchMode(true);
    if (!all) {
      const input = $('#pre-amount');
      // 编辑时只保留原始数字，离开输入框再显示千位分隔符。
      const displayAmount = () => {
        input.value =
          /^\d+(?:\.\d{1,2})?$/.test(draft.amount) && Number(draft.amount) <= full.principal
            ? fmt(Number(draft.amount))
            : draft.amount;
      };
      displayAmount();
      input.onblur = displayAmount;
      input.onfocus = () => {
        input.value = draft.amount;
        input.select();
      };
      input.oninput = () => {
        draft.amount = input.value;
        update();
      };
      input.onkeydown = (e) => {
        if (e.key === 'Enter') input.blur();
      };
      document.querySelectorAll('[data-preset]').forEach(
        (b) =>
          (b.onclick = () => {
            draft.amount = b.dataset.preset;
            displayAmount();
            update();
          })
      );
    }
    update();
  }

  function switchMode(all) {
    if (draft.all === all) return;
    draft.all = all;
    renderPage();
    $(all ? '#full-mode' : '#part-mode').focus({ preventScroll: true });
  }

  function partialForm() {
    const { full, chips } = draft;
    return `<div class="pre-entry">
      <label for="pre-amount">提前归还本金（元）</label>
      <div><span>¥</span><input id="pre-amount" inputmode="decimal" autocomplete="off" enterkeyhint="done"
        aria-describedby="pre-limit pre-error" placeholder="请输入金额"></div>
      <div class="pre-presets">${chips.map((n) => `<button data-preset="${n}">${n >= 10000 ? n / 10000 + '万' : n}</button>`).join('')}</div>
      <p id="pre-limit">${full.due ? '另含今日应还 ' + price(full.due) + ' · ' : ''}可还本金 ${price(full.principal)}</p>
      <p id="pre-error" role="alert"></p>
    </div>
    <div class="pre-heading"><h2>还款后如何调整</h2><button id="pre-compare">对比明细${ic('right', 14)}</button></div>
    <div class="pre-options" role="group" aria-label="调整方案"></div>`;
  }

  function settlement(q) {
    return `<div class="pre-close">
      <div class="pre-outcome">${ic('plan', 26)}<div><b>今天结清这笔贷款</b>
      <small>原到期日 ${key(q.oldLastDate)}</small></div></div>
      ${breakdown(q)}
      ${line('结清后剩余本金', price(0))}
      ${line('预计节省利息', price(q.saved))}
      <p>结清后，这笔贷款剩余的 ${q.oldPeriods} 期无需再还。${acc.active.length > 1 ? '其他贷款仍按原计划还款。' : ''}</p>
    </div>`;
  }

  function breakdown(q) {
    return (
      (q.due ? line('今日应还 · 第 ' + q.duePeriod + ' 期', yen(q.due)) : '') +
      line(q.mode === 'full' ? '提前结清本金' : '提前归还本金', yen(q.principal))
    );
  }

  function option(q, mode, error) {
    if (!q) return `<button disabled><b>${labels[mode]}</b><small>${error}</small></button>`;
    const short = mode === 'shorter';
    const fewer = q.oldPeriods - q.periods;
    const delta = LoanModel.cents(q.oldMonthly - q.monthly);
    const effect = short
      ? fewer
        ? '少还 ' + fewer + ' 期'
        : '末期金额减少'
      : delta > 0
        ? '每月少还 ' + price(delta)
        : '月供基本不变';
    return `<button data-option="${mode}" aria-pressed="${draft.mode === mode}">
      <b>${labels[mode]}<i>${ic('check', 13)}</i></b>
      <span>${effect}</span>
      <small>月供 <strong>${price(q.monthly)}</strong></small>
      <small>剩余 <strong>${q.periods} 期</strong></small>
      <small>预计省息 <strong>${price(q.saved)}</strong></small>
    </button>`;
  }

  // 只更新报价区域，避免金额输入过程中丢失焦点。临近结清时两种方案分别校验。
  function update() {
    const { all, full, amount, id } = draft;
    let selected = full;
    if (!all) {
      const quotes = {},
        errors = {};
      const n = Number(amount.trim());
      let error = '';
      if (!/^\d+(?:\.\d{1,2})?$/.test(amount.trim()) || !Number.isFinite(n) || n <= 0)
        error = '请输入大于 0 的金额，最多保留两位小数。';
      else if (n >= full.principal) error = '部分还款须小于可还本金，全部归还请选全部提前结清。';
      else {
        for (const mode of ['shorter', 'lower']) {
          try {
            quotes[mode] = LoanModel.quotePrepayment(acc, id, mode, n);
          } catch (e) {
            errors[mode] = e.message;
          }
        }
        if (!quotes.shorter && !quotes.lower) error = errors.shorter;
      }
      $('#pre-error').textContent = error;
      $('#pre-amount').setAttribute('aria-invalid', String(!!error));
      document
        .querySelectorAll('[data-preset]')
        .forEach((b) => b.setAttribute('aria-pressed', String(!error && Number(b.dataset.preset) === n)));
      const options = $('.pre-options');
      $('.pre-heading').hidden = !!error;
      options.innerHTML = '';
      if (!error) {
        if (!quotes[draft.mode]) draft.mode = quotes.shorter ? 'shorter' : 'lower';
        options.innerHTML = ['shorter', 'lower']
          .map((mode) => option(quotes[mode], mode, errors[mode]))
          .join('');
        options.querySelectorAll('[data-option]').forEach(
          (b) =>
            (b.onclick = () => {
              draft.mode = b.dataset.option;
              options
                .querySelectorAll('button')
                .forEach((item) => item.setAttribute('aria-pressed', String(item === b)));
              setReview(quotes[draft.mode]);
            })
        );
        $('#pre-compare').onclick = () => compareQuotes(quotes);
      }
      selected = quotes[draft.mode];
    }
    setReview(selected);
  }

  function setReview(q) {
    $('#pay-total').textContent = q ? fmt(q.total) : '—';
    const button = $('#review-prepay');
    button.disabled = !q;
    button.onclick = q ? () => review(q) : null;
  }

  function compareQuotes({ shorter, lower }) {
    const q = shorter || lower;
    const row = (label, format) =>
      `<tr><th scope="row">${label}</th>${[shorter, lower].map((item) => `<td>${item ? format(item) : '—'}</td>`).join('')}</tr>`;
    show(
      '还款方案对比',
      `<div class="note">还款后剩余本金（元）<strong>${fmt(q.balance)}</strong>${q.title} · ${q.end}</div>
      <table class="pre-table"><thead><tr><th>项目</th><th>缩短期限</th><th>减少月供</th></tr></thead>
      <tbody>${row('剩余期数', (a) => a.periods + ' 期')}${row('新月供', (a) => price(a.monthly))}
      ${row('到期日', (a) => key(a.lastDate))}${row('预计省息', (a) => price(a.saved))}</tbody></table>
      <p class="muted">${q.due ? '本次合计含今日账单。从下期开始，原计划还剩 ' + q.oldPeriods + ' 期。' : ''}缩期按原月供还款，末期按余额结清。减少月供保留原到期日。</p>
      ${primary('返回选择', 'close')}`
    );
  }

  function review(q, covered = 0) {
    const full = q.mode === 'full';
    const label = full ? '确认全部提前结清' : '确认部分提前还款';
    const notice = q.short
      ? '补足后还需单独确认。'
      : covered
        ? '已模拟补足 ' + price(covered) + '，尚未还款。'
        : '';
    show(
      label,
      `<div class="pay-amount"><span>本次合计（元）</span><strong>${fmt(q.total)}</strong>
      <small>${q.title} · ${q.end} · ${labels[q.mode]}</small></div>
      <div class="pre-lines">
      ${breakdown(q)}
      ${line('还款后剩余本金', price(q.balance))}
      ${full ? line('结清日', key(today)) : line('新月供 · 剩余期数', price(q.monthly) + ' · ' + q.periods + ' 期')}
      ${line('还款卡', '尾号 6688 · 可用 ' + price(acc.c.cash))}
      ${q.short ? `<div class="shortage">${ic('alert')}余额不足，还差 ${price(q.short)}</div>` : line('还款后卡内余额', price(LoanModel.cents(acc.c.cash - q.total)))}
      </div>
      <p class="muted demo-notice">${notice}仅模拟，不会真实扣款。</p>
      <button class="primary" id="pre-submit">${q.short ? '模拟补足差额' : full ? '确认模拟结清' : '确认模拟还款'}</button>
      <button class="download cancel-pay" data-go="close">返回修改</button>`
    );
    // 关闭或替换弹窗即丢弃本次提交按钮。每次补足后用新账户重新核对，禁止连点直接扣款。
    const submit = $('#pre-submit');
    submit.onclick = (e) => {
      if (!dialog.open || !submit.isConnected || submit.disabled || e.detail > 1) return;
      submit.disabled = true;
      try {
        acc = q.short ? LoanModel.coverPrepayment(acc, q) : LoanModel.payPrepayment(acc, q);
      } catch (err) {
        show('本次未扣款', '<p>' + err.message + '</p>' + primary('返回首页', 'home'));
        return;
      }
      demoAccounts.set(acc.c.id, acc);
      if (q.short) {
        draft.full = LoanModel.quotePrepayment(acc, q.id, 'full');
        update();
        return review(LoanModel.quotePrepayment(acc, q.id, q.mode, q.principal), q.short);
      }
      if (full) {
        for (const k of reminders.keys()) if (k.startsWith(acc.c.id + '-' + q.id + '-')) reminders.delete(k);
      }
      cursor = today;
      seen.delete(acc.c.id);
      page('home');
      receipt(acc.prepayments[0], true);
    };
  }

  function receipt(r, success = false) {
    const full = r.mode === 'full';
    const title = success ? (full ? '模拟结清成功' : '模拟提前还款成功') : '提前还款回单';
    const current = loanBy(r.id);
    const time = key(r.paidAt) + ' ' + pad(r.paidAt.getHours()) + ':' + pad(r.paidAt.getMinutes());
    show(
      title,
      `<div class="pay-amount paid"><div class="success-check">${ic('check', 27)}</div>
      <strong>${yen(r.total)}</strong><small>${r.title} · ${r.end} · ${full ? '已提前结清' : labels[r.mode]}</small></div>
      <div class="pre-lines">
        ${line('还款时间', time)}${breakdown(r)}
        ${line('卡内余额 · 尾号 6688', yen(r.after))}
        ${line('本次还款后剩余本金', yen(r.balance))}
        ${full ? line('后续待还', '0 期') : line('新月供', yen(r.monthly)) + line('剩余期数', r.periods + ' 期') + line('到期日', key(r.lastDate))}
        ${line('预计节省利息', yen(r.saved))}
      </div>
      <p class="muted demo-notice">仅供演示，不作为真实还款或结清凭证。</p>
      ${primary('完成', 'home')}
      ${current.done ? `<button class="download" data-detail="${r.id}">查看已结清贷款</button>` : `<button class="download" data-plan="${r.id}">${success ? '查看新还款计划' : '查看当前还款计划'}</button>`}`
    );
  }
  return { open, renderPage, receipt, eligible, labels };
})();
