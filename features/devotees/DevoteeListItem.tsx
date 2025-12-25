import React, { useRef } from 'react';
import { Devotee } from '../../types';
import { CheckCircleIcon, TagIcon, PinIcon, SparklesIcon } from '../../components/icons';
import { getDisplayName } from '../../utils/devotee';

export const DevoteeListItem: React.FC<{ devotee: Devotee; isSelected: boolean; onItemClick: (d: Devotee) => void; onLongPress: (id: string) => void; onAvatarClick: (d: Devotee) => void; }> = ({ devotee, isSelected, onItemClick, onLongPress, onAvatarClick }) => {
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const handleTouchStart = () => { timerRef.current = setTimeout(() => { onLongPress(devotee.id); if (navigator.vibrate) navigator.vibrate(50); }, 500); }
    const handleTouchEnd = () => { if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null; } }
    const formatLastTime = (isoString?: string) => { if (!isoString) return ""; const date = new Date(isoString); const now = new Date(); const diffMs = now.getTime() - date.getTime(); const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24)); if (diffDays === 0) return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); else if (diffDays === 1) return "Yesterday"; else return date.toLocaleDateString([], { day: 'numeric', month: 'short' }); };
    
    // Multi-label rendering logic
    const renderLabels = () => {
        if (!devotee.labels) return null;
        const labelList = Object.entries(devotee.labels) as [string, { name: string, color: string }][];
        if (labelList.length === 0) return null;

        return (
            <div className="flex flex-wrap gap-1 justify-end">
                {labelList.slice(0, 2).map(([id, label]) => (
                    <span 
                        key={id} 
                        style={{ backgroundColor: `${label.color}18`, color: label.color, borderColor: `${label.color}30` }}
                        className="text-[8px] font-extrabold px-1.5 py-0.5 rounded-md uppercase tracking-wider border whitespace-nowrap leading-none"
                    >
                        {label.name}
                    </span>
                ))}
                {labelList.length > 2 && (
                    <span className="text-[8px] font-bold px-1 py-0.5 rounded-md bg-gray-100 text-gray-500 border border-gray-200 leading-none">
                        +{labelList.length - 2}
                    </span>
                )}
            </div>
        );
    };

    return (
        <li onClick={() => onItemClick(devotee)} onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd} onContextMenu={(e) => { e.preventDefault(); onLongPress(devotee.id); }} className={`relative flex items-center p-4 cursor-pointer transition-all duration-300 ${isSelected ? 'bg-teal-50/30 border-2 border-teal-500 rounded-xl my-1 shadow-sm mx-2' : 'bg-white border-b border-gray-100 border-x-0 border-t-0 hover:bg-gray-50'}`}>
             <div className={`flex-shrink-0 overflow-hidden transition-all duration-300 ease-out ${isSelected ? 'w-8 mr-3 opacity-100' : 'w-0 mr-0 opacity-0'}`}><CheckCircleIcon className="w-6 h-6 text-teal-500" /></div>
            <div className="relative flex-shrink-0" onClick={(e) => { e.stopPropagation(); onAvatarClick(devotee); }}><div className={`w-12 h-12 rounded-full transition-all duration-300 ${isSelected ? 'scale-95' : 'scale-100'}`}>{devotee.avatarUrl ? <img src={devotee.avatarUrl} alt={devotee.name} className="w-full h-full rounded-full object-cover" /> : <div className={`w-full h-full rounded-full flex items-center justify-center transition-colors ${isSelected ? 'bg-teal-100' : 'bg-gray-200'}`}><span className={`text-xl font-bold ${isSelected ? 'text-teal-700' : 'text-gray-600'}`}>{devotee.avatarInitial}</span></div>}</div></div>
            <div className="ml-4 flex-grow min-w-0 pr-2">
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                        <p className={`font-bold text-lg truncate transition-colors duration-300 ${isSelected ? 'text-teal-900' : 'text-gray-900'}`}>{getDisplayName(devotee)}</p>
                        {devotee.isFacilitator && (
                            <span className="shrink-0 flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100 text-[8px] font-black uppercase tracking-tighter shadow-sm">
                                <SparklesIcon className="w-2.5 h-2.5" />
                                Facilitator
                            </span>
                        )}
                    </div>
                    <div className="flex flex-col items-end flex-shrink-0 space-y-1">
                        {devotee.lastInteractionTime && <span className={`text-[10px] whitespace-nowrap ${isSelected ? 'text-teal-600' : 'text-gray-400'}`}>{formatLastTime(devotee.lastInteractionTime)}</span>}
                        {devotee.pinned && <PinIcon className={`w-3.5 h-3.5 transform -rotate-45 transition-colors duration-300 ${isSelected ? 'text-teal-600' : 'text-gray-400'}`} />}
                    </div>
                </div>
                <div className="flex items-end justify-between mt-1 min-h-[1.5rem]">
                    <p className={`text-sm truncate flex-1 transition-colors duration-300 ${isSelected ? 'text-teal-700/70' : 'text-gray-500'}`}>{devotee.lastMessage || devotee.interaction || "No interactions yet."}</p>
                    <div className="ml-2 shrink-0">
                        {renderLabels()}
                    </div>
                </div>
            </div>
        </li>
    );
};