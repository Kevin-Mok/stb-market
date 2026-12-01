import { existsSync } from 'node:fs'
import { defineConfig } from 'vite'

const catalogArtBase = process.env.ROTFINDERS_HOSTED_ART === '1'
  ? 'https://www.rotfinders.com/assets/rots/'
  : existsSync(new URL('./public/catalog-art/manifest.json', import.meta.url)) ? '/catalog-art/' : ''

export default defineConfig({
  define: {
    __CATALOG_ART_BASE__: JSON.stringify(catalogArtBase),
  },
})
