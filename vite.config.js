import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import importMaps from 'vite-plugin-shopify-import-maps'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

/**
 * Minimal config mirroring ns-hybrid-cart:
 * - vite-plugin-shopify-import-maps with bareModules
 * - Rolldown code splitting groups
 * - Plain dynamic import() (Solid lazy uses the same pattern)
 */
export default defineConfig({
  plugins: [
    importMaps({
      themeRoot: __dirname,
      snippetFile: 'importmap.liquid',
      bareModules: {
        defaultGroup: '@repro',
        groups: {}
      },
      modulePreload: false
    })
  ],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    minify: true,
    rolldownOptions: {
      input: {
        entry: path.resolve(__dirname, 'src/entry.js')
      },
      output: {
        codeSplitting: {
          groups: [
            { name: 'runtime', test: /preload-helper/, priority: 40 },
            {
              name: 'main',
              test: (id) => /[\\/]src[\\/]main\.js/.test(id),
              priority: 10
            }
          ]
        },
        entryFileNames: 'repro_[name].js',
        chunkFileNames: 'repro_[name].js',
        assetFileNames: 'repro_[name].[ext]'
      }
    }
  }
})
