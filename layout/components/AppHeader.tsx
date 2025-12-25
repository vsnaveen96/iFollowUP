import React from 'react';
import { User } from 'firebase/auth';
import { CloseIcon, CheckCircleIcon, PinIcon, BellIcon, UserIcon, TagIcon } from '../../components/icons';

interface AppHeaderProps {
    activeMainTab: string;
    isSelectionMode: boolean;
    selectedCount: number;
    user: User;
    userProfile: any;
    personalTaskCount: number;
    onClearSelection: () => void;
    onSelectAll: () => void;
    onPinSelected: () => void;
    onLabelClick: () => void;
    onNotificationClick: () => void;
    onProfileMenuClick: () => void;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
    activeMainTab,
    isSelectionMode,
    selectedCount,
    user,
    userProfile,
    personalTaskCount,
    onClearSelection,
    onSelectAll,
    onPinSelected,
    onLabelClick,
    onNotificationClick,
    onProfileMenuClick
}) => {
    return (
        <header className={`flex-shrink-0 flex justify-between items-center px-4 h-[65px] border-b transition-colors duration-300 ${isSelectionMode ? 'bg-teal-50' : 'bg-white'}`}>
            {isSelectionMode ? (
                <>
                    <div className="flex items-center space-x-4 animate-fade-in">
                        <button onClick={onClearSelection} className="p-2 rounded-full hover:bg-teal-100 text-gray-600 transition-colors"><CloseIcon className="w-6 h-6" /></button>
                        <span className="font-bold text-lg text-teal-800">{selectedCount} Selected</span>
                    </div>
                    <div className="flex items-center space-x-2 animate-fade-in">
                        <button onClick={onSelectAll} className="p-2 rounded-full hover:bg-teal-100 text-teal-700 transition-colors" title="Select All"><CheckCircleIcon className="w-6 h-6" /></button>
                        <button onClick={onLabelClick} className="p-2 rounded-full hover:bg-teal-100 text-teal-700 transition-colors" title="Assign Label"><TagIcon className="w-6 h-6" /></button>
                        <button onClick={onPinSelected} className="p-2 rounded-full hover:bg-teal-100 text-teal-700 transition-colors" title="Pin/Unpin"><PinIcon className="w-6 h-6" /></button>
                    </div>
                </>
            ) : (
                <>
                    <h1 className="text-3xl font-bold text-teal-700">{activeMainTab === 'Devotees' ? 'iFollowUp' : activeMainTab}</h1>
                    <div className="flex items-center space-x-4">
                        <div className="relative">
                            <button onClick={onNotificationClick} className="p-2 rounded-full hover:bg-gray-100 text-gray-600 transition-colors"><BellIcon className="w-6 h-6" /></button>
                            {personalTaskCount > 0 && <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold flex items-center justify-center rounded-full border border-white">{personalTaskCount}</span>}
                        </div>
                        <button onClick={onProfileMenuClick} className="w-9 h-9 rounded-full ml-2 hover:shadow-lg transition-shadow overflow-hidden">
                            <div className="w-full h-full rounded-full bg-white flex items-center justify-center text-teal-700 font-bold text-sm">
                                {userProfile?.avatarUrl ? <img src={userProfile.avatarUrl} alt="Profile" className="w-full h-full object-cover" /> : (user.displayName ? user.displayName.charAt(0).toUpperCase() : <UserIcon className="w-5 h-5" />)}
                            </div>
                        </button>
                    </div>
                </>
            )}
        </header>
    );
};