type ResolveMediaOptions = {
    resolveUrl?: boolean;
    resolveWAUrl?: boolean;
    result?: string;
    resize?: boolean;
    width?: number;
    height?: number;
};
type Mp4PreviewOptions = {
    time?: number;
    result?: string;
    resize?: boolean;
    width?: number;
    height?: number;
    silent?: boolean;
};
export declare class Toolkit {
    static resize(buffer: Buffer, x: number, y: number, fit?: string): Promise<Buffer>;
    static waitAllPromises(input: any): Promise<any>;
    static fetchBuffer(url: any, options?: RequestInit, { silent }?: {
        silent?: boolean;
    }): Promise<Buffer>;
    static toUrl(client: any, path: any, mediaType?: string): Promise<string | undefined>;
    static resolveMedia(client: any, media: any, mediaType?: string, { resolveUrl, resolveWAUrl, result, resize, width, height }?: ResolveMediaOptions): Promise<any>;
    static getMp4Duration(buffer: Buffer, { silent }?: {
        silent?: boolean;
    }): number;
    static getMp4Preview(videoBuffer: Buffer, { time, result, resize, width, height, silent }?: Mp4PreviewOptions): Promise<Buffer | string>;
    static stringifyEscaped(obj: unknown): string;
}
export {};
