import { describe, expect, it } from 'vitest'
import { parseInput } from '../../src/shared/commands'

describe('parseInput', () => {
    it('reads each role command, dropping @ and capitals', () => {
        for (const command of ['mod', 'unmod', 'vip', 'unvip']) {
            expect(parseInput(`/${command} @Some_User`)).toEqual({ kind: 'command', command, user: 'some_user' })
        }
    })
    it('leaves normal messages and /me alone', () => {
        expect(parseInput('hello /mod bob')).toEqual({ kind: 'message' })
        expect(parseInput('/me waves')).toEqual({ kind: 'message' })
    })
    it('rejects a missing, extra or invalid name', () => {
        for (const text of ['/mod', '/mod bob alice', '/mod bad-name']) {
            expect(parseInput(text)).toEqual({ kind: 'error', error: 'Usage: /mod username' })
        }
    })
    it('rejects other commands', () => {
        expect(parseInput('/ban bob')).toEqual({ kind: 'error', error: 'Unsupported command: /ban' })
    })
})