import React, { useState, useEffect } from 'react';
import { Category } from '../../types';
import { db } from '../../firebase-config';
import { ref, onValue, push, update, remove } from 'firebase/database';
import { LABEL_COLORS } from '../../utils/constants';
import { CategoryIcon, CloseIcon, BriefcaseIcon, PencilIcon, TrashIcon, CheckIcon, PlusIcon } from '../../components/icons';

export const CategoriesManager: React.FC<{ userUid: string; onClose: () => void }> = ({ userUid, onClose }) => {
    const [categories, setCategories] = useState<Category[]>([]);
    const [newCatName, setNewCatName] = useState("");
    const [selectedColor, setSelectedColor] = useState(LABEL_COLORS[6]);
    const [editingCatId, setEditingCatId] = useState<string | null>(null);
    const [deleteId, setDeleteId] = useState<string | null>(null);

    useEffect(() => {
        const catRef = ref(db, `users/${userUid}/task_categories`);
        const unsubscribe = onValue(catRef, (snapshot) => {
            const data = snapshot.val();
            if (data) setCategories(Object.keys(data).map(key => ({ id: key, ...data[key] })));
            else setCategories([]);
        });
        return () => unsubscribe();
    }, [userUid]);

    const handleAddOrUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newCatName.trim()) return;
        const catData = { name: newCatName, color: selectedColor };
        if (editingCatId) { await update(ref(db, `users/${userUid}/task_categories/${editingCatId}`), catData); setEditingCatId(null); } 
        else { await push(ref(db, `users/${userUid}/task_categories`), catData); }
        setNewCatName(""); setSelectedColor(LABEL_COLORS[6]);
    };

    const confirmDelete = async () => { if (!deleteId) return; await remove(ref(db, `users/${userUid}/task_categories/${deleteId}`)); if (editingCatId === deleteId) { setEditingCatId(null); setNewCatName(""); } setDeleteId(null); };

    return (
        <div className="fixed inset-0 z-[220] flex items-center justify-center p-4">
             <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose}></div>
             {deleteId && (
                <div className="absolute inset-0 z-[230] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/20 backdrop-blur-[1px]" onClick={() => setDeleteId(null)}></div>
                    <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-xs p-6 flex flex-col items-center text-center animate-fade-in border border-gray-100">
                        <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mb-4 text-red-600"><TrashIcon className="w-6 h-6" /></div>
                        <h3 className="text-lg font-bold text-gray-900">Delete Category?</h3>
                        <div className="flex gap-3 w-full mt-6"><button onClick={() => setDeleteId(null)} className="flex-1 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-semibold hover:bg-gray-50">Cancel</button><button onClick={confirmDelete} className="flex-1 py-2.5 rounded-xl bg-red-600 text-white font-semibold hover:bg-red-700 shadow-lg shadow-red-200">Delete</button></div>
                    </div>
                </div>
             )}
             <div className="relative bg-white w-full max-w-md rounded-3xl shadow-2xl p-6 animate-fade-in flex flex-col max-h-[80vh]">
                <div className="flex items-center justify-between mb-6 flex-shrink-0">
                    <div className="flex items-center space-x-2"><CategoryIcon className="w-6 h-6 text-teal-600" /><h2 className="text-xl font-bold text-gray-900">Task Categories</h2></div>
                    <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors"><CloseIcon className="w-6 h-6 text-gray-500" /></button>
                </div>
                <div className="flex-1 overflow-y-auto space-y-2 mb-6 custom-scrollbar pr-1">
                    {categories.length === 0 ? <div className="flex flex-col items-center justify-center h-40 text-gray-400"><BriefcaseIcon className="w-12 h-12 mb-2 opacity-20" /><p>No custom categories.</p></div> : categories.map(cat => (
                        <div key={cat.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl group hover:bg-gray-100 transition-colors">
                            <div className="flex items-center space-x-3"><div className="w-4 h-4 rounded-full" style={{ backgroundColor: cat.color }}></div><span className="font-semibold text-gray-700">{cat.name}</span></div>
                            <div className="flex items-center space-x-1 transition-opacity"><button onClick={() => { setEditingCatId(cat.id); setNewCatName(cat.name); setSelectedColor(cat.color); }} className="p-1.5 hover:bg-white rounded-full text-gray-500 hover:text-teal-600 shadow-sm"><PencilIcon className="w-4 h-4" /></button><button onClick={() => setDeleteId(cat.id)} className="p-1.5 hover:bg-white rounded-full text-gray-500 hover:text-red-500 shadow-sm"><TrashIcon className="w-4 h-4" /></button></div>
                        </div>
                    ))}
                </div>
                <form onSubmit={handleAddOrUpdate} className="bg-gray-50 p-4 rounded-2xl border border-gray-100 flex-shrink-0">
                    <div className="flex items-center justify-between mb-2"><h3 className="text-sm font-bold text-gray-500 uppercase tracking-wide">{editingCatId ? 'Edit Category' : 'New Category'}</h3>{editingCatId && <button type="button" onClick={() => { setEditingCatId(null); setNewCatName(""); }} className="text-xs text-red-500 font-medium hover:underline">Cancel</button>}</div>
                    <div className="space-y-4">
                        <div className="relative"><input type="text" placeholder="Category Name" value={newCatName} onChange={(e) => setNewCatName(e.target.value)} className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all text-sm font-medium" /><BriefcaseIcon className="absolute left-3 top-2.5 w-5 h-5 text-gray-400" /></div>
                        <div><p className="text-xs text-gray-400 font-medium mb-2">Select Color</p><div className="flex flex-wrap gap-2">{LABEL_COLORS.map(color => (<button key={color} type="button" onClick={() => setSelectedColor(color)} className={`w-6 h-6 rounded-full transition-transform ${selectedColor === color ? 'scale-125 ring-2 ring-offset-2 ring-gray-300' : 'hover:scale-110'}`} style={{ backgroundColor: color }} />))}</div></div>
                        <button type="submit" disabled={!newCatName.trim()} className="w-full py-3 rounded-xl bg-teal-600 text-white font-bold text-sm shadow-md hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2">{editingCatId ? <CheckIcon className="w-4 h-4" /> : <PlusIcon className="w-4 h-4" />}{editingCatId ? 'Update Category' : 'Add Category'}</button>
                    </div>
                </form>
             </div>
        </div>
    );
};