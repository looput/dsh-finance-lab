import {
  chromium,
  type Browser,
  type BrowserContext,
  type Page,
} from "playwright-core";
import chrome from "@sparticuz/chromium";
import { lookup } from "node:dns/promises";
import ip from "ipaddr.js";
import fs from "node:fs";
import { brotliDecompressSync } from "node:zlib";
import { execFileSync } from "node:child_process";
import pdf from "pdf-parse";
import { prepareBrowserFonts } from "@/lib/browser-fonts";
export const maxDuration = 55;
async function safe(url: string) {
  try {
    const u = new URL(url);
    if (
      !["https:", "http:"].includes(u.protocol) ||
      u.port ||
      u.username ||
      u.password
    )
      return false;
    const list = await lookup(u.hostname, { all: true });
    return (
      list.length > 0 &&
      list.every((x) => ip.process(x.address).range() === "unicast")
    );
  } catch {
    return false;
  }
}
async function start() {
  const bin = await chrome.executablePath();
  if (!fs.existsSync("/tmp/al2023/lib/libnss3.so")) {
    fs.mkdirSync("/tmp/al2023", { recursive: true });
    execFileSync("tar", ["xf", "-", "-C", "/tmp/al2023"], {
      input: brotliDecompressSync(
        fs.readFileSync(
          process.cwd() + "/node_modules/@sparticuz/chromium/bin/al2023.tar.br",
        ),
      ),
    });
  }
  const fonts = prepareBrowserFonts();
  return chromium.launch({
    executablePath: bin,
    env: {
      PATH: process.env.PATH ?? "/usr/local/bin:/usr/bin:/bin",
      HOME: "/tmp",
      LANG: "zh_CN.UTF-8",
      LD_LIBRARY_PATH: "/tmp/al2023/lib",
      ...fonts.envPatch,
    },
    args: ["--disable-quic", "--disable-gpu", "--disable-dev-shm-usage"],
  });
}
type Session = { ctx: BrowserContext; p: Page; time: number };
let watched: Browser | undefined;
let boot: Promise<Browser> | undefined;
const sessions = new Map<string, Session>();
async function session(key: string) {
  for (const [id, s] of sessions)
    if (Date.now() - s.time > 600000 || s.p.isClosed()) {
      sessions.delete(id);
      await s.ctx.close().catch(() => {});
    }
  let s = sessions.get(key);
  if (s) {
    s.time = Date.now();
    return s;
  }
  if (sessions.size >= 10) {
    const [old, entry] = [...sessions].sort((a, b) => a[1].time - b[1].time)[0];
    if (Date.now() - entry.time < 20000) throw Error("浏览器繁忙，请稍后再试");
    sessions.delete(old);
    await entry.ctx.close().catch(() => {});
  }
  const b = await (boot ??= start().catch((e) => {
    boot = undefined;
    throw e;
  }));
  if (watched !== b) {
    watched = b;
    b.once("disconnected", () => {
      boot = undefined;
      sessions.clear();
    });
  }
  const ctx = await b.newContext({
    viewport: { width: 1200, height: 850 },
    locale: "zh-CN",
    ignoreHTTPSErrors: true,
    serviceWorkers: "block",
    acceptDownloads: false,
  });
  ctx.setDefaultTimeout(6500);
  const timer = setInterval(() => {
    const entry = sessions.get(key);
    if (!entry || entry.ctx !== ctx || Date.now() - entry.time > 600000) {
      clearInterval(timer);
      if (entry?.ctx === ctx) sessions.delete(key);
      void ctx.close().catch(() => {});
    }
  }, 60000);
  timer.unref();
  const checks = new Map<string, Promise<boolean>>();
  await ctx.route("**/*", async (r) => {
    const u = new URL(r.request().url());
    const key = u.origin;
    if (!checks.has(key)) checks.set(key, safe(u.href));
    if (await checks.get(key)) await r.continue();
    else await r.abort();
  });
  await ctx.routeWebSocket("**/*", async (ws) => {
    if (await safe(ws.url().replace(/^ws/, "http"))) ws.connectToServer();
    else await ws.close();
  });
  const p = await ctx.newPage();
  s = { p, ctx, time: Date.now() };
  sessions.set(key, s);
  ctx.on("page", (page) => {
    if (ctx.pages().length > 8) void page.close();
    else if (s) s.p = page;
  });
  return s;
}
const delay = (n: number) => new Promise((r) => setTimeout(r, n));
export async function POST(req: Request) {
  try {
    const { key, op, value = "", x, y } = await req.json();
    if (
      !/^[a-f0-9-]{36}$/.test(key) ||
      typeof value !== "string" ||
      value.length > 3500
    )
      throw Error("参数不正确");
    const s = await session(key);
    let p = s.p;
    const ctx = s.ctx;
    let note = "";
    if (op === "open" || op === "new") {
      if (!(await safe(value)))
        throw Error(
          "目标地址被拦截：仅允许访问可解析的公网 HTTP/HTTPS 网址（私网地址或域名解析失败）",
        );
      if (op === "new" && ctx.pages().length < 8) s.p = p = await ctx.newPage();
      if (/\.pdf(\?|$)/i.test(value)) {
        const res = await ctx.request.get(value, {
          maxRedirects: 0,
          timeout: 12000,
        });
        if (!res.ok() || Number(res.headers()["content-length"]) > 15000000)
          throw Error("PDF 过大或无法读取");
        const doc = await pdf(await res.body(), { max: 60 });
        await p.goto("about:blank");
        await p.setContent(
          '<title>PDF 文档</title><pre style="white-space:pre-wrap;padding:24px;font:20px/1.6 sans-serif"></pre>',
        );
        await p
          .locator("pre")
          .evaluate((e, t) => (e.textContent = t), doc.text);
        await p.evaluate((v) => (document.title = v), value);
      } else {
        await p.goto(value, { waitUntil: "commit", timeout: 14000 });
        await p
          .waitForLoadState("domcontentloaded", { timeout: 3500 })
          .catch(() => {});
      }
    } else if (op === "click") await p.mouse.click(x, y);
    else if (op === "link") {
      const a = p.locator("a[href]").filter({ visible: true });
      const i = await a.evaluateAll(
        (es, v) => es.findIndex((e) => (e as HTMLAnchorElement).href === v),
        value,
      );
      if (i < 0) throw Error("链接已变更");
      await a.nth(i).click({ timeout: 3000 });
    } else if (op === "scroll") await p.mouse.wheel(0, y);
    else if (op === "type") await p.keyboard.insertText(value);
    else if (
      op === "key" &&
      [
        "Enter",
        "Backspace",
        "Tab",
        "Escape",
        "ArrowDown",
        "ArrowUp",
        "Control+a",
      ].includes(value)
    )
      await p.keyboard.press(value);
    else if (op === "search" || op === "ask") {
      const box = p.locator(
        op === "ask"
          ? "[contenteditable=true]:visible,textarea:visible"
          : "input[type=search]:visible,input[placeholder*=搜]:visible,input[placeholder*=代码]:visible,input[placeholder*=Search]:visible,input[type=text]:visible,input:not([type]):visible,textarea:visible,[contenteditable=true]:visible",
      );
      if (!(await box.count()))
        await p
          .getByText(/^(Search|搜索)$/)
          .first()
          .click({ timeout: 1800 })
          .catch(() => {});
      await box
        .first()
        .waitFor({ state: "visible", timeout: 3000 })
        .catch(() => {});
      if (!(await box.count()))
        throw Error("未检测到可用输入框，请手动定位或检查登录状态");
      await box.first().click();
      await delay(200);
      await p.keyboard.press("Control+a");
      await p.keyboard.insertText(value);
      await delay(850);
      await p.keyboard.press("Enter");
      await delay(1700);
    } else if (op === "back") await p.goBack({ waitUntil: "commit" });
    else if (op === "forward") await p.goForward({ waitUntil: "commit" });
    else if (op === "reload") await p.reload({ waitUntil: "commit" });
    else if (op === "switch" && ctx.pages()[x]) {
      s.p = p = ctx.pages()[x];
      await p.bringToFront();
    } else if (op === "close" && ctx.pages().length > 1) {
      await p.close();
      s.p = p = ctx.pages().at(-1)!;
    }
    await delay(
      op === "ask"
        ? 4800
        : op === "scroll" || op === "type" || op === "key"
          ? 270
          : op === "open" || op === "new"
            ? 1600
            : 850,
    );
    p = s.p;
    if (p.url().includes("lshq"))
      await p
        .waitForFunction(
          () =>
            Array.from(document.querySelectorAll("tr")).some((r) =>
              /^\d{4}-\d\d-\d\d$/.test(r.cells[0]?.textContent?.trim() || ""),
            ),
          null,
          { timeout: 5000 },
        )
        .catch(() => {});
    if (op === "search" || op === "new" || op === "open")
      await p
        .waitForFunction(
          () => document.body?.innerText?.trim().length > 100,
          null,
          { timeout: 2600 },
        )
        .catch(() => {});
    if (op === 'open' || op === 'new') {
      if (new URL(p.url()).pathname === '/') {
        await p.locator('input[placeholder]:visible,input[type=search]:visible,textarea:visible,[contenteditable=true]:visible').first().waitFor({timeout:1800}).catch(()=>{});
        await delay(350);
      }
    }
    if (op === 'search' || op === 'link') {
      await p.waitForLoadState('domcontentloaded',{timeout:3000}).catch(()=>{});
      await p.waitForFunction(()=>document.body?.innerText.length>100 && !/(加载中|正在加载|Loading)\s*[.…。]/i.test(document.body.innerText),null,{timeout:3800}).catch(()=>{});
      await delay(650);
    }
    const data = await p.evaluate(() => {
      const links = Array.from(document.links)
        .filter((a) => /^https?:/.test(a.href) && a.textContent?.trim())
        .slice(0, 2200)
        .map((a) => [a.textContent!.trim().slice(0, 100), a.href]);
      const rows = Array.from(document.querySelectorAll("tr,[role=row]"))
        .filter(
          (e) => e.getBoundingClientRect().height > 0 && !e.querySelector("tr"),
        )
        .slice(0, 400)
        .map((e) =>
          Array.from(e.children)
            .slice(0, 20)
            .map(
              (c) => (c as HTMLElement).innerText?.trim().slice(0, 120) || "",
            ),
        )
        .filter((a) => a.length > 1);
      const main = document.querySelector("main,article") || document.body;
      const clone = main.cloneNode(true) as HTMLElement;
      clone
        .querySelectorAll("script,style,noscript,template,svg")
        .forEach((e) => e.remove());
      const text = document.body.innerText;
      return {
        text: (/\bfunction\s*\(|biz_Name|document\.write/.test(text)
          ? clone.textContent || ""
          : text
        ).slice(0, 80000),
        links,
        rows,
        title: document.title,
        url: location.href === "about:blank" ? document.title : location.href,
        search: !!document.querySelector(
          "input[type=search],input[type=text],input[placeholder],textarea,[contenteditable=true]",
        ),
      };
    });
    const image = (
      await p.screenshot({ type: "jpeg", quality: 83, timeout: 6000 })
    ).toString("base64");
    return Response.json({
      ...data,
      image,
      note,
      tabs: ctx.pages().map((v) => v.url()),
      active: ctx.pages().indexOf(p),
    });
  } catch (e) {
    const msg = String((e as Error)?.message || e || "未知错误").slice(0, 180);
    console.warn("[FinPilot browser]", msg);
    let error: string;
    if (/[\u4e00-\u9fff]/.test(msg)) {
      error = msg.slice(0, 140);
    } else if (
      /Timeout|timed out|timeout/i.test(msg) &&
      !/launch|browser/i.test(msg)
    ) {
      error = `页面响应超时：${msg.slice(0, 90)}`;
    } else if (
      /launch|browserType|executable|ENOENT|EACCES|al2023|libnss|Target closed|crash/i.test(
        msg,
      )
    ) {
      error = `内置 Chromium 启动失败：${msg.slice(0, 110)}（请检查浏览器依赖与运行环境）`;
    } else if (
      /ENOTFOUND|EAI_AGAIN|getaddrinfo|ERR_NAME_NOT_RESOLVED|ERR_CONNECTION|ERR_INTERNET|ERR_PROXY|net::ERR_/i.test(
        msg,
      )
    ) {
      error = `网络连接失败：目标站点不可达或被当前环境出站策略拦截（${msg.slice(0, 110)}）`;
    } else {
      error = `网页访问失败（真实原因）：${msg.slice(0, 120)}`;
    }
    return Response.json({ error });
  }
}
