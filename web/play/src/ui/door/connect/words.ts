/** What an AI may do, and how to connect one. The server reads the same file (internal/agent), for what it allows and for /llms.txt. */
import words from '../../../../../../content/connect.json'

export type App = { id: string; name: string; steps: string[]; copy?: string; note?: string }
/** What an app may be allowed. admins: only they are asked, and the page for everybody doesn't name it. */
export const ALL: { id: string; name: string; text: string; tools: string[]; admins?: boolean }[] = words.may
export const MAY = ALL.filter((m) => !m.admins)
export const NEVER = words.never
export const APPS: App[] = words.apps
/** What to give an AI that can read a page: it connects itself, as /llms.txt says. address: where apps connect. */
export const paste = (address: string) => words.paste.replace('{read}', address.replace(/\/mcp$|\/$/, '') + '/llms.txt')
export const SAY = words.say
export const TROUBLE = words.trouble
