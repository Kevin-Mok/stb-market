// Fully transparent RGB is arbitrary. Measure visible color and opacity at each boundary.
export function sourcePixelSize(rgba, size) {
  const columns = new Float64Array(size), rows = new Float64Array(size)
  function difference(i, j) {
    const a = rgba[i + 3], b = rgba[j + 3]
    return Math.abs(a - b) + (Math.abs(rgba[i] * a - rgba[j] * b) +
      Math.abs(rgba[i + 1] * a - rgba[j + 1] * b) + Math.abs(rgba[i + 2] * a - rgba[j + 2] * b)) / 255
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4
    if (x) columns[x] += difference(i, i - 4)
    if (y) rows[y] += difference(i, i - size * 4)
  }
  // Only reduce when block boundaries dominate both axes and align with the canvas origin.
  for (const factor of [6, 5, 4, 3, 2]) {
    if (size % factor) continue
    const aligned = [rows, columns].every(lines => {
      let boundary = 0, total = 0
      for (let i = 1; i < size; i++) {
        if (i % factor === 0) boundary += lines[i]
        total += lines[i]
      }
      return total > 0 && boundary / total > 0.68
    })
    if (aligned) return factor
  }
  return 1
}
