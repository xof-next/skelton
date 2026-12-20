export const newsletterMediaHandles = new WeakMap();
const uploadPaths = (payload) => ({
    directPath: 'directPath' in payload ? payload.directPath : undefined,
    url: 'url' in payload ? payload.url : undefined
});
export const registerNewsletterMediaHandle = (payload, handle) => {
    newsletterMediaHandles.set(payload, { handle, ...uploadPaths(payload) });
};
 
export const isSameNewsletterUpload = (entry, payload) => {
    const { directPath, url } = uploadPaths(payload);
    
    return (!!(entry.directPath || entry.url) &&
        (entry.directPath ?? undefined) === (directPath ?? undefined) &&
        (entry.url ?? undefined) === (url ?? undefined));
};
