import { proto } from '../../WAProto/index.js';
export declare const messageAssociationTypes: {
     
    UNKNOWN: proto.MessageAssociation.AssociationType;
     
    MEDIA_ALBUM: proto.MessageAssociation.AssociationType;
     
    BOT_PLUGIN: proto.MessageAssociation.AssociationType;
     
    EVENT_COVER_IMAGE: proto.MessageAssociation.AssociationType;
     
    STATUS_POLL: proto.MessageAssociation.AssociationType;
     
    HD_VIDEO_DUAL_UPLOAD: proto.MessageAssociation.AssociationType;
     
    STATUS_EXTERNAL_RESHARE: proto.MessageAssociation.AssociationType;
     
    MEDIA_POLL: proto.MessageAssociation.AssociationType;
     
    STATUS_ADD_YOURS: proto.MessageAssociation.AssociationType;
     
    STATUS_NOTIFICATION: proto.MessageAssociation.AssociationType;
     
    HD_IMAGE_DUAL_UPLOAD: proto.MessageAssociation.AssociationType;
     
    STICKER_ANNOTATION: proto.MessageAssociation.AssociationType;
     
    MOTION_PHOTO: proto.MessageAssociation.AssociationType;
     
    STATUS_LINK_ACTION: proto.MessageAssociation.AssociationType;
     
    VIEW_ALL_REPLIES: proto.MessageAssociation.AssociationType;
     
    STATUS_ADD_YOURS_AI_IMAGINE: proto.MessageAssociation.AssociationType;
     
    STATUS_QUESTION: proto.MessageAssociation.AssociationType;
     
    STATUS_ADD_YOURS_DIWALI: proto.MessageAssociation.AssociationType;
     
    STATUS_REACTION: proto.MessageAssociation.AssociationType;
     
    HEVC_VIDEO_DUAL_UPLOAD: proto.MessageAssociation.AssociationType;
     
    POLL_ADD_OPTION: number;
     
    AV1_VIDEO_DUAL_UPLOAD: number;
     
    STREAMED_HD_VIDEO_DUAL_UPLOAD: number;
     
    ORIGINAL_VIDEO_DUAL_UPLOAD: number;
     
    ORIGINAL_IMAGE_DUAL_UPLOAD: number;
     
    STREAMED_HEVC_VIDEO_DUAL_UPLOAD: number;
};




export type WAMessageAssociationType = keyof typeof messageAssociationTypes | 'HD';
