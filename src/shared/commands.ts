export type RoleCommand = 'mod' | 'unmod' | 'vip' | 'unvip'

export type ParsedInput =
    | { kind: 'message' }
    | { kind: 'command'; command: RoleCommand; user: string }
    | { kind: 'error'; error: string }

export function parseInput(text: string): ParsedInput {
    if (!text.startsWith('/') || /^\/me\s/i.test(text)) return { kind: 'message' }
    const [word, arg = '', ...rest] = text.slice(1).split(/\s+/)
    const command = word.toLowerCase()
    if (command !== 'mod' && command !== 'unmod' && command !== 'vip' && command !== 'unvip')
        return { kind: 'error', error: `Unsupported command: /${word}` }
    const user = arg.replace(/^@/, '').toLowerCase()
    if (!/^[a-z0-9_]{1,25}$/.test(user) || rest.length)
        return { kind: 'error', error: `Usage: /${command} username` }
    return { kind: 'command', command, user }
}