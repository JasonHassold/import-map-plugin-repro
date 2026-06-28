/**
 * Lazy feature chunk — statically imports main (circular graph, like hybrid cart).
 */
import { state } from './main.js'

export function activate() {
  state.count++
  console.log('[feature] loaded, count:', state.count)
}
