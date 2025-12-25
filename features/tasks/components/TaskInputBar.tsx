import React from 'react';
import { BriefcaseIcon, CloseIcon, CalendarIcon, CheckIcon, PaperAirplaneIcon, RepeatIcon } from '../../../components/icons';
import { RECURRENCE_OPTIONS } from '../../../utils/constants';
import { Category } from '../../../types';

interface TaskInputBarProps {
    inputValue: string;
    setInputValue: (v: string) => void;
    dueDate: string;
    setDueDate: (v: string) => void;
    selectedCategory: string;
    setSelectedCategory: (v: string) => void;
    recurrence: string;
    setRecurrence: (v: string) => void;
    editingId: string | null;
    showOptions: boolean;
    setShowOptions: (v: boolean) => void;
    taskCategories: string[];
    customCategories: Category[];
    onSubmit: () => void;
    onCancelEdit: () => void;
}

export const TaskInputBar: React.FC<TaskInputBarProps> = ({
    inputValue, setInputValue, dueDate, setDueDate, selectedCategory, setSelectedCategory,
    recurrence, setRecurrence, editingId, showOptions, setShowOptions,
    taskCategories, customCategories, onSubmit, onCancelEdit
}) => {
    
    const getCategoryStyle = (catName?: string) => { const custom = customCategories.find(c => c.name === catName); if (custom) return { backgroundColor: `${custom.color}20`, color: custom.color, borderColor: `${custom.color}40` }; return {}; };

    return (
        <div className="p-3 bg-white border-t border-gray-100 flex flex-col gap-2 flex-shrink-0 z-10 transition-all">
            <div className={`overflow-hidden transition-all duration-300 ${showOptions ? 'max-h-40 mb-2' : 'max-h-0'}`}> 
                <div className="flex gap-2 mb-2 overflow-x-auto pb-1 custom-scrollbar"> 
                    {taskCategories.map(cat => ( 
                        <button key={cat} onClick={() => setSelectedCategory(selectedCategory === cat ? "" : cat)} className={`px-3 py-1 rounded-full text-xs font-bold border whitespace-nowrap transition-colors ${selectedCategory === cat ? 'bg-teal-600 text-white border-teal-600' : 'bg-white text-gray-600 border-gray-200 hover:border-teal-400'}`} style={selectedCategory === cat ? getCategoryStyle(cat) : {}}>{cat}</button> 
                    ))} 
                </div> 
                <div className="flex gap-2 overflow-x-auto pb-1 custom-scrollbar"> 
                    {RECURRENCE_OPTIONS.map(opt => ( 
                        <button key={opt} onClick={() => setRecurrence(opt)} className={`px-3 py-1 rounded-full text-xs font-bold border whitespace-nowrap flex items-center gap-1 transition-colors ${recurrence === opt ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:border-blue-400'}`}> 
                            {opt !== 'None' && <RepeatIcon className="w-3 h-3" />} {opt} 
                        </button> 
                    ))} 
                </div> 
            </div>
            
            {editingId && ( 
                <div className="flex items-center self-start gap-2 animate-fade-in"> 
                    <div className="flex items-center bg-blue-50 border border-blue-100 text-blue-700 px-3 py-1 rounded-full text-xs">
                        <span className="font-semibold mr-1">Editing Mode</span>
                        <button onClick={onCancelEdit} className="ml-1 p-0.5 hover:bg-blue-100 rounded-full transition-colors"><CloseIcon className="w-3 h-3" /></button>
                    </div> 
                </div> 
            )}
            
            <div className="flex items-center gap-2 w-full"> 
                <button onClick={() => setShowOptions(!showOptions)} className={`w-10 h-10 flex-shrink-0 rounded-full flex items-center justify-center border transition-all ${showOptions ? 'bg-gray-100 border-gray-300 text-gray-800' : 'bg-white border-gray-200 text-gray-500 hover:bg-gray-50'}`}><BriefcaseIcon className="w-5 h-5" /></button> 
                <div className={`flex-1 rounded-3xl flex items-center px-4 py-2 focus-within:ring-2 focus-within:ring-teal-500/20 transition-all border ${editingId ? 'bg-blue-50/50 border-blue-200 focus-within:border-blue-300' : 'bg-gray-100 border-transparent focus-within:border-teal-200'}`}> 
                    <input type="text" value={inputValue} onChange={(e) => setInputValue(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && onSubmit()} placeholder={editingId ? "Edit task..." : "Add personal task"} className="flex-1 bg-transparent border-none outline-none text-gray-800 placeholder-gray-500" /> 
                    {inputValue && <button onClick={() => setInputValue("")} className="ml-2 p-1 rounded-full hover:bg-black/5 text-gray-400 transition-colors"><CloseIcon className="w-4 h-4" /></button>} 
                </div> 
                <div className="relative w-12 h-12 flex-shrink-0">
                    <button className={`w-full h-full rounded-full flex items-center justify-center border transition-all shadow-sm ${dueDate ? 'bg-teal-50 border-teal-200 text-teal-600' : 'bg-white border-gray-200 text-gray-500 hover:text-teal-600 hover:border-teal-200 hover:bg-teal-50'}`}><CalendarIcon className="w-6 h-6" /></button>
                    <input type="datetime-local" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20" value={dueDate} onChange={(e) => setDueDate(e.target.value)} style={{ display: 'block' }}/>
                </div> 
                <button onClick={inputValue ? onSubmit : undefined} className={`w-12 h-12 flex-shrink-0 rounded-full flex items-center justify-center shadow-lg transition-all transform hover:scale-105 active:scale-95 text-white ${editingId ? 'bg-blue-600 hover:bg-blue-700' : 'bg-teal-600 hover:bg-teal-700'}`}>
                    {editingId ? <CheckIcon className="w-6 h-6" /> : <PaperAirplaneIcon className="w-5 h-5 translate-x-0.5 translate-y-0.5" />}
                </button> 
            </div> 
        </div>
    );
};
