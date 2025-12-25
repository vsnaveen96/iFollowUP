import React, { useState, useEffect, useRef } from 'react';
import { Devotee } from '../../types';
import { db, auth } from '../../firebase-config';
import { ref, get } from 'firebase/database';
import { UserIcon, CameraIcon, CloseIcon, ChevronDownIcon } from '../../components/icons';
import { inputClasses, labelClasses } from '../../ui/styles';
import { initialFormData } from '../../utils/constants';
import { extractCoordinatesFromUrl, expandShortUrl } from '../../utils/url';
import { ExtraDetailsFields } from './ExtraDetailsFields';

export const AddNewDevoteeForm: React.FC<{ isVisible: boolean; editorName: string; onClose: () => void; onSave: (devoteeData: any, isEdit: boolean) => void; initialData?: Devotee | null; }> = ({ isVisible, editorName, onClose, onSave, initialData }) => {
    const [showExtraDetails, setShowExtraDetails] = useState(false);
    const [overflowVisible, setOverflowVisible] = useState(false); // New state to handle dropdown overflow
    const [formData, setFormData] = useState(initialFormData);
    const [showCompressTool, setShowCompressTool] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [gmapStatus, setGmapStatus] = useState({ processing: false, found: false });
    const [dropdownOptions, setDropdownOptions] = useState<any>({});
    
    // Track if any interactive element is active (Dropdown open OR Input focused)
    const [isDropdownActive, setIsDropdownActive] = useState(false); 
    const [isInputFocused, setIsInputFocused] = useState(false);
    const focusTimeoutRef = useRef<any>(null);

    const handleInputFocus = () => {
        if (focusTimeoutRef.current) clearTimeout(focusTimeoutRef.current);
        setIsInputFocused(true);
    };

    const handleInputBlur = () => {
        focusTimeoutRef.current = setTimeout(() => {
            setIsInputFocused(false);
        }, 200);
    };

    // Combined state for hiding footer
    const shouldHideFooter = isDropdownActive || isInputFocused;

    const fileInputRef = useRef<HTMLInputElement>(null);

    // Handle overflow visibility for custom dropdowns
    useEffect(() => {
        let timer: any;
        if (showExtraDetails) {
            // Wait for transition (500ms) to finish before allowing overflow
            timer = setTimeout(() => setOverflowVisible(true), 500);
        } else {
            setOverflowVisible(false);
        }
        return () => clearTimeout(timer);
    }, [showExtraDetails]);

    // Fetch Master Data on Mount/Visible
    useEffect(() => {
        if (!isVisible) return;
        
        const fetchMasterData = async () => {
            try {
                // Fetch from global 'master_data' node
                const snapshot = await get(ref(db, `master_data`));
                const data = snapshot.val();
                if (data) {
                    // Convert objects {id: {name: 'X'}} to array of strings ['X'] AND Sort Alphabetically
                    const processCategory = (catData: any) => 
                        catData ? Object.values(catData).map((item: any) => item.name || "").sort((a: any, b: any) => (a || "").localeCompare(b || "")) : [];
                    
                    setDropdownOptions({
                        groups: processCategory(data.groups),
                        places: processCategory(data.places),
                        services: processCategory(data.services),
                        skills: processCategory(data.skills),
                        cities: processCategory(data.cities),
                    });
                }
            } catch (error) {
                console.warn("Error fetching master data (Permission Denied?):", error);
                // Fail silently for the form - options will just be empty.
            }
        };

        fetchMasterData();
    }, [isVisible]);

    useEffect(() => {
        if (formData.birthday) {
            const birthDate = new Date(formData.birthday);
            const today = new Date();
            let calculatedAge = today.getFullYear() - birthDate.getFullYear();
            const m = today.getMonth() - birthDate.getMonth();
            if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) { calculatedAge--; }
            setFormData(prev => ({ ...prev, age: calculatedAge >= 0 ? calculatedAge.toString() : '' }));
        } else { setFormData(prev => ({ ...prev, age: '' })); }
    }, [formData.birthday]);
    
    useEffect(() => {
        const checkGmap = async () => {
            if (!formData.gmap) { setGmapStatus({ processing: false, found: false }); setFormData(prev => ({ ...prev, gmap_lat: null, gmap_lng: null })); return; }
            const fastCoords = extractCoordinatesFromUrl(formData.gmap);
            if (fastCoords.lat && fastCoords.lng) { setFormData(prev => ({ ...prev, gmap_lat: fastCoords.lat, gmap_lng: fastCoords.lng })); setGmapStatus({ processing: false, found: true }); return; }
            if (gmapStatus.found) setGmapStatus(prev => ({ ...prev, found: false }));
            setGmapStatus(prev => ({ ...prev, processing: true }));
            let finalUrl = "";
            const urlMatch = formData.gmap.match(/(https?:\/\/[^\s]+)/);
            const extractedUrl = urlMatch ? urlMatch[0] : formData.gmap;
            if (extractedUrl.includes('goo.gl') || extractedUrl.includes('bit.ly') || !extractedUrl.includes('google.com/maps')) { finalUrl = await expandShortUrl(extractedUrl); } else { finalUrl = extractedUrl; }
            const coords = extractCoordinatesFromUrl(finalUrl);
            if (coords.lat && coords.lng) { setFormData(prev => ({ ...prev, gmap_lat: coords.lat, gmap_lng: coords.lng })); setGmapStatus({ processing: false, found: true }); } else { setGmapStatus({ processing: false, found: false }); }
        };
        const timer = setTimeout(checkGmap, 500); return () => clearTimeout(timer);
    }, [formData.gmap]);

    useEffect(() => {
        if (isVisible) {
            if (initialData) {
                const newFormData = { ...initialFormData };
                Object.keys(newFormData).forEach(key => { if (initialData[key] !== undefined) { (newFormData as any)[key] = initialData[key]; } });
                setFormData(newFormData); setShowExtraDetails(true);
                if (initialData.gmap_lat && initialData.gmap_lng) { setGmapStatus({ processing: false, found: true }); } else { setGmapStatus({ processing: false, found: false }); }
            } else { setFormData(initialFormData); setShowExtraDetails(false); setGmapStatus({ processing: false, found: false }); }
            setIsDropdownActive(false); // Reset dropdown state
            setIsInputFocused(false);
        }
    }, [isVisible, initialData]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement> | { target: { id: string; value: string } }) => { const { id, value } = e.target; setFormData(prev => ({ ...prev, [id]: value })); if (id === 'gmap' && value) { setGmapStatus({ processing: true, found: false }); } };
    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => { const file = e.target.files?.[0]; if (file) { if (file.size > 10240) { setShowCompressTool(true); if (fileInputRef.current) fileInputRef.current.value = ""; return; } const reader = new FileReader(); reader.onloadend = () => { const result = reader.result as string; if (result.length > 15000) { setShowCompressTool(true); if (fileInputRef.current) fileInputRef.current.value = ""; } else { setFormData(prev => ({ ...prev, avatarUrl: result })); } }; reader.readAsDataURL(file); } };
    const triggerFileSelect = () => { fileInputRef.current?.click(); };
    const handleSubmit = async () => {
        if (!formData.name.trim()) { alert("Please enter the devotee's name."); return; }
        setIsProcessing(true);
        let devoteeData: any = { ...formData, avatarInitial: formData.name.charAt(0).toUpperCase(), pinned: initialData ? initialData.pinned : false, hasTag: initialData ? initialData.hasTag : false, };
        if (formData.gmap && !devoteeData.gmap_lat) {
             let finalGmapUrl = ""; const urlMatch = formData.gmap.match(/(https?:\/\/[^\s]+)/); const extractedUrl = urlMatch ? urlMatch[0] : formData.gmap;
             const fastCoords = extractCoordinatesFromUrl(extractedUrl);
             if (fastCoords.lat && fastCoords.lng) { devoteeData.gmap_lat = fastCoords.lat; devoteeData.gmap_lng = fastCoords.lng; } else { if (extractedUrl.includes('goo.gl') || extractedUrl.includes('bit.ly') || !extractedUrl.includes('google.com/maps')) { finalGmapUrl = await expandShortUrl(extractedUrl); } else { finalGmapUrl = extractedUrl; } const coords = extractCoordinatesFromUrl(finalGmapUrl); if (coords.lat && coords.lng) { devoteeData.gmap_lat = coords.lat; devoteeData.gmap_lng = coords.lng; } }
        }
        const finalData = initialData ? { ...devoteeData, id: initialData.id } : devoteeData;
        onSave(finalData, !!initialData); setIsProcessing(false); onClose();
    };

    return (
        <div className={`fixed inset-0 z-[120] flex items-end justify-center transition-opacity duration-300 ${isVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose}></div>
            {showCompressTool && ( <div className="fixed inset-0 z-[160] flex items-center justify-center p-2 sm:p-4"> <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setShowCompressTool(false)}></div> <div className="relative bg-white w-full h-full max-w-5xl rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-fade-in"> <div className="flex items-center justify-between p-4 border-b bg-gray-50 flex-shrink-0"> <div><h3 className="font-bold text-gray-800 text-lg">Compress Image</h3><p className="text-xs text-red-500 font-bold">Image too large! Please reduce to &lt; 10KB.</p></div> <button onClick={() => setShowCompressTool(false)} className="p-2 hover:bg-gray-200 rounded-full transition-colors"><CloseIcon className="w-6 h-6 text-gray-600" /></button> </div> <div className="flex-1 bg-gray-100 relative"><iframe src="https://image.pi7.org/reduce-image-size-in-kb" className="w-full h-full border-none" title="Image Compression Tool" allow="clipboard-read; clipboard-write" /></div> <div className="p-3 bg-white border-t border-gray-100 flex-shrink-0 flex justify-center"><button onClick={() => setShowCompressTool(false)} className="w-full max-w-sm py-3 rounded-xl bg-gray-800 text-white font-bold hover:bg-gray-900 transition">Close Tool</button></div> </div> </div> )}
            <div className={`relative w-full max-w-lg bg-white rounded-t-3xl shadow-2xl transform transition-transform duration-300 ease-out flex flex-col ${isVisible ? 'translate-y-0' : 'translate-y-full'}`} style={{ maxHeight: '92vh' }}>
                 <header className="p-6 flex items-start justify-between flex-shrink-0 border-b border-gray-100"><div><h2 className="text-2xl font-bold text-gray-900 tracking-tight">{initialData ? "Edit Details" : "New Profile"}</h2><p className="text-sm text-gray-500 mt-1">{initialData ? "Update existing information." : "Create a new follow-up profile."}</p></div><button onClick={onClose} className="p-2 rounded-full text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-colors"><CloseIcon className="w-6 h-6" /></button></header>
                <div className="p-6 space-y-6 overflow-y-auto custom-scrollbar">
                    <div className="flex flex-col items-center space-y-3 pb-2"><div className="relative group"><div className="w-28 h-28 rounded-full bg-gray-50 flex items-center justify-center border-2 border-dashed border-gray-300 overflow-hidden group-hover:border-teal-400 transition-colors">{formData.avatarUrl ? ( <img src={formData.avatarUrl} alt="Avatar" className="w-full h-full object-cover" /> : ( <UserIcon className="w-12 h-12 text-gray-300 group-hover:text-teal-400 transition-colors" /> )}</div><input type="file" ref={fileInputRef} onChange={handleImageUpload} accept="image/*" className="hidden" /><button onClick={triggerFileSelect} className="absolute bottom-0 right-0 w-9 h-9 bg-teal-600 rounded-full border-2 border-white flex items-center justify-center text-white shadow-md hover:bg-teal-700 transition transform hover:scale-105"><CameraIcon className="w-5 h-5" /></button></div><div className="text-center"><p className="text-xs text-gray-400 font-medium">Upload photo</p><p className="text-[10px] text-teal-600 font-medium mt-0.5">Upload closeup photo for better visibility</p></div></div>
                    <div className="space-y-5">
                        <div><label htmlFor="name" className={labelClasses}>Full Name</label><input id="name" type="text" placeholder="e.g. Rahul Sharma" className={inputClasses} value={formData.name} onChange={handleChange} onFocus={handleInputFocus} onBlur={handleInputBlur} /></div>
                        <div><label htmlFor="mobile" className={labelClasses}>Mobile Number</label><div className="relative"><span className="absolute inset-y-0 left-0 flex items-center pl-4 text-gray-500 font-medium pointer-events-none select-none">+91<span className="h-4 w-px bg-gray-300 mx-3"></span></span><input id="mobile" type="tel" placeholder="98765 43210" className={`${inputClasses} pl-[4.5rem] tracking-wide`} value={formData.mobile} onChange={(e) => { const val = e.target.value.replace(/\D/g, '').slice(0, 10); setFormData(prev => ({ ...prev, mobile: val })); }} onFocus={handleInputFocus} onBlur={handleInputBlur} /></div></div>
                        {!initialData && ( <> <div><label htmlFor="interaction" className={labelClasses}>Initial Interaction</label><textarea id="interaction" rows={3} placeholder="What did you discuss first?" className={`${inputClasses} resize-none`} value={formData.interaction} onChange={handleChange} onFocus={handleInputFocus} onBlur={handleInputBlur}></textarea></div> <div><label htmlFor="follow-up-date" className={labelClasses}>Next Follow-up Date</label><div className="relative"><input id="follow-up-date" type="date" className={inputClasses} value={formData['follow-up-date']} onChange={handleChange} onFocus={handleInputFocus} onBlur={handleInputBlur} /></div></div> </> )}
                    </div>
                    <div className="border-t border-gray-100 pt-4"><button type="button" onClick={() => setShowExtraDetails(!showExtraDetails)} className="w-full flex justify-between items-center py-2 text-sm font-semibold text-teal-700 hover:text-teal-800 transition-colors"><span>{showExtraDetails ? 'Hide additional details' : 'Add more details'}</span><div className={`p-1 rounded-full bg-teal-50 transition-transform duration-300 ${showExtraDetails ? 'rotate-180' : ''}`}><ChevronDownIcon className="w-5 h-5" /></div></button></div>
                    {/* Updated container to handle overflow-visible after transition */}
                    <div className={`transition-all duration-500 ease-in-out ${showExtraDetails ? 'max-h-[3000px] opacity-100' : 'max-h-0 opacity-0'} ${overflowVisible ? 'overflow-visible' : 'overflow-hidden'}`}>
                        <ExtraDetailsFields 
                            formData={formData} 
                            handleChange={handleChange} 
                            gmapStatus={gmapStatus} 
                            dropdownOptions={dropdownOptions}
                            setIsDropdownActive={setIsDropdownActive}
                            onInputFocus={handleInputFocus}
                            onInputBlur={handleInputBlur}
                        />
                    </div>
                    <div className="h-6"></div> 
                </div>
                <footer className={`px-6 py-5 bg-white border-t border-gray-100 rounded-b-3xl flex-col gap-3 flex-shrink-0 shadow-[0_-10px_40px_rgba(0,0,0,0.03)] z-10 ${shouldHideFooter ? 'hidden md:flex' : 'flex'}`}><button onClick={handleSubmit} disabled={isProcessing} className="w-full py-3.5 px-4 rounded-xl text-white font-bold text-center bg-teal-600 hover:bg-teal-700 active:bg-teal-800 transition-all shadow-lg shadow-teal-200 transform hover:-translate-y-0.5 disabled:opacity-70 disabled:cursor-not-allowed">{isProcessing ? "Processing..." : (initialData ? "Save Changes" : "Create Profile")}</button><button onClick={onClose} disabled={isProcessing} className="w-full py-3 text-gray-500 font-semibold text-center hover:text-gray-800 transition-colors disabled:opacity-50">Cancel</button></footer>
            </div>
        </div>
    );
};