import { useState, useEffect, useRef, useMemo } from 'react';
import { ref, onValue, push, set, update, remove } from 'firebase/database';
import { db, auth } from '../../../firebase-config';
import { Devotee, Category } from '../../../types';
import { generateAuditTrail } from '../../../utils/audit';

export const useDevotees = (userUid: string, onDataLoaded?: () => void) => {
    const [devotees, setDevotees] = useState<Devotee[]>([]);
    const initialLoadRef = useRef(true);

    useEffect(() => {
        const devoteesRef = ref(db, `users/${userUid}/devotees`);
        const unsubscribe = onValue(devoteesRef, (snapshot) => {
            const data = snapshot.val();
            if (data) {
                const loadedDevotees = Object.keys(data).map(key => ({ 
                    id: key, 
                    ...data[key],
                    facilitatorId: data[key].facilitatorId || userUid 
                }));
                setDevotees(loadedDevotees);
            } else {
                setDevotees([]);
            }
            if (initialLoadRef.current) {
                initialLoadRef.current = false;
                if (onDataLoaded) onDataLoaded();
            }
        });
        return () => unsubscribe();
    }, [userUid, onDataLoaded]);

    const logSystemMessage = async (targetUid: string, devoteeId: string, text: string, senderName: string) => {
        const now = new Date();
        await push(ref(db, `users/${targetUid}/devotees/${devoteeId}/messages`), {
            text,
            sender: 'them', // System messages are 'them' style or handled via type
            type: 'system',
            senderName,
            timestamp: now.toISOString(),
            time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' })
        });
    };

    const handleAddOrUpdateDevotee = async (devoteeData: any, isEdit: boolean, editorName: string, targetUid?: string, oldDevotee?: Devotee) => {
        const uidToUse = (isEdit && devoteeData.facilitatorId) ? devoteeData.facilitatorId : (targetUid || userUid);
        
        if (isEdit && devoteeData.id) {
            // Audit logic
            const sourceOfTruth = oldDevotee || devotees.find(d => d.id === devoteeData.id);
            if (sourceOfTruth) {
                const auditTrail = generateAuditTrail(sourceOfTruth, devoteeData, editorName);
                if (auditTrail) {
                    await logSystemMessage(uidToUse, devoteeData.id, auditTrail, editorName);
                }
            }

            const { id, ...cleanData } = devoteeData;
            cleanData.facilitatorId = uidToUse;
            await update(ref(db, `users/${uidToUse}/devotees/${id}`), cleanData);
        } else {
            const newDevoteeRef = push(ref(db, `users/${uidToUse}/devotees`));
            const now = new Date();
            let finalData = { 
                ...devoteeData,
                facilitatorId: uidToUse
            };
            if (devoteeData.interaction) {
                finalData.lastInteractionTime = now.toISOString();
                finalData.lastMessage = devoteeData.interaction;
            }
            await set(newDevoteeRef, finalData);
            
            if (devoteeData.interaction) {
                await push(ref(db, `users/${uidToUse}/devotees/${newDevoteeRef.key}/messages`), {
                    text: devoteeData.interaction,
                    sender: 'me',
                    timestamp: now.toISOString(),
                    time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                });
            }
            if (devoteeData['follow-up-date']) {
                const dueDate = `${devoteeData['follow-up-date']}T09:00`;
                await push(ref(db, `users/${uidToUse}/devotees/${newDevoteeRef.key}/tasks`), {
                    text: devoteeData.interaction ? `Follow up: ${devoteeData.interaction}` : "Scheduled Follow up",
                    completed: false,
                    dueDate
                });
            }
        }
    };

    const handleBulkDelete = (selectedIds: Set<string>, targetUid?: string) => {
        const uidToUse = targetUid || userUid;
        selectedIds.forEach(id => remove(ref(db, `users/${uidToUse}/devotees/${id}`)));
    };

    const handlePinSelected = (selectedIds: Set<string>) => {
        selectedIds.forEach(id => {
            const d = devotees.find(dev => dev.id === id);
            if (d) update(ref(db, `users/${userUid}/devotees/${id}`), { pinned: !d.pinned });
        });
    };

    const handleBulkUpdate = async (selectedIds: Set<string>, field: string, value: any, lookupSource: Devotee[], editorName: string) => {
        const updates: any = {};
        
        for (const id of Array.from(selectedIds)) {
            const item = lookupSource.find(d => d.id === id);
            
            if (item && (item as any).isFacilitator) {
                updates[`users/${id}/profile/${field}`] = value;
            } else {
                const facId = item?.facilitatorId || userUid;
                updates[`users/${facId}/devotees/${id}/${field}`] = value;
                
                // Add Audit Log for each record
                const oldVal = item ? item[field] : "Empty";
                const auditTrail = `${editorName} performed bulk update: ${field} changed to "${value}"`;
                await logSystemMessage(facId, id, auditTrail, editorName);
            }
        }

        if (Object.keys(updates).length > 0) {
            await update(ref(db), updates);
        }
    };

    const handleBulkLabel = async (selectedIds: Set<string>, labels: Category[], lookupSource: Devotee[] = [], editorName: string) => {
        const batchUpdates: any = {};
        const labelsRecord: Record<string, { name: string, color: string }> = {};
        
        labels.forEach(l => {
            labelsRecord[l.id] = { name: l.name, color: l.color };
        });

        const labelNames = labels.map(l => l.name).join(', ');

        for (const id of Array.from(selectedIds)) {
            const existing = devotees.find(d => d.id === id);
            
            if (existing) {
                batchUpdates[`${id}/hasTag`] = labels.length > 0;
                batchUpdates[`${id}/labels`] = labels.length > 0 ? labelsRecord : null;
                
                // Audit labels change
                const auditTrail = `${editorName} updated labels: ${labels.length > 0 ? labelNames : 'Removed all labels'}`;
                await logSystemMessage(userUid, id, auditTrail, editorName);
            } else {
                const sourceData = lookupSource.find(item => item.id === id);
                if (sourceData) {
                    const newRef = ref(db, `users/${userUid}/devotees/${id}`);
                    const newRecord = {
                        id,
                        name: sourceData.name,
                        avatarInitial: (sourceData.name || "?").charAt(0).toUpperCase(),
                        pinned: false,
                        hasTag: labels.length > 0,
                        labels: labels.length > 0 ? labelsRecord : null,
                        facilitatorId: userUid,
                        facilitatorName: 'System'
                    };
                    await set(newRef, newRecord);

                    const auditTrail = `${editorName} imported to list with labels: ${labelNames}`;
                    await logSystemMessage(userUid, id, auditTrail, editorName);
                }
            }
        }

        if (Object.keys(batchUpdates).length > 0) {
            await update(ref(db, `users/${userUid}/devotees`), batchUpdates);
        }
    };

    return {
        devotees,
        handleAddOrUpdateDevotee,
        handleBulkDelete,
        handlePinSelected,
        handleBulkLabel,
        handleBulkUpdate
    };
};