import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface SlideOverProps {
    isOpen: boolean;
    onClose: () => void;
    title: React.ReactNode;
    description?: string;
    headerTabs?: React.ReactNode;
    children: React.ReactNode;
    footer?: React.ReactNode;
    width?: 'md' | 'lg' | 'xl' | 'xxl' | 'custom';
}

export const SlideOver: React.FC<SlideOverProps> = ({
    isOpen,
    onClose,
    title,
    description,
    headerTabs,
    children,
    footer,
    width = 'md',
}) => {
    useEffect(() => {
        const handleEsc = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleEsc);
        return () => window.removeEventListener('keydown', handleEsc);
    }, [onClose]);

    if (!isOpen) return null;

    const widthClass = {
        md:     'max-w-md',
        lg:     'max-w-lg',
        xl:     'max-w-xl',
        xxl:    'max-w-2xl',
        custom: 'max-w-[560px]',
    }[width];

    return (
        <div className="w-screen pointer-events-auto relative z-[9999]">

            {/* Overlay */}
            <div
                className="fixed inset-0 bg-text-main/40 backdrop-blur-sm transition-opacity"
                onClick={onClose}
            />

            <div className="fixed inset-y-0 right-0 flex max-w-full pl-10 pointer-events-none">
                <div className={`w-screen ${widthClass} pointer-events-auto`}>

                    {/* Panel principal */}
                    <div className="flex flex-col h-full bg-bg-card shadow-xl animate-in slide-in-from-right duration-300">

                        {/* Header */}
                        <div className="flex flex-col border-b border-border-line bg-bg-card z-10 shrink-0">
                            <div className="flex items-start justify-between px-6 py-6">
                                <div className="flex-1">
                                    <div className="text-lg font-bold font-sans text-text-main">
                                        {title}
                                    </div>
                                    {description && (
                                        <p className="mt-1 text-sm font-sans text-text-muted">
                                            {description}
                                        </p>
                                    )}
                                </div>
                                <div className="flex items-center ml-3 h-7 shrink-0">
                                    <button
                                        type="button"
                                        className="p-2 rounded-full text-text-muted hover:text-text-main transition-colors"
                                        onClick={onClose}
                                    >
                                        <X size={20} />
                                    </button>
                                </div>
                            </div>

                            {headerTabs && (
                                <div className="px-6 pb-2">
                                    {headerTabs}
                                </div>
                            )}
                        </div>

                        {/* Content Body */}
                        <div className="flex-1 px-6 py-6 overflow-y-auto bg-bg-app">
                            {children}
                        </div>

                        {/* Footer */}
                        {footer && (
                            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border-line bg-bg-card shrink-0">
                                {footer}
                            </div>
                        )}

                    </div>
                </div>
            </div>
        </div>
    );
};