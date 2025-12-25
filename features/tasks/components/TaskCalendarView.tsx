import React from 'react';
import { ChevronRightIcon } from '../../../components/icons';
import { toLocalYMD } from '../../../utils/date';
import { Task } from '../../../types';

interface TaskCalendarViewProps {
    currentMonth: Date;
    selectedDate: Date;
    tasks: Task[];
    activeFilterCategory: string | null;
    activeFilterRecurrence: string | null;
    onNextMonth: () => void;
    onPrevMonth: () => void;
    onSelectDate: (d: Date) => void;
}

export const TaskCalendarView: React.FC<TaskCalendarViewProps> = ({ 
    currentMonth, selectedDate, tasks, activeFilterCategory, activeFilterRecurrence,
    onNextMonth, onPrevMonth, onSelectDate 
}) => {
    const getDaysInMonth = (date: Date) => { 
        const year = date.getFullYear(); 
        const month = date.getMonth(); 
        const days = new Date(year, month + 1, 0).getDate(); 
        return Array.from({ length: days }, (_, i) => new Date(year, month, i + 1)); 
    };

    const getCalendarGrid = () => { 
        const year = currentMonth.getFullYear(); 
        const month = currentMonth.getMonth(); 
        const firstDay = new Date(year, month, 1).getDay(); 
        const daysInMonth = getDaysInMonth(currentMonth); 
        const slots = []; 
        for (let i = 0; i < firstDay; i++) slots.push(null); 
        daysInMonth.forEach(d => slots.push(d)); 
        return slots; 
    };

    const hasTasksOnDate = (date: Date) => { 
        const dateStr = toLocalYMD(date);
        const dayTasks = tasks.filter(t => t.dueDate && toLocalYMD(new Date(t.dueDate)) === dateStr);
        const now = new Date();
        
        const activeMatches = dayTasks.some(t => 
            !t.completed && 
            new Date(t.dueDate!) >= now && 
            (!activeFilterCategory || t.category === activeFilterCategory) && 
            (!activeFilterRecurrence || (activeFilterRecurrence === 'None' ? !t.recurrence : t.recurrence === activeFilterRecurrence))
        );

        const overdueMatches = dayTasks.some(t => 
            !t.completed && 
            new Date(t.dueDate!) < now && 
            (!activeFilterCategory || t.category === activeFilterCategory) && 
            (!activeFilterRecurrence || (activeFilterRecurrence === 'None' ? !t.recurrence : t.recurrence === activeFilterRecurrence))
        );
        
        return { hasTasks: activeMatches, hasOverdue: overdueMatches }; 
    };

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 mb-2 animate-fade-in flex-shrink-0"> 
            <div className="flex items-center justify-between mb-4"> 
                <button onClick={onPrevMonth} className="p-1 hover:bg-gray-100 rounded-full text-gray-600"><ChevronRightIcon className="w-5 h-5 rotate-180" /></button> 
                <h2 className="text-lg font-bold text-gray-800">{currentMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}</h2> 
                <button onClick={onNextMonth} className="p-1 hover:bg-gray-100 rounded-full text-gray-600"><ChevronRightIcon className="w-5 h-5" /></button> 
            </div> 
            <div className="grid grid-cols-7 gap-1 text-center mb-2"> {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => <span key={d} className="text-xs font-bold text-gray-400 uppercase">{d}</span>)} </div> 
            <div className="grid grid-cols-7 gap-1"> 
                {getCalendarGrid().map((date, idx) => { 
                    if (!date) return <div key={idx} className="h-10"></div>; 
                    const isSelected = date.getDate() === selectedDate.getDate() && date.getMonth() === selectedDate.getMonth() && date.getFullYear() === selectedDate.getFullYear(); 
                    const isToday = date.getDate() === new Date().getDate() && date.getMonth() === new Date().getMonth() && date.getFullYear() === new Date().getFullYear(); 
                    const { hasTasks, hasOverdue } = hasTasksOnDate(date); 
                    return ( 
                        <button key={idx} onClick={() => onSelectDate(date)} className={`h-10 rounded-xl flex flex-col items-center justify-center relative transition-all ${isSelected ? 'bg-teal-600 text-white shadow-md' : 'hover:bg-gray-50 text-gray-700'} ${isToday && !isSelected ? 'bg-teal-50 text-teal-700 font-bold' : ''}`}> 
                            <span className="text-sm z-10">{date.getDate()}</span> 
                            <div className="flex gap-0.5 mt-0.5"> 
                                {hasTasks && <div className={`w-1 h-1 rounded-full ${isSelected ? 'bg-white' : 'bg-teal-400'}`}></div>} 
                                {hasOverdue && <div className={`w-1 h-1 rounded-full ${isSelected ? 'bg-white' : 'bg-rose-500'}`}></div>} 
                            </div> 
                        </button> 
                    ); 
                })} 
            </div> 
        </div>
    );
};
