import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Devotee, Message, Task } from '../../types';
import { db } from '../../firebase-config';
import { ref, onValue, push, update, remove, get } from 'firebase/database';
import { ArrowLeftIcon, CloseIcon, SearchIcon, WhatsAppIcon, PhoneIcon, MessageTextIcon, PaperAirplaneIcon, PencilIcon, CheckIcon, TrashIcon, CalendarIcon, RepeatIcon, TagIcon, ChevronRightIcon, BookOpenIcon, HeadphonesIcon, ClipboardIcon, LinkIcon, FolderIcon } from '../../components/icons';
import { getDisplayName } from '../../utils/devotee';
import { DevoteeDetailsScreen } from '../devotees/DevoteeDetailsScreen';

export const ChatScreen: React.FC<{ devotee: Devotee; userUid: string; onBack: () => void; onUpdateDevotee: (devotee: Devotee) => void; initialTab?: 'FollowUp' | 'Tasks' }> = ({ devotee, userUid, onBack, onUpdateDevotee, initialTab = 'FollowUp' }) => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [tasks, setTasks] = useState<Task[]>([]);
    const [inputValue, setInputValue] = useState("");
    const [taskInputValue, setTaskInputValue] = useState("");
    const [taskDueDate, setTaskDueDate] = useState<string>(""); 
    const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
    const [showCompletedTasks, setShowCompletedTasks] = useState(false);
    const [taskToComplete, setTaskToComplete] = useState<string | null>(null); 
    const [deleteConfirmation, setDeleteConfirmation] = useState<{ type: 'single' | 'all', id?: string } | null>(null); 
    const [activeTab, setActiveTab] = useState<'FollowUp' | 'Tasks' | 'Sadhana'>(initialTab);
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [showProfileDetails, setShowProfileDetails] = useState(false);
    const [lastSeenText, setLastSeenText] = useState("Tap for info");
    const [showClearChatConfirm, setShowClearChatConfirm] = useState(false);
    
    // Sub-tab state for Sadhana
    const [sadhanaSubTab, setSadhanaSubTab] = useState<'Reading' | 'Hearing' | 'Quiz'>('Reading');
    const [syllabusData, setSyllabusData] = useState<{reading: any[], hearing: any[]}>({ reading: [], hearing: [] });
    const [userProgress, setUserProgress] = useState<any>({});
    const [groupsOrder, setGroupsOrder] = useState<string[]>([]);
    const [copiedId, setCopiedId] = useState<string | null>(null);

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const tasksEndRef = useRef<HTMLDivElement>(null);
    const taskInputRef = useRef<HTMLInputElement>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const messagesRef = ref(db, `users/${userUid}/devotees/${devotee.id}/messages`);
        const unsubscribe = onValue(messagesRef, (snapshot) => {
            const data = snapshot.val();
            const loadedMessages: Message[] = [];
            if (data) { loadedMessages.push(...Object.keys(data).map(key => ({ id: key, ...data[key] }))); }
            setMessages(loadedMessages);
            
            // Find last interaction that IS NOT a system log for "Last contact" text
            const userMessages = loadedMessages.filter(m => m.type !== 'system');
            if (userMessages.length > 0) { 
                const lastMsg = userMessages[userMessages.length - 1]; 
                if (lastMsg.timestamp) { 
                    const date = new Date(lastMsg.timestamp); 
                    setLastSeenText(`Last contact ${date.toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`); 
                } else { 
                    setLastSeenText(`Last contact ${lastMsg.time}`); 
                } 
            } else { 
                setLastSeenText("Tap for info"); 
            }
        });
        return () => unsubscribe();
    }, [userUid, devotee.id]);

    useEffect(() => { const tasksRef = ref(db, `users/${userUid}/devotees/${devotee.id}/tasks`); const unsubscribe = onValue(tasksRef, (snapshot) => { const data = snapshot.val(); if (data) setTasks(Object.keys(data).map(key => ({ id: key, ...data[key] }))); else setTasks([]); }); return () => unsubscribe(); }, [userUid, devotee.id]);

    // Fetch Sadhana Syllabus, Progress & Groups Order
    useEffect(() => {
        if (activeTab !== 'Sadhana') return;

        // Fetch Syllabus
        const syllabusRef = ref(db, 'master_data/sadhana_syllabus');
        const unsubSyllabus = onValue(syllabusRef, (snapshot) => {
            const data = snapshot.val() || {};
            const rList = data.reading ? Object.keys(data.reading).map(k => ({id: k, ...data.reading[k]})) : [];
            const hList = data.hearing ? Object.keys(data.hearing).map(k => ({id: k, ...data.hearing[k]})) : [];
            setSyllabusData({ reading: rList, hearing: hList });
        });

        // Fetch Progress
        const progressRef = ref(db, `users/${userUid}/devotees/${devotee.id}/sadhana`);
        const unsubProgress = onValue(progressRef, (snapshot) => {
            setUserProgress(snapshot.val() || {});
        });

        // Fetch Groups Order
        const groupsRef = ref(db, 'master_data/groups');
        const unsubGroups = onValue(groupsRef, (snapshot) => {
            if (snapshot.exists()) {
                const groupData = snapshot.val();
                const loadedGroups = Object.keys(groupData).map(key => ({
                    id: key,
                    name: groupData[key].name,
                    sequence: groupData[key].sequence || 0
                }));
                loadedGroups.sort((a, b) => (a.sequence - b.sequence) || a.name.localeCompare(b.name));
                setGroupsOrder(['All', ...loadedGroups.map(g => g.name)]);
            } else {
                setGroupsOrder(['All']);
            }
        });

        return () => { unsubSyllabus(); unsubProgress(); unsubGroups(); };
    }, [activeTab, userUid, devotee.id]);

    const scrollToBottom = () => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); };
    const scrollToTasksBottom = () => { tasksEndRef.current?.scrollIntoView({ behavior: "smooth" }); };
    useEffect(() => { if (activeTab === 'FollowUp') scrollToBottom(); else if (activeTab === 'Tasks' && !editingTaskId) scrollToTasksBottom(); }, [messages, tasks, activeTab]);
    useEffect(() => { if (isSearchOpen && searchInputRef.current) searchInputRef.current.focus(); }, [isSearchOpen]);

    const handleSend = async () => { if (!inputValue.trim()) return; const now = new Date(); const newMessage = { text: inputValue, sender: 'me', time: now.toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), timestamp: now.toISOString(), type: 'user' }; await push(ref(db, `users/${userUid}/devotees/${devotee.id}/messages`), newMessage); await update(ref(db, `users/${userUid}/devotees/${devotee.id}`), { lastInteractionTime: now.toISOString(), lastMessage: inputValue }); setInputValue(""); };
    const clearChatHistory = async () => { await remove(ref(db, `users/${userUid}/devotees/${devotee.id}/messages`)); await update(ref(db, `users/${userUid}/devotees/${devotee.id}`), { lastMessage: null, lastInteractionTime: null }); setShowClearChatConfirm(false); };
    const handleTaskSubmit = async () => { if (!taskInputValue.trim()) return; if (editingTaskId) { await update(ref(db, `users/${userUid}/devotees/${devotee.id}/tasks/${editingTaskId}`), { text: taskInputValue, dueDate: taskDueDate || null }); cancelEditTask(); } else { await push(ref(db, `users/${userUid}/devotees/${devotee.id}/tasks`), { text: taskInputValue, completed: false, dueDate: taskDueDate || null }); setTaskInputValue(""); setTaskDueDate(""); } };
    const startEditingTask = (task: Task) => { setEditingTaskId(task.id); setTaskInputValue(task.text); setTaskDueDate(task.dueDate || ""); taskInputRef.current?.focus(); };
    const cancelEditTask = () => { setEditingTaskId(null); setTaskInputValue(""); setTaskDueDate(""); }
    const toggleTask = async (id: string) => { const task = tasks.find(t => t.id === id); if (task) await update(ref(db, `users/${userUid}/devotees/${id}/tasks/${id}`), { completed: !task.completed }); };
    const handleToggleAttempt = (task: Task) => { if (task.completed) toggleTask(task.id); else setTaskToComplete(task.id); }
    const confirmCompletion = () => { if (taskToComplete !== null) { toggleTask(taskToComplete); setTaskToComplete(null); } }
    const confirmDelete = async () => { if (!deleteConfirmation) return; if (deleteConfirmation.type === 'all') { const completed = tasks.filter(t => t.completed); for (const task of completed) await remove(ref(db, `users/${userUid}/devotees/${devotee.id}/tasks/${task.id}`)); } else if (deleteConfirmation.type === 'single' && deleteConfirmation.id) await remove(ref(db, `users/${userUid}/devotees/${devotee.id}/tasks/${deleteConfirmation.id}`)); setDeleteConfirmation(null); }
    const formatDisplayDate = (isoString?: string) => { if (!isoString) return ""; const d = new Date(isoString); return isNaN(d.getTime()) ? "" : d.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); }
    const formatMessageTime = (msg: Message) => { if (msg.timestamp) { const d = new Date(msg.timestamp); if (!isNaN(d.getTime())) return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' }); } return msg.time; }
    const activeTasks = tasks.filter(t => !t.completed); const completedTasks = tasks.filter(t => t.completed); const filteredMessages = searchQuery ? messages.filter(m => m.text.toLowerCase().includes(searchQuery.toLowerCase())) : messages;

    // --- Sadhana Logic ---
    const getGroupedSyllabus = (type: 'reading' | 'hearing') => {
        const list = syllabusData[type] || [];
        // Filter: Show item if group is 'All' OR if user matches the group
        const relevantItems = list.filter(item => item.group === 'All' || (devotee.group && item.group === devotee.group));
        
        // Group items by group name
        const grouped: Record<string, any[]> = {};
        
        relevantItems.forEach(item => {
            const gName = item.group || 'All';
            if (!grouped[gName]) {
                grouped[gName] = [];
            }
            grouped[gName].push(item);
        });

        // Convert to array and Sort groups based on groupsOrder
        const sortedGroups = Object.entries(grouped).sort((a, b) => {
            const nameA = a[0];
            const nameB = b[0];
            
            // 'All' always first
            if (nameA === 'All') return -1;
            if (nameB === 'All') return 1;
            
            const idxA = groupsOrder.indexOf(nameA);
            const idxB = groupsOrder.indexOf(nameB);
            
            // If both present in sort order, compare indices
            if (idxA > -1 && idxB > -1) return idxA - idxB;
            // If only one present, it comes first
            if (idxA > -1) return -1;
            if (idxB > -1) return 1;
            
            // Fallback to alphabetical
            return nameA.localeCompare(nameB);
        });

        // Sort items within groups by sequence
        sortedGroups.forEach(([_, items]) => {
            items.sort((a, b) => (parseInt(a.sequence) || 0) - (parseInt(b.sequence) || 0));
        });

        return sortedGroups;
    };

    const toggleSadhanaItem = async (type: 'reading' | 'hearing', itemId: string, currentState: boolean) => {
        const path = `users/${userUid}/devotees/${devotee.id}/sadhana/${type}/${itemId}`;
        if (currentState) {
            await remove(ref(db, path));
        } else {
            await update(ref(db, `users/${userUid}/devotees/${devotee.id}/sadhana/${type}`), { [itemId]: true });
        }
    };

    const calculateProgress = (type: 'reading' | 'hearing') => {
        const list = syllabusData[type] || [];
        const items = list.filter(item => item.group === 'All' || item.group === devotee.group);
        if (items.length === 0) return 0;
        const completedCount = items.filter(item => userProgress?.[type]?.[item.id]).length;
        return Math.round((completedCount / items.length) * 100);
    };

    const copyLink = (link: string, id: string) => {
        navigator.clipboard.writeText(link);
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 2000);
    };

    const BottomTabSwitcher = () => ( <div className="flex justify-center pb-3 pt-2 bg-gray-50 flex-shrink-0 z-10 border-t border-gray-100"> <div className="bg-gray-200/80 p-1 rounded-full flex relative w-64 shadow-inner"> <button onClick={() => { setActiveTab('FollowUp'); setIsSearchOpen(false); setSearchQuery(""); }} className={`flex-1 py-1.5 px-2 rounded-full text-[10px] font-bold uppercase tracking-wide transition-all duration-300 ${activeTab === 'FollowUp' ? 'bg-white text-teal-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>FollowUp</button> <button onClick={() => { setActiveTab('Tasks'); setIsSearchOpen(false); setSearchQuery(""); }} className={`flex-1 py-1.5 px-2 rounded-full text-[10px] font-bold uppercase tracking-wide transition-all duration-300 ${activeTab === 'Tasks' ? 'bg-white text-teal-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>Tasks</button> <button onClick={() => { setActiveTab('Sadhana'); setIsSearchOpen(false); setSearchQuery(""); }} className={`flex-1 py-1.5 px-2 rounded-full text-[10px] font-bold uppercase tracking-wide transition-all duration-300 ${activeTab === 'Sadhana' ? 'bg-white text-teal-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>Sadhana</button> </div> </div> );

    const renderContent = () => {
        if (activeTab === 'FollowUp') {
            return (
                <> 
                    <div className="flex-1 overflow-y-auto p-4 flex flex-col space-y-3 relative bg-gray-50"> 
                        {messages.length > 0 && !searchQuery && ( <div className="w-full flex justify-center pb-4 pt-2 animate-fade-in"><button onClick={() => setShowClearChatConfirm(true)} className="px-3 py-1 bg-gray-100 hover:bg-red-50 text-gray-400 hover:text-red-500 rounded-full text-xs font-medium transition-colors shadow-sm border border-gray-200">Clear chat history</button></div> )} 
                        {filteredMessages.length === 0 ? <div className="flex flex-col items-center justify-center h-full text-gray-400">{searchQuery ? <p>No results found for "{searchQuery}"</p> : <p>No logs yet. Add your first interaction.</p>}</div> : filteredMessages.map((msg) => (
                            msg.type === 'system' ? (
                                <div key={msg.id} className="w-full flex flex-col items-center justify-center py-4 px-6 animate-fade-in">
                                    <div className="flex items-center gap-2 text-center">
                                        <PencilIcon className="w-3 h-3 text-gray-400 shrink-0" />
                                        <p className="text-[11px] font-bold text-gray-400 italic leading-relaxed uppercase tracking-tighter">{msg.text}</p>
                                    </div>
                                    <span className="text-[9px] font-black text-gray-300 mt-1 uppercase tracking-widest">{formatMessageTime(msg)}</span>
                                </div>
                            ) : (
                                <div key={msg.id} className="flex flex-col space-y-1 items-end self-end max-w-[85%] animate-fade-in"> 
                                    <div className="bg-teal-600 text-white px-4 py-2.5 rounded-2xl rounded-tr-none shadow-sm shadow-teal-900/5"><p className="text-sm leading-relaxed">{msg.text}</p></div> 
                                    <span className="text-[10px] text-gray-400 font-medium mr-1 whitespace-nowrap">{formatMessageTime(msg)}</span> 
                                </div> 
                            )
                        ))} 
                        <div ref={messagesEndRef} /> 
                    </div> 
                    
                    {!isSearchOpen && ( <div className="p-3 bg-white border-t border-gray-100 flex items-end gap-2 flex-shrink-0 z-10 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]"> <div className="flex-1 bg-gray-100 rounded-3xl flex items-center px-4 py-2 focus-within:ring-2 focus-within:ring-teal-500/20 transition-all border border-transparent focus-within:border-teal-200"> <input type="text" value={inputValue} onChange={(e) => setInputValue(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSend()} placeholder="Log interaction..." className="flex-1 bg-transparent border-none outline-none text-gray-800 placeholder-gray-500 max-h-32 overflow-y-auto" /> </div> <button onClick={inputValue ? handleSend : undefined} className="w-12 h-12 rounded-full flex items-center justify-center shadow-lg transition-all transform hover:scale-105 active:scale-95 bg-teal-600 text-white hover:bg-teal-700"><PaperAirplaneIcon className="w-5 h-5 translate-x-0.5 translate-y-0.5" /></button> </div> )}
                    <BottomTabSwitcher /> 
                </>
            );
        } else if (activeTab === 'Tasks') {
            return (
                <> 
                    <div className="flex-1 overflow-y-auto p-4 space-y-4 relative bg-gray-50"> 
                        {activeTasks.length === 0 && completedTasks.length === 0 ? ( <div className="flex flex-col items-center justify-center h-full text-gray-500"><div className="bg-white p-6 rounded-full shadow-sm mb-4"><TagIcon className="w-12 h-12 text-gray-300" /></div><p className="text-lg font-medium">No tasks yet</p><p className="text-sm mt-1">Tasks assigned to {devotee.name} will appear here.</p></div> ) : ( <div className="space-y-3"> {activeTasks.map((task) => ( <div key={task.id} className="group flex flex-col bg-white p-3 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-all"> <div className="flex items-center justify-between"> <div className="flex items-center flex-1"><button onClick={() => handleToggleAttempt(task)} className="w-6 h-6 rounded-full border-2 border-gray-300 hover:border-teal-500 flex items-center justify-center transition-colors flex-shrink-0"></button><span className="ml-3 text-sm text-gray-800 font-medium">{task.text}</span></div> <button onClick={() => startEditingTask(task)} className="p-1.5 text-gray-400 hover:text-teal-600 hover:bg-gray-100 rounded-full transition-colors ml-2"><PencilIcon className="w-4 h-4" /></button> </div> {task.dueDate && <div className="ml-9 mt-1 flex items-center"><CalendarIcon className="w-3 h-3 mr-1 text-orange-500" /><span className="text-xs text-orange-600 font-medium">{formatDisplayDate(task.dueDate)}</span></div>} </div> ))} </div> )} {completedTasks.length > 0 && ( <div className="pt-2"> <div className="flex items-center justify-between mb-2 select-none"><button onClick={() => setShowCompletedTasks(!showCompletedTasks)} className="flex items-center text-gray-500 text-sm font-medium hover:text-gray-700 transition-colors"><span>Completed ({completedTasks.length})</span><ChevronRightIcon className={`w-4 h-4 ml-1 transition-transform duration-200 ${showCompletedTasks ? 'rotate-90' : ''}`} /></button>{showCompletedTasks && <button onClick={() => setDeleteConfirmation({ type: 'all' })} className="text-xs text-red-500 font-medium hover:text-red-700 px-2 py-1 rounded hover:bg-red-50 transition-colors">Clear All</button>}</div> <div className={`space-y-2 overflow-hidden transition-all duration-300 ${showCompletedTasks ? 'max-h-[1000px] opacity-100' : 'max-h-0 opacity-0'}`}> {completedTasks.map((task) => ( <div key={task.id} className="group flex flex-col bg-gray-50/50 p-3 rounded-xl border border-gray-100 opacity-70 hover:opacity-100 transition-all"> <div className="flex items-center justify-between"> <div className="flex items-center flex-1"><button onClick={() => handleToggleAttempt(task)} className="w-6 h-6 rounded-full border-2 bg-teal-500 border-teal-500 flex items-center justify-center transition-colors flex-shrink-0"><svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg></button><span className="ml-3 text-sm text-gray-500 line-through">{task.text}</span></div> <button onClick={(e) => { e.stopPropagation(); setDeleteConfirmation({ type: 'single', id: task.id }); }} className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors ml-2"><TrashIcon className="w-4 h-4" /></button> </div> {task.dueDate && <div className="ml-9 mt-1 flex items-center"><CalendarIcon className="w-3 h-3 mr-1 text-gray-300" /><span className="text-xs text-gray-400">{formatDisplayDate(task.dueDate)}</span></div>} </div> ))} </div> </div> )} 
                        <div ref={tasksEndRef} /> 
                    </div> 
                    
                    <div className="p-3 bg-white border-t border-gray-100 flex flex-col gap-2 flex-shrink-0 z-10 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]"> 
                        {(taskDueDate || editingTaskId) && ( <div className="flex items-center self-start gap-2 animate-fade-in"> {taskDueDate && <div className="flex items-center bg-teal-50 border border-teal-100 text-teal-700 px-3 py-1 rounded-full text-xs"><CalendarIcon className="w-3 h-3 mr-1.5" /><span>{formatDisplayDate(taskDueDate)}</span><button onClick={() => setTaskDueDate("")} className="ml-2 p-0.5 hover:bg-teal-100 rounded-full transition-colors"><CloseIcon className="w-3 h-3" /></button></div>} {editingTaskId && <div className="flex items-center bg-blue-50 border border-blue-100 text-blue-700 px-3 py-1 rounded-full text-xs"><span className="font-semibold mr-1">Editing Mode</span><button onClick={cancelEditTask} className="ml-1 p-0.5 hover:bg-blue-100 rounded-full transition-colors"><CloseIcon className="w-3 h-3" /></button></div>} </div> )} 
                        <div className="flex items-center gap-2 w-full"> <div className={`flex-1 rounded-3xl flex items-center px-4 py-2 focus-within:ring-2 focus-within:ring-teal-500/20 transition-all border ${editingTaskId ? 'bg-blue-50/50 border-blue-200 focus-within:border-blue-300' : 'bg-gray-100 border-transparent focus-within:border-teal-200'}`}> <input ref={taskInputRef} type="text" value={taskInputValue} onChange={(e) => setTaskInputValue(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleTaskSubmit()} placeholder={editingTaskId ? "Edit task details..." : "Add a task"} className="flex-1 bg-transparent border-none outline-none text-gray-800 placeholder-gray-500" /> </div> <div className="relative w-12 h-12"><button className={`w-full h-full rounded-full flex items-center justify-center border transition-all shadow-sm ${taskDueDate ? 'bg-teal-50 border-teal-200 text-teal-600' : 'bg-white border-gray-200 text-gray-500 hover:text-teal-600 hover:border-teal-200 hover:bg-teal-50'}`}><CalendarIcon className="w-6 h-6" /></button><input type="datetime-local" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20" value={taskDueDate} onChange={(e) => setTaskDueDate(e.target.value)} style={{ display: 'block' }}/></div> <button onClick={taskInputValue ? handleTaskSubmit : undefined} className={`w-12 h-12 rounded-full flex items-center justify-center shadow-lg transition-all transform hover:scale-105 active:scale-95 text-white ${editingTaskId ? 'bg-blue-600 hover:bg-blue-700' : 'bg-teal-600 hover:bg-teal-700'}`}>{editingTaskId ? <CheckIcon className="w-6 h-6" /> : <PaperAirplaneIcon className="w-5 h-5 translate-x-0.5 translate-y-0.5" />}</button> </div> 
                    </div> 
                    <BottomTabSwitcher /> 
                </>
            );
        } else if (activeTab === 'Sadhana') {
            const groupedSections = getGroupedSyllabus(sadhanaSubTab === 'Reading' ? 'reading' : 'hearing');
            const progress = calculateProgress(sadhanaSubTab === 'Reading' ? 'reading' : 'hearing');

            return (
                <>
                    <div className="flex-1 bg-gray-50 flex flex-col relative overflow-hidden">
                        {/* Top Sub-tabs */}
                        <div className="flex flex-col items-center justify-center p-3 pb-0 bg-white border-b border-gray-100 flex-shrink-0 z-10 shadow-sm">
                            <div className="flex bg-gray-100 p-1 rounded-xl w-full max-w-sm mb-3">
                                {['Reading', 'Hearing', 'Quiz'].map((tab) => (
                                    <button key={tab} onClick={() => setSadhanaSubTab(tab as any)} className={`flex-1 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wide transition-all duration-300 ${sadhanaSubTab === tab ? 'bg-white text-teal-700 shadow-sm scale-100' : 'text-gray-500 hover:text-gray-700'}`}>
                                        {tab}
                                    </button>
                                ))}
                            </div>
                            
                            {/* Progress Bar (Only for Reading and Hearing) */}
                            {sadhanaSubTab !== 'Quiz' && (
                                <div className="w-full max-w-md px-2 pb-3">
                                    <div className="flex justify-between text-xs font-semibold text-gray-500 mb-1">
                                        <span>Progress</span>
                                        <span>{progress}%</span>
                                    </div>
                                    <div className="h-2 w-full bg-gray-200 rounded-full overflow-hidden">
                                        <div className="h-full bg-gradient-to-r from-teal-400 to-teal-600 transition-all duration-500 ease-out" style={{ width: `${progress}%` }}></div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Content Area */}
                        <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                            {sadhanaSubTab === 'Quiz' ? (
                                <div className="flex flex-col items-center justify-center h-full text-gray-400 animate-fade-in">
                                    <p className="text-sm font-medium">Coming Soon</p>
                                </div>
                            ) : (
                                <div className="space-y-6 pb-4">
                                    {groupedSections.length === 0 ? (
                                        <div className="flex flex-col items-center justify-center h-40 text-gray-400">
                                            <p className="text-sm">No items assigned yet.</p>
                                        </div>
                                    ) : (
                                        groupedSections.map(([groupName, items]) => (
                                            <div key={groupName} className="animate-fade-in">
                                                <div className="flex items-center gap-2 mb-2 px-1">
                                                    {groupName === 'All' ? <FolderIcon className="w-4 h-4 text-teal-600" /> : <TagIcon className="w-4 h-4 text-blue-500" />}
                                                    <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider">{groupName}</h3>
                                                </div>
                                                <div className="space-y-3">
                                                    {items.map((item: any) => {
                                                        const isDone = userProgress?.[sadhanaSubTab === 'Reading' ? 'reading' : 'hearing']?.[item.id];
                                                        return (
                                                            <div key={item.id} className={`bg-white p-3 rounded-xl border transition-all flex items-center justify-between shadow-sm hover:shadow-md ${isDone ? 'border-teal-200 bg-teal-50/20' : 'border-gray-100'}`}>
                                                                <div className="flex items-center flex-1 min-w-0 mr-3">
                                                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold mr-3 flex-shrink-0 ${isDone ? 'bg-teal-100 text-teal-700' : 'bg-gray-100 text-gray-500'}`}>
                                                                        {item.sequence}
                                                                    </div>
                                                                    <div className="min-w-0">
                                                                        <h4 className={`text-sm font-semibold truncate transition-colors ${isDone ? 'text-gray-500 line-through' : 'text-gray-800'}`}>{item.title}</h4>
                                                                    </div>
                                                                </div>
                                                                
                                                                <div className="flex items-center gap-2">
                                                                    {sadhanaSubTab === 'Hearing' && item.link && (
                                                                        <button 
                                                                            onClick={() => copyLink(item.link, item.id)} 
                                                                            className={`p-2 rounded-full transition-colors ${copiedId === item.id ? 'bg-green-100 text-green-600' : 'bg-gray-50 text-gray-400 hover:bg-gray-100'}`}
                                                                        >
                                                                            {copiedId === item.id ? <CheckIcon className="w-4 h-4" /> : <LinkIcon className="w-4 h-4" />}
                                                                        </button>
                                                                    )}
                                                                    
                                                                    <button 
                                                                        onClick={() => toggleSadhanaItem(sadhanaSubTab === 'Reading' ? 'reading' : 'hearing', item.id, isDone)}
                                                                        className={`w-10 h-10 rounded-full border-2 flex items-center justify-center transition-all ${isDone ? 'bg-teal-500 border-teal-500 text-white' : 'border-gray-300 text-transparent hover:border-teal-400'}`}
                                                                    >
                                                                        <CheckIcon className="w-5 h-5" />
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                    <BottomTabSwitcher />
                </>
            );
        }
    }

    return (
        <div className="flex flex-col h-full bg-gray-50 absolute inset-0 z-50 slide-in">
            <style>{`@keyframes slideIn { from { transform: translateX(100%); } to { transform: translateX(0); } } .slide-in { animation: slideIn 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards; }`}</style>
            {showProfileDetails && <DevoteeDetailsScreen devotee={devotee} onBack={() => setShowProfileDetails(false)} onUpdateDevotee={onUpdateDevotee} />}
            {showClearChatConfirm && ( <div className="fixed inset-0 z-[60] flex items-center justify-center p-4"> <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowClearChatConfirm(false)}></div> <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-xs p-6 flex flex-col items-center text-center animate-fade-in"> <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mb-4 text-red-600"><TrashIcon className="w-6 h-6" /></div> <h3 className="text-lg font-bold text-gray-900">Clear Chat History?</h3> <p className="text-sm text-gray-500 mt-2 mb-6">This will delete all messages. Cannot be undone.</p> <div className="flex gap-3 w-full"><button onClick={() => setShowClearChatConfirm(false)} className="flex-1 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-semibold hover:bg-gray-50">Cancel</button><button onClick={clearChatHistory} className="flex-1 py-2.5 rounded-xl bg-red-600 text-white font-semibold hover:bg-red-700 shadow-lg shadow-red-200">Clear All</button></div> </div> </div> )}
            {taskToComplete !== null && ( <div className="fixed inset-0 z-[60] flex items-center justify-center p-4"> <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setTaskToComplete(null)}></div> <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-xs p-6 flex flex-col items-center text-center animate-fade-in"> <div className="w-12 h-12 bg-teal-100 rounded-full flex items-center justify-center mb-4 text-teal-600"><CheckIcon className="w-6 h-6" /></div> <h3 className="text-lg font-bold text-gray-900">Mark Completed?</h3> <p className="text-sm text-gray-500 mt-2 mb-6">Mark this task as done?</p> <div className="flex gap-3 w-full"><button onClick={() => setTaskToComplete(null)} className="flex-1 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-semibold hover:bg-gray-50">Cancel</button><button onClick={confirmCompletion} className="flex-1 py-2.5 rounded-xl bg-teal-600 text-white font-semibold hover:bg-teal-700 shadow-lg shadow-teal-200">Confirm</button></div> </div> </div> )}
            {deleteConfirmation !== null && ( <div className="fixed inset-0 z-[60] flex items-center justify-center p-4"> <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setDeleteConfirmation(null)}></div> <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-xs p-6 flex flex-col items-center text-center animate-fade-in"> <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mb-4 text-red-600"><TrashIcon className="w-6 h-6" /></div> <h3 className="text-lg font-bold text-gray-900">{deleteConfirmation.type === 'all' ? 'Clear Completed?' : 'Delete Task?'}</h3> <p className="text-sm text-gray-500 mt-2 mb-6">{deleteConfirmation.type === 'all' ? 'Removes all completed tasks.' : 'Delete this task?'}</p> <div className="flex gap-3 w-full"><button onClick={() => setDeleteConfirmation(null)} className="flex-1 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-semibold hover:bg-gray-50">Cancel</button><button onClick={confirmDelete} className="flex-1 py-2.5 rounded-xl bg-red-600 text-white font-semibold hover:bg-red-700 shadow-lg shadow-red-200">{deleteConfirmation.type === 'all' ? 'Clear All' : 'Delete'}</button></div> </div> </div> )}
            <div className={`flex items-center px-4 h-[65px] bg-white border-b border-gray-200 shadow-sm flex-shrink-0 z-10 transition-colors ${!isSearchOpen ? 'cursor-pointer hover:bg-gray-50' : ''}`} onClick={() => !isSearchOpen && setShowProfileDetails(true)}>
                {isSearchOpen ? ( <div className="flex items-center w-full animate-fade-in" onClick={(e) => e.stopPropagation()}> <button onClick={() => { setIsSearchOpen(false); setSearchQuery(""); }} className="p-2 -ml-2 rounded-full hover:bg-gray-100 text-gray-600 transition-colors mr-2"><ArrowLeftIcon className="w-6 h-6" /></button> <input ref={searchInputRef} type="text" placeholder="Search logs..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="flex-1 bg-gray-100 border-none rounded-full px-4 py-2 outline-none text-gray-800 placeholder-gray-500" /> <button onClick={() => { setIsSearchOpen(false); setSearchQuery(""); }} className="ml-2 p-2 rounded-full hover:bg-gray-100 text-gray-500 transition-colors"><CloseIcon className="w-6 h-6" /></button> </div> ) : ( <> <button onClick={(e) => { e.stopPropagation(); onBack(); }} className="p-2 -ml-2 rounded-full hover:bg-gray-100 text-gray-600 transition-colors"><ArrowLeftIcon className="w-6 h-6" /></button> <div className="ml-2 flex items-center space-x-3 flex-1 overflow-hidden"> {devotee.avatarUrl ? <img src={devotee.avatarUrl} alt={devotee.name} className="w-10 h-10 rounded-full object-cover ring-2 ring-teal-50" /> : <div className="w-10 h-10 rounded-full bg-teal-100 flex items-center justify-center text-teal-700 font-bold text-lg">{devotee.avatarInitial}</div>} <div className="flex flex-col"><h3 className="font-bold text-gray-900 text-base truncate leading-tight">{getDisplayName(devotee)}</h3><p className="text-xs text-teal-600 font-medium truncate">{lastSeenText}</p></div> </div> <div className="flex items-center space-x-1 text-teal-600"> {activeTab === 'FollowUp' && <button onClick={(e) => { e.stopPropagation(); setIsSearchOpen(true); }} className="p-2 rounded-full hover:bg-teal-50 transition-colors"><SearchIcon className="w-6 h-6" /></button>} <button onClick={(e) => e.stopPropagation()} className="p-2 rounded-full hover:bg-teal-50 transition-colors"><WhatsAppIcon className="w-6 h-6" /></button> <button onClick={(e) => e.stopPropagation()} className="p-2 rounded-full hover:bg-teal-50 transition-colors"><PhoneIcon className="w-5 h-5" /></button> <button onClick={(e) => e.stopPropagation()} className="p-2 rounded-full hover:bg-teal-50 transition-colors"><MessageTextIcon className="w-6 h-6" /></button> </div> </> )}
            </div>
            {renderContent()}
        </div>
    );
};