import React, { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { db } from '../../firebase-config';
import { ref, onValue } from 'firebase/database';
import { Devotee } from '../../types';
import { PencilIcon, UserIcon, SparklesIcon, ShieldCheckIcon, MailIcon, PhoneIcon, CheckCircleIcon, ChevronRightIcon, TagIcon, ServerStackIcon, BookOpenIcon, MegaphoneIcon } from '../../components/icons';

export const ProfileTab: React.FC<{ 
    user: User, 
    devotees: Devotee[], 
    setShowLabelsManager: (v: boolean) => void, 
    onShowMasterData: () => void,
    onShowSyllabusManager: () => void,
    onShowRequestOption: () => void,
    auth: any, 
    onEditProfile: () => void, 
    onShowPersonalTasks: () => void 
}> = React.memo(({ user, devotees, setShowLabelsManager, onShowMasterData, onShowSyllabusManager, onShowRequestOption, auth, onEditProfile, onShowPersonalTasks }) => {
    const [userProfile, setUserProfile] = useState<any>(null);

    useEffect(() => { const profileRef = ref(db, `users/${user.uid}/profile`); const unsubscribe = onValue(profileRef, snapshot => { const data = snapshot.val(); if (data) setUserProfile(data); }); return () => unsubscribe(); }, [user.uid]);

    // Determine Role Label
    const roleLabel = userProfile?.role === 'admin' ? 'Administrator' : 'Registered Facilitator';
    // Determine Name (prioritize profile name, then auth displayName, then fallback)
    const displayName = userProfile?.name || user.displayName || "Facilitator";

    return (
        <div className="relative h-full overflow-y-auto bg-gray-50 animate-fade-in custom-scrollbar">
            
            <div className="relative h-40 bg-gradient-to-br from-teal-500 via-teal-600 to-emerald-700 overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/4 blur-3xl"></div>
                <div className="absolute bottom-0 left-0 w-48 h-48 bg-black/10 rounded-full translate-y-1/2 -translate-x-1/4 blur-2xl"></div>
                <button onClick={onEditProfile} className="absolute top-4 right-4 z-20 p-2 bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-full text-white transition-all shadow-sm"><PencilIcon className="w-5 h-5" /></button>
            </div>
            <div className="relative px-6 -mt-16 pb-24 flex flex-col items-center">
                <div className="w-32 h-32 rounded-full border-4 border-white shadow-xl overflow-hidden bg-white z-10 relative group">
                    {userProfile?.avatarUrl ? <img src={userProfile?.avatarUrl} alt="Profile" className="w-full h-full object-cover" /> : <div className="w-full h-full bg-teal-50 flex items-center justify-center text-teal-600"><UserIcon className="w-14 h-14 opacity-50" /></div>}
                </div>
                <div className="text-center mt-4">
                    <h2 className="text-2xl font-bold text-gray-900">{displayName}</h2>
                    <div className="flex items-center justify-center gap-2 mt-1">
                        {userProfile?.role === 'admin' ? <ShieldCheckIcon className="w-4 h-4 text-teal-500" /> : <SparklesIcon className="w-4 h-4 text-teal-500" />}
                        <span className="text-teal-600 font-bold text-sm tracking-wide uppercase">{roleLabel}</span>
                    </div>
                </div>
                <div className="flex gap-4 w-full max-w-sm mt-8">
                        <div className="flex-1 bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center"><span className="text-3xl font-bold text-gray-800">{devotees.length}</span><span className="text-xs font-semibold text-gray-400 uppercase tracking-wide mt-1">Total Devotees</span></div>
                        <div className="flex-1 bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center"><div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center mb-1"><ShieldCheckIcon className="w-5 h-5 text-green-600" /></div><span className="text-xs font-semibold text-gray-400 uppercase tracking-wide mt-1">Status: Active</span></div>
                </div>
                <div className="w-full max-w-sm mt-6 space-y-3">
                        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex items-center gap-4"><div className="w-10 h-10 bg-blue-50 rounded-full flex items-center justify-center text-blue-500"><MailIcon className="w-5 h-5" /></div><div><p className="text-xs text-gray-400 font-bold uppercase">Email Address</p><p className="text-sm font-semibold text-gray-800 truncate">{user.email}</p></div></div>
                        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex items-center gap-4"><div className="w-10 h-10 bg-purple-50 rounded-full flex items-center justify-center text-purple-500"><PhoneIcon className="w-5 h-5" /></div><div><p className="text-xs text-gray-400 font-bold uppercase">Mobile Number</p><p className="text-sm font-semibold text-gray-800">{userProfile?.mobile || "Not set"}</p></div></div>
                </div>
                <div className="w-full max-w-sm mt-8 space-y-3">
                    <button onClick={onShowPersonalTasks} className="w-full bg-white px-5 py-4 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between group hover:border-teal-200 transition-all"><div className="flex items-center gap-4"><div className="w-10 h-10 rounded-full bg-teal-50 flex items-center justify-center text-teal-600 group-hover:bg-teal-600 group-hover:text-white transition-colors"><CheckCircleIcon className="w-5 h-5" /></div><span className="font-bold text-gray-700">My Tasks</span></div><ChevronRightIcon className="w-5 h-5 text-gray-300 group-hover:text-teal-600 transition-colors" /></button>
                    <button onClick={() => setShowLabelsManager(true)} className="w-full bg-white px-5 py-4 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between group hover:border-teal-200 transition-all"><div className="flex items-center gap-4"><div className="w-10 h-10 rounded-full bg-orange-50 flex items-center justify-center text-orange-500 group-hover:bg-orange-500 group-hover:text-white transition-colors"><TagIcon className="w-5 h-5" /></div><span className="font-bold text-gray-700">Manage Labels</span></div><ChevronRightIcon className="w-5 h-5 text-gray-300 group-hover:text-orange-500 transition-colors" /></button>
                    
                    {userProfile?.role === 'admin' ? (
                        <>
                            <button onClick={onShowMasterData} className="w-full bg-white px-5 py-4 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between group hover:border-indigo-200 transition-all">
                                <div className="flex items-center gap-4">
                                    <div className="w-10 h-10 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                                        <ServerStackIcon className="w-5 h-5" />
                                    </div>
                                    <span className="font-bold text-gray-700">Master Data</span>
                                </div>
                                <ChevronRightIcon className="w-5 h-5 text-gray-300 group-hover:text-indigo-600 transition-colors" />
                            </button>
                            <button onClick={onShowSyllabusManager} className="w-full bg-white px-5 py-4 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between group hover:border-emerald-200 transition-all">
                                <div className="flex items-center gap-4">
                                    <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                                        <BookOpenIcon className="w-5 h-5" />
                                    </div>
                                    <span className="font-bold text-gray-700">Sadhana Syllabus</span>
                                </div>
                                <ChevronRightIcon className="w-5 h-5 text-gray-300 group-hover:text-emerald-600 transition-colors" />
                            </button>
                        </>
                    ) : (
                        <button 
                            onClick={onShowRequestOption} 
                            className="w-full bg-white px-5 py-4 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between group hover:border-orange-200 transition-all"
                        >
                            <div className="flex items-center gap-4">
                                <div className="w-10 h-10 rounded-full bg-orange-50 flex items-center justify-center text-orange-600 group-hover:bg-orange-600 group-hover:text-white transition-colors">
                                    <MegaphoneIcon className="w-5 h-5" />
                                </div>
                                <span className="font-bold text-gray-700">Request New Option</span>
                            </div>
                            <ChevronRightIcon className="w-5 h-5 text-gray-300 group-hover:text-orange-600 transition-colors" />
                        </button>
                    )}
                </div>
                <button onClick={() => auth.signOut()} className="mt-8 text-red-500 font-bold hover:bg-red-50 px-8 py-3 rounded-full transition-colors flex items-center gap-2"><svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>Log Out</button>
            </div>
        </div>
    );
});