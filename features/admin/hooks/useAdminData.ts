import { useState, useEffect, useMemo } from 'react';
import { ref, onValue } from 'firebase/database';
import { db } from '../../../firebase-config';
import { Devotee, MasterDataRequest } from '../../../types';

export type Facilitator = {
    uid: string;
    name: string;
    email: string;
    mobile: string;
    avatarUrl?: string;
    group?: string;
    devoteeCount: number;
    lastActive?: string;
};

export const useAdminData = (isAdmin: boolean) => {
    const [allData, setAllData] = useState<any>(null);
    const [masterRequests, setMasterRequests] = useState<MasterDataRequest[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!isAdmin) {
            setIsLoading(false);
            return;
        }

        // Listen for users
        const usersRef = ref(db, 'users');
        const unsubUsers = onValue(usersRef, 
            (snapshot) => {
                setAllData(snapshot.val());
                setIsLoading(false);
            },
            (err) => {
                console.error("User Fetch Error:", err);
                setError(err.message);
                setIsLoading(false);
            }
        );

        // Listen for centralized requests
        const requestsRef = ref(db, 'master_data/requests');
        const unsubRequests = onValue(requestsRef, (snapshot) => {
            const data = snapshot.val();
            if (data) {
                const reqList = Object.keys(data).map(id => ({
                    ...data[id],
                    id
                }));
                reqList.sort((a, b) => {
                    const timeA = a.timestamp ? (typeof a.timestamp === 'number' ? a.timestamp : new Date(a.timestamp).getTime()) : 0;
                    const timeB = b.timestamp ? (typeof b.timestamp === 'number' ? b.timestamp : new Date(b.timestamp).getTime()) : 0;
                    return timeB - timeA;
                });
                setMasterRequests(reqList);
            } else {
                setMasterRequests([]);
            }
        });

        return () => {
            unsubUsers();
            unsubRequests();
        };
    }, [isAdmin]);

    const { facilitators, globalDevotees } = useMemo(() => {
        if (!allData) return { facilitators: [], globalDevotees: [] };

        const facList: Facilitator[] = [];
        const devList: Devotee[] = [];

        Object.entries(allData).forEach(([uid, userData]: [string, any]) => {
            const profile = userData.profile || {};
            
            // --- STATUS GUARD ---
            const isAdminAccount = profile.email === "hariomkb@gmail.com";
            const status = profile.status;
            const isApproved = isAdminAccount || !status || status === 'approved';
            
            if (!isApproved) return; 

            const devoteesMap = userData.devotees || {};
            const count = Object.keys(devoteesMap).length;

            facList.push({
                uid,
                name: profile.name || "Unknown Facilitator",
                email: profile.email || "",
                mobile: profile.mobile || "",
                avatarUrl: profile.avatarUrl,
                group: profile.group,
                devoteeCount: count,
                lastActive: "Active" 
            });

            Object.entries(devoteesMap).forEach(([devId, devData]: [string, any]) => {
                devList.push({
                    id: devId,
                    ...devData,
                    facilitatorId: uid,
                    facilitatorName: profile.name || "Unknown"
                });
            });
        });

        facList.sort((a, b) => b.devoteeCount - a.devoteeCount);
        return { facilitators: facList, globalDevotees: devList };
    }, [allData]);

    return { facilitators, globalDevotees, globalRequests: masterRequests, isLoading, error };
};