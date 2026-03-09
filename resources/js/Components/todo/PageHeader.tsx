import React from 'react';

interface PageHeaderProps {
  title: string;
  description?: string; 
  action?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({ 
  title, 
  description, 
  action 
}) => {
  return (
    <div className="w-full flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 border-b border-gray-100 pb-5">
      
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold text-gray-900">
          {title}
        </h1>
        {description && (
          <p className="text-sm text-gray-500 font-normal">
            {description}
          </p>
        )}
      </div>

      {action && (
        <div className="shrink-0">
          {action}
        </div>
      )}
    </div>
  );
};