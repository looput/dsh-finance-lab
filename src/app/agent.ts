export type Site = { name: string; url: string; agent?: boolean };
export const sites: Site[] = [
  "东方财富",
  "同花顺",
  "巨潮资讯",
  "TradingView",
  "雪球",
  "Gemini",
].map((name, i) => ({
  name,
  url: [
    "https://www.eastmoney.com",
    "https://www.10jqka.com.cn",
    "https://www.cninfo.com.cn",
    "https://www.tradingview.com",
    "https://xueqiu.com",
    "https://gemini.google.com/app",
  ][i],
  agent: i === 5,
}));
export type View = {
  url: string;
  title: string;
  image: string;
  tabs: string[];
  active: number;
  text: string;
  links: string[][];
  rows: string[][];
  search: boolean;
};
export const indices = ["上证指数", "深证成指", "创业板指"];
export const ids = ["000001", "399001", "399006"];
const codes: Record<string, string> = {
  贵州茅台: "600519",
  茅台: "600519",
  宁德时代: "300750",
  比亚迪: "002594",
  招商银行: "600036",
  中国平安: "601318",
  五粮液: "000858",
  中芯国际: "688981",
  紫金矿业: "601899",
  隆基绿能: "601012",
  中信证券: "600030",
  英伟达: "NVDA",
  苹果: "AAPL",
  特斯拉: "TSLA",
  微软: "MSFT",
  亚马逊: "AMZN",
  谷歌: "GOOGL",
  腾讯: "700",
  阿里巴巴: "9988",
};
export function symbols(q: string) {
  return [
    ...new Set(
      [...q.matchAll(/\d{6}|\b[A-Z]{2,5}\b/g)]
        .map((m) => m[0])
        .filter((x) => !["PDF", "ETF", "AI"].includes(x))
        .concat(
          Object.keys(codes)
            .filter((n) => q.includes(n))
            .map((n) => codes[n]),
        ),
    ),
  ].slice(0, 4);
}
export const address = (s: string) =>
  /^https?:\/\//i.test(s)
    ? s
    : /^[\w-]+(\.[\w-]+)+(\/.*)?$/.test(s)
      ? "https://" + s
      : "https://www.bing.com/search?q=" + encodeURIComponent(s);
