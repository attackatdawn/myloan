# MyLoan

个人贷款移动端交互演示，用静态 HTML、CSS、JavaScript 实现。所有账单、客户和回单都是模拟数据。

- `index.html`、`app.js`、`styles.css` 提供原有客户关怀页面和手机还款演示入口。
- `levels.js` 定义主站和手机版共用的零售客户层级、成长权益层级。
- `mobile/index.html` 进入手机版。`mobile/app.js` 负责首页、日历、计划和导航，`mobile/cases.js` 负责客户切换、权益与当日还款。
- `mobile/model.js` 生成账单、变更还款状态，`mobile/calc.js` 提供试算，`tests/` 存放 Node.js 测试。
- `mobile/prepay.js`、`mobile/prepay.css` 实现提前还款的合同选择、两种部分还款方案对比、整笔结清、金额核对和模拟回单。
