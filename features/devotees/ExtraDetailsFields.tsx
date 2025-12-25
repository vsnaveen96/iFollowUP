import React, { useState, useRef, useEffect } from 'react';
import { ChevronDownIcon, CheckIcon, SearchIcon, CloseIcon } from '../../components/icons';
import { inputClasses, labelClasses } from '../../ui/styles';

type DropdownOptions = {
    groups?: string[];
    places?: string[];
    services?: string[];
    skills?: string[];
    cities?: string[];
};

// --- Custom Visual Select Component (Supports Single and Multi Select) ---
const VisualSelect = ({ label, value, options, onChange, placeholder, disabled, setIsDropdownActive, searchable, multiSelect }: any) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const wrapperRef = useRef<HTMLDivElement>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);

    // Convert string value from DB (comma separated) to array for internal UI logic
    const selectedArray = multiSelect 
        ? (value ? String(value).split(',').map((s: string) => s.trim()).filter(Boolean) : [])
        : [value];

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    useEffect(() => {
        if (setIsDropdownActive) setIsDropdownActive(isOpen);
        if (isOpen && searchable) {
            setTimeout(() => searchInputRef.current?.focus(), 50);
        }
        if (!isOpen) setSearchTerm("");
    }, [isOpen, setIsDropdownActive, searchable]);

    const dropdownListOptions = options.filter((opt: string) => {
        const matchesSearch = searchable ? opt.toLowerCase().includes(searchTerm.toLowerCase()) : true;
        return !opt.toLowerCase().startsWith('select') && matchesSearch;
    });

    const handleToggle = (opt: string) => {
        if (multiSelect) {
            let next: string[];
            if (selectedArray.includes(opt)) {
                next = selectedArray.filter((s: string) => s !== opt);
            } else {
                next = [...selectedArray, opt];
            }
            onChange(next.join(', '));
        } else {
            onChange(opt);
            setIsOpen(false);
        }
    };

    const getDisplayLabel = () => {
        if (multiSelect) {
            if (selectedArray.length === 0) return placeholder || options[0];
            if (selectedArray.length <= 2) return selectedArray.join(', ');
            return `${selectedArray.length} items selected`;
        }
        return value || placeholder || options[0];
    };

    return (
        <div className="relative group" ref={wrapperRef}>
            <label className={labelClasses}>{label}</label>
            <div 
                className={`${inputClasses} cursor-pointer flex justify-between items-center pr-10 relative select-none ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${isOpen ? 'ring-4 ring-teal-500/10 border-teal-500' : ''}`}
                onClick={() => !disabled && setIsOpen(!isOpen)}
            >
                <span className={`block truncate ${selectedArray.length > 0 || (!multiSelect && value) ? "text-gray-800 font-semibold" : "text-gray-400"}`}>
                    {getDisplayLabel()}
                </span>
                <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-gray-400">
                    <ChevronDownIcon className={`w-5 h-5 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
                </div>
            </div>
            
            {isOpen && (
                <div className="absolute z-50 w-full mt-2 bg-white border border-gray-100 rounded-2xl shadow-2xl max-h-80 overflow-hidden flex flex-col animate-fade-in custom-scrollbar">
                     <div className="p-2 border-b border-gray-100 bg-gray-50 shrink-0 space-y-2">
                         {searchable && (
                            <div className="relative">
                                <input 
                                    ref={searchInputRef}
                                    type="text" 
                                    className="w-full pl-9 pr-3 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-teal-500 text-gray-800 placeholder-gray-400"
                                    placeholder="Search..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    onClick={(e) => e.stopPropagation()} 
                                />
                                <SearchIcon className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                            </div>
                         )}
                         <div className="flex items-center justify-between px-1">
                             <span className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter">Options</span>
                             <button 
                                onClick={(e) => { e.stopPropagation(); onChange(""); if(!multiSelect) setIsOpen(false); }} 
                                className="text-[10px] font-bold text-teal-600 hover:text-teal-700"
                             >
                                Clear All
                             </button>
                         </div>
                    </div>
                    
                    <div className="overflow-y-auto p-2 pt-0 custom-scrollbar flex-1">
                        {dropdownListOptions.length > 0 ? dropdownListOptions.map((opt: string) => {
                            const isSelected = selectedArray.includes(opt);
                            return (
                                <div 
                                    key={opt}
                                    className={`p-3 rounded-xl transition-colors cursor-pointer mb-2 border flex items-center justify-between ${isSelected ? 'bg-teal-50 border-teal-200' : 'bg-gray-50 border-transparent hover:bg-gray-100 hover:border-gray-200'}`}
                                    onClick={(e) => { e.stopPropagation(); handleToggle(opt); }}
                                >
                                    <span className={`font-semibold pl-2 ${isSelected ? 'text-teal-700' : 'text-gray-700'}`}>{opt}</span>
                                    {isSelected && <CheckIcon className="w-5 h-5 text-teal-600 mr-1" />}
                                </div>
                            );
                        }) : (
                            <div className="p-4 text-center text-gray-400 text-sm">No matches found</div>
                        )}
                    </div>
                    {multiSelect && (
                        <div className="p-2 bg-gray-50 border-t border-gray-100 shrink-0">
                            <button 
                                onClick={() => setIsOpen(false)}
                                className="w-full py-2 bg-teal-600 text-white rounded-xl text-xs font-bold shadow-md hover:bg-teal-700"
                            >
                                Done
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export const ExtraDetailsFields = ({ 
    formData, 
    handleChange, 
    gmapStatus, 
    dropdownOptions, 
    setIsDropdownActive,
    onInputFocus,
    onInputBlur 
}: { 
    formData: any, 
    handleChange: any, 
    gmapStatus?: { processing: boolean, found: boolean }, 
    dropdownOptions?: DropdownOptions, 
    setIsDropdownActive?: (active: boolean) => void,
    onInputFocus?: () => void,
    onInputBlur?: () => void
}) => {
    
    const groupOptions = [...(dropdownOptions?.groups || [])];
    const placeOptions = [...(dropdownOptions?.places || [])];
    const serviceOptions = [...(dropdownOptions?.services || [])];
    const skillOptions = [...(dropdownOptions?.skills || [])];
    const cityOptions = [...(dropdownOptions?.cities || [])];

    const getProfessionPlaceholder = (p: string) => {
        if (p === 'Student') return 'Course / College';
        if (p === 'Service') return 'Designation / Company';
        if (p === 'Business') return 'Business Type';
        if (p === 'Self-employed') return 'Nature of Work';
        return 'Details';
    };

    const fields: Record<string, any> = {
        'group': { type: 'select', label: 'Group', options: groupOptions, searchable: true, placeholder: 'Select group' },
        'email-extra': { type: 'email', label: 'Email', placeholder: 'devotee@example.com' },
        'gender': { type: 'select', label: 'Gender', options: ['Male', 'Female'], placeholder: 'Select Gender' },
        'marital-status': { type: 'select', label: 'Marital Status', options: ['Single', 'Married'], placeholder: 'Select Marital Status' },
        'category': { type: 'select', label: 'Category', options: ['Youth', 'Congregation'], placeholder: 'Select Category' },
        'initiation': { type: 'select', label: 'Initiation', options: ['No', 'Harinam', 'Brahman'], placeholder: 'Select Initiation' },
        'birthday': { type: 'date', label: 'Birthday' },
        'preaching-place': { type: 'select', label: 'Place of Preaching', options: placeOptions, searchable: true, placeholder: 'Select place' },
        'chanting': { type: 'text', label: 'Chanting', placeholder: 'e.g. 16 rounds' },
        'profession': { type: 'select', label: 'Profession', options: ['Student', 'Service', 'Business', 'Self-employed', 'Retired', 'Homemaker'], placeholder: 'Select Profession' },
        'current-address': { type: 'textarea', label: 'Current Address', placeholder: 'Enter current residential address' },
        'permanent-address': { type: 'textarea', label: 'Permanent Address', placeholder: 'Enter permanent address' },
        'city': { type: 'select', label: 'City', options: cityOptions, searchable: true, placeholder: 'Select City' },
        'hometown': { type: 'text', label: 'Hometown', placeholder: 'Hometown' },
        'gmap': { type: 'url', label: 'Google Map Link', placeholder: 'https://maps.google.com/...' },
        'age': { type: 'text', label: 'Age', placeholder: 'Auto-calculated', disabled: true },
        'services': { type: 'select', label: 'Services', options: serviceOptions, searchable: true, multiSelect: true, placeholder: 'Select services...' },
        'skill': { type: 'select', label: 'Skill', options: skillOptions, searchable: true, multiSelect: true, placeholder: 'Select skills...' },
        'hobby': { type: 'text', label: 'Hobby', placeholder: 'e.g. Reading, Singing' },
        'about': { type: 'textarea', label: 'About', placeholder: 'Add any other details about the devotee here...' }
    };

    const fieldEntries = Object.entries(fields);
    
    const initIndex = fieldEntries.findIndex(([key]) => key === 'initiation');
    if (initIndex !== -1) {
        const initiationVal = formData.initiation;
        const newFields: [string, any][] = [];
        if (initiationVal === 'Harinam' || initiationVal === 'Brahman') {
            newFields.push(['initiated-name', { type: 'text', label: 'Initiated Name', placeholder: 'Spiritual Name' }]);
            newFields.push(['initiation-date', { type: 'date', label: '1st Initiation Date' }]);
            newFields.push(['initiated-by', { type: 'text', label: 'Initiated By (Guru)', placeholder: 'Guru Maharaj' }]);
        }
        if (initiationVal === 'Brahman') {
            newFields.push(['2nd-initiation-date', { type: 'date', label: '2nd Initiation Date' }]);
            newFields.push(['2nd-initiated-by', { type: 'text', label: '2nd Initiated By', placeholder: 'If different' }]);
        }
        if (newFields.length > 0) fieldEntries.splice(initIndex + 1, 0, ...newFields);
    }

    const profIndex = fieldEntries.findIndex(([key]) => key === 'profession');
    if (formData.profession && profIndex !== -1) {
        fieldEntries.splice(profIndex + 1, 0, ['profession-details', { 
            type: 'text', 
            label: getProfessionPlaceholder(formData.profession), 
            placeholder: `Enter ${getProfessionPlaceholder(formData.profession).toLowerCase()}` 
        }]);
    }

    return (
        <div className="grid grid-cols-1 gap-5 pt-6 border-t border-gray-100">
            {fieldEntries.map(([id, config]: [string, any]) => (
                <div key={id} className="relative">
                    {config.type === 'select' ? (
                        <VisualSelect 
                            id={id}
                            label={config.label}
                            value={formData[id]}
                            options={config.options}
                            onChange={(val: string) => handleChange({ target: { id, value: val } })}
                            placeholder={config.placeholder}
                            disabled={config.disabled}
                            setIsDropdownActive={setIsDropdownActive}
                            searchable={config.searchable}
                            multiSelect={config.multiSelect}
                        />
                    ) : (
                        <div className="relative group">
                             <label htmlFor={id} className={labelClasses}>{config.label}{id === 'gmap' && gmapStatus?.processing && <span className="text-orange-500 text-xs ml-2 font-normal animate-pulse">(Processing...)</span>}{id === 'gmap' && gmapStatus?.found && <span className="text-green-600 text-xs ml-2 font-bold">(Coordinates Collected)</span>}</label>
                            {config.type === 'textarea' ? ( <textarea id={id} rows={3} placeholder={config.placeholder} className={`${inputClasses} resize-none`} value={formData[id]} onChange={handleChange} onFocus={onInputFocus} onBlur={onInputBlur}></textarea> ) : ( <input id={id} type={config.type} placeholder={config.placeholder} className={inputClasses} value={formData[id]} onChange={handleChange} disabled={config.disabled} onFocus={onInputFocus} onBlur={onInputBlur} /> )}
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
};