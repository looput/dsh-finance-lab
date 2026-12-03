# DSH Finance

> Turn DeepSeek Harness from “look up a quote” into a practical market, portfolio, and research workspace.

[中文版](./README.md) · [MIT License](./package.json)

DSH Finance is a financial research plugin for DeepSeek Harness. It covers A-shares, Hong Kong and US stocks, funds, macro data, and financial news, with a dockable finance panel. Data is sourced per capability from the local WeStock CLI or public HTTP providers; holdings, watchlists, and research records are stored locally.

<img width="1331" height="804" alt="DSH Finance panel" src="https://github.com/user-attachments/assets/3fa063b1-22ef-404b-8fb9-1d230b7e66c0" />

## Contents

[Quick start](#quick-start) · [Personal home](#personal-investment-home-mvp) · [What you can do](#what-you-can-do) · [Panel overview](#core-experience) · [Finance tools](#finance-tools-for-models) · [Configuration](#configuration-and-data) · [Tests](#availability-tests) · [Sources and boundaries](#sources-and-boundaries)

## Quick start

### 1. Install and build

Requires Node.js `^22.19` or `>=24.2` (the dsh bin relies on `import.meta.main`; 24.0/24.1 make the CLI exit silently):

```bash
cd dsh-finance-lab
corepack pnpm install
corepack pnpm run build
```

The repository pins pnpm in `package.json`; use Corepack to select that version. npm may report `ERESOLVE` for the DSH peer dependency combination. Avoid enabling `legacy-peer-deps`, which skips peer dependency resolution.

### 2. Probe public data sources first

Eastmoney, Tencent, Yahoo, and DuckDuckGo are public sources and may be affected by network conditions, anti-bot controls, or rate limits. Run a probe on first use; the plugin loads the report at startup and prefers healthy providers:

```bash
corepack pnpm run probe

# Customize the report path and request gap
corepack pnpm exec tsx scripts/probe_sources.ts \
  --out data/probe-report.json \
  --gap-sec 3

# Probe one capability.provider pair
corepack pnpm exec tsx scripts/probe_sources.ts --only kline.em_kline
```

The report is written to `data/probe-report.json` by default. If all public providers for a capability are unavailable, the corresponding tool reports that it is unavailable; local portfolio CRUD still works.

### 3. Connect to DeepSeek Harness

Register the current project directory in the `web` profile (`dsh plugin` runs pnpm inside the profile; the CLI version must match the plugin's dependencies, i.e. `0.2.0-rc.2` for this repository):

```bash
npx @deepseek-ai/dsh@0.2.0-rc.2 plugin \
  --profile web add /absolute/path/to/dsh-finance-lab
npx @deepseek-ai/dsh@0.2.0-rc.2 web
```

`dsh web` is shorthand for `dsh --profile web`: the profile is the first positional argument and every other argument is forwarded to the app.

For local development, you can also run:

```bash
bash scripts/dev_web.sh
```

If you need the development overlay with absolute paths (host half only, no panel client bundle):

```bash
npx @deepseek-ai/dsh@0.2.0-rc.2 web --patch ./cordis.dev.yml
```

After registration, open **📈 Finance Panel** in the lower-left corner of Harness. The home page's quick setup asks only for an investment goal and approximate horizon; risk tolerance, drawdown, and currency are optional.

## Personal investment home (MVP)

- **Quick setup:** enter an investment goal and approximate horizon; risk tolerance, maximum drawdown, and base currency are optional.
- **Review loop:** record a thesis, verification metrics, and falsification conditions; generate a sourced weekly review and make the decision yourself. Reviews are user-triggered, not an automatic trading workflow.
- **Safe writes:** holdings imports and thesis changes require preview and confirmation. Returns stay in their original currencies when reliable FX data is unavailable.
- **Clear navigation:** primary areas are Overview, Holdings, Research, Follow, and Settings. Research and Settings reveal contextual sub-pages; the home area groups Overview, Profile & Theses, Weekly Review, and Pending Approvals.
- **Explicit delivery:** choose the target Harness session before sending a panel task; the panel reports whether it was sent or copied.

```mermaid
flowchart LR
  A[Set goal and horizon] --> B[Record investment thesis]
  B --> C[Prepare weekly evidence cards]
  C --> D[Agent interprets evidence]
  D --> E{User review}
  E -->|Keep / defer| F[Record decision]
  E -->|Propose revision| G[Preview before and after]
  G -->|Confirm| H[Save new version]
  G -->|Cancel| F
```

## What you can do

- **Track multiple markets**: quotes, K-lines, sample lists, and symbol resolution for A-shares, Hong Kong stocks, US stocks, and public funds.
- **Move from data to signals**: calculate MA, MACD, RSI, and KDJ locally; inspect financial indicators, indices, and sector boards.
- **Follow the market narrative**: read China CPI/PPI/PMI/GDP/M2, market flashes, stock news, and search the web through DuckDuckGo without an API key.
- **Manage a personal portfolio**: maintain holdings and watchlists, calculate value and P&L, and inspect asset/market allocation plus top-1, top-3, and HHI concentration.
- **Run structured research**: built-in market, fundamentals, macro, fund, news, and risk-management playbooks can be delegated to DSH subagents and combined into one report.

## Core experience

### Panel overview

Open **📈 Finance Panel** from the sidebar. Primary navigation is organized around the user's task; only areas with multiple destinations show a second level:

| Area | Includes |
| --- | --- |
| Overview | Profile setup, investment theses, weekly reviews, and pending approvals |
| Holdings | P&L, portfolio value, stock/fund allocation, and concentration analysis |
| Research | Quotes, fund rankings, company/fund dossiers, news, macro data, discovery, and the research library |
| Follow | Institutional and public-filing tracking, with updates reviewed in chat |
| Settings | Data providers, local and remote skills, and interface health/MCP sources |
| Shared controls | Resizable panel, reminders, and explicit chat-session delivery target |

You can also give the Agent a holdings screenshot and let it write the recognized positions through `import_holdings`; the panel refreshes afterward. Click any stock or fund in your holdings/watchlist to open a full AI analysis. Generation starts only after that explicit click, the report is cached locally, and you can regenerate it on demand. The plugin only changes local portfolio data. It does not place trades.

### Bidirectional panel ↔ chat channel

The panel and the model stay in sync in both directions:

- **Panel → chat**: clicking a holding/watch item injects the analysis task into the current Harness session.
- **Chat → panel**: tool-side mutations (holdings, watchlist, analysis cache, provider policy, skill toggles) are pushed to the panel instantly through a server event bus (`GET api/events`, SSE) instead of waiting for polling; the model can also call `panel_navigate` to switch pages, focus a symbol in the Quotes K-line workspace, or open an AI analysis directly.
- The 60s poll remains as a fallback; EventSource reconnects automatically.

### What-if rebalance simulation

`simulate_rebalance` runs a **pure simulation** over local holdings — it never edits the portfolio file or places orders:

- **trades mode**: an explicit buy/sell list (sells first, cash constraints, oversells clamped);
- **targets mode**: target weights (percent of holdings value + available cash) are converted into trades automatically;
- Output: before/after total value, cash, weights, top1/top3, HHI, per-currency exposure, plus all warnings and basis caveats (fills at latest price, no slippage/fees, no FX conversion across currencies).

### Finance tools for models

The full catalog is not added to the initial model context. Start with `finance_find_tools` and search in natural language (for example, “compare two funds' risk” or “check portfolio concentration”); it loads at most five relevant tool definitions. Then call the returned native tools. Search again when the task crosses into another domain. Local finance tools and external MCP tools use the same on-demand flow.

```mermaid
flowchart LR
  A[New session: search + panel tools] --> B[Search for the task]
  B --> C[Load up to 5 relevant schemas]
  C --> D[Call native tools]
  D -->|New task domain| B
```

| Area | Tools | Capabilities |
| --- | --- | --- |
| A-shares | `get_realtime_quote` · `get_stock_kline` · `search_stock` · `get_stock_list` | Quotes, daily/weekly/monthly K-lines, and sample-list search |
| A-shares | `get_market_overview` · `get_financial_indicators` · `get_sector_board` | Indices, financial indicators, and sector boards |
| Hong Kong | `get_hk_quote` · `get_hk_kline` · `get_hk_list` | Quotes, K-lines, and sample lists |
| US stocks | `get_us_quote` · `get_us_kline` | Yahoo-first quotes and K-lines with Eastmoney fallback |
| Funds | `get_fund_quote` · `get_fund_kline` · `get_fund_rank` | NAV, historical NAV trends, and category rankings |
| General | `search_symbol` · `get_stock_info` | Cross-market symbol resolution, profiles, and market caps |
| Research | `calculate_technical_indicators` · `get_macro_china` | MA/MACD/RSI/KDJ and China macro series |
| News | `get_market_news` · `get_stock_news` · `web_search` | Market flashes, stock news, and free web search |
| Portfolio | `get_portfolio` · `analyze_portfolio` · `upsert_holding` · `import_holdings` · `remove_holding` · `save_position_analysis` | CRUD, bulk import, P&L, risk analysis, and analysis caching |
| Simulation | `simulate_rebalance` | What-if rebalancing (trade list or target weights) with before/after weights, HHI, and per-currency exposure |
| Panel | `panel_navigate` | Switch the finance panel to a tab from chat, focus a symbol, or open its AI analysis |
| Watchlist | `add_watchlist` · `remove_watchlist` · `get_portfolio_file` | Local stock/fund watchlists and file access |
| Operations | `probe_finance_sources` | Serial endpoint checks and provider fallback ordering |

## Configuration and data

The default configuration is in `cordis.patch.yml`:

| Option | Default | Description |
| --- | --- | --- |
| `cacheTtlSec` | `300` | Provider cache lifetime |
| `requestGapMs` | `3000` | Gap between public requests |
| `httpTimeoutMs` | `30000` | Per-request timeout |
| `dataDir` | `data` | Root directory for every file the plugin writes (portfolio, probe report, analysis cache, history, provider/skill policy, MCP secrets) |
| `probeReportPath` | empty → `<dataDir>/probe-report.json` | Provider probe report |
| `portfolioPath` | empty → `<dataDir>/portfolio.json` | Local holdings/watchlist file |
| `panelOpen` | unset | Whether to open the finance panel (volatile, see below) |
| `panelDocked` | unset | Whether the panel starts docked (volatile, see below) |

A relative `dataDir` resolves from the plugin package directory. When the same source checkout is linked into more than one dsh profile, point `dataDir` at a per-profile directory (or give `portfolioPath` / `probeReportPath` absolute paths), otherwise those profiles share one data set. These files are local runtime data and are ignored by Git.

`panelOpen` / `panelDocked` are declared **volatile** in the Config schema: dsh 0.2.0 surfaces only volatile fields in its configuration forms and stores them in the profile's user layer (`$DSH_HOME/profiles/<name>/cordis.patch.yml`). The panel trigger reads and writes that entry through `ctx.configForms`, so the open/docked state survives a reload; every other field is ordinary composition configuration and a change re-applies the entry.

## Availability tests

The repository includes a serial test set covering A-shares, Hong Kong stocks, US stocks, cross-market resolution, and web search:

```bash
corepack pnpm run test:avail

# Test one group
corepack pnpm run test:avail -- --group us
# Available groups: ashare, hk, us, tools, search
```

## Sources and boundaries

- The runtime does not depend on the Python `akshare` package. Endpoint shapes are aligned with [AkShare](https://github.com/akfamily/akshare), with source notes kept in `src/data/providers.ts`.
- The WeStock CLI (Tencent QStock, no authentication) is preferred for supported quotes, K-lines, and broker research. Without it, most quote, financial, and news capabilities fall back to public HTTP providers; broker reports remain unavailable. US stocks use Yahoo Finance first with Eastmoney fallback. Web search uses DuckDuckGo.
- Providers fall back independently per capability. Public sources do not guarantee stability or complete coverage; interpret results together with timestamps, market conditions, and provider health.
- This project is for research and portfolio record-keeping, not investment advice. It does not connect to a broker or place orders.

## Project structure

```text
src/                  Plugin service, providers, model tools, and finance panel
src/panel-bus.ts      Event bus behind the bidirectional panel ↔ chat channel (SSE push)
src/rebalance.ts      What-if rebalance simulation engine (pure, never edits holdings)
src/mcp/              External MCP source bridging (Miaoxiang HTTP / Yingmi CLI) + token hot reload
src/tools/lazy.ts     On-demand tool catalog, finance_find_tools search, and MCP prompt activation
src/history/          Local history store (K-line / earnings / dividends) and sync
skills/               Finance, portfolio, strategy, risk, and research playbooks
scripts/              Provider probes, availability tests, and local web launcher
cordis.patch.yml      Harness registration and default configuration
```
