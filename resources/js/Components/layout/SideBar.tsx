import React, { useState, useEffect } from 'react';
import { Link, usePage } from '@inertiajs/react';
import { 
  LayoutDashboard, Users, Library, Inbox, Settings, 
  Calendar, Folder, Brain, GraduationCap, Book, 
  MessageSquare, LogOut, X, ChevronRight, Home
} from 'lucide-react';
import { Role } from '../../types';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  userRole: Role;
}

const getNavItems = (role: Role) => {
  switch (role) {
    case 'admin':
      return [
        { name: 'Dashboard', path: '/admin/dashboard', icon: Home },
        { name: 'Directorio', icon: Users, subItems: [
          { name: 'Usuarios', path: '/admin/users' },
          { name: 'Grupos', path: '/admin/groups' }
        ]},
        { name: 'Biblioteca', icon: Library, subItems: [
          { name: 'Ejercicios', path: '/admin/exercises' },
          { name: 'Colecciones', path: '/admin/collections' }
        ]},
        { name: 'Inbox', path: '/inbox', icon: Inbox },
        { name: 'Settings', path: '/settings', icon: Settings },
      ];
    case 'sop':
      return [
        { name: 'Dashboard', path: '/sop/dashboard', icon: Home },
        { name: 'Calendario', path: '/sop/calendar', icon: Calendar },
        { name: 'Casos', icon: Folder, subItems: [
          { name: 'Estudiantes', path: '/sop/students' },
          { name: 'Grupos', path: '/sop/groups' }
        ]},
        { name: 'Recursos', icon: Brain, subItems: [
          { name: 'Ejercicios', path: '/sop/exercises' },
          { name: 'Colecciones', path: '/sop/collections' }
        ]},
        { name: 'Inbox', path: '/inbox', icon: Inbox },
      ];
    case 'teacher':
      return [
        { name: 'Dashboard', path: '/teacher/dashboard', icon: Home },
        { name: 'Mi Aula', icon: GraduationCap, subItems: [
          { name: 'Mis Alumnos', path: '/teacher/students' },
          { name: 'Mis Clases', path: '/teacher/classes' }
        ]},
        { name: 'Actividades', icon: Book, subItems: [
          { name: 'Ejercicios', path: '/teacher/exercises' },
          { name: 'Colecciones', path: '/teacher/collections' }
        ]},
        { name: 'Inbox', path: '/inbox', icon: Inbox },
        { name: 'Sugerencias', path: '/teacher/suggestions', icon: MessageSquare },
      ];
    default: return [];
  }
};

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose, userRole }) => {
  const { url } = usePage();
  const navItems = getNavItems(userRole);
  const [expandedItem, setExpandedItem] = useState<string | null>(null);

  return (
    <>
      <div className={`fixed inset-0 bg-black/40 backdrop-blur-sm z-30 transition-opacity duration-300 md:hidden ${isOpen ? 'opacity-100 visible' : 'opacity-0 invisible'}`} onClick={onClose} />

      <aside className={`w-64 bg-brand-primary text-white flex flex-col h-screen fixed left-0 top-0 z-40 shadow-2xl transition-transform duration-300 md:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        
        <div className="h-32 flex flex-col items-center justify-center border-b border-white/10 px-6">
          <div className="w-14 h-12 bg-brand-surface/20 rounded-lg flex items-center justify-center">
             <div className="w-8 h-8 bg-brand-surface rounded-sm opacity-90" />
          </div>
          <button onClick={onClose} className="md:hidden absolute top-4 right-4 text-white/50"><X size={20}/></button>
        </div>

        <nav className="flex-1 overflow-y-auto py-6 px-4 space-y-4">
          {navItems.map((item) => {
            const isExpanded = expandedItem === item.name;
            const isChildActive = item.subItems?.some(sub => url.startsWith(sub.path));
            const isActive = url === item.path;

            if (item.subItems) {
              return (
                <div key={item.name} className={`rounded-lg transition-all ${isExpanded || isChildActive ? 'bg-white/10 py-2' : ''}`}>
                  <button 
                    onClick={() => setExpandedItem(isExpanded ? null : item.name)}
                    className="w-full flex items-center justify-between px-3 py-2 text-sm group"
                  >
                    <div className="flex items-center gap-3">
                      <item.icon size={18} className={isExpanded || isChildActive ? 'text-white' : 'text-white/50'} />
                      <span className={isExpanded || isChildActive ? 'font-bold text-white' : 'font-normal text-white/90'}>
                        {item.name}
                      </span>
                    </div>
                    <ChevronRight size={14} className={`transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                  </button>
                  
                  {isExpanded && (
                    <div className="mt-2 ml-9 flex flex-col gap-3">
                      {item.subItems.map((sub) => (
                        <Link 
                          key={sub.path} 
                          href={sub.path} 
                          className={`text-xs transition-colors ${url === sub.path ? 'font-bold text-white' : 'font-normal text-white/70 hover:text-white'}`}
                        >
                          {sub.name}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            }

            return (
              <Link 
                key={item.path} 
                href={item.path!} 
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all ${isActive ? 'bg-white/20 font-bold' : 'text-white/90 hover:bg-white/10'}`}
              >
                <item.icon size={18} className={isActive ? 'text-white' : 'text-white/50'} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 bg-black/10">
          <Link 
            href="/logout" method="post" as="button"
            className="flex items-center w-full px-3 py-2 text-sm text-white/70 hover:text-white transition-colors"
          >
            <LogOut size={18} className="mr-3" />
            Cerrar Sesión
          </Link>
        </div>
      </aside>
    </>
  );
};