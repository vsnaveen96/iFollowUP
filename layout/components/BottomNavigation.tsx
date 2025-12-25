import React from 'react';
import { DevoteesIcon, BellIcon, MapIcon, UserIcon } from '../../components/icons';

interface BottomNavigationProps {
    activeMainTab: 'Devotees' | 'Updates' | 'Map' | 'Profile';
    setActiveMainTab: (tab: 'Devotees' | 'Updates' | 'Map' | 'Profile') => void;
    updateCounts: { total: number };
    clearSelection: () => void;
}

export const BottomNavigation: React.FC<BottomNavigationProps> = ({ activeMainTab, setActiveMainTab, updateCounts, clearSelection }) => {
    const handleTabClick = (tab: 'Devotees' | 'Updates' | 'Map' | 'Profile') => {
        setActiveMainTab(tab);
        clearSelection();
    };

    return (
        <div className="absolute bottom-6 left-0 right-0 flex justify-center z-30 pointer-events-none">
             <div className="bg-white/90 backdrop-blur-md p-1.5 rounded-full flex shadow-xl border border-white/50 pointer-events-auto">
                <button onClick={() => handleTabClick('Devotees')} className={`px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wide transition-all duration-300 flex items-center gap-2 ${activeMainTab === 'Devotees' ? 'bg-teal-600 text-white shadow-md' : 'text-gray-500 hover:text-gray-800 hover:bg-gray-100'}`}><DevoteesIcon className="w-4 h-4" /><span>Devotees</span></button>
                 <button onClick={() => handleTabClick('Updates')} className={`relative px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wide transition-all duration-300 flex items-center gap-2 ${activeMainTab === 'Updates' ? 'bg-teal-600 text-white shadow-md' : 'text-gray-500 hover:text-gray-800 hover:bg-gray-100'}`}><BellIcon className="w-4 h-4" /><span>Updates</span>{updateCounts.total > 0 && <span className={`ml-1.5 px-1.5 py-0.5 rounded-full text-[9px] font-bold ${activeMainTab === 'Updates' ? 'bg-white/20 text-white' : 'bg-red-500 text-white'}`}>{updateCounts.total}</span>}</button>
                 <button onClick={() => handleTabClick('Map')} className={`px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wide transition-all duration-300 flex items-center gap-2 ${activeMainTab === 'Map' ? 'bg-teal-600 text-white shadow-md' : 'text-gray-500 hover:text-gray-800 hover:bg-gray-100'}`}><MapIcon className="w-4 h-4" /><span>Map</span></button>
                 <button onClick={() => handleTabClick('Profile')} className={`px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wide transition-all duration-300 flex items-center gap-2 ${activeMainTab === 'Profile' ? 'bg-teal-600 text-white shadow-md' : 'text-gray-500 hover:text-gray-800 hover:bg-gray-100'}`}><UserIcon className="w-4 h-4" /><span>Profile</span></button>
             </div>
        </div>
    );
};
