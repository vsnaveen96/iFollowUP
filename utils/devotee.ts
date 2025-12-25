import { Devotee } from '../types';

// Helper to display name (handling initiated name)
export const getDisplayName = (d: Devotee) => {
    if ((d.initiation === 'Harinam' || d.initiation === 'Brahman') && d['initiated-name']) {
        return `${d['initiated-name']} - ${d.name}`;
    }
    return d.name;
};