import React, { useState, ReactNode } from 'react';
import { Sidebar } from '../Components/layout/SideBar';
import { Header } from '../Components/layout/Header';
import { usePage } from '@inertiajs/react';
import { PageProps } from '../types';

interface Props {
  children: ReactNode;
}

export default function MainLayout({ children }: Props) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { auth } = usePage<PageProps>().props;
  const userRole = auth?.user?.role ?? null;

  return (
    <div className="flex h-screen bg-bg-app font-sans overflow-hidden">
      
      <Sidebar 
        isOpen={isSidebarOpen} 
        onClose={() => setIsSidebarOpen(false)} 
        userRole={userRole}
      />

      <div className="flex-1 flex flex-col h-full transition-all duration-300 w-full">
        
        <Header onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)} />

        <main className="flex-1 mt-16 p-8 overflow-y-auto overflow-x-hidden relative">
          <div className="max-w-7xl mx-auto">
             {children}
          </div>
        </main>
      </div>
    </div>
  );
}