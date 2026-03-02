import React from 'react';

interface TextAreaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  helperText?: string;
  error?: string;
}

export const TextArea: React.FC<TextAreaProps> = ({ 
  label, 
  helperText, 
  error, 
  className, 
  ...props 
}) => {
  return (
    <div className={`flex flex-col gap-1.5 w-full ${className}`}>
      {label && (
        <label className="text-sm font-medium text-gray-700">
          {label} {props.required && <span className="text-primary">*</span>}
        </label>
      )}
      
      <textarea
        className={`
          w-full min-h-25 px-3 py-2
          bg-white rounded-md 
          border border-gray-300 shadow-sm
          text-sm text-gray-900 placeholder:text-gray-400
          focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary
          transition-all duration-200
          resize-y
          ${error ? 'border-primary' : ''}
        `}
        {...props}
      />
      
      {(helperText || error) && (
        <span className={`text-xs ${error ? 'text-primary' : 'text-gray-500'}`}>
          {error || helperText}
        </span>
      )}
    </div>
  );
};