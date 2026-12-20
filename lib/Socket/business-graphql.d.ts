import type { EventEmitter } from 'node:events';
import type { SocketConfig } from '../Types';
import type { ILogger } from '../Utils/logger';
import { type BinaryNode } from '../WABinary';
export declare const FACEBOOK_GRAPHQL_ENDPOINT = "https://graph.facebook.com/graphql";
export type BusinessAccessToken = {
    token: string;
    actorId: string;
};
export type FacebookGraphQLError = {
    code?: number;
    message?: string;
};
export declare const isFacebookGraphQLAuthError: (error: unknown) => boolean;
export declare const makeSilentNonceRequest: () => BinaryNode;
export declare const makeAccessTokenRequest: (nonce: string) => BinaryNode;
export declare const parseAccessTokenResponse: (node: BinaryNode) => BusinessAccessToken;
type BusinessGraphQLDeps = {
    query: (node: BinaryNode, timeoutMs?: number) => Promise<BinaryNode>;
    ws: EventEmitter;
    getMeId: () => string | undefined;
    logger: ILogger;
    config: Pick<SocketConfig, 'options' | 'fetchAgent'>;
};
export declare const makeBusinessGraphQLClient: ({ query, ws, getMeId, logger, config }: BusinessGraphQLDeps) => {
    getAccessToken: () => Promise<BusinessAccessToken>;
    invalidateAccessToken: (token: BusinessAccessToken) => void;
    executeCatalogMutation: <T>(docId: string, input: Record<string, unknown>) => Promise<T>;
};
export {};
