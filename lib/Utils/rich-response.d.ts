export declare const buildRichResponseMessage: (text: any, options: any) => {
    messageContextInfo: {
        deviceListMetadata: {};
        deviceListMetadataVersion: number;
        botMetadata: {
            messageDisclaimerText: any;
        };
    };
    botForwardedMessage: {
        message: {
            richResponseMessage: {
                messageType: number;
                submessages: ({
                    messageType: number;
                    dynamicMetadata: {
                        type: number;
                    };
                    codeMetadata?: undefined;
                    tableMetadata?: undefined;
                    gridImageMetadata?: undefined;
                    messageText?: undefined;
                } | {
                    messageType: number;
                    codeMetadata: {
                        codeLanguage: string;
                        codeBlocks: any[];
                    };
                    dynamicMetadata?: undefined;
                    tableMetadata?: undefined;
                    gridImageMetadata?: undefined;
                    messageText?: undefined;
                } | {
                    messageType: number;
                    tableMetadata: {
                        title: string;
                        rows: {
                            isHeading?: boolean | undefined;
                            items: any;
                        }[];
                    };
                    dynamicMetadata?: undefined;
                    codeMetadata?: undefined;
                    gridImageMetadata?: undefined;
                    messageText?: undefined;
                } | {
                    messageType: number;
                    gridImageMetadata: {
                        gridImageUrl: {
                            imagePreviewUrl: string | undefined;
                        };
                        imageUrls: {
                            imagePreviewUrl: string | undefined;
                            imageHighResUrl: string | undefined;
                            sourceUrl: string | undefined;
                        }[];
                    };
                    dynamicMetadata?: undefined;
                    codeMetadata?: undefined;
                    tableMetadata?: undefined;
                    messageText?: undefined;
                } | {
                    messageType: number;
                    messageText: string | undefined;
                    dynamicMetadata?: undefined;
                    codeMetadata?: undefined;
                    tableMetadata?: undefined;
                    gridImageMetadata?: undefined;
                })[] | {
                    messageType: number;
                    messageText: any;
                }[];
                unifiedResponse: {
                    data: any;
                };
                contextInfo: {
                    forwardingScore: number;
                    isForwarded: boolean;
                    forwardedAiBotMessageInfo: {
                        botJid: string;
                    };
                    forwardOrigin: number;
                };
            };
        };
    };
};
