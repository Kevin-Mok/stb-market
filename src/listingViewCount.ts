import { prefix } from './store.ts'

export function recordListingView(storage: Pick<Storage, 'getItem' | 'setItem'>, id: string, day: string) {
  const key = prefix + 'views.' + id
  const raw = storage.getItem(key)
  let total = 1
  let today = 1
  if (raw) {
    try {
      const previous = JSON.parse(raw)
      if (previous && Number.isSafeInteger(previous.total) && previous.total >= 0 &&
          Number.isSafeInteger(previous.today) && previous.today >= 0 && previous.today <= previous.total) {
        total += previous.total
        if (previous.day === day) today += previous.today
      }
    } catch { /* Start a fresh count if an old record is unreadable. */ }
  }
  storage.setItem(key, JSON.stringify({ day, total, today }))
  return { total, today }
}
