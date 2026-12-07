(function () {
  'use strict';

  var KEY = 'xyloan_care_v3';
  var DAY = 86400000;
  var WECOM = 'https://work.weixin.qq.com/ca/cawcde9fcc7703e8e4';
  var MANAGER = { name: '饶经理', org: '兴业银行上海分行营业部', phone: '18816558180' };
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var today = new Date();
  today.setHours(0, 0, 0, 0);

  function iso(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function addDays(d, n) { var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }
  function addMonths(d, n) {
    var x = new Date(d.getTime()); var day = x.getDate();
    x.setDate(1); x.setMonth(x.getMonth() + n);
    var last = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate();
    x.setDate(Math.min(day, last));
    return x;
  }
  function daysSince(dateStr) { return Math.max(0, Math.round((today - new Date(dateStr + 'T00:00:00')) / DAY)); }
  function money(n) { return '¥' + Number(n || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function wan(n) { return '¥' + Number(n || 0).toLocaleString('zh-CN', { maximumFractionDigits: 2 }) + ' 万'; }
  function num(n) { return Number(n || 0).toLocaleString('zh-CN'); }
  function dateText(d) { return iso(d); }

  function buildSchedule(principal, annualRate, years, method) {
    var n = Math.max(1, Math.round(years * 12));
    var r = annualRate / 100 / 12;
    var rows = [];
    var bal = principal;
    var fixed = 0;
    if (method === 'equal') {
      fixed = r === 0 ? principal / n : principal * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1);
    }
    for (var i = 1; i <= n; i++) {
      var interest = bal * r;
      var principalPart = method === 'equal' ? fixed - interest : principal / n;
      if (i === n) { principalPart = bal; }
      var payment = principalPart + interest;
      bal = Math.max(0, bal - principalPart);
      rows.push({ period: i, payment: payment, principal: principalPart, interest: interest, balance: bal });
    }
    return rows;
  }

  var RETAIL_TIERS = [
    { key: 'general', name: '一般', min: 0 }, { key: 'core', name: '核心', min: 100000 },
    { key: 'silver', name: '白银', min: 300000 }, { key: 'gold', name: '黄金', min: 800000 },
    { key: 'platinum', name: '白金', min: 1500000 }, { key: 'blackgold', name: '黑金', min: 3000000 },
    { key: 'diamond', name: '钻石', min: 5000000 }
  ];
  function retail(tierKey, aum, tags) {
    var tier = RETAIL_TIERS.filter(function (t) { return t.key === tierKey; })[0] || RETAIL_TIERS[0];
    return { tierKey: tier.key, tierName: tier.name, aum: aum, tags: tags };
  }
  var CUSTOMERS = [
    { id: 'zhang', name: '张先生', avatar: '张', label: '存续期客户', tagClass: '', scene: 'active', points: 320, rank: 86, loanDays: 1186, settledDays: 217, dueIn: 5, cardBalance: 1280, overdueDays: 0, retail: retail('blackgold', 3800000, ['按揭客户', '财富客户']), desc: '个人住房贷款单笔支用存续中，黑金层级客户，成长值持续累积' },
    { id: 'li', name: '李女士', avatar: '李', label: '已结清客户', tagClass: '', scene: 'settled', points: 210, rank: 68, loanDays: 742, settledDays: 217, dueIn: 0, cardBalance: 0, overdueDays: 0, retail: retail('core', 280000, ['信用卡客户', '代发工资客户']), desc: '个人贷款已结清 217 天，自然还款积分已停止，签到与推荐仍可累积成长值' },
    { id: 'sun', name: '孙女士', avatar: '孙', label: '全新客户', tagClass: 'new', scene: 'new', points: 0, rank: 8, loanDays: 0, settledDays: 0, dueIn: 0, cardBalance: 0, overdueDays: 0, retail: retail('general', 30000, ['信用卡客户']), desc: '尚未办理个人贷款，从了解产品、测算额度与贴息政策开始' },
    { id: 'wang', name: '王先生', avatar: '王', label: '逾期客户', tagClass: 'danger', scene: 'active', points: 260, rank: 23, loanDays: 964, settledDays: 0, dueIn: -12, cardBalance: 0, overdueDays: 12, benefitsPaused: true, retail: retail('silver', 650000, ['代发工资客户']), desc: '个人住房贷款逾期 12 天，积分权益暂停，不推荐消费兴闪贷' },
    { id: 'chen', name: '陈女士', avatar: '陈', label: '临期余额不足', tagClass: 'warn', scene: 'active', points: 410, rank: 74, loanDays: 531, settledDays: 0, dueIn: 3, cardBalance: 680, overdueDays: 0, retail: retail('gold', 1200000, ['按揭客户', '财富客户']), desc: '距还款日不足 5 天，自动还款卡余额不足，需提醒补足资金' },
    { id: 'zhao', name: '赵先生', avatar: '赵', label: '钻石客户', tagClass: 'vip', scene: 'active', points: 1280, rank: 99, loanDays: 2135, settledDays: 0, dueIn: 18, cardBalance: 26000, overdueDays: 0, retail: retail('diamond', 12500000, ['按揭客户', '收单客户', '财富客户']), desc: '钻石层级收单客户，可推荐个人经营贷（经营兴闪贷）与住房装修贷款' },
    { id: 'zhou', name: '周先生', avatar: '周', label: '白金客户', tagClass: 'vip', scene: 'active', points: 520, rank: 82, loanDays: 430, settledDays: 0, dueIn: 9, cardBalance: 30000, overdueDays: 0, retail: retail('platinum', 2200000, ['代发工资客户', '信用卡客户']), desc: '代发工资客户，个人消费贷款存续且无逾期，可推荐消费兴闪贷白名单' }
  ];

  var SUBSIDY_PRESETS = {
    mortgage: [
      { name: '首套住房贴息', ratio: 30, cap: 30000, term: 3 },
      { name: '人才购房贴息', ratio: 50, cap: 60000, term: 5 },
      { name: '绿色建筑贴息', ratio: 40, cap: 40000, term: 3 }
    ],
    consumer: [
      { name: '家装消费贴息', ratio: 20, cap: 6000, term: 1 },
      { name: '汽车消费贴息', ratio: 15, cap: 5000, term: 1 },
      { name: '教育养老贴息', ratio: 25, cap: 8000, term: 2 }
    ]
  };

  var mortgageSchedule = buildSchedule(1000000, 3.45, 20, 'equal');
  var consumerSchedule = buildSchedule(200000, 4.35, 3, 'equal');
  var mortgageBalance = mortgageSchedule[35].balance;
  var mortgageMonthly = mortgageSchedule[0].payment;
  var mortgageStart = addMonths(addDays(today, -5), -36);

  function dateMap() {
    var map = {};
    CUSTOMERS.forEach(function (c) {
      map[c.id] = { loanStart: iso(addDays(today, -c.loanDays)), settledDate: iso(addDays(today, -c.settledDays)) };
    });
    return map;
  }
  function pointMap() {
    var map = {};
    CUSTOMERS.forEach(function (c) { map[c.id] = c.points; });
    return map;
  }

  function defaults() {
    var d = dateMap();
    return {
      activeCustomer: 'zhang',
      customerPoints: pointMap(),
      customerDates: d,
      customerFlags: {},
      scene: 'active',
      loanStart: d.zhang.loanStart,
      settledDate: d.zhang.settledDate,
      points: 320,
      lastCheckin: '',
      doneTasks: {},
      refCount: 2,
      log: [
        { date: iso(addDays(today, -6)), text: '查看还款计划，成长值 +10' },
        { date: iso(addDays(today, -12)), text: '完成每日签到，成长值 +5' },
        { date: iso(addDays(today, -24)), text: '成功推荐好友，成长值 +50' }
      ],
      messages: [
        { title: '还款提醒', text: '您本月个人住房贷款还款日为 ' + iso(addDays(today, 5)) + '，请确保自动还款卡余额充足。', time: iso(today), unread: true },
        { title: '余额不足提醒', text: '尾号 6688 自动还款卡当前余额不足，可能影响本期扣款。', time: iso(today), unread: true },
        { title: '关怀通知', text: '一手房临近交房，您可以了解个人住房装修贷款额度测算，专属客户经理饶经理可协助办理。', time: iso(addDays(today, -2)), unread: false },
        { title: '成长规则更新', text: '已结清客户可继续通过签到、推荐好友等方式累积成长值，自然还款积分不再产生。', time: iso(addDays(today, -4)), unread: false }
      ],
      applications: [],
      whitelistApplied: false, bizApplied: false, drawApplied: false, lastProfileUpdate: '',
      calcYears: 20, calcMethod: 'equal', prepayMode: 'shorten',
      lineType: 'consumer', flashTerm: 12, houseType: 'new', decorTerm: 3,
      repayLoan: 'mortgage', repayVisible: 10, loanFilter: 'all'
    };
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return defaults();
      var parsed = JSON.parse(raw);
      var base = defaults();
      Object.keys(base).forEach(function (k) { if (parsed[k] !== undefined) base[k] = parsed[k]; });
      base.customerPoints = Object.assign(pointMap(), parsed.customerPoints || {});
      base.customerDates = Object.assign(dateMap(), parsed.customerDates || {});
      base.customerFlags = Object.assign({}, parsed.customerFlags || {});
      if (!CUSTOMERS.some(function (c) { return c.id === base.activeCustomer; })) base.activeCustomer = 'zhang';
      return base;
    } catch (e) { return defaults(); }
  }
  var state = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage unavailable */ } }

  function currentCustomer() {
    return CUSTOMERS.filter(function (c) { return c.id === state.activeCustomer; })[0] || CUSTOMERS[0];
  }
  function customerFlag(id) {
    if (!state.customerFlags[id]) state.customerFlags[id] = {};
    return state.customerFlags[id];
  }
  function isOverdue() { var c = currentCustomer(); return c.overdueDays > 0 && !customerFlag(c.id).overdueCleared; }
  function isPaused() { var c = currentCustomer(); return !!c.benefitsPaused; }
  function isSettled() { return currentCustomer().scene === 'settled'; }
  function isNew() { return currentCustomer().scene === 'new'; }
  function rankInfo() {
    var pct = currentCustomer().rank;
    return { pct: pct, position: Math.round(92310 * (100 - pct) / 100) + 1, total: 92310 };
  }

  var LEVELS = [
    { name: '新客会员', min: 0 }, { name: '银卡会员', min: 100 }, { name: '金卡会员', min: 300 },
    { name: '白金会员', min: 600 }, { name: '钻石会员', min: 1000 }
  ];
  function levelInfo(points) {
    var idx = 0;
    for (var i = 0; i < LEVELS.length; i++) { if (points >= LEVELS[i].min) idx = i; }
    var cur = LEVELS[idx];
    var next = LEVELS[idx + 1] || null;
    var span = next ? next.min - cur.min : 1;
    var progress = next ? Math.min(1, (points - cur.min) / span) : 1;
    return { name: cur.name, next: next ? next.name : '最高等级', need: next ? next.min - points : 0, progress: progress, nextMin: next ? next.min : points };
  }
  function addPoints(n, text) {
    if (isPaused()) { toast('积分权益暂停中，暂不累计成长值'); return; }
    state.points += n;
    state.customerPoints[state.activeCustomer] = state.points;
    state.log.unshift({ date: iso(today), text: text + '，成长值 +' + n });
    if (state.log.length > 30) state.log.length = 30;
    save();
  }
  function switchCustomer(id) {
    state.customerPoints[state.activeCustomer] = state.points;
    state.customerDates[state.activeCustomer] = { loanStart: state.loanStart, settledDate: state.settledDate };
    state.activeCustomer = id;
    var c = currentCustomer();
    state.points = state.customerPoints[id];
    state.loanStart = state.customerDates[id].loanStart;
    state.settledDate = state.customerDates[id].settledDate;
    state.scene = c.scene;
    save();
  }
  function replyReminder() {
    var c = currentCustomer();
    customerFlag(c.id).replied = true;
    state.log.unshift({ date: iso(today), text: '已向客户发送还款提醒' });
    if (state.log.length > 30) state.log.length = 30;
    save();
    toast('还款提醒已发送');
    renderPage(current);
  }

  var TITLES = {
    loans: '我的个人贷款', loanDetail: '贷款详情', repay: '还款计划', calc: '个人贷款计算器',
    subsidy: '贴息测算', houseCalendar: '住房贷款日历', decorLoan: '个人住房装修贷款',
    growth: '成长中心', referral: '客户推荐',
    creditLine: '授信额度', bizFlash: '经营兴闪贷', credit: '个人征信报告', flash: '兴闪贷申请', customers: '示例客户',
    messages: '消息中心', applications: '我的申请', settings: '设置'
  };
  var TABS = ['home', 'loans', 'calc', 'growth', 'profile'];
  var current = 'home';
  var historyStack = [];
  var params = {};

  function navigate(page, opts) {
    opts = opts || {};
    if (!opts.root && page !== current) historyStack.push(current);
    if (opts.root) historyStack = [];
    current = page;
    $$('.page').forEach(function (p) { p.classList.toggle('active', p.dataset.page === page); });
    $('#topbar').classList.toggle('sub', page !== 'home');
    $('#pageTitle').textContent = TITLES[page] || '';
    $$('#tabbar button').forEach(function (b) { b.classList.toggle('active', b.dataset.nav === page); });
    renderPage(page);
    window.scrollTo(0, 0);
  }
  function goBack() { navigate(historyStack.pop() || 'home', { root: true }); }
  function handleNav(page) {
    if (!$('#sheetOverlay').hidden) closeSheet();
    if (TABS.indexOf(page) >= 0) navigate(page, { root: true });
    else navigate(page);
  }

  var toastTimer;
  function toast(msg) {
    var el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2300);
  }
  function openSheet(title, html) {
    $('#sheetTitle').textContent = title;
    $('#sheetBody').innerHTML = html;
    $('#sheetOverlay').hidden = false;
  }
  function closeSheet() { $('#sheetOverlay').hidden = true; }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast('已复制到剪贴板'); }, function () { fallbackCopy(text); });
    } else { fallbackCopy(text); }
  }
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast('已复制到剪贴板'); } catch (e) { toast('复制失败，请手动选择'); }
    document.body.removeChild(ta);
  }

  /* ---------- 首页 ---------- */
  function renderHome() {
    var c = currentCustomer();
    document.body.className = 'tier-' + c.retail.tierKey;
    var info = levelInfo(state.points);
    var rank = rankInfo();
    var activeDays = daysSince(state.loanStart);
    var settledDays = daysSince(state.settledDate);
    $('#homeName').textContent = c.name;
    $('#homeCustomerName').textContent = c.name;
    $('#homeLevelChip').textContent = info.name;
    var status;
    if (isNew()) {
      status = '欢迎了解兴业银行个人贷款，您还没有贷款记录，先从了解产品与额度测算开始 <button class="link-inline" data-nav="calc">去测算</button>';
    } else if (isSettled()) {
      status = '距离您上次结清业务已经过了 <b>' + settledDays + '</b> 天，您有资金需求，可致电专属客户经理 <a class="link-inline" href="tel:' + MANAGER.phone + '">联系我</a>';
    } else {
      status = '您已成为我行个人贷款客户 <b>' + activeDays + '</b> 天';
      if (isOverdue()) status += '<span class="status-warn">当前逾期 ' + c.overdueDays + ' 天 · 积分权益暂停</span>';
      else if (c.dueIn > 0 && c.dueIn <= 5) status += '<span class="status-warn">距还款日仅 ' + c.dueIn + ' 天</span>';
    }
    $('#homeStatus').innerHTML = status;
    $('#homeDays').textContent = isNew() ? 0 : (isSettled() ? settledDays : activeDays);
    $('#homeDaysLabel').textContent = isNew() ? '新客' : (isSettled() ? '结清后天数' : '陪伴天数');
    $('#homePoints').textContent = state.points;
    $('#homeRank').textContent = rank.pct + '%';
    $('#homeGrowthTitle').textContent = info.name + ' · 成长值 ' + state.points;
    $('#homeGrowthTip').textContent = isPaused() ? '权益暂停中，暂不累计成长值'
      : (isSettled() ? '已结清客户可通过签到与推荐继续成长' : (info.need > 0 ? '再获 ' + info.need + ' 成长值即可升级' + info.next : '已达到最高等级，感谢您的信任'));
    $('#homeGrowthBar').style.width = Math.round(info.progress * 100) + '%';
    var tag = $('#homeCustomerTag');
    tag.textContent = c.label;
    tag.className = 'cust-tag ' + c.tagClass;
    $('#snapBalance').textContent = (isNew() || isSettled()) ? '¥0.00' : money(mortgageBalance);
    $('#snapCount').textContent = isNew() ? '暂无个人贷款 · 从了解产品开始' : (isSettled() ? '个人贷款已结清 · 可了解消费兴闪贷' : '住房贷款单笔支用 · 消费贷款已结清');
    $('#snapMonthly').textContent = (isNew() || isSettled()) ? '¥0.00' : money(mortgageMonthly);
    $('#snapDue').textContent = isNew() ? '暂无待还款' : (isOverdue() ? '已逾期 ' + c.overdueDays + ' 天' : (c.dueIn > 0 ? '还款日 ' + dateText(addDays(today, c.dueIn)) : '暂无待还款'));
    renderRetailCard();
    renderCareSuggestion();
    renderHomeReminders();
  }

  function renderRetailCard() {
    var c = currentCustomer();
    var tierIndex = RETAIL_TIERS.map(function (t) { return t.key; }).indexOf(c.retail.tierKey);
    var goldIndex = RETAIL_TIERS.map(function (t) { return t.key; }).indexOf('gold');
    var medal = tierIndex >= goldIndex;
    $('#retailCard').innerHTML =
      '<div class="retail-top"><span>零售客户层级</span><b class="retail-tier">' + c.retail.tierName + '</b></div>' +
      '<div class="retail-aum">上月综合金融资产月日均 <strong>' + money(c.retail.aum) + '</strong></div>' +
      '<div class="retail-tags">' + c.retail.tags.map(function (t) { return '<span>' + t + '</span>'; }).join('') + '</div>' +
      (medal ? '<div class="retail-medal"><svg class="icon"><use href="#i-star"></use></svg>已解锁「' + c.retail.tierName + '」层级勋章</div>' : '<div class="retail-medal locked">黄金及以上层级可解锁专属勋章</div>');
  }

  function renderCareSuggestion() {
    var c = currentCustomer();
    var tags = c.retail.tags;
    var cards = [];
    if (isOverdue()) {
      cards.push('<div class="care-suggest danger"><span class="care-ico"><svg class="icon"><use href="#i-alert"></use></svg></span><div><b>还款关怀 · 请及时还款</b><small>逾期 ' + c.overdueDays + ' 天，积分权益暂停。请尽快补足资金完成还款。</small></div><button class="btn btn-primary btn-sm" data-action="reply-repay">提醒客户还款</button></div>');
    } else {
      if (tags.indexOf('收单客户') >= 0) {
        cards.push('<div class="care-suggest"><span class="care-ico"><svg class="icon"><use href="#i-wallet"></use></svg></span><div><b>经营关怀 · 个人经营贷（经营兴闪贷）</b><small>收单客户可基于收单流水测算经营额度，线上申请、随借随还。</small></div><button class="btn btn-primary btn-sm" data-nav="bizFlash">去测算</button></div>');
      }
      if ((tags.indexOf('代发工资客户') >= 0 || tags.indexOf('按揭客户') >= 0) && !isNew()) {
        cards.push('<div class="care-suggest"><span class="care-ico"><svg class="icon"><use href="#i-flash"></use></svg></span><div><b>消费兴闪贷白名单申请关怀</b><small>' + (state.whitelistApplied ? '白名单申请已提交，客户经理将为您跟进。' : '代发工资与按揭客户无逾期即可申请消费兴闪贷白名单，享专属额度与利率。') + '</small></div><div class="care-actions"><button class="btn btn-outline btn-sm" data-nav="flash">了解兴闪贷</button>' + (state.whitelistApplied ? '<span class="status-pill">已申请</span>' : '<button class="btn btn-primary btn-sm" data-action="whitelist-apply">申请白名单</button>') + '</div></div>');
      }
      if (tags.indexOf('按揭客户') >= 0) {
        var info = houseInfo();
        cards.push('<div class="care-suggest"><span class="care-ico"><svg class="icon"><use href="#i-calendar"></use></svg></span><div><b>交房关怀 · ' + info.shortLabel + '装修窗口已开启</b><small>' + info.careText + '</small></div><button class="btn btn-primary btn-sm" data-nav="decorLoan">去测算</button></div>');
      }
      if (tags.indexOf('财富客户') >= 0) {
        cards.push('<div class="care-suggest"><span class="care-ico"><svg class="icon"><use href="#i-star"></use></svg></span><div><b>财富客户礼遇 · 层级勋章已解锁</b><small>黄金及以上零售层级可获得专属勋章，更多兑换权益活动敬请期待。</small></div><button class="btn btn-outline btn-sm" data-nav="growth">查看勋章</button></div>');
      }
    }
    if (isNew()) {
      cards.push('<div class="care-suggest"><span class="care-ico"><svg class="icon"><use href="#i-spark"></use></svg></span><div><b>新客关怀 · 从了解产品开始</b><small>先看贷款计算器与贴息政策，再选择合适的个人贷款产品。</small></div><button class="btn btn-outline btn-sm" data-nav="subsidy">了解贴息</button></div>');
    }
    if (isSettled()) {
      cards.push('<div class="care-suggest"><span class="care-ico"><svg class="icon"><use href="#i-star"></use></svg></span><div><b>结清关怀 · 成长不中断</b><small>自然还款积分已停止，签到、推荐与完善资料仍可继续累积成长值。</small></div><button class="btn btn-outline btn-sm" data-nav="growth">去成长</button></div>');
    }
    $('#careSuggestion').innerHTML = cards.join('');
  }

  function upcomingFiveDayTotal() {
    return loans().reduce(function (sum, l) {
      if ((l.status === 'active' || l.status === 'overdue') && l.dueIn > 0 && l.dueIn <= 5) return sum + l.monthly;
      return sum;
    }, 0);
  }
  function alertData() {
    var c = currentCustomer();
    var due = addDays(today, c.dueIn);
    var monthly = mortgageMonthly;
    var fiveDay = upcomingFiveDayTotal();
    var arr = [];
    var flags = customerFlag(c.id);
    if (isOverdue()) {
      arr.push({ type: 'overdue', title: '逾期提醒 · 个人住房贷款', desc: '已逾期 ' + c.overdueDays + ' 天，本期应还 ' + money(monthly) + '。请尽快还款，积分权益暂停期间不累计成长值。', action: 'reply-repay', actionText: flags.replied ? '再次提醒' : '提醒客户还款' });
    }
    if (c.dueIn > 0 && c.dueIn <= 5) {
      arr.push({ type: 'due', title: '临期提醒 · 个人住房贷款', desc: '距还款日仅 ' + c.dueIn + ' 天（' + dateText(due) + '），本期应还 ' + money(monthly) + '。请按期还款。', nav: 'repay', actionText: '查看计划' });
    }
    if (c.dueIn > 0 && c.dueIn <= 7 && fiveDay > 0 && c.cardBalance < fiveDay) {
      arr.push({ type: 'low', title: '余额不足提醒 · 自动还款卡', desc: '距还款日仅 ' + c.dueIn + ' 天，未来 5 天应还合计 ' + money(fiveDay) + '，尾号 6688 自动还款卡余额 ' + money(c.cardBalance) + '，不足以覆盖。请补足资金。', action: 'reply-repay', actionText: flags.replied ? '再次提醒' : '提醒客户还款' });
    }
    return arr;
  }
  function alertCards(alerts) {
    if (!alerts.length) return '';
    return alerts.map(function (a) {
      var icon = a.type === 'overdue' || a.type === 'low' ? 'alert' : 'clock';
      var cls = a.type === 'due' ? '' : 'danger';
      var btn = a.action
        ? '<button class="link-inline" data-action="' + a.action + '">' + a.actionText + '</button>'
        : '<button class="link-inline" data-nav="' + a.nav + '">' + a.actionText + '</button>';
      return '<div class="home-alert ' + cls + '"><span class="alert-icon"><svg class="icon"><use href="#i-' + icon + '"></use></svg></span><span class="alert-body"><b>' + a.title + '</b><small>' + a.desc + '</small>' + btn + '</span></div>';
    }).join('');
  }
  function renderHomeReminders() {
    $('#homeReminderSlot').innerHTML = alertCards(alertData());
  }

  /* ---------- 贷款 ---------- */
  function loans() {
    if (isNew()) return [];
    var c = currentCustomer();
    var settled = isSettled();
    return [
      {
        id: 'mortgage', name: '个人住房贷款', no: '业务编号 XY2024031800128 · 尾号 3386',
        status: isOverdue() ? 'overdue' : (settled ? 'settled' : 'active'),
        balance: settled ? 0 : mortgageBalance, rate: '3.45%', term: '20 年 / 240 期', paid: 36, total: 240,
        nextDue: isOverdue() ? '已逾期 ' + c.overdueDays + ' 天' : (settled ? '—' : dateText(addDays(today, c.dueIn))),
        dueIn: c.dueIn, monthly: mortgageMonthly, note: '用于购买商品住房'
      },
      { id: 'consumer', name: '个人消费贷款', no: '业务编号 XY2023050600471 · 尾号 9012', status: 'settled', balance: 0, rate: '4.35%', term: '3 年 / 36 期', paid: 36, total: 36, nextDue: '—', monthly: consumerSchedule[0].payment, note: '已结清，资金需求可随时联系我' },
      { id: 'flashloan', name: '兴闪贷（个人信用贷款）', no: '业务编号 XY2025111200935 · 尾号 7726', status: settled ? 'settled' : 'active', balance: settled ? 0 : 18500, rate: '6.30%', term: '12 期', paid: 3, total: 12, nextDue: settled ? '—' : dateText(addDays(today, 12)), dueIn: 12, monthly: 1620.50, note: '纯信用，随借随还' }
    ];
  }
  function statusText(status) { return status === 'active' ? '存续中' : (status === 'overdue' ? '逾期' : '已结清'); }
  function renderLoans() {
    $$('#loanFilter button').forEach(function (b) { b.classList.toggle('active', b.dataset.filter === state.loanFilter); });
    var list = loans().filter(function (l) {
      if (state.loanFilter === 'all') return true;
      if (state.loanFilter === 'settled') return l.status === 'settled';
      return l.status === 'active' || l.status === 'overdue';
    });
    if (!list.length) {
      $('#loanList').innerHTML = '<div class="card" style="padding:30px;text-align:center;color:#8a99ae;font-size:12px">该客户暂无个人贷款记录，可先从贷款计算器或兴闪贷测算开始。</div>';
      return;
    }
    $('#loanList').innerHTML = list.map(function (l) {
      var settled = l.status === 'settled';
      return '<button class="loan-card" data-loan-id="' + l.id + '">' +
        '<span class="loan-head"><span><span class="loan-title">' + l.name + '</span><span class="loan-no">' + l.no + '</span></span><span class="status-pill ' + (settled ? 'settled' : '') + (l.status === 'overdue' ? ' overdue' : '') + '">' + statusText(l.status) + '</span></span>' +
        '<span class="loan-metrics"><div><small>' + (settled ? '结清金额' : '贷款余额') + '</small><b>' + money(l.balance) + '</b></div><div><small>执行利率</small><b>' + l.rate + '</b></div><div><small>已还期数</small><b>' + l.paid + ' / ' + l.total + '</b></div></span>' +
        '<span class="loan-foot"><span>' + (settled ? '结清日 ' + state.settledDate : l.nextDue) + '</span><span class="link">查看详情<svg class="icon chevron"><use href="#i-chevron"></use></svg></span></span>' +
        '</button>';
    }).join('');
  }
  function renderLoanDetail() {
    var l = loans().filter(function (x) { return x.id === params.loanId; })[0] || loans()[0];
    if (!l) { $('#loanDetailBody').innerHTML = '<div class="card" style="padding:30px;text-align:center;color:#8a99ae">暂无贷款详情</div>'; return; }
    var settled = l.status === 'settled';
    var c = currentCustomer();
    $('#loanDetailBody').innerHTML =
      '<div class="detail-hero"><span class="hero-eyebrow">个人贷款详情</span><h2>' + l.name + '</h2><p>' + l.no + '</p></div>' +
      '<div class="card detail-card" style="margin-top:-12px;position:relative"><h3>基本信息</h3><div class="detail-grid">' +
      '<div><small>贷款状态</small><b>' + statusText(l.status) + '</b></div>' +
      '<div><small>' + (settled ? '累计还款' : '剩余本金') + '</small><b>' + money(l.balance || (l.monthly * l.total)) + '</b></div>' +
      '<div><small>执行年利率</small><b>' + l.rate + '</b></div>' +
      '<div><small>贷款期限</small><b>' + l.term + '</b></div>' +
      '<div><small>每期应还</small><b>' + money(l.monthly) + '</b></div>' +
      '<div><small>' + (settled ? '结清日期' : '下次还款日') + '</small><b>' + (settled ? state.settledDate : l.nextDue) + '</b></div>' +
      '</div></div>' +
      '<div class="card detail-card"><h3>客户关怀</h3><p style="font-size:12px;color:#65768f;line-height:1.8;margin:0">' +
      (settled
        ? '距离您上次结清业务已经过了 <b>' + daysSince(state.settledDate) + '</b> 天。您有资金需求，可致电专属客户经理 ' + MANAGER.name + '。'
        : (isOverdue()
          ? '您的个人贷款已逾期 <b>' + c.overdueDays + '</b> 天，积分权益暂停。请及时还款。'
          : '您已成为我行个人贷款客户 <b>' + daysSince(state.loanStart) + '</b> 天。感谢您的长期信赖，专属客户经理全天候为您服务。')) +
      '</p><div class="detail-actions" style="margin-top:14px"><a class="btn btn-outline btn-sm" href="tel:' + MANAGER.phone + '">致电' + MANAGER.name + '</a><a class="btn btn-primary btn-sm" href="' + WECOM + '" target="_blank" rel="noopener">企微咨询</a></div></div>' +
      (settled ? '' : '<div class="detail-actions"><button class="btn btn-ghost" data-nav="creditLine">查看授信额度</button><button class="btn btn-primary" data-nav="repay">查看还款计划</button></div>');
  }

  /* ---------- 还款计划 ---------- */
  function renderRepay() {
    $$('#repayLoanPicker button').forEach(function (b) { b.classList.toggle('active', b.dataset.loan === state.repayLoan); });
    var isMortgage = state.repayLoan === 'mortgage';
    var rows = isMortgage ? mortgageSchedule : consumerSchedule;
    var paid = isMortgage ? 36 : consumerSchedule.length;
    var start = isMortgage ? mortgageStart : addMonths(addDays(today, -30), -36);
    var count = Math.min(state.repayVisible, rows.length);
    var html = '';
    for (var i = 0; i < count; i++) {
      var r = rows[i];
      var cls = (i + 1 <= paid) ? 'done' : ((i + 1 === paid + 1 && isMortgage) ? 'next' : '');
      html += '<tr class="' + cls + '"><td>' + r.period + '</td><td>' + dateText(addMonths(start, i)) + '</td><td>' + money(r.payment) + '</td><td>' + money(r.principal) + '</td><td>' + money(r.interest) + '</td><td>' + money(r.balance) + '</td></tr>';
    }
    $('#repayRows').innerHTML = html;
    $('#repayMore').style.display = state.repayVisible >= rows.length ? 'none' : 'block';
    $('#repayMore').textContent = '加载更多期数（剩余 ' + (rows.length - count) + ' 期）';
    $('#repaySummary').innerHTML =
      '<div><small>贷款本金</small><b>' + money(isMortgage ? 1000000 : 200000) + '</b></div>' +
      '<div><small>已还期数</small><b>' + paid + ' 期</b></div>' +
      '<div><small>剩余本金</small><b>' + money(isMortgage ? rows[35].balance : 0) + '</b></div>';
  }

  /* ---------- 计算器 ---------- */
  function calcRows() {
    var p = Number($('#calcAmount').value || 0) * 10000;
    var rate = Number($('#calcRate').value || 0);
    return buildSchedule(p, rate, state.calcYears, state.calcMethod);
  }
  function renderCalc() {
    var rows = calcRows();
    if (!rows.length) return;
    var first = rows[0];
    var total = 0, interest = 0;
    rows.forEach(function (r) { total += r.payment; interest += r.interest; });
    var principal = Number($('#calcAmount').value || 0) * 10000;
    $('#calcMonthlyLabel').textContent = state.calcMethod === 'equal' ? '每月月供（等额本息）' : '首月月供（等额本金）';
    $('#calcMonthly').textContent = money(first.payment);
    $('#calcSub').textContent = state.calcMethod === 'equal'
      ? '共 ' + rows.length + ' 期，每期金额相同'
      : '共 ' + rows.length + ' 期，末月 ' + money(rows[rows.length - 1].payment);
    $('#calcTotal').textContent = money(total);
    $('#calcInterest').textContent = money(interest);
    $('#calcPrincipalPart').textContent = money(principal);
    $('#calcInterestPart').textContent = money(interest);
    $('#calcBar').style.width = (total > 0 ? Math.round(principal / total * 100) : 0) + '%';
    $$('#calcMethod button').forEach(function (b) { b.classList.toggle('active', b.dataset.method === state.calcMethod); });
    $$('#calcYears button').forEach(function (b) { b.classList.toggle('active', Number(b.dataset.years) === state.calcYears); });
    $$('#prepayMode button').forEach(function (b) { b.classList.toggle('active', b.dataset.mode === state.prepayMode); });
    renderPrepay(rows, principal);
  }
  function renderPrepay(rows, principal) {
    var w = Math.min(Number($('#prepayAmount').value || 0) * 10000, principal * 0.8);
    var rate = Number($('#calcRate').value || 0);
    var remain = principal - w;
    var originalInterest = rows.reduce(function (s, r) { return s + r.interest; }, 0);
    var newRows, saved;
    if (state.prepayMode === 'shorten') {
      var target = rows[0].payment;
      var months = state.calcYears * 12;
      for (var n = 1; n <= state.calcYears * 12; n++) {
        var trial = buildSchedule(remain, rate, n / 12, 'equal');
        if (trial[0].payment >= target) { months = n; break; }
      }
      newRows = buildSchedule(remain, rate, months / 12, 'equal');
      saved = originalInterest - newRows.reduce(function (s, r) { return s + r.interest; }, 0);
      $('#prepayResult').innerHTML = '提前还款 <b>' + money(w) + '</b> 后，约可缩短 <b>' + (state.calcYears * 12 - months) + '</b> 期，节省利息约 <b>' + money(Math.max(0, saved)) + '</b>。';
    } else {
      newRows = buildSchedule(remain, rate, state.calcYears, 'equal');
      saved = originalInterest - newRows.reduce(function (s, r) { return s + r.interest; }, 0);
      $('#prepayResult').innerHTML = '提前还款 <b>' + money(w) + '</b> 后，月供降至约 <b>' + money(newRows[0].payment) + '</b>，节省利息约 <b>' + money(Math.max(0, saved)) + '</b>。';
    }
  }

  /* ---------- 贴息测算 ---------- */
  var subType = 'mortgage';
  var subCfg = {
    mortgage: { amount: 100, rate: 3.45, years: 20, ratio: 30, term: 3, preset: 0 },
    consumer: { amount: 20, rate: 4.35, years: 3, ratio: 20, term: 1, preset: 0 }
  };
  function renderSubsidy() {
    var cfg = subCfg[subType];
    var presets = SUBSIDY_PRESETS[subType];
    var preset = presets[cfg.preset];
    var rows = buildSchedule(cfg.amount * 10000, cfg.rate, cfg.years, 'equal');
    var totalInterest = rows.reduce(function (s, r) { return s + r.interest; }, 0);
    var months = Math.min(cfg.term * 12, rows.length);
    var covered = 0;
    for (var i = 0; i < months; i++) covered += rows[i].interest;
    var subsidy = Math.min(covered * cfg.ratio / 100, preset.cap);
    $('#subsidyPresets').innerHTML = presets.map(function (p, i) { return '<button data-preset="' + i + '" class="' + (i === cfg.preset ? 'active' : '') + '">' + p.name + '</button>'; }).join('');
    $$('#subsidyType button').forEach(function (b) { b.classList.toggle('active', b.dataset.type === subType); });
    $$('#subYears button').forEach(function (b) { b.classList.toggle('active', Number(b.dataset.years) === cfg.years); });
    $$('#subTerm button').forEach(function (b) { b.classList.toggle('active', Number(b.dataset.term) === cfg.term); });
    $('#subRatioVal').textContent = cfg.ratio + '%';
    $('#subTotal').textContent = money(subsidy);
    $('#subMonthly').textContent = money(subsidy / Math.max(1, months));
    $('#subOldInterest').textContent = money(totalInterest);
    $('#subRealInterest').textContent = money(Math.max(0, totalInterest - subsidy));
    $('#subSaved').textContent = money(subsidy);
    $('#subPolicy').textContent = preset.name + ' · 贴息比例 ' + cfg.ratio + '% · 上限 ' + money(preset.cap);
    $('#subBar').style.width = (totalInterest > 0 ? Math.round(subsidy / totalInterest * 100) : 0) + '%';
  }
  function syncSubInputs() {
    var cfg = subCfg[subType];
    $('#subAmount').value = cfg.amount;
    $('#subRate').value = cfg.rate;
    $('#subRatio').value = cfg.ratio;
    renderSubsidy();
  }

  /* ---------- 住房贷款日历 ---------- */
  function houseInfo() {
    var second = state.houseType === 'second';
    var loanDate = second ? addMonths(today, -2) : addMonths(today, -8);
    var deliverDate = second ? addMonths(today, 1) : addDays(today, 18);
    var windowStart = second ? loanDate : addDays(deliverDate, -30);
    var windowEnd = second ? addMonths(loanDate, 5) : addDays(deliverDate, 60);
    return {
      second: second,
      shortLabel: second ? '二手房' : '一手房',
      loanDate: loanDate,
      deliverDate: deliverDate,
      windowStart: windowStart,
      windowEnd: windowEnd,
      careText: second
        ? '二手房放款已满 2 个月，目前处于放款后前 5 个月的装修贷款推荐窗口，您可以了解个人住房装修贷款测算。'
        : '一手房预计 ' + dateText(deliverDate) + ' 交房，您可以提前了解个人住房装修贷款测算与办理条件。'
    };
  }
  function renderHouseCalendar() {
    var info = houseInfo();
    $$('#houseType button').forEach(function (b) { b.classList.toggle('active', b.dataset.type === state.houseType); });
    var milestones = info.second ? [
      { name: '贷款放款', date: info.loanDate, state: '已完成', cls: 'done' },
      { name: '房屋过户完成', date: addMonths(info.loanDate, 1), state: '已完成', cls: 'done' },
      { name: '放款后前 5 个月 · 装修贷款推荐', date: info.windowStart, state: '进行中', cls: 'next' },
      { name: '推荐窗口结束', date: info.windowEnd, state: '即将到来', cls: '' }
    ] : [
      { name: '贷款放款', date: info.loanDate, state: '已完成', cls: 'done' },
      { name: '房屋建设期', date: addMonths(info.loanDate, 3), state: '已完成', cls: 'done' },
      { name: '临近交房日 · 提前 30 天提醒', date: info.windowStart, state: '进行中', cls: 'next' },
      { name: '预计交房', date: info.deliverDate, state: '即将到来', cls: '' },
      { name: '装修贷款推荐窗口', date: info.windowEnd, state: '进行中', cls: 'next' }
    ];
    $('#houseMilestones').innerHTML = '<h3>' + info.shortLabel + '按揭关键节点</h3>' + milestones.map(function (m) {
      return '<div class="milestone ' + m.cls + '"><span class="milestone-dot"></span><div><b>' + m.name + '</b><small>' + dateText(m.date) + '</small></div><span class="status-pill ' + (m.cls === 'next' ? '' : 'settled') + '">' + m.state + '</span></div>';
    }).join('');
    $('#houseWindow').innerHTML = '<div class="window-card"><span class="window-badge">推荐办理</span><h3>个人住房装修贷款</h3><p>' + info.careText + '</p><div class="window-dates"><span>窗口开始 ' + dateText(info.windowStart) + '</span><span>窗口截止 ' + dateText(info.windowEnd) + '</span></div><button class="btn btn-primary btn-sm" data-nav="decorLoan">立即测算额度</button></div>';
    var cells = '';
    for (var i = 0; i < 12; i++) {
      var d = addMonths(info.loanDate, i);
      var inWindow = d >= info.windowStart && d <= info.windowEnd;
      var isNow = i === (info.second ? 2 : 8);
      var label = i === 0 ? '放款' : (info.second && i === 1 ? '过户' : (inWindow ? '装修窗口' : '还款中'));
      cells += '<div class="month-cell ' + (inWindow ? 'window' : '') + (isNow ? ' current' : '') + '"><b>' + (d.getMonth() + 1) + '月</b><small>' + label + '</small></div>';
    }
    $('#houseMonths').innerHTML = cells;
  }
  function renderDecorLoan() {
    var budget = Number($('#decorBudget').value || 0);
    var months = Number(state.decorTerm) * 12;
    var rows = buildSchedule(budget * 10000, 5.2, state.decorTerm, 'equal');
    var total = rows.reduce(function (s, r) { return s + r.payment; }, 0);
    $('#decorBudgetVal').textContent = budget + ' 万';
    $('#decorResult').innerHTML = '按年利率 5.2% 测算，每月还款约 <b>' + money(rows[0].payment) + '</b>，共 ' + months + ' 期，本息合计约 <b>' + money(total) + '</b>。实际额度以审批为准。';
    $$('#decorTerms button').forEach(function (b) { b.classList.toggle('active', Number(b.dataset.term) === state.decorTerm); });
    var last = state.applications.filter(function (a) { return a.type === 'decor'; })[0];
    $('#decorStatus').innerHTML = last ? '<div class="success-panel"><i><svg class="icon"><use href="#i-check"></use></svg></i><h3>装修贷款意向已提交</h3><p>申请编号 <b>' + last.no + '</b><br>客户经理将在 1 个工作日内与您联系</p></div>' : '';
  }

  /* ---------- 成长 ---------- */
  function tasks() {
    return [
      { id: 'checkin', title: '每日签到', desc: '每天签到领取成长值', points: 5, icon: 'i-spark', action: '签到' },
      { id: 'viewPlan', title: '查看还款计划', desc: '了解个人贷款每期本金与利息', points: 10, icon: 'i-calendar', nav: 'repay', action: '去完成', repayTask: true },
      { id: 'onTime', title: '按时还款打卡', desc: '存续客户按期扣款可获成长值', points: 20, icon: 'i-check', action: '打卡', repayTask: true },
      { id: 'profile', title: '完善个人信息', desc: '每半年维护一次，持续加分', points: 15, icon: 'i-user', action: '去维护' },
      { id: 'refer', title: '推荐好友', desc: '每成功推荐 1 位好友', points: 50, icon: 'i-gift', nav: 'referral', action: '去推荐' },
      { id: 'flash', title: '了解兴闪贷', desc: '完成一次额度测算', points: 10, icon: 'i-flash', nav: 'flash', action: '去看看' }
    ];
  }
  function isTaskDone(id) {
    if (id === 'checkin') return state.lastCheckin === iso(today);
    if (id === 'profile') return !!state.lastProfileUpdate && daysSince(state.lastProfileUpdate) < 180;
    return !!state.doneTasks[id];
  }
  function renderGrowth() {
    var info = levelInfo(state.points);
    var rank = rankInfo();
    var c = currentCustomer();
    var tierIndex = RETAIL_TIERS.map(function (t) { return t.key; }).indexOf(c.retail.tierKey);
    var goldIndex = RETAIL_TIERS.map(function (t) { return t.key; }).indexOf('gold');
    $('#growthLevel').textContent = info.name;
    $('#growthPoints').textContent = '成长值 ' + state.points + ' / ' + info.nextMin;
    $('#growthNext').textContent = info.need > 0 ? '再获 ' + info.need + ' 成长值升级' + info.next : '已达到最高等级';
    $('#ringText').textContent = Math.round(info.progress * 100) + '%';
    $('#ringFg').style.strokeDashoffset = String(314 * (1 - info.progress));
    $('#rankPercent').textContent = rank.pct + '%';
    $('#rankDesc').textContent = '您的积分击败了全行 ' + rank.pct + '% 的个人贷款客户';
    $('#rankTopPct').textContent = '前 ' + (100 - rank.pct) + '%';
    $('#rankBar').style.width = rank.pct + '%';
    $('#rankPosition').textContent = '当前排名 ' + num(rank.position) + ' / ' + num(rank.total);
    $('#pauseBanner').innerHTML = isPaused()
      ? '<div class="pause-banner"><span class="pause-ico"><svg class="icon"><use href="#i-alert"></use></svg></span><div><b>成长权益已暂停</b><small>因个人贷款逾期 ' + c.overdueDays + ' 天，积分权益暂停。请及时还款，暂停期间不累计成长值。</small></div><button class="btn btn-primary btn-sm" data-action="reply-repay">提醒客户还款</button></div>'
      : '';
    $('#settledNote').innerHTML = isSettled()
      ? '<div class="settled-note"><svg class="icon"><use href="#i-info"></use></svg><div><b>结清客户成长规则</b><small>贷款已结清，自然还款类积分（大头）不再产生；签到、推荐好友、完善资料与了解产品等任务仍可继续累积成长值。</small></div></div>'
      : (isNew() ? '<div class="settled-note"><svg class="icon"><use href="#i-info"></use></svg><div><b>新客成长规则</b><small>从了解个人贷款产品开始，完成签到、测算与推荐任务即可累积成长值。</small></div></div>' : '');
    $('#taskList').innerHTML = tasks().map(function (t) {
      var done = isTaskDone(t.id);
      var blocked = isPaused() || (isSettled() && t.repayTask) || (isNew() && t.repayTask);
      var btn = done ? '<span class="status-pill">已完成</span>'
        : (blocked ? '<span class="status-pill settled">' + (isSettled() ? '结清不适用' : (isPaused() ? '权益暂停' : '暂无贷款')) + '</span>'
          : '<button class="btn btn-primary" data-task="' + t.id + '" ' + (t.nav ? 'data-task-nav="' + t.nav + '"' : '') + '>' + t.action + '</button>');
      return '<div class="task-row ' + (done || blocked ? 'done' : '') + '"><span class="task-ico"><svg class="icon"><use href="#' + t.icon + '"></use></svg></span><div><b>' + t.title + '</b><small>' + t.desc + '</small></div><span class="task-points">+' + t.points + '</span>' + btn + '</div>';
    }).join('');
    var benefits = [
      { icon: 'i-card', name: '专属利率优惠', desc: '金卡及以上可享消费类与经营类贷款优惠' },
      { icon: 'i-clock', name: '优先审批通道', desc: '申请资料优先处理' },
      { icon: 'i-phone', name: '一对一客户经理', desc: '饶经理在线答疑' },
      { icon: 'i-gift', name: '成长积分礼遇', desc: '积分可兑换专属权益' }
    ];
    $('#benefitGrid').innerHTML = benefits.map(function (b) { return '<div class="benefit"><svg class="icon"><use href="#' + b.icon + '"></use></svg><b>' + b.name + '</b><small>' + b.desc + '</small></div>'; }).join('');
    var badges = [
      { icon: '🌱', name: '新芽初生', ok: true }, { icon: '📅', name: '守约达人', ok: !isOverdue() && state.points >= 100 },
      { icon: '🤝', name: '推荐先锋', ok: state.refCount >= 3 }, { icon: '🏠', name: '安居伙伴', ok: !isNew() },
      { icon: '⚡', name: '闪贷体验', ok: !!state.doneTasks.flash }, { icon: '🧾', name: '征信明白人', ok: !!state.doneTasks.credit },
      { icon: '💎', name: '白金客户', ok: state.points >= 600 }, { icon: '👑', name: '钻石客户', ok: state.points >= 1000 },
      { icon: '🏅', name: c.retail.tierName + '勋章', ok: tierIndex >= goldIndex }
    ];
    $('#badgeGrid').innerHTML = badges.map(function (b) { return '<div class="badge ' + (b.ok ? '' : 'locked') + '"><i>' + (b.ok ? b.icon : '?') + '</i><small>' + b.name + '</small></div>'; }).join('');
    $('#growthLog').innerHTML = state.log.slice(0, 8).map(function (x) { return '<div class="log-item"><i class="log-dot"></i><div><small>' + x.date + '</small><b>' + x.text + '</b></div></div>'; }).join('');
  }

  /* ---------- 推荐 ---------- */
  function renderReferral() {
    $('#refCode').textContent = 'XIN-8823';
    var ref = state.refCount;
    $('#refSteps').innerHTML = ['填写推荐信息', '好友成功申请', '双方获得权益'].map(function (s, i) { return '<div class="ref-step"><span>' + (i + 1) + '</span><small>' + s + '</small></div>'; }).join('');
    var rewards = [{ n: 1, t: '+50 成长值' }, { n: 3, t: '+150 成长值' }, { n: 5, t: '专属权益券' }];
    $('#refProgress').innerHTML = '<h3>推荐进度：已成功邀请 ' + ref + ' 位好友</h3><p>完成阶梯目标，解锁更多成长礼遇</p><div class="reward-row">' + rewards.map(function (r) { return '<div class="' + (ref >= r.n ? 'reached' : '') + '">邀请 ' + r.n + ' 人<b>' + r.t + '</b></div>'; }).join('') + '</div>';
    var logs = [];
    for (var i = 0; i < Math.min(ref, 5); i++) {
      logs.push({ t: iso(addDays(today, -(i * 9 + 2))), b: '好友申请成功', p: '尾号 ' + (3300 + i * 117) + ' 客户通过专属推荐码申请个人贷款，成长值 +50。' });
    }
    $('#refLog').innerHTML = logs.map(function (x) { return '<div class="log-item"><i class="log-dot"></i><div><small>' + x.t + '</small><b>' + x.b + '</b><p>' + x.p + '</p></div></div>'; }).join('');
  }

  /* ---------- 示例客户 ---------- */
  function renderCustomers() {
    $('#customerList').innerHTML = CUSTOMERS.map(function (c) {
      var active = c.id === state.activeCustomer;
      var meta = c.scene === 'new' ? '全新客户 · 待了解产品' : (c.scene === 'settled' ? '已结清 ' + c.settledDays + ' 天' : (c.dueIn < 0 ? '逾期 ' + c.overdueDays + ' 天' : '距还款日 ' + c.dueIn + ' 天'));
      return '<button class="customer-card ' + (active ? 'active' : '') + '" data-customer="' + c.id + '">' +
        '<span class="customer-head"><span class="customer-avatar">' + c.avatar + '</span><span><b>' + c.name + '</b><small>' + c.label + '</small></span><span class="status-pill ' + (c.tagClass === 'danger' ? 'overdue' : '') + '">' + (active ? '当前客户' : '切换') + '</span></span>' +
        '<span class="customer-desc">' + c.desc + '</span>' +
        '<span class="customer-meta"><span>成长值 ' + c.points + '</span><span>击败 ' + c.rank + '% 客户</span><span>' + meta + '</span></span>' +
        '</button>';
    }).join('');
  }

  /* ---------- 授信额度 / 兴闪贷 ---------- */
  function lineCfg() {
    if (state.lineType === 'business') return { limit: 500000, used: 120000, rate: 5.6, name: '经营类贷款授信额度' };
    return { limit: 200000, used: 35000, rate: 4.35, name: '消费类贷款授信额度' };
  }
  function renderCreditLine() {
    var cfg = lineCfg();
    $$('#lineType button').forEach(function (b) { b.classList.toggle('active', b.dataset.type === state.lineType); });
    $('#creditLineHero').innerHTML = '<span class="hero-eyebrow">循环授信 · 随借随还</span><h3>' + cfg.name + '</h3>' +
      '<div class="renew-amount"><small>总授信额度</small><b>' + money(cfg.limit) + '</b></div>' +
      '<div class="renew-tags"><span>已用 ' + money(cfg.used) + '</span><span>可用 ' + money(cfg.limit - cfg.used) + '</span><span>年利率 ' + cfg.rate + '% 起</span></div>' +
      '<p class="line-note">个人住房贷款为单笔支用，不设循环授信额度。</p>';
    var draw = Number($('#drawRange').value || 0);
    $('#drawVal').textContent = draw + ' 万';
    var pay = buildSchedule(draw * 10000, cfg.rate, 3, 'equal')[0].payment;
    $('#drawResult').innerHTML = '拟支用 <b>' + money(draw * 10000) + '</b>，按 3 年期测算每月还款约 <b>' + money(pay) + '</b>。实际以审批为准。';
    $('#drawStatus').innerHTML = state.drawApplied ? '<div class="success-panel"><i><svg class="icon"><use href="#i-check"></use></svg></i><h3>支用意向已提交</h3><p>客户经理将与您联系确认用款安排</p></div>' : '';
  }
  function renderBizFlash() {
    var turnover = Number($('#turnoverRange').value || 0);
    var limit = Math.round(turnover * 1.6) * 10000;
    $('#turnoverVal').textContent = turnover + ' 万';
    $('#bizPreLimit').textContent = '¥' + num(limit);
    $('#bizEstimate').innerHTML = '按当前演示收单流水测算，预估经营额度 <b>¥' + num(limit) + '</b>，参考年利率 5.6% 起。实际额度以审批结果为准。';
    $('#bizStatus').innerHTML = state.bizApplied ? '<div class="success-panel"><i><svg class="icon"><use href="#i-check"></use></svg></i><h3>经营兴闪贷意向已提交</h3><p>客户经理将在 1 个工作日内与您联系</p></div>' : '';
  }
  function renderCredit() {
    var c = currentCustomer();
    var overdue = isOverdue();
    $('#creditScore').textContent = overdue ? '642' : (isNew() ? '—' : '782');
    $('#creditOverdue').textContent = overdue ? '1' : '0';
    $('#creditDate').textContent = iso(addDays(today, -7));
    var score = Number($('#creditScore').textContent) || 782;
    $('#gaugeFg').style.strokeDashoffset = String(251 * (1 - score / 850));
  }
  function flashLimit() {
    var income = Number($('#incomeRange').value);
    var score = Number($('#scoreRange').value);
    return Math.round((income * 8 + (score - 550) * 260) / 1000) * 1000;
  }
  function renderFlash() {
    var income = Number($('#incomeRange').value);
    var score = Number($('#scoreRange').value);
    var limit = flashLimit();
    $('#incomeVal').textContent = num(income);
    $('#scoreVal').textContent = score;
    $('#flashPreLimit').textContent = '¥' + num(limit);
    $('#flashEstimate').innerHTML = '根据您填写的信息，预估个人信用贷款额度 <b>¥' + num(limit) + '</b>，参考日利率 0.02% 起。实际额度与利率以审批结果为准。';
    $('#whitelistCard').innerHTML = '<div class="whitelist-top"><b>消费兴闪贷白名单申请</b><span class="status-pill ' + (state.whitelistApplied ? '' : 'settled') + '">' + (state.whitelistApplied ? '已申请' : '可申请') + '</span></div><p>代发工资客户与按揭客户当前无逾期，可申请白名单，享专属额度与利率。</p>' + (state.whitelistApplied ? '' : '<button class="btn btn-primary btn-sm" data-action="whitelist-apply">申请白名单</button>');
    $$('#flashTerms button').forEach(function (b) { b.classList.toggle('active', Number(b.dataset.term) === state.flashTerm); });
    $('#flashSteps').innerHTML = ['额度测算', '在线申请', '智能审批', '资金到账'].map(function (s, i) { return '<div class="ref-step"><span>' + (i + 1) + '</span><small>' + s + '</small></div>'; }).join('');
    var last = state.applications.filter(function (a) { return a.type === 'flash'; })[0];
    $('#flashStatus').innerHTML = last ? '<div class="success-panel"><i><svg class="icon"><use href="#i-check"></use></svg></i><h3>兴闪贷申请已受理</h3><p>申请编号 <b>' + last.no + '</b><br>审批结果将通过短信与消息中心通知您</p></div>' : '';
  }

  /* ---------- 消息 / 申请 / 我的 ---------- */
  function renderMessages() {
    $('#msgDot').classList.add('hidden');
    $('#messageList').innerHTML = state.messages.map(function (m) {
      return '<div class="msg-card ' + (m.unread ? 'unread' : '') + '"><b>' + m.title + '</b><p>' + m.text + '</p><span class="msg-time">' + m.time + '</span></div>';
    }).join('');
  }
  function renderApplications() {
    $('#applicationList').innerHTML = state.applications.length ? state.applications.map(function (a) {
      return '<div class="app-card"><span class="status-pill">受理中</span><b>' + a.name + '</b><p>申请编号：' + a.no + '<br>申请金额：' + a.amount + '<br>提交时间：' + a.date + '</p></div>';
    }).join('') : '<div class="card" style="padding:26px;text-align:center;color:#8a99ae;font-size:12px">暂无申请记录，可在授信额度、装修贷款或兴闪贷页面提交意向。</div>';
  }
  function renderProfile() {
    var c = currentCustomer();
    var info = levelInfo(state.points);
    $('#profileAvatar').textContent = c.avatar;
    $('#profileName').textContent = c.name;
    $('#profileLevel').textContent = info.name;
    $('#profileDays').textContent = isNew() ? 0 : daysSince(state.loanStart);
    $('#profilePoints').textContent = state.points;
    $('#profileRefs').textContent = state.refCount;
  }
  function renderPage(page) {
    switch (page) {
      case 'home': renderHome(); break;
      case 'loans': renderLoans(); break;
      case 'loanDetail': renderLoanDetail(); break;
      case 'repay': renderRepay(); break;
      case 'calc': renderCalc(); break;
      case 'subsidy': renderSubsidy(); break;
      case 'houseCalendar': renderHouseCalendar(); break;
      case 'decorLoan': renderDecorLoan(); break;
      case 'growth': renderGrowth(); break;
      case 'referral': renderReferral(); break;
      case 'creditLine': renderCreditLine(); break;
      case 'bizFlash': renderBizFlash(); break;
      case 'credit': renderCredit(); break;
      case 'flash': renderFlash(); break;
      case 'customers': renderCustomers(); break;
      case 'messages': renderMessages(); break;
      case 'applications': renderApplications(); break;
      case 'profile': renderProfile(); break;
    }
  }

  /* ---------- 事件 ---------- */
  document.addEventListener('click', function (e) {
    var nav = e.target.closest('[data-nav]');
    if (nav) { handleNav(nav.dataset.nav); return; }
    if (e.target.closest('#backBtn')) { goBack(); return; }
    if (e.target.closest('#msgBtn')) { handleNav('messages'); return; }
    if (e.target.closest('#sheetClose')) { closeSheet(); return; }
    if (e.target.id === 'sheetOverlay') { closeSheet(); return; }

    var cust = e.target.closest('[data-customer]');
    if (cust) {
      switchCustomer(cust.dataset.customer);
      navigate('home', { root: true });
      toast('已切换至' + currentCustomer().name + '的演示场景');
      return;
    }
    var loan = e.target.closest('[data-loan-id]');
    if (loan) { params.loanId = loan.dataset.loanId; navigate('loanDetail'); return; }

    var action = e.target.closest('[data-action]');
    if (action && action.dataset.action === 'call-manager') {
      openSheet('联系专属客户经理', '<div class="notice-box"><p>' + MANAGER.name + ' · ' + MANAGER.org + '</p><p>电话：<a href="tel:' + MANAGER.phone + '">' + MANAGER.phone + '</a></p><a class="btn btn-primary block" href="' + WECOM + '" target="_blank" rel="noopener">企微咨询' + MANAGER.name + '</a></div>');
      return;
    }
    if (action && action.dataset.action === 'reply-repay') {
      openSheet('发送还款提醒', '<div class="notice-box"><p><b>提醒文案：</b>您好，您的个人贷款还款日为 ' + dateText(addDays(today, Math.max(0, currentCustomer().dueIn))) + '，本期应还约 ' + money(mortgageMonthly) + '。请及时还款，避免影响信用记录。</p><button class="btn btn-primary block" id="confirmReply">发送提醒（演示）</button></div>');
      return;
    }
    if (e.target.closest('#confirmReply')) { closeSheet(); replyReminder(); return; }

    var taskBtn = e.target.closest('[data-task]');
    if (taskBtn) {
      var id = taskBtn.dataset.task;
      var task = tasks().filter(function (t) { return t.id === id; })[0];
      if (isPaused()) { toast('积分权益暂停中，暂不累计成长值'); return; }
      if (task && task.repayTask && (isSettled() || isNew())) { toast('该类还款积分仅适用于存续客户'); return; }
      if (task && task.nav) {
        if (id === 'viewPlan' || id === 'flash') { state.doneTasks[id] = true; addPoints(task.points, '完成「' + task.title + '」'); }
        handleNav(task.nav);
        return;
      }
      if (id === 'checkin') { state.lastCheckin = iso(today); addPoints(task.points, '完成「每日签到」'); }
      else if (id === 'profile') { state.lastProfileUpdate = iso(today); addPoints(task.points, '完成「半年信息维护」'); }
      else { state.doneTasks[id] = true; addPoints(task.points, '完成「' + task.title + '」'); }
      renderGrowth(); toast('获得 ' + task.points + ' 成长值');
      return;
    }

    var houseBtn = e.target.closest('#houseType button');
    if (houseBtn) { state.houseType = houseBtn.dataset.type; save(); renderHouseCalendar(); return; }
    var decorTermBtn = e.target.closest('#decorTerms button');
    if (decorTermBtn) { state.decorTerm = Number(decorTermBtn.dataset.term); save(); renderDecorLoan(); return; }
    var subTypeBtn = e.target.closest('#subsidyType button');
    if (subTypeBtn) { subType = subTypeBtn.dataset.type; syncSubInputs(); return; }
    var presetBtn = e.target.closest('#subsidyPresets button');
    if (presetBtn) {
      var p = SUBSIDY_PRESETS[subType][Number(presetBtn.dataset.preset)];
      var cfg = subCfg[subType];
      cfg.preset = Number(presetBtn.dataset.preset); cfg.ratio = p.ratio; cfg.term = p.term;
      syncSubInputs(); return;
    }
    var subYearBtn = e.target.closest('#subYears button');
    if (subYearBtn) { subCfg[subType].years = Number(subYearBtn.dataset.years); renderSubsidy(); return; }
    var subTermBtn = e.target.closest('#subTerm button');
    if (subTermBtn) { subCfg[subType].term = Number(subTermBtn.dataset.term); renderSubsidy(); return; }

    if (e.target.closest('#copyCode')) { copyText('XIN-8823'); return; }
    if (e.target.closest('#copyLink')) { copyText(location.href.split('#')[0] + '?ref=XIN-8823'); return; }
    if (e.target.closest('#copyScript')) { copyText($('#refScript').textContent.trim()); return; }
    if (e.target.closest('#simulateInvite')) { state.refCount += 1; addPoints(50, '成功推荐好友'); renderReferral(); toast('模拟邀请成功，成长值 +50'); return; }
    if (e.target.closest('#viewCreditReport')) {
      state.doneTasks.credit = true; save();
      openSheet('简版信用报告（演示）', '<div class="notice-box"><p><b>信用评分：</b>' + (isOverdue() ? '642' : '782') + '</p><p><b>信贷记录：</b>个人住房贷款存续 1 笔，消费贷款已结清 1 笔，' + (isOverdue() ? '当前逾期 ' + currentCustomer().overdueDays + ' 天' : '无逾期') + '。</p><p><b>查询记录：</b>近半年机构查询 2 次。</p><p><b>说明：</b>本页面为功能演示，数据不代表真实征信报告。</p></div>');
      addPoints(10, '查看信用报告'); return;
    }
    if (e.target.closest('#calcPlanBtn')) {
      var rows = calcRows();
      var body = '<div class="table-wrap"><table class="plan-table"><thead><tr><th>期数</th><th>月供</th><th>本金</th><th>利息</th><th>剩余本金</th></tr></thead><tbody>' +
        rows.slice(0, 12).map(function (r) { return '<tr><td>' + r.period + '</td><td>' + money(r.payment) + '</td><td>' + money(r.principal) + '</td><td>' + money(r.interest) + '</td><td>' + money(r.balance) + '</td></tr>'; }).join('') +
        '</tbody></table></div><p style="font-size:11px;color:#7b8aa5;margin-top:10px">仅展示前 12 期，共 ' + rows.length + ' 期。</p>';
      openSheet('试算还款计划', body); return;
    }
    if (e.target.closest('#whitelist-apply') || e.target.closest('[data-action="whitelist-apply"]')) {
      state.whitelistApplied = true;
      state.log.unshift({ date: iso(today), text: '已提交消费兴闪贷白名单申请' });
      save(); renderPage(current); toast('白名单申请已提交'); return;
    }
    if (e.target.closest('#lineType button')) { state.lineType = e.target.closest('#lineType button').dataset.type; save(); renderCreditLine(); return; }
    if (e.target.closest('#drawSubmit')) {
      state.drawApplied = true;
      state.applications.unshift({ type: 'draw', name: state.lineType === 'business' ? '经营类贷款支用' : '消费类贷款支用', no: 'ZY' + iso(today).replace(/-/g, '') + String(Math.floor(Math.random() * 9000) + 1000), amount: wan(Number($('#drawRange').value || 0)), date: iso(today) });
      save(); renderCreditLine(); toast('支用意向已提交'); return;
    }
    if (e.target.closest('#bizSubmit')) {
      state.bizApplied = true;
      state.applications.unshift({ type: 'biz', name: '经营兴闪贷', no: 'JY' + iso(today).replace(/-/g, '') + String(Math.floor(Math.random() * 9000) + 1000), amount: '¥' + num(Math.round(Number($('#turnoverRange').value || 0) * 1.6) * 10000), date: iso(today) });
      save(); renderBizFlash(); toast('经营兴闪贷意向已提交'); return;
    }
    if (e.target.closest('#decorSubmit')) {
      var dno = 'ZX' + iso(today).replace(/-/g, '') + String(Math.floor(Math.random() * 9000) + 1000);
      state.applications.unshift({ type: 'decor', name: '个人住房装修贷款', no: dno, amount: wan(Number($('#decorBudget').value || 0)), date: iso(today) });
      save(); renderDecorLoan(); toast('装修贷款意向已提交'); return;
    }
    if (e.target.closest('#flashSubmit')) {
      var famount = Number($('#flashAmount').value || 0);
      var limit = flashLimit();
      if (famount < 1000 || famount > limit) { toast('申请金额需在 1,000 - ' + num(limit) + ' 元之间'); return; }
      var fno = 'XD' + iso(today).replace(/-/g, '') + String(Math.floor(Math.random() * 9000) + 1000);
      state.applications.unshift({ type: 'flash', name: '兴闪贷', no: fno, amount: money(famount), date: iso(today) });
      save(); renderFlash(); toast('兴闪贷申请已受理'); return;
    }
    if (e.target.closest('#clearData')) {
      openSheet('重置演示数据', '<div class="notice-box"><p>将清除本机保存的成长值、提醒偏好、推荐记录与申请记录，并恢复初始演示状态。</p><button class="btn btn-primary block" id="confirmReset">确认重置</button></div>'); return;
    }
    if (e.target.closest('#confirmReset')) { localStorage.removeItem(KEY); location.reload(); return; }
  });

  $$('#loanFilter button').forEach(function (b) { b.addEventListener('click', function () { state.loanFilter = b.dataset.filter; save(); renderLoans(); }); });
  $$('#repayLoanPicker button').forEach(function (b) { b.addEventListener('click', function () { state.repayLoan = b.dataset.loan; state.repayVisible = 10; save(); renderRepay(); }); });
  $('#repayMore').addEventListener('click', function () { state.repayVisible += 10; save(); renderRepay(); });
  $$('#calcMethod button').forEach(function (b) { b.addEventListener('click', function () { state.calcMethod = b.dataset.method; save(); renderCalc(); }); });
  $$('#calcYears button').forEach(function (b) { b.addEventListener('click', function () { state.calcYears = Number(b.dataset.years); save(); renderCalc(); }); });
  $$('#prepayMode button').forEach(function (b) { b.addEventListener('click', function () { state.prepayMode = b.dataset.mode; save(); renderCalc(); }); });
  ['#calcAmount', '#calcRate', '#prepayAmount'].forEach(function (id) { $(id).addEventListener('input', renderCalc); });
  $('#calcAmountRange').addEventListener('input', function () { $('#calcAmount').value = this.value; renderCalc(); });
  $('#calcAmount').addEventListener('input', function () { $('#calcAmountRange').value = Math.min(500, Math.max(1, Number(this.value) || 1)); });
  ['#subAmount', '#subRate', '#subRatio'].forEach(function (id) {
    $(id).addEventListener('input', function () {
      var cfg = subCfg[subType];
      cfg.amount = Number($('#subAmount').value || 0);
      cfg.rate = Number($('#subRate').value || 0);
      cfg.ratio = Number($('#subRatio').value || 0);
      renderSubsidy();
    });
  });
  $('#decorBudget').addEventListener('input', renderDecorLoan);
  $('#drawRange').addEventListener('input', renderCreditLine);
  $('#turnoverRange').addEventListener('input', renderBizFlash);
  ['#incomeRange', '#scoreRange'].forEach(function (id) { $(id).addEventListener('input', renderFlash); });
  $$('#flashTerms button').forEach(function (b) { b.addEventListener('click', function () { state.flashTerm = Number(b.dataset.term); save(); renderFlash(); }); });

  syncSubInputs();
  renderHome();
})();
