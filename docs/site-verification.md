# FinPilot 金融站点真实访问验证

验证时间：2026-12-25（UTC）。所有条目均为真实请求结果，未使用 mock 数据冒充站点返回。

## 两层网络环境说明

1. **平台网页抓取通道（`fetch_page`）**：可到达国内主流财经站点与部分海外站点，下表「平台抓取」列记录了实测结果与实际读到的内容。
2. **应用内 Chromium 浏览器 / 沙箱直连**：沙箱出站白名单仅允许 `github.com`、`codeload.github.com`、`api.github.com`、`registry.npmjs.org`、`pypi.org`、`files.pythonhosted.org`。对东财、巨潮、搜狐等财经域名的直连全部被拦截（`curl` 返回 `000` / 连接失败），因此 **应用内 Playwright 浏览器端到端抓取未能在本环境验证**，需在有外网权限的部署环境中复测。可运行 `node tests/site-access.mjs` 复现当前运行时的真实探测结果。

## 已实测可达（附来源 URL 与实测读数）

| 站点 | 来源 URL | 实测结果（摘录） |
| --- | --- | --- |
| 东方财富首页 | https://www.eastmoney.com/ | 成功取得门户正文与导航链接；页面标题「东方财富网：财经门户…」，可见热门搜索与「股价 18.09元 市值2862亿」等实时入口。 |
| 东方财富资讯精华 | https://finance.eastmoney.com/a/cywjh.html | 成功读取 2026-12-25 快讯列表，如「潘功胜与吴清举行会谈 讨论进一步优化中央汇金公司类“平准基金”功能」（https://finance.eastmoney.com/a/202612253963707151.html）、「证券板块盘中迅速拉升 中银证券涨停」（https://finance.eastmoney.com/a/202612253964189668.html）。 |
| 东方财富站内搜索 | https://so.eastmoney.com/web/s?keyword=%E5%AE%81%E5%BE%B7%E6%97%B6%E4%BB%A3%E5%85%AC%E5%91%8A | 成功返回「宁德时代公告」检索结果，如「宁德时代最新披露」（https://finance.eastmoney.com/a/202612233962569769.html，提到 300750.SZ 股价 209.72 元）、「完成注销121445份股票期权」（https://finance.eastmoney.com/a/202612233962502760.html）。 |
| 巨潮资讯首页 | https://www.cninfo.com.cn/ | 成功读取最新公告表，含 2026-12-25 条目，例如「002416 爱施德 关于涉及诉讼的公告」（https://www.cninfo.com.cn/new/disclosure/detail?stockCode=002416&orgId=9900012689&announcementId=1225744990&announcementTime=2026-12-25）、「601319 中国人保 关于向特定对象发行A股股票发行情况的提示性公告」。 |
| 搜狐证券个股历史行情 | https://q.stock.sohu.com/cn/600519/lshq.shtml | 成功读取「日期/开盘/收盘/涨跌额/涨跌幅/最低/最高」表格；2026-12-24 收盘 1526.75，涨跌幅 -0.59%（与 `agent.ts` 按表头定位校验的行情表结构一致）。 |
| 搜狐证券指数历史行情 | https://q.stock.sohu.com/zs/000001/lshq.shtml | 成功读取上证指数历史行情表；2026-12-24 收盘 3583.72，涨跌幅 +0.14%。 |
| 同花顺 | https://www.10jqka.com.cn/ | 成功读取首页快讯与量能数据（今日实时成交额 3032.17 亿，预测全天 1.25 万亿）。 |
| 财联社电报 | https://www.cls.cn/telegraph | 成功读取实时电报，如「证券板块表现活跃 中银证券触及涨停」（https://www.cls.cn/detail/2572465）。 |
| TradingView（NVDA） | https://www.tradingview.com/symbols/NASDAQ-NVDA/ | 成功读取报价与关键统计：141.83 USD，+1.02（+0.72%），市值 3.40T USD，P/E 15.13。 |
| 雪球 | https://www.xueqiu.com/ | 成功读取首页公开内容（道琼斯 +0.86%、纳斯达克 +0.63% 等）；更多内容提示「登录即可查看更多内容」。 |

## 未验证 / 受限项

- **应用内 Chromium 自主探索全链路**：已修复 `assets/sc.ttf` 缺失导致的 ENOENT（字体缺失时跳过拷贝、回退系统字体），实测内置 Chromium **可成功启动**；但东财、巨潮、搜狐、同花顺、财联社、TradingView、雪球、Gemini 以及 `https://example.com` 在沙箱直连下均被出站白名单拦截（实测 `/api/browser` 返回真实原因 `page.goto: net::ERR_CONNECTION_CLOSED`，而非误导性的“网页访问失败”）。因此浏览器点击、站内搜索、滚动加载与边探索边索引的端到端执行 **未在本环境验证**，未以 mock 冒充实测。
- **巨潮公告详情页**：https://www.cninfo.com.cn/new/disclosure/detail?stockCode=002416&orgId=9900012689&announcementId=1225744990&announcementTime=2026-12-25 返回 HTTP 500（需登录态或 Cookie），未验证正文；巨潮首页公告列表已验证。
- **Gemini Web Agent**：https://gemini.google.com/app 可达但仅返回 Sign in 页面，未登录状态下无法验证「输入外部 Agent 提问」链路。
- **Bing 通用搜索**：https://www.bing.com/search?q=%E8%B4%B5%E5%B7%9E%E8%8C%85%E5%8F%B0 返回结果与查询无关（YouTube 页面），不作为金融数据源采信。
- **PDF 公告解析**：本环境未能下载真实披露 PDF，PDF 解析路径未做真实文件验证。
- **PostgreSQL 模式**：本环境未提供 `DATABASE_URL`，有数据库时的行为沿用原 Drizzle 查询逻辑（未在本环境实测连接）。
