// rn-01 keeps a replay for 7 days, so the date filter has a hard floor: an
// older day has nothing to return, and the ui says so instead of going empty
export const RETENTION_DAYS = 7

// the arena's wall clock, not the browser's: the columns data_geracao and
// hora_geracao carry no offset, so turning them into an instant requires a
// zone and that zone is the one the camera lives in. same value the backend
// uses in replays.controller.ts and management.controller.ts.
export const RECORDING_TIME_ZONE = 'America/Fortaleza'

// formats an instant as the wall clock it reads on the arena's wall
const ZONED_PARTS = new Intl.DateTimeFormat('en-CA', {
  timeZone: RECORDING_TIME_ZONE,
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
})

function zonedUtcValue(instant: Date): number {
  const at: Record<string, number> = {}
  for (const part of ZONED_PARTS.formatToParts(instant)) {
    if (part.type === 'literal') continue
    at[part.type] = Number(part.value)
  }
  // hourCycle can emit 24 for midnight on some icu builds
  if (at.hour === 24) at.hour = 0
  return Date.UTC(at.year, at.month - 1, at.day, at.hour, at.minute, at.second)
}

// minutes the zone is ahead of utc at that exact instant; unsigned values are
// east of greenwich, which is the sign of the number itself
function zonedOffsetMinutes(instant: Date): number {
  return (zonedUtcValue(instant) - instant.getTime()) / 60000
}

const DATE_PART = /^(\d{4})-(\d{2})-(\d{2})$/
const TIME_PART = /^(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\.\d{1,9})?$/

/**
 * Composes wall-clock date and time into a utc instant, reading them in
 * RECORDING_TIME_ZONE. Returns null when the parts cannot be a wall clock at
 * all, so the caller never has to guess.
 */
export function wallClockToInstant(
  datePart: string,
  timePart?: string,
): Date | null {
  const date = DATE_PART.exec(datePart)
  const time = TIME_PART.exec(timePart ?? '00:00:00')
  if (!date || !time) return null
  const hour = Number(time[1])
  const minute = Number(time[2])
  const second = time[3] ? Number(time[3]) : 0
  if (hour > 23 || minute > 59 || second > 59) return null
  const naive = Date.UTC(
    Number(date[1]),
    Number(date[2]) - 1,
    Number(date[3]),
    hour,
    minute,
    second,
  )
  // an out-of-range day rolls over instead of going invalid (2026-02-30, which
  // the constructor reads as march 2) and would otherwise compose silently
  const composed = new Date(naive)
  if (
    composed.getUTCFullYear() !== Number(date[1]) ||
    composed.getUTCMonth() !== Number(date[2]) - 1 ||
    composed.getUTCDate() !== Number(date[3]) ||
    composed.getUTCHours() !== hour ||
    composed.getUTCMinutes() !== minute ||
    composed.getUTCSeconds() !== second
  ) {
    return null
  }
  // wall + offset(real) === wall, so the instant is wall - offset. the offset
  // depends on the instant, which the two passes resolve: the first primes it,
  // the second settles the offset a dst change would otherwise miss
  let real = naive
  for (let pass = 0; pass < 2; pass += 1) {
    real = naive - zonedOffsetMinutes(new Date(real)) * 60000
  }
  return new Date(real)
}

/**
 * The single origin of a replay's recording instant, shared by the list and
 * the detail. Returns null when nothing usable came in, so the caller never
 * has to invent a time.
 */
export function recordingInstant(input: {
  recordedAt?: string | null
  recordingDate?: string | null
  recordingTime?: string | null
  createdAt?: string | null
}): Date | null {
  // the backend already converted this one against the same zone
  if (input.recordedAt) {
    const parsed = new Date(input.recordedAt)
    if (!Number.isNaN(parsed.getTime())) return parsed
  }

  // the wall clock of the arena: two columns with no offset, which is only an
  // instant once a zone is named, and that zone is not the browser's
  if (input.recordingDate) {
    const instant = wallClockToInstant(
      String(input.recordingDate),
      input.recordingTime == null ? undefined : String(input.recordingTime),
    )
    if (instant) return instant
  }

  // last resort. createdAt is when the row was born, not when the play
  // happened -- the two only coincide while a replay is written right after
  // the recording. it comes last on purpose: reading it first is what made
  // the list answer a different question than the detail.
  if (input.createdAt) {
    const parsed = new Date(input.createdAt)
    if (!Number.isNaN(parsed.getTime())) return parsed
  }

  return null
}

export function startOfDay(date: Date): Date {
  const copy = new Date(date)
  copy.setHours(0, 0, 0, 0)
  return copy
}

export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

export function addDays(date: Date, days: number): Date {
  const copy = new Date(date)
  copy.setDate(copy.getDate() + days)
  return copy
}

// anchored on day 1: adding a month to the 31st would overflow into the next
export function addMonths(date: Date, months: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + months, 1)
}

// recordedAt is iso utc, while the day the user filters by is their own
// (a 22:00 recording in brasília must not land on the next day)
export function localDateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

// new Date('2026-11-22') is utc midnight, which is still the 21st in brazil.
// the roundtrip is the actual validation: the regex only checks the shape, and
// the constructor rolls an impossible value forward instead of going invalid
// (2026-13-45 -> 2027-02-14) and maps a two-digit year onto 1900 (0050 -> 1950)
export function parseDateKey(key: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key)
  if (!match) return null
  const date = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
  )
  return localDateKey(date) === key ? date : null
}

// inclusive on both ends: today plus the days before it
export type RetentionWindow = { start: Date; end: Date }

export function retentionWindow(
  now: Date,
  days: number = RETENTION_DAYS,
): RetentionWindow {
  const end = startOfDay(now)
  return { start: addDays(end, -(days - 1)), end }
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

export function isWithinWindow(
  date: Date,
  retention: RetentionWindow,
): boolean {
  const day = startOfDay(date).getTime()
  return day >= retention.start.getTime() && day <= retention.end.getTime()
}

const WEEK_LENGTH = 7
const GRID_WEEKS = 6

// always 6 sunday-first weeks: a fixed height keeps the sheet from resizing
// when the user pages between months
export function monthGrid(month: Date): Date[] {
  const first = startOfMonth(month)
  const start = addDays(first, -first.getDay())
  return Array.from({ length: GRID_WEEKS * WEEK_LENGTH }, (_, index) =>
    addDays(start, index),
  )
}

/**
 * Formats a duration in seconds to a human-readable string.
 * Examples: 30 -> "30s", 90 -> "1min 30s", 3661 -> "1h 1min 1s"
 */
export function formatDuration(seconds: number | null | undefined): string {
  if (seconds == null || seconds <= 0) return '—'

  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = seconds % 60

  const parts: string[] = []
  if (hours > 0) parts.push(`${hours}h`)
  if (minutes > 0) parts.push(`${minutes}min`)
  if (secs > 0 || parts.length === 0) parts.push(`${secs}s`)

  return parts.join(' ')
}
