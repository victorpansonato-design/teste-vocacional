import { defineConfig, type Plugin } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// A single HTML file cannot rely on the HTTP cache to share URLs between CSS
// and Three. Bind the same imports once, including when opening ?atelier.
const offlineAssets: Plugin = {
  name: 'altitude-offline-assets',
  apply: 'build',
  enforce: 'pre',
  transform(code, id) {
    if (!id.endsWith('.css')) return
    return code.replace(/url\(['"]?\.\/texturas\/(vale|pins)\.webp['"]?\)/g, 'var(--altitude-$1)')
  },
  generateBundle: {
    order: 'post',
    handler(_, bundle) {
      // Fontsource includes legacy WOFF alongside WOFF2 for each face.
      for (const file of Object.values(bundle)) {
        if (file.type !== 'asset' || !file.fileName.endsWith('.css') || typeof file.source !== 'string') continue
        file.source = file.source.replace(
          /(format\(["']?woff2["']?\)),\s*url\(data:font\/woff;base64,[\w+/=]+\)\s*format\(["']?woff["']?\)/g,
          '$1',
        )
      }
    },
  },
}

export default defineConfig({
  server: { fs: { allow: ['../..'] } },
  plugins: [offlineAssets, viteSingleFile()],
  build: { target: 'es2022', modulePreload: false },
})
