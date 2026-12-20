import type { SocketConfig } from './XOFSocket.js';
import type { AuthenticationState } from './XOFAuth.js';
export type UserFacingSocketConfig = Partial<SocketConfig> & {
    auth: AuthenticationState;
    AnchorGuard?: boolean;
    AnchorGuardConfig?: Record<string, unknown>;
    [key: string]: any;
};
export type BrowsersMap = {
    ubuntu(browser: string): [string, string, string];
    macOS(browser: string): [string, string, string];
    baileys(browser: string): [string, string, string];
    skelton(browser: string): [string, string, string];
    windows(browser: string): [string, string, string];
    android(browser: string): [string, string, string];
    appropriate(browser: string): [string, string, string];
};
export type WAInitResponse = {
    ref: string;
    ttl: number;
    status: 200;
};
export type WABusinessHoursConfig = {
    day_of_week: string;
    mode: string;
    open_time?: number;
    close_time?: number;
};
export type WABusinessProfile = {
    description: string;
    email: string | undefined;
    business_hours: {
        timezone?: string;
        config?: WABusinessHoursConfig[];
        business_config?: WABusinessHoursConfig[];
    };
    website: string[];
    category?: string;
    wid?: string;
    address?: string;
};
export type CurveKeyPair = {
    private: Uint8Array;
    public: Uint8Array;
};
