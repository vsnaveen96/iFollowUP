import React from 'react';
import { Devotee } from '../../types';
import { PencilIcon, MessageTextIcon, PhoneIcon, WhatsAppIcon, InformationCircleIcon } from '../../components/icons';
import { getDisplayName } from '../../utils/devotee';

export const ProfileQuickView: React.FC<{ devotee: Devotee; onClose: () => void; onAction: (action: 'message' | 'call' | 'whatsapp' | 'info' | 'edit') => void; facilitatorName?: string }> = ({ devotee, onClose, onAction, facilitatorName }) => {
    return (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-6" onClick={onClose}>
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-fade-in"></div>
            <style>{`@keyframes scale-in { from { opacity: 0; transform: scale(0.8); } to { opacity: 1; transform: scale(1); } } .scale-in { animation: scale-in 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards; }`}</style>
            <div className="relative bg-white w-full max-w-[300px] overflow-hidden shadow-2xl scale-in" onClick={(e) => e.stopPropagation()} style={{ borderRadius: '0' }}>
                <div className="relative aspect-square w-full bg-gray-200">
                    {devotee.avatarUrl ? <img src={devotee.avatarUrl} alt={devotee.name} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center bg-teal-100"><span className="text-6xl font-bold text-teal-700">{devotee.avatarInitial}</span></div>}
                    <div className="absolute top-0 left-0 right-0 p-3 bg-gradient-to-b from-black/60 to-transparent flex flex-col justify-start items-start">
                        <div className="w-full flex justify-between items-start">
                            <h3 className="text-white text-lg font-medium drop-shadow-md truncate flex-1">{getDisplayName(devotee)}</h3>
                            <button onClick={() => onAction('edit')} className="text-white hover:text-teal-200 transition-colors p-1"><PencilIcon className="w-5 h-5 drop-shadow-md" /></button>
                        </div>
                        {facilitatorName && <p className="text-xs text-white/80 mt-1 drop-shadow-sm font-medium">Facilitated by {facilitatorName}</p>}
                    </div>
                </div>
                <div className="bg-white px-2 py-3 flex items-center justify-around"><button onClick={() => onAction('message')} className="p-3 hover:bg-teal-50 rounded-full transition-colors text-teal-600"><MessageTextIcon className="w-6 h-6" /></button><button onClick={() => onAction('call')} className="p-3 hover:bg-teal-50 rounded-full transition-colors text-teal-600"><PhoneIcon className="w-6 h-6" /></button><button onClick={() => onAction('whatsapp')} className="p-3 hover:bg-teal-50 rounded-full transition-colors text-teal-600"><WhatsAppIcon className="w-6 h-6" /></button><button onClick={() => onAction('info')} className="p-3 hover:bg-teal-50 rounded-full transition-colors text-teal-600"><InformationCircleIcon className="w-6 h-6" /></button></div>
            </div>
        </div>
    );
};