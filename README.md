# vite-plugin-shopify-import-maps — dynamic import reproduction

Minimal reproduction of the code-splitting issue seen in [ns-hybrid-cart](https://github.com/Negative-Space-Dev/ns-hybrid-cart) when using **plain `import()`** (including Solid's `lazy(() => import('./Component'))`).

No Shopify theme, SolidJS, or Liquid required — only Vite 8 + `vite-plugin-shopify-import-maps`.

## The issue

After build, **dynamic** `import()` calls are left as **relative paths**:

```js
import("./repro_main.js")
```

They should be rewritten to **import map bare specifiers**:

```js
import("@repro/main")
```

Static imports between chunks are often rewritten correctly. **Dynamic** imports are not — so lazy-loaded chunks fail to resolve reliably on Shopify's CDN (and break when the plugin's import map is the intended resolution mechanism).

This matches real-world output from ns-hybrid-cart, e.g. `NSHC_entry.min.js`:

```js
import(`./NSHC_main.min.js`)  // bug — should be import("NSHC/main")
```

## Why it happens (brief)

1. Vite/Rolldown emits dynamic imports as template literals: `` import(`./repro_main.js`) ``
2. The plugin's `bare-modules` hook uses `es-module-lexer` to find imports to rewrite
3. For these dynamic imports, `n` (module specifier) is often `undefined`
4. The rewriter skips them → relative paths ship in production

A partial fix exists in ns-hybrid-cart's `patches/vite-plugin-shopify-import-maps@0.7.3.patch` (extract specifier from template literal when `n` is missing).

## Reproduce

```bash
npm install   # or bun install / pnpm install
npm run build
npm run verify
```

`verify` exits **1** when the bug is present (relative dynamic imports in `dist/`).

## Expected vs actual

| | Expected (`npm run verify` passes) | Actual (today) |
|---|---|---|
| Entry → main | `import("@repro/main")` | `import("./repro_main.js")` |
| Main → feature | `import("@repro/feature")` | `import("./repro_feature.js")` |
| Import map | Used at runtime | Bypassed for lazy chunks |

## Source layout (mirrors hybrid cart)

```
src/entry.js    → await import('./main.js')     (like entries/entry.ts)
src/main.js     → await import('./feature.js')  (like Solid lazy())
src/feature.js  → import from './main.js'       (static; usually rewritten OK)
```

## Real-world impact

- **ns-hybrid-cart** — cart UI lazy-loads via `import('../components/main')` and `lazy(() => import('./PreCartUpsells'))`
- Any Shopify theme using Vite 8/Rolldown + this plugin + standard dynamic imports (not only `import.meta.glob`)

## Suggested fix

In `bare-modules` `generateBundle`, when `d > -1` (dynamic import) and `n === undefined`, parse a static template literal / string literal specifier from the chunk source (see patch in ns-hybrid-cart), then rewrite to the bare specifier from `moduleSpecifierMap` as today.

## Environment

- vite@8.1.0
- vite-plugin-shopify-import-maps@0.7.3
- Node 20+
