import React, { useState, useEffect, useMemo, useRef } from 'react';
import { db } from '../../../firebase-config';
import { ref, get } from 'firebase/database';
import { Devotee } from '../../../types';
import { CloseIcon, SquareStackIcon, CheckIcon, ChevronDownIcon, SearchIcon, SparklesIcon, TagIcon, DevoteesIcon, PinIcon, FilterIcon } from '../../../components/icons';

interface BulkActionModalProps {
    isVisible: boolean;
    onClose: () => void;
    onApply: (field: string, value: any) => Promise<void>;
    selectedCount: number;
}

type BulkField = {
    id: string;
    label: string;
    icon: React.ReactNode;
    type: 'select' | 'multi-select' | 'text' | 'number';
    masterPath?: string;
    options?: string[];
};

const BULK_FIELDS: BulkField[] = [
    { id: 'group', label: 'Group', icon: <DevoteesIcon className="w-5 h-5" />, type: 'select', masterPath: 'groups' },
    { id: 'category', label: 'Category', icon: <TagIcon className="w-5 h-5" />, type: 'select', options: ['Youth', 'Congregation'] },
    { id: 'initiation', label: 'Initiation', icon: <SparklesIcon className="w-5 h-5" />, type: 'select', options: ['No', 'Harinam', 'Brahman'] },
    { id: 'chanting', label: 'Chanting', icon: <FilterIcon className="w-5 h-5" />, type: 'text' },
    { id: 'preaching-place', label: 'Place of Preaching', icon: <PinIcon className="w-5 h-5" />, type: 'select', masterPath: 'places' },
    { id: 'services', label: 'Services', icon: <TagIcon className="w-5 h-5" />, type: 'multi-select', masterPath: 'services' },
    { id: 'skill', label: 'Skills', icon: <TagIcon className="w-5 h-5" />, type: 'multi-select', masterPath: 'skills' },
];

