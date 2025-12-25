import React, { useState, useEffect, useRef, useMemo } from 'react';
import { db } from '../../firebase-config';
import { ref, onValue, push, update, remove } from 'firebase/database';
import { CloseIcon, PlusIcon, PencilIcon, TrashIcon, CheckIcon, ServerStackIcon, ExclamationTriangleIcon, MegaphoneIcon, SearchIcon } from '../../components/icons';
import { MasterDataRequest } from '../../types';

type MasterDataItem = {
    id: string;
    name: string;
};

type CategoryKey = 'groups' | 'places' | 'services' | 'skills' | 'cities';

export const MasterDataManager: React.FC<{ 
    userUid: string; 
    onClose: () => void;
    pendingRequest?: MasterDataRequest | null;
    onClearPendingRequest?: () => void;
}> = ({ userUid, onClose, pendingRequest, onClearPendingRequest }) => {
    const [activeTab, setActiveTab] = useState<CategoryKey>('groups');
    const [items, setItems] = useState<MasterDataItem[]>([]);
    const [newItemName, setNewItemName] = useState("");
    const [masterSearchQuery, setMasterSearchQuery] = useState("");
    const [editingId, setEditingId] = useState<string | null>(null);
    const [deleteId, setDeleteId] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const dataRef = ref(db, `master_data/${activeTab}`);
        const unsubscribe = onValue(dataRef, (snapshot) => {
            const data = snapshot.val();
            if (data) {
                setItems(Object.keys(data).map(key => ({ id: key, ...data[key] })));
            } else {
                setItems([]);
            }
        }, (err) => {
            console.error("Read Error", err);
        });
        return () => unsubscribe();
    }, [activeTab]);

    useEffect(() => {
        setMasterSearchQuery("");
        setEditingId(null);
        // Fix: Only clear the input if we are NOT switching to the tab specified in a pending request
        if (!pendingRequest || pendingRequest.type !== activeTab) {
            setNewItemName("");
        }
        setError(null);
    }, [activeTab, pendingRequest]);

    useEffect(() => {
        if (pendingRequest) {
            setActiveTab(pendingRequest.type);
            setNewItemName(pendingRequest.requestedValue);
            setEditingId(null); 
            setTimeout(() => inputRef.current?.focus(), 100);
        }
    }, [pendingRequest]);

    const sortedAndFilteredItems = useMemo(() => {
        const sorted = [...items].sort((a, b) => (a.name || "").localeCompare(b.name || ""));
        if (!masterSearchQuery.trim()) return sorted;
        const query = masterSearchQuery.toLowerCase();
        return sorted.filter(item => (item.name || "").toLowerCase().includes(query));
    }, [items, masterSearchQuery]);

    const handleAddOrUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newItemName.trim()) return;
        setError(null);
        
        const payload = { name: newItemName.trim() };
        
        try {
            if (editingId) {
                await update(ref(db, `master_data/${activeTab}/${editingId}`), payload);
                setEditingId(null);
            } else {
                const isFulfilling = pendingRequest && (pendingRequest.type === activeTab);
                await push(ref(db, `master_data/${activeTab}`), payload);
                
                if (isFulfilling) {
                    try {
                        await remove(ref(db, `master_data/requests/${pendingRequest.id}`));
                        onClearPendingRequest?.();
                    } catch (reqErr) {
                        console.warn("Fulfillment cleanup failed:", reqErr);
                    }
                }
            }
            setNewItemName("");
        } catch (err: any) {
            console.error("Write Error", err);
            setError("Failed to save data. Check database rules.");
        }
    };

    const confirmDelete = async () => {
        if (!deleteId) return;
        setError(null);
        try {
            await remove(ref(db, `master_data/${activeTab}/${deleteId}`));
            if (editingId === deleteId) { setEditingId(null); setNewItemName(""); }
            setDeleteId(null);
        } catch (err: any) {
             setError("Failed to delete. Access restricted.");
             setDeleteId(null);
        }
    };

    const tabs: { key: CategoryKey; label: string }[] = [
        { key: 'groups', label: 'Groups' },
        { key: 'places', label: 'Places' },
        { key: 'services', label: 'Services' },
        { key: 'skills', label: 'Skills' },
        { key: 'cities', label: 'Cities' },
    ];

    return (
        <div className="fixed inset-0 z-[220] flex items-center justify-center p-4">
             <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose}></div>
             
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

             <div className="relative bg-white w-full max-w-md rounded-3xl shadow-2xl p-6 animate-fade-in flex flex-col h-[600px] max-h-[85vh]">
                <div className="flex items-center justify-between mb-4 flex-shrink-0">
                    <div className="flex items-center space-x-2">
                        <div className="p-2 bg-indigo-50 text-indigo-600 rounded-full"><ServerStackIcon className="w-5 h-5" /></div>
                        <h2 className="text-xl font-bold text-gray-900">Master Data</h2>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors"><CloseIcon className="w-6 h-6" /></button>
                </div>

                {pendingRequest && (
                    <div className="mb-4 p-3 bg-indigo-50 text-indigo-700 text-xs rounded-xl border border-indigo-100 flex items-center gap-2 animate-pulse">
                        <MegaphoneIcon className="w-5 h-5 shrink-0" />
                        <div className="flex-1 font-bold truncate">Request from {pendingRequest.requesterName}</div>
                        <button onClick={onClearPendingRequest} className="text-indigo-400"><CloseIcon className="w-4 h-4" /></button>
                    </div>
                )}

                <div className="flex p-1 bg-gray-100 rounded-xl mb-4 flex-shrink-0 overflow-x-auto scrollbar-hide">
                    {tabs.map(tab => (
                        <button
                            key={tab.key}
                            onClick={() => { setActiveTab(tab.key); if (pendingRequest) onClearPendingRequest?.(); }}
                            className={`flex-1 min-w-[80px] py-2 text-xs font-bold uppercase tracking-wide rounded-lg transition-all ${activeTab === tab.key ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                <div className="relative mb-4 flex-shrink-0">
                    <input 
                        type="text"
                        placeholder={`Search ${activeTab}...`}
                        value={masterSearchQuery}
                        onChange={(e) => setMasterSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-10 py-2.5 bg-gray-100 border border-transparent rounded-xl text-sm font-medium focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:bg-white transition-all outline-none"
                    />
                    <SearchIcon className="absolute left-3.5 top-3 w-4 h-4 text-gray-400" />
                    {masterSearchQuery && (
                        <button 
                            onClick={() => setMasterSearchQuery("")}
                            className="absolute right-3 top-2.5 p-1 text-gray-400 hover:text-gray-600 rounded-full"
                        >
                            <CloseIcon className="w-4 h-4" />
                        </button>
                    )}
                </div>

                <div className="flex-1 overflow-y-auto space-y-2 mb-4 custom-scrollbar pr-1">
                    {items.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-40 text-gray-400">
                            <ServerStackIcon className="w-12 h-12 mb-2 opacity-20" />
                            <p>No items found.</p>
                        </div>
                    ) : sortedAndFilteredItems.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-40 text-gray-400 animate-fade-in">
                            <SearchIcon className="w-10 h-10 mb-2 opacity-20" />
                            <p className="text-sm">No matches for "{masterSearchQuery}"</p>
                        </div>
                    ) : (
                        sortedAndFilteredItems.map(item => (
                            <div key={item.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl group hover:bg-gray-100 transition-colors animate-fade-in">
                                <span className="font-semibold text-gray-700 pl-2">{item.name}</span>
                                <div className="flex items-center space-x-1">
                                    <button onClick={() => { setEditingId(item.id); setNewItemName(item.name || ""); if(pendingRequest) onClearPendingRequest?.(); }} className="p-2 hover:bg-white rounded-full text-gray-500 hover:text-teal-600 shadow-sm"><PencilIcon className="w-4 h-4" /></button>
                                    <button onClick={() => setDeleteId(item.id)} className="p-2 hover:bg-white rounded-full text-gray-500 hover:text-red-500 shadow-sm"><TrashIcon className="w-4 h-4" /></button>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                <form onSubmit={handleAddOrUpdate} className="bg-gray-50 p-4 rounded-2xl border border-gray-100 flex-shrink-0">
                    <div className="flex gap-2">
                        <input ref={inputRef} type="text" placeholder="Enter name..." value={newItemName} onChange={(e) => setNewItemName(e.target.value)} className="flex-1 px-4 py-3 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-sm font-medium" />
                        <button type="submit" disabled={!newItemName.trim()} className="px-4 rounded-xl bg-indigo-600 text-white font-bold shadow-md hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center">
                            {editingId ? <CheckIcon className="w-5 h-5" /> : <PlusIcon className="w-5 h-5" />}
                        </button>
                    </div>
                </form>
             </div>
        </div>
    );
};