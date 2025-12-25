import React, { useState, useMemo, useEffect } from 'react';
import { db } from '../../../firebase-config';
import { ref, onValue } from 'firebase/database';
import { ProFilterState, Category } from '../../../types';
import { CloseIcon, SearchIcon, SparklesIcon, UserIcon, MapIcon, BriefcaseIcon, CheckIcon, TagIcon } from '../../../components/icons';

interface ProFilterModalProps {
    userUid: string;
    onClose: () => void;
    activeFilters: ProFilterState;
    updateFilter: (key: keyof ProFilterState, value: string) => void;
    clearFilters: () => void;
    dynamicOptions: any;
    resultsCount: number;
}

const FilterSection = ({ title, icon, children, isHidden }: { title: string, icon: React.ReactNode, children?: React.ReactNode, isHidden?: boolean }) => {
    if (isHidden) return null;
    return (
        <div className="space-y-3">
            <div className="flex items-center gap-2 px-1">
                <div className="text-teal-600">{icon}</div>
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest">{title}</h3>
            </div>
            <div className="grid grid-cols-1 gap-3">
                {children}
            </div>
        </div>
    );
};

const FilterSelect = ({ label, value, options, onChange, placeholder, isHidden }: any) => {
    if (isHidden) return null;
    return (
        <div className="relative group">
            <label className="block text-[10px] font-bold text-gray-400 uppercase ml-1 mb-1">{label}</label>
            <select 
                value={value} 
                onChange={(e) => onChange(e.target.value)}
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-700 outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all appearance-none cursor-pointer"
            >
                <option value="">{placeholder || 'All'}</option>
                {options.map((opt: any) => {
                    const isObj = typeof opt === 'object';
                    const optVal = isObj ? opt.id : opt;
                    const optLabel = isObj ? opt.name : opt;
                    return <option key={optVal} value={optVal}>{optLabel}</option>;
                })}
            </select>
            <div className="absolute right-4 bottom-3 pointer-events-none text-gray-400">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
            </div>
        </div>
    );
};

