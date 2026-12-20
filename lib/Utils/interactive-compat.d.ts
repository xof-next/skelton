export declare const buildInteractiveButtons: (_0x5193d9: any, _0x42b4e1?: {}) => {
    interactiveMessage: {
        body: {
            text: any;
        };
        nativeFlowMessage: {
            buttons: any;
            messageParamsJson: string;
        };
    };
};
export declare const sendInteractiveMessage: (_0x2440e9: any, _0x5961f3: any, _0x5e6190: any, _0x53b447: any) => Promise<any>;
export declare const sendEvent: (_0x553802: any, _0x4aca70: any, _0x13ceeb: any) => Promise<void>;
export declare const sendButtons: (_0x146065: any, _0x323b80: any, _0x379521: any, _0x2be9ef: any) => Promise<any>;
export declare const buildCarouselContent: (_0x4adc83: any, _0x29dfbd: any) => {
    interactiveMessage: {
        body: {
            text: any;
        };
        carouselMessage: {
            cards: any;
            messageVersion: number;
            carouselCardType: number;
        };
    };
};
export declare const sendCarousel: (_0x29e229: any, _0x1b6a8d: any, _0x4f8aa3: any, _0x54835c: any) => Promise<any>;
export declare const sendList: (_0x5ec1fa: any, _0x1d1824: any, _0x43bd2c: any) => Promise<any>;
