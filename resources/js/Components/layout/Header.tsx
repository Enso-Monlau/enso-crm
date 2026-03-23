import React from "react";
import { Link, usePage } from "@inertiajs/react";
import { Menu, Bell, Moon, ChevronRight, Home, Search, CircleHelp, UserCircle, Rocket, Trophy, Heart, ChevronDown } from "lucide-react";
import { PageProps } from "../../types";

interface HeaderProps {
    onToggleSidebar: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onToggleSidebar }) => {
    const { url, props } = usePage<PageProps>();
    // const { user } = props.auth;

    const user = props.auth?.user;

    if (!user) {
        return null; // o un header minimal si quieres
    }

    const pathnames = url.split("?")[0].split("/").filter((x) => x);

    if (user.role === 'admin' || user.role === 'sop' || user.role === 'teacher') {
        return (
            <header className="h-16 bg-bg-card border-b border-border-line flex items-center justify-between px-6 fixed top-0 right-0 md:left-64 left-0 z-20 shadow-sm font-sans">
                <div className="flex items-center gap-6 flex-1">
                    <button onClick={onToggleSidebar} className="md:hidden p-2 rounded-md hover:bg-bg-app text-text-main transition-colors">
                        <Menu className="w-6 h-6" />
                    </button>

                    <div className="hidden lg:flex items-center bg-bg-app rounded-lg px-3 py-2 gap-3 w-full max-w-md border border-transparent focus-within:border-brand-primary transition-all">
                        <Search className="w-5 h-5 text-text-muted" />
                        <input 
                            type="text" 
                            placeholder="Search users, games, collections..." 
                            className="bg-transparent border-none focus:ring-0 text-sm text-text-body w-full placeholder:text-text-muted font-light"
                        />
                        <div className="px-1.5 py-0.5 rounded border border-border-line bg-bg-card text-[10px] text-text-muted font-light">
                            Ctrl + K
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-6">
                    <div className="flex items-center gap-4 text-text-main">
                        <button className="p-1 hover:text-brand-primary transition-colors"><Bell className="w-5 h-5" /></button>
                        <div className="w-px h-4 bg-border-line" />
                        <button className="p-1 hover:text-brand-primary transition-colors"><CircleHelp className="w-5 h-5" /></button>
                        <div className="w-px h-4 bg-border-line" />
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="text-right hidden sm:block">
                            <p className="text-sm font-semibold text-text-main leading-tight">{user.name}</p>
                            <p className="text-[10px] text-text-muted uppercase tracking-wider font-medium">{user.role}</p>
                        </div>
                        <div className="h-9 w-9 bg-brand-surface rounded-full flex items-center justify-center text-brand-primary font-bold border border-white shadow-sm ring-2 ring-transparent overflow-hidden">
                            {user.avatar_path ? <img src={user.avatar_path} className="object-cover w-full h-full" /> : <UserCircle className="w-6 h-6" />}
                        </div>
                    </div>
                </div>
            </header>
        );
    }

    const isAlumn = user.role === 'alumn';
    return (
        <header className="h-20 bg-bg-card border-b border-indigo-100 flex items-center justify-between px-8 fixed top-0 right-0 left-0 z-50 shadow-md font-sans">
            <div className="flex items-center gap-10">
                <div className="w-12 h-12 bg-brand-primary rounded-xl flex items-center justify-center shadow-inner">
                    <div className="w-7 h-6 bg-white/20 rounded-sm" />
                </div>

                {isAlumn && (
                    <nav className="flex items-center gap-12">
                        <Link href="/alumn/dashboard" className="flex items-center gap-2 text-text-main hover:text-brand-primary transition-colors font-normal">
                            <Rocket className="w-4 h-4" /> Inicio
                        </Link>
                        <Link href="/alumn/progress" className="flex items-center gap-2 text-text-main hover:text-brand-primary transition-colors font-normal">
                            <Trophy className="w-4 h-4" /> Progreso
                        </Link>
                        <Link href="/alumn/space" className="flex items-center gap-2 text-text-main hover:text-brand-primary transition-colors font-normal">
                            <Heart className="w-4 h-4" /> Mi espacio
                        </Link>
                    </nav>
                )}

                {!isAlumn && (
                    <div className="h-10 px-3 py-1.5 bg-bg-card rounded-md border border-border-line flex items-center gap-2 cursor-pointer">
                        <span className="text-text-body text-sm font-medium italic">Hijo: Guillem</span>
                        <ChevronDown className="w-4 h-4 text-brand-primary" />
                    </div>
                )}
            </div>

            <div className="flex items-center gap-6">
                <button className="text-text-main hover:text-brand-primary"><Bell className="w-5 h-5" /></button>
                <div className="w-px h-4 bg-border-line" />
                <div className="flex items-center gap-3">
                    <UserCircle className="w-6 h-6 text-text-main" />
                    <p className="text-text-main text-sm font-normal">Hi, <span className="font-bold">{user.name}</span></p>
                </div>
            </div>
        </header>
    );
};