"use client";
import { useEffect, useRef, useState } from "react";
import {
  LayoutGrid,
  History,
  Blocks,
  Settings,
  Plus,
  Bot,
  Globe,
  Database,
  SquareTerminal,
  Maximize,
  Minimize,
  ArrowLeft,
  ArrowRight,
  RotateCw,
  House,
  Search,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  ChartNoAxesCombined,
  FileText,
  ChartPie,
  Newspaper,
  ArrowUpRight,
  RefreshCw,
  Paperclip,
  X,
  Trash2,
  Download,
  LoaderCircle,
  Square,
  ExternalLink,
  Layers,
  MousePointer2,
  SlidersHorizontal,
  PanelLeft,
  Check,
  Sparkles,
  Star,
  FolderClock,
} from "lucide-react";
import {
  sites,
  plan,
  extract,
  branch,
  address,
  indices,
  ids,
  rank,
  type View,
  type Site,
} from "./agent";
import quotes from "./quotes.json";
import news from "./news.json";
import { PelicanMark, PelicanMascot } from "./pelican";
import {
  readCached,
  writeCached,
  applyLocalChange,
} from "@/lib/client-history";
const prompts = [
  [
    "分析贵州茅台近 5 个交易日的股价走势",
    "查找宁德时代最新发布的公司公告",
    "对比比亚迪和宁德时代近 10 日表现",
    "汇总今日 A 股市场重要财经新闻",
  ],
  [
    "分析上证指数近 20 个交易日走势",
    "查询招商银行最近的年度报告",
    "比较苹果和微软的市场表现",
    "整理最新的半导体行业快讯",
  ],
  [
    "查看英伟达 NVDA 的股票行情",
    "在巨潮资讯检索中国平安公告",
    "对比上证指数与深证成指近 5 日涨跌",
    "浏览东方财富并整理主要指数行情",
  ],
];
const icons = [ChartNoAxesCombined, FileText, ChartPie, Newspaper];
function Mark({ i }: { i: number }) {
  return (
    <span className={"mark m" + i}>
      {i === 0 ? (
        "东"
      ) : i === 1 ? (
        <svg viewBox="0 0 42 42">
          <path
            d="M6 31V10H35V31ZM12 6V35M20 6V35M28 6V35M5 18H36M5 25H36"
            fill="none"
            stroke="white"
            strokeWidth="1.5"
          />
          <path
            d="m3 35 13-14 6 4L36 9"
            stroke="#ffeb47"
            fill="none"
            strokeWidth="4"
          />
          <path fill="#ffeb47" d="m29 8 10-4-2 11z" />
        </svg>
      ) : i === 2 ? (
        <svg viewBox="0 0 42 42">
          <circle fill="white" cx="26" cy="12" r="4" />
          <path fill="white" d="M29 6C9 11 4 32 29 21 2 41 0 11 29 6" />
          <path fill="#6ef6f1" d="M6 32Q19 37 36 14Q30 40 6 32" />
        </svg>
      ) : i === 3 ? (
        <svg viewBox="0 0 44 44">
          <path d="M3 12H20V32H12V20H3ZM20 32 31 12H41L30 32Z" />
          <circle cx="25" cy="16" r="4.5" />
        </svg>
      ) : i === 4 ? (
        <Globe size={32} strokeWidth={2.4} />
      ) : i === 5 ? (
        <span className="gem" />
      ) : (
        <Globe />
      )}
    </span>
  );
}
function Chart({ rows, i }: { rows: string[][]; i: number }) {
  const a = rows
    .slice()
    .reverse()
    .flatMap((r) => [
      +r[1],
      +r[2] > +r[1] ? +r[5] : +r[6],
      +r[2] > +r[1] ? +r[6] : +r[5],
      +r[2],
    ]);
  const lo = Math.min(...a);
  const d = a
    .map(
      (n, j) =>
        `${j ? "L" : "M"}${(j * 300) / (a.length - 1)} ${56 - (50 * (n - lo)) / (Math.max(...a) - lo || 1)}`,
    )
    .join(" ");
  return (
    <svg className="chart" viewBox="0 0 300 68" preserveAspectRatio="none">
      <defs>
        <linearGradient id={"c" + i} x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".20" />
          <stop offset="1" stopColor="currentColor" stopOpacity=".01" />
        </linearGradient>
      </defs>
      <path d={d + " L300 68 H0Z"} fill={`url(#c${i})`} />
      <path
        d={d}
        fill="none"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="1.65"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
type Data = Pick<View, "title" | "url" | "text" | "rows" | "links">;
type Report = { q: string; result: string; logs: string[]; pages: Data[] };
type Entry = { created: string; id: string; body: Report };
const api = async (path: string, b: object) => {
  const res = await fetch("/api/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(b),
  });
  if (!res.ok) throw Error(`服务暂时不可用（HTTP ${res.status}）`);
  return res.json();
};
const stamp = () => new Date().toLocaleTimeString("zh-CN", { hour12: false });
export default function Home() {
  const [modal, M] = useState(""),
    [tab, T] = useState(0),
    [full, F] = useState(false),
    [mobile, B] = useState(false),
    [mode, D] = useState("自动规划"),
    [round, R] = useState(0),
    [custom, C] = useState<Site[]>([]),
    [history, H] = useState<Entry[]>([]),
    [msgs, A] = useState<Report[]>([]),
    [query, Q] = useState(""),
    [url, U] = useState(""),
    [view, V] = useState<View>(),
    [pages, P] = useState<Data[]>([]),
    [logs, L] = useState<string[]>([]),
    [busy, W] = useState(""),
    [err, E] = useState(""),
    [step, S] = useState(5),
    [more, N] = useState(false),
    [market, K] = useState(quotes),
    [refresh, J] = useState(""),
    [attached, G] = useState(""),
    [fav, Y] = useState<Site[]>([]),
    [storageMode, SM] = useState("本地存储"),
    [sysHealth, SH] = useState<{
      label: string;
      detail: string;
      kind: "ok" | "local" | "error" | "pending";
    }>({ label: "检查中", detail: "正在检测服务健康状态", kind: "pending" });
  const key = useRef(""),
    owner = useRef(""),
    cancel = useRef(false),
    input = useRef<HTMLTextAreaElement>(null),
    chat = useRef<HTMLDivElement>(null),
    screen = useRef<HTMLDivElement>(null);
  const all = [...sites, ...custom];
  async function checkHealth() {
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      const h = await res.json().catch(() => ({}));
      if (!res.ok || !h?.ok) {
        SH({
          label: "服务异常",
          detail:
            (h?.error ? h.error + " · " : "") +
            `健康检查 HTTP ${res.status}（${h?.storage || "未知存储"}）`,
          kind: "error",
        });
      } else if (h.storage === "local") {
        SH({
          label: "本地存储 · 在线",
          detail: "未配置 DATABASE_URL，历史记录使用本地存储兜底",
          kind: "local",
        });
      } else {
        SH({
          label: "系统在线",
          detail: "PostgreSQL 已连接",
          kind: "ok",
        });
      }
    } catch (e) {
      SH({
        label: "服务异常",
        detail: "健康检查请求失败：" + (e as Error).message,
        kind: "error",
      });
    }
  }
  useEffect(() => {
    key.current = crypto.randomUUID();
    owner.current = localStorage.fpOwner || crypto.randomUUID();
    localStorage.fpOwner = owner.current;
    C(JSON.parse(localStorage.fpSites || "[]"));
    Y(JSON.parse(localStorage.fpFav || "[]"));
    S(Number(localStorage.fpSteps || 5));
    void checkHealth();
    const timer = setInterval(() => void checkHealth(), 30000);
    api("history", { owner: owner.current })
      .then((rows: Entry[]) => {
        H(rows);
        writeCached(owner.current, rows);
        SM("服务端存储");
      })
      .catch(() => {
        const cached = readCached<Entry>(owner.current);
        H(cached);
        SM("本地浏览器");
        void checkHealth();
      });
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    chat.current?.scrollTo(0, msgs.length ? chat.current.scrollHeight : 0);
  }, [msgs, busy]);
  const show = (n = 0) => {
    T(n);
    B(true);
    M("");
  };
  function record(d: View): Data {
    return {
      title: d.title,
      url: d.url,
      rows: d.rows.slice(0, 150),
      links: d.links.slice(0, 180),
      text: d.text.slice(0, 30000),
    };
  }
  async function act(op: string, value = "", x = 0, y = 620, display = true) {
    const d = await api("browser", { key: key.current, op, value, x, y });
    if (d.error) throw Error(d.error);
    if (display && !cancel.current) {
      V(d);
      U(d.url);
    }
    return d as View;
  }
  async function browse(op: string, value = "", x = 0, y = 620) {
    if (busy) return;
    show();
    cancel.current = false;
    E("");
    W("浏览器操作中");
    try {
      const d = await act(op, value, x, y);
      P((prev) =>
        [record(d), ...prev.filter((v) => v.url !== d.url)].slice(0, 12),
      );
      L((l) => [
        ...l,
        `${stamp()}　${op} · ${d.title} · ${d.links.length} 个链接 / ${d.rows.length} 行`,
      ]);
      if (op === "click" || op === "type" || op === "key")
        screen.current?.focus();
    } catch (e) {
      E((e as Error).message);
      L((l) => [...l, stamp() + "　" + (e as Error).message]);
      if (/服务暂时不可用/.test((e as Error).message)) void checkHealth();
    } finally {
      W("");
    }
  }
  const open = (s: string) => browse("open", address(s.trim()));
  function reset() {
    if (busy) return;
    A([]);
    Q("");
    L([]);
    P([]);
    G("");
    B(false);
    M("");
    E("");
    input.current?.focus();
  }
  async function run(text: string) {
    let q = text.trim();
    if (!q || busy) return;
    Q("");
    G("");
    E("");
    M("");
    T(0);
    cancel.current = false;
    if (mode !== "自动规划" && mode !== "深度研究" && !q.includes(mode))
      q = mode + " " + q;
    const context = msgs.at(-1)?.q || "";
    const p = plan(
      q +
        (attached ? " " + attached : "") +
        (!/\d{6}|[A-Z]{2,}/.test(q) && /它|该股|再查|继续|再看/.test(q)
          ? " " + context
          : ""),
      all,
      view,
    );
    const pages: Data[] = [],
      logs: string[] = [],
      answers: string[] = [],
      seen = new Set<string>();
    let index: string[][] = [];
    let budget = mode === "深度研究" ? Math.max(8, step) : step;
    function log(s: string) {
      logs.push(stamp() + "　" + s);
      L([...logs]);
      W(s);
    }
    const draft = { q, result: "", pages, logs };
    A((a) => [...a, draft]);
    P([]);
    log("规划任务 · " + p.intent + " · " + p.urls.length + " 个入口");
    const queue = [...p.urls];
    if (mode === "深度研究" && !p.chosen.some((s) => s.agent))
      queue.push("https://www.eastmoney.com");
    for (const target of queue) {
      if (cancel.current || budget <= 0) break;
      const tried = new Set<string>();
      let op = pages.length ? "new" : "open",
        value = target;
      let v: View | undefined;
      while (budget > 0 && !cancel.current) {
        budget--;
        try {
          log(
            op === "open" || op === "new"
              ? "访问 " + new URL(value).hostname
              : "执行 " + op,
          );
          v = p.currentOnly && !tried.size ? view : await act(op, value);
          if (!v || cancel.current) break;
          tried.add(op);
          seen.add(v.url);
          index.push(...v.links);
          const data = record(v);
          const j = pages.findIndex((d) => d.url === v!.url);
          if (j < 0) pages.push(data);
          else pages[j] = data;
          P([...pages]);
          log(
            `索引 ${v.links.length} 个链接 · ${v.rows.length} 行表格 · ${v.text.length} 字`,
          );
          const answer = extract(p, v);
          if (
            answer &&
            !answers.includes(answer) &&
            (!p.chosen.some((s) => s.agent) || tried.has("ask"))
          )
            answers.push(answer);
          if (p.currentOnly || /\.pdf($|\?)/i.test(v.url) || tried.has("ask"))
            break;
          const next = branch(p, v, index, seen, tried);
          log(next.label);
          if (next.op === "stop" || tried.size >= 4) break;
          op = next.op;
          value = next.value;
          if (op === "link" && !v.links.some((l) => l[1] === value)) op = "new";
        } catch (e) {
          log((e as Error).message);
          if (op === "link" && budget) {
            op = "open";
            continue;
          }
          break;
        }
      }
      if (answers.length && (p.news || p.doc) && mode !== "深度研究") break;
      if (
        !answers.length &&
        target === queue.at(-1) &&
        queue.length < 4 &&
        !p.currentOnly &&
        !p.chosen.some((s) => s.agent)
      ) {
        const alt = [
          ...p.direct,
          ...rank(p, index, seen)
            .slice(0, 2)
            .map((l) => l.url),
          address(p.query + " 股票"),
        ].find((u) => !queue.includes(u) && !seen.has(u));
        if (alt) {
          queue.push(alt);
          log("切换候选来源");
        }
      }
    }
    const changes = answers
      .map((a) =>
        a.match(/^(.+?) · \d+ 个交易日[\s\S]*?累计(上涨|下跌) ([\d.]+)%/),
      )
      .filter((m) => m !== null)
      .map((m) => ({ name: m[1], pct: +m[3] * (m[2] === "上涨" ? 1 : -1) }))
      .sort((a, b) => b.pct - a.pct);
    const comparison =
      changes.length > 1
        ? `区间涨跌幅对比：${changes.map((c) => c.name + " " + c.pct + "%").join("，")}。首尾相差 ${(changes[0].pct - changes.at(-1)!.pct).toFixed(2)} 个百分点。\n\n`
        : "";
    const result = cancel.current
      ? "任务已停止。"
      : answers.length
        ? comparison + answers.slice(0, 5).join("\n\n")
        : pages.length
          ? "未发现足够的匹配证据。可在「提取数据」查看原文，或在浏览器定位后提问“总结当前页面”。"
          : "未能读取目标网页。请检查地址或更换数据源。";
    log(
      `结束 · 已访问 ${pages.length} 个页面，索引 ${new Set(index.map((a) => a[1])).size} 个链接`,
    );
    const report = { ...draft, result };
    A((m) => [...m.slice(0, -1), report]);
    W("");
    const savedBody = {
      ...report,
      pages: pages.map((d) => ({
        ...d,
        text: d.text.slice(0, 9000),
        links: d.links.slice(0, 30),
        rows: d.rows.slice(0, 50),
      })),
    };
    api("history", { owner: owner.current, body: savedBody })
      .then((rows: Entry[]) => {
        H(rows);
        writeCached(owner.current, rows);
        SM("服务端存储");
      })
      .catch(() => {
        const next = applyLocalChange(readCached<Entry>(owner.current), {
          body: savedBody,
        });
        H(next);
        writeCached(owner.current, next);
        SM("本地浏览器");
        void checkHealth();
      });
  }
  async function refreshMarket() {
    if (busy) return;
    cancel.current = false;
    E("");
    W("更新行情");
    let count = 0;
    for (let i = 0; i < 3 && !cancel.current; i++) {
      try {
        const d = await act(
          "open",
          `https://q.stock.sohu.com/zs/${ids[i]}/lshq.shtml`,
          0,
          0,
          false,
        );
        const rows = d.rows
          .filter((r) => /^\d{4}-\d\d-\d\d$/.test(r[0]) && r[4]?.includes("%"))
          .slice(0, 26);
        if (rows.length > 1) {
          count++;
          K((old) => old.map((a, j) => (j === i ? rows : a)));
        }
      } catch {}
    }
    J(`${stamp()} 更新 ${count}/3`);
    W("");
  }
  const tools = [
    ["任务历史", History],
    ["工具库", Blocks],
  ] as const;
  const quick = (s: Site, i: number) => (
    <button key={i} className="quick" onClick={() => open(s.url)}>
      <Mark i={i} />
      <span>{s.name}</span>
    </button>
  );
  const home = (
    <div className="home">
      <div className="heading">
        <h3>快捷访问</h3>
        <button onClick={() => M("工具库")}>
          <SlidersHorizontal size={16} />
          管理
        </button>
      </div>
      <div className="quicklist">
        {all.map(quick)}
        <button className="quick" onClick={() => M("添加网站")}>
          <span className="mark add">
            <Plus size={25} />
          </span>
          添加网站
        </button>
      </div>
      <div className="heading">
        <h3>市场概览</h3>
        <span>
          {refresh || market[0][0][0] + " 收盘快照 · 非实时"}
          <button title="刷新行情" onClick={refreshMarket}>
            <RefreshCw
              size={15}
              className={busy === "更新行情" ? "spin" : ""}
            />
          </button>
        </span>
      </div>
      <div className="cards">
        {market.map((r, i) => {
          const up = +r[0][3] >= 0;
          return (
            <button
              key={i}
              title={`${r[0][0]} 静态收盘快照（非实时）· 图为近26日开高低收点位，点击打开实时站点`}
              className={"card " + (up ? "red" : "green")}
              onClick={() =>
                open(`https://q.stock.sohu.com/zs/${ids[i]}/lshq.shtml`)
              }
            >
              <div>
                {indices[i]}
                <small>
                  {ids[i]}.{i ? "SZ" : "SH"}
                </small>
              </div>
              <section>
                <strong>{r[0][2]}</strong>
                <b>
                  {up ? "+" : ""}
                  {r[0][4]}
                </b>
              </section>
              <Chart rows={r} i={i} />
            </button>
          );
        })}
      </div>
      <div className="heading">
        <h3>
          财经快讯
          <small className="tag">2026-12-20 静态快照 · 非实时</small>
        </h3>
        <button onClick={() => N(!more)}>
          {more ? "收起" : "查看更多"}
          <ChevronRight size={15} />
        </button>
      </div>
      <div className="feed">
        {news.slice(0, more ? news.length : 6).map(([time, title, link], i) => (
          <button key={i} onClick={() => open(link)}>
            <time>{time}</time>
            <span>{title}</span>
            {i < 2 && <em>{i ? "公告" : "要闻"}</em>}
          </button>
        ))}
      </div>
      <footer>东方财富 · 2026-12-20 快讯快照（非实时，点击条目打开来源页）</footer>
    </div>
  );
  const nav = (
    <div className="nav">
      <button title="后退" onClick={() => browse("back")} disabled={!view}>
        <ArrowLeft />
      </button>
      <button title="前进" onClick={() => browse("forward")} disabled={!view}>
        <ArrowRight />
      </button>
      <button
        title="刷新"
        onClick={() => (view ? browse("reload") : refreshMarket())}
      >
        <RotateCw />
      </button>
      <button
        title="主页"
        onClick={() => {
          if (!busy) {
            V(undefined);
            U("");
            E("");
          }
        }}
      >
        <House />
      </button>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (url.trim()) open(url);
        }}
      >
        <Search size={17} />
        <input
          placeholder="输入网址或搜索金融资讯"
          value={url}
          onChange={(e) => U(e.target.value)}
          onFocus={(e) => e.target.select()}
        />
        <button title="收藏夹" type="button" onClick={() => M("收藏夹")}>
          <Star
            size={17}
            fill={
              fav.some((f) => f.url === view?.url) ? "currentColor" : "none"
            }
          />
        </button>
      </form>
      {view && (
        <a title="外部打开" href={view.url} target="_blank" rel="noreferrer">
          <ExternalLink size={16} />
        </a>
      )}
    </div>
  );
  return (
    <>
      <header>
        <div className="logo">
          <PelicanMark />
          FinPilot
        </div>
        <nav>
          <button
            className="active"
            onClick={() => {
              M("");
              F(false);
              B(false);
            }}
          >
            <LayoutGrid />
            工作台
          </button>
          {tools.map(([name, I]) => (
            <button key={name} onClick={() => M(name)}>
              <I />
              {name}
            </button>
          ))}
        </nav>
        <aside>
          <span
            className={"health-" + sysHealth.kind}
            title={sysHealth.detail}
            data-health={sysHealth.kind}
          >
            <i />
            {sysHealth.label}
          </span>
          <button title="设置" onClick={() => M("设置")}>
            <Settings size={20} />
          </button>
          <button className="avatar" onClick={() => M("设置")}>
            FP
          </button>
        </aside>
      </header>
      <main className={(full ? "full " : "") + (mobile ? "mobile" : "")}>
        <article className="left">
          <div className="bar">
            <h2>
              <Bot />
              Agent 对话
            </h2>
            <button className="new" disabled={!!busy} onClick={reset}>
              <Plus size={15} />
              新对话
            </button>
            <button className="small" onClick={() => show()}>
              <Globe size={17} />
              浏览器
            </button>
          </div>
          <div className="chat" ref={chat}>
            {!msgs.length ? (
              <div className="welcome">
                <div className="art">
                  <div className="orbit" />
                  <PelicanMascot />
                  <b>✦</b>
                  <b>✦</b>
                  <b>✦</b>
                </div>
                <h1>
                  你好，我是 <span>FinPilot</span>
                </h1>
                <p>你的智能金融投研助手</p>
                <div className="suggest">
                  <div className="heading">
                    <span>试试这样问</span>
                    <button onClick={() => R((round + 1) % prompts.length)}>
                      <RefreshCw size={14} />
                      换一组
                    </button>
                  </div>
                  {prompts[round].map((s, i) => {
                    const I = icons[i];
                    return (
                      <button
                        key={i}
                        className={"prompt p" + i}
                        onClick={() => run(s)}
                      >
                        <I size={18} />
                        {s}
                        <ArrowUpRight size={16} />
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              msgs.map((m, i) => (
                <div className="message" key={i}>
                  <div>{m.q}</div>
                  <h3>
                    <Bot />
                    FinPilot
                  </h3>
                  <button
                    onClick={() => {
                      L([...m.logs]);
                      P([...m.pages]);
                      show(2);
                    }}
                  >
                    <Layers size={16} />
                    {m.logs.length} 步 · {m.pages.length} 个页面
                    <ChevronRight size={15} />
                  </button>
                  <p>{m.result || busy}</p>
                  {m.pages.map((v, i) => (
                    <button key={i} onClick={() => open(v.url)}>
                      <Globe size={14} />
                      {v.title.slice(0, 30)}
                    </button>
                  ))}
                </div>
              ))
            )}
          </div>
          <div className="compose">
            {attached && (
              <button onClick={() => G("")}>
                {attached.slice(0, 32)} <X size={14} />
              </button>
            )}
            <textarea
              ref={input}
              value={query}
              onChange={(e) => Q(e.target.value)}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault();
                  run(query);
                }
              }}
              placeholder="输入金融问题或投研任务…"
            />
            <div className="actions">
              <button className="select" onClick={() => M("规划模式")}>
                <Sparkles size={16} />
                {mode}
                <ChevronDown size={14} />
              </button>
              <button title="附加网址或文本" onClick={() => M("附加资料")}>
                <Paperclip size={18} />
              </button>
              <button
                className="send"
                title={busy ? "停止" : "发送"}
                onClick={() =>
                  busy
                    ? (cancel.current = true)
                    : query
                      ? run(query)
                      : input.current?.focus()
                }
              >
                {busy ? (
                  <Square size={15} fill="white" />
                ) : (
                  <ArrowUp size={22} />
                )}
              </button>
            </div>
          </div>
          <footer>本地模拟规划 · 网页数据仅供参考，不构成投资建议</footer>
        </article>
        <article className="right">
          <div className="bar">
            <button
              className="small"
              onClick={() => {
                B(false);
                F(false);
              }}
            >
              <PanelLeft size={18} />
            </button>
            {[Globe, Database, SquareTerminal].map((I, i) => (
              <button
                key={i}
                className={tab === i ? "active" : ""}
                onClick={() => T(i)}
              >
                <I />
                {["浏览器", "提取数据", "执行日志"][i]}
              </button>
            ))}
            <button
              title="切换全屏"
              className="expand"
              onClick={() => F(!full)}
            >
              {full ? <Minimize /> : <Maximize />}
            </button>
          </div>
          {!tab && nav}
          {busy && (
            <div className="status">
              <LoaderCircle className="spin" size={16} />
              {busy}
              <button onClick={() => (cancel.current = true)}>停止</button>
            </div>
          )}
          {err && (
            <div className="status error">
              {err}
              <button onClick={() => E("")}>
                <X size={15} />
              </button>
            </div>
          )}
          <div className="scroll" key={tab + "-" + !!view}>
            {tab === 1 ? (
              <div className="details">
                <h3>提取数据 · {pages.length} 页</h3>
                {!pages.length && (
                  <p>
                    打开网站或提交任务后，这里将显示网页正文、表格与链接索引。
                  </p>
                )}
                {pages.map((v, i) => (
                  <section key={i}>
                    <h4>{v.title}</h4>
                    <button onClick={() => open(v.url)}>{v.url}</button>
                    <a
                      download={"FinPilot-" + i + ".json"}
                      href={
                        "data:application/json;charset=utf-8," +
                        encodeURIComponent(JSON.stringify(v))
                      }
                    >
                      <Download size={14} />
                      导出 JSON
                    </a>
                    <details open={i === 0}>
                      <summary>表格 · {v.rows.length} 行</summary>
                      <div>
                        <table>
                          <tbody>
                            {v.rows.map((r, k) => (
                              <tr key={k}>
                                {r.map((c, j) => (
                                  <td key={j}>{c}</td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </details>
                    <details>
                      <summary>网页正文</summary>
                      <pre>{v.text}</pre>
                    </details>
                    <details>
                      <summary>链接索引 · {v.links.length}</summary>
                      {v.links.map(([n, u], k) => (
                        <button key={k} onClick={() => open(u)}>
                          {n}
                        </button>
                      ))}
                    </details>
                  </section>
                ))}
              </div>
            ) : tab === 2 ? (
              <div className="details">
                <h3>执行日志</h3>
                {logs.length ? (
                  logs.map((l, i) => <pre key={i}>{l}</pre>)
                ) : (
                  <p>还没有操作记录。提交任务后可在此查看规划与执行过程。</p>
                )}
              </div>
            ) : view ? (
              <div className="remote">
                <div className="tabs">
                  {view.tabs.map((s, i) => (
                    <button
                      key={i}
                      className={view.active === i ? "chosen" : ""}
                      onClick={() => browse("switch", "", i)}
                    >
                      {s.split("/")[2] || "文档"}
                    </button>
                  ))}
                  {view.tabs.length > 1 && (
                    <button onClick={() => browse("close")}>
                      <X size={15} />
                    </button>
                  )}
                  <button onClick={() => M("打开新标签")}>
                    <Plus size={16} />
                  </button>
                </div>
                <div
                  ref={screen}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (
                      [
                        "Enter",
                        "Tab",
                        "Backspace",
                        "ArrowDown",
                        "ArrowUp",
                        "Escape",
                      ].includes(e.key)
                    ) {
                      e.preventDefault();
                      browse("key", e.key);
                    }
                  }}
                  onWheel={(e) => {
                    if (!busy && Math.abs(e.deltaY) > 3)
                      browse("scroll", "", 0, e.deltaY > 0 ? 530 : -530);
                  }}
                >
                  <img
                    alt={view.title}
                    src={"data:image/jpeg;base64," + view.image}
                    onClick={(e) => {
                      const r = e.currentTarget.getBoundingClientRect();
                      browse(
                        "click",
                        "",
                        ((e.clientX - r.left) * 1200) / r.width,
                        ((e.clientY - r.top) * 850) / r.height,
                      );
                    }}
                  />
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = e.currentTarget;
                    browse("type", String(new FormData(f).get("text")));
                    f.reset();
                  }}
                >
                  <MousePointer2 size={16} />
                  <input
                    name="text"
                    required
                    placeholder="点击网页输入框后，在此输入文字"
                  />
                  <button>输入</button>
                  <button type="button" onClick={() => browse("key", "Enter")}>
                    回车
                  </button>
                  <button
                    type="button"
                    onClick={() => browse("scroll", "", 0, -550)}
                  >
                    上滚
                  </button>
                  <button type="button" onClick={() => browse("scroll")}>
                    下滚
                  </button>
                  <button type="button" onClick={() => browse("read")}>
                    同步
                  </button>
                </form>
              </div>
            ) : (
              home
            )}
          </div>
        </article>
      </main>
      {modal && (
        <div
          className="overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) M("");
          }}
        >
          <section className="dialog">
            <div className="heading">
              <h3>{modal}</h3>
              <button onClick={() => M("")}>
                <X size={20} />
              </button>
            </div>
            {modal === "设置" ? (
              <>
                <p>本地模拟规划器 · Chromium 网页自动化</p>
                <p className="storage-note">
                  任务记录存储：<b>{storageMode}</b>（无 DATABASE_URL 时自动使用本地存储兜底，健康接口保持可用）
                </p>
                <label>
                  单次任务操作上限：{step} 步
                  <input
                    type="range"
                    min="2"
                    max="12"
                    value={step}
                    onChange={(e) => {
                      S(+e.target.value);
                      localStorage.fpSteps = e.target.value;
                    }}
                  />
                </label>
                <p>
                  浏览器会话临时保留，网站可能要求登录或限制自动访问。请勿输入密码等敏感信息。
                </p>
              </>
            ) : modal === "任务历史" ? (
              history.length ? (
                history.map((h) => (
                  <div className="item" key={h.id}>
                    <button
                      onClick={() => {
                        if (!busy) {
                          A([h.body]);
                          L(h.body.logs);
                          P(h.body.pages);
                          M("");
                          T(1);
                          B(false);
                          F(false);
                        }
                      }}
                    >
                      <FolderClock size={17} />
                      {h.body.q}
                      <small>{new Date(h.created).toLocaleDateString()}</small>
                    </button>
                    <button
                      title="删除"
                      onClick={() =>
                        api("history", { owner: owner.current, id: h.id })
                          .then((rows: Entry[]) => {
                            H(rows);
                            writeCached(owner.current, rows);
                          })
                          .catch(() => {
                            const next = applyLocalChange(
                              readCached<Entry>(owner.current).length
                                ? readCached<Entry>(owner.current)
                                : history,
                              { id: h.id },
                            );
                            H(next);
                            writeCached(owner.current, next);
                          })
                      }
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))
              ) : (
                <p>暂无历史任务，完成投研后会自动保存。</p>
              )
            ) : modal === "规划模式" ? (
              [
                "自动规划",
                "深度研究",
                ...all.filter((s) => s.agent).map((s) => s.name),
              ].map((s) => (
                <button
                  className="item"
                  key={s}
                  onClick={() => {
                    D(s);
                    M("");
                  }}
                >
                  <Sparkles size={16} />
                  {s}
                  {mode === s && <Check size={15} />}
                </button>
              ))
            ) : modal === "工具库" || modal === "收藏夹" ? (
              <>
                {modal === "收藏夹" ? (
                  <button
                    className="primary"
                    disabled={!view || fav.some((s) => s.url === view.url)}
                    onClick={() => {
                      const next = [
                        ...fav,
                        { name: view!.title, url: view!.url },
                      ];
                      Y(next);
                      localStorage.fpFav = JSON.stringify(next);
                    }}
                  >
                    收藏当前页面
                  </button>
                ) : (
                  <button className="primary" onClick={() => M("添加网站")}>
                    <Plus size={16} />
                    添加网站
                  </button>
                )}
                {(modal === "工具库" ? all : fav).map((s, i) => (
                  <div className="item" key={i}>
                    <button onClick={() => open(s.url)}>
                      <Globe size={17} />
                      {s.name}
                      {s.agent && " · Web Agent"}
                    </button>
                    {(modal === "收藏夹" || i >= 6) && (
                      <button
                        onClick={() => {
                          if (modal === "收藏夹") {
                            const a = fav.filter((v) => v !== s);
                            Y(a);
                            localStorage.fpFav = JSON.stringify(a);
                          } else {
                            const a = custom.filter((v) => v !== s);
                            C(a);
                            localStorage.fpSites = JSON.stringify(a);
                            if (mode === s.name) D("自动规划");
                          }
                        }}
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                ))}
              </>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget),
                    v = String(f.get("url")).trim();
                  if (!v) return;
                  if (modal === "附加资料") G(v);
                  else if (modal === "添加网站") {
                    const a = [
                      ...custom,
                      {
                        name: String(f.get("name")),
                        url: address(v),
                        agent: !!f.get("agent"),
                      },
                    ];
                    C(a);
                    localStorage.fpSites = JSON.stringify(a);
                  } else browse("new", address(v));
                  M("");
                }}
              >
                {modal === "添加网站" && (
                  <>
                    <input
                      name="name"
                      placeholder="网站名称"
                      required
                      maxLength={18}
                    />
                    <label>
                      <input type="checkbox" name="agent" /> 作为 Web Agent 调用
                    </label>
                  </>
                )}
                <input
                  required
                  name="url"
                  autoFocus
                  placeholder={
                    modal === "附加资料"
                      ? "粘贴网页、PDF 链接或研究关键词"
                      : "https://"
                  }
                />
                <button className="primary">确认</button>
              </form>
            )}
          </section>
        </div>
      )}
    </>
  );
}
