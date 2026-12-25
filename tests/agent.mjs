import assert from "node:assert/strict";
import { plan, branch, sites, extract, rank } from "../src/app/agent.ts";
const mock = {
  title: "研究",
  text: "",
  url: "https://example.com/",
  links: [],
  rows: [],
  search: false,
};
const counts = {};
let tests = 0;
for (const q of [
  "600519",
  "宁德时代",
  "贵州茅台",
  "比亚迪",
  "英伟达",
  "微软",
  "特斯拉",
  "中国平安",
  "招商银行",
  "隆基绿能",
  "上证指数",
  "深证成指",
  "创业板指",
  "黄金",
  "半导体",
  "新能源",
  "AAPL",
  "600000",
  "中信证券",
  "五粮液",
]) {
  for (const verb of ["分析", "对比", "检索公告", "查看最新新闻", "找年报"])
    for (let state = 0; state < 32; state++) {
      const p = plan(`${verb}${q}`, sites);
      const links = [
        [`${q} 年报`, mock.url + "a"],
        ["注册", mock.url + "b"],
      ];
      const seen = new Set(state & 1 ? [links[0][1]] : []);
      const log = new Set(state & 2 ? ["search", "scroll"] : []);
      const v = {
        ...mock,
        links,
        search: !!(state & 4),
        text:
          state & 8
            ? "人机验证"
            : state & 16
              ? "年度报告显示营业收入增加。"
              : "",
      };
      const next = branch(p, v, links, seen, log);
      counts[next.op] = (counts[next.op] || 0) + 1;
      tests++;
      if (state & 8) assert.equal(next.op, "stop");
      if (next.op === "search") assert(v.search && !log.has("search"));
      if (next.op === "link")
        assert(!seen.has(next.value) && next.value === links[0][1]);
      if (next.op === "scroll") assert(!log.has("scroll"));
      if (state & 1) assert(!rank(p, links, seen).length);
    }
}
for (let days = 1; days <= 25; days++)
  for (let d = -10; d <= 10; d++) {
    const p = plan(`贵州茅台近 ${days} 个交易日走势`, sites);
    assert.equal(p.days, days);
    assert.equal(p.urls[0], "https://q.stock.sohu.com/cn/600519/lshq.shtml");
    const v = {
      ...mock,
      rows: [
        ["日期", "开盘", "收盘"],
        ...Array.from({ length: days }, (_, i) => [
          "2026-01-" + String(i + 1).padStart(2, "0"),
          "100",
          String(100 + d),
          String(d),
          d + "%",
        ]),
      ],
    };
    assert(extract(p, v).includes(`${Math.abs(d).toFixed(2)}%`));
    tests++;
  }
for (const name of ["Gemini", "自定义应用"]) {
  const p = plan(name + " 分析美债", [
    ...sites,
    { name: "自定义应用", url: mock.url, agent: true },
  ]);
  assert.equal(
    branch(p, { ...mock, url: p.urls[0] }, [], new Set(), new Set()).op,
    "ask",
  );
  tests++;
}
assert.equal(plan("比较宁德时代与比亚迪", sites).urls.length, 2);
assert.equal(plan("总结当前页面", sites, mock).urls[0], mock.url);
assert.equal(
  plan("打开 https://example.com/a.pdf", sites).urls[0],
  "https://example.com/a.pdf",
);
console.log(tests + 3, "cases passed", counts);

const doc = plan("查找宁德时代公司公告", sites);
assert.equal(extract(doc, { ...mock, text: "其他公司的股东大会决议公告" }), "");
assert.match(
  extract(doc, {
    ...mock,
    rows: [["300750", "宁德时代：关于回购公司股份的进展公告", "2026-12-02"]],
  }),
  /回购/,
);
