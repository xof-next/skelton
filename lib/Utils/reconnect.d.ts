import type { ReconnectContext } from '../Types';








export declare const defaultReconnectPolicy: ({ statusCode, initiatedBy, attempt, isLoggedIn }: ReconnectContext) => number | false;
