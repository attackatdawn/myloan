# MyLoan

[手机还款演示](https://attackatdawn.github.io/myloan/mobile/) · [客户关怀首页](https://attackatdawn.github.io/myloan/)

默认林女士今天到期，点「立即还款」可核对本息、确认模拟还款、查看回单。点首页姓名切换到许先生，可体验余额不足、补足差额和单独确认。还款后可从「我的」重新体验，也可刷新重置。演示不连接银行，不发生真实扣款。

## 本地运行

使用 Python 3.12 和 Node.js 22。无需安装第三方依赖或配置环境变量。

```sh
git clone https://github.com/attackatdawn/myloan.git
cd myloan
python -m http.server 5173 --bind 127.0.0.1
```

打开 [手机版](http://127.0.0.1:5173/mobile/) 或 [首页](http://127.0.0.1:5173/)。在项目目录另开终端执行测试。

```sh
node --test tests/*.test.js
git diff --check
```

## 发布

纯静态页面，无构建步骤。在完成仓库检查和提交后，`git push origin main` 触发 GitHub Pages 从主分支根目录发布。核对部署结果并访问上方两个入口。只允许使用模拟数据，静态资源及代码可公开读取。
