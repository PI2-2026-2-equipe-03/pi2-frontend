import { afterAll, describe, expect, test } from 'vitest'

import { recordingInstant } from '@/lib/dates'

const ISO = '2026-11-29T21:00:00.000Z'

// the api sends the wall clock of the arena: two columns with no offset, so the
// same `data + hora` must compose to the same instant in every timezone
describe('recordingInstant', () => {
  describe('recordedAt', () => {
    test('wins over the other fields', () => {
      expect(
        recordingInstant({
          recordedAt: ISO,
          recordingDate: '2026-11-29',
          recordingTime: '18:00:00',
          createdAt: '2020-01-01T00:00:00.000Z',
        })?.toISOString(),
      ).toBe(ISO)
    })

    test('falls through when it is unparseable', () => {
      expect(
        recordingInstant({
          recordedAt: 'not a date',
          recordingDate: '2026-11-29',
          recordingTime: '18:00:00',
        })?.toISOString(),
      ).toBe(ISO)
    })
  })

  describe('recordingDate + recordingTime', () => {
    test('composes in America/Fortaleza, not in the process timezone', () => {
      expect(
        recordingInstant({
          recordingDate: '2026-11-29',
          recordingTime: '18:00:00',
        })?.toISOString(),
      ).toBe(ISO)
    })

    test('keeps the seconds', () => {
      expect(
        recordingInstant({
          recordingDate: '2026-11-29',
          recordingTime: '18:07:09',
        })?.toISOString(),
      ).toBe('2026-11-29T21:07:09.000Z')
    })

    // the column is `time` in postgres, which can carry a fraction; the old
    // code cut it with slice(0, 8)
    test('tolerates a fraction of a second', () => {
      expect(
        recordingInstant({
          recordingDate: '2026-11-29',
          recordingTime: '18:00:00.123456',
        })?.toISOString(),
      ).toBe(ISO)
    })

    test('reads a missing time as midnight in the arena zone', () => {
      expect(
        recordingInstant({ recordingDate: '2026-11-29' })?.toISOString(),
      ).toBe('2026-11-29T03:00:00.000Z')
    })

    // the offset the composition depends on is read at the resulting instant,
    // so a dst change on the other side of the date must not shift it
    test('holds on both sides of a utc-3 dst change', () => {
      expect(
        recordingInstant({
          recordingDate: '2026-01-15',
          recordingTime: '12:00:00',
        })?.toISOString(),
      ).toBe('2026-01-15T15:00:00.000Z')
      expect(
        recordingInstant({
          recordingDate: '2026-07-04',
          recordingTime: '12:00:00',
        })?.toISOString(),
      ).toBe('2026-07-04T15:00:00.000Z')
    })
  })

  describe('createdAt', () => {
    test('is only used when the other fields are missing', () => {
      expect(
        recordingInstant({
          recordingDate: '2026-11-29',
          recordingTime: '18:00:00',
          createdAt: '2020-01-01T00:00:00.000Z',
        })?.toISOString(),
      ).toBe(ISO)
    })

    test('is used alone', () => {
      expect(
        recordingInstant({
          createdAt: '2026-12-02T10:00:00.000Z',
        })?.toISOString(),
      ).toBe('2026-12-02T10:00:00.000Z')
    })
  })

  describe('unusable input', () => {
    test('returns null instead of inventing now()', () => {
      expect(recordingInstant({})).toBeNull()
    })

    test('returns null for an empty dto with only blank strings', () => {
      expect(
        recordingInstant({
          recordedAt: '',
          recordingDate: '',
          recordingTime: '',
          createdAt: '',
        }),
      ).toBeNull()
    })

    test('rejects a day that never existed', () => {
      expect(recordingInstant({ recordingDate: '2026-02-30' })).toBeNull()
    })

    test('rejects a month out of range', () => {
      expect(recordingInstant({ recordingDate: '2026-13-01' })).toBeNull()
    })

    test('rejects an hour out of range', () => {
      expect(
        recordingInstant({
          recordingDate: '2026-11-29',
          recordingTime: '25:00',
        }),
      ).toBeNull()
    })

    test('rejects a minute out of range', () => {
      expect(
        recordingInstant({
          recordingDate: '2026-11-29',
          recordingTime: '10:99:00',
        }),
      ).toBeNull()
    })

    test('rejects a non-date string', () => {
      expect(recordingInstant({ recordingDate: 'yesterday' })).toBeNull()
    })

    // a shape that looks like a date but is not one must not fall through to
    // the browser's own parsing, which would silently invent a local instant
    test('rejects a padded date the api would never send', () => {
      expect(
        recordingInstant({ recordingDate: '2026-11-29T18:00:00' }),
      ).toBeNull()
    })
  })

  // the composition must not depend on the process timezone: this is the case
  // that proves the wall clock is read in America/Fortaleza. run the whole file
  // under TZ=Europe/Lisbon (or any zone off utc-3) and it has to pass the same
  describe('the process timezone is irrelevant', () => {
    const original = process.env.TZ

    afterAll(() => {
      process.env.TZ = original
    })

    const zones = [
      'America/Fortaleza',
      'UTC',
      'Asia/Tokyo',
      'Europe/Lisbon',
      'America/New_York',
    ]

    for (const zone of zones) {
      test(`composes the same instant under TZ=${zone}`, () => {
        process.env.TZ = zone
        expect(
          recordingInstant({
            recordingDate: '2026-11-29',
            recordingTime: '18:00:00',
          })?.toISOString(),
        ).toBe(ISO)
      })
    }

    test('does not leak the browser zone into a bare date', () => {
      process.env.TZ = 'Asia/Tokyo'
      expect(
        recordingInstant({ recordingDate: '2026-11-29' })?.toISOString(),
      ).toBe('2026-11-29T03:00:00.000Z')
    })
  })
})
