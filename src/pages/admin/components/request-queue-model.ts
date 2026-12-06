import type { ManagerRequestListItem } from '@/lib/api/queries'

export type RequestStatus = ManagerRequestListItem['status']

export type RequestCounts = Record<RequestStatus, number>

// counted over the unfiltered list, so the numbers do not move with the chip
export function countByStatus(
  requests: readonly ManagerRequestListItem[],
): RequestCounts {
  const counts: RequestCounts = { PENDING: 0, APPROVED: 0, REJECTED: 0 }
  for (const request of requests) counts[request.status] += 1
  return counts
}

export function formatAddress(
  address: ManagerRequestListItem['address'],
): string {
  return `${address.street}, ${address.neighborhood}, ${address.city} - ${address.state}`
}

// a decided request has reviewedBy and never goes back to pending: the queue
// offers actions only while it is still open
export function isOpen(request: ManagerRequestListItem): boolean {
  return request.status === 'PENDING' && request.reviewedBy === null
}
