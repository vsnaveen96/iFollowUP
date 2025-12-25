import React from 'react';
import { Task } from '../../types';
import { ClockIcon, CloseIcon } from '../../components/icons';

export const NotificationPanel: React.FC<{ tasks: Task[], onClose: () => void, onOpenTasks: () => void }> = ({ tasks, onClose, onOpenTasks }) => {
    const today = new Date(); today.setHours(0,0,0,0);
    const overdueTasks = tasks.filter(t => !t.completed && t.dueDate && new Date(t.dueDate) < today).sort((a,b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime());
    const todayTasks = tasks.filter(t => { if(t.completed || !t.dueDate) return false; const d = new Date(t.dueDate); return d.getDate() === today.getDate() && d.getMonth() === today.getMonth() && d.getFullYear() === today.getFullYear(); }).sort((a,b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime());
    const hasNotifications = overdueTasks.length > 0 || todayTasks.length > 0;

    return (
        <>
            <div className="fixed inset-0 z-[40]" onClick={onClose}></div>
            <div className="absolute top-16 right-16 z-[50] bg-white rounded-2xl shadow-xl border border-gray-100 w-80 max-h-[80vh] overflow-hidden flex flex-col animate-fade-in origin-top-right">
                <div className="px-4 py-3 bg-gray-50 border-b border-gray-100 flex justify-between items-center"><h3 className="font-bold text-gray-800">Notifications</h3><button onClick={onClose}><CloseIcon className="w-5 h-5 text-gray-400 hover:text-gray-600"/></button></div>
                <div className="overflow-y-auto custom-scrollbar flex-1 p-2 space-y-1">
                    {!hasNotifications ? <div className="flex flex-col items-center justify-center h-32 text-gray-400 text-sm"><ClockIcon className="w-8 h-8 mb-2 opacity-20" /><p>No new notifications</p></div> : (
                        <>
                            {overdueTasks.length > 0 && (
                                <div className="space-y-1 mb-2">
                                    <p className="px-2 text-xs font-bold text-red-500 uppercase tracking-wide mt-1">Overdue ({overdueTasks.length})</p>
                                    {overdueTasks.map(t => ( <button key={t.id} onClick={() => { onOpenTasks(); onClose(); }} className="w-full text-left p-3 rounded-xl bg-red-50 hover:bg-red-100 transition-colors group"><div className="flex justify-between items-start"><p className="text-sm font-semibold text-gray-800 line-clamp-1 group-hover:text-red-700">{t.text}</p><span className="text-[10px] font-bold text-red-600 bg-white px-1.5 py-0.5 rounded border border-red-200 whitespace-nowrap">{new Date(t.dueDate!).toLocaleDateString([],{month:'short', day:'numeric'})}</span></div></button> ))}
                                </div>
                            )}
                            {todayTasks.length > 0 && (
                                <div className="space-y-1">
                                    <p className="px-2 text-xs font-bold text-teal-600 uppercase tracking-wide mt-1">Today ({todayTasks.length})</p>
                                    {todayTasks.map(t => ( <button key={t.id} onClick={() => { onOpenTasks(); onClose(); }} className="w-full text-left p-3 rounded-xl bg-teal-50 hover:bg-teal-100 transition-colors group"><div className="flex justify-between items-start"><p className="text-sm font-semibold text-gray-800 line-clamp-1 group-hover:text-teal-700">{t.text}</p><span className="text-[10px] font-bold text-teal-600 bg-white px-1.5 py-0.5 rounded border border-teal-200 whitespace-nowrap">{new Date(t.dueDate!).toLocaleTimeString([],{hour:'2-digit', minute:'2-digit'})}</span></div></button> ))}
                                </div>
                            )}
                        </>
                    )}
                </div>
                <div className="p-2 border-t border-gray-100 bg-gray-50"><button onClick={() => { onOpenTasks(); onClose(); }} className="w-full py-2 text-sm font-bold text-teal-600 hover:bg-white rounded-lg transition-colors shadow-sm">View All Tasks</button></div>
            </div>
        </>
    );
};