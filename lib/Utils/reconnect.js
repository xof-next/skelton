import { DisconnectReason } from '../Types/index.js';
 
const FATAL_STATUS_CODES = new Set([
    DisconnectReason.loggedOut,
    DisconnectReason.forbidden,
    DisconnectReason.connectionReplaced,
    DisconnectReason.multideviceMismatch
]);
const MAX_BACKOFF_MS = 30_000;








export const defaultReconnectPolicy = ({ statusCode, initiatedBy, attempt, isLoggedIn }) => {
    if (statusCode === DisconnectReason.restartRequired) {
        return 0;
    }
    if (initiatedBy === 'local' || (statusCode !== undefined && FATAL_STATUS_CODES.has(statusCode))) {
        return false;
    }
    if (!isLoggedIn) {
        return false;
    }
    const backoff = Math.min(MAX_BACKOFF_MS, 1000 * 2 ** Math.min(Math.max(attempt - 1, 0), 5));
    return backoff + Math.floor(Math.random() * 250);
};