export const ProFilterModal: React.FC<ProFilterModalProps> = ({ 
    userUid, onClose, activeFilters, updateFilter, clearFilters, dynamicOptions, resultsCount 
}) => {
    const [activeSection, setActiveSection] = useState<'Spiritual' | 'Personal' | 'Location' | 'Work'>('Spiritual');
    const [modalSearch, setModalSearch] = useState("");
    const [availableLabels, setAvailableLabels] = useState<Category[]>([]);
    const [chantingMode, setChantingMode] = useState<'preset' | 'specific'>(
        activeFilters.chanting && !['1-4', '5-8', '9-12', '13-16'].includes(activeFilters.chanting) ? 'specific' : 'preset'
    );

    // Fetch user-defined labels
    useEffect(() => {
        const labelsRef = ref(db, `users/${userUid}/labels`);
        const unsubscribe = onValue(labelsRef, (snapshot) => {
            const data = snapshot.val();
            if (data) {
                setAvailableLabels(Object.keys(data).map(key => ({ id: key, ...data[key] })));
            } else {
                setAvailableLabels([]);
            }
        });
        return () => unsubscribe();
    }, [userUid]);

    // Section Definitions
    const sections = useMemo(() => [
        { id: 'Spiritual', icon: <SparklesIcon className="w-4 h-4" />, labels: ['Category', 'Initiation', 'Group', 'Place of Preaching', 'Chanting Rounds', 'Labels'] },
        { id: 'Personal', icon: <UserIcon className="w-4 h-4" />, labels: ['Gender', 'Marital Status', 'Age', 'Profession'] },
        { id: 'Location', icon: <MapIcon className="w-4 h-4" />, labels: ['Current City', 'Hometown', 'Map Availability'] },
        { id: 'Work', icon: <BriefcaseIcon className="w-4 h-4" />, labels: ['Service Department', 'Skill Set'] }
    ], []);

    // Auto-switch tabs dynamically based on search
    useEffect(() => {
        if (!modalSearch) return;
        const lowerSearch = modalSearch.toLowerCase();
        
        const currentSectionMatches = sections
            .find(s => s.id === activeSection)
            ?.labels.some(l => l.toLowerCase().includes(lowerSearch));

        if (!currentSectionMatches) {
            const firstMatchingSection = sections.find(sec => 
                sec.labels.some(label => label.toLowerCase().includes(lowerSearch))
            );
            if (firstMatchingSection) {
                setActiveSection(firstMatchingSection.id as any);
            }
        }
    }, [modalSearch]);

    const categoryOptions = dynamicOptions.categories.length > 0 ? dynamicOptions.categories : ['Youth', 'Congregation'];
    const initiationOptions = dynamicOptions.initiations.length > 0 ? dynamicOptions.initiations : ['No', 'Harinam', 'Brahman'];
    const professionOptions = dynamicOptions.professions.length > 0 ? dynamicOptions.professions : ['Student', 'Service', 'Business', 'Self-employed', 'Retired', 'Homemaker'];
    const maritalOptions = dynamicOptions.maritalStatuses.length > 0 ? dynamicOptions.maritalStatuses : ['Single', 'Married'];
    const genderOptions = dynamicOptions.genders.length > 0 ? dynamicOptions.genders : ['Male', 'Female'];
    const chantingOptions = ['1-4', '5-8', '9-12', '13-16'];

    const shouldShow = (label: string) => {
        if (!modalSearch) return true;
        return label.toLowerCase().includes(modalSearch.toLowerCase());
    };

    const visibleTabs = useMemo(() => {
        if (!modalSearch) return sections;
        return sections.filter(sec => sec.labels.some(l => l.toLowerCase().includes(modalSearch.toLowerCase())));
    }, [modalSearch, sections]);

    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/40 backdrop-blur-md animate-fade-in" onClick={onClose}></div>
            
            <div className="relative bg-white/90 backdrop-blur-2xl w-full max-w-lg rounded-[2.5rem] shadow-2xl border border-white/60 overflow-hidden flex flex-col max-h-[85vh] animate-scale-in">
                
                <div className="px-8 py-6 border-b border-gray-100 flex items-center justify-between shrink-0">
                    <div>
                        <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Smart Filters</h2>
                        <p className="text-xs text-gray-500 font-medium">Refine your devotee database</p>
                    </div>
                    <button onClick={onClose} className="p-2.5 hover:bg-gray-100 rounded-full transition-colors text-gray-400"><CloseIcon className="w-6 h-6" /></button>
                </div>

                <div className="px-8 pt-4 shrink-0">
                    <div className="relative group">
                        <input 
                            type="text" 
                            placeholder="Search for a filter (e.g. Profession)..." 
                            value={modalSearch}
                            onChange={(e) => setModalSearch(e.target.value)}
                            className="w-full pl-11 pr-4 py-3 bg-gray-100/50 border border-transparent rounded-2xl text-sm font-semibold text-gray-700 outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 focus:bg-white transition-all shadow-inner"
                        />
                        <SearchIcon className="absolute left-4 top-3.5 w-4 h-4 text-gray-400 group-focus-within:text-teal-500 transition-colors" />
                        {modalSearch && (
                            <button onClick={() => setModalSearch("")} className="absolute right-4 top-3.5 text-gray-400 hover:text-gray-600">
                                <CloseIcon className="w-4 h-4" />
                            </button>
                        )}
                    </div>
                </div>

                <div className="flex p-1.5 bg-gray-100/50 mx-8 mt-4 rounded-2xl shrink-0">
                    {sections.map(tab => {
                        const isInactive = modalSearch && !visibleTabs.find(t => t.id === tab.id);
                        return (
                            <button 
                                key={tab.id}
                                onClick={() => setActiveSection(tab.id as any)}
                                disabled={isInactive}
                                className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-bold transition-all ${isInactive ? 'opacity-30 cursor-not-allowed grayscale' : ''} ${activeSection === tab.id ? 'bg-white text-teal-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                            >
                                {tab.icon}
                                <span className="hidden sm:inline">{tab.id}</span>
                            </button>
                        );
                    })}
                </div>

                <div className="flex-1 overflow-y-auto p-8 custom-scrollbar space-y-8">
                    {activeSection === 'Spiritual' && (
                        <FilterSection title="Spiritual Identity" icon={<SparklesIcon className="w-4 h-4" />}>
                            <FilterSelect isHidden={!shouldShow('Category')} label="Category" value={activeFilters.category} options={categoryOptions} onChange={(v: string) => updateFilter('category', v)} />
                            <FilterSelect isHidden={!shouldShow('Initiation')} label="Initiation" value={activeFilters.initiation} options={initiationOptions} onChange={(v: string) => updateFilter('initiation', v)} />
                            <FilterSelect isHidden={!shouldShow('Group')} label="Group" value={activeFilters.group} options={dynamicOptions.groups} onChange={(v: string) => updateFilter('group', v)} />
                            <FilterSelect isHidden={!shouldShow('Place of Preaching')} label="Place of Preaching" value={activeFilters['preaching-place']} options={dynamicOptions.preachingPlaces} onChange={(v: string) => updateFilter('preaching-place', v)} />
                            <FilterSelect isHidden={!shouldShow('Labels')} label="Filter by Labels" value={activeFilters.labelId} options={availableLabels} placeholder="Search Labels..." onChange={(v: string) => updateFilter('labelId', v)} />
                            {shouldShow('Chanting Rounds') && (
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <label className="block text-[10px] font-bold text-gray-400 uppercase ml-1">Chanting Rounds</label>
                                        <div className="flex bg-gray-100 p-0.5 rounded-lg">
                                            <button onClick={() => setChantingMode('preset')} className={`px-2 py-0.5 text-[9px] font-bold rounded-md transition-all ${chantingMode === 'preset' ? 'bg-white text-teal-700 shadow-sm' : 'text-gray-500'}`}>Ranges</button>
                                            <button onClick={() => setChantingMode('specific')} className={`px-2 py-0.5 text-[9px] font-bold rounded-md transition-all ${chantingMode === 'specific' ? 'bg-white text-teal-700 shadow-sm' : 'text-gray-500'}`}>Specific</button>
                                        </div>
                                    </div>
                                    {chantingMode === 'preset' ? (
                                        <select 
                                            value={activeFilters.chanting} 
                                            onChange={(e) => updateFilter('chanting', e.target.value)}
                                            className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-700 outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all appearance-none cursor-pointer"
                                        >
                                            <option value="">All Ranges</option>
                                            {chantingOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                                        </select>
                                    ) : (
                                        <input 
                                            type="number" 
                                            placeholder="Enter exact rounds (e.g. 16)" 
                                            value={activeFilters.chanting}
                                            onChange={(e) => updateFilter('chanting', e.target.value)}
                                            className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-700 outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all"
                                        />
                                    )}
                                </div>
                            )}
                        </FilterSection>
                    )}

                    {activeSection === 'Personal' && (
                        <FilterSection title="Personal Information" icon={<UserIcon className="w-4 h-4" />}>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <FilterSelect isHidden={!shouldShow('Gender')} label="Gender" value={activeFilters.gender} options={genderOptions} onChange={(v: string) => updateFilter('gender', v)} />
                                <FilterSelect isHidden={!shouldShow('Marital Status')} label="Marital Status" value={activeFilters.maritalStatus} options={maritalOptions} onChange={(v: string) => updateFilter('maritalStatus', v)} />
                            </div>
                            
                            {shouldShow('Age') && (
                                <div className="space-y-2">
                                    <label className="block text-[10px] font-bold text-gray-400 uppercase ml-1">Age Range (User Decided)</label>
                                    <div className="flex items-center gap-3">
                                        <div className="flex-1 relative">
                                            <span className="absolute left-3 top-2.5 text-[10px] font-bold text-gray-400 uppercase">From</span>
                                            <input 
                                                type="number" 
                                                placeholder="0" 
                                                value={activeFilters.ageMin}
                                                onChange={(e) => updateFilter('ageMin', e.target.value)}
                                                className="w-full pl-11 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-700 outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all"
                                            />
                                        </div>
                                        <div className="h-px w-3 bg-gray-300"></div>
                                        <div className="flex-1 relative">
                                            <span className="absolute left-3 top-2.5 text-[10px] font-bold text-gray-400 uppercase">To</span>
                                            <input 
                                                type="number" 
                                                placeholder="99" 
                                                value={activeFilters.ageMax}
                                                onChange={(e) => updateFilter('ageMax', e.target.value)}
                                                className="w-full pl-9 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-700 outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all"
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}

                            <FilterSelect isHidden={!shouldShow('Profession')} label="Profession" value={activeFilters.profession} options={professionOptions} onChange={(v: string) => updateFilter('profession', v)} />
                        </FilterSection>
                    )}

                    {activeSection === 'Location' && (
                        <FilterSection title="Logistics & Location" icon={<MapIcon className="w-4 h-4" />}>
                            <FilterSelect isHidden={!shouldShow('Current City')} label="Current City" value={activeFilters.city} options={dynamicOptions.cities} onChange={(v: string) => updateFilter('city', v)} />
                            <FilterSelect isHidden={!shouldShow('Hometown')} label="Hometown" value={activeFilters.hometown} options={dynamicOptions.hometowns} onChange={(v: string) => updateFilter('hometown', v)} />
                            {shouldShow('Map Availability') && (
                                <div className="space-y-2">
                                    <label className="block text-[10px] font-bold text-gray-400 uppercase ml-1">Map Availability</label>
                                    <div className="grid grid-cols-3 gap-2">
                                        {['all', 'yes', 'no'].map(opt => (
                                            <button 
                                                key={opt}
                                                onClick={() => updateFilter('hasGmap', opt as any)}
                                                className={`py-2 rounded-xl text-xs font-bold capitalize transition-all border ${activeFilters.hasGmap === opt ? 'bg-teal-600 text-white border-teal-600 shadow-md' : 'bg-gray-50 text-gray-500 border-gray-100 hover:bg-gray-100'}`}
                                            >
                                                {opt === 'all' ? 'All' : opt === 'yes' ? 'Linked' : 'Missing'}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </FilterSection>
                    )}

                    {activeSection === 'Work' && (
                        <FilterSection title="Professional & Service" icon={<BriefcaseIcon className="w-4 h-4" />}>
                            <FilterSelect isHidden={!shouldShow('Service Department')} label="Service Department" value={activeFilters.services} options={dynamicOptions.services} onChange={(v: string) => updateFilter('services', v)} />
                            <FilterSelect isHidden={!shouldShow('Skill Set')} label="Skill Set" value={activeFilters.skill} options={dynamicOptions.skills} onChange={(v: string) => updateFilter('skill', v)} />
                        </FilterSection>
                    )}
                </div>

                <div className="p-8 bg-white border-t border-gray-100 flex flex-col gap-3 shrink-0">
                    <button 
                        onClick={onClose}
                        className="w-full py-4 rounded-2xl bg-teal-600 text-white font-bold text-sm shadow-lg shadow-teal-200 hover:bg-teal-700 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                    >
                        <CheckIcon className="w-5 h-5" />
                        Show Results ({resultsCount})
                    </button>
                    <button 
                        onClick={clearFilters}
                        className="w-full py-3 rounded-xl text-gray-400 font-bold text-xs hover:text-red-500 transition-colors"
                    >
                        Clear All Filters
                    </button>
                </div>
            </div>
            <style>{`
                @keyframes scale-in { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
                .animate-scale-in { animation: scale-in 0.3s cubic-bezier(0.34, 1.56, 0.64, 1) forwards; }
            `}</style>
        </div>
    );
};