const artwork = ['shark-runner', 'melon-elephant', 'coffee-dancer', 'cactus-herd', 'sky-glider', 'propeller-axolotl', 'cloud-sheep', 'rocket-bird', 'jetzilla', 'skibidi-toilet', 'cerberus', 'kitsune', 'kingorilla', 'dragonini-ananasini', 'cocofanto-elefanto'] as const
const tints: Record<string,string> = {
  gold:'sepia(.92) saturate(2.6) hue-rotate(358deg)',
  golden:'sepia(.92) saturate(2.6) hue-rotate(358deg)',
  diamond:'sepia(.8) saturate(2.4) hue-rotate(143deg)',
  rainbow:'saturate(1.85) hue-rotate(43deg)',
  darkness:'grayscale(.35) brightness(.55) saturate(1.7)',
  magical:'sepia(.6) saturate(2.4) hue-rotate(228deg)',
  ice:'sepia(.74) saturate(2) hue-rotate(155deg) brightness(1.18)',
  fire:'sepia(.85) saturate(3.4) hue-rotate(330deg)',
  lava:'sepia(.8) saturate(3.8) hue-rotate(330deg)',
  galaxy:'sepia(.7) saturate(2.1) hue-rotate(225deg)',
}
export function artUrl(art:number) {
  if (art === 99) return '/art/catalog-placeholder.svg'
  const slug = artwork[Math.abs(Math.trunc(art)) % artwork.length] ?? artwork[0]
  return '/art/'+slug+'.png'
}
export function Art({art,mutation=''}:{art:number,mutation?:string}) {
  const slug = artwork[Math.abs(Math.trunc(art)) % artwork.length] ?? artwork[0]
  return <img className="item-art" src={artUrl(art)} alt={art === 99 ? 'Catalog artwork unavailable' : slug.replaceAll('-',' ')} width="640" height="480" style={{objectFit:'contain',maxWidth:'100%',maxHeight:'100%',filter:art === 99 ? undefined : tints[mutation.toLowerCase()]}} />
}
