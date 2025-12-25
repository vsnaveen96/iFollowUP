import React, { useState, useEffect } from 'react';
import { auth, db } from './firebase-config';
import { onAuthStateChanged, User } from "firebase/auth";
import { ref, onValue } from "firebase/database";
import { SplashScreen } from "./ui/splash/SplashScreen";
import { LoginRegisterScreen } from "./auth/LoginRegisterScreen";
import { MainLayout } from "./layout/MainLayout";
import { PendingApprovalScreen } from "./ui/PendingApprovalScreen";
import { UserStatus } from './types';

export const App = () => {
    const [user, setUser] = useState<User | null>(null);
    const [userStatus, setUserStatus] = useState<UserStatus | null>(null);
    const [loading, setLoading] = useState(true);
    const [animationDone, setAnimationDone] = useState(false);
    const [dataReady, setDataReady] = useState(false);

    useEffect(() => {
        let statusUnsubscribe: () => void = () => {};

        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            setUser(currentUser);
            
            if (currentUser) {
                // Listen to user's profile status
                const statusRef = ref(db, `users/${currentUser.uid}/profile/status`);
                statusUnsubscribe = onValue(statusRef, (snapshot) => {
                    const status = snapshot.val();
                    // Backward compatibility: If status doesn't exist, assume approved
                    setUserStatus(status || 'approved');
                    setLoading(false);
                }, (error) => {
                    console.error("Error fetching status:", error);
                    setUserStatus('approved'); // Fallback to approved on error to avoid soft-lock
                    setLoading(false);
                });
            } else {
                statusUnsubscribe();
                setUserStatus(null);
                setAnimationDone(false);
                setDataReady(false);
                setLoading(false);
            }
        });

        return () => {
            unsubscribe();
            statusUnsubscribe();
        };
    }, []);

    if (loading) return (<div className="min-h-screen flex items-center justify-center bg-gray-100"><div className="animate-spin rounded-full h-12 w-12 border-t-2 border-teal-500"></div></div>);
    
    if (!user) return <LoginRegisterScreen />;

    // Facilitator Approval Guard
    const isAdminEmail = user?.email === "hariomkb@gmail.com";
    if (userStatus === 'pending' && !isAdminEmail) {
        return <PendingApprovalScreen userName={user.displayName || ""} />;
    }
    
    return (
        <>
            {(!animationDone || !dataReady) && <SplashScreen onAnimationComplete={() => setAnimationDone(true)} userName={user.displayName || ""} />}
            <div className={(!animationDone || !dataReady) ? 'hidden' : 'block h-full'}>
                <MainLayout user={user} onDataLoaded={() => setDataReady(true)} />
            </div>
        </>
    );
}
export default App;