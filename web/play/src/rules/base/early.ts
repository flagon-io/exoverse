/**
 * rules/home/plan.ts looks for the home once, when it is loaded, and everything is laid out from what it finds. Read before the home has been
 * asked for, it would quietly be the starter, for everybody. So whoever asks says so here, and so does a page that is nobody's home.
 */
type Here = {
  home?: unknown
  /** asked: the server has answered, if only that there is none. nobody: this page draws no home, as the harbor behind signing in. */
  whose?: 'asked' | 'nobody'
  /** The plan has been read. */
  read?: boolean
}
const here = (): Here => ((globalThis as { exoverse_?: Here }).exoverse_ ??= {})
export const found = (home: unknown) => { if (home) Object.assign(globalThis, { home }); here().whose = 'asked' }
export const nobodys = () => { here().whose ??= 'nobody' }
/** Whether the plan was read for a page that is nobody's home: then this page can never be anybody's, and has to be loaded again. */
export const spent = () => here().whose === 'nobody' && !!here().read

/** The home, for rules/home/plan.ts alone. Without a browser there is nobody to ask, so tests and tools get the starter. */
export function homeOr<P>(starter: P): P {
  here().read = true
  const drawn = 'document' in globalThis || 'WorkerGlobalScope' in globalThis
  if (drawn && !here().whose) {
    const say = 'rules/home/plan.ts was read before the home was there, so this would be the starter for everybody. Something that loads early imports it: see state/home.test.ts'
    if (process.env.NODE_ENV !== 'production') throw new Error(say)
    console.error(say)
  }
  return ((globalThis as { home?: unknown }).home ?? starter) as P
}
