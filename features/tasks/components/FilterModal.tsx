import React from 'react';
import { RECURRENCE_OPTIONS } from '../../../utils/constants';

interface FilterModalProps {
    onClose: () => void;
    taskCategories: string[];
    activeFilterCategory: string | null;
    setActiveFilterCategory: (c: string | null) => void;
    activeFilterRecurrence: string | null;
    setActiveFilterRecurrence: (r: string | null) => void;
    onClear: () => void;
}

export const FilterModal: React.FC<FilterModalProps> = ({
    onClose, taskCategories, activeFilterCategory, setActiveFilterCategory,
    activeFilterRecurrence, setActiveFilterRecurrence, onClear
}) => {
    return (
        <div className="fixed inset-0 z-[220] flex items-start justify-end p-4 pt-16"> 
            <div className="absolute inset-0" onClick={onClose}></div> 
            <div className="relative bg-white rounded-xl shadow-xl border border-gray-100 p-4 w-56 animate-fade-in max-h-[80vh] overflow-y-auto custom-scrollbar"> 
                <div className="mb-4"> 
                    <h3 className="text-xs font-bold text-gray-400 uppercase mb-2">Filter by Category</h3> 
                    <button onClick={() => setActiveFilterCategory(null)} className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors mb-1 ${!activeFilterCategory ? 'bg-teal-50 text-teal-700' : 'text-gray-700 hover:bg-gray-50'}`}>All Categories</button> 
                    {taskCategories.map(cat => ( 
                        <button key={cat} onClick={() => setActiveFilterCategory(cat === activeFilterCategory ? null : cat)} className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors mb-1 ${activeFilterCategory === cat ? 'bg-teal-50 text-teal-700' : 'text-gray-700 hover:bg-gray-50'}`}>{cat}</button> 
                    ))} 
                </div> 
                <div className="border-t border-gray-100 pt-4 mb-4"> 
                    <h3 className="text-xs font-bold text-gray-400 uppercase mb-2">Filter by Recurrence</h3> 
                    <button onClick={() => setActiveFilterRecurrence(null)} className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors mb-1 ${!activeFilterRecurrence ? 'bg-teal-50 text-teal-700' : 'text-gray-700 hover:bg-gray-50'}`}>All Recurrences</button> 
                    {RECURRENCE_OPTIONS.map(opt => ( 
                        <button key={opt} onClick={() => setActiveFilterRecurrence(opt === activeFilterRecurrence ? null : opt)} className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors mb-1 ${activeFilterRecurrence === opt ? 'bg-teal-50 text-teal-700' : 'text-gray-700 hover:bg-gray-50'}`}>{opt}</button> 
                    ))} 
                </div> 
                <button onClick={onClear} className="w-full py-2 bg-gray-100 text-gray-600 font-semibold rounded-lg hover:bg-gray-200 transition-colors text-sm">Clear Filters</button> 
            </div> 
        </div>
    );
};
