import React from "react";
import { TextInput } from "./TextInput";
import { TextArea } from "./TextArea"; 
import { Calendar, Hash, Type, Euro } from "lucide-react";

export interface FieldDefinition {
  id: string;
  parameterName: string;
  parameterTypeId: string; 
  isRequired: boolean;
}

interface DynamicFieldProps {
  param: FieldDefinition;
  value: string | number | boolean | undefined;
  onChange: (value: string | number | boolean) => void;
}

export const DynamicField: React.FC<DynamicFieldProps> = ({ param, value, onChange }) => {
  
  const typeId = param.parameterTypeId;

  if (typeId === 'pt-boolean') {
    const isChecked = value === true || value === "true";
    return (
      <div className="flex flex-col gap-1.5 mb-1">
        <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
            {param.parameterName}
            {param.isRequired && <span className="text-rose-500">*</span>}
        </label>
        <div 
            className="h-10 flex items-center px-3 border border-gray-200 rounded-md bg-white hover:border-gray-300 transition-colors cursor-pointer select-none"
            onClick={() => onChange(!isChecked)}
        >
            <input 
                type="checkbox"
                className="w-4 h-4 text-primary rounded border-gray-300 focus:ring-primary pointer-events-none"
                checked={isChecked}
                readOnly
            />
            <span className="ml-2 text-sm text-gray-600">
                {isChecked ? "Yes" : "No"}
            </span>
        </div>
      </div>
    );
  }

  if (typeId === 'pt-longtext') {
    return (
        <TextArea 
            label={param.parameterName}
            required={param.isRequired}
            value={(value as string) || ""}
            onChange={(e) => onChange(e.target.value)}
            rows={3} 
            placeholder="Enter detailed description..."
        />
    );
  }

  if (typeId === 'pt-date') {
    return (
      <TextInput 
        type="date"
        label={param.parameterName}
        required={param.isRequired}
        value={(value as string) || ""}
        onChange={(e) => onChange(e.target.value)}
        icon={<Calendar size={16} />}
      />
    );
  }

  if (typeId === 'pt-number') {
    return (
      <TextInput 
        type="number"
        label={param.parameterName}
        required={param.isRequired}
        value={(value as string) || ""}
        onChange={(e) => onChange(Number(e.target.value))}
        icon={<Hash size={16} />}
      />
    );
  }

  if (typeId === 'pt-currency') {
    return (
      <TextInput 
        type="number"
        step="0.01" 
        label={param.parameterName}
        required={param.isRequired}
        value={(value as string) || ""}
        onChange={(e) => onChange(Number(e.target.value))}
        icon={<Euro size={16} />} // Icono de divisa
        placeholder="0.00"
      />
    );
  }

  return (
    <TextInput
        type="text"
        label={param.parameterName}
        required={param.isRequired}
        value={(value as string) || ""}
        onChange={(e) => onChange(e.target.value)}
        icon={<Type size={16} />} 
    />
  );
};