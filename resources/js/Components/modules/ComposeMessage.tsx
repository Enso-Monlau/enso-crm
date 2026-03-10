import React from 'react';
import { Button } from '../ui/Button';

const AddressInput = ({ label, placeholder }: { label: string, placeholder: string }) => (
  <div className="w-full bg-bg-app rounded-lg p-2.5 flex items-center gap-4 focus-within:ring-2 focus-within:ring-brand-primary">
    <div className="w-15 h-10 bg-bg-card rounded flex items-center justify-center text-sm font-medium text-brand-primary shadow-sm">
      {label}
    </div>
    <input 
      type="text" 
      placeholder={placeholder}
      className="flex-1 bg-transparent border-none outline-none text-sm text-text-main placeholder:text-text-muted"
    />
  </div>
);

export const ComposeMessage: React.FC = () => {
  return (
    <div className="w-full bg-bg-card rounded-lg shadow-sm outline -outline-offset-1 outline-border-line p-6 flex flex-col gap-4">
      
      <AddressInput label="To" placeholder="Type destination..." />
      <AddressInput label="CC" placeholder="Type Copy" />
      
      <textarea 
        className="w-full h-64 mt-4 p-4 bg-bg-app rounded-lg resize-none outline-none text-sm focus:ring-2 focus:ring-brand-primary"
        placeholder="Escribe tu mensaje aquí..."
      />

      <div className="flex justify-end pt-4 border-t border-border-line">
        <Button>Send Message</Button>
      </div>

    </div>
  );
};