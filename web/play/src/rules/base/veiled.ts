/** How a line says which of its parts one doesn’t understand. By itself, for the captions are there before the home is, and may not load the story. */

/** Around what isn't understood. No font has them, so nobody ever sees one. */
const [FROM, TO] = ['\uE000', '\uE001']
export const veiled = (text: string) => `${FROM}${text}${TO}`
/** A line in pieces, those that one understands and those that one doesn't. */
export const pieces = (text: string) => text.split(FROM).flatMap((part, i) => {
  if (!i) return part ? [{ text: part, odd: false }] : []
  const [odd, ...rest] = part.split(TO)
  return [{ text: odd, odd: true }, ...(rest.join('') ? [{ text: rest.join(''), odd: false }] : [])]
})
