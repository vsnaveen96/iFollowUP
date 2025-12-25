import { useState } from 'react';
// @ts-ignore
import { jsPDF } from 'jspdf';
import { Devotee } from '../../../types';
import { getDisplayName } from '../../../utils/devotee';
import { formatDateDDMMYYYY } from '../../../utils/date';
import { getDataUrl } from '../../../utils/pdf';

export const useDevoteeExport = () => {
    const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

    const generatePDF = async (
        devotees: Devotee[], 
        selectedDevoteeIds: Set<string>, 
        layoutType: 'mobile' | 'desktop', 
        action: 'download' | 'share',
        clearSelection: () => void,
        closeModal: () => void
    ) => {
        setIsGeneratingPDF(true);
        try {
            const doc = new jsPDF();
            const selected = devotees.filter(d => selectedDevoteeIds.has(d.id));
            if (selected.length === 0) return;

            const pageWidth = doc.internal.pageSize.getWidth();
            const pageHeight = doc.internal.pageSize.getHeight();
            const margin = 10; 

            // Common Data Mapping
            const getDataSections = (d: Devotee) => [
                {
                    title: "Personal Details",
                    fields: [
                        ["Full Name", getDisplayName(d)],
                        ["Mobile", d.mobile],
                        ["Email", d['email-extra']],
                        ["Gender", d.gender],
                        ["Age", d.age ? `${d.age} years` : ''],
                        ["Marital Status", d['marital-status']],
                        ["Birthday", formatDateDDMMYYYY(d.birthday)],
                    ]
                },
                {
                    title: "Spiritual Status",
                    fields: [
                        ["Category", d.category],
                        ["Initiation", d.initiation],
                        d.initiation && d.initiation !== 'No' && d.initiation !== 'Select Initiation' ? ["Initiated Name", d['initiated-name']] : [null, null],
                        d.initiation && d.initiation !== 'No' && d.initiation !== 'Select Initiation' ? ["1st Initiation Date", formatDateDDMMYYYY(d['initiation-date'])] : [null, null],
                        d.initiation && d.initiation !== 'No' && d.initiation !== 'Select Initiation' ? ["Initiated By", d['initiated-by']] : [null, null],
                        d.initiation === 'Brahman' ? ["2nd Initiation Date", formatDateDDMMYYYY(d['2nd-initiation-date'])] : [null, null],
                        d.initiation === 'Brahman' ? ["2nd Initiated By", d['2nd-initiated-by']] : [null, null],
                        ["Group", d.group],
                        ["Chanting", d.chanting],
                        ["Services", d.services],
                        ["Preaching Place", d['preaching-place']],
                        ["Skills", d.skill],
                    ]
                },
                {
                    title: "Professional & Interests",
                    fields: [
                        ["Profession", d.profession],
                        ["Details", d['profession-details']],
                        ["Hobbies", d.hobby],
                    ]
                },
                {
                    title: "Contact & Location",
                    fields: [
                        ["City", d.city],
                        ["Hometown", d.hometown],
                        ["Current Address", d['current-address']],
                        ["Permanent Address", d['permanent-address']],
                        ["Google Map", d.gmap] 
                    ]
                },
                {
                    title: "Notes",
                    fields: [["About", d.about]]
                }
            ];

            if (layoutType === 'mobile') {
                for (let i = 0; i < selected.length; i++) {
                    if (i > 0) doc.addPage();
                    const d = selected[i];
                    
                    // --- HEADER ---
                    (doc as any).setFillColor(13, 148, 136); // Teal
                    doc.rect(0, 0, pageWidth, 30, 'F');
                    
                    // Avatar
                    const avatarY = 18;
                    const avatarSize = 24;
                    const imgData = d.avatarUrl ? await getDataUrl(d.avatarUrl) : null;
                    
                    if (imgData) {
                        doc.setDrawColor(255);
                        doc.setLineWidth(1);
                        doc.setFillColor(255);
                        (doc as any).roundedRect((pageWidth/2)-(avatarSize/2), avatarY, avatarSize, avatarSize, 3, 3, 'FD'); 
                        doc.addImage(imgData, 'JPEG', (pageWidth/2)-(avatarSize/2)+0.5, avatarY+0.5, avatarSize-1, avatarSize-1);
                    } else {
                        doc.setFillColor(255);
                        doc.circle(pageWidth/2, avatarY + (avatarSize/2), avatarSize/2, 'F');
                        (doc as any).setTextColor(13, 148, 136);
                        doc.setFontSize(14);
                        doc.setFont("helvetica", "bold");
                        doc.text(d.avatarInitial || "", pageWidth/2, avatarY + (avatarSize/2) + 1.5, { align: 'center' });
                    }

                    let y = 55;
                    
                    // Name
                    (doc as any).setTextColor(30);
                    doc.setFontSize(18);
                    doc.setFont("helvetica", "bold");
                    doc.text(getDisplayName(d), pageWidth/2, 48, { align: 'center' });
                    
                    // Sections
                    const sections = getDataSections(d);
                    
                    for(const section of sections) {
                        const validFields = section.fields.filter(f => f[1]);
                        if(validFields.length === 0) continue;

                        if (y > pageHeight - 20) { doc.addPage(); y = 20; }

                        (doc as any).setFillColor(240, 253, 250);
                        (doc as any).roundedRect(margin, y, pageWidth - (margin*2), 6, 1.5, 1.5, 'F');
                        (doc as any).setTextColor(13, 148, 136);
                        doc.setFontSize(9);
                        doc.setFont("helvetica", "bold");
                        (doc as any).text(section.title.toUpperCase(), margin + 3, y + 4.2);
                        y += 10;

                        doc.setFontSize(9); 
                        validFields.forEach(([label, value]) => {
                            if (!label) return;
                            if (y > pageHeight - 15) { doc.addPage(); y = 20; }
                            
                            (doc as any).setTextColor(100);
                            doc.setFont("helvetica", "normal");
                            (doc as any).text(label, margin + 4, y);
                            
                            (doc as any).setTextColor(0);
                            doc.setFont("helvetica", "medium");
                            const valStr = String(value);
                            const splitVal = doc.splitTextToSize(valStr, pageWidth - (margin*2) - 50);
                            (doc as any).text(splitVal, margin + 50, y);
                            
                            y += (splitVal.length * 4) + 2; 
                        });
                        y += 3;
                    }
                    
                    doc.setFontSize(7);
                    (doc as any).setTextColor(150);
                    (doc as any).text("iFollowUp Profile Export", pageWidth/2, pageHeight - 8, { align: 'center' });
                }
            } else {
                // DESKTOP
                const colWidth = (pageWidth - (margin * 3)) / 2;
                let col = 0;
                let y = 20;
                
                doc.setFontSize(14);
                (doc as any).setTextColor(13, 148, 136);
                (doc as any).text("Devotee List Export", margin, 15);
                
                const calculateCardHeight = (d: Devotee) => {
                    let h = 25; 
                    const sections = getDataSections(d);
                    doc.setFontSize(8); 
                    sections.forEach(section => {
                        const validFields = section.fields.filter(f => f[1]);
                        if(validFields.length === 0) return;
                        h += 4; 
                        validFields.forEach(([label, value]) => {
                            if (!label) return;
                            const valStr = String(value);
                            const labelW = doc.getTextWidth(label + ": ");
                            const splitVal = doc.splitTextToSize(valStr, colWidth - 20 - labelW);
                            if (splitVal.length === 1 && doc.getTextWidth(valStr) < (colWidth - 20 - labelW)) {
                                h += 4;
                            } else {
                                h += 4 + ((splitVal.length - 1) * 3);
                            }
                        });
                        h += 2;
                    });
                    return h + 5;
                };

                for (let i = 0; i < selected.length; i++) {
                    const d = selected[i];
                    const cardHeight = calculateCardHeight(d);
                    
                    if (y + cardHeight > pageHeight - 10) {
                        if (col === 0) {
                            col = 1;
                            y = 20;
                        } else {
                            doc.addPage();
                            col = 0;
                            y = 20;
                        }
                    }
                    
                    const x = margin + (col * (colWidth + margin));
                    const cardStartY = y;
                    const contentX = x + 5;
                    
                    y += 10;
                    const imgData = d.avatarUrl ? await getDataUrl(d.avatarUrl) : null;
                    if (imgData) {
                        doc.addImage(imgData, 'JPEG', contentX, y-5, 10, 10);
                    } else {
                        (doc as any).setFillColor(240, 253, 250);
                        doc.circle(contentX + 5, y, 5, 'F');
                        (doc as any).setTextColor(13, 148, 136);
                        doc.setFontSize(8);
                        doc.setFont("helvetica", "bold");
                        (doc as any).text(d.avatarInitial || "", contentX + 5, y + 2, { align: 'center' });
                    }
                    
                    (doc as any).setTextColor(0);
                    doc.setFontSize(12);
                    doc.setFont("helvetica", "bold");
                    (doc as any).text(getDisplayName(d), contentX + 15, y + 2);
                    
                    y += 8;
                    doc.setDrawColor(230);
                    doc.line(x, y, x + colWidth, y);
                    y += 5;

                    const sections = getDataSections(d);
                    doc.setFontSize(8);
                    
                    sections.forEach(section => {
                        const validFields = section.fields.filter(f => f[1]);
                        if(validFields.length === 0) return;
                        
                        (doc as any).setTextColor(13, 148, 136);
                        doc.setFont("helvetica", "bold");
                        (doc as any).text(section.title.toUpperCase(), contentX, y);
                        y += 4;
                        
                        validFields.forEach(([label, value]) => {
                            if (!label) return;
                            (doc as any).setTextColor(100);
                            doc.setFont("helvetica", "normal");
                            (doc as any).text(label + ":", contentX, y);
                            
                            (doc as any).setTextColor(0);
                            const valStr = String(value);
                            const labelW = doc.getTextWidth(label + ": ");
                            const splitVal = doc.splitTextToSize(valStr, colWidth - 20 - labelW);
                            
                            if (splitVal.length === 1 && doc.getTextWidth(valStr) < (colWidth - 20 - labelW)) {
                                (doc as any).text(valStr, contentX + labelW + 2, y);
                                y += 4;
                            } else {
                                y += 4;
                                (doc as any).text(splitVal, contentX + 2, y);
                                y += (splitVal.length * 3) + 2;
                            }
                        });
                        y += 2;
                    });
                    
                    y += 5;
                    
                    const finalCardHeight = y - cardStartY;
                    doc.setDrawColor(200);
                    (doc as any).roundedRect(x, cardStartY, colWidth, finalCardHeight, 2, 2);
                    y += 5;
                }
            }

            if (action === 'download') {
                doc.save("iFollowUp_Export.pdf");
            } else {
                const blob = doc.output('blob');
                const file = new File([blob], "iFollowUp_Export.pdf", { type: "application/pdf" });
                if (navigator.canShare && navigator.canShare({ files: [file] })) {
                    try {
                        await navigator.share({ files: [file], title: 'Devotee Export' });
                    } catch (err: any) {
                        if (err.name !== 'AbortError') console.error("Share failed", err);
                    }
                } else {
                    doc.save("iFollowUp_Export.pdf");
                }
            }
        } catch (e) {
            console.error("PDF Generation Error", e);
            alert("Failed to generate PDF. Please try again.");
        } finally {
            setIsGeneratingPDF(false);
            closeModal();
            clearSelection();
        }
    };

    return { generatePDF, isGeneratingPDF };
};
