import React from 'react';
import { ArrowRight } from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

export interface AlertUser {
  id: string;
  name: string;
  email: string;
  group?: string; 
  riskLevel: 'low' | 'medium' | 'high';
}

interface DashboardAlertsListProps {
  title: string;
  users: AlertUser[];
  role: 'sop' | 'edu';
  onViewAll?: () => void;
  onViewUser?: (id: string) => void;
  className?: string;
}

export const DashboardAlertsList: React.FC<DashboardAlertsListProps> = ({
  title,
  users,
  role,
  onViewAll,
  onViewUser,
  className = ''
}) => {
  const isEdu = role === 'edu';

  const getRiskColor = (risk: 'low' | 'medium' | 'high') => {
    switch (risk) {
      case 'low': return 'green';
      case 'medium': return 'yellow';
      case 'high': return 'red';
      default: return 'gray';
    }
  };

  return (
    <div 
      className={`
        w-full bg-bg-card rounded-lg shadow-sm 
        outline -outline-offset-1 outline-border-line
        flex flex-col overflow-hidden
        ${className}
      `}
    >
      {/* 1. Cabecera */}
      <div className="px-6 py-5 border-b border-border-line">
        <h2 className="text-lg font-bold font-sans text-text-main tracking-tight">
          {title}
        </h2>
      </div>

      <div className="h-87.5 overflow-y-auto flex flex-col p-2.5 gap-1">
        
        {users.map((user) => (
          <div 
            key={user.id}
            className="w-full px-4 py-2.5 bg-bg-card rounded flex justify-between items-center hover:bg-bg-app transition-colors duration-150"
          >
            <div className="flex flex-col gap-0.5 flex-1 min-w-0 pr-4">
              <span className="text-sm font-bold font-sans text-text-main truncate">
                {user.name}
              </span>
              <span className="text-xs font-normal font-sans text-text-muted truncate">
                {user.email}
              </span>
            </div>

            {isEdu && user.group && (
              <div className="flex-1 text-sm font-normal font-sans text-text-body truncate px-2 hidden sm:block">
                {user.group}
              </div>
            )}

            <div className="flex items-center gap-4 shrink-0">
              
              <Badge 
                variant={getRiskColor(user.riskLevel)} 
                withDot 
                className="w-5 h-5 px-0 justify-center rounded-full" 
              />
              
              <Button 
                variant="ghost" 
                icon={<ArrowRight size={12} strokeWidth={3} />} 
                iconPosition="right"
                onClick={() => onViewUser?.(user.id)}
                className="h-8 px-2 text-sm"
              >
                View
              </Button>
              
            </div>
          </div>
        ))}
        
      </div>

      <div className="p-3 border-t border-border-line flex justify-center items-center">
        <Button 
          variant="ghost" 
          icon={<ArrowRight size={14} strokeWidth={3} />} 
          iconPosition="right"
          onClick={onViewAll}
        >
          View All
        </Button>
      </div>
      
    </div>
  );
};