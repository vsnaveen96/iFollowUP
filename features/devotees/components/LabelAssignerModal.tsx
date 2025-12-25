import React, { useState, useEffect } from 'react';
import { db } from '../../../firebase-config';
import { ref, onValue } from 'firebase/database';
import { Category } from '../../../types';
import { TagIcon, CloseIcon, CheckIcon } from '../../../components/icons';

interface LabelAssignerModalProps {
    userUid: string;
    onClose: () => void;
    onAssign: (labels: Category[]) => void;
    initialLabelIds?: Set<string>;
}

export const LabelAssignerModal: React.FC<LabelAssignerModalProps> = ({ userUid, onClose, onAssign, initialLabelIds }) => {
    const [labels, setLabels] = useState<Category[]>([]);
    const [selectedLabels, setSelectedLabels] = useState<Set<string>>(new Set(initialLabelIds || []));
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const labelsRef = ref(db, `users/${userUid}/labels`);
        const unsubscribe = onValue(labelsRef, (snapshot) => {
            const data = snapshot.val();
            if (data) {
                setLabels(Object.keys(data).map(key => ({ id: key, ...data[key] })));
            } else {
                setLabels([]);
            }
            setIsLoading(false);
        });
        return () => unsubscribe();
    }, [userUid]);

    const toggleLabel = (id: string) => {
        const next = new Set(selectedLabels);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        setSelectedLabels(next);
    };

    const handleApply = () => {
        const chosen = labels.filter(l => selectedLabels.has(l.id));
        onAssign(chosen);
    };

    return (
        <div className="fixed inset-0 z-[160] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose}></div>
            <div className="relative bg-white w-full max-w-sm rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col animate-fade-in border border-white/60">
                <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between bg-teal-50/30">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-teal-100 text-teal-600 rounded-xl">
                            <TagIcon className="w-5 h-5" />
                        </div>
                        <h2 className="text-xl font-bold text-gray-900">Labels</h2>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-400">
                        <CloseIcon className="w-6 h-6" />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 custom-scrollbar max-h-[60vh]">
                    {isLoading ? (
                        <div className="py-12 flex justify-center">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
                        </div>
                    ) : labels.length === 0 ? (
                        <div className="py-12 flex flex-col items-center text-center">
                            <TagIcon className="w-12 h-12 text-gray-200 mb-4" />
                            <p className="text-gray-500 font-medium px-6 text-sm">Create labels in Profile > Manage Labels first.</p>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            <div className="px-2 pb-2">
                                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Select multiple labels</p>
                            </div>
                            {labels.map(label => {
                                const isSelected = selectedLabels.has(label.id);
                                return (
                                    <button
                                        key={label.id}
                                        onClick={() => toggleLabel(label.id)}
                                        className={`w-full flex items-center gap-3 p-3.5 rounded-2xl transition-all border ${isSelected ? 'bg-teal-50/50 border-teal-200' : 'bg-white border-transparent hover:bg-gray-50'}`}
                                    >
                                        <div 
                                            className="w-10 h-10 rounded-full shadow-inner flex items-center justify-center text-white shrink-0"
                                            style={{ backgroundColor: label.color }}
                                        >
                                            <TagIcon className="w-5 h-5" />
                                        </div>
                                        <div className="text-left flex-1 min-w-0">
                                            <p className={`font-bold text-sm ${isSelected ? 'text-teal-900' : 'text-gray-800'} truncate`}>{label.name}</p>
                                            <p className="text-[10px] font-bold opacity-60 uppercase tracking-widest" style={{ color: label.color }}>Available</p>
                                        </div>
                                        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${isSelected ? 'bg-teal-500 border-teal-500 text-white' : 'border-gray-200 text-transparent'}`}>
                                            <CheckIcon className="w-4 h-4" />
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>

                <div className="p-5 bg-gray-50 border-t border-gray-100 flex flex-col gap-3">
                    <button 
                        onClick={handleApply}
                        disabled={isLoading}
                        className="w-full py-4 bg-teal-600 text-white rounded-2xl font-bold text-sm shadow-lg shadow-teal-200 hover:bg-teal-700 active:scale-95 transition-all flex items-center justify-center gap-2"
                    >
                        {selectedLabels.size > 0 ? `Apply ${selectedLabels.size} Label${selectedLabels.size > 1 ? 's' : ''}` : 'Clear Labels'}
                    </button>
                    <button 
                        onClick={onClose}
                        className="w-full py-2 text-xs font-bold text-gray-400 hover:text-gray-600 transition-colors"
                    >
                        Cancel
                    </button>
                </div>
            </div>
        </div>
    );
};