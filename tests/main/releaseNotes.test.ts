/** tests/main/releaseNotes.test.ts: reading release notes from GitHub. */
import { describe, expect, it, vi } from 'vitest'
import { createReleaseNotes, parseReleases } from '../../src/main/releaseNotes'

describe('parseReleases', () => {
    it('cleans the notes and skips drafts and pre-releases', () => {
        expect(
            parseReleases([
                { tag_name: 'v1.1.0', published_at: '2026-01-02T00:00:00Z', body: '## New\r\n- **Fast**' },
                { tag_name: 'v1.2.0', draft: true },
                { tag_name: 'v1.2.0-rc.1', prerelease: true }
            ])
        ).toEqual([{ version: '1.1.0', date: '2026-01-02T00:00:00Z', notes: 'New\n- Fast' }])
    })
})

describe('createReleaseNotes', () => {
    it('retries after a failure and caches a success', async () => {
        const fetcher = vi
            .fn()
            .mockResolvedValueOnce({ ok: false, status: 403 })
            .mockResolvedValue({ ok: true, json: async () => [] })
        const get = createReleaseNotes(fetcher as unknown as typeof fetch)
        expect(await get()).toEqual({ ok: false })
        expect(await get()).toEqual({ ok: true, releases: [] })
        await get()
        expect(fetcher).toHaveBeenCalledTimes(2)
    })
})