import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface SlideOverProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  width?: 'md' | 'lg' | 'xl' | 'custom'; 
}

export const SlideOver: React.FC<SlideOverProps> = ({
  isOpen,
  onClose,
  title,
  description,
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
        md: 'max-w-md',     
        lg: 'max-w-lg',     
        xl: 'max-w-xl',     
        custom: 'max-w-[560px]' 
    }[width];

  return (
    <div className={`w-screen pointer-events-auto relative z-9999`}>
      <div 
        className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm transition-opacity" 
        onClick={onClose}
      />

      <div className="fixed inset-y-0 right-0 flex max-w-full pl-10 pointer-events-none">
        <div className={`w-screen ${widthClass} pointer-events-auto`}>
          <div className="flex flex-col h-full bg-white shadow-xl animate-in slide-in-from-right duration-300">
            
            <div className="flex items-start justify-between px-6 py-6 border-b border-gray-100">
              <div>
                <h2 className="text-lg font-bold text-gray-900 ">
                  {title}
                </h2>
                {description && (
                  <p className="mt-1 text-sm text-gray-500">
                    {description}
                  </p>
                )}
              </div>
              <div className="flex items-center ml-3 h-7">
                <button
                  type="button"
                  className="p-2 -m-2 text-gray-400 hover:text-gray-500"
                  onClick={onClose}
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="flex-1 px-6 py-6 overflow-y-auto bg-gray-50/50">
              {children}
            </div>

            {footer && (
              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-100 bg-white">
                {footer}
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
};