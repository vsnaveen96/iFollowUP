import React from 'react';
import { TrashIcon } from '../../../components/icons';

export const DeleteConfirmationModal: React.FC<{ onClose: () => void; onConfirm: () => void }> = ({ onClose, onConfirm }) => {
    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose}></div>
            <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-xs p-6 flex flex-col items-center text-center animate-fade-in">
                <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mb-4 text-red-600"><TrashIcon className="w-6 h-6" /></div>
                <h3 className="text-lg font-bold text-gray-900">Delete Selected?</h3>
                <p className="text-sm text-gray-500 mt-2 mb-6">Are you sure you want to delete these profiles?</p>
                <div className="flex gap-3 w-full">
                    <button onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-semibold hover:bg-gray-50">Cancel</button>
                    <button onClick={onConfirm} className="flex-1 py-2.5 rounded-xl bg-red-600 text-white font-semibold hover:bg-red-700">Delete</button>
                </div>
            </div>
        </div>
    );
};
