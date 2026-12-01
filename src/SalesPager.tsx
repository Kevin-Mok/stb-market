export default function SalesPager({ page, pages, label, change }: {
  page: number
  pages: number
  label: string
  change: (page: number) => void
}) {
  if (pages < 2) return null
  return <nav className="mk-pages" aria-label={label}>
    <button disabled={page === 1} onClick={() => change(page - 1)}>Previous</button>
    <span aria-live="polite">Page {page} of {pages}</span>
    <button disabled={page === pages} onClick={() => change(page + 1)}>Next</button>
  </nav>
}
