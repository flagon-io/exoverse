const NEWS = 'house:news'
/** What happened to one's home while one was looking elsewhere, to be said once, also after the page begins anew. */
export const tellLater = (news: string) => void (news && sessionStorage.setItem(NEWS, news))
export function takeNews() {
  const news = sessionStorage.getItem(NEWS) ?? ''
  sessionStorage.removeItem(NEWS)
  return news
}
