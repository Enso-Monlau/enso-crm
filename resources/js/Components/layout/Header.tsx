import React, { useState, useRef, useEffect } from "react";
import { Link, router, usePage } from "@inertiajs/react";
import {
    Menu, Bell, Rocket, Heart, LogOut,
    CircleHelp, ChevronDown, UserCircle, CalendarClock, User,
} from "lucide-react";
import { PageProps, UpcomingNotification, ActionNotification, TutorStudent } from "../../types";
import { Logo } from "../ui/Logo";
import { Avatar } from "../ui/Avatar";
import { SlideOver } from "../ui/SlideOver";
import { AdminRequestForm } from "../modules/AdminRequestForm";
import { toast } from "../../lib/toast";

interface HeaderProps {
    onToggleSidebar: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onToggleSidebar }) => {
    const { url, props } = usePage<PageProps>();
    const user = props.auth?.user;

    if (!user) return null;

    const upcomingNotifications: UpcomingNotification[] = (props.upcomingNotifications as UpcomingNotification[]) ?? [];
    const actionNotifications: ActionNotification[]     = (props.actionNotifications  as ActionNotification[])     ?? [];
    const tutorStudents: TutorStudent[]                 = (props.tutorStudents        as TutorStudent[])           ?? [];
    const tutorSelectedStudentId: string | null         = (props.tutorSelectedStudentId as string | null)          ?? null;

    const [dropdownOpen,     setDropdownOpen]     = useState(false);
    const [notifOpen,        setNotifOpen]        = useState(false);
    const [studentMenuOpen,  setStudentMenuOpen]  = useState(false);
    const [helpOpen,         setHelpOpen]         = useState(false);

    const [realtimeNotifs, setRealtimeNotifs] = useState<ActionNotification[]>([]);

    const dropdownRef   = useRef<HTMLDivElement>(null);
    const notifRef      = useRef<HTMLDivElement>(null);
    const studentRef    = useRef<HTMLDivElement>(null);

    // ── Suscripciones WebSocket ───────────────────────────────────────────────
    useEffect(() => {
        if (!window.Echo) return;

        const userId   = user.id;
        const userRole = user.role;

        // Canal personal para notificaciones de citas (sesiones)
        const personalChannel = window.Echo.private(`notifications.user.${userId}`);

        // Handler: citas aprobadas/rechazadas (todos los roles con citas)
        const apptHandler = (event: {
            id: string; title: string; status: string; tutorName: string; dateLabel: string;
        }) => {
            if (event.status === 'rejected') {
                setRealtimeNotifs(prev => [...prev, {
                    id:      `rt-appt-${event.id}-${Date.now()}`,
                    type:    'rejected_session' as const,
                    title:   'Sesión rechazada por el tutor',
                    body:    `${event.title} — ${event.dateLabel}`,
                    variant: 'red' as const,
                }]);
            } else if (event.status === 'approved') {
                setRealtimeNotifs(prev => [...prev, {
                    id:      `rt-appt-${event.id}-${Date.now()}`,
                    type:    'pending_session' as const,
                    title:   'Sesión aprobada por el tutor',
                    body:    `${event.title} — ${event.dateLabel}`,
                    variant: 'green' as const,
                }]);
            }
        };

        // Handler: alumno envía un mensaje (solo tutor)
        let msgHandler: ((event: { studentName: string }) => void) | null = null;
        if (userRole === 'tutor') {
            msgHandler = (event: { studentName: string }) => {
                setRealtimeNotifs(prev => [...prev, {
                    id:      `rt-msg-${Date.now()}`,
                    type:    'pending_chat' as const,
                    title:   `${event.studentName} ha enviado un mensaje`,
                    body:    'Ha enviado un mensaje en el chat de orientación',
                    variant: 'yellow' as const,
                }]);
            };
        }

        // Handler: cambios de estado de chat (solo SOP / admin)
        let sopHandler: ((event: {
            conversation: { id: string; studentName: string; status: string };
            tutorName?: string;
        }) => void) | null = null;

        // Handler: respuesta del admin a una solicitud (sop y teacher)
        let adminRequestUpdatedHandler: ((event: {
            id: string; status: string; subject: string;
        }) => void) | null = null;

        if (userRole === 'sop' || userRole === 'teacher') {
            adminRequestUpdatedHandler = (event) => {
                const resolved = event.status === 'resolved';
                setRealtimeNotifs(prev => [...prev, {
                    id:      `rt-adminupd-${event.id}-${Date.now()}`,
                    type:    'admin_request_updated' as const,
                    title:   resolved ? 'Solicitud aprobada' : 'Solicitud rechazada',
                    body:    event.subject,
                    variant: resolved ? 'green' as const : 'red' as const,
                }]);
            };
        }

        // Handler: colección asignada al grupo del teacher (solo teacher)
        let collectionHandler: ((event: {
            id: string; name: string; dueDate: string | null;
        }) => void) | null = null;

        if (userRole === 'teacher') {
            collectionHandler = (event) => {
                setRealtimeNotifs(prev => [...prev, {
                    id:      `rt-col-${event.id}-${Date.now()}`,
                    type:    'collection_assigned' as const,
                    title:   'Nueva colección asignada',
                    body:    event.dueDate ? `${event.name} · Entrega ${event.dueDate}` : event.name,
                    variant: 'green' as const,
                }]);
            };
        }

        // Handler: solicitudes de cita nuevas (pending_sop) — solo SOP / admin
        let apptRequestHandler: ((event: {
            id: string; title: string; studentName: string; requestedBy: string; dateLabel: string;
        }) => void) | null = null;

        // Handler: solicitudes a administración (solo admin)
        let adminRequestHandler: ((event: {
            id: string; type: string; subject: string; senderName: string;
        }) => void) | null = null;

        if (userRole === 'admin') {
            adminRequestHandler = (event) => {
                setRealtimeNotifs(prev => [...prev, {
                    id:      `rt-adminreq-${event.id}-${Date.now()}`,
                    type:    'admin_request' as const,
                    title:   `Solicitud de ${event.senderName}`,
                    body:    event.subject,
                    variant: 'yellow' as const,
                }]);
            };
        }

        if (userRole === 'sop' || userRole === 'admin') {
            sopHandler = (event) => {
                const conv = event.conversation;
                if (conv.status === 'rejected') {
                    setRealtimeNotifs(prev => [...prev, {
                        id:      `rt-chat-rej-${conv.id}-${Date.now()}`,
                        type:    'rejected_chat' as const,
                        title:   'Chat rechazado por el tutor',
                        body:    `${conv.studentName} — rechazado por ${event.tutorName ?? 'el tutor'}`,
                        variant: 'yellow' as const,
                    }]);
                } else if (conv.status === 'approved') {
                    setRealtimeNotifs(prev => [...prev, {
                        id:      `rt-chat-app-${conv.id}-${Date.now()}`,
                        type:    'pending_chat' as const,
                        title:   'Chat aprobado por tutor',
                        body:    `${conv.studentName} necesita orientación`,
                        variant: 'green' as const,
                    }]);
                }
            };

            apptRequestHandler = (event) => {
                const byLabel = event.requestedBy === 'tutor' ? 'el tutor' : 'el alumno';
                setRealtimeNotifs(prev => [...prev, {
                    id:            `rt-apptreq-${event.id}-${Date.now()}`,
                    type:          'pending_appointment' as const,
                    title:         `Solicitud de cita de ${event.studentName}`,
                    body:          `${event.title} · ${event.dateLabel} — solicitada por ${byLabel}`,
                    variant:       'yellow' as const,
                    appointmentId: event.id,
                }]);
            };
        }

        // Registrar listeners
        personalChannel.listen('.AppointmentUpdated', apptHandler);
        if (msgHandler)                 personalChannel.listen('.StudentSentMessage', msgHandler);
        if (collectionHandler)          personalChannel.listen('.CollectionAssigned', collectionHandler);
        if (adminRequestUpdatedHandler) personalChannel.listen('.AdminRequestUpdated', adminRequestUpdatedHandler);
        if (sopHandler)                 window.Echo.private('sop.inbox').listen('.SupportRequestUpdated', sopHandler);
        if (apptRequestHandler)         window.Echo.private('sop.appointments').listen('.AppointmentRequested', apptRequestHandler);
        if (adminRequestHandler)        window.Echo.private('admin.requests').listen('.AdminRequestReceived', adminRequestHandler);

        return () => {
            personalChannel.stopListening('.AppointmentUpdated', apptHandler);
            if (msgHandler)                 personalChannel.stopListening('.StudentSentMessage', msgHandler);
            if (collectionHandler)          personalChannel.stopListening('.CollectionAssigned', collectionHandler);
            if (adminRequestUpdatedHandler) personalChannel.stopListening('.AdminRequestUpdated', adminRequestUpdatedHandler);
            if (sopHandler)                 window.Echo.private('sop.inbox').stopListening('.SupportRequestUpdated', sopHandler);
            if (apptRequestHandler)         window.Echo.private('sop.appointments').stopListening('.AppointmentRequested', apptRequestHandler);
            if (adminRequestHandler)        window.Echo.private('admin.requests').stopListening('.AdminRequestReceived', adminRequestHandler);
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user.id, user.role]);

    // ── Click outside ─────────────────────────────────────────────────────────
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (dropdownRef.current  && !dropdownRef.current.contains(e.target as Node))  setDropdownOpen(false);
            if (notifRef.current     && !notifRef.current.contains(e.target as Node))     setNotifOpen(false);
            if (studentRef.current   && !studentRef.current.contains(e.target as Node))   setStudentMenuOpen(false);
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const allActionNotifications = [...actionNotifications, ...realtimeNotifs];
    const totalBellCount         = upcomingNotifications.length + allActionNotifications.length;

    const getPageTitle = (currentUrl: string) => {
        if (currentUrl.includes('/dashboard'))   return 'Dashboard';
        if (currentUrl.includes('/users'))        return 'Directorio de Usuarios';
        if (currentUrl.includes('/students'))     return 'Estudiantes';
        if (currentUrl.includes('/calendar'))     return 'Calendario';
        if (currentUrl.includes('/chat'))         return 'Chat de soporte';
        if (currentUrl.includes('/exercises'))    return 'Ejercicios';
        if (currentUrl.includes('/collections'))  return 'Colecciones';
        if (currentUrl.includes('/games'))        return 'Catálogo de Juegos';
        if (currentUrl.includes('/classes'))      return 'Mis Clases';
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
                    href="/profile"
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-text-body hover:bg-bg-app transition-colors text-left"
                >
                    <User size={16} className="text-text-muted" />
                    Mi perfil
                </Link>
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

    const variantClass = (v: ActionNotification['variant']) => {
        if (v === 'red')    return 'text-state-error';
        if (v === 'yellow') return 'text-state-warning';
        return 'text-state-success';
    };

    const NotifDropdown = () => (
        <div className="absolute right-0 top-10 w-80 bg-bg-card rounded-lg border border-border-line shadow-lg z-50 overflow-hidden">
            <div className="px-4 py-3 border-b border-border-line flex items-center justify-between">
                <p className="text-sm font-bold text-text-main">Notificaciones</p>
                <div className="flex items-center gap-2">
                    {totalBellCount > 0 && (
                        <span className="text-xs font-semibold bg-brand-surface text-brand-primary px-2 py-0.5 rounded-full">
                            {totalBellCount}
                        </span>
                    )}
                    {realtimeNotifs.length > 0 && (
                        <button
                            onClick={(e) => { e.stopPropagation(); setRealtimeNotifs([]); }}
                            className="text-xs text-text-muted hover:text-text-main transition-colors"
                        >
                            Limpiar
                        </button>
                    )}
                </div>
            </div>

            {/* Solicitudes de acción */}
            {allActionNotifications.length > 0 && (
                <div className="py-1 border-b border-border-line">
                    {allActionNotifications.map((n) => (
                        <div key={n.id} className="flex items-start gap-3 px-4 py-2.5 hover:bg-bg-app transition-colors">
                            <span className={`mt-0.5 w-2 h-2 rounded-full shrink-0 ${
                                n.variant === 'red' ? 'bg-state-error' : n.variant === 'yellow' ? 'bg-state-warning' : 'bg-state-success'
                            }`} />
                            <div className="min-w-0 flex-1">
                                <p className={`text-xs font-semibold ${variantClass(n.variant)}`}>{n.title}</p>
                                <p className="text-xs text-text-muted">{n.body}</p>
                                {n.type === 'pending_appointment' && n.appointmentId && (
                                    <div className="flex gap-1.5 mt-1.5">
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                router.post(`/sop/calendar/${n.appointmentId}/confirm`, {}, {
                                                    onSuccess: () => {
                                                        setRealtimeNotifs(prev => prev.filter(x => x.id !== n.id));
                                                        toast.success('Cita confirmada');
                                                    },
                                                });
                                            }}
                                            className="text-xs px-2 py-0.5 bg-state-success/10 text-state-success rounded hover:bg-state-success/20 transition-colors font-medium"
                                        >
                                            Aceptar
                                        </button>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                router.post(`/sop/calendar/${n.appointmentId}/reject-request`, {}, {
                                                    onSuccess: () => {
                                                        setRealtimeNotifs(prev => prev.filter(x => x.id !== n.id));
                                                        toast.info('Cita rechazada');
                                                    },
                                                });
                                            }}
                                            className="text-xs px-2 py-0.5 bg-state-error/10 text-state-error rounded hover:bg-state-error/20 transition-colors font-medium"
                                        >
                                            Rechazar
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Próximas sesiones */}
            {upcomingNotifications.length === 0 && allActionNotifications.length === 0 ? (
                <div className="px-4 py-4 text-sm text-text-muted italic text-center">
                    Sin notificaciones
                </div>
            ) : upcomingNotifications.length > 0 && (
                <div className="py-1">
                    <p className="px-4 pt-2 pb-1 text-xs font-semibold text-text-muted uppercase tracking-wider">
                        Próximas sesiones
                    </p>
                    {upcomingNotifications.map((n) => (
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
            <>
            <header className="h-18 shrink-0 bg-bg-card/90 backdrop-blur-md border-b border-border-line flex items-center justify-between px-6 sticky top-0 z-20 shadow-sm font-sans transition-all">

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

                        {(user?.role === 'admin' || user?.role === 'sop' || user?.role === 'teacher') && (
                            <div className="relative" ref={notifRef}>
                                <button
                                    onClick={() => setNotifOpen(!notifOpen)}
                                    className="p-2 rounded-full hover:text-brand-primary transition-all duration-200 relative"
                                    aria-label="Notificaciones"
                                >
                                    <Bell className="w-5 h-5" />
                                    {totalBellCount > 0 && (
                                        <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-state-error rounded-full" />
                                    )}
                                </button>
                                {notifOpen && <NotifDropdown />}
                            </div>
                        )}

                        {(user?.role === 'sop' || user?.role === 'teacher') && (
                            <>
                                <div className="w-px h-4 bg-border-line" />
                                <button
                                    onClick={() => setHelpOpen(true)}
                                    className="p-2 rounded-full hover:text-brand-primary transition-all duration-200"
                                    title="Enviar solicitud a administración"
                                >
                                    <CircleHelp className="w-5 h-5" />
                                </button>
                            </>
                        )}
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

            {(user?.role === 'sop' || user?.role === 'teacher') && (
                <SlideOver
                    isOpen={helpOpen}
                    onClose={() => setHelpOpen(false)}
                    title="Solicitud a Administración"
                    description="Envía sugerencias de mejora, solicita la creación de usuarios o pide cambios en los permisos."
                    width="md"
                >
                    <AdminRequestForm />
                </SlideOver>
            )}
            </>
        );
    }

    // ─── Alumno ───────────────────────────────────────────────────────────────────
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
                        <p className="text-text-main text-sm text-end">
                           <span className="font-bold">{user?.name}</span><br></br>
                        </p>
                    </button>
                    {dropdownOpen && <LogoutDropdown />}
                </div>
            </header>
        );
    }

    // ─── Tutor ────────────────────────────────────────────────────────────────────
    const selectedStudent = tutorStudents.find(s => s.id === tutorSelectedStudentId) ?? tutorStudents[0] ?? null;

    const changeStudent = (id: string) => {
        setStudentMenuOpen(false);
        router.get('/family/dashboard', { student: id }, { preserveState: false });
    };

    return (
        <header className="h-20 bg-bg-card border-b border-border-line flex items-center justify-between px-8 sticky top-0 z-50 shadow-sm font-sans">
            <div className="flex items-center gap-6">
                <Logo className="h-10 text-brand-primary" />

                {/* Selector de hijo */}
                {tutorStudents.length > 0 && (
                    <div className="relative" ref={studentRef}>
                        <button
                            type="button"
                            onClick={() => setStudentMenuOpen(v => !v)}
                            className="h-10 px-3 py-1.5 bg-bg-app rounded-lg border border-border-line flex items-center gap-2 hover:border-brand-primary transition-colors"
                        >
                            <Avatar name={selectedStudent?.name ?? ''} size="sm" className="bg-brand-surface text-brand-primary" />
                            <span className="text-text-body text-sm font-medium">
                                {selectedStudent?.name ?? 'Seleccionar alumno'}
                            </span>
                            {tutorStudents.length > 1 && (
                                <ChevronDown className="w-4 h-4 text-brand-primary" />
                            )}
                        </button>

                        {studentMenuOpen && tutorStudents.length > 1 && (
                            <div className="absolute top-full left-0 mt-1 w-56 bg-bg-card border border-border-line rounded-lg shadow-lg z-50 overflow-hidden">
                                {tutorStudents.map(s => (
                                    <button
                                        key={s.id}
                                        type="button"
                                        onClick={() => changeStudent(s.id)}
                                        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-bg-app transition-colors text-left"
                                    >
                                        <Avatar name={s.name} size="sm" />
                                        <span className="text-sm font-medium text-text-main">{s.name}</span>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>

            <div className="flex items-center gap-4">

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

};
