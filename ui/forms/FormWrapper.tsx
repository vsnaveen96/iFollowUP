import React from "react";

export const FormWrapper: React.FC<{
    title: string;
    description: string;
    children?: React.ReactNode;
    buttonText: string;
    onSubmit: (e: React.FormEvent) => void;
    error: string;
    isLoading: boolean;
    hideButton?: boolean;
}> = (props) => (
    <div className="animate-fade-in text-center">
        <h2 className="text-3xl font-bold text-gray-800 tracking-wider">
            {props.title}
        </h2>
        <p className="mt-2 text-gray-500">{props.description}</p>

        <form className="mt-8 space-y-5 text-left" onSubmit={props.onSubmit}>
            {props.children}

            {props.error && (
                <p className="text-red-500 text-sm text-center bg-red-50 p-2 rounded">
                    {props.error}
                </p>
            )}

            {!props.hideButton && (
                <button
                    type="submit"
                    disabled={props.isLoading}
                    className="w-full py-3 px-4 rounded-full text-gray-800 font-semibold text-center transition-all duration-300 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-50 focus:ring-white/50 bg-white/30 border border-white/40 hover:bg-white/50 backdrop-blur-sm shadow-lg disabled:opacity-50"
                >
                    {props.isLoading ? "Processing..." : props.buttonText}
                </button>
            )}
        </form>
    </div>
);
