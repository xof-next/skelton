 
export interface BusinessAgent {
    id: string;
    name: string;
     
    deviceId: number;
    deleted: boolean;
    isMe: boolean;
}
export interface ChatAssignmentUpdate {
    jid: string;
     
    agentId: string;
}
export interface BusinessAgentUpdate extends BusinessAgent {
     
    removed: boolean;
}
