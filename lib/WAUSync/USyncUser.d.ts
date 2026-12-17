export type DevicePhashData = {
    keyIndex?: number;
    keyIndexData?: Uint8Array;
    timestamp?: number;
    expectedTimestamp?: number;
};
export declare class USyncUser {
    id?: string;
    lid?: string;
    phone?: string;
    username?: string;
    usernameKey?: string;
    type?: string;
    personaId?: string;
    devicePhash?: DevicePhashData;
    withId(id: string): this;
    withLid(lid: string): this;
    withPhone(phone: string): this;
    withUsername(username: string): this;
    withUsernameKey(usernameKey: string): this;
    withType(type: string): this;
    withPersonaId(personaId: string): this;
    withDevicePhash(data: DevicePhashData): this;
}
//# sourceMappingURL=USyncUser.d.ts.map