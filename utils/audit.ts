import { Devotee } from '../types';
import { formatDateDDMMYYYY } from './date';

const FIELD_LABELS: Record<string, string> = {
    'name': 'Name',
    'mobile': 'Mobile',
    'group': 'Group',
    'category': 'Category',
    'initiation': 'Initiation',
    'initiated-name': 'Initiated Name',
    'initiation-date': '1st Initiation Date',
    'initiated-by': 'Initiated By',
    '2nd-initiation-date': '2nd Initiation Date',
    '2nd-initiated-by': '2nd Initiated By',
    'birthday': 'Birthday',
    'chanting': 'Chanting',
    'profession': 'Profession',
    'profession-details': 'Profession Details',
    'current-address': 'Current Address',
    'permanent-address': 'Permanent Address',
    'city': 'City',
    'hometown': 'Hometown',
    'gmap': 'Google Map',
    'services': 'Services',
    'skill': 'Skills',
    'hobby': 'Hobby',
    'about': 'About',
    'preaching-place': 'Preaching Place',
    'age': 'Age',
    'gender': 'Gender',
    'marital-status': 'Marital Status'
};

const IGNORED_FIELDS = new Set([
    'id', 'lastInteractionTime', 'lastMessage', 'pinned', 'hasTag', 
    'avatarUrl', 'avatarInitial', 'facilitatorId', 'facilitatorName', 
    'tasks', 'messages', 'sadhana', 'wished-year', 'interaction', 'follow-up-date'
]);

export const generateAuditTrail = (oldData: Partial<Devotee>, newData: any, editorName: string): string | null => {
    const changes: string[] = [];

    // Keys in new data to check
    Object.keys(newData).forEach(key => {
        if (IGNORED_FIELDS.has(key)) return;

        let oldVal = oldData[key];
        let newVal = newData[key];

        // Normalize empty values
        if (oldVal === undefined || oldVal === null) oldVal = "";
        if (newVal === undefined || newVal === null) newVal = "";

        // Compare as strings
        if (String(oldVal).trim() !== String(newVal).trim()) {
            const label = FIELD_LABELS[key] || key;
            
            // Format dates for readability
            if (key.includes('date') || key === 'birthday') {
                oldVal = oldVal ? formatDateDDMMYYYY(String(oldVal)) : "Empty";
                newVal = newVal ? formatDateDDMMYYYY(String(newVal)) : "Empty";
            }

            if (!oldVal && newVal) {
                changes.push(`${label} added: "${newVal}"`);
            } else if (oldVal && !newVal) {
                changes.push(`${label} removed`);
            } else {
                changes.push(`${label}: ${oldVal} → ${newVal}`);
            }
        }
    });

    if (changes.length === 0) return null;

    return `${editorName} updated profile: ${changes.join(', ')}`;
};