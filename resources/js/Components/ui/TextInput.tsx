import React from 'react';

interface TextInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  icon?: React.ReactNode; 
}

export const TextInput: React.FC<TextInputProps> = ({ 
  label, 
  helperText, 
  error, 
  className = "",
  icon, 
  ...props 
}) => {
  return (
    <div className={`flex flex-col gap-1.5 w-full ${className}`}>
      {label && (
        <label className="text-sm font-medium text-gray-700">
          {label} {props.required && <span className="text-rose-500">*</span>}
        </label>
      )}
      
      <div className="relative">
        
        {icon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none flex items-center justify-center">
            {icon}
          </div>
        )}

        <input
          className={`
            w-full h-10 
            ${icon ? 'pl-10 pr-3' : 'px-3'} py-2
            
            bg-white rounded-md 
            border border-gray-300 
            text-sm text-gray-900 placeholder:text-gray-400 
            font-medium 
            outline-none 
            focus:border-primary 
            focus:ring-1 
            focus:ring-primary
            
            transition-colors duration-200
            
            disabled:bg-gray-50 disabled:text-gray-500
            ${error 
              ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-200' 
              : ''
            }
          `}
          {...props}
        />
      </div>
      
      {(helperText || error) && (
        <span className={`text-xs ${error ? 'text-rose-500' : 'text-gray-500'}`}>
          {error || helperText}
        </span>
      )}
    </div>
  );
};