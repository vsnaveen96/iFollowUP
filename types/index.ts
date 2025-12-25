export type Message = { id: string; text: string; sender: 'me' | 'them'; time: string; timestamp?: string; type?: 'user' | 'system'; senderName?: string; };
export type Task = { id: string; text: string; completed: boolean; dueDate?: string; category?: string; recurrence?: string; recurrenceId?: string; nextInstanceCreated?: boolean; };
export type Category = { id: string; name: string; color: string; };

export type UserStatus = 'pending' | 'approved' | 'blocked';

export type MasterDataRequest = {
    id: string;
    type: 'groups' | 'cities' | 'places' | 'services' | 'skills' | 'facilitator_approval';
    requestedValue?: string;
    reason?: string;
    requesterId?: string;
    requesterName: string;
    status: 'pending' | 'approved' | 'rejected';
    timestamp: any;
    facilitator_uid?: string;
    facilitator_email?: string;
};

export type ProFilterState = {
    gender: string;
    maritalStatus: string;
    category: string;
    group: string;
    initiation: string;
    profession: string;
    city: string;
    hometown: string;
    skill: string;
    services: string;
    'preaching-place': string;
    hasGmap: 'all' | 'yes' | 'no';
    chanting: string;
    age: string;
    ageMin: string;
    ageMax: string;
    labelId: string;
};

export const initialProFilterState: ProFilterState = {
    gender: '',
    maritalStatus: '',
    category: '',
    group: '',
    initiation: '',
    profession: '',
    city: '',
    hometown: '',
    skill: '',
    services: '',
    'preaching-place': '',
    hasGmap: 'all',
    chanting: '',
    age: '',
    ageMin: '',
    ageMax: '',
    labelId: '',
};

export type Devotee = {
    id: string; 
    name: string;
    avatarInitial?: string;
    avatarUrl?: string;
    pinned: boolean;
    hasTag: boolean;
    labels?: Record<string, { name: string, color: string }>;
    interaction?: string;
    lastInteractionTime?: string; 
    lastMessage?: string;
    birthday?: string;
    'follow-up-date'?: string;
    'wished-year'?: string;
    tasks?: Record<string, Task>;
    // GMap fields
    gmap?: string;
    gmap_lat?: number;
    gmap_lng?: number;
    // Other fields
    gender?: string;
    'marital-status'?: string;
    initiation?: string;
    'profession-details'?: string;
    'initiated-name'?: string;
    'initiation-date'?: string;
    'initiated-by'?: string;
    '2nd-initiation-date'?: string;
    '2nd-initiated-by'?: string;
    facilitatorId?: string;
    facilitatorName?: string;
    [key: string]: any; 
};