import React from 'react';
import { auth } from '../firebase-config';
import { HandsPrayingIcon, LockIcon } from '../components/icons';

export const PendingApprovalScreen: React.FC<{ userName: string }> = ({ userName }) => {
    return (
        <main className="relative min-h-screen w-full bg-gray-100 flex items-center justify-center p-4 overflow-hidden">
            <div className="absolute top-0 -left-1/4 w-96 h-96 bg-rose-400 rounded-full mix-blend-multiply filter blur-3xl opacity-60 animate-blob" />
            <div className="absolute top-0 -right-1/4 w-96 h-96 bg-sky-400 rounded-full mix-blend-multiply filter blur-3xl opacity-60 animate-blob animation-delay-2000" />
            <div className="absolute -bottom-1/4 left-1/4 w-96 h-96 bg-violet-400 rounded-full mix-blend-multiply filter blur-3xl opacity-60 animate-blob animation-delay-4000" />

            <div className="relative z-10 w-full max-w-md p-8 sm:p-10 space-y-8 bg-white/20 backdrop-blur-[40px] rounded-[2.5rem] border border-white/70 shadow-2xl text-center">
                <div className="flex flex-col items-center space-y-4">
                    <div className="w-20 h-20 bg-teal-100/50 rounded-full flex items-center justify-center text-teal-600 shadow-inner">
                        <HandsPrayingIcon className="w-10 h-10" />
                    </div>
                    <div className="space-y-1">
                        <h1 className="text-2xl font-bold text-gray-800">Hare Krishna</h1>
                        <p className="text-teal-700 font-semibold">{userName || 'Facilitator'}</p>
                    </div>
                </div>

                <div className="bg-white/40 p-6 rounded-3xl border border-white/60 space-y-4 shadow-sm">
                    <div className="flex justify-center">
                        <div className="p-3 bg-orange-100/50 rounded-2xl text-orange-600 animate-pulse">
                            <LockIcon className="w-8 h-8" />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <h2 className="text-lg font-bold text-gray-800">Approval Pending</h2>
                        <p className="text-sm text-gray-600 leading-relaxed">
                            Thank you for joining iFollowUp. Your account is currently awaiting verification by the administrator.
                        </p>
                    </div>
                    <div className="pt-2">
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                            Estimated time: 1-12 hours
                        </p>
                    </div>
                </div>

                <div className="space-y-4">
                    <p className="text-xs text-gray-500 font-medium italic">
                        Please check back soon. Once approved, this screen will update automatically.
                    </p>
                    <button 
                        onClick={() => auth.signOut()}
                        className="w-full py-4 px-6 rounded-full bg-white/30 border border-white/40 text-gray-700 font-bold hover:bg-white/50 transition-all shadow-lg active:scale-95"
                    >
                        Sign Out / Switch Account
                    </button>
                </div>
            </div>
        </main>
    );
};