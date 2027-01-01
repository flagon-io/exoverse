/** The homes in content/homes, as plans, for the tests here. The starters are plans; a home that somebody adds is a form. */
import { readFileSync } from 'node:fs'
import { readBlueprint } from './blueprint.schema'
import { readForm } from './form'
import { form } from './forming'
import type { Plan } from './plan'

/** The plan in a file of either kind. */
export function planIn(path: string): Plan {
  const data = JSON.parse(readFileSync(path, 'utf8')) as { format: string }
  return data.format === 'exoverse-home' ? form(readForm(data)).plan : readBlueprint(data)
}
export const homeNamed = (name: string): Plan => planIn(`../../content/homes/${name}.json`)
