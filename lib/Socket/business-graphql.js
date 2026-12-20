import { Boom } from '@hapi/boom';
import { DEFAULT_ORIGIN } from '../Defaults/index.js';
import { getBinaryNodeChild, jidDecode, S_WHATSAPP_NET } from '../WABinary/index.js';
export const FACEBOOK_GRAPHQL_ENDPOINT = 'https://graph.facebook.com/graphql';
const NONCE_TIMEOUT_MS = 30_000;
const INVALID_ACCESS_TOKEN = 190;
const GENERIC_FAILURE = 400;
export const isFacebookGraphQLAuthError = (error) => {
    if (!(error instanceof Boom) || !error.data) {
        return false;
    }
    const { httpStatus, errors } = error.data;
    if (httpStatus === 401 || httpStatus === 403) {
        return true;
    }
    return !!errors?.some(err => err.code === INVALID_ACCESS_TOKEN || err.code === GENERIC_FAILURE);
};
export const makeSilentNonceRequest = () => ({
    tag: 'iq',
    attrs: { to: S_WHATSAPP_NET, type: 'get', xmlns: 'fb:thrift_iq', smax_id: '118' }
});
export const makeAccessTokenRequest = (nonce) => ({
    tag: 'iq',
    attrs: { to: S_WHATSAPP_NET, type: 'get', xmlns: 'fb:thrift_iq', smax_id: '104' },
    content: [{ tag: 'parameters', attrs: {}, content: [{ tag: 'code', attrs: {}, content: nonce }] }]
});
const nodeText = (node) => {
    const content = node?.content;
    if (typeof content === 'string') {
        return content;
    }
    return content instanceof Uint8Array ? Buffer.from(content).toString('utf-8') : undefined;
};
export const parseAccessTokenResponse = (node) => {
    const token = nodeText(getBinaryNodeChild(node, 'access_token'));
    const actorId = getBinaryNodeChild(node, 'business_person')?.attrs.id;
    if (!token || !actorId) {
        throw new Boom('Business access token response is missing access_token or business_person', { statusCode: 500 });
    }
    return { token, actorId };
};
export const makeBusinessGraphQLClient = ({ query, ws, getMeId, logger, config }) => {
    let cachedToken;
    let pendingToken;
    let nonceWaiter;
    ws.on('CB:notification,type:business,wa_ad_account_nonce', (node) => {
        const nonce = nodeText(getBinaryNodeChild(node, 'wa_ad_account_nonce'));
        if (!nonce) {
            return;
        }
        if (!nonceWaiter) {
            logger.debug('received a business token nonce without asking for it');
            return;
        }
        nonceWaiter(nonce);
        nonceWaiter = undefined;
    });
    const fetchNonce = async () => {
        let timer;
        const pushed = new Promise((resolve, reject) => {
            nonceWaiter = resolve;
            timer = setTimeout(() => reject(new Boom('Timed out waiting for the business token nonce', { statusCode: 408 })), NONCE_TIMEOUT_MS);
        });
        pushed.catch(() => { });
        try {
            const result = await query(makeSilentNonceRequest());
            const status = getBinaryNodeChild(result, 'result')?.attrs.status;
            if (status === 'RecoveryRequired') {
                throw new Boom('Business access token recovery is required on the primary device', {
                    statusCode: 403,
                    data: { email: getBinaryNodeChild(result, 'result')?.attrs.email }
                });
            }
            if (status !== 'Success') {
                throw new Boom('Unexpected business nonce response', { statusCode: 500, data: result });
            }
            return await pushed;
        }
        finally {
            clearTimeout(timer);
            nonceWaiter = undefined;
        }
    };
    const acquireToken = async () => {
        for (let attempt = 0;; attempt++) {
            const nonce = await fetchNonce();
            try {
                return parseAccessTokenResponse(await query(makeAccessTokenRequest(nonce)));
            }
            catch (error) {
                if (attempt === 0 && error instanceof Boom && error.data === 432) {
                    logger.debug('business token nonce rejected, requesting a new one');
                    continue;
                }
                throw error;
            }
        }
    };
    const getAccessToken = async () => {
        if (cachedToken) {
            return cachedToken;
        }
        pendingToken ??= acquireToken()
            .then(token => {
            cachedToken = token;
            return token;
        })
            .finally(() => {
            pendingToken = undefined;
        });
        return pendingToken;
    };
    const invalidateAccessToken = (token) => {
        if (cachedToken?.token === token.token) {
            cachedToken = undefined;
        }
    };
    const sendGraphQL = async (docId, accessToken, variables) => {
        const headers = {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            Origin: DEFAULT_ORIGIN,
            Referer: `${DEFAULT_ORIGIN}/`
        };
        const device = jidDecode(getMeId())?.device;
        if (device) {
            headers['X-WA-Device-ID'] = String(device);
        }
        const agent = config.fetchAgent;
        const response = await fetch(FACEBOOK_GRAPHQL_ENDPOINT, {
            method: 'POST',
            headers,
            body: JSON.stringify({ access_token: accessToken, doc_id: docId, variables, locale: 'en_US' }),
            dispatcher: config.options?.dispatcher ?? (typeof agent?.dispatch === 'function' ? agent : undefined),
            signal: AbortSignal.timeout(60_000)
        });
        let body;
        try {
            body = (await response.json());
        }
        catch {
            body = undefined;
        }
        const errors = [...(body?.errors ?? []), ...(body?.error ? [body.error] : [])];
        if (!response.ok || errors.length) {
            const message = errors.map(err => err.message || `code ${err.code}`).join(', ') || response.statusText;
            throw new Boom(`GraphQL server error: ${message}`, {
                statusCode: response.status >= 400 ? response.status : 400,
                data: { httpStatus: response.status, errors }
            });
        }
        if (body?.data === undefined || body.data === null) {
            throw new Boom('GraphQL response is missing data', { statusCode: 500, data: body });
        }
        return body.data;
    };
    const executeCatalogMutation = async (docId, input) => {
        for (let attempt = 0;; attempt++) {
            const token = await getAccessToken();
            try {
                return await sendGraphQL(docId, token.token, { input: { ...input, actor_id: token.actorId } });
            }
            catch (error) {
                if (isFacebookGraphQLAuthError(error)) {
                    invalidateAccessToken(token);
                    if (attempt === 0) {
                        logger.debug({ docId }, 'business access token rejected, fetching a new one');
                        continue;
                    }
                }
                throw error;
            }
        }
    };
    return { getAccessToken, invalidateAccessToken, executeCatalogMutation };
};
