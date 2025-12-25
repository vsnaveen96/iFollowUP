import React from 'react';
import { Task, Category } from '../../../types';
import { PencilIcon, TrashIcon, CalendarIcon, RepeatIcon, CheckIcon, ChevronRightIcon, SearchIcon, CheckCircleIcon } from '../../../components/icons';

interface TaskListViewProps {
    activeTasks: Task[];
    completedTasks: Task[];
    showCompleted: boolean;
    setShowCompleted: (v: boolean) => void;
    customCategories: Category[];
    onToggle: (task: Task) => void;
    onEdit: (task: Task) => void;
    onDelete: (task: Task) => void;
    onClearCompleted: () => void;
    emptyStateContext?: { isSearch: boolean, isFiltered: boolean };
}

export const TaskListView: React.FC<TaskListViewProps> = ({
    activeTasks, completedTasks, showCompleted, setShowCompleted, customCategories,
    onToggle, onEdit, onDelete, onClearCompleted, emptyStateContext
}) => {
    
    const getCategoryColor = (catName?: string) => { 
        if (!catName) return 'bg-gray-100 text-gray-700'; 
        const custom = customCategories.find(c => c.name === catName); 
        if (custom) return `bg-opacity-20 text-opacity-100 font-bold border border-opacity-30`; 
        switch(catName) { case 'Work': return 'bg-blue-100 text-blue-700'; case 'Personal': return 'bg-green-100 text-green-700'; case 'Spiritual': return 'bg-purple-100 text-purple-700'; case 'Service': return 'bg-orange-100 text-orange-700'; default: return 'bg-gray-100 text-gray-700'; } 
    };
    const getCategoryStyle = (catName?: string) => { const custom = customCategories.find(c => c.name === catName); if (custom) return { backgroundColor: `${custom.color}20`, color: custom.color, borderColor: `${custom.color}40` }; return {}; };
    const formatDisplayDate = (iso?: string) => iso ? new Date(iso).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : "";

    return (
        <div className="space-y-3 pb-24"> 
            {activeTasks.length === 0 && completedTasks.length === 0 ? ( 
                <div className="flex flex-col items-center justify-center h-40 text-gray-400"> 
                    {emptyStateContext?.isSearch || emptyStateContext?.isFiltered ? ( 
                        <> <SearchIcon className="w-12 h-12 mb-2 opacity-20" /> <p className="text-base font-medium">No tasks found</p> <p className="text-sm">Try adjusting your filters.</p> </> 
                    ) : ( 
                        <> <CheckCircleIcon className="w-12 h-12 mb-2 opacity-20" /> <p className="text-base font-medium">No tasks in this list</p> <p className="text-sm">Add one below!</p> </> 
                    )} 
                </div> 
            ) : ( 
                <div className="space-y-3"> 
                    {activeTasks.map((task) => ( 
                        <div key={task.id} className="group flex flex-col bg-white p-3 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-all"> 
                            <div className="flex items-center justify-between"> 
                                <div className="flex items-center flex-1"> 
                                    <button onClick={() => onToggle(task)} className="w-6 h-6 rounded-full border-2 border-gray-300 hover:border-teal-500 flex items-center justify-center flex-shrink-0"></button> 
                                    <span className="ml-3 text-sm text-gray-800 font-medium">{task.text}</span> 
                                </div> 
                                <div className="flex items-center"> 
                                    <button onClick={() => onEdit(task)} className="p-1.5 text-gray-400 hover:text-teal-600 hover:bg-gray-100 rounded-full transition-colors ml-2"><PencilIcon className="w-4 h-4" /></button> 
                                    <button onClick={() => onDelete(task)} className="p-1.5 text-gray-400 hover:text-red-500"><TrashIcon className="w-4 h-4" /></button> 
                                </div> 
                            </div> 
                            <div className="ml-9 mt-2 flex flex-wrap gap-2 items-center"> 
                                {task.category && <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wide ${getCategoryColor(task.category)}`} style={getCategoryStyle(task.category)}>{task.category}</span>} 
                                {task.recurrence && <div className="flex items-center text-[10px] text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full"><RepeatIcon className="w-3 h-3 mr-1" />{task.recurrence}</div>} 
                                {task.dueDate && <div className="flex items-center text-[10px] text-orange-600 bg-orange-50 px-2 py-0.5 rounded-full"><CalendarIcon className="w-3 h-3 mr-1" />{formatDisplayDate(task.dueDate)}</div>} 
                            </div> 
                        </div> 
                    ))} 
                    {completedTasks.length > 0 && ( 
                        <div className="pt-4"> 
                            <div className="flex justify-between items-center mb-2"> 
                                <button onClick={() => setShowCompleted(!showCompleted)} className="flex items-center text-sm font-medium text-gray-500">Completed ({completedTasks.length}) <ChevronRightIcon className={`w-4 h-4 ml-1 transition-transform ${showCompleted ? 'rotate-90' : ''}`} /></button> 
                                {showCompleted && <button onClick={onClearCompleted} className="text-xs text-red-500 hover:text-red-700">Clear All</button>} 
                            </div> 
                            {showCompleted && ( 
                                <div className="space-y-2"> 
                                    {completedTasks.map(task => ( 
                                        <div key={task.id} className="group flex flex-col bg-gray-50/50 p-3 rounded-xl border border-gray-100 opacity-70 hover:opacity-100 transition-all"> 
                                            <div className="flex items-center justify-between"> 
                                                <div className="flex items-center flex-1"> 
                                                    <div className="w-6 h-6 rounded-full border-2 bg-teal-500 border-teal-500 flex items-center justify-center transition-colors flex-shrink-0 cursor-default"><CheckIcon className="w-3.5 h-3.5 text-white" /></div> 
                                                    <span className="ml-3 text-sm text-gray-500 line-through">{task.text}</span> 
                                                </div> 
                                                <button onClick={() => onDelete(task)} className="p-1.5 text-gray-400 hover:text-red-500"><TrashIcon className="w-4 h-4" /></button> 
                                            </div> 
                                            <div className="ml-9 mt-1 flex flex-wrap gap-2 items-center opacity-60"> 
                                                {task.category && <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold uppercase tracking-wide border border-gray-200 text-gray-500`}>{task.category}</span>} 
                                                {task.recurrence && <div className="flex items-center text-[9px] text-gray-400"><RepeatIcon className="w-3 h-3 mr-1" />{task.recurrence}</div>} 
                                            </div> 
                                        </div> 
                                    ))} 
                                </div> 
                            )} 
                        </div> 
                    )} 
                </div> 
            )} 
        </div>
    );
};
