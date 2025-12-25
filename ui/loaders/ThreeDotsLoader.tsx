import { useEffect } from "react";

interface ThreeDotsLoaderProps {
  onComplete?: () => void;
}

export const ThreeDotsLoader = ({ onComplete }: ThreeDotsLoaderProps) => {
  useEffect(() => {
    if (onComplete) {
      const timeout = setTimeout(onComplete, 2000);
      return () => clearTimeout(timeout);
    }
  }, [onComplete]);

  return (
    <div className="flex flex-col items-center justify-center space-y-4">
      <style>{`
        @keyframes bounce-custom {
          0%, 100% { transform: translateY(0); opacity: 0.5; }
          50% { transform: translateY(-10px); opacity: 1; }
        }
        .dot-animate {
          animation: bounce-custom 1s infinite ease-in-out;
        }
      `}</style>

      <div className="flex space-x-3">
        <div
          className="w-5 h-5 bg-teal-400 rounded-full dot-animate"
          style={{ animationDelay: "0s" }}
        />
        <div
          className="w-5 h-5 bg-teal-500 rounded-full dot-animate"
          style={{ animationDelay: "0.2s" }}
        />
        <div
          className="w-5 h-5 bg-teal-600 rounded-full dot-animate"
          style={{ animationDelay: "0.4s" }}
        />
      </div>
    </div>
  );
};
