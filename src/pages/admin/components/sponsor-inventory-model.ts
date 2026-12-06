import type { Id, PatrocinadorView, Quadra } from '@/lib/types'

export type LinkedCourts = {
  /** courts the loaded list knows by name, in the order the server sent */
  known: Quadra[]
  /** linked ids the court list does not know (still loading, or not visible) */
  unknown: number
}

// courtIds comes from GET /sponsors; the names come from GET /courts. an id with
// no match is counted, never dropped: the link exists even without a label
export function linkedCourts(
  courtIds: readonly Id[],
  courts: ReadonlyMap<Id, Quadra>,
): LinkedCourts {
  const known: Quadra[] = []
  for (const id of courtIds) {
    const court = courts.get(id)
    if (court) known.push(court)
  }
  return { known, unknown: courtIds.length - known.length }
}

export type SponsorOverview = {
  sponsors: number
  /** distinct courts with at least one sponsor */
  coveredCourts: number
  /** sponsor x court pairs (rows of quadra_patrocinador in view) */
  links: number
  /** null while the court list is not available */
  totalCourts: number | null
}

export function sponsorOverview(
  sponsors: readonly PatrocinadorView[],
  courts: readonly Quadra[] | undefined,
): SponsorOverview {
  const covered = new Set<Id>()
  let links = 0
  for (const sponsor of sponsors) {
    links += sponsor.quadraIds.length
    for (const id of sponsor.quadraIds) covered.add(id)
  }
  return {
    sponsors: sponsors.length,
    coveredCourts: covered.size,
    links,
    totalCourts: courts ? courts.length : null,
  }
}

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

// GET /sponsors has no `q`, so the search runs here over the whole collection:
// by sponsor name or by the name of a linked court
export function filterSponsors(
  sponsors: readonly PatrocinadorView[],
  courts: ReadonlyMap<Id, Quadra>,
  term: string,
): PatrocinadorView[] {
  const needle = normalize(term.trim())
  if (!needle) return [...sponsors]
  return sponsors.filter(
    (sponsor) =>
      normalize(sponsor.nome).includes(needle) ||
      linkedCourts(sponsor.quadraIds, courts).known.some((court) =>
        normalize(court.nome).includes(needle),
      ),
  )
}
