/**
 * renderer/src/components/settings/ReleaseNotes.tsx
 *
 * WHAT: "Release notes" under Settings -> About: one collapsible entry per release.
 * The notes come from the main process (main/releaseNotes.ts).
 */
import { useEffect, useState } from 'react'
import type { ReleaseNotesResult } from '../../../../shared/types'

export type NoteBlock = { type: 'heading' | 'text'; text: string } | { type: 'list'; items: string[] }

/** Splits release text into headings, paragraphs and lists. */
export function parseNotes(notes: string, version: string): NoteBlock[] {
    const blocks: NoteBlock[] = []
    for (const raw of notes.split('\n')) {
        const line = raw.trim()
        // The card already shows the version, so a "Release 1.2.3" line is skipped.
        if (!line || line === `Release ${version}`) continue

        // A list item starts with "-" or "*", or is a chat command such as /mod.
        const item = /^[-*]\s+(.*)$/.exec(line)?.[1] ?? (line.startsWith('/') ? line : undefined)
        const last = blocks[blocks.length - 1]

        if (item !== undefined) {
            if (last?.type === 'list') last.items.push(item)
            else blocks.push({ type: 'list', items: [item] })
        } else if (line.startsWith('#') || /^[A-Z][A-Z /&]+:?$/.test(line)) {
            blocks.push({ type: 'heading', text: line.replace(/^#+\s*/, '') })
        } else {
            blocks.push({ type: 'text', text: line })
        }
    }
    return blocks
}

export function ReleaseNotes({ current }: { current?: string }) {
    const [result, setResult] = useState<ReleaseNotesResult>()

    useEffect(() => {
        let live = true
        window.api.releaseNotes().then(
            (r) => live && setResult(r),
            () => live && setResult({ ok: false })
        )
        return () => {
            live = false
        }
    }, [])

    return (
        <section className="setting">
            <h3 className="setting-title">Release notes</h3>
            {!result && <p className="setting-help">Loading...</p>}
            {result && !result.ok && <p className="setting-help">Couldn't load release notes. Open this tab again to retry.</p>}
            {result?.ok && result.releases.length === 0 && <p className="setting-help">No releases yet.</p>}
            {result?.ok &&
                result.releases.map((r, i) => (
                    <details key={r.version} className="release" open={i === 0}>
                        <summary>
                            Version {r.version}
                            {i === 0 && <span className="release-badge"> Latest</span>}
                            {r.version === current && <span className="release-badge">Installed</span>}
                            {r.date && <span className="release-date">{new Date(r.date).toLocaleDateString()}</span>}
                        </summary>
                        <div className="release-body">
                            {!r.notes && <p>No notes for this release.</p>}
                            {parseNotes(r.notes, r.version).map((b, n) =>
                                b.type === 'list' ? (
                                    <ul key={n}>
                                        {b.items.map((item, k) => (
                                            <li key={k}>{item}</li>
                                        ))}
                                    </ul>
                                ) : b.type === 'heading' ? (
                                    <h4 key={n}>{b.text}</h4>
                                ) : (
                                    <p key={n}>{b.text}</p>
                                )
                            )}
                        </div>
                    </details>
                ))}
        </section>
    )
}