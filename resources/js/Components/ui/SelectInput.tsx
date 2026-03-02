import React from 'react';
import { ChevronDown } from 'lucide-react';

interface SelectOption {
  value: string;
  label: string;
}

interface SelectInputProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;           
  options: SelectOption[];  
  placeholder?: string;     
  className?: string;      
}

export const SelectInput: React.FC<SelectInputProps> = ({ 
  label, 
  options, 
  placeholder = "Select option", 
  className = "",
  value,
  ...props 
}) => {
  
  const isPlaceholderActive = value === "" || value === undefined;
  const textColorClass = isPlaceholderActive ? "text-gray-400" : "text-gray-900";

  return (
    <div className={`inline-flex flex-col gap-1.5 ${className}`}>
      
      {label && (
        <label className="text-sm font-medium text-gray-700">
          {label}
        </label>
      )}

      <div className="relative w-full">
        
        <select
          value={value}
          className={`
            w-full h-10 pl-3 pr-10 py-2
            bg-white rounded-md 
            border border-gray-300
            outline-none focus:border-primary focus:ring-1 focus:ring-primary
            appearance-none cursor-pointer
            text-sm font-medium 
            transition-colors duration-200
            ${textColorClass}
          `}
          {...props}
        >
          <option value="" disabled hidden>
            {placeholder}
          </option>

          {options.map((opt) => (
            <option key={opt.value} value={opt.value} className="text-gray-700">
              {opt.label}
            </option>
          ))}
        </select>

        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500">
          <ChevronDown size={16} strokeWidth={2.5} />
        </div>

      </div>
    </div>
  );
};