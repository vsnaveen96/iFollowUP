import React, { useState } from 'react';
import { Devotee, Task, MasterDataRequest } from '../../types';
import { db } from '../../firebase-config';
import { ref, update, remove } from 'firebase/database';
import { formatDateDDMMYYYY } from '../../utils/date';
import { getDisplayName } from '../../utils/devotee';
import { ExclamationTriangleIcon, CheckIcon, BellIcon, ChevronRightIcon, MegaphoneIcon, CloseIcon, ServerStackIcon, TrashIcon, PersonAddIcon } from '../../components/icons';

export const UpdatesTab: React.FC<{ 
    devotees: Devotee[], 
    updateCounts: any, 
    setInitialChatTab: (tab: 'FollowUp' | 'Tasks') => void, 
    setSelectedDevotee: (d: Devotee) => void, 
    userUid: string,
    isAdmin?: boolean,
    requests?: MasterDataRequest[],
    onApproveRequest?: (req: MasterDataRequest) => void
}> = ({ devotees, updateCounts, setInitialChatTab, setSelectedDevotee, userUid, isAdmin, requests = [], onApproveRequest }) => {
    const [filter, setFilter] = useState<'FollowUp' | 'Birthday' | 'Overdue' | 'Today' | 'Requests'>('Today');
    const [isProcessingId, setIsProcessingId] = useState<string | null>(null);
    const [requestToIgnore, setRequestToIgnore] = useState<MasterDataRequest | null>(null);

    const markBirthdayWished = async (devoteeId: string) => { 
        const year = new Date().getFullYear().toString(); 
        await update(ref(db, `users/${userUid}/devotees/${devoteeId}`), { 'wished-year': year }); 
    };
    
    const handleRejectRequest = (e: React.MouseEvent, req: MasterDataRequest) => {
        e.stopPropagation(); 
        setRequestToIgnore(req);
    };

    const executeRejectRequest = async () => {
        if (!requestToIgnore) return;
        const requestId = requestToIgnore.id;
        const targetReq = requestToIgnore;
        
        setIsProcessingId(requestId);
        setRequestToIgnore(null); // Close modal immediately
        
        try {
            // If it's a facilitator approval request, cleanup the user node entirely
            if (targetReq.type === 'facilitator_approval' && targetReq.facilitator_uid) {
                await remove(ref(db, `users/${targetReq.facilitator_uid}`));
            }
            // Remove the request itself
            await remove(ref(db, `master_data/requests/${requestId}`));
        } catch (error: any) {
            console.error("Rejection action FAILED:", error);
            alert(`Failed to reject request: ${error.message || "Permission Denied"}`);
        } finally {
            setIsProcessingId(null);
        }
    };

    const getFilteredItems = () => {
        if (filter === 'Requests' && isAdmin) {
            return requests.map(req => {
                const isFacilitatorApproval = req.type === 'facilitator_approval';
                return {
                    id: req.id,
                    type: 'Request',
                    reqData: req,
                    date: req.timestamp,
                    context: isFacilitatorApproval 
                        ? `Requesting Facilitator access: ${req.facilitator_email}` 
                        : `Requested ${req.requestedValue} in ${req.type.toUpperCase()}`,
                    urgency: isFacilitatorApproval ? 'high' : 'medium',
                    pillText: isFacilitatorApproval ? 'Access' : 'Option',
                    pillColor: isFacilitatorApproval ? 'bg-amber-100 text-amber-700' : 'bg-indigo-100 text-indigo-700'
                };
            }).sort((a, b) => {
                const timeA = a.date ? (typeof a.date === 'number' ? a.date : new Date(a.date).getTime()) : 0;
                const timeB = b.date ? (typeof b.date === 'number' ? b.date : new Date(b.date).getTime()) : 0;
                return timeB - timeA;
            });
        }

        const today = new Date(); today.setHours(0, 0, 0, 0);
        let items: any[] = [];
        devotees.forEach(devotee => {
            if (filter === 'FollowUp') {
                if (devotee.lastInteractionTime) {
                    const lastDate = new Date(devotee.lastInteractionTime); lastDate.setHours(0,0,0,0);
                    const diffDays = Math.ceil(Math.abs(today.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24)); 
                    if (diffDays >= 5) {
                        let urgency: 'high' | 'medium' | 'low' = 'low'; let pillColor = 'bg-yellow-100 text-yellow-700';
                        if (diffDays > 10) { urgency = 'high'; pillColor = 'bg-rose-100 text-rose-700'; } else if (diffDays > 7) { urgency = 'medium'; pillColor = 'bg-orange-100 text-orange-700'; } else { urgency = 'low'; pillColor = 'bg-yellow-100 text-yellow-700'; }
                        items.push({ id: `fu-${devotee.id}`, devotee, type: 'FollowUp', date: devotee.lastInteractionTime, context: `No contact since ${formatDateDDMMYYYY(devotee.lastInteractionTime)}`, urgency, pillText: `${diffDays} days`, pillColor });
                    }
                } else { items.push({ id: `fu-new-${devotee.id}`, devotee, type: 'FollowUp', date: new Date().toISOString(), context: `New profile - No contact yet`, urgency: 'high', pillText: 'New', pillColor: 'bg-rose-100 text-rose-700' }); }
            }
            if (devotee.birthday && filter === 'Birthday') {
                const parts = devotee.birthday.split('-');
                if (parts.length === 3) {
                    const bMonth = parseInt(parts[1], 10) - 1; const bDay = parseInt(parts[2], 10);
                    const nextBday = new Date(today.getFullYear(), bMonth, bDay); if (nextBday < today) nextBday.setFullYear(today.getFullYear() + 1);
                    const isToday = nextBday.getDate() === today.getDate() && nextBday.getMonth() === today.getMonth();
                    const diffTime = nextBday.getTime() - today.getTime(); const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); const currentYear = today.getFullYear().toString();
                    if (diffDays <= 30 && devotee['wished-year'] !== currentYear) { items.push({ id: `bday-${devotee.id}`, devotee, type: isToday ? 'BirthdayToday' : 'Birthday', date: nextBday.toISOString(), context: isToday ? "Birthday is TODAY!" : `Turns ${nextBday.getFullYear() - parseInt(parts[0], 10)} on ${formatDateDDMMYYYY(devotee.birthday)}`, pillText: isToday ? 'Today' : `${diffDays} days`, pillColor: isToday ? 'bg-rose-100 text-rose-700' : 'bg-blue-100 text-blue-700' }); }
                }
            }
            if (devotee.tasks && (filter === 'Overdue' || filter === 'Today')) {
                Object.values(devotee.tasks).forEach((task: Task) => {
                    if (!task.completed && task.dueDate) {
                        const taskDate = new Date(task.dueDate); const isSameDay = taskDate.getDate() === today.getDate() && taskDate.getMonth() === today.getMonth() && taskDate.getFullYear() === today.getFullYear(); const taskDateOnly = new Date(taskDate.getFullYear(), taskDate.getMonth(), taskDate.getDate());
                        if (filter === 'Today' && isSameDay) items.push({ id: `task-${task.id}`, devotee, type: 'Task', date: task.dueDate, context: `Task: ${task.text}`, pillText: 'Today', pillColor: 'bg-green-100 text-green-700' });
                        else if (filter === 'Overdue' && taskDateOnly < today) items.push({ id: `task-${task.id}`, devotee, type: 'Task', date: task.dueDate, context: `Overdue: ${task.text}`, urgency: 'high', pillText: `${Math.ceil((today.getTime() - taskDateOnly.getTime()) / (1000 * 60 * 60 * 24))} days`, pillColor: 'bg-red-100 text-red-700' });
                    }
                });
            }
        });
        return items.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    };
    
    const filteredItems = getFilteredItems();

    return (
        <div className="flex flex-col h-full bg-gray-50 relative overflow-hidden">
            {requestToIgnore && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setRequestToIgnore(null)}></div>
                    <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-xs p-6 flex flex-col items-center text-center animate-fade-in">
                        <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mb-4 text-red-600"><TrashIcon className="w-6 h-6" /></div>
                        <h3 className="text-lg font-bold text-gray-900">
                            {requestToIgnore.type === 'facilitator_approval' ? 'Reject Facilitator?' : 'Ignore Request?'}
                        </h3>
                        <p className="text-sm text-gray-500 mt-2 mb-6 leading-relaxed">
                            {requestToIgnore.type === 'facilitator_approval' 
                                ? "This will permanently remove the facilitator's data from the database. They will not be able to log in unless they register again."
                                : "It will be removed from the list permanently."}
                        </p>
                        <div className="flex gap-3 w-full">
                            <button onClick={() => setRequestToIgnore(null)} className="flex-1 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-semibold hover:bg-gray-50">Cancel</button>
                            <button onClick={executeRejectRequest} className="flex-1 py-2.5 rounded-xl bg-red-600 text-white font-semibold hover:bg-red-700">
                                {requestToIgnore.type === 'facilitator_approval' ? 'Reject' : 'Ignore'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className="flex-1 overflow-y-auto pb-32 pt-4 px-4 space-y-3 custom-scrollbar">
                    <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 mb-2 animate-fade-in">
                    {filter === 'FollowUp' && ( <div className="flex items-start gap-3"> <div className="p-2 bg-amber-50 text-amber-600 rounded-full shrink-0"><ExclamationTriangleIcon className="w-5 h-5"/></div> <div> <h4 className="text-sm font-bold text-gray-800">Follow-up Reminders</h4> <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">Alerts for inactive profiles.</p> </div> </div> )}
                    {filter === 'Birthday' && ( <div className="flex items-start gap-3"> <div className="p-2 bg-blue-50 text-blue-600 rounded-full shrink-0">🎂</div> <div> <h4 className="text-sm font-bold text-gray-800">Birthday Reminders</h4> <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">Upcoming (30 days). Mark "Today" as wished.</p> </div> </div> )}
                    {(filter === 'Overdue' || filter === 'Today') && ( <div className="flex items-start gap-3"> <div className="p-2 bg-teal-50 text-teal-600 rounded-full shrink-0"><CheckIcon className="w-5 h-5"/></div> <div> <h4 className="text-sm font-bold text-gray-800">Task Reminders</h4> <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{filter === 'Overdue' ? "Overdue tasks." : "Tasks due today."}</p> </div> </div> )}
                    {filter === 'Requests' && ( <div className="flex items-start gap-3"> <div className="p-2 bg-indigo-50 text-indigo-600 rounded-full shrink-0"><ServerStackIcon className="w-5 h-5"/></div> <div> <h4 className="text-sm font-bold text-gray-800">Review Board</h4> <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">Approvals for options & facilitator access.</p> </div> </div> )}
                    </div>

                    {filteredItems.length === 0 ? ( 
                        <div className="flex flex-col items-center justify-center h-64 text-gray-400">
                            <BellIcon className="w-12 h-12 mb-2 opacity-20" />
                            <p>No {filter.toLowerCase()} items found.</p>
                        </div> 
                    ) : ( 
                        filteredItems.map(item => {
                            if (item.type === 'Request') {
                                const req = item.reqData as MasterDataRequest;
                                const isBusy = isProcessingId === req.id;
                                const isAccess = req.type === 'facilitator_approval';
                                
                                return (
                                    <div key={item.id} className={`bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-col relative overflow-hidden animate-fade-in group`}>
                                        <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${isAccess ? 'bg-amber-500' : 'bg-indigo-500'} transition-all group-hover:w-2`}></div>
                                        <div className="flex items-start justify-between pl-2">
                                            <div className="flex items-center space-x-3 flex-1 min-w-0">
                                                <div className={`p-2.5 ${isAccess ? 'bg-amber-50 text-amber-600' : 'bg-indigo-50 text-indigo-600'} rounded-xl relative`}>
                                                    {isBusy ? <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div> : (isAccess ? <PersonAddIcon className="w-6 h-6" /> : <MegaphoneIcon className="w-6 h-6" />)}
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <h4 className="font-bold text-gray-800 truncate text-base">{req.requesterName}</h4>
                                                    <p className={`text-xs font-bold ${isAccess ? 'text-amber-600' : 'text-indigo-600'} uppercase tracking-tight`}>
                                                        {isAccess ? 'New Access Request' : `Requested: ${req.requestedValue}`}
                                                    </p>
                                                    <p className="text-[10px] font-medium text-gray-400 mt-0.5 truncate">
                                                        {isAccess ? `Email: ${req.facilitator_email}` : `Category: ${req.type} • ${req.reason || "No reason"}`}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className={`flex flex-col gap-2 ${isBusy ? 'opacity-50' : ''}`}>
                                                <button onClick={(e) => { e.stopPropagation(); onApproveRequest?.(req); }} disabled={isBusy} className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl hover:bg-emerald-600 hover:text-white transition-all shadow-sm active:scale-90 disabled:opacity-50"><CheckIcon className="w-5 h-5" /></button>
                                                <button onClick={(e) => handleRejectRequest(e, req)} disabled={isBusy} className="p-2.5 bg-rose-50 text-rose-600 rounded-xl hover:bg-rose-600 hover:text-white transition-all shadow-sm active:scale-90 disabled:opacity-50"><CloseIcon className="w-5 h-5" /></button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            }

                            return (
                                <div key={item.id} onClick={(e) => { if ((e.target as HTMLElement).closest('.check-btn')) return; if (item.type === 'Task') { setInitialChatTab('Tasks'); } else { setInitialChatTab('FollowUp'); } setSelectedDevotee(item.devotee); }} className={`bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between cursor-pointer hover:shadow-md transition-all relative overflow-hidden`}> 
                                    {item.urgency === 'high' && <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-rose-500"></div>} 
                                    {item.urgency === 'medium' && <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-orange-500"></div>} 
                                    {item.urgency === 'low' && <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-yellow-400"></div>} 
                                    {(!item.urgency && item.type === 'Task') && <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-teal-500"></div>} 
                                    <div className={`flex items-center space-x-3 ${item.urgency ? 'pl-2' : ''} flex-1 min-w-0`}> 
                                        <div className="relative shrink-0">{item.devotee.avatarUrl ? <img src={item.devotee.avatarUrl} alt={item.devotee.name} className="w-12 h-12 rounded-full object-cover ring-2 ring-gray-50" /> : <div className="w-12 h-12 rounded-full bg-teal-50 flex items-center justify-center text-teal-700 font-bold text-sm ring-2 ring-gray-50">{item.devotee.avatarInitial}</div>}</div> 
                                        <div className="min-w-0 flex-1"><h4 className="font-bold text-gray-800 truncate text-base">{getDisplayName(item.devotee)}</h4><p className="text-xs font-medium truncate text-gray-500">{item.context}</p></div> 
                                    </div> 
                                    <div className="flex flex-col items-end justify-center ml-3 shrink-0 gap-2"> 
                                        {item.pillText && <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide whitespace-nowrap ${item.pillColor}`}>{item.pillText}</span>} 
                                        {item.type === 'BirthdayToday' ? <button className="check-btn p-1.5 rounded-full border-2 border-teal-500 text-teal-500 hover:bg-teal-500 hover:text-white transition-colors" onClick={(e) => { e.stopPropagation(); markBirthdayWished(item.devotee.id); }} title="Mark as Wished"><CheckIcon className="w-4 h-4" /></button> : <ChevronRightIcon className="w-4 h-4 text-gray-300" />} 
                                    </div> 
                                </div> 
                            )
                        })
                    )}
            </div>
            
            <div className="absolute bottom-24 left-0 right-0 flex justify-center z-20 pointer-events-none"> 
                <div className="bg-white/90 backdrop-blur-md p-1.5 rounded-full flex shadow-xl border border-white/50 pointer-events-auto overflow-x-auto max-w-[90vw] custom-scrollbar"> 
                    {['FollowUp', 'Birthday', 'Overdue', 'Today', ...(isAdmin ? ['Requests'] : [])].map(tab => { 
                        const count = tab === 'FollowUp' ? updateCounts.followUp : tab === 'Birthday' ? updateCounts.birthday : tab === 'Overdue' ? updateCounts.overdue : tab === 'Today' ? updateCounts.today : (isAdmin ? updateCounts.requests : 0); 
                        return ( 
                            <button key={tab} onClick={() => setFilter(tab as any)} className={`flex items-center space-x-2 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wide transition-all duration-300 whitespace-nowrap ${filter === tab ? 'bg-teal-600 text-white shadow-md' : 'text-gray-500 hover:text-gray-800 hover:bg-gray-100'}`}>
                                <span>{tab}</span>
                                {count > 0 && <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${filter === tab ? 'bg-white/20 text-white' : 'bg-rose-600 text-white'}`}>{count}</span>}
                            </button> 
                        ); 
                    })} 
                </div> 
            </div>
        </div>
    );
};