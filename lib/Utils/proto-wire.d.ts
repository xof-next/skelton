




export declare const encodeVarint: (value: number) => any;
export declare const stringField: (field: number, value: string) => any;
export declare const bytesField: (field: number, data: Uint8Array) => any;
export declare const varintField: (field: number, value: number) => any;
export type WireField = {
    field: number;
    wireType: number;
    value: number | Uint8Array;
};
export declare function readFields(buf: Uint8Array): Generator<WireField>;
