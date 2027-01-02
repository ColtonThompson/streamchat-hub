/**
 * main/releaseNotes.ts   (reads the notes of published releases from GitHub)
 *
 * WHAT: Fetches the latest releases for Settings -> About. Runs in the main process because the UI's
 *   Content-Security-Policy does not let it call other sites.
 * CACHING: a good answer is kept for an hour (GitHub allows 60 anonymous requests per hour).
 *   Failures are not kept, so the next visit tries again.
 */
import type { ReleaseNote, ReleaseNotesResult } from '../shared/types'

const URL_RELEASES = 'https://api.github.com/repos/ColtonThompson/streamchat-hub/releases?per_page=10'
const KEEP_MS = 60 * 60 * 1000

interface GitHubRelease {
    tag_name?: unknown
    body?: unknown
    published_at?: unknown
    draft?: unknown
    prerelease?: unknown
}

/** GitHub's answer -> what the UI shows. Drafts and pre-releases are left out. */
export function parseReleases(json: unknown): ReleaseNote[] {
    if (!Array.isArray(json)) throw new Error('Unexpected answer from GitHub')
    return (json as GitHubRelease[])
        .filter((r) => !!r && typeof r.tag_name === 'string' && !r.draft && !r.prerelease)
        .map((r) => ({
            version: (r.tag_name as string).replace(/^v/, ''),
            date: typeof r.published_at === 'string' ? r.published_at : '',
            notes: typeof r.body === 'string' ? plainText(r.body) : ''
        }))
}

/** Drops the most common Markdown marks. The UI shows the result as text, never as HTML. */
function plainText(markdown: string): string {
    return markdown
        .replace(/\r\n/g, '\n')
        .replace(/<!--[\s\S]*?-->/g, '')
        .replace(/^#{1,6}\s+/gm, '')
        .replace(/\*\*(.+?)\*\*/g, '$1')
        .trim()
}

export function createReleaseNotes(fetcher: typeof fetch = fetch, now: () => number = Date.now) {
    let cache: { at: number; releases: ReleaseNote[] } | undefined

    return async function get(): Promise<ReleaseNotesResult> {
        if (cache && now() - cache.at < KEEP_MS) return { ok: true, releases: cache.releases }
        try {
            const res = await fetcher(URL_RELEASES, {
                headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'streamchat-hub' },
                signal: AbortSignal.timeout(10_000)
            })
            if (!res.ok) throw new Error(`GitHub answered ${res.status}`)
            cache = { at: now(), releases: parseReleases(await res.json()) }
            return { ok: true, releases: cache.releases }
        } catch {
            return { ok: false }
        }
    }
}