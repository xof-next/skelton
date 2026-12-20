import type { BinaryNode } from '../../WABinary/index.js';




export type BuilderClient = Record<string, any>;
export declare class BaseBuilder {
    _title: string;
    _subtitle: string;
    _body: string;
    _footer: string;
    _contextInfo: Record<string, any>;
    _extraPayload: Record<string, any>;
    setTitle(title: string): this;
    setSubtitle(subtitle: string): this;
    setBody(body: string): this;
    setFooter(footer: string): this;
    setContextInfo(obj: unknown): this;
    addPayload(obj: unknown): this;
}
 
export declare const findLastIndexOf: <T>(items: T[], predicate: (item: T) => boolean) => number;




export declare const withDefaultBizNode: (defaultNode: BinaryNode, additionalNodes?: any[]) => any[];





export declare const builderContextInfo: (contextInfo: Record<string, any>) => Record<string, any>;
