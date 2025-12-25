import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Task, Category } from '../../types';
import { db } from '../../firebase-config';
import { ref, onValue } from 'firebase/database';
import { DEFAULT_CATEGORIES } from '../../utils/constants';
import { toLocalYMD } from '../../utils/date';
import { ArrowLeftIcon, CloseIcon, SearchIcon, CategoryIcon, FilterIcon, CalendarIcon, TrashIcon } from '../../components/icons';
import { CategoriesManager } from './CategoriesManager';
import { useTaskManager } from './hooks/useTaskManager';
import { TaskCalendarView } from './components/TaskCalendarView';
import { TaskListView } from './components/TaskListView';
import { TaskInputBar } from './components/TaskInputBar';
import { FilterModal } from './components/FilterModal';

export const PersonalTasksScreen: React.FC<{ userUid: string; onBack: () => void }> = ({ userUid, onBack }) => {
    // Logic Hook
    const { tasks, addTask, updateTask, toggleTask, deleteTask, deleteSeries, clearCompleted } = useTaskManager(userUid);

    // State
    const [inputValue, setInputValue] = useState("");
    const [dueDate, setDueDate] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("");
    const [recurrence, setRecurrence] = useState("None");
    const [editingId, setEditingId] = useState<string | null>(null);
    const [showCompleted, setShowCompleted] = useState(false);
    const [deleteConfirm, setDeleteConfirm] = useState<{ type: 'single' | 'all' | 'recurring', id?: string, isRecurring?: boolean } | null>(null);
    const [activeListTab, setActiveListTab] = useState<'All' | 'Tasks' | 'Recurring' | 'Overdue'>('All');
    
    // Category management
    const [customCategories, setCustomCategories] = useState<Category[]>([]);
    const [showCategoriesManager, setShowCategoriesManager] = useState(false);
    const [isFilterOpen, setIsFilterOpen] = useState(false);
    const [activeFilterCategory, setActiveFilterCategory] = useState<string | null>(null);
    const [activeFilterRecurrence, setActiveFilterRecurrence] = useState<string | null>(null);

    // Search state
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const searchInputRef = useRef<HTMLInputElement>(null);
    const [showOptions, setShowOptions] = useState(false);

    // Calendar state
    const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
    const [currentMonth, setCurrentMonth] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState<Date>(new Date());

    useEffect(() => {
        const catRef = ref(db, `users/${userUid}/task_categories`);
        const unsubscribe = onValue(catRef, (snapshot) => {
            const data = snapshot.val();
            if (data) setCustomCategories(Object.keys(data).map(key => ({ id: key, ...data[key] })));
            else setCustomCategories([]);
        });
        return () => unsubscribe();
    }, [userUid]);

    const taskCategories = useMemo(() => {
        if (customCategories.length > 0) return customCategories.map(c => c.name);
        return DEFAULT_CATEGORIES;
    }, [customCategories]);

    const handleSubmit = async () => {
        if (!inputValue.trim()) return;
        
        let submitDueDate = dueDate;
        // Default to now if creating recurring task without date
        if (!submitDueDate && recurrence !== 'None') {
             const now = new Date();
             const y = now.getFullYear();
             const m = String(now.getMonth() + 1).padStart(2,'0');
             const d = String(now.getDate()).padStart(2,'0');
             const h = String(now.getHours()).padStart(2,'0');
             const min = String(now.getMinutes()).padStart(2,'0');
             submitDueDate = `${y}-${m}-${d}T${h}:${min}`;
        } else if (viewMode === 'calendar' && !submitDueDate && selectedDate) {
             const y = selectedDate.getFullYear();
             const m = String(selectedDate.getMonth() + 1).padStart(2, '0');
             const d = String(selectedDate.getDate()).padStart(2, '0');
             const h = '09';
             const min = '00';
             submitDueDate = `${y}-${m}-${d}T${h}:${min}`;
        }

        if (editingId) {
            await updateTask(editingId, inputValue, submitDueDate, selectedCategory, recurrence);
            setEditingId(null);
        } else {
            await addTask(inputValue, submitDueDate, selectedCategory, recurrence);
        }
        
        setInputValue(""); setDueDate(""); setShowOptions(false); setRecurrence('None'); setSelectedCategory("");
    };

    const handleToggleTask = (task: Task) => {
        if (!task.completed) {
            const audio = new Audio('https://actions.google.com/sounds/v1/cartoon/pop.ogg');
            audio.volume = 0.3;
            audio.play().catch(e => console.warn("Audio play failed", e));
        }
        toggleTask(task);
    };

    const initiateDelete = (task: Task) => {
        setDeleteConfirm({ type: task.recurrenceId ? 'recurring' : 'single', id: task.id, isRecurring: !!task.recurrenceId });
    };

    const confirmDeleteAction = async (deleteMode: 'single' | 'series' | 'all') => {
        if (!deleteConfirm) return;
        
        if (deleteConfirm.type === 'all') {
            await clearCompleted();
            setDeleteConfirm(null);
            return;
        } 
        
        if (deleteConfirm.id) {
            if (deleteMode === 'series') {
                 // We need to find the recurrenceId first
                 const task = tasks.find(t => t.id === deleteConfirm.id);
                 if (task && task.recurrenceId) {
                     await deleteSeries(task.recurrenceId);
                 }
            } else {
                await deleteTask(deleteConfirm.id);
            }
        }
        setDeleteConfirm(null);
    };

    // Filter Logic
    const filteredTasks = useMemo(() => {
        let result = tasks;
        
        if (viewMode === 'calendar') {
             result = result.filter(t => t.dueDate && toLocalYMD(new Date(t.dueDate)) === toLocalYMD(selectedDate));
             result.sort((a, b) => new Date(a.dueDate || '9999').getTime() - new Date(b.dueDate || '9999').getTime());
        } else {
            const now = new Date();
            if (activeListTab === 'Overdue') {
                result = result.filter(t => !t.completed && t.dueDate && new Date(t.dueDate) < now);
                result.sort((a, b) => new Date(a.dueDate || 0).getTime() - new Date(b.dueDate || 0).getTime());
            } else if (activeListTab === 'Recurring') {
                const recurringItems = result.filter(t => t.recurrenceId && !t.completed);
                const groups = new Map<string, Task[]>();
                recurringItems.forEach(t => { const rid = t.recurrenceId!; if (!groups.has(rid)) groups.set(rid, []); groups.get(rid)!.push(t); });
                const nextInstances: Task[] = [];
                groups.forEach((groupTasks) => {
                    groupTasks.sort((a, b) => new Date(a.dueDate || '9999').getTime() - new Date(b.dueDate || '9999').getTime());
                    const nextTask = groupTasks[0];
                    if (nextTask && nextTask.dueDate && new Date(nextTask.dueDate) >= now) { nextInstances.push(nextTask); }
                });
                result = nextInstances;
                result.sort((a, b) => new Date(a.dueDate || '9999').getTime() - new Date(b.dueDate || '9999').getTime());
            } else if (activeListTab === 'Tasks') {
                result = result.filter(t => !t.completed && !t.recurrenceId && (!t.dueDate || new Date(t.dueDate) >= now));
                result.sort((a, b) => new Date(a.dueDate || '9999').getTime() - new Date(b.dueDate || '9999').getTime());
            } else {
                const overdue = result.filter(t => !t.completed && t.dueDate && new Date(t.dueDate) < now);
                const futureSingle = result.filter(t => !t.completed && !t.recurrenceId && (!t.dueDate || new Date(t.dueDate) >= now));
                const recurringItems = result.filter(t => t.recurrenceId && !t.completed);
                const groups = new Map<string, Task[]>();
                recurringItems.forEach(t => { const rid = t.recurrenceId!; if (!groups.has(rid)) groups.set(rid, []); groups.get(rid)!.push(t); });
                const futureNextRecurring: Task[] = [];
                groups.forEach((groupTasks) => {
                    groupTasks.sort((a, b) => new Date(a.dueDate || '9999').getTime() - new Date(b.dueDate || '9999').getTime());
                    const nextFuture = groupTasks.find(t => t.dueDate && new Date(t.dueDate) >= now);
                    if (nextFuture) futureNextRecurring.push(nextFuture);
                });
                result = [...overdue, ...futureSingle, ...futureNextRecurring];
                result.sort((a, b) => new Date(a.dueDate || '9999').getTime() - new Date(b.dueDate || '9999').getTime());
            }
        }
        
        if (searchQuery) { const lowerQuery = searchQuery.toLowerCase(); result = result.filter(t => t.text.toLowerCase().includes(lowerQuery)); }
        if (activeFilterCategory) { result = result.filter(t => t.category === activeFilterCategory); }
        if (activeFilterRecurrence) { if (activeFilterRecurrence === 'None') { result = result.filter(t => !t.recurrence || t.recurrence === 'None'); } else { result = result.filter(t => t.recurrence === activeFilterRecurrence); } }
        
        return result;
    }, [tasks, searchQuery, activeFilterCategory, activeFilterRecurrence, viewMode, selectedDate, activeListTab]);

    const activeTasks = filteredTasks;
    
    const completedTasksDisplay = useMemo(() => {
        let completed = tasks.filter(t => t.completed);
        
        if (searchQuery) { const lowerQuery = searchQuery.toLowerCase(); completed = completed.filter(t => t.text.toLowerCase().includes(lowerQuery)); }
        if (activeFilterCategory) { completed = completed.filter(t => t.category === activeFilterCategory); }
        if (activeFilterRecurrence) { if (activeFilterRecurrence === 'None') { completed = completed.filter(t => !t.recurrence || t.recurrence === 'None'); } else { completed = completed.filter(t => t.recurrence === activeFilterRecurrence); } }

        if (viewMode === 'calendar') {
             return completed.filter(t => t.dueDate && toLocalYMD(new Date(t.dueDate)) === toLocalYMD(selectedDate));
        } else {
            if (activeListTab === 'Tasks') return completed.filter(t => !t.recurrenceId);
            else if (activeListTab === 'Recurring') return completed.filter(t => t.recurrenceId).sort((a, b) => new Date(b.dueDate || 0).getTime() - new Date(a.dueDate || 0).getTime());
            else if (activeListTab === 'All') return completed.sort((a, b) => new Date(b.dueDate || 0).getTime() - new Date(a.dueDate || 0).getTime());
            else return [];
        }
    }, [tasks, viewMode, selectedDate, activeListTab, searchQuery, activeFilterCategory, activeFilterRecurrence]);

    const tabCounts = useMemo(() => {
        const now = new Date();
        const active = tasks.filter(t => !t.completed);
        const overdueCount = active.filter(t => t.dueDate && new Date(t.dueDate) < now).length;
        const tasksCount = active.filter(t => !t.recurrenceId && (!t.dueDate || new Date(t.dueDate) >= now)).length;
        const recurringGroups = new Map<string, Task[]>();
        active.filter(t => t.recurrenceId).forEach(t => { const rid = t.recurrenceId!; if (!recurringGroups.has(rid)) recurringGroups.set(rid, []); recurringGroups.get(rid)!.push(t); });
        let recurringCount = 0;
        recurringGroups.forEach(group => { const hasFuture = group.some(t => t.dueDate && new Date(t.dueDate) >= now); if (hasFuture) recurringCount++; });
        const allCount = overdueCount + tasksCount + recurringCount;
        return { All: allCount, Tasks: tasksCount, Recurring: recurringCount, Overdue: overdueCount };
    }, [tasks]);

    useEffect(() => { if (isSearchOpen && searchInputRef.current) searchInputRef.current.focus(); }, [isSearchOpen]);

    const nextMonth = () => { setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1)); };
    const prevMonth = () => { setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1)); };

    const onSelectCalendarDate = (date: Date) => {
        setSelectedDate(date);
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const d = String(date.getDate()).padStart(2, '0');
        const now = new Date();
        const isToday = date.getDate() === now.getDate() && date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
        const h = isToday ? String(now.getHours()).padStart(2, '0') : '09';
        const min = isToday ? String(now.getMinutes()).padStart(2, '0') : '00';
        setDueDate(`${y}-${m}-${d}T${h}:${min}`);
    };

    const handleEdit = (task: Task) => {
        setEditingId(task.id);
        setInputValue(task.text);
        setDueDate(task.dueDate || "");
        setSelectedCategory(task.category || "");
        setRecurrence(task.recurrence || 'None');
        setShowOptions(true);
    };

    return (
        <div className="fixed inset-0 z-[210] bg-gray-50 flex flex-col animate-fade-in">
            <style>{`.scrollbar-hide::-webkit-scrollbar { display: none; } .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }`}</style>
            
            {showCategoriesManager && <CategoriesManager userUid={userUid} onClose={() => setShowCategoriesManager(false)} />}
            {isFilterOpen && (
                <FilterModal 
                    onClose={() => setIsFilterOpen(false)}
                    taskCategories={taskCategories}
                    activeFilterCategory={activeFilterCategory}
                    setActiveFilterCategory={setActiveFilterCategory}
                    activeFilterRecurrence={activeFilterRecurrence}
                    setActiveFilterRecurrence={setActiveFilterRecurrence}
                    onClear={() => { setActiveFilterCategory(null); setActiveFilterRecurrence(null); setIsFilterOpen(false); }}
                />
            )}

            <header className="px-4 py-3 bg-white border-b border-gray-200 shadow-sm flex items-center justify-between flex-shrink-0 h-[65px]">
                {isSearchOpen ? ( 
                    <div className="flex items-center w-full animate-fade-in"> 
                        <button onClick={() => { setIsSearchOpen(false); setSearchQuery(""); }} className="p-2 -ml-2 rounded-full hover:bg-gray-100 text-gray-600 transition-colors mr-2"><ArrowLeftIcon className="w-6 h-6" /></button> 
                        <input ref={searchInputRef} type="text" placeholder="Search tasks..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="flex-1 bg-gray-100 border-none rounded-full px-4 py-2 outline-none text-gray-800 placeholder-gray-500" /> 
                        <button onClick={() => { setIsSearchOpen(false); setSearchQuery(""); }} className="ml-2 p-2 rounded-full hover:bg-gray-100 text-gray-500 transition-colors"><CloseIcon className="w-6 h-6" /></button> 
                    </div> 
                ) : ( 
                    <> 
                        <div className="flex items-center space-x-2"> 
                            <button onClick={onBack} className="p-2 -ml-2 rounded-full hover:bg-gray-100 text-gray-600 transition-colors"><ArrowLeftIcon className="w-6 h-6" /></button> 
                            <h1 className="text-xl font-bold text-teal-700">My Tasks</h1> 
                        </div> 
                        <div className="flex items-center space-x-1"> 
                            <button onClick={() => setIsSearchOpen(true)} className="p-2 rounded-full hover:bg-gray-100 text-gray-600 transition-colors"><SearchIcon className="w-6 h-6" /></button> 
                            <button onClick={() => setShowCategoriesManager(true)} className="p-2 rounded-full hover:bg-gray-100 text-gray-600 transition-colors"><CategoryIcon className="w-6 h-6" /></button> 
                            <button onClick={() => setIsFilterOpen(!isFilterOpen)} className={`p-2 rounded-full transition-colors relative ${activeFilterCategory || activeFilterRecurrence ? 'bg-teal-50 text-teal-600' : 'hover:bg-gray-100 text-gray-600'}`}><FilterIcon className="w-6 h-6" />{(activeFilterCategory || activeFilterRecurrence) && <span className="absolute top-2 right-2 w-2 h-2 bg-teal-500 rounded-full border border-white"></span>}</button> 
                            <button onClick={() => setViewMode(viewMode === 'list' ? 'calendar' : 'list')} className={`p-2 rounded-full transition-colors ${viewMode === 'calendar' ? 'bg-teal-50 text-teal-600' : 'hover:bg-gray-100 text-gray-600'}`}><CalendarIcon className="w-6 h-6" /></button> 
                        </div> 
                    </> 
                )}
            </header>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-4 relative custom-scrollbar flex flex-col">
                {viewMode === 'calendar' && (
                    <TaskCalendarView 
                        currentMonth={currentMonth}
                        selectedDate={selectedDate}
                        tasks={tasks}
                        activeFilterCategory={activeFilterCategory}
                        activeFilterRecurrence={activeFilterRecurrence}
                        onNextMonth={nextMonth}
                        onPrevMonth={prevMonth}
                        onSelectDate={onSelectCalendarDate}
                    />
                )}
                
                <div className="flex-1 space-y-3">
                    {viewMode === 'calendar' && ( <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wide mb-2 px-1">Tasks for {selectedDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</h3> )}
                    
                    <TaskListView 
                        activeTasks={activeTasks}
                        completedTasks={completedTasksDisplay}
                        showCompleted={showCompleted}
                        setShowCompleted={setShowCompleted}
                        customCategories={customCategories}
                        onToggle={handleToggleTask}
                        onEdit={handleEdit}
                        onDelete={initiateDelete}
                        onClearCompleted={() => setDeleteConfirm({ type: 'all' })}
                        emptyStateContext={{ isSearch: !!searchQuery, isFiltered: !!(activeFilterCategory || activeFilterRecurrence || viewMode === 'calendar') }}
                    />
                </div>
            </div>

            <div className="p-3 bg-white border-t border-gray-100 flex flex-col gap-2 flex-shrink-0 z-10 transition-all">
                {viewMode === 'list' && !editingId && !showOptions && (
                    <div className="flex justify-center mb-2">
                        <div className="bg-gray-100 p-1 rounded-full flex w-full max-w-sm shadow-inner overflow-x-auto scrollbar-hide">
                            {['All', 'Tasks', 'Recurring', 'Overdue'].map(tab => {
                                const count = (tabCounts as any)[tab] || 0;
                                return (
                                    <button 
                                        key={tab} 
                                        onClick={() => setActiveListTab(tab as any)}
                                        className={`flex-1 py-1.5 px-3 rounded-full text-xs font-bold uppercase tracking-wide transition-all duration-300 whitespace-nowrap flex items-center justify-center gap-1.5 ${activeListTab === tab ? 'bg-white text-teal-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                                    >
                                        <span>{tab}</span>
                                        {count > 0 && <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-extrabold ${activeListTab === tab ? 'bg-teal-100 text-teal-800' : 'bg-gray-200 text-gray-600'}`}>{count}</span>}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}
                
                <TaskInputBar 
                    inputValue={inputValue} setInputValue={setInputValue}
                    dueDate={dueDate} setDueDate={setDueDate}
                    selectedCategory={selectedCategory} setSelectedCategory={setSelectedCategory}
                    recurrence={recurrence} setRecurrence={setRecurrence}
                    editingId={editingId}
                    showOptions={showOptions} setShowOptions={setShowOptions}
                    taskCategories={taskCategories}
                    customCategories={customCategories}
                    onSubmit={handleSubmit}
                    onCancelEdit={() => { setEditingId(null); setInputValue(""); setDueDate(""); setShowOptions(false); setRecurrence('None'); setSelectedCategory(""); }}
                />
            </div>

            {deleteConfirm && ( 
                <div className="fixed inset-0 z-[220] flex items-center justify-center p-4"> 
                    <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setDeleteConfirm(null)}></div> 
                    <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 flex flex-col items-center text-center animate-fade-in"> 
                        <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mb-4 text-red-600"><TrashIcon className="w-6 h-6" /></div> 
                        <h3 className="text-lg font-bold text-gray-900">{deleteConfirm.type === 'all' ? 'Clear Completed?' : 'Delete Task?'}</h3> 
                        {deleteConfirm.type === 'recurring' && <p className="text-sm text-gray-500 mt-2 mb-2">This is a recurring task.</p>} 
                        <div className="flex gap-2 w-full mt-6"> 
                            <button onClick={() => setDeleteConfirm(null)} className="flex-1 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-semibold hover:bg-gray-50 text-sm">Cancel</button> 
                            {deleteConfirm.type === 'recurring' ? ( 
                                <> 
                                    <button onClick={() => confirmDeleteAction('single')} className="flex-1 py-2.5 rounded-xl bg-orange-100 text-orange-700 font-semibold hover:bg-orange-200 text-sm leading-tight">Delete This<br/><span className="text-[10px]">(Skip)</span></button> 
                                    <button onClick={() => confirmDeleteAction('series')} className="flex-1 py-2.5 rounded-xl bg-red-600 text-white font-semibold hover:bg-red-700 text-sm leading-tight">Delete Series<br/><span className="text-[10px]">(Stop)</span></button> 
                                </> 
                            ) : ( 
                                <button onClick={() => confirmDeleteAction('single')} className="flex-1 py-2.5 rounded-xl bg-red-600 text-white font-semibold hover:bg-red-700 text-sm">{deleteConfirm.type === 'all' ? 'Clear All' : 'Delete'}</button> 
                            )} 
                        </div> 
                    </div> 
                </div> 
            )}
        </div>
    );
};
