import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { User } from 'firebase/auth';
import { ref, onValue, remove, update } from 'firebase/database';
import { db, auth } from '../firebase-config';
import { Devotee, Task, ProFilterState, MasterDataRequest, Category } from '../types';
import { inputClasses } from '../ui/styles';
import { SearchIcon, CloseIcon, FilterIcon, PlusIcon, TrashIcon, ShareIcon, SquareStackIcon, CheckCircleIcon, TagIcon } from '../components/icons';

import { DevoteeListItem } from '../features/devotees/DevoteeListItem';
import { AddNewDevoteeForm } from '../features/devotees/AddNewDevoteeForm';
import { ProfileQuickView } from '../features/devotees/ProfileQuickView';
import { DevoteeDetailsScreen } from '../features/devotees/DevoteeDetailsScreen';
import { ChatScreen } from '../features/chat/ChatScreen';
import { MapScreen } from '../features/map/MapScreen';
import { UpdatesTab } from '../features/dashboard/UpdatesTab';
import { ProfileTab } from '../features/profile/ProfileTab';
import { NotificationPanel } from '../features/dashboard/NotificationPanel';
import { PersonalTasksScreen } from '../features/tasks/PersonalTasksScreen';
import { LabelsManager } from '../features/settings/LabelsManager';
import { LabelAssignerModal } from '../features/devotees/components/LabelAssignerModal';
import { BulkActionModal } from '../features/devotees/components/BulkActionModal';
import { MasterDataManager } from '../features/profile/MasterDataManager';
import { SadhanaSyllabusManager } from '../features/profile/SadhanaSyllabusManager';
import { RequestOptionModal } from '../features/profile/RequestOptionModal';
import { EditProfileModal } from '../profile/EditProfileModal';
import { ProFilterModal } from '../features/devotees/components/ProFilterModal';

// Extracted Components & Hooks
import { AppHeader } from './components/AppHeader';
import { BottomNavigation } from './components/BottomNavigation';
import { ExportModal } from '../features/devotees/components/ExportModal';
import { DeleteConfirmationModal } from '../features/devotees/components/DeleteConfirmationModal';
import { useDevotees } from '../features/devotees/hooks/useDevotees';
import { useDevoteeExport } from '../features/devotees/hooks/useDevoteeExport';
import { useDevoteeFilters } from '../features/devotees/hooks/useDevoteeFilters';
import { useAdminData, Facilitator } from '../features/admin/hooks/useAdminData';
// Admin Imports
import { AdminDevoteeManager } from '../features/admin/AdminDevoteeManager';

