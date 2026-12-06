import { RECORDING_TIME_ZONE } from '@/lib/dates'

// the arena's wall clock, same zone the recording times are composed in
const dateFormat = new Intl.DateTimeFormat('pt-BR', {
  timeZone: RECORDING_TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})
const timeFormat = new Intl.DateTimeFormat('pt-BR', {
  timeZone: RECORDING_TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
})

export const currencyFormat = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

// an empty or invalid instant stays a visible gap, never a made-up "now"
export function formatInstant(
  iso: string,
): { date: string; time: string } | null {
  const instant = iso ? new Date(iso) : null
  if (!instant || Number.isNaN(instant.getTime())) return null
  return { date: dateFormat.format(instant), time: timeFormat.format(instant) }
}
