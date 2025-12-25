import React from 'react';
import { UserIcon, ChevronRightIcon, ShieldCheckIcon, SparklesIcon } from '../../../components/icons';
import { Facilitator } from '../hooks/useAdminData';

export const FacilitatorCard: React.FC<{ facilitator: Facilitator; onClick: () => void }> = ({ facilitator, onClick }) => {
    return (
        <div 
            onClick={onClick}
            className="group relative bg-white/80 backdrop-blur-md border border-white/60 shadow-lg rounded-2xl p-4 cursor-pointer transition-all duration-300 hover:scale-[1.02] hover:shadow-xl hover:border-teal-200"
        >
            <div className="absolute top-0 left-0 w-1.5 h-full bg-teal-500 rounded-l-2xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
            
            <div className="flex items-center space-x-4">
                <div className="relative">
                    <div className="w-14 h-14 rounded-full border-2 border-white shadow-md overflow-hidden bg-gray-100 flex items-center justify-center">
                        {facilitator.avatarUrl ? (
                            <img src={facilitator.avatarUrl} alt={facilitator.name} className="w-full h-full object-cover" />
                        ) : (
                            <span className="text-xl font-bold text-gray-400">{facilitator.name.charAt(0)}</span>
                        )}
                    </div>
                    {/* Role Badge Indicator (Visual only for now) */}
                    <div className="absolute -bottom-1 -right-1 bg-white rounded-full p-1 shadow-sm">
                        <SparklesIcon className="w-3 h-3 text-teal-500" />
                    </div>
                </div>

                <div className="flex-1 min-w-0">
                    <h3 className="text-base font-bold text-gray-900 truncate">{facilitator.name}</h3>
                    <p className="text-xs text-gray-500 font-medium truncate">{facilitator.email || "No email"}</p>
                    <div className="flex items-center gap-2 mt-1">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-50 text-teal-700">
                            {facilitator.devoteeCount} Devotees
                        </span>
                    </div>
                </div>

                <div className="flex flex-col items-center justify-center">
                    <div className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center group-hover:bg-teal-500 transition-colors">
                        <ChevronRightIcon className="w-5 h-5 text-gray-400 group-hover:text-white" />
                    </div>
                </div>
            </div>
        </div>
    );
};
