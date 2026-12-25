/**
 * Real outbound reachability probe for the financial sites used by FinPilot.
 * Never returns mocked data: each row is the actual result of a network request
 * from the current runtime environment.
 */
const urls = [
  ["东方财富首页", "https://www.eastmoney.com"],
  ["东方财富资讯精华", "https://finance.eastmoney.com/a/cywjh.html"],
  ["东方财富站内搜索", "https://so.eastmoney.com/web/s?keyword=%E5%AE%81%E5%BE%B7%E6%97%B6%E4%BB%A3%E5%85%AC%E5%91%8A"],
  ["巨潮资讯", "https://www.cninfo.com.cn"],
  ["搜狐证券历史行情", "https://q.stock.sohu.com/cn/600519/lshq.shtml"],
  ["同花顺", "https://www.10jqka.com.cn"],
  ["财联社电报", "https://www.cls.cn/telegraph"],
  ["TradingView", "https://www.tradingview.com/symbols/NASDAQ-NVDA/"],
  ["雪球", "https://xueqiu.com"],
  ["Gemini", "https://gemini.google.com/app"],
];

const results = [];
for (const [name, url] of urls) {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(6000),
      headers: { "User-Agent": "Mozilla/5.0 FinPilot-SiteProbe" },
      redirect: "follow",
    });
    results.push({ name, url, status: res.status, verified: res.ok });
  } catch (e) {
    results.push({
      name,
      url,
      status: "unverified",
      verified: false,
      reason: String(e?.cause?.code || e?.name || "blocked"),
    });
  }
}

if (process.argv.includes("--json")) {
  console.log(JSON.stringify(results, null, 2));
} else {
  console.log("FinPilot 金融站点真实访问探测（无 mock）");
  for (const r of results) {
    console.log(
      `${r.verified ? "REACHABLE " : "UNVERIFIED"}  ${String(r.status).padEnd(10)} ${r.name}  ${r.url}`,
    );
  }
}
