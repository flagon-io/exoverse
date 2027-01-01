/** An issue as somebody reads it, also the scenes that aren't out: read.html?issue=table-four#page-3 */
import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { Comic, type Leaf } from '@exoverse/comic'
import '@exoverse/comic/comic.css'

declare const COMICS: string
const id = new URLSearchParams(location.search).get('issue') ?? 'half-a-scarf'
const { name, scenes } = (await (await fetch(`${COMICS}${id}/issue.json`)).json()) as { name: string; scenes: { leaves?: Leaf[] }[] }
createRoot(document.getElementById('read')!).render(createElement(Comic, { name, leaves: scenes.flatMap((s) => s.leaves ?? []), pics: `${COMICS}${id}/`, link: true, end: 'The end' }))
