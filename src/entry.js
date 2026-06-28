/**
 * Bootstrap chunk — same pattern as ns-hybrid-cart/entries/entry.ts
 * Dynamic import of the main app module on demand.
 */
let mainModule

export async function loadMain() {
  if (!mainModule) {
    mainModule = await import('./main.js')
  }
  return mainModule
}

loadMain()
