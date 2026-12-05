// zero-padded ordinal for a row or a section: 1 -> "01"
export function formatIndex(value: number, width = 2): string {
  return String(value).padStart(width, '0')
}
