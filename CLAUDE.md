# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Test/learning local MCP server (stdio transport) in TypeScript, built with the **official MCP TypeScript SDK v2** (`@modelcontextprotocol/server`, spec 2026-07-28), not the legacy v1 package `@modelcontextprotocol/sdk`.

It exposes four calculator tools, each taking two numbers `a` and `b` (`OperandsSchema`) and returning `{ result }` (`ResultSchema`):

- `add` (`src/mcp/tools/add.ts`): `a + b`.
- `subtract` (`src/mcp/tools/subtract.ts`): `a - b`.
- `multiply` (`src/mcp/tools/multiply.ts`): `a * b`.
- `divide` (`src/mcp/tools/divide.ts`): `a / b`; `b === 0` (including `-0`) → `DIVISION_BY_ZERO` tool error.

Any result that overflows to ±Infinity → `NON_FINITE_RESULT` tool error. All four share `registerBinaryOperation` (`src/mcp/tools/binary-operation.ts`) and the pure-computation annotations in `src/mcp/annotations.ts`.
Resource template `calc://constants/{name}` (`src/mcp/resources/constants.ts`, `CONSTANTS_TEMPLATE`): one read-only `application/json` resource per entry of `MATH_CONSTANTS` (`src/domain/constants.ts`: `pi`, `e`, `phi`, `sqrt2`, `ln2`, `ln10`), body `{ name, title, value, description }`. `list` enumerates them for `resources/list`; `complete.name` uses `constantNamesStartingWith` (prefix, case-insensitive); an unknown name throws the SDK's `ResourceNotFoundError` listing the available names (resources have no `isError` channel).

Two currency tools (`NETWORK_READ_ANNOTATIONS`: read-only, `openWorldHint`) backed by `https://cdn.moneyconvert.net/api/latest.json` (≈190 codes relative to USD: ISO 4217 plus crypto, metals and parallel markets such as `DOLARBLUE`):

- `get_exchange_rate` (`src/mcp/tools/get-exchange-rate.ts`): `{ currency, base = 'EUR' }` → `{ currency, currencyName, base, baseName, rate, updatedAt, source }`; `rate` is what 1 `currency` is worth in `base`.
- `convert_currency` (`src/mcp/tools/convert-currency.ts`): `{ amount ≥ 0, from, to }` → `{ amount, from, to, result, rate, updatedAt, source }`.

Codes share `currencyCode()` (`src/mcp/tools/currency-code.ts`: 2-10 letters, any case); the domain (`src/domain/currency.ts`) normalizes them, crosses rates through the table base and names currencies in Spanish with `Intl.DisplayNames` (falling back to the code). Unknown code → `UNKNOWN_CURRENCY`; no rates → `RATES_UNAVAILABLE`. Static resource `calc://currencies` (`src/mcp/resources/currencies.ts`): `{ updatedAt, source, currencies: [{ code, name }] }`.

No prompts, environment variables or data files. The currency tools are the only code that uses the network.

## Naming

- Full name `calc-service-mcp-typescript` (tool + implementation technology): folder, npm package, repository. Internal to development and deployment.
- Client-facing name `calc-service-mcp` (no technology): the `bin` key in `package.json`, `serverInfo.name` (`SERVER_NAME` reads that key), the server key in `.mcp.json` and in client configs (`claude mcp add calc-service-mcp ...`).

## Architecture

- `src/server.ts`: `createServer()` factory, plus `SERVER_NAME`/`SERVER_VERSION` from `package.json` and `SERVER_INSTRUCTIONS`. Transports call it once per connection (`serveStdio`) or per request (`createMcpHandler`), so it holds no shared mutable state. It takes `ServerDeps` (`{ rates: RatesProvider }`, defaulting to a new moneyconvert provider); transports pass their own context to the factory, so always wrap it: `() => createServer(deps)`.
- `src/services/moneyconvert.ts`: `RatesProvider` interface and `createMoneyConvertProvider({ fetch, now, url, ttlMs })`: fetches (5 s timeout), validates with Zod, caches the table for 5 minutes and keeps serving the previous one when a refresh fails. The cache lives in the provider, which `src/index.ts` creates once per process.
- `src/domain/`: pure domain code, no SDK imports (`calculator.ts`, `finite.ts`, `calculator-error.ts`, `constants.ts`, `currency.ts`). `src/mcp/`: thin adapters, one `registerXxx(server)` module per tool or resource under `src/mcp/tools|resources/`, called from `createServer`. Handlers delegate to the domain.
- `src/index.ts` only creates the rates provider, calls `serveStdio(() => createServer({ rates }))`, prints a banner to stderr and closes the handle on SIGINT/SIGTERM (with a 2 s forced exit as a safety net). It deliberately installs no `uncaughtException`/`unhandledRejection` handlers: Node's default (stack trace on stderr, exit code 1) lets the client see a crash. It is excluded from coverage, so keep logic out of it. It is exercised by `test/stdio.e2e.test.ts` against the compiled `dist/index.js`.
- Clients launch the compiled `node dist/index.js` (run `npm run build` after changes and reconnect in `/mcp`). Avoid `tsx` for clients: slower start and possible stdout noise.
- Tests mirror `src/` under `test/`. MCP-level tests use a real `Client` in-process through `createMcpHandler(() => createServer(deps)).fetch` (`startHarness()` in `test/helpers/harness.ts`, negotiates 2026-07-28); the e2e test spawns the stdio binary. Tests never use the network: `startHarness(deps?)` injects `fakeRates()` (the table in `test/fixtures/rates.ts`, an extract of a real API answer), and the provider tests inject `fetch` and `now`. Assert only stable currency names (`euro`, `peso mexicano`, `dólar estadounidense`): the rest depend on the ICU data of each Node version. The e2e test must not call the currency tools.

