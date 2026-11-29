// shapes shared by every paginated route (GET /replays, GET /arenas)
export type PaginationDto = {
  total: number
  totalPages: number
  currentPage: number
  limit: number
}

export type PaginatedResponse<T> = {
  data: T[]
  pagination: PaginationDto
}

export type PageParams = {
  page: number
  limit: number
}

type QueryValue = string | number | boolean | null | undefined

// the backend validates the querystring with .strict() and an empty value
// (`city=`) is a real, empty filter, so a key with nothing to say is dropped
// instead of sent. booleans go out as 'true'/'false' strings, which is what
// the routes parse.
export function compactParams(
  params: Record<string, QueryValue>,
): Record<string, string | number> {
  const out: Record<string, string | number> = {}
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue
    if (typeof value === 'string') {
      const trimmed = value.trim()
      if (trimmed) out[key] = trimmed
    } else if (typeof value === 'boolean') {
      out[key] = String(value)
    } else {
      out[key] = value
    }
  }
  return out
}

// mock-mode twin of the server envelope: same page math the api does
export function paginateInMemory<T>(
  items: readonly T[],
  { page, limit }: PageParams,
): PaginatedResponse<T> {
  const total = items.length
  const start = (page - 1) * limit
  return {
    data: items.slice(start, start + limit),
    pagination: {
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      limit,
    },
  }
}
