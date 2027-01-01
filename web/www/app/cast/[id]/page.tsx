import { permanentRedirect } from 'next/navigation'

/** Each people has its place on the one page. */
export default async function Page({ params }: PageProps<'/cast/[id]'>) { permanentRedirect(`/cast#${encodeURIComponent((await params).id)}`) }