export const MainLayout: React.FC<{ user: User; onDataLoaded?: () => void }> = ({ user, onDataLoaded }) => {
    // Basic Profile Fetch for role check
    const [userProfile, setUserProfile] = useState<any>(null);

    useEffect(() => { const profileRef = ref(db, `users/${user.uid}/profile`); const unsubscribe = onValue(profileRef, snapshot => { const data = snapshot.val(); if (data) setUserProfile(data); }); return () => unsubscribe(); }, [user.uid]);
    
    const isAdmin = userProfile?.role === 'admin';
    const editorName = userProfile?.name || user.displayName || "Facilitator";

    // Hooks
    const { devotees, handleAddOrUpdateDevotee, handleBulkDelete, handlePinSelected, handleBulkLabel, handleBulkUpdate } = useDevotees(user.uid, onDataLoaded);
    const { globalDevotees, facilitators, globalRequests } = useAdminData(isAdmin); // Global data for Admin
    
    // Choose list for Dynamic Discovery (Discovery List)
    const discoveryList = isAdmin ? globalDevotees : devotees;
    const { activeFilters, filteredDevotees, filterCounts, dynamicOptions, updateFilter, clearFilters, removeFilter } = useDevoteeFilters(discoveryList);

    // State
    const [activeMainTab, setActiveMainTab] = useState<'Devotees' | 'Updates' | 'Map' | 'Profile'>('Devotees');
    const [activeTab, setActiveTab] = useState('All'); 
    const [showAddForm, setShowAddForm] = useState(false);
    const [selectedDevotee, setSelectedDevotee] = useState<Devotee | null>(null);
    const [selectedDevoteeIds, setSelectedDevoteeIds] = useState<Set<string>>(new Set());
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [showPdfOptions, setShowPdfOptions] = useState(false);
    const [showProfileMenu, setShowProfileMenu] = useState(false);
    const [showLabelsManager, setShowLabelsManager] = useState(false);
    const [showLabelAssigner, setShowLabelAssigner] = useState(false);
    const [showBulkModal, setShowBulkModal] = useState(false);
    const [showMasterData, setShowMasterData] = useState(false);
    const [showSyllabusManager, setShowSyllabusManager] = useState(false);
    const [showRequestOption, setShowRequestOption] = useState(false);
    const [showEditProfile, setShowEditProfile] = useState(false);
    const [showPersonalTasks, setShowPersonalTasks] = useState(false); 
    const [viewingProfileDevotee, setViewingProfileDevotee] = useState<Devotee | null>(null);
    const [viewingDetailsDevotee, setViewingDetailsDevotee] = useState<Devotee | null>(null);
    const [personalTasks, setPersonalTasks] = useState<Task[]>([]);
    const [showNotifications, setShowNotifications] = useState(false);
    
    // Admin specific state
    const [pendingRequest, setPendingRequest] = useState<MasterDataRequest | null>(null);

    const [searchQuery, setSearchQuery] = useState("");
    const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
    const [initialChatTab, setInitialChatTab] = useState<'FollowUp' | 'Tasks'>('FollowUp');
    const [devoteeToEdit, setDevoteeToEdit] = useState<Devotee | null>(null);

    // Fetch personal tasks
    useEffect(() => { const tasksRef = ref(db, `users/${user.uid}/personalTasks`); const unsubscribe = onValue(tasksRef, (snapshot) => { const data = snapshot.val(); if (data) { setPersonalTasks(Object.keys(data).map(key => ({ id: key, ...data[key] }))); } else { setPersonalTasks([]); } }); return () => unsubscribe(); }, [user.uid]);

    const { generatePDF, isGeneratingPDF } = useDevoteeExport();

    // Mapping Facilitators to virtual Devotees for Bulk Selection logic
    const facilitatorDevoteesForLookup = useMemo(() => {
        if (!isAdmin) return [];
        return facilitators.filter(f => f.uid !== user.uid).map(fac => {
            const existing = devotees.find(d => d.id === fac.uid);
            const mapped: Devotee = {
                id: fac.uid,
                name: fac.name,
                mobile: fac.mobile,
                avatarUrl: fac.avatarUrl,
                avatarInitial: fac.name ? fac.name.charAt(0).toUpperCase() : '?',
                pinned: existing?.pinned || false,
                hasTag: existing?.hasTag || false,
                group: fac.group,
                facilitatorName: 'System', 
                isFacilitator: true,
                ...((existing || {}) as any)
            };
            return mapped;
        });
    }, [facilitators, devotees, isAdmin, user.uid]);

    // Computed Values for Updates Tab
    const updateCounts = useMemo(() => {
        let followUp = 0, birthday = 0, overdue = 0, todayCount = 0; const today = new Date(); today.setHours(0,0,0,0);
        devotees.forEach(d => {
            if (d.lastInteractionTime) { const diffDays = Math.ceil(Math.abs(today.getTime() - new Date(d.lastInteractionTime).getTime()) / (1000 * 60 * 60 * 24)); if (diffDays >= 5) followUp++; } else { followUp++; }
            if (d.birthday) { const parts = d.birthday.split('-'); if (parts.length === 3) { const bMonth = parseInt(parts[1], 10) - 1; const bDay = parseInt(parts[2], 10); const nextBday = new Date(today.getFullYear(), bMonth, bDay); if (nextBday < today) { nextBday.setFullYear(today.getFullYear() + 1); } const diffTime = nextBday.getTime() - today.getTime(); const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); const currentYear = today.getFullYear().toString(); if (diffDays <= 30 && d['wished-year'] !== currentYear) birthday++; } }
            if (d.tasks) { Object.values(d.tasks).forEach((t: Task) => { if (!t.completed && t.dueDate) { const taskDate = new Date(t.dueDate); if (taskDate.getDate() === today.getDate() && taskDate.getMonth() === today.getMonth() && taskDate.getFullYear() === today.getFullYear()) todayCount++; else if (taskDate < today) overdue++; } }); }
        });
        const requestsCount = isAdmin ? globalRequests.length : 0;
        return { followUp, birthday, overdue, today: todayCount, requests: requestsCount, total: followUp + birthday + overdue + todayCount + requestsCount };
    }, [devotees, isAdmin, globalRequests]);

    const personalTaskCount = useMemo(() => {
        const today = new Date(); today.setHours(0,0,0,0);
        return personalTasks.filter(t => { if (t.completed || !t.dueDate) return false; const d = new Date(t.dueDate); const isToday = d.getDate() === today.getDate() && d.getMonth() === today.getMonth() && d.getFullYear() === today.getFullYear(); return d < today || isToday; }).length;
    }, [personalTasks]);

    // Filtering & Sorting
    const sortedDevotees = useMemo(() => {
        let processed = [...filteredDevotees]; 
        if (searchQuery.trim()) { const query = searchQuery.toLowerCase(); processed = processed.filter(d => (d.name || "").toLowerCase().includes(query) || (d.mobile && d.mobile.includes(query)) || (d.city && d.city.toLowerCase().includes(query)) || (d.hometown && d.hometown.toLowerCase().includes(query))); }
        processed.sort((a, b) => { 
            if (a.pinned !== b.pinned) return a.pinned ? -1 : 1; 
            if (activeTab === 'All') { 
                const timeA = a.lastInteractionTime ? new Date(a.lastInteractionTime).getTime() : 0; 
                const timeB = b.lastInteractionTime ? new Date(b.lastInteractionTime).getTime() : 0; 
                if (timeA !== timeB) return timeB - timeA; 
                return (a.name || "").localeCompare(b.name || ""); 
            } else if (activeTab === 'Category') { 
                const catA = a.category || "zzz"; 
                const catB = b.category || "zzz"; 
                return catA.localeCompare(catB); 
            } else if (activeTab === 'Hometown') { 
                const htA = a.hometown || "zzz"; 
                const htB = b.hometown || "zzz"; 
                return htA.localeCompare(htB); 
            } else if (activeTab === 'Services') { 
                const sA = a.services || "zzz"; 
                const sB = b.services || "zzz"; 
                return sA.localeCompare(sB); 
            } 
            return (a.name || "").localeCompare(b.name || ""); 
        });
        return processed;
    }, [filteredDevotees, searchQuery, activeTab]);

    // Selection Handlers
    const toggleSelection = (id: string) => { const newSelection = new Set(selectedDevoteeIds); if (newSelection.has(id)) newSelection.delete(id); else newSelection.add(id); setSelectedDevoteeIds(newSelection); };
    const handleSelectAll = () => { if (selectedDevoteeIds.size === sortedDevotees.length) { setSelectedDevoteeIds(new Set()); } else { const allIds = new Set(sortedDevotees.map(d => d.id)); setSelectedDevoteeIds(allIds); } };
    const handleItemClick = (d: Devotee) => { if (selectedDevoteeIds.size > 0) toggleSelection(d.id); else { setInitialChatTab('FollowUp'); setSelectedDevotee(d); } };
    const handleAvatarClick = (d: Devotee) => { if (selectedDevoteeIds.size === 0) setViewingProfileDevotee(d); else toggleSelection(d.id); };
    const handleLongPress = (id: string) => { if (selectedDevoteeIds.size === 0) { const newSelection = new Set(selectedDevoteeIds); newSelection.add(id); setSelectedDevoteeIds(newSelection); } };
    const clearSelection = () => setSelectedDevoteeIds(new Set());
    
    // Admin & Edit Logic
    const handleEditProfile = useCallback(() => setShowEditProfile(true), []);
    const handleExport = (layout: 'mobile' | 'desktop', action: 'download' | 'share') => {
        generatePDF(devotees, selectedDevoteeIds, layout, action, clearSelection, () => setShowPdfOptions(false));
    };

    const handleGenericUpdate = async (data: any, isEdit: boolean) => {
        const targetUid = data.facilitatorId || user.uid;
        const lookupList = isAdmin ? [...globalDevotees, ...facilitatorDevoteesForLookup] : devotees;
        const oldDevotee = lookupList.find(d => d.id === data.id);
        
        await handleAddOrUpdateDevotee(data, isEdit, editorName, targetUid, oldDevotee);
        if (isEdit) {
            if (selectedDevotee && selectedDevotee.id === data.id) setSelectedDevotee({ ...selectedDevotee, ...data });
            if (viewingDetailsDevotee && viewingDetailsDevotee.id === data.id) setViewingDetailsDevotee({ ...viewingDetailsDevotee, ...data });
            if (viewingProfileDevotee && viewingProfileDevotee.id === data.id) setViewingProfileDevotee({ ...viewingProfileDevotee, ...data });
        }
    };

    const handleApproveFromUpdates = async (req: MasterDataRequest) => {
        if (req.type === 'facilitator_approval' && req.facilitator_uid) {
            try {
                await update(ref(db, `users/${req.facilitator_uid}/profile`), { status: 'approved' });
                await remove(ref(db, `master_data/requests/${req.id}`));
            } catch (err) {
                console.error("Failed to approve facilitator", err);
                alert("Error granting access. Please check permissions.");
            }
        } else {
            setPendingRequest(req);
            setShowMasterData(true);
        }
    };

    const handleAssignLabel = async (selectedLabels: Category[]) => {
        const lookupList = isAdmin ? [
            ...globalDevotees,
            ...facilitatorDevoteesForLookup
        ] : devotees;

        await handleBulkLabel(selectedDevoteeIds, selectedLabels, lookupList as any, editorName);
        setShowLabelAssigner(false);
        clearSelection();
    };

    const handleApplyBulkUpdate = async (field: string, value: any) => {
        const lookupList = isAdmin ? [
            ...globalDevotees,
            ...facilitatorDevoteesForLookup
        ] : devotees;
        
        await handleBulkUpdate(selectedDevoteeIds, field, value, lookupList, editorName);
        clearSelection();
    };

    // Calculate common labels for the selection
    const commonLabelIds = useMemo(() => {
        if (selectedDevoteeIds.size === 0) return new Set<string>();
        
        const selectionArr = Array.from(selectedDevoteeIds);
        const sourceList = isAdmin ? [...globalDevotees, ...facilitatorDevoteesForLookup] : devotees;
        
        const firstId = selectionArr[0];
        const firstDev = sourceList.find(d => d.id === firstId);
        
        if (!firstDev || !firstDev.labels) return new Set<string>();
        
        let common = new Set(Object.keys(firstDev.labels));
        
        for (let i = 1; i < selectionArr.length; i++) {
            const currentId = selectionArr[i];
            const currentDev = sourceList.find(d => d.id === currentId);
            if (!currentDev || !currentDev.labels) {
                common.clear();
                break;
            }
            const currentLabels = new Set(Object.keys(currentDev.labels));
            common = new Set([...common].filter(x => currentLabels.has(x)));
        }
        
        return common;
    }, [selectedDevoteeIds, devotees, globalDevotees, facilitatorDevoteesForLookup, isAdmin]);

    const isSelectionMode = selectedDevoteeIds.size > 0;
    const hasActiveFilters = filterCounts > 0;
    const chatTargetUid = selectedDevotee?.facilitatorId || user.uid;

    return (
      <div className="w-full bg-white font-sans flex flex-col shadow-2xl overflow-hidden h-screen relative">
         <style>{`@keyframes fade-in { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } } .animate-fade-in { animation: fade-in 0.2s ease-out forwards; }`}</style>
         
         <div className={showPersonalTasks ? 'block fixed inset-0 z-[200]' : 'hidden'}>
            <PersonalTasksScreen userUid={user.uid} onBack={() => setShowPersonalTasks(false)} />
         </div>

         {selectedDevotee && <div className="fixed inset-0 z-[150]"><ChatScreen devotee={selectedDevotee} userUid={chatTargetUid} onBack={() => setSelectedDevotee(null)} onUpdateDevotee={(data) => handleGenericUpdate(data, true)} initialTab={initialChatTab} /></div>}
         {viewingDetailsDevotee && <div className="fixed inset-0 z-[150]"><DevoteeDetailsScreen devotee={viewingDetailsDevotee} onBack={() => setViewingDetailsDevotee(null)} onUpdateDevotee={(data) => handleGenericUpdate(data, true)} /></div>}
         {showLabelsManager && <LabelsManager userUid={user.uid} onClose={() => setShowLabelsManager(false)} />}
         {showLabelAssigner && <LabelAssignerModal userUid={user.uid} onClose={() => setShowLabelAssigner(false)} onAssign={handleAssignLabel} initialLabelIds={commonLabelIds} />}
         {showBulkModal && <BulkActionModal isVisible={showBulkModal} onClose={() => setShowBulkModal(false)} onApply={handleApplyBulkUpdate} selectedCount={selectedDevoteeIds.size} />}
         {showMasterData && <MasterDataManager userUid={user.uid} onClose={() => { setShowMasterData(false); setPendingRequest(null); }} pendingRequest={pendingRequest} onClearPendingRequest={() => setPendingRequest(null)} />}
         {showSyllabusManager && <SadhanaSyllabusManager onClose={() => setShowSyllabusManager(false)} />}
         {showRequestOption && <RequestOptionModal userUid={user.uid} userName={editorName} onClose={() => setShowRequestOption(false)} />}
         {showEditProfile && <div className="fixed inset-0 z-[100] flex items-center justify-center p-4"><div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowEditProfile(false)}></div><div className="relative bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden flex flex-col h-[600px] max-h-[90vh] animate-fade-in"><EditProfileModal user={user} userProfile={userProfile} onClose={() => setShowEditProfile(false)} /></div></div>}
         
         {isFilterModalOpen && ( 
            <ProFilterModal 
                userUid={user.uid}
                onClose={() => setIsFilterModalOpen(false)}
                activeFilters={activeFilters}
                updateFilter={updateFilter}
                clearFilters={clearFilters}
                dynamicOptions={dynamicOptions}
                resultsCount={isAdmin ? globalDevotees.length : sortedDevotees.length}
            />
         )}
         {showProfileMenu && <div className="fixed inset-0 z-[40]" onClick={() => setShowProfileMenu(false)}></div>}
         {showProfileMenu && <div className="absolute top-16 right-4 z-[50] bg-white rounded-2xl shadow-xl border border-gray-100 w-48 py-2 animate-fade-in origin-top-right"> <button onClick={() => { setShowPersonalTasks(true); setShowProfileMenu(false); }} className="w-full text-left px-4 py-3 hover:bg-gray-50 text-gray-700 font-medium flex items-center space-x-3 transition-colors"> <CheckCircleIcon className="w-5 h-5 text-teal-500" /> <span>My Tasks</span> </button> <button onClick={() => { setShowLabelsManager(true); setShowProfileMenu(false); }} className="w-full text-left px-4 py-3 hover:bg-gray-50 text-gray-700 font-medium flex items-center space-x-3 transition-colors"><TagIcon className="w-5 h-5 text-teal-500" /><span>Labels</span></button> <div className="h-px bg-gray-100 my-1"></div> <button onClick={() => auth.signOut()} className="w-full text-left px-4 py-3 hover:bg-red-50 text-red-600 font-medium flex items-center space-x-3 transition-colors"><svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg><span>Log out</span></button> </div>}
         {viewingProfileDevotee && <ProfileQuickView devotee={viewingProfileDevotee} onClose={() => setViewingProfileDevotee(null)} facilitatorName={viewingProfileDevotee.facilitatorName || userProfile?.name} onAction={(action) => { if (action === 'message') { setViewingProfileDevotee(null); setSelectedDevotee(viewingProfileDevotee); } else if (action === 'info') { setViewingProfileDevotee(null); setViewingDetailsDevotee(viewingProfileDevotee); } else if (action === 'call') { if (viewingProfileDevotee.mobile) window.open(`tel:${viewingProfileDevotee.mobile}`); } else if (action === 'whatsapp') { if (viewingProfileDevotee.mobile) window.open(`https://wa.me/91${viewingProfileDevotee.mobile.replace(/\D/g,'')}`); } else if (action === 'edit') { setViewingProfileDevotee(null); setDevoteeToEdit(viewingProfileDevotee); } }} />}
         {showDeleteConfirm && <DeleteConfirmationModal onClose={() => setShowDeleteConfirm(false)} onConfirm={() => { handleBulkDelete(selectedDevoteeIds); setShowDeleteConfirm(false); clearSelection(); }} />}
         {showNotifications && <NotificationPanel tasks={personalTasks} onClose={() => setShowNotifications(false)} onOpenTasks={() => setShowPersonalTasks(true)} />}
         {showPdfOptions && <ExportModal onClose={() => setShowPdfOptions(false)} onGenerate={handleExport} isGenerating={isGeneratingPDF} />}
            
        <AppHeader 
            activeMainTab={activeMainTab}
            isSelectionMode={isSelectionMode}
            selectedCount={selectedDevoteeIds.size}
            user={user}
            userProfile={userProfile}
            personalTaskCount={personalTaskCount}
            onClearSelection={clearSelection}
            onSelectAll={handleSelectAll}
            onPinSelected={() => { handlePinSelected(selectedDevoteeIds); clearSelection(); }}
            onLabelClick={() => setShowLabelAssigner(true)}
            onNotificationClick={() => setShowNotifications(!showNotifications)}
            onProfileMenuClick={() => setShowProfileMenu(!showProfileMenu)}
        />

        {(activeMainTab === 'Devotees' || activeMainTab === 'Map') && (
             <div className="px-4 py-3 bg-white border-b border-gray-100 flex-shrink-0">
                {isSelectionMode ? ( <div className="flex items-center justify-between bg-teal-50 p-2 rounded-xl animate-fade-in"> <button onClick={() => setShowDeleteConfirm(true)} className="flex-1 flex flex-col items-center gap-1 p-2 rounded-lg hover:bg-white text-red-600 transition-all"><TrashIcon className="w-5 h-5" /><span className="text-xs font-medium">Delete</span></button> <button onClick={() => setShowPdfOptions(true)} className="flex-1 flex flex-col items-center gap-1 p-2 rounded-lg hover:bg-white text-teal-700 transition-all"><ShareIcon className="w-5 h-5" /><span className="text-xs font-medium">Export</span></button> <button onClick={() => setShowBulkModal(true)} className="flex-1 flex flex-col items-center gap-1 p-2 rounded-lg hover:bg-white text-teal-700 transition-all"><SquareStackIcon className="w-5 h-5" /><span className="text-xs font-medium">Actions</span></button> </div> ) : ( <div className="flex items-center space-x-3"> <div className="flex-1 relative"> <input type="text" placeholder={isAdmin ? "Search all facilitators..." : "Search..."} value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-10 pr-8 py-2.5 bg-gray-100 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/50 transition-all" /> <SearchIcon className="absolute left-3.5 top-2.5 h-5 w-5 text-gray-400" /> {searchQuery && ( <button onClick={() => setSearchQuery("")} className="absolute right-2.5 top-2.5 p-0.5 rounded-full hover:bg-gray-200 text-gray-500"> <CloseIcon className="w-4 h-4" /> </button> )} </div> <button onClick={() => setIsFilterModalOpen(true)} className={`p-2.5 rounded-full hover:bg-gray-200 transition-colors ${hasActiveFilters ? 'bg-teal-600 text-white shadow-md' : 'bg-gray-100 text-gray-600'} relative`}> <FilterIcon className="h-5 w-5" /> {hasActiveFilters && <span className="absolute -top-1 -right-1 w-5 h-5 bg-orange-500 text-white text-[10px] font-bold flex items-center justify-center rounded-full border-2 border-white">{filterCounts}</span>} </button> </div> )}
                
                {/* Active Filter Pills Bar */}
                {!isSelectionMode && hasActiveFilters && (
                    <div className="flex items-center gap-2 overflow-x-auto mt-3 pb-1 custom-scrollbar animate-fade-in">
                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider shrink-0">Filtered By:</span>
                        {Object.entries(activeFilters).map(([key, value]) => {
                            if (!value || (key === 'hasGmap' && value === 'all')) return null;
                            return (
                                <div key={key} className="flex items-center gap-1.5 px-3 py-1 bg-teal-50 text-teal-700 rounded-full border border-teal-100 shrink-0 shadow-sm">
                                    <span className="text-[10px] font-bold capitalize">{key.replace('-', ' ')}:</span>
                                    <span className="text-[10px] font-bold">{value}</span>
                                    <button onClick={() => removeFilter(key as keyof ProFilterState)} className="hover:text-red-500"><CloseIcon className="w-3 h-3" /></button>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        )}

        <div className="flex-1 relative bg-white overflow-hidden">
             <div className={`absolute inset-0 overflow-y-auto custom-scrollbar ${activeMainTab === 'Devotees' ? 'block' : 'hidden'}`}>
                {isAdmin ? (
                    <AdminDevoteeManager 
                        searchQuery={searchQuery}
                        onItemClick={handleItemClick}
                        onAvatarClick={handleAvatarClick}
                        onLongPress={handleLongPress}
                        selectedDevoteeIds={selectedDevoteeIds}
                        personalDevotees={devotees}
                        currentUserId={user.uid}
                        activeFilters={activeFilters}
                    />
                ) : (
                    <>
                        {sortedDevotees.length === 0 ? ( <div className="flex flex-col items-center justify-center h-full text-gray-400 pt-20"> {searchQuery || hasActiveFilters ? ( <> <SearchIcon className="w-16 h-16 mb-4 opacity-20" /> <p className="text-lg font-medium">No results found</p> <p className="text-sm">Try adjusting your filters.</p> </> ) : ( <> <PlusIcon className="w-16 h-16 mb-4 opacity-20" /> <p className="text-lg font-medium">No devotees yet</p> <p className="text-sm">Tap the + button to add one.</p> </> )} </div> ) : ( <ul className="pb-32 pt-2"> {sortedDevotees.map(devotee => ( <DevoteeListItem key={devotee.id} devotee={devotee} isSelected={selectedDevoteeIds.has(devotee.id)} onItemClick={handleItemClick} onLongPress={handleLongPress} onAvatarClick={handleAvatarClick} /> ))} </ul> )}
                    </>
                )}
             </div>

             <div className={`absolute inset-0 ${activeMainTab === 'Updates' ? 'block' : 'hidden'}`}>
                <UpdatesTab devotees={devotees} updateCounts={updateCounts} setInitialChatTab={setInitialChatTab} setSelectedDevotee={setSelectedDevotee} userUid={user.uid} isAdmin={isAdmin} requests={globalRequests} onApproveRequest={handleApproveFromUpdates} />
             </div>

             <div className={`absolute inset-0 ${activeMainTab === 'Map' ? 'block' : 'hidden'}`}>
                <MapScreen devotees={sortedDevotees} isVisible={activeMainTab === 'Map'} onMarkerClick={(d) => setViewingProfileDevotee(d)} />
             </div>

             <div className={`absolute inset-0 ${activeMainTab === 'Profile' ? 'block' : 'hidden'}`}>
                <ProfileTab 
                    user={user} 
                    devotees={devotees} 
                    setShowLabelsManager={setShowLabelsManager} 
                    onShowMasterData={() => setShowMasterData(true)} 
                    onShowSyllabusManager={() => setShowSyllabusManager(true)} 
                    onShowRequestOption={() => setShowRequestOption(true)}
                    auth={auth} 
                    onEditProfile={handleEditProfile} 
                    onShowPersonalTasks={() => setShowPersonalTasks(true)} 
                />
             </div>
        </div>

        <BottomNavigation 
            activeMainTab={activeMainTab}
            setActiveMainTab={setActiveMainTab}
            updateCounts={updateCounts}
            clearSelection={clearSelection}
        />

        {!isSelectionMode && activeMainTab === 'Devotees' && ( <div className="absolute bottom-24 right-6 z-20"> <button onClick={() => setShowAddForm(true)} className="w-14 h-14 bg-gradient-to-r from-teal-500 to-teal-600 rounded-full shadow-lg shadow-teal-500/40 flex items-center justify-center text-white transform hover:scale-110 active:scale-95 transition-all duration-300"><PlusIcon className="w-7 h-7" /></button> </div> )}
        <AddNewDevoteeForm isVisible={showAddForm || !!devoteeToEdit} editorName={editorName} onClose={() => { setShowAddForm(false); setDevoteeToEdit(null); }} onSave={handleGenericUpdate} initialData={devoteeToEdit}/>
      </div>
    );
};