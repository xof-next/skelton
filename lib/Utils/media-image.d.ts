export declare const getImageProcessingLibrary: () => Promise<{
    sharp: any;
    jimp?: undefined;
} | {
    jimp: any;
    sharp?: undefined;
}>;
