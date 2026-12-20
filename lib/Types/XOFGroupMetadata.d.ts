import type { Contact } from './XOFContact.js';
import type { WAMessageAddressingMode } from './XOFMessage.js';
export type GroupParticipant = Contact & {
    isAdmin?: boolean;
    isSuperAdmin?: boolean;
    admin?: 'admin' | 'superadmin' | null;
};
export type ParticipantAction = 'add' | 'remove' | 'promote' | 'demote' | 'modify';




export type GroupMemberShareHistoryMode = 'admin_share' | 'all_member_share' | 'all_member_share_toggle_on';
export type RequestJoinAction = 'created' | 'revoked' | 'rejected';
export type RequestJoinMethod = 'invite_link' | 'linked_group_join' | 'non_admin_add' | undefined;
export interface GroupMetadata {
    id: string;
    notify?: string;
     
    addressingMode?: WAMessageAddressingMode;
    owner: string | undefined;
    ownerPn?: string | undefined;
    ownerUsername?: string | undefined;
    owner_country_code?: string | undefined;
    subject: string;
     
    subjectOwner?: string;
    subjectOwnerPn?: string;
    subjectOwnerUsername?: string;
     
    subjectTime?: number;
    creation?: number;
    desc?: string;
    descOwner?: string;
    descOwnerPn?: string;
    descOwnerUsername?: string;
    descId?: string;
    descTime?: number;
     
    linkedParent?: string;
     
    restrict?: boolean;
     
    announce?: boolean;
     
    memberAddMode?: boolean;
     
    joinApprovalMode?: boolean;
     
    memberShareGroupHistoryMode?: GroupMemberShareHistoryMode;
     
    isCommunity?: boolean;
     
    isCommunityAnnounce?: boolean;
     
    size?: number;
    participants: GroupParticipant[];
    ephemeralDuration?: number;
    inviteCode?: string;
     
    author?: string;
    authorPn?: string;
    authorUsername?: string;
}
export type GroupCreateOptions = {
    



    memberShareGroupHistoryMode?: 'admin_share' | 'all_member_share';
};
export interface WAGroupCreateResponse {
    status: number;
    gid?: string;
    participants?: [{
        [key: string]: {};
    }];
}
export interface GroupModificationResponse {
    status: number;
    participants?: {
        [key: string]: {};
    };
}
