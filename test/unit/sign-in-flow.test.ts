import { describe, expect, test } from 'vitest'

import { getRequestedPath } from '@/pages/auth/sign-in-flow'

describe('getRequestedPath', () => {
  test('returns null when state is null or undefined', () => {
    expect(getRequestedPath(null)).toBeNull()
    expect(getRequestedPath(undefined)).toBeNull()
  })

  test('returns null when state has no valid from property', () => {
    expect(getRequestedPath({})).toBeNull()
    expect(getRequestedPath({ from: null })).toBeNull()
    expect(getRequestedPath({ from: 'invalid' })).toBeNull()
  })

  test('returns the requested pathname', () => {
    expect(
      getRequestedPath({
        from: { pathname: '/replays/123' },
      }),
    ).toBe('/replays/123')
  })

  test('preserves search and hash', () => {
    expect(
      getRequestedPath({
        from: {
          pathname: '/replays/123',
          search: '?source=share',
          hash: '#video',
        },
      }),
    ).toBe('/replays/123?source=share#video')
  })

  test('accepts the root path', () => {
    expect(
      getRequestedPath({
        from: { pathname: '/' },
      }),
    ).toBe('/')
  })

  test('rejects relative and external paths', () => {
    expect(getRequestedPath({ from: { pathname: 'replays/123' } })).toBeNull()
    expect(getRequestedPath({ from: { pathname: '//example.com' } })).toBeNull()
    expect(
      getRequestedPath({ from: { pathname: '/\\example.com' } }),
    ).toBeNull()
  })

  test('rejects authentication routes', () => {
    const routes = [
      '/sign-in',
      '/sign-up',
      '/forgot-password',
      '/reset-password',
    ]

    routes.forEach((pathname) => {
      expect(getRequestedPath({ from: { pathname } })).toBeNull()
    })
  })

  test('ignores invalid search and hash values', () => {
    expect(
      getRequestedPath({
        from: {
          pathname: '/replays/123',
          search: 123,
          hash: null,
        },
      }),
    ).toBe('/replays/123')
  })
})
