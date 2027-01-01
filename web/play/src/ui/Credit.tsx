/** Whose work a home is, on every card that shows one. */
import { Fragment } from 'react'
import { credited, type Made } from '@/rules/home/credit'

export function Credit({ of }: { of: Made }) {
  const { who, how, at } = credited(of)
  const below = how.map((w, i) => <Fragment key={w}>{i > 0 && ' · '}<span>{w}</span></Fragment>)
  return (
    <p className="madeby" title={[who, of.credit?.what, of.credit?.license, of.credit?.with?.length && `Made with ${of.credit.with.join(', ')}`, of.credit?.changed && `Changed: ${of.credit.changed}`].filter(Boolean).join('\n')}>
      <b>{who}</b>
      {how.length > 0 && <small>{at ? <a href={at} target="_blank" rel="noreferrer nofollow">{below}</a> : below}</small>}
    </p>
  )
}