## Commands

```sh
npm ci
npm run lint            # biome check (format + lint)
npm run format          # biome check --write
npm run typecheck       # tsc --noEmit
npm run build           # tsc -p tsconfig.build.json -> dist/
npm test                # builds, then vitest run
npm run test:coverage   # builds, then vitest with 100% thresholds (what CI enforces)
npx vitest run test/server.test.ts      # single file (build first for the e2e test)
npx vitest run -t "reports its name"    # single test by name
npm run dev             # tsx watch src/index.ts
npm run inspector       # MCP Inspector on dist/index.js
```

## Conventions

- ESM only (`"type": "module"`, `module: nodenext`): relative imports use the `.js` extension; type-only imports use `import type` (`verbatimModuleSyntax`).
- Strict TypeScript (`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, ...). TypeScript 7 (native compiler).
- Schemas: Zod v4 via `import * as z from 'zod/v4'`, passed as `inputSchema`/`outputSchema` to `registerTool`; `.describe()` texts (in Spanish) are what the model reads.
- Tool results: return `structuredContent` (validated at runtime against `outputSchema`) plus a `content` text block with its JSON. Invalid arguments come back as `isError: true` results, not thrown errors.
- Business failures: throw `CalculatorError(code, detail)` (`src/domain/calculator-error.ts`) from the domain; its message is `CODE: detail`, and the SDK turns anything a tool handler throws into an `isError: true` result with that text, so handlers don't catch it. Add new codes to `CalculatorErrorCode`.
- Lint/format: Biome (`biome.json`); `npm run ci:lint` must be clean. `console.log` is forbidden: stdout carries JSON-RPC, log with `console.error`.
- Coverage: 100% statements/branches/functions/lines (`vitest.config.ts`).
- Dependencies are pinned to exact versions (`npm install -E`); `package-lock.json` is versioned. Node `>=22` (CI runs 22 and 24; `.nvmrc` is 24).
- Spell check: `.github/cspell.json` (`en,es`); add project words there. Local check: `npx -y cspell@8.19.4 --no-progress -c .github/cspell.json "**/*.md"`.
- Conventional Commits.

## Git workflow

The project is local for now (no GitHub remote). Once published, `main` is meant to be protected by a GitHub ruleset (no direct pushes, force pushes or deletion) and every change goes through a pull request:

1. Branch off `main` and commit there.
2. Push and open a PR whose title is a Conventional Commit (`gh pr create --fill`); it becomes the squash commit title on `main`.
3. Merge only when the required checks pass: `build`, `spell-check`, `semantic-pull-request`. No approvals are needed. `dependency-review` (license and vulnerability gate) runs on PRs but is not required.
4. Squash is the only merge method (`gh pr merge --squash --delete-branch`); the remote branch is deleted automatically.

## Agent skills and plugins

- `.claude/skills/` is managed by the `skills` CLI (state in `skills-lock.json`); don't edit by hand. Installed: `mcp-builder` (anthropics/skills: MCP server design and evaluations; see `reference/node_mcp_server_v2.md`) and `mcp-typescript-sdk-skills` (official SDK: Skills over MCP). Update with `npx skills update`; add with `npx skills add <owner/repo> --skill <name> -a claude-code`.
- `.claude/settings.json` enables the project plugins `mcp-server-dev` and `mcp-apps`.
- `.mcp.json` exposes the MCP docs server (`mcp-docs`) and this server (`calc-service-mcp`).
