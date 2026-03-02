import React from "react";

interface TableToolbarProps {
  filter?: React.ReactNode; 
  action?: React.ReactNode; 
  expandedContent?: React.ReactNode; 
  
}

export const TableToolbar: React.FC<TableToolbarProps> = ({ 
  filter, 
  action,
  expandedContent, 

}) => {
  return (
  
    <div className="w-full bg-white rounded-lg border border-gray-200 p-4 sm:px-7 sm:py-3.5 gap-4">
      
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 w-full">
        
        <div className="w-full flex flex-col sm:flex-row items-center gap-3 flex-1">
            {filter && <div className="w-full sm:w-auto">{filter}</div>}
        </div>

        {action && <div className="w-full sm:w-auto flex justify-end shrink-0">{action}</div>}
      </div>

      {expandedContent && (
        <div className="mt-3 pt-3 border-t border-gray-100 w-full animate-in fade-in slide-in-from-top-1">
            {expandedContent}
        </div>
      )}
    </div>
  );
};