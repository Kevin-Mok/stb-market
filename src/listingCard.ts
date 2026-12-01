import { profileArtImages } from './ProfileAvatar'
import { artImages, hasCatalogArt } from './catalogArt'
import { formatIncome } from './income'
import type { Item } from './store'

export type CardLayout = 'single' | 'collage'

export async function renderListingCard(item: Item, layout: CardLayout, illustration: string, game: string, price: string) {
  const art = new Image()
  art.crossOrigin = 'anonymous'
  const cover = item.photos?.[0]
  let hasCover = Boolean(cover)
  art.src = cover || illustration
  try {
    await art.decode()
  } catch (error) {
    if (!cover) throw error
    hasCover = false
    art.src = illustration
    await art.decode()
  }

  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = layout === 'single' ? 1350 : 1080
  const ctx = canvas.getContext('2d')
  if (!ctx) throw Error('Image export unavailable')
  const w = canvas.width, h = canvas.height
  const accent = item.game === 'stb' ? '#ff5067' : '#67b2ff'
  const surface = item.game === 'stb' ? '#4a2436' : '#20395b'

  const text = (value: string, x: number, y: number, size: number, color: string, width: number, weight = 700) => {
    ctx.font = weight + ' ' + size + 'px system-ui, sans-serif'
    const measured = ctx.measureText(value).width
    if (measured > width) {
      size = Math.max(Math.round(size * .7), Math.floor(size * width / measured))
      ctx.font = weight + ' ' + size + 'px system-ui, sans-serif'
      if (ctx.measureText(value).width > width) {
        while (value.length && ctx.measureText(value + '…').width > width) value = value.slice(0, -1)
        value += '…'
      }
    }
    ctx.fillStyle = color
    ctx.fillText(value, x, y)
  }

  ctx.fillStyle = '#10131a'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = accent
  ctx.fillRect(0, 0, w, 12)
  text('ROTFINDERS', 54, 86, 38, '#ffffff', 540, 900)
  ctx.textAlign = 'right'
  text(game.toUpperCase(), w - 54, 83, 26, accent, 440)
  ctx.textAlign = 'left'
  const picture = (x: number, y: number, width: number, height: number) => {
    const shade = ctx.createRadialGradient(x + width * .55, y + height / 2, 40, x + width / 2, y + height / 2, Math.max(width,height) * .68)
    shade.addColorStop(0, surface)
    shade.addColorStop(1, '#171b26')
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(x, y, width, height, 26)
    ctx.clip()
    ctx.fillStyle = shade
    ctx.fillRect(x, y, width, height)
    const scale = hasCover
      ? Math.max(width / art.naturalWidth, height / art.naturalHeight)
      : Math.min((width - 32) / art.naturalWidth, (height - 32) / art.naturalHeight)
    const aw = art.naturalWidth * scale, ah = art.naturalHeight * scale
    if (!hasCover) {
      const selected = artImages(item, undefined, hasCatalogArt).find(image => image.src === illustration)
      ctx.filter = selected?.filter || 'none'
    }
    ctx.drawImage(art, x + (width - aw) / 2, y + (height - ah) / 2, aw, ah)
    ctx.restore()
  }

  const details = [item.mutation, ...item.traits].filter(Boolean).join('  ·  ')
  const fields = [['TYPE', item.kind || 'Single item'], ['LEVEL', String(item.level)], ['INCOME', formatIncome(item.income)]]
  const saleType = item.status === 'sold' ? 'Sold' : item.mode === 'auction' ? 'Opening bid' : item.mode === 'trade' ? 'Open to trades' : 'Buy now'
  if (layout === 'single') {
    text(item.name, 54, 181, 65, '#ffffff', w - 108, 900)
    text(details, 55, 234, 30, '#cbd1dd', w - 110)
    const bottom = h - 405
    picture(48, 270, w - 96, bottom - 270)
    ctx.textAlign = 'center'
    fields.forEach(([label, value], i) => {
      const x = 48 + (i + .5) * (w - 96) / fields.length
      text(label, x, bottom + 55, 21, '#aeb9ca', 306)
      text(value || '—', x, bottom + 108, 41, i === 2 ? '#9fe8bc' : '#ffffff', 302)
    })
    text(saleType.toUpperCase(), w / 2, h - 223, 24, accent, w - 108)
    text(price, w / 2, h - 119, 88, '#ffffff', w - 108, 900)
  } else {
    // Discord's multi-image crop keeps the middle band. Keep the photo and listing essentials side by side.
    picture(48, 168, 486, 738)
    const x = 568, width = 462
    text(details, x, 291, 26, accent, width)
    text(item.name, x, 366, 51, '#ffffff', width, 900)
    fields.forEach(([label,value], i) => {
      const y = 451 + i * 83
      ctx.fillStyle = '#1b222e'
      ctx.beginPath()
      ctx.roundRect(x, y - 42, width, 68, 12)
      ctx.fill()
      ctx.textAlign = 'left'
      text(label, x + 15, y, 20, '#acb7c7', 112)
      ctx.textAlign = 'right'
      text(value, x + width - 15, y + 3, 33, i === 2 ? '#9fe8bc' : '#ffffff', width - 145)
    })
    ctx.textAlign = 'left'
    text(saleType.toUpperCase(), x, 735, 24, accent, width)
    text(price, x, 820, 69, '#ffffff', width, 900)
  }
  ctx.fillStyle = '#39404d'
  ctx.fillRect(54, h - 86, w - 108, 2)
  ctx.textAlign = 'left'
  ctx.save()
  ctx.beginPath()
  ctx.arc(85, h - 44, 30, 0, Math.PI * 2)
  ctx.clip()
  ctx.fillStyle = '#262a33'
  ctx.fillRect(55, h - 74, 60, 60)
  ctx.textAlign = 'center'
  text(item.owner.charAt(0).toUpperCase(), 85, h - 33, 34, '#ffffff', 55)
  for (const candidate of profileArtImages(item.owner)) {
    const portrait = new Image()
    portrait.crossOrigin = 'anonymous'
    portrait.src = candidate.src
    try { await portrait.decode() } catch { continue }
    const side = Math.min(portrait.naturalWidth, portrait.naturalHeight)
    ctx.drawImage(portrait, (portrait.naturalWidth - side) / 2, (portrait.naturalHeight - side) / 2, side, side, 55, h - 74, 60, 60)
    break
  }
  ctx.restore()
  text('SELLER', 130, h - 52, 17, '#aeb9ca', 110)
  text(item.owner, 130, h - 21, 30, '#ffffff', w - 184)

  return new Promise<Blob>((resolve, reject) => canvas.toBlob(blob =>
    blob ? resolve(blob) : reject(Error('PNG export unavailable')), 'image/png'))
}
