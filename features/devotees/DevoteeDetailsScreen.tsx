import React, { useState } from 'react';
import { Devotee } from '../../types';
import { ArrowLeftIcon, PencilIcon, WhatsAppIcon, PhoneIcon, MessageTextIcon, UserIcon, CalendarIcon, TagIcon, SparklesIcon, DevoteesIcon, FilterIcon, PinIcon, FaceSmileIcon, MailIcon } from '../../components/icons';
import { formatDateDDMMYYYY } from '../../utils/date';
import { getDisplayName } from '../../utils/devotee';
import { AddNewDevoteeForm } from './AddNewDevoteeForm';

const DetailSection: React.FC<{ title: string, children?: React.ReactNode }> = ({ title, children }) => ( <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 space-y-4"> <h3 className="text-base font-bold text-teal-700 uppercase tracking-wider mb-2">{title}</h3> <div className="space-y-4">{children}</div> </div> );

const TagBadge: React.FC<{ label: string, colorClass?: string, style?: React.CSSProperties }> = ({ label, colorClass = "bg-teal-50 text-teal-700 border-teal-100", style }) => (
    <span style={style} className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${colorClass} shadow-sm`}>
        {label}
    </span>
);

const DetailRow: React.FC<{ icon: React.ReactNode, label: string, value?: string, isLink?: boolean, isTags?: boolean }> = ({ icon, label, value, isLink, isTags }) => { 
    if (!value) return null; 
    return ( 
        <div className="flex items-start"> 
            <div className="text-gray-400 mt-0.5 w-6 h-6 flex-shrink-0">{icon}</div> 
            <div className="ml-4 flex-1 overflow-hidden"> 
                <p className="text-sm text-gray-500 font-medium">{label}</p> 
                {isTags ? (
                    <div className="flex flex-wrap gap-2 mt-1.5">
                        {value.split(',').map(s => s.trim()).filter(Boolean).map(tag => (
                            <TagBadge key={tag} label={tag} colorClass={label === 'Skills' ? "bg-orange-50 text-orange-700 border-orange-100" : "bg-teal-50 text-teal-700 border-teal-100"} />
                        ))}
                    </div>
                ) : isLink ? (
                    <a href={value} target="_blank" rel="noreferrer" className="text-base font-medium text-blue-600 hover:underline truncate block mt-0.5">{value}</a> 
                ) : (
                    <p className="text-base font-medium text-gray-900 break-words mt-0.5">{value}</p>
                )} 
            </div> 
        </div> 
    ); 
};

export const DevoteeDetailsScreen: React.FC<{ devotee: Devotee; onBack: () => void; onUpdateDevotee: (updatedDevotee: Devotee) => void }> = ({ devotee, onBack, onUpdateDevotee }) => {
    const [isEditing, setIsEditing] = useState(false);
    const handleUpdate = (data: any, isEdit: boolean) => { onUpdateDevotee(data); };

    const renderLabels = () => {
        if (!devotee.labels) return null;
        const labelList = Object.entries(devotee.labels) as [string, { name: string, color: string }][];
        if (labelList.length === 0) return null;

        return (
            <div className="flex flex-wrap gap-2 mt-3 justify-center">
                {labelList.map(([id, label]) => (
                    <TagBadge 
                        key={id} 
                        label={label.name} 
                        style={{ backgroundColor: `${label.color}15`, color: label.color, borderColor: `${label.color}30` }}
                    />
                ))}
            </div>
        );
    };

    return (
        <div className="fixed inset-0 z-[100] bg-gray-50">
            <div className="absolute inset-0 overflow-y-auto animate-fade-in pb-10 custom-scrollbar">
                <div className="relative">
                    <div className="absolute top-4 left-4 z-10"><button onClick={onBack} className="p-2 bg-black/20 hover:bg-black/30 backdrop-blur-md rounded-full text-white transition-all"><ArrowLeftIcon className="w-6 h-6" /></button></div>
                    <div className="absolute top-4 right-4 z-10"><button onClick={() => setIsEditing(true)} className="p-2 bg-black/20 hover:bg-black/30 backdrop-blur-md rounded-full text-white transition-all hover:bg-teal-500"><PencilIcon className="w-5 h-5" /></button></div>
                    <div className="h-32 bg-gradient-to-r from-teal-500 to-emerald-600"></div>
                    <div className="px-6 relative -mt-16 mb-4 flex flex-col items-center">
                        <div className="w-32 h-32 rounded-full border-4 border-white bg-white shadow-lg overflow-hidden flex items-center justify-center">
                            {devotee.avatarUrl ? <img src={devotee.avatarUrl} alt={devotee.name} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-teal-50 flex items-center justify-center text-teal-600 text-4xl font-bold">{devotee.avatarInitial}</div>}
                        </div>
                        <h1 className="text-3xl font-bold text-gray-900 mt-3 text-center">{getDisplayName(devotee)}</h1>
                        <div className="flex items-center gap-2 mt-1">
                            <span className="inline-block w-2.5 h-2.5 bg-green-500 rounded-full"></span>
                            <span className="text-base text-gray-500 font-medium">Active Devotee</span>
                        </div>
                        
                        {/* Assigned Labels Badges */}
                        {renderLabels()}

                        <div className="flex items-center gap-4 mt-6 w-full justify-center max-w-sm">
                            <button onClick={() => devotee.mobile && window.open(`https://wa.me/91${devotee.mobile.replace(/\D/g,'')}`)} className="flex-1 flex flex-col items-center gap-1 p-2 rounded-xl hover:bg-gray-100 transition-colors"><div className="w-12 h-12 bg-green-100 text-green-600 rounded-full flex items-center justify-center"><WhatsAppIcon className="w-6 h-6" /></div><span className="text-sm font-medium text-gray-600 mt-1">WhatsApp</span></button>
                            <button onClick={() => devotee.mobile && window.open(`tel:${devotee.mobile}`)} className="flex-1 flex flex-col items-center gap-1 p-2 rounded-xl hover:bg-blue-100 transition-colors"><div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center"><PhoneIcon className="w-6 h-6" /></div><span className="text-sm font-medium text-gray-600 mt-1">Call</span></button>
                            <button className="flex-1 flex flex-col items-center gap-1 p-2 rounded-xl hover:bg-indigo-100 transition-colors"><div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center"><MessageTextIcon className="w-6 h-6" /></div><span className="text-sm font-medium text-gray-600 mt-1">Message</span></button>
                        </div>
                    </div>
                </div>
                <div className="px-4 space-y-4 max-w-2xl mx-auto">
                    <DetailSection title="Personal Info">
                        <DetailRow icon={<UserIcon className="w-6 h-6" />} label="Gender" value={devotee.gender} />
                        <DetailRow icon={<UserIcon className="w-6 h-6" />} label="Marital Status" value={devotee['marital-status']} />
                        <DetailRow icon={<CalendarIcon className="w-6 h-6" />} label="Birthday" value={formatDateDDMMYYYY(devotee.birthday)} />
                        <DetailRow icon={<UserIcon className="w-6 h-6" />} label="Age" value={devotee.age ? `${devotee.age} years` : undefined} />
                        <DetailRow icon={<TagIcon className="w-6 h-6" />} label="Category" value={devotee.category} />
                    </DetailSection>
                    <DetailSection title="Spiritual Info">
                        <DetailRow icon={<SparklesIcon className="w-6 h-6" />} label="Initiation" value={devotee.initiation} />
                        {devotee['initiated-name'] && <DetailRow icon={<UserIcon className="w-6 h-6" />} label="Initiated Name" value={devotee['initiated-name']} />}
                        {devotee['initiation-date'] && <DetailRow icon={<CalendarIcon className="w-6 h-6" />} label="1st Initiation Date" value={formatDateDDMMYYYY(devotee['initiation-date'])} />}
                        {devotee['initiated-by'] && <DetailRow icon={<UserIcon className="w-6 h-6" />} label="Initiated By" value={devotee['initiated-by']} />}
                        {devotee['2nd-initiation-date'] && <DetailRow icon={<CalendarIcon className="w-6 h-6" />} label="2nd Initiation Date" value={formatDateDDMMYYYY(devotee['2nd-initiation-date'])} />}
                        {devotee['2nd-initiated-by'] && <DetailRow icon={<UserIcon className="w-6 h-6" />} label="2nd Initiated By" value={devotee['2nd-initiated-by']} />}
                        <DetailRow icon={<DevoteesIcon className="w-6 h-6" />} label="Group" value={devotee.group} />
                        <DetailRow icon={<FilterIcon className="w-6 h-6" />} label="Chanting" value={devotee.chanting} />
                        <DetailRow icon={<TagIcon className="w-6 h-6" />} label="Services" value={devotee.services} isTags={true} />
                        <DetailRow icon={<PinIcon className="w-6 h-6" />} label="Place of Preaching" value={devotee['preaching-place']} />
                        <DetailRow icon={<TagIcon className="w-6 h-6" />} label="Skills" value={devotee.skill} isTags={true} />
                    </DetailSection>
                    <DetailSection title="Professional & Interests">
                        <DetailRow icon={<UserIcon className="w-6 h-6" />} label="Profession" value={devotee.profession} />
                        <DetailRow icon={<UserIcon className="w-6 h-6" />} label="Profession Details" value={devotee['profession-details']} />
                        <DetailRow icon={<FaceSmileIcon className="w-6 h-6" />} label="Hobbies" value={devotee.hobby} />
                    </DetailSection>
                    <DetailSection title="Contact & Address">
                        <DetailRow icon={<PhoneIcon className="w-6 h-6" />} label="Mobile" value={devotee.mobile} />
                        <DetailRow icon={<MailIcon className="w-6 h-6" />} label="Email" value={devotee['email-extra']} />
                        <DetailRow icon={<PinIcon className="w-6 h-6" />} label="Current Address" value={devotee['current-address']} />
                        <DetailRow icon={<PinIcon className="w-6 h-6" />} label="Permanent Address" value={devotee['permanent-address']} />
                        <DetailRow icon={<PinIcon className="w-6 h-6" />} label="City" value={devotee.city} />
                        <DetailRow icon={<PinIcon className="w-6 h-6" />} label="Hometown" value={devotee.hometown} />
                        <DetailRow icon={<PinIcon className="w-6 h-6" />} label="Google Map" value={devotee.gmap} isLink={true} />
                    </DetailSection>
                    {devotee.about && ( 
                        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
                            <h3 className="text-base font-bold text-teal-700 uppercase tracking-wider mb-2">About</h3>
                            <p className="text-gray-800 leading-relaxed text-base">{devotee.about}</p>
                        </div> 
                    )}
                </div>
            </div>
            <AddNewDevoteeForm isVisible={isEditing} onClose={() => setIsEditing(false)} onSave={handleUpdate} initialData={devotee}/>
        </div>
    );
}