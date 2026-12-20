


export type NewsletterMediaHandle = { handle: string; directPath?: string | null; url?: string | null }

export const newsletterMediaHandles = new WeakMap<object, NewsletterMediaHandle>()

const uploadPaths = (payload: object) => ({
	directPath: 'directPath' in payload ? (payload.directPath as string | null | undefined) : undefined,
	url: 'url' in payload ? (payload.url as string | null | undefined) : undefined
})

export const registerNewsletterMediaHandle = (payload: object, handle: string) => {
	newsletterMediaHandles.set(payload, { handle, ...uploadPaths(payload) })
}

 
export const isSameNewsletterUpload = (entry: NewsletterMediaHandle, payload: object) => {
	const { directPath, url } = uploadPaths(payload)
	
	return (
		!!(entry.directPath || entry.url) &&
		(entry.directPath ?? undefined) === (directPath ?? undefined) &&
		(entry.url ?? undefined) === (url ?? undefined)
	)
}
