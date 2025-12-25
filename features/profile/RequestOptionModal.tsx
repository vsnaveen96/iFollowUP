import React, { useState } from 'react';
import { db } from '../../firebase-config';
import { ref, push, serverTimestamp } from 'firebase/database';
import { CloseIcon, MegaphoneIcon, CheckIcon, ChevronDownIcon } from '../../components/icons';

export const RequestOptionModal: React.FC<{ 
    userUid: string; 
    userName: string;
    onClose: () => void;
}> = ({ userUid, userName, onClose }) => {
    const [type, setType] = useState<'groups' | 'cities' | 'places' | 'services' | 'skills'>('groups');
    const [value, setValue] = useState("");
    const [reason, setReason] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!value.trim()) return;

        setIsSubmitting(true);
        try {
            // CENTRALIZED: Write to global master_data/requests node
            await push(ref(db, `master_data/requests`), {
                type,
                requestedValue: value.trim(),
                reason: reason.trim(),
                requesterId: userUid,
                requesterName: userName,
                status: 'pending',
                timestamp: serverTimestamp()
            });
            setIsSuccess(true);
            setTimeout(onClose, 2000);
        } catch (error) {
            console.error("Request failed", error);
            alert("Failed to send request. Check your internet connection.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[220] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose}></div>
            
            <div className="relative bg-white w-full max-w-md rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col animate-fade-in border border-white/60">
                <div className="px-8 py-6 border-b border-gray-100 flex items-center justify-between bg-orange-50/30">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-orange-100 text-orange-600 rounded-2xl">
                            <MegaphoneIcon className="w-6 h-6" />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-gray-900">Request New Option</h2>
                            <p className="text-[10px] font-bold text-orange-600 uppercase tracking-widest">Send to Admin</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-white rounded-full transition-colors text-gray-400 shadow-sm"><CloseIcon className="w-6 h-6" /></button>
                </div>

                <div className="p-8">
                    {isSuccess ? (
                        <div className="py-12 flex flex-col items-center text-center animate-fade-in">
                            <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-6 shadow-inner">
                                <CheckIcon className="w-10 h-10" />
                            </div>
                            <h3 className="text-2xl font-bold text-gray-900">Request Sent!</h3>
                            <p className="text-gray-500 mt-2">The Admin will review your suggestion shortly.</p>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div className="space-y-2">
                                <label className="block text-xs font-bold text-gray-400 uppercase ml-1">Option Category</label>
                                <div className="relative">
                                    <select 
                                        value={type} 
                                        onChange={(e) => setType(e.target.value as any)}
                                        className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-sm font-semibold text-gray-700 outline-none focus:ring-4 focus:ring-orange-500/10 focus:border-orange-500 transition-all appearance-none cursor-pointer"
                                    >
                                        <option value="groups">Groups</option>
                                        <option value="cities">Cities</option>
                                        <option value="places">Preaching Places</option>
                                        <option value="services">Services</option>
                                        <option value="skills">Skills</option>
                                    </select>
                                    <div className="absolute right-4 top-3.5 pointer-events-none text-gray-400">
                                        <ChevronDownIcon className="w-5 h-5" />
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="block text-xs font-bold text-gray-400 uppercase ml-1">New Option Name</label>
                                <input 
                                    type="text" 
                                    required
                                    placeholder="e.g. Pune, Bhakti Sastri, etc."
                                    value={value}
                                    onChange={(e) => setValue(e.target.value)}
                                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-sm font-semibold text-gray-700 outline-none focus:ring-4 focus:ring-orange-500/10 focus:border-orange-500 transition-all"
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="block text-xs font-bold text-gray-400 uppercase ml-1">Reason (Optional)</label>
                                <textarea 
                                    rows={3}
                                    placeholder="Explain why this addition is needed..."
                                    value={reason}
                                    onChange={(e) => setReason(e.target.value)}
                                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-sm font-semibold text-gray-700 outline-none focus:ring-4 focus:ring-orange-500/10 focus:border-orange-500 transition-all resize-none"
                                />
                            </div>

                            <button 
                                type="submit" 
                                disabled={isSubmitting || !value.trim()}
                                className="w-full py-4 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-2xl font-bold text-sm shadow-lg shadow-orange-200 hover:shadow-orange-300 transform active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-4"
                            >
                                {isSubmitting ? "Sending..." : <><MegaphoneIcon className="w-5 h-5" /> Submit Request</>}
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
};