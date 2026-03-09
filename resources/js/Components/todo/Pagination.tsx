import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}

export const Pagination: React.FC<PaginationProps> = ({ 
  currentPage, 
  totalItems, 
  pageSize, 
  onPageChange 
}) => {
  
  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);
  
  const isFirstPage = currentPage === 1;
  const isLastPage = endItem >= totalItems;

  return (
    <div className="w-full px-6 py-3 bg-white border-t border-gray-200 flex items-center justify-between">
      
      <div className="text-xs text-gray-700 ">
        Showing <span className="font-bold">{startItem}</span> to <span className="font-bold">{endItem}</span> of <span className="font-bold">{totalItems}</span> results
      </div>

      <div className="flex items-center gap-2">
        
        <button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={isFirstPage}
          className={`
            h-9 px-3 rounded-md border border-gray-300 flex items-center gap-2 
            text-sm font-medium transition-colors
            ${isFirstPage 
              ? 'bg-gray-50 text-gray-400 cursor-not-allowed' 
              : 'bg-white text-gray-700 hover:bg-gray-50'}
          `}
        >
          <ChevronLeft size={14} />
          Previous
        </button>

        <button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={isLastPage}
          className={`
            h-9 px-3 rounded-md border border-gray-300 flex items-center gap-2 
            text-sm font-medium transition-colors
            ${isLastPage 
              ? 'bg-gray-50 text-gray-400 cursor-not-allowed' 
              : 'bg-white text-gray-700 hover:bg-gray-50'}
          `}
        >
          Next
          <ChevronRight size={14} />
        </button>

      </div>
    </div>
  );
};