import React from 'react';

export interface TabItem {
  id: string;
  label: string;
}

interface TabsProps {
  tabs: TabItem[];
  activeTab: string;
  onChange: (id: string) => void;
}

export const Tabs: React.FC<TabsProps> = ({ tabs, activeTab, onChange }) => {
  return (
    <div className="border-b border-gray-200 inline-flex justify-start items-center w-full mb-6">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        
        return (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            className={`
              px-4 py-3 border-b-2 flex justify-center items-center gap-2.5 transition-colors
              ${isActive 
                ? 'border-primary'
                : 'border-transparent hover:border-gray-300' 
              }
            `}
          >
            <span className={`
              text-center text-sm 
              ${isActive 
                ? 'text-gray-900 font-medium' 
                : 'text-gray-500 font-normal' 
              }
            `}>
              {tab.label}
            </span>
          </button>
        );
      })}
    </div>
  );
};