export function plan(q: string, all: Site[], current?: View) {
  const raw = q.match(/https?:\/\/[^\s，。；]+/g) || [];
  const chosen = all.filter((s) =>
    q.toLowerCase().includes(s.name.toLowerCase()),
  );
  const syms = symbols(q);
  const idx = indices
    .map((n, i) => (q.includes(n) ? ids[i] : ""))
    .filter(Boolean);
  const currentOnly = !!current && /当前|本页|该页|这个页面/.test(q);
  const news = /快讯|新闻|要闻|资讯|热点/.test(q);
  const doc = /公告|财报|季报|年报|研报|披露|PDF/i.test(q);
  const intent = chosen.some((s) => s.agent)
    ? "外部 Agent"
    : doc
      ? "文档检索"
      : news
        ? "财经资讯"
        : /对比|比较/.test(q)
          ? "对比分析"
          : /股价|走势|行情|交易日|涨跌/.test(q) || syms.length || idx.length
            ? "行情分析"
            : "网页研究";
  const term = q
    .replace(
      /请|帮我|分析|查找|在|搜索|查询|获取|一下|打开|整理|最近|最新|当前|的|从|通过|总结|提取|网页|[，。]/g,
      "",
    )
    .replace(/https?:\/\/\S+/g, "")
    .trim();
  const query =
    chosen.reduce((s, a) => s.replace(a.name, ""), term).trim() || q;
  const direct = syms.map((c) =>
    /^\d{6}$/.test(c)
      ? `https://q.stock.sohu.com/cn/${c}/lshq.shtml`
      : `https://www.tradingview.com/symbols/${/^\d/.test(c) ? "HKEX" : "NASDAQ"}-${c}/`,
  );
  const urls: string[] = currentOnly
    ? [current!.url]
    : raw.length
      ? [...raw]
      : chosen.length
        ? chosen.map((a) => a.url)
        : idx.length
          ? idx.map((c) => `https://q.stock.sohu.com/zs/${c}/lshq.shtml`)
          : doc
            ? [
                sites[2].url,
                `https://so.eastmoney.com/web/s?keyword=${encodeURIComponent(query)}`,
              ]
            : news
              ? [
                  "https://finance.eastmoney.com/a/cywjh.html",
                  "https://www.cls.cn/telegraph",
                ]
              : direct.length
                ? direct
                : /市场|大盘|指数/.test(q)
                  ? [sites[0].url]
                  : [
                      `https://so.eastmoney.com/web/s?keyword=${encodeURIComponent(query)}`,
                      address(query + " 金融"),
                    ];
  const terms = [
    ...new Set([
      ...syms,
      ...Object.keys(codes).filter((n) => q.includes(n)),
      ...indices.filter((n) => q.includes(n)),
      ...(query.match(/[a-zA-Z]{3,}|[\u4e00-\u9fff]{2,}/g) || []),
    ]),
  ];
  const keys = terms
    .flatMap((t) =>
      t.length > 3 && /^[\u4e00-\u9fff]/.test(t)
        ? [
            t,
            ...Array.from({ length: t.length - 1 }, (_, i) =>
              t.slice(i, i + 2),
            ),
          ]
        : [t],
    )
    .slice(0, 50);
  const score = (line: string) =>
    keys.reduce(
      (sum, t) =>
        sum +
        (line.toLowerCase().includes(t.toLowerCase())
          ? Math.min(8, t.length)
          : 0),
      0,
    ) + (doc && /公告|年报|年度报告|\.pdf/i.test(line) ? 2 : 0);
  return {
    intent,
    currentOnly,
    query,
    syms,
    score,
    urls,
    doc,
    news,
    chosen,
    days: Math.min(
      100,
      Number(q.match(/(\d{1,3})\s*(?:个)?(?:交易日|日|天)/)?.[1] || 5),
    ),
    direct,
  };
}
export type Plan = ReturnType<typeof plan>;
export function rank(p: Plan, links: string[][], visited: Set<string>) {
  return links
    .filter(
      ([name, url]) =>
        name.length > 1 &&
        /^https?:/.test(url) &&
        !visited.has(url) &&
        !/注册|登录|购买|开户|下载软件/.test(name),
    )
    .map(([name, url]) => ({ name, url, score: p.score(name + " " + url) }))
    .filter((a) => a.score > 0)
    .sort((a, b) => b.score - a.score);
}
export function extract(p: Plan, v: View) {
  const lines = [
    ...new Set(
      v.text
        .split("\n")
        .map((l) => l.trim())
        .filter(
          (l) =>
            l.length >= 5 &&
            !/biz_|function\s*\(|[{}]|\bvar |document\.|window\./i.test(l) &&
            !/验证码|访问受限|Access denied|captcha/i.test(l),
        ),
    ),
  ];
  if (p.doc && p.syms.length && !p.currentOnly && !/\.pdf/i.test(v.url)) {
    const disclosures = v.rows.filter(
      (r) =>
        p.syms.some((c) => r.some((a) => a.includes(c))) &&
        r.join("").length > 18 &&
        /公告|报告|回购|决议|受理|关于|披露|函/.test(r.join("")),
    );
    if (disclosures.length)
      return disclosures
        .slice(0, 5)
        .map((r) => r.filter(Boolean).join(" · "))
        .join("\n");
    const matched = lines.filter(
      (l) =>
        l.length > 10 &&
        /公告|报告|回购|决议|受理|关于|披露|函/.test(l) &&
        p.syms.some(
          (c) =>
            l.includes(c) ||
            Object.keys(codes).some((n) => codes[n] === c && l.includes(n)),
        ),
    );
    return matched.slice(0, 5).join("\n");
  }
  const prices = v.rows
    .filter(
      (r) =>
        /^\d{4}-\d\d-\d\d$/.test(r[0]) &&
        r[4]?.includes("%") &&
        Number(r[2]) > 0 &&
        Number.isFinite(+r[3]),
    )
    .sort((a, b) => b[0].localeCompare(a[0]))
    .slice(0, p.days);
  if (
    prices.length &&
    (v.rows.some((r) => r[1] === "开盘" && r[2] === "收盘") ||
      /开盘\s+收盘/.test(v.text))
  ) {
    const end = prices[0],
      start = prices.at(-1)!,
      base = +start[2] - Number(start[3]),
      diff = (+end[2] / base - 1) * 100;
    return (
      `${v.title.split(" - ")[0]} · ${prices.length} 个交易日\n${start[0]} 至 ${end[0]}，最新收盘 ${end[2]}，当日 ${end[4]}。相对区间前收盘累计${diff >= 0 ? "上涨" : "下跌"} ${Math.abs(diff).toFixed(2)}%。\n日期　 收盘　 日涨跌幅\n` +
      prices
        .slice(0, 10)
        .map((r) => `${r[0]}  ${r[2]}  ${r[4]}`)
        .join("\n")
    );
  }
  if (p.intent === "外部 Agent")
    return /需要登录|Sign in|登录即可|登录以/i.test(v.text)
      ? "外部应用可能需要登录，请检查浏览器。"
      : "外部页面摘录（请确认是否已生成回答）：\n" +
          lines.slice(-7).join("\n").slice(-1000);
  if (p.currentOnly || /\.pdf(\?|$)/i.test(v.url))
    return (
      lines
        .filter((l) => l.length > 24)
        .sort((a, b) => p.score(b) - p.score(a))
        .slice(0, 6)
        .map((a) => a.slice(0, 200))
        .join("\n") || lines.slice(0, 10).join("\n")
    );
  if (p.news && v.url.includes("cywjh"))
    return v.links
      .filter(([t, u]) => t.length > 10 && /\/a\/\d+\.html/.test(u))
      .slice(0, 6)
      .map(([t]) => "• " + t)
      .join("\n");
  if (/tradingview\.com\/symbols/.test(v.url)) {
    const metrics = v.text.match(
      /(?:1 day|1天|1天内|5 days|5天|1 month|1个月|6 months|6个月|1 year|1年)\s*[+−-]?[\d.,]+%/gi,
    );
    if (metrics?.length)
      return v.title + "\n" + metrics.join(" · ").replace(/\n/g, " ");
  }
  const hits = lines
    .map((l) => ({ l, score: p.score(l) + (p.news && l.length > 16 ? 2 : 0) }))
    .filter((a) => a.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
  return hits.length ? hits.map((a) => a.l.slice(0, 175)).join("\n") : "";
}
export function branch(
  p: Plan,
  v: View,
  links: string[][],
  seen: Set<string>,
  tried: Set<string>,
) {
  const best = rank(p, links, seen)[0];
  const tool = p.chosen.find(
    (s) => s.agent && v.url.startsWith(new URL(s.url).origin),
  );
  if (tool && !tried.has("ask"))
    return { op: "ask", value: p.query, label: "输入外部 Agent 提问" };
  if (
    tool ||
    /登录后继续|人机验证|Access Denied|Just a moment|验证码登录/i.test(v.text)
  )
    return { op: "stop", value: "", label: "检查页面或登录状态" };
  if (
    p.doc &&
    p.syms.length &&
    extract(p, v) &&
    !/(年报|季报|研报|PDF)/i.test(p.query)
  )
    return { op: "stop", value: "", label: "已匹配目标公告" };
  if (
    !p.doc &&
    extract(p, v) &&
    (/交易日/.test(extract(p, v)) ||
      p.news ||
      (v.text.length > 500 && p.syms.some((c) => v.title.includes(c))))
  )
    return { op: "stop", value: "", label: "已定位证据" };
  if (
    best &&
    best.score >= 3 &&
    (!p.doc ||
      !p.syms.length ||
      tried.has("search") ||
      p.syms.some((c) => best.name.includes(c))) &&
    !tried.has("link")
  )
    return {
      op: "link",
      value: best.url,
      label: "跟随索引：" + best.name.slice(0, 32),
    };
  if (v.search && !tried.has("search") && !p.currentOnly && !tried.has("link"))
    return {
      op: "search",
      value: p.syms[0] || p.query,
      label: "站内检索 " + (p.syms[0] || p.query),
    };
  if (!tried.has("scroll"))
    return { op: "scroll", value: "", label: "滚动加载更多内容" };
  return { op: "stop", value: "", label: "结束本页探索" };
}
