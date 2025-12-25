import { useMemo, useState } from 'react';
import { Devotee, ProFilterState, initialProFilterState } from '../../../types';

const isChantingInRange = (filterValue: string, devoteeChanting: any) => {
    if (!filterValue) return true;
    if (!devoteeChanting && devoteeChanting !== 0) return false;
    
    const num = parseInt(String(devoteeChanting).replace(/\D/g, ''));
    if (isNaN(num)) return false;

    if (filterValue.includes('-')) {
        const parts = filterValue.split('-').map(p => parseInt(p.trim()));
        if (parts.length === 2) {
            return num >= parts[0] && num <= parts[1];
        }
    }
    
    if (filterValue.includes('+')) {
        return num >= parseInt(filterValue);
    }

    return num === parseInt(filterValue);
};

const matchPartialOrExact = (devoteeValue: string | undefined, filterValue: string) => {
    if (!filterValue) return true;
    if (!devoteeValue) return false;
    const parts = devoteeValue.split(',').map(s => s.trim().toLowerCase());
    return parts.includes(filterValue.toLowerCase());
};

const matchesFilters = (d: Devotee, filters: ProFilterState, skipKey?: string) => {
    if (skipKey !== 'gender' && filters.gender && d.gender !== filters.gender) return false;
    if (skipKey !== 'maritalStatus' && filters.maritalStatus && d['marital-status'] !== filters.maritalStatus) return false;
    if (skipKey !== 'category' && filters.category && d.category !== filters.category) return false;
    if (skipKey !== 'group' && filters.group && d.group !== filters.group) return false;
    if (skipKey !== 'initiation' && filters.initiation && d.initiation !== filters.initiation) return false;
    if (skipKey !== 'profession' && filters.profession && d.profession !== filters.profession) return false;
    if (skipKey !== 'city' && filters.city && d.city !== filters.city) return false;
    if (skipKey !== 'hometown' && filters.hometown && d.hometown !== filters.hometown) return false;
    
    // Multi-select aware matching
    if (skipKey !== 'skill' && filters.skill && !matchPartialOrExact(d.skill, filters.skill)) return false;
    if (skipKey !== 'services' && filters.services && !matchPartialOrExact(d.services, filters.services)) return false;
    
    if (skipKey !== 'preaching-place' && filters['preaching-place'] && (d['preaching-place'] || d.preachingPlace) !== filters['preaching-place']) return false;
    
    if (skipKey !== 'age') {
        if (filters.ageMin || filters.ageMax) {
            const dAge = parseInt(String(d.age || 0));
            const min = filters.ageMin ? parseInt(filters.ageMin) : 0;
            const max = filters.ageMax ? parseInt(filters.ageMax) : 999;
            if (dAge < min || dAge > max) return false;
        }
    }

    if (skipKey !== 'chanting' && filters.chanting && !isChantingInRange(filters.chanting, d.chanting)) return false;
    
    if (skipKey !== 'hasGmap') {
        if (filters.hasGmap === 'yes' && !d.gmap) return false;
        if (filters.hasGmap === 'no' && d.gmap) return false;
    }

    if (skipKey !== 'labelId' && filters.labelId && (!d.labels || !d.labels[filters.labelId])) return false;

    return true;
};

export const useDevoteeFilters = (devotees: Devotee[]) => {
    const [activeFilters, setActiveFilters] = useState<ProFilterState>(initialProFilterState);

    const filterCounts = useMemo(() => {
        let count = 0;
        Object.entries(activeFilters).forEach(([key, value]) => {
            if (key === 'hasGmap') {
                if (value !== 'all') count++;
            } else if (value !== '' && key !== 'ageMin' && key !== 'ageMax') {
                count++;
            }
        });
        if (activeFilters.ageMin || activeFilters.ageMax) count++;
        return count;
    }, [activeFilters]);

    const dynamicOptions = useMemo(() => {
        const getDiscoveryOptions = (key: string, extractor: (d: Devotee) => any, isMulti: boolean = false) => {
            const options = new Set<string>();
            devotees.forEach(d => {
                if (matchesFilters(d, activeFilters, key)) {
                    const val = extractor(d);
                    if (val !== undefined && val !== null) {
                        const strVal = String(val).trim();
                        if (strVal !== '' && !strVal.toLowerCase().startsWith('select')) {
                            if (isMulti) {
                                strVal.split(',').forEach(part => {
                                    const p = part.trim();
                                    if (p) options.add(p);
                                });
                            } else {
                                options.add(strVal);
                            }
                        }
                    }
                }
            });
            return Array.from(options).sort((a, b) => (a || "").localeCompare(b || ""));
        };

        return {
            cities: getDiscoveryOptions('city', d => d.city),
            hometowns: getDiscoveryOptions('hometown', d => d.hometown),
            groups: getDiscoveryOptions('group', d => d.group),
            preachingPlaces: getDiscoveryOptions('preaching-place', d => d['preaching-place'] || d.preachingPlace),
            skills: getDiscoveryOptions('skill', d => d.skill, true),
            services: getDiscoveryOptions('services', d => d.services, true),
            categories: getDiscoveryOptions('category', d => d.category),
            initiations: getDiscoveryOptions('initiation', d => d.initiation),
            professions: getDiscoveryOptions('profession', d => d.profession),
            maritalStatuses: getDiscoveryOptions('maritalStatus', d => d['marital-status']),
            genders: getDiscoveryOptions('gender', d => d.gender),
        };
    }, [devotees, activeFilters]);

    const filteredDevotees = useMemo(() => {
        return devotees.filter(d => matchesFilters(d, activeFilters));
    }, [devotees, activeFilters]);

    const updateFilter = (key: keyof ProFilterState, value: string) => {
        setActiveFilters(prev => ({ ...prev, [key]: value }));
    };

    const clearFilters = () => setActiveFilters(initialProFilterState);

    const removeFilter = (key: keyof ProFilterState) => {
        if (key === 'ageMin' || key === 'ageMax') {
             setActiveFilters(prev => ({ ...prev, ageMin: '', ageMax: '' }));
        } else {
             setActiveFilters(prev => ({ ...prev, [key]: key === 'hasGmap' ? 'all' : '' }));
        }
    };

    return {
        activeFilters,
        filteredDevotees,
        filterCounts,
        dynamicOptions,
        updateFilter,
        clearFilters,
        removeFilter
    };
};