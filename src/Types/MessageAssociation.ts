import { proto } from '../../WAProto/index.js'

const { AssociationType } = proto.MessageAssociation



type NewerAssociationTypeName =
	| 'POLL_ADD_OPTION'
	| 'AV1_VIDEO_DUAL_UPLOAD'
	| 'STREAMED_HD_VIDEO_DUAL_UPLOAD'
	| 'ORIGINAL_VIDEO_DUAL_UPLOAD'
	| 'ORIGINAL_IMAGE_DUAL_UPLOAD'
	| 'STREAMED_HEVC_VIDEO_DUAL_UPLOAD'

export const messageAssociationTypes = {
	 
	UNKNOWN: AssociationType.UNKNOWN,
	 
	MEDIA_ALBUM: AssociationType.MEDIA_ALBUM,
	 
	BOT_PLUGIN: AssociationType.BOT_PLUGIN,
	 
	EVENT_COVER_IMAGE: AssociationType.EVENT_COVER_IMAGE,
	 
	STATUS_POLL: AssociationType.STATUS_POLL,
	 
	HD_VIDEO_DUAL_UPLOAD: AssociationType.HD_VIDEO_DUAL_UPLOAD,
	 
	STATUS_EXTERNAL_RESHARE: AssociationType.STATUS_EXTERNAL_RESHARE,
	 
	MEDIA_POLL: AssociationType.MEDIA_POLL,
	 
	STATUS_ADD_YOURS: AssociationType.STATUS_ADD_YOURS,
	 
	STATUS_NOTIFICATION: AssociationType.STATUS_NOTIFICATION,
	 
	HD_IMAGE_DUAL_UPLOAD: AssociationType.HD_IMAGE_DUAL_UPLOAD,
	 
	STICKER_ANNOTATION: AssociationType.STICKER_ANNOTATION,
	 
	MOTION_PHOTO: AssociationType.MOTION_PHOTO,
	 
	STATUS_LINK_ACTION: AssociationType.STATUS_LINK_ACTION,
	 
	VIEW_ALL_REPLIES: AssociationType.VIEW_ALL_REPLIES,
	 
	STATUS_ADD_YOURS_AI_IMAGINE: AssociationType.STATUS_ADD_YOURS_AI_IMAGINE,
	 
	STATUS_QUESTION: AssociationType.STATUS_QUESTION,
	 
	STATUS_ADD_YOURS_DIWALI: AssociationType.STATUS_ADD_YOURS_DIWALI,
	 
	STATUS_REACTION: AssociationType.STATUS_REACTION,
	 
	HEVC_VIDEO_DUAL_UPLOAD: AssociationType.HEVC_VIDEO_DUAL_UPLOAD,
	 
	POLL_ADD_OPTION: 20,
	 
	AV1_VIDEO_DUAL_UPLOAD: 21,
	 
	STREAMED_HD_VIDEO_DUAL_UPLOAD: 22,
	 
	ORIGINAL_VIDEO_DUAL_UPLOAD: 23,
	 
	ORIGINAL_IMAGE_DUAL_UPLOAD: 24,
	 
	STREAMED_HEVC_VIDEO_DUAL_UPLOAD: 25
} satisfies Record<keyof typeof AssociationType | NewerAssociationTypeName, number>





export type WAMessageAssociationType = keyof typeof messageAssociationTypes | 'HD'
