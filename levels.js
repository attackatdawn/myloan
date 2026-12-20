// 零售客户经营按当月金融资产（元）分档，下限含本数。「一般核心」是一个层级。
// 一般核心 1 万、白银 5 万、黄金 10 万、白金 100 万、黑金 300 万、钻石 600 万。
// 未满 1 万未配置层级，省略标识。还款卡余额、贷款余额、成长值均不参与评定。
// 此处仅供模拟数据计算。界面只展示层级名称，不展示资产或分档规则。
// 真实接入应由零售客户经营系统返回层级，前端无需接收客户资产明细。
const LoanLevels = (() => {
  const retailTiers = [
    { key: 'core', name: '一般核心', min: 10000 },
    { key: 'silver', name: '白银', min: 50000 },
    { key: 'gold', name: '黄金', min: 100000 },
    { key: 'platinum', name: '白金', min: 1000000 },
    { key: 'blackgold', name: '黑金', min: 3000000 },
    { key: 'diamond', name: '钻石', min: 6000000 },
  ];

  // 成长权益单独按成长值分档，权益内容为演示举例。权益状态不影响基础还款能力。
  const benefitTiers = [
    { name: '启航', min: 0, perk: '还款日提醒' },
    { name: '扬帆', min: 100, perk: '账单回顾' },
    { name: '乘风', min: 300, perk: '专属活动资讯' },
    { name: '远航', min: 600, perk: '优先咨询' },
    { name: '领航', min: 1000, perk: '成长礼遇' },
  ];

  function lookup(tiers, value) {
    if (!Number.isFinite(value) || value < 0) throw new RangeError('分档数据缺失或无效');
    return tiers.findLast((tier) => value >= tier.min) ?? null;
  }

  return {
    retailTiers,
    benefitTiers,
    retailFor: (aum) => lookup(retailTiers, aum),
    benefitFor: (score) => lookup(benefitTiers, score),
  };
})();
if (typeof module !== 'undefined') module.exports = LoanLevels;
