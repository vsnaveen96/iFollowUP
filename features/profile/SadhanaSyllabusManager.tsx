import React, { useState, useEffect, useMemo } from 'react';
import { db } from '../../firebase-config';
import { ref, onValue, push, update, remove, get } from 'firebase/database';
import { CloseIcon, PlusIcon, PencilIcon, TrashIcon, CheckIcon, BookOpenIcon, HeadphonesIcon, LinkIcon, ExclamationTriangleIcon, ChevronUpIcon, ChevronDownIcon, FolderIcon, TagIcon } from '../../components/icons';

type SyllabusItem = {
    id: string;
    title: string;
    group: string;
    sequence: number;
    link?: string;
};

type GroupItem = {
    id: string;
    name: string;
    sequence: number;
};

type TabKey = 'reading' | 'hearing';

export const SadhanaSyllabusManager: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    const [activeTab, setActiveTab] = useState<TabKey>('reading');
    const [items, setItems] = useState<SyllabusItem[]>([]);
    const [groups, setGroups] = useState<GroupItem[]>([]); 
    
    // Form State
    const [isEditing, setIsEditing] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [formTitle, setFormTitle] = useState("");
    const [formGroup, setFormGroup] = useState("All");
    const [formLink, setFormLink] = useState("");
    
    const [deleteId, setDeleteId] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isReordering, setIsReordering] = useState(false);

    // Fetch Groups
    useEffect(() => {
        const groupsRef = ref(db, 'master_data/groups');
        const unsubscribe = onValue(groupsRef, (snapshot) => {
            if (snapshot.exists()) {
                const groupData = snapshot.val();
                const loadedGroups: GroupItem[] = Object.keys(groupData).map(key => ({
                    id: key,
                    name: groupData[key].name || "",
                    sequence: groupData[key].sequence || 0
                }));
                // Sort by sequence, then name
                loadedGroups.sort((a, b) => (a.sequence - b.sequence) || (a.name || "").localeCompare(b.name || ""));
                
                // Always prepend 'All'
                setGroups([{ id: 'all', name: 'All', sequence: -1 }, ...loadedGroups]);
            } else {
                setGroups([{ id: 'all', name: 'All', sequence: -1 }]);
            }
        });
        return () => unsubscribe();
    }, []);

    // Fetch Items
    useEffect(() => {
        const syllabusRef = ref(db, `master_data/sadhana_syllabus/${activeTab}`);
        const unsubscribe = onValue(syllabusRef, (snapshot) => {
            const data = snapshot.val();
            if (data) {
                const list = Object.keys(data).map(key => ({ 
                    id: key, 
                    ...data[key],
                    sequence: typeof data[key].sequence === 'number' ? data[key].sequence : parseInt(data[key].sequence) || 0 
                }));
                list.sort((a, b) => a.sequence - b.sequence);
                setItems(list);
            } else {
                setItems([]);
            }
        });
        return () => unsubscribe();
    }, [activeTab]);

    // --- GROUPING LOGIC ---
    const groupedItems = useMemo(() => {
        const grouped: Record<string, SyllabusItem[]> = {};
        
        // Initialize based on sorted groups to maintain order
        groups.forEach(g => { grouped[g.name] = []; });
        
        items.forEach(item => {
            // If item belongs to a group not in current list (deleted?), put in 'All' or create temp key
            // Ideally we stick to known groups.
            // If unknown, fallback to 'All' or just add key
            const groupName = item.group || 'All';
            if (!grouped[groupName]) grouped[groupName] = [];
            grouped[groupName].push(item);
        });

        // Sort items within each group
        Object.keys(grouped).forEach(key => {
            grouped[key].sort((a, b) => a.sequence - b.sequence);
        });
        
        return grouped;
    }, [items, groups]);

    // --- REORDERING ITEMS (SCOPED TO GROUP) ---
    const handleMoveItem = async (item: SyllabusItem, direction: 'up' | 'down') => {
        if (isReordering) return;
        
        const groupList = groupedItems[item.group];
        if (!groupList) return;

        const currentIndex = groupList.findIndex(i => i.id === item.id);
        if (currentIndex === -1) return;

        let targetItem: SyllabusItem | null = null;

        if (direction === 'up') {
            if (currentIndex === 0) return; 
            targetItem = groupList[currentIndex - 1];
        } else {
            if (currentIndex === groupList.length - 1) return; 
            targetItem = groupList[currentIndex + 1];
        }

        if (targetItem) {
            setIsReordering(true);
            try {
                const updates: any = {};
                updates[`${item.id}/sequence`] = targetItem.sequence;
                updates[`${targetItem.id}/sequence`] = item.sequence;
                await update(ref(db, `master_data/sadhana_syllabus/${activeTab}`), updates);
            } catch (err) {
                console.error("Reorder failed", err);
                setError("Failed to reorder items.");
            } finally {
                setIsReordering(false);
            }
        }
    };

    // --- REORDERING GROUPS ---
    const handleMoveGroup = async (group: GroupItem, direction: 'up' | 'down') => {
        if (group.id === 'all') return; // Cannot move 'All'
        
        // Filter out 'All' for reordering logic
        const movableGroups = groups.filter(g => g.id !== 'all');
        const currentIndex = movableGroups.findIndex(g => g.id === group.id);
        if (currentIndex === -1) return;

        let targetGroup: GroupItem | null = null;

        if (direction === 'up') {
            if (currentIndex === 0) return;
            targetGroup = movableGroups[currentIndex - 1];
        } else {
            if (currentIndex === movableGroups.length - 1) return;
            targetGroup = movableGroups[currentIndex + 1];
        }

        if (targetGroup) {
            setIsReordering(true);
            try {
                const updates: any = {};
                // If sequences are missing or equal, we might need to re-index all to be safe, 
                // but usually swapping is enough if data is clean. 
                // To be safe, let's swap. If they are equal, we might need logic to spread them.
                // Assuming distinct sequences for simplicity or swap logic:
                let seq1 = group.sequence;
                let seq2 = targetGroup.sequence;
                
                // If collision or zero, re-index locally first
                if (seq1 === seq2 || !seq1 || !seq2) {
                    seq1 = currentIndex + 1;
                    seq2 = (direction === 'up' ? currentIndex : currentIndex + 2); 
                }

                updates[`${group.id}/sequence`] = seq2;
                updates[`${targetGroup.id}/sequence`] = seq1;
                
                await update(ref(db, 'master_data/groups'), updates);
            } catch (err) {
                console.error("Group Reorder failed", err);
                setError("Failed to reorder groups.");
            } finally {
                setIsReordering(false);
            }
        }
    };

    // --- CRUD ---
    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formTitle.trim()) return;
        setError(null);

        const nextSequence = items.length > 0 ? Math.max(...items.map(i => i.sequence)) + 1 : 1;

        const payload: any = {
            title: formTitle.trim(),
            group: formGroup,
            sequence: isEditing ? items.find(i => i.id === editingId)?.sequence : nextSequence
        };
        if (activeTab === 'hearing') payload.link = formLink.trim();

        try {
            if (editingId) {
                await update(ref(db, `master_data/sadhana_syllabus/${activeTab}/${editingId}`), payload);
            } else {
                await push(ref(db, `master_data/sadhana_syllabus/${activeTab}`), payload);
            }
            resetForm();
        } catch (err: any) {
            console.error("Save Error", err);
            setError("Failed to save.");
        }
    };

    const confirmDelete = async () => {
        if (!deleteId) return;
        try {
            await remove(ref(db, `master_data/sadhana_syllabus/${activeTab}/${deleteId}`));
            setDeleteId(null);
        } catch (err: any) {
            console.error("Delete Error", err);
            setError("Failed to delete.");
        }
    };

    const startEdit = (item: SyllabusItem) => {
        setEditingId(item.id);
        setFormTitle(item.title);
        setFormGroup(item.group);
        setFormLink(item.link || "");
        setIsEditing(true);
    };

    const resetForm = () => {
        setIsEditing(false);
        setEditingId(null);
        setFormTitle("");
        setFormGroup("All");
        setFormLink("");
    };

    return (
        <div className="fixed inset-0 z-[220] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose}></div>

            {/* Delete Confirm */}
            {deleteId && (
                <div className="absolute inset-0 z-[230] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/20 backdrop-blur-[1px]" onClick={() => setDeleteId(null)}></div>
                    <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-xs p-6 flex flex-col items-center text-center animate-fade-in border border-gray-100">
                        <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mb-4 text-red-600"><TrashIcon className="w-6 h-6" /></div>
                        <h3 className="text-lg font-bold text-gray-900">Delete Item?</h3>
                        <div className="flex gap-3 w-full mt-6">
                            <button onClick={() => setDeleteId(null)} className="flex-1 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-semibold hover:bg-gray-50">Cancel</button>
                            <button onClick={confirmDelete} className="flex-1 py-2.5 rounded-xl bg-red-600 text-white font-semibold hover:bg-red-700 shadow-lg shadow-red-200">Delete</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Main Container */}
            <div className="relative bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden flex flex-col h-[700px] max-h-[90vh] animate-fade-in">
                
                {/* Header */}
                <div className="px-6 py-4 bg-white border-b border-gray-100 flex items-center justify-between flex-shrink-0 z-10">
                    <div className="flex items-center space-x-3">
                        <div className={`p-2.5 rounded-xl ${activeTab === 'reading' ? 'bg-teal-50 text-teal-600' : 'bg-indigo-50 text-indigo-600'}`}>
                            {activeTab === 'reading' ? <BookOpenIcon className="w-6 h-6" /> : <HeadphonesIcon className="w-6 h-6" />}
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-gray-900">Sadhana Syllabus</h2>
                            <p className="text-xs text-gray-500 font-medium">Manage Content & Sequence</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors"><CloseIcon className="w-6 h-6" /></button>
                </div>

                {/* Toolbar */}
                <div className="bg-gray-50/50 px-6 py-3 border-b border-gray-100 flex flex-shrink-0">
                    <div className="flex bg-gray-200/50 p-1 rounded-xl w-full">
                        <button onClick={() => { setActiveTab('reading'); resetForm(); }} className={`flex-1 px-6 py-2 text-xs font-bold uppercase tracking-wide rounded-lg transition-all ${activeTab === 'reading' ? 'bg-white text-teal-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>Reading</button>
                        <button onClick={() => { setActiveTab('hearing'); resetForm(); }} className={`flex-1 px-6 py-2 text-xs font-bold uppercase tracking-wide rounded-lg transition-all ${activeTab === 'hearing' ? 'bg-white text-indigo-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>Hearing</button>
                    </div>
                </div>

                {error && (
                    <div className="mx-6 mt-4 p-3 bg-red-50 text-red-700 text-xs rounded-xl border border-red-100 flex items-center gap-2">
                        <ExclamationTriangleIcon className="w-5 h-5 shrink-0" />
                        <span>{error}</span>
                    </div>
                )}

                {/* Sectioned List Content */}
                <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-6 relative">
                    {items.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-gray-400 opacity-60">
                            {activeTab === 'reading' ? <BookOpenIcon className="w-16 h-16 mb-4" /> : <HeadphonesIcon className="w-16 h-16 mb-4" />}
                            <p className="text-sm font-medium">No items in this list yet.</p>
                        </div>
                    ) : (
                        groups.map((group) => {
                            const groupItemsList = groupedItems[group.name];
                            if (!groupItemsList || groupItemsList.length === 0) return null;
                            
                            const isAll = group.id === 'all';
                            const isFirstMovable = !isAll && groups.filter(g => g.id !== 'all').findIndex(g => g.id === group.id) === 0;
                            const isLastMovable = !isAll && groups.filter(g => g.id !== 'all').findIndex(g => g.id === group.id) === groups.filter(g => g.id !== 'all').length - 1;

                            return (
                                <div key={group.id} className="animate-fade-in bg-gray-50/50 rounded-2xl border border-gray-100 p-2">
                                    <div className="flex items-center justify-between mb-2 px-2 py-1">
                                        <div className="flex items-center gap-2">
                                            {isAll ? <FolderIcon className="w-4 h-4 text-teal-600" /> : <TagIcon className="w-4 h-4 text-blue-500" />}
                                            <h3 className="text-xs font-bold text-gray-600 uppercase tracking-wider">{group.name}</h3>
                                            <span className="text-[10px] bg-white border border-gray-200 text-gray-500 px-1.5 py-0.5 rounded-full font-bold">{groupItemsList.length}</span>
                                        </div>
                                        
                                        {!isAll && (
                                            <div className="flex items-center gap-1">
                                                <button 
                                                    onClick={() => handleMoveGroup(group, 'up')}
                                                    disabled={isFirstMovable}
                                                    className={`p-1 rounded hover:bg-white ${isFirstMovable ? 'text-gray-300' : 'text-gray-500 hover:text-teal-600'}`}
                                                    title="Move Group Up"
                                                >
                                                    <ChevronUpIcon className="w-4 h-4" />
                                                </button>
                                                <button 
                                                    onClick={() => handleMoveGroup(group, 'down')}
                                                    disabled={isLastMovable}
                                                    className={`p-1 rounded hover:bg-white ${isLastMovable ? 'text-gray-300' : 'text-gray-500 hover:text-teal-600'}`}
                                                    title="Move Group Down"
                                                >
                                                    <ChevronDownIcon className="w-4 h-4" />
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                    
                                    <div className="space-y-2 px-1 pb-1">
                                        {groupItemsList.map((item, idx) => (
                                            <div key={item.id} className={`flex items-center bg-white border border-gray-200 rounded-xl p-3 transition-all hover:shadow-sm group/item ${isReordering ? 'opacity-50 pointer-events-none' : ''}`}>
                                                
                                                {/* Reorder Controls (Scoped to Group) */}
                                                <div className="flex flex-col items-center mr-4 space-y-1">
                                                    <button 
                                                        onClick={() => handleMoveItem(item, 'up')} 
                                                        disabled={idx === 0}
                                                        className={`p-1 rounded hover:bg-gray-50 ${idx === 0 ? 'text-gray-200 cursor-default' : 'text-gray-400 hover:text-teal-600'}`}
                                                    >
                                                        <ChevronUpIcon className="w-3.5 h-3.5" />
                                                    </button>
                                                    <span className="text-[9px] font-bold text-gray-400 w-6 text-center">{idx + 1}</span>
                                                    <button 
                                                        onClick={() => handleMoveItem(item, 'down')} 
                                                        disabled={idx === groupItemsList.length - 1}
                                                        className={`p-1 rounded hover:bg-gray-50 ${idx === groupItemsList.length - 1 ? 'text-gray-200 cursor-default' : 'text-gray-400 hover:text-teal-600'}`}
                                                    >
                                                        <ChevronDownIcon className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>

                                                {/* Content */}
                                                <div className="flex-1 min-w-0 pr-4">
                                                    <h4 className="text-sm font-bold text-gray-800 truncate">{item.title}</h4>
                                                    {item.link && (
                                                        <a href={item.link} target="_blank" rel="noreferrer" className="flex items-center text-xs text-blue-500 hover:underline mt-0.5 truncate">
                                                            <LinkIcon className="w-3 h-3 mr-1" />
                                                            {item.link}
                                                        </a>
                                                    )}
                                                </div>

                                                {/* Actions */}
                                                <div className="flex items-center gap-1 opacity-0 group-hover/item:opacity-100 transition-opacity">
                                                    <button onClick={() => startEdit(item)} className="p-2 hover:bg-teal-50 text-gray-400 hover:text-teal-600 rounded-lg transition-colors"><PencilIcon className="w-4 h-4" /></button>
                                                    <button onClick={() => setDeleteId(item.id)} className="p-2 hover:bg-red-50 text-gray-400 hover:text-red-600 rounded-lg transition-colors"><TrashIcon className="w-4 h-4" /></button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                {/* Add/Edit Form */}
                <div className={`p-5 bg-white border-t border-gray-100 flex-shrink-0 transition-all z-20 ${isEditing ? 'ring-2 ring-teal-500/20 bg-teal-50/30' : ''}`}>
                    <div className="flex justify-between items-center mb-3">
                        <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wide flex items-center gap-2">
                            {isEditing ? <PencilIcon className="w-3 h-3"/> : <PlusIcon className="w-3 h-3"/>}
                            {isEditing ? 'Edit Item' : 'Add New Item'}
                        </h3>
                        {isEditing && <button onClick={resetForm} className="text-xs text-red-500 font-bold hover:underline">Cancel Edit</button>}
                    </div>
                    <form onSubmit={handleSave} className="flex flex-col gap-3">
                        <div className="flex flex-col sm:flex-row gap-3">
                            <select value={formGroup} onChange={e => setFormGroup(e.target.value)} className="sm:w-1/3 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-teal-500/50 focus:bg-white transition-all text-gray-700">
                                {groups.map(g => <option key={g.id} value={g.name}>{g.name}</option>)}
                            </select>
                            <input 
                                type="text" 
                                placeholder={activeTab === 'reading' ? "Book/Chapter Title" : "Audio/Lecture Title"} 
                                value={formTitle} 
                                onChange={e => setFormTitle(e.target.value)} 
                                className="flex-1 px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-teal-500/50 focus:bg-white transition-all placeholder-gray-400" 
                            />
                        </div>
                        
                        {activeTab === 'hearing' && (
                            <div className="relative">
                                <input 
                                    type="url" 
                                    placeholder="Paste Link (YouTube/Audio)..." 
                                    value={formLink} 
                                    onChange={e => setFormLink(e.target.value)} 
                                    className="w-full pl-9 px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-teal-500/50 focus:bg-white transition-all placeholder-gray-400" 
                                />
                                <LinkIcon className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                            </div>
                        )}

                        <button type="submit" className={`w-full py-3 ${isEditing ? 'bg-teal-600 hover:bg-teal-700' : 'bg-gray-900 hover:bg-gray-800'} text-white rounded-xl font-bold text-sm shadow-lg transition-all flex items-center justify-center gap-2 transform active:scale-[0.98]`}>
                            {isEditing ? <CheckIcon className="w-4 h-4" /> : <PlusIcon className="w-4 h-4" />}
                            {isEditing ? 'Update Syllabus Item' : 'Add to Syllabus'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};