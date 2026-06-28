/**
 * Main app chunk — same pattern as Solid lazy(() => import('./Feature'))
 */
export const state = { count: 0 }

export function init() {
  console.log('[main] loaded')
}

export async function loadFeature() {
  const { activate } = await import('./feature.js')
  activate()
}

init()