export const BulkActionModal: React.FC<BulkActionModalProps> = ({ isVisible, onClose, onApply, selectedCount }) => {
    const [step, setStep] = useState<'field' | 'value'>('field');
    const [selectedField, setSelectedField] = useState<BulkField | null>(null);
    const [inputValue, setInputValue] = useState("");
    const [multiValue, setMultiValue] = useState<Set<string>>(new Set());
    const [masterOptions, setMasterOptions] = useState<string[]>([]);
    const [isProcessing, setIsProcessing] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    
    // Reset state on open
    useEffect(() => {
        if (isVisible) {
            setStep('field');
            setSelectedField(null);
            setInputValue("");
            setMultiValue(new Set());
            setSearchTerm("");
        }
    }, [isVisible]);

    // Fetch master options when a field is selected
    useEffect(() => {
        if (selectedField?.masterPath) {
            const fetchOptions = async () => {
                const snapshot = await get(ref(db, `master_data/${selectedField.masterPath}`));
                const data = snapshot.val();
                if (data) {
                    const opts = Object.values(data)
                        .map((item: any) => item.name || "")
                        .sort((a, b) => (a || "").localeCompare(b || ""));
                    setMasterOptions(opts);
                }
            }
            fetchOptions();
        } else if (selectedField?.options) {
            setMasterOptions(selectedField.options);
        } else {
            setMasterOptions([]);
        }
    }, [selectedField]);

    const handleSelectField = (field: BulkField) => {
        setSelectedField(field);
        setStep('value');
    };

    const toggleMultiValue = (val: string) => {
        const next = new Set(multiValue);
        if (next.has(val)) next.delete(val);
        else next.add(val);
        setMultiValue(next);
    };

    const handleApply = async () => {
        if (!selectedField) return;
        setIsProcessing(true);
        try {
            let finalValue: any = inputValue;
            if (selectedField.type === 'multi-select') {
                finalValue = Array.from(multiValue).join(', ');
            }
            await onApply(selectedField.id, finalValue);
            onClose();
        } catch (err) {
            alert("Failed to update devotees.");
        } finally {
            setIsProcessing(false);
        }
    };

    const filteredOptions = useMemo(() => {
        if (!searchTerm) return masterOptions;
        return masterOptions.filter(o => o.toLowerCase().includes(searchTerm.toLowerCase()));
    }, [masterOptions, searchTerm]);

    if (!isVisible) return null;

    return (
        <div className="fixed inset-0 z-[160] flex items-end justify-center">
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm animate-fade-in" onClick={onClose}></div>
            
            <div className={`relative w-full max-w-lg bg-white rounded-t-[2.5rem] shadow-2xl transition-transform duration-300 transform ${isVisible ? 'translate-y-0' : 'translate-y-full'} flex flex-col`} style={{ maxHeight: '85vh' }}>
                <header className="p-6 border-b border-gray-100 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-teal-50 text-teal-600 rounded-2xl">
                            <SquareStackIcon className="w-6 h-6" />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-gray-900">{step === 'field' ? 'Bulk Actions' : `Change ${selectedField?.label}`}</h2>
                            <p className="text-[10px] font-bold text-teal-600 uppercase tracking-widest">Applying to {selectedCount} Devotees</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-400"><CloseIcon className="w-6 h-6" /></button>
                </header>

                <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
                    {step === 'field' ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {BULK_FIELDS.map(f => (
                                <button 
                                    key={f.id}
                                    onClick={() => handleSelectField(f)}
                                    className="flex items-center gap-4 p-4 bg-gray-50 border border-transparent rounded-2xl hover:bg-teal-50 hover:border-teal-200 transition-all text-left group"
                                >
                                    <div className="p-2 bg-white rounded-xl text-gray-400 group-hover:text-teal-600 shadow-sm transition-colors">{f.icon}</div>
                                    <span className="font-bold text-gray-700 group-hover:text-teal-900">{f.label}</span>
                                </button>
                            ))}
                        </div>
                    ) : (
                        <div className="space-y-4 animate-fade-in">
                            {selectedField?.type === 'select' || selectedField?.type === 'multi-select' ? (
                                <>
                                    {masterOptions.length > 5 && (
                                        <div className="relative mb-2">
                                            <input 
                                                type="text" 
                                                placeholder="Search options..." 
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                                className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-teal-500"
                                            />
                                            <SearchIcon className="absolute left-3.5 top-2.5 w-4 h-4 text-gray-400" />
                                        </div>
                                    )}
                                    <div className="grid grid-cols-1 gap-2">
                                        {filteredOptions.map(opt => {
                                            const isSelected = selectedField.type === 'multi-select' ? multiValue.has(opt) : inputValue === opt;
                                            return (
                                                <button 
                                                    key={opt}
                                                    onClick={() => selectedField.type === 'multi-select' ? toggleMultiValue(opt) : setInputValue(opt)}
                                                    className={`flex items-center justify-between p-3.5 rounded-2xl border transition-all ${isSelected ? 'bg-teal-50 border-teal-200 text-teal-800' : 'bg-white border-gray-100 text-gray-600 hover:bg-gray-50'}`}
                                                >
                                                    <span className="font-semibold text-sm">{opt}</span>
                                                    {isSelected && <CheckIcon className="w-5 h-5 text-teal-600" />}
                                                </button>
                                            );
                                        })}
                                        {filteredOptions.length === 0 && (
                                            <div className="py-8 text-center text-gray-400 text-sm italic">No options found.</div>
                                        )}
                                    </div>
                                </>
                            ) : (
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">New Value</label>
                                    <input 
                                        type={selectedField?.type === 'number' ? 'number' : 'text'}
                                        placeholder={`Enter new ${selectedField?.label}...`}
                                        value={inputValue}
                                        onChange={(e) => setInputValue(e.target.value)}
                                        className="w-full px-4 py-3.5 bg-gray-50 border border-gray-200 rounded-2xl text-sm font-semibold text-gray-700 outline-none focus:ring-4 focus:ring-teal-500/10 focus:border-teal-500 transition-all"
                                        autoFocus
                                    />
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <footer className="p-6 bg-white border-t border-gray-100 flex flex-col gap-3">
                    {step === 'value' && (
                        <button 
                            onClick={handleApply}
                            disabled={isProcessing || (selectedField?.type === 'multi-select' ? multiValue.size === 0 : !inputValue)}
                            className="w-full py-4 bg-teal-600 text-white rounded-2xl font-bold shadow-lg shadow-teal-200 hover:bg-teal-700 transition-all disabled:opacity-50 active:scale-95 flex items-center justify-center gap-2"
                        >
                            {isProcessing ? (
                                <div className="animate-spin rounded-full h-5 w-5 border-2 border-white/30 border-t-white"></div>
                            ) : (
                                <>Update {selectedCount} Devotees</>
                            )}
                        </button>
                    )}
                    <button 
                        onClick={step === 'field' ? onClose : () => setStep('field')}
                        className="w-full py-2.5 text-gray-400 font-bold text-xs uppercase tracking-widest hover:text-gray-600 transition-colors"
                    >
                        {step === 'field' ? 'Cancel' : 'Back to Fields'}
                    </button>
                </footer>
            </div>
        </div>
    );
};