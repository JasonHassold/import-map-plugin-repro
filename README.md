# vite-plugin-shopify-import-maps — dynamic import bug

Minimal reproduction for [vite-plugin-shopify-import-maps](https://github.com/slavafyi/vite-plugin-shopify-import-maps) when using dynamic `import()` with `bareModules` and Vite 8/Rolldown code splitting.

## The issue

After build, dynamic imports stay as relative paths:

```js
import("./repro_main.js")  // actual
import("@repro/main")       // expected
```

Static imports between chunks are rewritten correctly. Dynamic imports are not, so lazy-loaded chunks bypass the import map and fail to resolve on Shopify's CDN.

## Why

In [`src/bare-modules.ts`](https://github.com/slavafyi/vite-plugin-shopify-import-maps/blob/main/src/bare-modules.ts), `generateBundle` uses `es-module-lexer` to find imports and looks up each target in `moduleSpecifierMap` via `path.parse(n).base`.

Vite/Rolldown emits dynamic imports as template literals (`` import(`./repro_main.js`) ``). For these, `es-module-lexer` often leaves `n` undefined while still providing valid `s`/`e` offsets. The lookup fails and the import is skipped.

## Reproduce

```bash
npm install
npm run build
npm run verify   # exits 1 when the bug is present
```

## Suggested fix

In `bare-modules.ts` → `generateBundle`, resolve the target filename when `n` is missing:

```ts
for (let { s, e, d, n } of imports) {
  let name = path.parse(n ?? '').base

  if (!name && d > -1) {
    const raw = chunk.code.slice(s, e).replace(/^[`'"]|[`'"]$/g, '')
    name = path.parse(raw).base
  }

  const specifier = moduleSpecifierMap.get(name)
  // ... existing overwrite logic
}
```

This uses the literal already present in the chunk source (via `s`/`e`) instead of relying on `n`, then rewrites it to the bare specifier from `moduleSpecifierMap` as static imports already do.
