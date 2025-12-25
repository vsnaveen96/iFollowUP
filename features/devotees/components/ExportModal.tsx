import React, { useState } from 'react';
import { ShareIcon, DownloadIcon, DevicePhoneMobileIcon, ComputerDesktopIcon } from '../../../components/icons';

interface ExportModalProps {
    onClose: () => void;
    onGenerate: (layout: 'mobile' | 'desktop', action: 'download' | 'share') => void;
    isGenerating: boolean;
}

export const ExportModal: React.FC<ExportModalProps> = ({ onClose, onGenerate, isGenerating }) => {
    const [pdfLayout, setPdfLayout] = useState<'mobile' | 'desktop'>('mobile');

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose}></div>
            <div className="relative bg-white w-full max-w-sm rounded-3xl shadow-xl p-6 animate-fade-in text-center">
                <div className="w-12 h-12 bg-teal-100 rounded-full flex items-center justify-center mx-auto mb-4 text-teal-600"><ShareIcon className="w-6 h-6" /></div>
                <h2 className="text-xl font-bold text-gray-900 mb-2">Export Selection</h2>
                <p className="text-gray-500 text-sm mb-6">Choose layout and action.</p>
                {isGenerating ? (
                    <div className="flex flex-col items-center justify-center py-4 space-y-3">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
                        <p className="text-sm font-medium text-teal-600">Processing PDF...</p>
                    </div>
                ) : (
                    <>
                        <div className="flex gap-3 mb-4">
                            <button onClick={() => setPdfLayout('mobile')} className={`flex-1 flex flex-col items-center p-4 rounded-xl border transition-all group ${pdfLayout === 'mobile' ? 'border-teal-500 bg-teal-50 ring-1 ring-teal-500' : 'border-gray-200 hover:border-teal-300 hover:bg-gray-50'}`}>
                                <DevicePhoneMobileIcon className={`w-8 h-8 mb-2 ${pdfLayout === 'mobile' ? 'text-teal-600' : 'text-gray-400 group-hover:text-teal-500'}`} />
                                <span className={`text-sm font-bold ${pdfLayout === 'mobile' ? 'text-teal-800' : 'text-gray-700 group-hover:text-teal-700'}`}>Mobile View</span>
                                <span className="text-[10px] text-gray-400">1 per page</span>
                            </button>
                            <button onClick={() => setPdfLayout('desktop')} className={`flex-1 flex flex-col items-center p-4 rounded-xl border transition-all group ${pdfLayout === 'desktop' ? 'border-teal-500 bg-teal-50 ring-1 ring-teal-500' : 'border-gray-200 hover:border-teal-300 hover:bg-gray-50'}`}>
                                <ComputerDesktopIcon className={`w-8 h-8 mb-2 ${pdfLayout === 'desktop' ? 'text-teal-600' : 'text-gray-400 group-hover:text-teal-500'}`} />
                                <span className={`text-sm font-bold ${pdfLayout === 'desktop' ? 'text-teal-800' : 'text-gray-700 group-hover:text-teal-700'}`}>Desktop View</span>
                                <span className="text-[10px] text-gray-400">Grid Layout</span>
                            </button>
                        </div>
                        <div className="flex gap-3">
                            <button onClick={() => onGenerate(pdfLayout, 'download')} className="flex-1 py-3 rounded-xl bg-teal-600 text-white font-bold shadow-md hover:bg-teal-700 transition-all flex items-center justify-center gap-2">
                                <DownloadIcon className="w-5 h-5"/> Download
                            </button>
                            <button onClick={() => onGenerate(pdfLayout, 'share')} className="flex-1 py-3 rounded-xl bg-blue-600 text-white font-bold shadow-md hover:bg-blue-700 transition-all flex items-center justify-center gap-2">
                                <ShareIcon className="w-5 h-5"/> Share
                            </button>
                        </div>
                    </>
                )}
                <button onClick={onClose} className="mt-6 text-gray-400 text-sm font-medium hover:text-gray-600">Cancel</button>
            </div>
        </div>
    );
};
