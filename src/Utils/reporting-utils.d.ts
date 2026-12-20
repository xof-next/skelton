 
export function shouldIncludeReportingToken(message: any): boolean;
export function getMessageReportingToken(msgProtobuf: any, message: any, key: any): Promise<{
    tag: string;
    attrs: {};
    content: {
        tag: string;
        attrs: {
            v: string;
        };
        content: any;
    }[];
} | null>;
export function getReportingTokenContent(messageBytes: Uint8Array): Buffer | null;
export function getReportingTokenKey(
    bundleMessageSecret: Uint8Array,
    stanzaId: string,
    senderJid: string,
    groupJid: string
): Buffer;
