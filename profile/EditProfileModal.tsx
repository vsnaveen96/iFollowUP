import React, { useRef, useState } from "react";
import { User, updatePassword, updateProfile } from "firebase/auth";
import { ref, update } from "firebase/database";
import { db } from "../firebase-config";

import {
    UserIcon,
    CameraIcon,
    CloseIcon,
    ShieldCheckIcon,
    KeyIcon,
} from "../components/icons";

const inputClasses =
    "w-full px-4 py-3 rounded-xl bg-gray-50 border border-gray-200 focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none transition";

const labelClasses =
    "block text-sm font-semibold text-gray-700 mb-1";

export const EditProfileModal: React.FC<{
    user: User;
    userProfile: any;
    onClose: () => void;
}> = ({ user, userProfile, onClose }) => {
    const [tab, setTab] = useState<"general" | "security">("general");
    const [name, setName] = useState(userProfile?.name || user.displayName || "");
    const [mobile, setMobile] = useState(userProfile?.mobile || "");
    const [avatarUrl, setAvatarUrl] = useState(userProfile?.avatarUrl || "");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showCompressTool, setShowCompressTool] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    const fileInputRef = useRef<HTMLInputElement>(null);

    /* ---------------- IMAGE UPLOAD ---------------- */
    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (file.size > 10240) {
            setShowCompressTool(true);
            if (fileInputRef.current) fileInputRef.current.value = "";
            return;
        }

        const reader = new FileReader();
        reader.onloadend = () => {
            const result = reader.result as string;
            if (result.length > 15000) {
                setShowCompressTool(true);
                if (fileInputRef.current) fileInputRef.current.value = "";
            } else {
                setAvatarUrl(result);
            }
        };
        reader.readAsDataURL(file);
    };

    /* ---------------- SAVE GENERAL ---------------- */
    const handleSaveGeneral = async () => {
        setIsSaving(true);
        try {
            if (name !== user.displayName) {
                await updateProfile(user, { displayName: name });
            }
            await update(ref(db, `users/${user.uid}/profile`), {
                name,
                mobile,
                avatarUrl,
            });
            onClose();
        } catch (e: any) {
            alert("Error saving profile: " + e.message);
        } finally {
            setIsSaving(false);
        }
    };

    /* ---------------- SAVE SECURITY ---------------- */
    const handleSaveSecurity = async () => {
        if (password !== confirmPassword) {
            alert("Passwords do not match");
            return;
        }
        if (password.length < 6) {
            alert("Password must be at least 6 characters");
            return;
        }

        setIsSaving(true);
        try {
            await updatePassword(user, password);
            alert("Password updated successfully!");
            onClose();
        } catch (e: any) {
            if (e.code === "auth/requires-recent-login") {
                alert(
                    "For security, please log out and log back in to change your password."
                );
            } else {
                alert("Error updating password: " + e.message);
            }
        } finally {
            setIsSaving(false);
        }
    };

    /* ================= UI ================= */
    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div
                className="absolute inset-0 bg-black/40 backdrop-blur-sm"
                onClick={onClose}
            />

            {showCompressTool && (
                <div className="fixed inset-0 z-[160] flex items-center justify-center p-2 sm:p-4">
                    <div
                        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
                        onClick={() => setShowCompressTool(false)}
                    />
                    <div className="relative bg-white w-full h-full max-w-5xl rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-fade-in">
                        <div className="flex items-center justify-between p-4 border-b bg-gray-50">
                            <div>
                                <h3 className="font-bold text-gray-800 text-lg">
                                    Compress Image
                                </h3>
                                <p className="text-xs text-red-500 font-bold">
                                    Image too large! Please reduce to &lt; 10KB.
                                </p>
                            </div>
                            <button
                                onClick={() => setShowCompressTool(false)}
                                className="p-2 hover:bg-gray-200 rounded-full"
                            >
                                <CloseIcon className="w-6 h-6 text-gray-600" />
                            </button>
                        </div>
                        <div className="flex-1 bg-gray-100">
                            <iframe
                                src="https://image.pi7.org/reduce-image-size-in-kb"
                                className="w-full h-full border-none"
                                title="Image Compression Tool"
                            />
                        </div>
                        <div className="p-3 bg-white border-t flex justify-center">
                            <button
                                onClick={() => setShowCompressTool(false)}
                                className="w-full max-w-sm py-3 rounded-xl bg-gray-800 text-white font-bold"
                            >
                                Close Tool
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className="relative bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-fade-in">
                <div className="flex items-center justify-between p-6 pb-2">
                    <h2 className="text-xl font-bold text-gray-900">
                        Edit Profile
                    </h2>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-gray-100 rounded-full"
                    >
                        <CloseIcon className="w-6 h-6 text-gray-500" />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 pt-2 custom-scrollbar">
                    {tab === "general" ? (
                        <div className="space-y-6">
                            <div className="flex flex-col items-center">
                                <div
                                    className="relative group w-24 h-24 rounded-full bg-gray-50 border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden hover:border-teal-400 cursor-pointer"
                                    onClick={() =>
                                        fileInputRef.current?.click()
                                    }
                                >
                                    {avatarUrl ? (
                                        <img
                                            src={avatarUrl}
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <UserIcon className="w-10 h-10 text-gray-300" />
                                    )}
                                    <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center">
                                        <CameraIcon className="w-8 h-8 text-white" />
                                    </div>
                                </div>
                                <input
                                    type="file"
                                    ref={fileInputRef}
                                    onChange={handleImageUpload}
                                    accept="image/*"
                                    className="hidden"
                                />
                                <button
                                    onClick={() =>
                                        fileInputRef.current?.click()
                                    }
                                    className="text-xs text-teal-600 font-bold mt-2"
                                >
                                    Tap to change photo
                                </button>
                            </div>

                            <div>
                                <label className={labelClasses}>
                                    Full Name
                                </label>
                                <input
                                    value={name}
                                    onChange={(e) =>
                                        setName(e.target.value)
                                    }
                                    className={inputClasses}
                                />
                            </div>

                            <div>
                                <label className={labelClasses}>
                                    Mobile Number
                                </label>
                                <input
                                    value={mobile}
                                    onChange={(e) =>
                                        setMobile(
                                            e.target.value
                                                .replace(/\D/g, "")
                                                .slice(0, 10)
                                        )
                                    }
                                    className={inputClasses}
                                />
                            </div>

                            <button
                                onClick={handleSaveGeneral}
                                disabled={isSaving}
                                className="w-full py-3 rounded-xl bg-teal-600 text-white font-bold"
                            >
                                {isSaving ? "Saving..." : "Save Changes"}
                            </button>
                        </div>
                    ) : (
                        <div className="space-y-5">
                            <div className="bg-yellow-50 p-3 rounded-xl border flex gap-3">
                                <ShieldCheckIcon className="w-6 h-6 text-yellow-600" />
                                <p className="text-xs text-yellow-800">
                                    Changing your password may require
                                    re-login.
                                </p>
                            </div>

                            <input
                                type="password"
                                placeholder="New Password"
                                value={password}
                                onChange={(e) =>
                                    setPassword(e.target.value)
                                }
                                className={inputClasses}
                            />
                            <input
                                type="password"
                                placeholder="Confirm Password"
                                value={confirmPassword}
                                onChange={(e) =>
                                    setConfirmPassword(e.target.value)
                                }
                                className={inputClasses}
                            />

                            <button
                                onClick={handleSaveSecurity}
                                disabled={isSaving || !password}
                                className="w-full py-3 rounded-xl bg-teal-600 text-white font-bold"
                            >
                                {isSaving
                                    ? "Updating..."
                                    : "Update Password"}
                            </button>
                        </div>
                    )}
                </div>

                <div className="p-4 bg-gray-50 border-t flex justify-center">
                    <div className="bg-gray-200/50 p-1 rounded-full flex w-64">
                        <button
                            onClick={() => setTab("general")}
                            className={`flex-1 py-2 rounded-full text-sm font-bold ${
                                tab === "general"
                                    ? "bg-white text-teal-700"
                                    : "text-gray-500"
                            }`}
                        >
                            General
                        </button>
                        <button
                            onClick={() => setTab("security")}
                            className={`flex-1 py-2 rounded-full text-sm font-bold ${
                                tab === "security"
                                    ? "bg-white text-teal-700"
                                    : "text-gray-500"
                            }`}
                        >
                            Security
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
