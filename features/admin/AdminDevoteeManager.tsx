import React, { useState, useEffect, useMemo } from 'react';
import { useAdminData, Facilitator } from './hooks/useAdminData';
import { FacilitatorCard } from './components/FacilitatorCard';
import { DevoteeListItem } from '../devotees/DevoteeListItem';
import { Devotee, ProFilterState } from '../../types';
import { ArrowLeftIcon, SearchIcon, ServerStackIcon, ExclamationTriangleIcon, UserIcon, SparklesIcon, Squares2X2Icon, ListTreeIcon, ChevronDownIcon, ShieldCheckIcon, ArrowsPointingOutIcon, ArrowsPointingInIcon, DevoteesIcon, TagIcon, FolderIcon } from '../../components/icons';

interface AdminDevoteeManagerProps {
    searchQuery: string;
    onItemClick: (d: Devotee) => void;
    onAvatarClick: (d: Devotee) => void;
    onLongPress: (id: string) => void;
    selectedDevoteeIds: Set<string>;
    personalDevotees: Devotee[]; 
    currentUserId: string; 
    activeFilters?: ProFilterState;
}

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

export const AdminDevoteeManager: React.FC<AdminDevoteeManagerProps> = ({
    searchQuery,
    onItemClick,
    onAvatarClick,
    onLongPress,
    selectedDevoteeIds,
    personalDevotees,
    currentUserId,
    activeFilters
}) => {
    const { facilitators, globalDevotees, isLoading, error } = useAdminData(true);
    const [activeTab, setActiveTab] = useState<'My List' | 'Facilitators' | 'Groups' | 'Team'>('Team');
    const [selectedFacilitatorId, setSelectedFacilitatorId] = useState<string | null>(null);
    const [viewMode, setViewMode] = useState<'grid' | 'hierarchy'>('grid');
    const [expandedFacilitatorIds, setExpandedFacilitatorIds] = useState<Set<string>>(new Set());
    const [expandedGroupIds, setExpandedGroupIds] = useState<Set<string>>(new Set());

    // Identity Set for exclusion
    const facilitatorIdSet = useMemo(() => new Set(facilitators.map(f => f.uid)), [facilitators]);

    // Filter Helper: Apply the predicate to any devotee list
    const applyFilters = (list: Devotee[]) => {
        if (!activeFilters) return list;
        return list.filter(d => {
            if (activeFilters.gender && d.gender !== activeFilters.gender) return false;
            if (activeFilters.maritalStatus && d['marital-status'] !== activeFilters.maritalStatus) return false;
            if (activeFilters.category && d.category !== activeFilters.category) return false;
            if (activeFilters.group && d.group !== activeFilters.group) return false;
            if (activeFilters.initiation && d.initiation !== activeFilters.initiation) return false;
            if (activeFilters.profession && d.profession !== activeFilters.profession) return false;
            if (activeFilters.city && d.city !== activeFilters.city) return false;
            if (activeFilters.hometown && d.hometown !== activeFilters.hometown) return false;
            
            if (activeFilters.ageMin || activeFilters.ageMax) {
                const dAge = parseInt(String(d.age || 0));
                const min = activeFilters.ageMin ? parseInt(activeFilters.ageMin) : 0;
                const max = activeFilters.ageMax ? parseInt(activeFilters.ageMax) : 999;
                if (dAge < min || dAge > max) return false;
            }

            if (activeFilters.chanting && !isChantingInRange(activeFilters.chanting, d.chanting)) return false;
            
            if (activeFilters.hasGmap === 'yes' && !d.gmap) return false;
            if (activeFilters.hasGmap === 'no' && d.gmap) return false;

            if (activeFilters.labelId && (!d.labels || !d.labels[activeFilters.labelId])) return false;

            return true;
        });
    };

    useEffect(() => {
        if (error) {
            setActiveTab('My List');
        }
    }, [error]);

    const followUpFacilitators = useMemo(() => {
        return facilitators.filter(f => f.uid !== currentUserId);
    }, [facilitators, currentUserId]);

    const directoryFacilitators = useMemo(() => {
        const sorted = [...facilitators];
        const adminIdx = sorted.findIndex(f => f.uid === currentUserId);
        if (adminIdx > -1) {
            const [admin] = sorted.splice(adminIdx, 1);
            sorted.unshift(admin);
        }
        return sorted;
    }, [facilitators, currentUserId]);

    // Map Facilitators to Devotee structure for "Facilitator FollowUp" tab
    const facilitatorDevotees = useMemo(() => {
        return followUpFacilitators.map(fac => {
            const existing = personalDevotees.find(d => d.id === fac.uid);
            const mapped: Devotee = {
                id: fac.uid,
                name: fac.name,
                mobile: fac.mobile,
                avatarUrl: fac.avatarUrl,
                avatarInitial: fac.name ? fac.name.charAt(0).toUpperCase() : '?',
                pinned: existing?.pinned || false,
                hasTag: existing?.hasTag || false,
                lastInteractionTime: existing?.lastInteractionTime,
                lastMessage: existing?.lastMessage,
                interaction: existing?.interaction,
                group: fac.group,
                facilitatorName: 'System', 
                isFacilitator: true, // Special flag for visual identity and update routing
                ...((existing || {}) as any)
            };
            return mapped;
        });
    }, [followUpFacilitators, personalDevotees]);

    // Grouping Logic for "Groups" Tab
    const groupedByGroups = useMemo(() => {
        // Combined list of students and the facilitators assigned to groups
        let filteredStudents = applyFilters(globalDevotees.filter(d => !facilitatorIdSet.has(d.id)));
        let filteredFacilitators = applyFilters(facilitatorDevotees.filter(f => f.group));
        
        let combined = [...filteredStudents, ...filteredFacilitators];
        
        if (searchQuery) {
            const q = searchQuery.toLowerCase();
            combined = combined.filter(d => 
                (d.name || "").toLowerCase().includes(q) || 
                (d.mobile && d.mobile.includes(q)) ||
                (d.city && d.city.toLowerCase().includes(q)) ||
                (d.hometown && d.hometown.toLowerCase().includes(q))
            );
        }

        const groups: Record<string, Devotee[]> = {};
        combined.forEach(d => {
            const gName = d.group || "Unassigned";
            if (!groups[gName]) groups[gName] = [];
            groups[gName].push(d);
        });

        return Object.keys(groups).sort((a, b) => {
            if (a === "Unassigned") return 1;
            if (b === "Unassigned") return -1;
            return (a || "").localeCompare(b || "");
        }).reduce((acc, key) => {
            acc[key] = groups[key];
            return acc;
        }, {} as Record<string, Devotee[]>);
    }, [globalDevotees, facilitatorDevotees, searchQuery, activeFilters, facilitatorIdSet]);

    const toggleFacilitator = (uid: string) => {
        const newSet = new Set(expandedFacilitatorIds);
        if (newSet.has(uid)) newSet.delete(uid);
        else newSet.add(uid);
        setExpandedFacilitatorIds(newSet);
    };

    const toggleGroup = (gName: string) => {
        const newSet = new Set(expandedGroupIds);
        if (newSet.has(gName)) newSet.delete(gName);
        else newSet.add(gName);
        setExpandedGroupIds(newSet);
    };

    const toggleAllFacilitators = () => {
        if (expandedFacilitatorIds.size === directoryFacilitators.length) setExpandedFacilitatorIds(new Set());
        else setExpandedFacilitatorIds(new Set(directoryFacilitators.map(f => f.uid)));
    };

    const toggleAllGroups = () => {
        const groupNames = Object.keys(groupedByGroups);
        if (expandedGroupIds.size === groupNames.length) setExpandedGroupIds(new Set());
        else setExpandedGroupIds(new Set(groupNames));
    };

    const isGlobalSearch = searchQuery.length > 0;

    const displayedDevotees = useMemo(() => {
        let baseList: Devotee[] = [];

        if (activeTab === 'Facilitators') {
            baseList = facilitatorDevotees;
        } else if (isGlobalSearch && activeTab !== 'Groups') {
            baseList = error ? personalDevotees.filter(d => !facilitatorIdSet.has(d.id)) : globalDevotees.filter(d => !facilitatorIdSet.has(d.id));
        } else if (activeTab === 'My List') {
            baseList = personalDevotees.filter(d => !facilitatorIdSet.has(d.id));
        } else if (selectedFacilitatorId) {
            baseList = globalDevotees.filter(d => d.facilitatorId === selectedFacilitatorId && !facilitatorIdSet.has(d.id));
        } else if (activeTab === 'Team') {
            baseList = globalDevotees.filter(d => !facilitatorIdSet.has(d.id));
        }

        let result = applyFilters(baseList);

        if (searchQuery && activeTab !== 'Groups') {
            const q = searchQuery.toLowerCase();
            result = result.filter(d => 
                (d.name || "").toLowerCase().includes(q) || 
                (d.mobile && d.mobile.includes(q)) ||
                (d.city && d.city.toLowerCase().includes(q)) ||
                (d.hometown && d.hometown.toLowerCase().includes(q))
            );
        }

        result.sort((a, b) => {
            if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
            const timeA = a.lastInteractionTime ? new Date(a.lastInteractionTime).getTime() : 0;
            const timeB = b.lastInteractionTime ? new Date(b.lastInteractionTime).getTime() : 0;
            if (timeA !== timeB) return timeB - timeA;
            return (a.name || "").localeCompare(b.name || "");
        });

        return result;
    }, [activeTab, searchQuery, isGlobalSearch, facilitatorDevotees, error, personalDevotees, globalDevotees, selectedFacilitatorId, activeFilters, facilitatorIdSet]);

    const selectedFacilitator = facilitators.find(f => f.uid === selectedFacilitatorId);

    const TabSwitcher = () => (
        <div className="sticky top-0 z-20 bg-white pb-2">
            <div className="flex p-1 bg-gray-100 rounded-xl mx-4 shadow-sm">
                <button 
                    onClick={() => { setActiveTab('My List'); setSelectedFacilitatorId(null); }}
                    className={`flex-1 py-1.5 px-0.5 rounded-lg text-[9px] xs:text-[10px] sm:text-xs font-bold uppercase tracking-tighter xs:tracking-tight sm:tracking-wide transition-all truncate whitespace-nowrap ${activeTab === 'My List' ? 'bg-white text-teal-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                >
                    My List
                </button>
                <button 
                    onClick={() => { setActiveTab('Facilitators'); setSelectedFacilitatorId(null); }}
                    className={`flex-1 py-1.5 px-0.5 rounded-lg text-[9px] xs:text-[10px] sm:text-xs font-bold uppercase tracking-tighter xs:tracking-tight sm:tracking-wide transition-all flex items-center justify-center gap-1 truncate whitespace-nowrap ${activeTab === 'Facilitators' ? 'bg-white text-teal-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'} ${error ? 'opacity-50 cursor-not-allowed' : ''}`}
                    disabled={!!error}
                >
                    Facilitator FU
                </button>
                <button 
                    onClick={() => { setActiveTab('Groups'); setSelectedFacilitatorId(null); }}
                    className={`flex-1 py-1.5 px-0.5 rounded-lg text-[9px] xs:text-[10px] sm:text-xs font-bold uppercase tracking-tighter xs:tracking-tight sm:tracking-wide transition-all flex items-center justify-center gap-1 truncate whitespace-nowrap ${activeTab === 'Groups' ? 'bg-white text-teal-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'} ${error ? 'opacity-50 cursor-not-allowed' : ''}`}
                    disabled={!!error}
                >
                    Groups
                </button>
                <button 
                    onClick={() => { setActiveTab('Team'); setSelectedFacilitatorId(null); }}
                    className={`flex-1 py-1.5 px-0.5 rounded-lg text-[9px] xs:text-[10px] sm:text-xs font-bold uppercase tracking-tighter xs:tracking-tight sm:tracking-wide transition-all flex items-center justify-center gap-1 truncate whitespace-nowrap ${activeTab === 'Team' ? 'bg-white text-teal-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'} ${error ? 'opacity-50 cursor-not-allowed' : ''}`}
                    disabled={!!error}
                >
                    Team
                </button>
            </div>
        </div>
    );

    const renderHierarchyItem = (fac: Facilitator) => {
        const isExpanded = expandedFacilitatorIds.has(fac.uid);
        const facDevotees = applyFilters(globalDevotees.filter(d => d.facilitatorId === fac.uid && !facilitatorIdSet.has(d.id)));
        const isAdmin = fac.uid === currentUserId;

        if (facDevotees.length === 0 && activeFilters && Object.values(activeFilters).some(v => v !== '' && v !== 'all')) return null;

        return (
             <div key={fac.uid} className="bg-white border border-gray-200 rounded-xl mb-3 overflow-hidden shadow-sm transition-all hover:shadow-md">
                <div
                    onClick={() => toggleFacilitator(fac.uid)}
                    className={`flex items-center p-3 cursor-pointer transition-colors ${isExpanded ? 'bg-gray-50' : 'hover:bg-gray-50'}`}
                >
                    <div className="relative">
                         <div className="w-10 h-10 rounded-full border border-gray-100 shadow-sm overflow-hidden flex items-center justify-center bg-white">
                             {fac.avatarUrl ? (
                                <img src={fac.avatarUrl} alt={fac.name} className="w-full h-full object-cover" />
                             ) : (
                                <span className="text-sm font-bold text-gray-500">{fac.name.charAt(0).toUpperCase()}</span>
                             )}
                         </div>
                         {isAdmin && <ShieldCheckIcon className="absolute -bottom-1 -right-1 w-4 h-4 text-teal-600 bg-white rounded-full p-0.5 border border-gray-100" />}
                    </div>
                    <div className="ml-3 flex-1">
                        <h3 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                             {fac.name} {isAdmin && <span className="text-[10px] text-gray-400 font-medium bg-gray-100 px-1.5 rounded-full">(You)</span>}
                        </h3>
                        <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-xs text-teal-600 font-semibold bg-teal-50 px-1.5 rounded-md">{facDevotees.length} matches</span>
                        </div>
                    </div>
                    <div className={`p-2 rounded-full transition-all ${isExpanded ? 'bg-gray-200' : 'hover:bg-gray-100'}`}>
                        <ChevronDownIcon className={`w-4 h-4 text-gray-500 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} />
                    </div>
                </div>
                
                <div className={`transition-all duration-300 ease-in-out overflow-hidden ${isExpanded ? 'max-h-[2000px] opacity-100' : 'max-h-0 opacity-0'}`}>
                    <div className="border-t border-gray-100 bg-gray-50/30 pb-2 pl-4">
                        <div className="border-l-2 border-gray-200 ml-3 pl-1 pt-1 pb-1">
                            {facDevotees.length === 0 ? (
                                <p className="text-center py-4 text-xs text-gray-400 italic">No matching devotees.</p>
                            ) : (
                                <ul className="divide-y divide-gray-100">
                                    {facDevotees.map(d => (
                                        <DevoteeListItem 
                                            key={d.id} 
                                            devotee={d} 
                                            isSelected={selectedDevoteeIds.has(d.id)} 
                                            onItemClick={onItemClick} 
                                            onLongPress={onLongPress} 
                                            onAvatarClick={onAvatarClick} 
                                        />
                                    ))}
                                </ul>
                            )}
                        </div>
                    </div>
                </div>
             </div>
        )
    }

    if (activeTab === 'Facilitators') {
        return (
            <div className="pb-32 pt-2">
                <TabSwitcher />
                {error && (
                    <div className="px-4 pb-2">
                        <div className="bg-orange-50 text-orange-700 text-xs p-2 rounded-lg flex items-center gap-2">
                            <ExclamationTriangleIcon className="w-4 h-4" />
                            <span>List unavailable due to permissions.</span>
                        </div>
                    </div>
                )}
                 <div className="px-4 py-2 bg-gray-50 border-b border-gray-100 flex items-center gap-2 mb-2 sticky top-12 z-10">
                    <SparklesIcon className="w-4 h-4 text-teal-600" />
                    <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">
                        Facilitators FU List ({displayedDevotees.length})
                    </span>
                </div>
                {displayedDevotees.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-40 text-gray-400">
                        <UserIcon className="w-12 h-12 mb-2 opacity-20" />
                        <p className="text-sm">{searchQuery ? 'No facilitators found.' : 'No facilitators available.'}</p>
                    </div>
                ) : (
                    <ul>
                        {displayedDevotees.map(devotee => (
                            <DevoteeListItem 
                                key={devotee.id} 
                                devotee={devotee} 
                                isSelected={selectedDevoteeIds.has(devotee.id)} 
                                onItemClick={onItemClick} 
                                onLongPress={onLongPress} 
                                onAvatarClick={onAvatarClick} 
                            />
                        ))}
                    </ul>
                )}
            </div>
        );
    }

    if (activeTab === 'Groups') {
        const groupEntries = Object.entries(groupedByGroups) as [string, Devotee[]][];

        return (
            <div className="pb-32 pt-2">
                <TabSwitcher />
                <div className="px-4 space-y-4">
                    <div className="flex items-center justify-between mb-2 px-1">
                        <div className="flex items-center gap-3">
                            <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                                <DevoteesIcon className="w-5 h-5 text-teal-600" />
                                Group Overview
                            </h2>
                            <span className="text-xs font-bold text-gray-400 bg-gray-100 px-2 py-1 rounded-md">
                                {groupEntries.length} Groups
                            </span>
                        </div>
                        <button
                            onClick={toggleAllGroups}
                            className="flex items-center gap-1 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded-lg text-[10px] font-bold text-gray-600 uppercase tracking-wide transition-colors"
                        >
                            {expandedGroupIds.size === groupEntries.length ? (
                                <><ArrowsPointingInIcon className="w-3.5 h-3.5" /><span>Collapse All</span></>
                            ) : (
                                <><ArrowsPointingOutIcon className="w-3.5 h-3.5" /><span>Expand All</span></>
                            )}
                        </button>
                    </div>

                    <div className="animate-fade-in pb-8">
                        {groupEntries.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-40 text-gray-400">
                                <SearchIcon className="w-12 h-12 mb-2 opacity-20" />
                                <p className="text-sm">No groups found matching filters.</p>
                            </div>
                        ) : (
                            groupEntries.map(([gName, list]) => {
                                const isExpanded = expandedGroupIds.has(gName);
                                return (
                                    <div key={gName} className="bg-white border border-gray-200 rounded-xl mb-3 overflow-hidden shadow-sm transition-all hover:shadow-md">
                                        <div
                                            onClick={() => toggleGroup(gName)}
                                            className={`flex items-center p-3 cursor-pointer transition-colors ${isExpanded ? 'bg-teal-50/30' : 'hover:bg-gray-50'}`}
                                        >
                                            <div className={`p-2 rounded-lg ${gName === "Unassigned" ? "bg-gray-100 text-gray-400" : "bg-teal-100 text-teal-600"}`}>
                                                {gName === "Unassigned" ? <FolderIcon className="w-5 h-5" /> : <DevoteesIcon className="w-5 h-5" />}
                                            </div>
                                            <div className="ml-3 flex-1">
                                                <h3 className="text-sm font-bold text-gray-900">{gName}</h3>
                                                <span className="text-[10px] font-bold text-teal-600 uppercase tracking-wider">{list.length} Records</span>
                                            </div>
                                            <div className={`p-2 rounded-full transition-all ${isExpanded ? 'bg-teal-100' : 'hover:bg-gray-100'}`}>
                                                <ChevronDownIcon className={`w-4 h-4 text-gray-500 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} />
                                            </div>
                                        </div>
                                        
                                        <div className={`transition-all duration-300 ease-in-out overflow-hidden ${isExpanded ? 'max-h-[5000px] opacity-100' : 'max-h-0 opacity-0'}`}>
                                            <div className="border-t border-gray-100 bg-white">
                                                <ul className="divide-y divide-gray-50">
                                                    {list.map(devotee => (
                                                        <div key={devotee.id} className="relative">
                                                            {devotee.facilitatorName && (
                                                                <div className="absolute top-2 right-2 z-10 bg-indigo-50 border border-indigo-100 text-indigo-700 text-[8px] px-1.5 py-0.5 rounded-full font-bold shadow-sm pointer-events-none uppercase">
                                                                    By {devotee.facilitatorName}
                                                                </div>
                                                            )}
                                                            <DevoteeListItem 
                                                                devotee={devotee} 
                                                                isSelected={selectedDevoteeIds.has(devotee.id)} 
                                                                onItemClick={onItemClick} 
                                                                onLongPress={onLongPress} 
                                                                onAvatarClick={onAvatarClick} 
                                                            />
                                                        </div>
                                                    ))}
                                                </ul>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            </div>
        );
    }

    if (isGlobalSearch) {
        return (
            <div className="pb-32 pt-2">
                <div className="px-4 py-2 bg-gray-50 border-b border-gray-100 flex items-center gap-2 mb-2 sticky top-0 z-10">
                    <SearchIcon className="w-4 h-4 text-teal-600" />
                    <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">
                        {error ? 'Personal Search' : 'Global Search'} ({displayedDevotees.length})
                    </span>
                </div>
                {error && (
                    <div className="px-4 pb-2">
                        <div className="bg-orange-50 text-orange-700 text-xs p-2 rounded-lg flex items-center gap-2">
                            <ExclamationTriangleIcon className="w-4 h-4" />
                            <span>Global search unavailable. Searching your list only.</span>
                        </div>
                    </div>
                )}
                {displayedDevotees.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-40 text-gray-400">
                        <SearchIcon className="w-12 h-12 mb-2 opacity-20" />
                        <p className="text-sm">No devotees found.</p>
                    </div>
                ) : (
                    <ul>
                        {displayedDevotees.map(devotee => (
                            <div key={devotee.id} className="relative">
                                {devotee.facilitatorName && (
                                    <div className="absolute top-2 right-2 z-10 bg-indigo-50 border border-indigo-100 text-indigo-700 text-[9px] px-1.5 py-0.5 rounded-full font-bold shadow-sm pointer-events-none">
                                        By {devotee.facilitatorName}
                                    </div>
                                )}
                                <DevoteeListItem 
                                    devotee={devotee} 
                                    isSelected={selectedDevoteeIds.has(devotee.id)} 
                                    onItemClick={onItemClick} 
                                    onLongPress={onLongPress} 
                                    onAvatarClick={onAvatarClick} 
                                />
                            </div>
                        ))}
                    </ul>
                )}
            </div>
        );
    }

    if (activeTab === 'Team' && selectedFacilitatorId) {
        return (
            <div className="pb-32 relative">
                <div className="sticky top-0 z-20 bg-indigo-600 text-white px-4 py-3 shadow-md flex items-center justify-between animate-fade-in">
                    <div className="flex items-center gap-3">
                        <button onClick={() => setSelectedFacilitatorId(null)} className="p-1 rounded-full hover:bg-white/20 transition-colors">
                            <ArrowLeftIcon className="w-5 h-5" />
                        </button>
                        <div className="flex flex-col">
                            <span className="text-xs text-indigo-200 font-medium uppercase tracking-wider">Viewing Team</span>
                            <span className="text-sm font-bold leading-tight">{selectedFacilitator?.name}'s List</span>
                        </div>
                    </div>
                    <div className="bg-indigo-700/50 px-3 py-1 rounded-lg text-xs font-bold border border-indigo-500/50">
                        {displayedDevotees.length} Matches
                    </div>
                </div>

                <ul className="pt-2">
                    {displayedDevotees.map(devotee => (
                        <DevoteeListItem 
                            key={devotee.id} 
                            devotee={devotee} 
                            isSelected={selectedDevoteeIds.has(devotee.id)} 
                            onItemClick={onItemClick} 
                            onLongPress={onLongPress} 
                            onAvatarClick={onAvatarClick} 
                        />
                    ))}
                    {displayedDevotees.length === 0 && (
                        <div className="p-8 text-center text-gray-400">
                            <p>No matching devotees found for this facilitator.</p>
                        </div>
                    )}
                </ul>
            </div>
        );
    }

    return (
        <div className="pb-32 pt-2">
            <TabSwitcher />
            
            {error && (
                <div className="mx-4 mb-3 p-3 bg-red-50 border border-red-100 rounded-xl flex items-start gap-3">
                     <ExclamationTriangleIcon className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                     <div>
                         <p className="text-xs font-bold text-red-700">Admin Access Restricted</p>
                         <p className="text-[11px] text-red-600 mt-0.5 leading-snug">Unable to load Team Directory due to security rules. Showing your personal list only.</p>
                     </div>
                </div>
            )}

            {activeTab === 'My List' ? (
                <ul>
                     {displayedDevotees.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-40 text-gray-400">
                            <UserIcon className="w-12 h-12 mb-2 opacity-20" />
                            <p className="text-sm">No matching students in your list.</p>
                        </div>
                    ) : (
                        displayedDevotees.map(devotee => (
                            <DevoteeListItem 
                                key={devotee.id} 
                                devotee={devotee} 
                                isSelected={selectedDevoteeIds.has(devotee.id)} 
                                onItemClick={onItemClick} 
                                onLongPress={onLongPress} 
                                onAvatarClick={onAvatarClick} 
                            />
                        ))
                    )}
                </ul>
            ) : (
                <div className="px-4 space-y-4">
                    {isLoading ? (
                         <div className="flex flex-col items-center justify-center h-40 space-y-4">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
                            <p className="text-gray-400 text-sm font-medium animate-pulse">Loading Team...</p>
                        </div>
                    ) : (
                        <>
                            <div className="flex items-center justify-between mb-2 px-1">
                                <div className="flex flex-col flex-1 min-w-0">
                                    <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2 truncate">
                                        <ServerStackIcon className="w-5 h-5 text-indigo-600 shrink-0" />
                                        Team Directory
                                    </h2>
                                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10px] sm:text-xs font-bold text-gray-500 mt-1 uppercase tracking-tight">
                                        <span className="text-teal-600">facilitators({directoryFacilitators.length})</span>
                                        <span className="text-gray-400">+</span>
                                        <span className="text-orange-600">devotees({displayedDevotees.length})</span>
                                    </div>
                                </div>
                                
                                <div className="flex items-center gap-2 shrink-0 ml-2">
                                    {viewMode === 'hierarchy' && (
                                        <button
                                            onClick={toggleAllFacilitators}
                                            className="flex items-center gap-1 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded-lg text-[10px] font-bold text-gray-600 uppercase tracking-wide transition-colors"
                                        >
                                            {expandedFacilitatorIds.size === directoryFacilitators.length ? (
                                                <><ArrowsPointingInIcon className="w-3.5 h-3.5" /><span>Collapse All</span></>
                                            ) : (
                                                <><ArrowsPointingOutIcon className="w-3.5 h-3.5" /><span>Expand All</span></>
                                            )}
                                        </button>
                                    )}

                                    <div className="bg-gray-100 p-1 rounded-lg flex items-center">
                                        <button onClick={() => setViewMode('grid')} className={`p-1.5 rounded-md transition-all ${viewMode === 'grid' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}><Squares2X2Icon className="w-4 h-4" /></button>
                                        <button onClick={() => setViewMode('hierarchy')} className={`p-1.5 rounded-md transition-all ${viewMode === 'hierarchy' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}><ListTreeIcon className="w-4 h-4" /></button>
                                    </div>
                                </div>
                            </div>
                            
                            {viewMode === 'grid' ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-in">
                                    {directoryFacilitators.map(fac => {
                                        const facDevotees = applyFilters(globalDevotees.filter(d => d.facilitatorId === fac.uid && !facilitatorIdSet.has(d.id)));
                                        if (facDevotees.length === 0 && activeFilters && Object.values(activeFilters).some(v => v !== '' && v !== 'all')) return null;
                                        return (
                                            <FacilitatorCard 
                                                key={fac.uid} 
                                                facilitator={{...fac, devoteeCount: facDevotees.length}} 
                                                onClick={() => setSelectedFacilitatorId(fac.uid)} 
                                            />
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="animate-fade-in pb-8">
                                    {directoryFacilitators.map(fac => renderHierarchyItem(fac))}
                                </div>
                            )}
                        </>
                    )}
                </div>
            )}
        </div>
    );
};