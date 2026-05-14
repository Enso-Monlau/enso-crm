import React, { useState, useRef, useEffect } from "react";
import { Link, usePage } from "@inertiajs/react";
import {
    Menu, Bell, Rocket, Heart, LogOut,
    CircleHelp, ChevronDown, UserCircle, CalendarClock
} from "lucide-react";
import { PageProps, UpcomingNotification } from "../../types";
import { Logo } from "../ui/Logo";
import { Avatar } from "../ui/Avatar";

interface HeaderProps {
    onToggleSidebar: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onToggleSidebar }) => {
    const { url, props } = usePage<PageProps>();
    const user = props.auth?.user;

    if (!user) return null;

    const notifications: UpcomingNotification[] = (props.upcomingNotifications as UpcomingNotification[]) ?? [];

    const [dropdownOpen, setDropdownOpen]   = useState(false);
    const [notifOpen,    setNotifOpen]      = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const notifRef    = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
                setDropdownOpen(false);
            }
            if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
                setNotifOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const getPageTitle = (currentUrl: string) => {
        if (currentUrl.includes('/dashboard'))   return 'Dashboard';
        if (currentUrl.includes('/users'))        return 'Directorio de Usuarios';
        if (currentUrl.includes('/students'))     return 'Estudiantes';
        if (currentUrl.includes('/calendar'))     return 'Calendario';
        if (currentUrl.includes('/exercises'))    return 'Ejercicios';
        if (currentUrl.includes('/collections'))  return 'Colecciones';
        if (currentUrl.includes('/games'))        return 'Catálogo de Juegos';
        if (currentUrl.includes('/classes'))      return 'Mis Clases';
        if (currentUrl.includes('/suggestions'))  return 'Sugerencias';
        return 'Panel de Control';
    };

    const LogoutDropdown = () => (
        <div className="absolute right-0 top-12 w-56 bg-bg-card rounded-lg border border-border-line shadow-lg z-50 overflow-hidden">
            <div className="px-4 py-3 border-b border-border-line">
                <p className="text-sm font-bold text-text-main truncate">{user?.name}</p>
                <p className="text-xs text-text-muted truncate">{user?.email}</p>
            </div>
            <div className="py-1">
                <Link
                    href="/logout"
                    method="post"
                    as="button"
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-text-body hover:bg-bg-app hover:text-state-error transition-colors text-left"
                >
                    <LogOut size={16} className="text-text-muted" />
                    Cerrar sesión
                </Link>
            </div>
        </div>
    );

    const NotifDropdown = () => (
        <div className="absolute right-0 top-10 w-72 bg-bg-card rounded-lg border border-border-line shadow-lg z-50 overflow-hidden">
            <div className="px-4 py-3 border-b border-border-line flex items-center justify-between">
                <p className="text-sm font-bold text-text-main">Próximas sesiones</p>
                {notifications.length > 0 && (
                    <span className="text-xs font-semibold bg-brand-surface text-brand-primary px-2 py-0.5 rounded-full">
                        {notifications.length}
                    </span>
                )}
            </div>
            {notifications.length === 0 ? (
                <div className="px-4 py-4 text-sm text-text-muted italic text-center">
                    Sin sesiones en los próximos 7 días
                </div>
            ) : (
                <div className="py-1">
                    {notifications.map((n) => (
                        <div key={n.id} className="flex items-start gap-3 px-4 py-2.5 hover:bg-bg-app transition-colors">
                            <CalendarClock size={14} className="text-brand-primary mt-0.5 shrink-0" />
                            <div className="min-w-0">
                                <p className="text-sm font-medium text-text-main truncate">{n.title}</p>
                                <p className="text-xs text-text-muted capitalize">{n.dateLabel}</p>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );

    // ─── Roles profesionales ──────────────────────────────────────────────────────
    if (user?.role === 'admin' || user?.role === 'sop' || user?.role === 'teacher') {
        return (
            <header className="h-16 shrink-0 bg-bg-card/90 backdrop-blur-md border-b border-border-line flex items-center justify-between px-6 sticky top-0 z-20 shadow-sm font-sans transition-all">

                <div className="flex items-center gap-4 flex-1">
                    <button
                        onClick={onToggleSidebar}
                        className="md:hidden p-2 rounded-lg hover:bg-bg-app text-text-main transition-colors"
                    >
                        <Menu className="w-5 h-5" />
                    </button>

                    {(user?.role === 'sop' || user?.role === 'teacher') && (
                        <span className="hidden md:block text-sm text-text-muted font-medium">
                            {getPageTitle(url)}
                        </span>
                    )}
                </div>

                <div className="flex items-center gap-5">
                    <div className="flex items-center gap-4 text-text-main">

                        {/* Bell — only for sop/teacher (upcomingNotifications is shared only for them) */}
                        {(user?.role === 'sop' || user?.role === 'teacher') && (
                            <div className="relative" ref={notifRef}>
                                <button
                                    onClick={() => setNotifOpen(!notifOpen)}
                                    className="p-2 rounded-full hover:text-brand-primary transition-all duration-200 relative"
                                    aria-label="Notificaciones"
                                >
                                    <Bell className="w-5 h-5" />
                                    {notifications.length > 0 && (
                                        <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-state-error rounded-full" />
                                    )}
                                </button>
                                {notifOpen && <NotifDropdown />}
                            </div>
                        )}

                        {user?.role === 'admin' && (
                            <button className="p-2 rounded-full hover:text-brand-primary transition-all duration-200">
                                <Bell className="w-5 h-5" />
                            </button>
                        )}

                        <div className="w-px h-4 bg-border-line" />
                        <button className="p-2 rounded-full hover:text-brand-primary transition-all duration-200">
                            <CircleHelp className="w-5 h-5" />
                        </button>
                        <div className="w-px h-4 bg-border-line" />
                    </div>

                    <div className="relative" ref={dropdownRef}>
                        <button
                            onClick={() => setDropdownOpen(!dropdownOpen)}
                            className="flex items-center gap-3 cursor-pointer group"
                        >
                            <div className="text-right hidden sm:block">
                                <p className="text-sm font-bold text-text-main leading-tight group-hover:text-brand-primary transition-colors">
                                    {user?.name}
                                </p>
                                <p className="text-[10px] text-text-muted uppercase tracking-wider font-semibold">
                                    {user?.role}
                                </p>
                            </div>
                            <Avatar
                                name={user?.name}
                                size="sm"
                                className="border border-border-line shadow-sm group-hover:scale-105 transition-transform bg-brand-surface text-brand-primary"
                            />
                        </button>
                        {dropdownOpen && <LogoutDropdown />}
                    </div>
                </div>
            </header>
        );
    }

    // ─── Alumno  ───────────────────────────────────────────────────────────
    if (user?.role === 'student') {
        return (
            <header className="h-20 bg-bg-card border-b border-border-line flex items-center justify-between px-8 sticky top-0 z-50 shadow-sm font-sans">
                <div className="flex items-center gap-10">
                    <Logo className="h-10 text-brand-primary" />
                    <nav className="flex items-center gap-8">
                        <Link
                            href="/student/dashboard"
                            className="flex items-center gap-2 text-text-body hover:text-brand-primary transition-colors font-medium"
                        >
                            <Rocket className="w-4 h-4" /> Inicio
                        </Link>
                        <Link
                            href="/student/my-space"
                            className="flex items-center gap-2 text-text-body hover:text-brand-primary transition-colors font-medium"
                        >
                            <Heart className="w-4 h-4" /> Mi espacio
                        </Link>
                    </nav>
                </div>

                <div className="relative" ref={dropdownRef}>
                    <button
                        onClick={() => setDropdownOpen(!dropdownOpen)}
                        className="flex items-center gap-3 group"
                    >
                        <Avatar
                            name={user?.name}
                            size="sm"
                            className="bg-brand-surface text-brand-primary group-hover:scale-105 transition-transform"
                        />
                        <p className="text-text-main text-sm">
                            Hola, <span className="font-bold">{user?.name}</span>
                            <span>{user?.email}</span>
                        </p>
                    </button>
                    {dropdownOpen && <LogoutDropdown />}
                </div>
            </header>
        );
    }

    // ─── Familia ──────────────────────────────────────────────────────────────────
    if (user?.role === 'tutor') {
    return (
        <header className="h-20 bg-bg-card border-b border-border-line flex items-center justify-between px-8 sticky top-0 z-50 shadow-sm font-sans">
            <div className="flex items-center gap-10">
                <Logo className="h-10 text-brand-primary" />
                <div className="h-10 px-3 py-1.5 bg-bg-app rounded-lg border border-border-line flex items-center gap-2 cursor-pointer hover:border-brand-primary transition-colors">
                    <span className="text-text-body text-sm font-medium italic">Hijo: Guillem</span>
                    <ChevronDown className="w-4 h-4 text-brand-primary" />
                </div>
            </div>

            <div className="flex items-center gap-6">
                <button className="text-text-muted hover:text-brand-primary transition-colors">
                    <Bell className="w-5 h-5" />
                </button>
                <div className="w-px h-6 bg-border-line" />
                <div className="relative" ref={dropdownRef}>
                    <button
                        onClick={() => setDropdownOpen(!dropdownOpen)}
                        className="flex items-center gap-3 group"
                    >
                        <UserCircle className="w-6 h-6 text-text-muted group-hover:text-brand-primary transition-colors" />
                        <p className="text-text-main text-sm font-normal">
                            Hola, <span className="font-bold">{user?.name}</span>
                        </p>
                    </button>
                    {dropdownOpen && <LogoutDropdown />}
                </div>
            </div>
        </header>
    );
}
};
