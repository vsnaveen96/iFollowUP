import { ThreeDotsLoader } from "../loaders/ThreeDotsLoader";
import { HandsPrayingIcon } from "../../components/icons";

export const SplashScreen = ({
    onAnimationComplete,
    userName
}: {
    onAnimationComplete: () => void;
    userName?: string;
}) => {
    return (
        <div className="fixed inset-0 z-[200] bg-gray-100 flex items-center justify-center overflow-hidden">
            <div className="absolute top-0 -left-1/4 w-96 h-96 bg-rose-400 rounded-full mix-blend-multiply filter blur-3xl opacity-60 animate-blob"></div>
            <div className="absolute top-0 -right-1/4 w-96 h-96 bg-sky-400 rounded-full mix-blend-multiply filter blur-3xl opacity-60 animate-blob animation-delay-2000"></div>
            <div className="absolute -bottom-1/4 left-1/4 w-96 h-96 bg-violet-400 rounded-full mix-blend-multiply filter blur-3xl opacity-60 animate-blob animation-delay-4000"></div>

            <div className="relative z-10 p-12 flex flex-col items-center min-w-[280px]">
                <div className="text-center mb-8 space-y-2 animate-fade-in">
                    <div className="flex justify-center mb-3">
                        <HandsPrayingIcon className="w-12 h-12 text-teal-600" />
                    </div>
                    <h2 className="text-xl font-bold text-teal-800">
                        Hare Krishna {userName || ''}
                    </h2>
                    <p className="text-sm font-medium text-gray-500">Welcome Back to iFollowUP</p>
                </div>
                <ThreeDotsLoader onComplete={onAnimationComplete} />
            </div>
        </div>
    );
};