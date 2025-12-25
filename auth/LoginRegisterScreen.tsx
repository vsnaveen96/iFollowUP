import React, { useState } from "react";
import type { FormEvent } from "react";

import { auth, db } from "../firebase-config";
import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    updateProfile,
    sendPasswordResetEmail,
} from "firebase/auth";
import { ref, set, push, serverTimestamp } from "firebase/database";

import { FormWrapper } from "../ui/forms/FormWrapper";
import {
    MailIcon,
    LockIcon,
    UserIcon,
    PhoneIcon,
    EyeIcon,
    EyeSlashIcon,
    CheckIcon,
} from "../components/icons";

/* =========================
   LoginRegisterScreen
========================= */

export const LoginRegisterScreen: React.FC = () => {
    const [isLogin, setIsLogin] = useState<boolean>(true);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [name, setName] = useState("");
    const [mobile, setMobile] = useState("");

    const [showLoginPassword, setShowLoginPassword] = useState<boolean>(false);
    const [showRegPassword, setShowRegPassword] = useState<boolean>(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);

    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");
    const [resetSent, setResetSent] = useState(false);

    const commonInputClasses =
        "w-full pl-12 pr-4 py-3 bg-white/20 border border-white/70 rounded-full text-gray-800 placeholder-gray-600 focus:ring-2 focus:ring-white/40 focus:border-white/60 focus:bg-white/30 outline-none transition-all duration-300 shadow-inner shadow-black/5";

    const commonIconClasses = "h-5 w-5 text-gray-600";

    /* -------------------------
       Auth Handler
    ------------------------- */
    const handleAuth = async (e: FormEvent) => {
        e.preventDefault();
        setError("");
        setIsLoading(true);

        try {
            if (isLogin) {
                await signInWithEmailAndPassword(auth, email, password);
            } else {
                if (password !== confirmPassword) {
                    throw new Error("Passwords do not match.");
                }

                const userCredential = await createUserWithEmailAndPassword(
                    auth,
                    email,
                    password
                );

                if (name) {
                    await updateProfile(userCredential.user, {
                        displayName: name,
                    });
                }

                const isAdmin = email === "hariomkb@gmail.com";
                const role = isAdmin ? "admin" : "facilitator";
                const status = isAdmin ? "approved" : "pending";

                await set(
                    ref(
                        db,
                        `users/${userCredential.user.uid}/profile`
                    ),
                    {
                        name,
                        email,
                        mobile,
                        role,
                        status,
                        createdAt: new Date().toISOString(),
                    }
                );

                // For non-admin facilitators, create an access request
                if (!isAdmin) {
                    await push(ref(db, 'master_data/requests'), {
                        type: 'facilitator_approval',
                        requesterName: name,
                        facilitator_uid: userCredential.user.uid,
                        facilitator_email: email,
                        status: 'pending',
                        timestamp: serverTimestamp()
                    });
                }
            }
        } catch (err: any) {
            console.error("Auth error:", err);
            let userFriendlyMsg = err.message.replace("Firebase: ", "");
            
            // Map specific technical error codes to user-friendly text
            if (err.code === "auth/invalid-credential") {
                userFriendlyMsg = "Invalid email or password. Please try again.";
            } else if (err.code === "auth/user-not-found") {
                userFriendlyMsg = "No account found with this email.";
            } else if (err.code === "auth/wrong-password") {
                userFriendlyMsg = "Incorrect password.";
            }
            
            setError(userFriendlyMsg);
        } finally {
            setIsLoading(false);
        }
    };

    /* -------------------------
       Forgot Password
    ------------------------- */
    const handleForgotPassword = async () => {
        if (!email) {
            setError("Please enter your email address first.");
            return;
        }

        setIsLoading(true);
        setError("");

        try {
            await sendPasswordResetEmail(auth, email);
            setResetSent(true);
        } catch (err: any) {
            console.error("Reset error:", err);
            setError(err.message.replace("Firebase: ", ""));
        } finally {
            setIsLoading(false);
        }
    };

    /* =========================
       UI
    ========================= */
    return (
        <main className="relative min-h-screen w-full bg-gray-100 flex items-center justify-center p-4 overflow-hidden">
            <style>{`
                @keyframes fade-in {
                    from { opacity: 0; transform: translateY(10px) scale(0.98); }
                    to { opacity: 1; transform: translateY(0) scale(1); }
                }
                .animate-fade-in { animation: fade-in 0.6s ease-out forwards; }
            `}</style>

            <div className="absolute top-0 -left-1/4 w-96 h-96 bg-rose-400 rounded-full mix-blend-multiply filter blur-3xl opacity-60 animate-blob" />
            <div className="absolute top-0 -right-1/4 w-96 h-96 bg-sky-400 rounded-full mix-blend-multiply filter blur-3xl opacity-60 animate-blob animation-delay-2000" />
            <div className="absolute -bottom-1/4 left-1/4 w-96 h-96 bg-violet-400 rounded-full mix-blend-multiply filter blur-3xl opacity-60 animate-blob animation-delay-4000" />

            <div className="relative z-10 w-full max-w-md p-6 sm:p-8 space-y-6 bg-white/20 backdrop-blur-[40px] rounded-3xl border border-white/70 shadow-xl shadow-inner">
                <div className="flex flex-col items-center">
                    <h1 className="text-2xl font-bold text-gray-800 tracking-widest">
                        iFollowUp
                    </h1>
                </div>

                {isLogin ? (
                    <FormWrapper
                        title="Welcome Back"
                        description="Sign in to continue."
                        buttonText="Sign In"
                        onSubmit={handleAuth}
                        error={error}
                        isLoading={isLoading}
                        hideButton={resetSent}
                    >
                        {/* LOGIN FORM */}
                        <div className="relative">
                            <MailIcon className={`absolute left-4 top-3.5 ${commonIconClasses}`} />
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="you@example.com"
                                className={commonInputClasses}
                                required
                                disabled={resetSent}
                            />
                        </div>

                        {!resetSent && (
                            <div className="relative">
                                <LockIcon className={`absolute left-4 top-3.5 ${commonIconClasses}`} />
                                <input
                                    type={showLoginPassword ? "text" : "password"}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Password"
                                    className={`${commonInputClasses} pr-12`}
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowLoginPassword(!showLoginPassword)
                                    }
                                    className="absolute right-4 top-3.5"
                                >
                                    {showLoginPassword ? (
                                        <EyeSlashIcon className={commonIconClasses} />
                                    ) : (
                                        <EyeIcon className={commonIconClasses} />
                                    )}
                                </button>
                            </div>
                        )}

                        {!resetSent ? (
                            <div className="text-right">
                                <button
                                    type="button"
                                    onClick={handleForgotPassword}
                                    className="text-sm font-medium text-gray-600 hover:underline"
                                >
                                    Forgot Password?
                                </button>
                            </div>
                        ) : (
                            <div className="bg-teal-50 border rounded-2xl p-4 text-center space-y-3">
                                <CheckIcon className="mx-auto w-6 h-6 text-teal-600" />
                                <p className="text-xs text-teal-700">
                                    Reset link sent to <strong>{email}</strong>
                                </p>
                            </div>
                        )}
                    </FormWrapper>
                ) : (
                    <FormWrapper title="Create Account" description="Join us! It's quick and easy." buttonText="Create Account" onSubmit={handleAuth} error={error} isLoading={isLoading}>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none"><UserIcon className={commonIconClasses} /></div>
                            <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="Your Name" className={commonInputClasses} required />
                        </div>
                        <div className="relative flex items-center">
                            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none"><PhoneIcon className={commonIconClasses} /><span className="ml-2 pl-2 border-l border-white/30 text-gray-600">+91</span></div>
                            <input type="tel" value={mobile} onChange={e => setMobile(e.target.value)} placeholder="9876543210" maxLength={10} className="w-full pl-24 pr-4 py-3 bg-white/20 border border-white/70 rounded-full text-gray-800 placeholder-gray-600 focus:ring-2 focus:ring-white/40 focus:border-white/60 focus:bg-white/30 outline-none transition-all duration-300 shadow-inner shadow-black/5" required />
                        </div>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none"><MailIcon className={commonIconClasses} /></div>
                            <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" className={commonInputClasses} required />
                        </div>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none"><LockIcon className={commonIconClasses} /></div>
                            <input type={showRegPassword ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" className={`${commonInputClasses} pr-12`} required />
                            <button type="button" onClick={() => setShowRegPassword(!showRegPassword)} className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-600 hover:text-gray-800">{showRegPassword ? <EyeSlashIcon className={commonIconClasses} /> : <EyeIcon className={commonIconClasses} />}</button>
                        </div>
                         <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none"><LockIcon className={commonIconClasses} /></div>
                            <input type={showConfirmPassword ? 'text' : 'password'} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Confirm Password" className={`${commonInputClasses} pr-12`} required />
                            <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-600 hover:text-gray-800">{showConfirmPassword ? <EyeSlashIcon className={commonIconClasses} /> : <EyeIcon className={commonIconClasses} />}</button>
                        </div>
                    </FormWrapper>

                )}

                <div className="mt-6 text-center">
    <div className="relative inline-flex isolate p-1 bg-white/10 backdrop-blur-sm rounded-full border border-white/20">
        <div
            className={`absolute top-[2px] left-[2px] h-[calc(100%-4px)] w-[calc(50%-2px)] bg-white/80 rounded-full shadow-md transition-transform duration-300 ease-in-out transform ${
                isLogin ? "translate-x-0" : "translate-x-full"
            }`}
        />

        <button
            type="button"
            onClick={() => {
                setIsLogin(true);
                setEmail("");
                setPassword("");
                setConfirmPassword("");
                setName("");
                setMobile("");
                setShowLoginPassword(false);
                setShowRegPassword(false);
                setShowConfirmPassword(false);
                setError("");
                setResetSent(false);
            }}
            className={`relative z-10 w-24 py-2 text-sm font-semibold transition-colors duration-300 ${
                isLogin ? "text-gray-800" : "text-gray-600"
            }`}
        >
            Login
        </button>

        <button
            type="button"
            onClick={() => {
                setIsLogin(false);
                setEmail("");
                setPassword("");
                setConfirmPassword("");
                setName("");
                setMobile("");
                setShowLoginPassword(false);
                setShowRegPassword(false);
                setShowConfirmPassword(false);
                setError("");
                setResetSent(false);
            }}
            className={`relative z-10 w-24 py-2 text-sm font-semibold transition-colors duration-300 ${
                !isLogin ? "text-gray-800" : "text-gray-600"
            }`}
        >
            Register
        </button>
    </div>
</div>
            </div>
        </main>
    );
};