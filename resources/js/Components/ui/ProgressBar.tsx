import React, { useMemo } from 'react';

interface ProgressBarProps {
  startDate: string | Date;
  endDate: string | Date;
  className?: string;
  showLabels?: boolean; 
  height?: 'sm' | 'md'; 
}

export const ProgressBar: React.FC<ProgressBarProps> = ({ 
  startDate, 
  endDate, 
  className = '',
  showLabels = false,
  height = 'md'
}) => {
  
  const progressData = useMemo(() => {
    const start = new Date(startDate).getTime();
    const end = new Date(endDate).getTime();
    const now = new Date().getTime();

    if (isNaN(start) || isNaN(end) || start > end) {
      return { percentage: 0, daysLeft: 0, status: 'error' };
    }

    const totalDuration = end - start;
    const elapsed = now - start;

    let percentage = (elapsed / totalDuration) * 100;
    
    percentage = Math.min(Math.max(percentage, 0), 100);

    const msPerDay = 1000 * 60 * 60 * 24;
    const daysLeft = Math.ceil((end - now) / msPerDay);

    const colorClass = "bg-primary";

    return { percentage, daysLeft, colorClass };
  }, [startDate, endDate]);

  const heightClass = height === 'sm' ? 'h-1.5' : 'h-2.5';

  return (
    <div className={`w-full ${className}`}>
      
      {showLabels && (
        <div className="flex justify-between mb-1 text-xs font-medium text-text-secondary">
          <span className={progressData.daysLeft < 30 ? "text-primary font-medium" : ""}>
            {progressData.daysLeft > 0 ? `${progressData.daysLeft} días restantes` : 'Expirado'}
          </span>
        </div>
      )}

      <div className={`w-full bg-gray-200 ${heightClass} overflow-hidden`}>
        <div 
          className={`${heightClass} ${progressData.colorClass} transition-all duration-500 ease-out`} 
          style={{ width: `${progressData.percentage}%` }}
        />
      </div>
    </div>
  );
};