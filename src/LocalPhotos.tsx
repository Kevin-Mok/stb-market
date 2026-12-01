import { useRef, useState } from 'react'

async function thumbnail(file: Blob) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 16 * 1024 * 1024)
    throw Error('Choose a PNG, JPEG or WebP under 16 MB.')
  const bitmap = await createImageBitmap(file)
  try {
    const scale = Math.min(1, 600 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const ctx = canvas.getContext('2d')
    if (!ctx) throw Error('This browser could not prepare the photo.')
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/webp', 0.72)
  } finally {
    bitmap.close()
  }
}
export function LocalPhotos({ photos, onChange }: { photos: string[]; onChange: (next: string[]) => void }) {
  const input = useRef<HTMLInputElement>(null),
    locked = useRef(false),
    area = useRef<HTMLDivElement>(null)
  const [message, setMessage] = useState(''),
    [busy, setBusy] = useState(false)
  async function add(files: Blob[]) {
    if (locked.current || !files.length) return
    if (files.length + photos.length > 8) {
      setMessage('Choose up to eight photos per item.')
      return
    }
    setBusy(true)
    locked.current = true
    setMessage('Preparing photos…')
    try {
      const next = []
      for (const file of files) next.push(await thumbnail(file))
      onChange([...photos, ...next])
      setMessage('Photos added to this draft.')
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Could not load this photo.')
    } finally {
      locked.current = false
      setBusy(false)
    }
  }
  async function paste() {
    try {
      const clip = await navigator.clipboard.read(),
        files = []
      for (const item of clip) {
        const type = item.types.find((t) => ['image/png', 'image/jpeg', 'image/webp'].includes(t))
        if (type) files.push(await item.getType(type))
      }
      if (!files.length) {
        setMessage('Copy an image first, or choose Browse.')
        return
      }
      await add(files)
    } catch {
      area.current?.focus()
      setMessage('Paste an image here using Ctrl+V or ⌘V, or choose Browse.')
    }
  }
  return (
    <div
      className="local-photos"
      ref={area}
      tabIndex={-1}
      onPaste={(e) => {
        const files = Array.from(e.clipboardData.files)
        if (files.length) {
          e.preventDefault()
          void add(files)
        }
      }}
    >
      <small>Optional · up to 8 photos · {photos.length}/8</small>
      <div className="photo-buttons">
        <button type="button" disabled={busy || photos.length >= 8} onClick={() => input.current?.click()}>
          Browse
        </button>
        <button type="button" disabled={busy || photos.length >= 8} onClick={paste}>
          Paste
        </button>
      </div>
      <input
        type="file"
        hidden
        aria-label="Select local photos"
        accept="image/jpeg,image/png,image/webp"
        multiple
        ref={input}
        onChange={(e) => {
          const files = Array.from(e.target.files || [])
          e.target.value = ''
          void add(files)
        }}
      />
      {photos.length > 0 && (
        <div className="photo-thumbs">
          {photos.map((src, i) => (
            <figure key={i}>
              <img src={src} alt={'Local photo ' + (i + 1)} />
              <button
                disabled={busy}
                type="button"
                aria-label={'Remove photo ' + (i + 1)}
                onClick={() => onChange(photos.filter((_, n) => n !== i))}
              >
                ×
              </button>
            </figure>
          ))}
        </div>
      )}
      <p role="status">{message}</p>
    </div>
  )
}
