import React from 'react';
import { Card } from './Card'; 

interface KpiCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: string; 
  trendColor?: 'default' | 'green' | 'red'; 
}

export const KpiCard: React.FC<KpiCardProps> = ({ 
  title, 
  value, 
  icon, 
  trend,
  trendColor = 'default' 
}) => {
  
  const trendStyles = {
    default: "text-text-secondary",
    green: "text-green-600",
    red: "text-red-600"
  };

  return (
    <Card className="flex flex-col justify-center items-start gap-3 h-full">
      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
        <div className="w-5 h-5 flex items-center justify-center">
            {icon}
        </div>
      </div>

      <span className="text-base font-medium text-text-secondary">
        {title}
      </span>

      <div className="flex items-baseline gap-2 w-full">
        <span className="text-3xl font-medium text-text-main tracking-tight">
          {value}
        </span>
        
        {trend && (
          <span className={`text-xs font-light ${trendStyles[trendColor]}`}>
            {trend}
          </span>
        )}
      </div>
    </Card>
  );
};