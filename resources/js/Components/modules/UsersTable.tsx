import React from 'react';
import { Eye, FileText, Smile, Meh, Frown } from 'lucide-react';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../ui/Table';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Tag } from '../ui/Tag';
import { IconWrapper } from '../ui/IconWrapper';

export interface UserData {
  id: string;
  name: string;
  nif: string;
  
  role?: string;
  email?: string;
  location?: string;
  lastAccess?: string;
  status?: 'active' | 'inactive';
  
  group?: string;
  stage?: 'eso' | 'fp' | 'brand';
  risk?: 'low' | 'medium' | 'high';
  mood?: 'good' | 'neutral' | 'bad'; 
  lastFollowUp?: string; 
}

interface UsersTableProps {
  users: UserData[];
  role: 'admin' | 'edu'; 
}

export const UsersTable: React.FC<UsersTableProps> = ({ users, role }) => {
  const isAdmin = role === 'admin';

  const renderMoodIcon = (mood?: 'good' | 'neutral' | 'bad') => {
    switch (mood) {
      case 'good':
        return <IconWrapper icon={<Smile size={16} />} variant="transparent" theme="success" />;
      case 'bad':
        return <IconWrapper icon={<Frown size={16} />} variant="transparent" theme="error" />;
      default:
        return <IconWrapper icon={<Meh size={16} />} variant="transparent" theme="warning" />;
    }
  };

  const getRiskVariant = (risk?: 'low' | 'medium' | 'high') => {
    switch(risk) {
      case 'low': return 'green';
      case 'medium': return 'yellow';
      case 'high': return 'red';
      default: return 'gray';
    }
  };

  return (
    <Table>
      <TableHeader>
        <TableRow>
          {isAdmin && <TableHead sortable className="w-24">ID / Ref</TableHead>}
          <TableHead sortable className={isAdmin ? 'w-48' : 'w-56'}>
            {isAdmin ? 'Identidad' : 'Alumno'}
          </TableHead>
          
          {isAdmin ? (
            <>
              <TableHead>Rol</TableHead>
              <TableHead>Contacto</TableHead>
              <TableHead>Ubicación</TableHead>
              <TableHead sortable>Acceso</TableHead>
              <TableHead>Estado</TableHead>
            </>
          ) : (
            <>
              <TableHead sortable>Grupo</TableHead>
              <TableHead>Etapa</TableHead>
              <TableHead className="text-center">Riesgo</TableHead>
              <TableHead className="text-center">Ánimo</TableHead>
              <TableHead>Seguimiento</TableHead>
            </>
          )}
          
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      
      <TableBody>
        {users.map((user) => (
          <TableRow key={user.id}>
            
            {isAdmin && (
              <TableCell className="text-text-muted text-xs font-mono">
                #{user.id}
              </TableCell>
            )}
            
            <TableCell>
              <div className="flex flex-col justify-start items-start gap-0.5">
                <span className="font-bold text-text-main text-sm">{user.name}</span>
                <span className="text-xs text-text-muted">{user.nif}</span>
              </div>
            </TableCell>

            {isAdmin ? (
              <>
                <TableCell>
                  <Badge label={user.role || 'User'} variant="gray" />
                </TableCell>
                <TableCell className="text-text-body text-sm">
                  {user.email}
                </TableCell>
                <TableCell className="text-text-body text-sm">
                  {user.location}
                </TableCell>
                <TableCell className="text-text-body text-sm">
                  {user.lastAccess}
                </TableCell>
                <TableCell>
                  <Badge 
                    label={user.status === 'active' ? 'Active' : 'Inactive'} 
                    variant={user.status === 'active' ? 'green' : 'gray'} 
                    withDot 
                  />
                </TableCell>
              </>
            ) : (
              <>
                <TableCell>
                  <Badge label={user.group || '-'} variant="gray" />
                </TableCell>
                <TableCell>
                  {user.stage && <Tag label={user.stage.toUpperCase()} theme={user.stage} />}
                </TableCell>
                <TableCell className="text-center">
                  <Badge 
                    label={user.risk ? user.risk.charAt(0).toUpperCase() + user.risk.slice(1) : 'None'} 
                    variant={getRiskVariant(user.risk)} 
                  />
                </TableCell>
                <TableCell className="text-center">
                  {renderMoodIcon(user.mood)}
                </TableCell>
                <TableCell className="text-text-body text-sm">
                  {user.lastFollowUp}
                </TableCell>
              </>
            )}
            
            <TableCell>
              <div className="flex items-center justify-end gap-2">
                <Button variant="icon-only" icon={<Eye size={16} />} aria-label="Ver perfil del alumno" />
                <Button variant="icon-only" icon={<FileText size={16} />} aria-label="Ver informes" />
              </div>
            </TableCell>
            
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
};