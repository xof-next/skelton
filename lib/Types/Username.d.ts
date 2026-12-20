 
export type UsernameState = 'ACTIVE' | 'RESERVED';
export type UsernameInfo = {
    username: string | null;
    state: UsernameState | null;
     
    key: string | null;
};
export type UsernameAvailability = {
    available: boolean;
    suggestions: string[];
};




export declare enum UsernameErrorCode {
    NOT_AVAILABLE = 40601,
    SET_OVER_LIMIT = 40602,
    CHANGE_BLOCKED = 40603,
    KEY_REQUESTOR_RATE_LIMITED = 42901,
    KEY_REQUESTEE_RATE_LIMITED = 42902
}




export type UsernameUpdate = {
    id: string | null | undefined;
    username: string | null | undefined;
};





export type ResolvedUsername = {
    lid: string;
    username: string;
} | {
    keyRequired: true;
} | null;
