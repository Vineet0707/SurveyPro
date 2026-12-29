// Sample a smooth height field to trace original contour lines in the banner.
export function contours() {
  const lines = ['', '']
  const z = (x: number, y: number) =>
    10 * Math.sin(0.014 * x + 0.007 * y + 1.2 * Math.sin(y * 0.013)) +
    6 * Math.cos(0.025 * y + 0.8 * Math.sin(x * 0.03)) +
    3 * Math.sin(x * 0.022 - y * 0.017) +
    1.15 * Math.sin(x * 0.046 + y * 0.038) +
    0.6 * Math.sin(x * 0.067 - y * 0.042)
  for (let x = 0; x < 760; x += 4)
    for (let y = 0; y < 244; y += 4) {
      const pts = [
        [x, y],
        [x + 4, y],
        [x + 4, y + 4],
        [x, y + 4],
      ]
      const v = pts.map(([a, b]) => z(a, b))
      for (let h = Math.ceil(Math.min(...v)); h <= Math.max(...v); h++) {
        let start = true
        for (let k = 0; k < 4; k++) {
          const j = (k + 1) % 4
          if (v[k] < h === v[j] < h) continue
          const t = (h - v[k]) / (v[j] - v[k])
          lines[Number(h % 5 === 0)] +=
            (start ? 'M' : 'L') +
            pts[k].map((a, i) => (a + (pts[j][i] - a) * t).toFixed(1)).join(' ')
          start = !start
        }
      }
    }
  return lines
}
