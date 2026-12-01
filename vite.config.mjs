import { existsSync } from 'node:fs'
import { defineConfig } from 'vite'

const catalogArtBases = []
if (existsSync(new URL('./public/art/hd/', import.meta.url))) catalogArtBases.push('/art/hd/')
if (existsSync(new URL('./public/catalog-art/manifest.json', import.meta.url))) catalogArtBases.push('/catalog-art/')
if (process.env.ROTFINDERS_HOSTED_ART === '1') catalogArtBases.push('https://www.rotfinders.com/assets/rots/')

export default defineConfig({
  define: {
    __CATALOG_ART_BASES__: JSON.stringify(catalogArtBases),
  },
})
