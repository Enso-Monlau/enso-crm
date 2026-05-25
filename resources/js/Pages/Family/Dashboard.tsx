import { useEffect, useState } from 'react';
import {
    Check,
    X,
    MessageCircle,
    CalendarClock,
    GamepadIcon,
    ShieldAlert,
    ShieldCheck,
    AlertCircle,
    User,
    SmilePlus,
    Smile,
    Meh,
    Frown,
    Plus,
    Calendar,
    Clock,
} from 'lucide-react';
import { router, Head, usePage } from '@inertiajs/react';
import { toast } from '@/lib/toast';
import GamifiedLayout from '@/Layouts/GamifiedLayout';
import { Badge } from '@/Components/ui/Badge';
import { Button } from '@/Components/ui/Button';
import { SlideOver } from '@/Components/ui/SlideOver';
import { TextArea } from '@/Components/ui/TextArea';

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface StudentSummary {
    id: string;
    name: string;
    group: string;
    relationshipType: string;
}

interface ChatRequest {
    id: string;
    studentName: string;
    sopName: string;
    requestedAt: string;
    requestedBy: 'sop' | 'student';
}

interface SessionRequest {
    id: string;
    title: string;
    sopName: string;
    startDate: string;
    startTime: string;
}

interface AppointmentReferralRequest {
    id: string;
    studentName: string;
    reason: string;
    requestedAt: string;
}

interface GameSession {
    id: string;
    gameName: string;
    playedAt: string;
    isValid: boolean;
}

type MoodValue  = 'bad' | 'regular' | 'good' | 'great';
type RiskLevel  = 'low' | 'medium' | 'high';

interface Props {
    students: StudentSummary[];
    selectedStudent: StudentSummary | null;
    mood: MoodValue | null;
    riskLevel: RiskLevel | null;
    hasPendingAppointment: boolean;
    hasPendingChatRequest: boolean;
    gameSessions: GameSession[];
    chatRequests: ChatRequest[];
    sessionRequests: SessionRequest[];
    appointmentReferralRequests: AppointmentReferralRequest[];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const moodConfig: Record<MoodValue, { label: string; Icon: React.ElementType; color: string }> = {
    great:   { label: 'Muy bien', Icon: SmilePlus, color: 'text-state-success' },
    good:    { label: 'Bien',     Icon: Smile,     color: 'text-state-success' },
    regular: { label: 'Regular',  Icon: Meh,       color: 'text-state-warning' },
    bad:     { label: 'Mal',      Icon: Frown,     color: 'text-state-error'   },
};

const riskConfig: Record<RiskLevel, { label: string; Icon: React.ElementType; color: string }> = {
    low:    { label: 'Riesgo bajo',  Icon: ShieldCheck, color: 'text-state-success' },
    medium: { label: 'Riesgo medio', Icon: ShieldAlert, color: 'text-state-warning' },
    high:   { label: 'Riesgo alto',  Icon: ShieldAlert, color: 'text-state-error'   },
};

// ─── Componente principal ─────────────────────────────────────────────────────

export default function FamilyDashboard({
    selectedStudent,
    mood,
    riskLevel,
    hasPendingAppointment,
    hasPendingChatRequest,
    gameSessions,
    chatRequests,
    sessionRequests,
    appointmentReferralRequests,
}: Props) {
    const [apptSlideOpen, setApptSlideOpen] = useState(false);
    const [apptReason, setApptReason]       = useState('');

    const { auth } = usePage<{ auth: { user: { id: string } } }>().props;

    // Echo: near-instant update when SOP closes / opens a chat or creates a pending appointment
    useEffect(() => {
        if (!window.Echo || !auth?.user?.id) return;
        const channel = window.Echo.private(`notifications.user.${auth.user.id}`);
        channel.listen('.SupportRequestUpdated', () => {
            router.reload({ only: ['hasPendingChatRequest', 'chatRequests'] });
        });
        channel.listen('.AppointmentUpdated', (event: { status: string }) => {
            if (event.status === 'pending_family') {
                router.reload({ only: ['sessionRequests'] });
            }
        });
        channel.listen('.AppointmentReferralUpdated', (event: { status: string }) => {
            if (event.status === 'pending_family') {
                router.reload({ only: ['appointmentReferralRequests'] });
            }
        });
        return () => window.Echo.leaveChannel(`private-notifications.user.${auth.user.id}`);
    }, [auth?.user?.id]);

    // Polling fallback (5 s) for all live counters
    useEffect(() => {
        const interval = setInterval(() => {
            router.reload({ only: ['chatRequests', 'sessionRequests', 'appointmentReferralRequests', 'hasPendingAppointment', 'hasPendingChatRequest'] });
        }, 5000);
        return () => clearInterval(interval);
    }, []);

    const handleRequestChat = () => {
        if (!selectedStudent) return;
        router.post('/family/chat-requests', { student_id: selectedStudent.id }, {
            onSuccess: () => toast.success('Solicitud de chat enviada al SOP'),
        });
    };

    const handleRequestAppointment = () => {
        if (!selectedStudent || !apptReason.trim()) return;
        router.post('/family/sessions', {
            student_id: selectedStudent.id,
            reason:     apptReason,
        }, {
            onSuccess: () => {
                setApptSlideOpen(false);
                setApptReason('');
                toast.success('Solicitud de cita enviada al SOP');
            },
        });
    };

    const handleApproveChatRequest = (id: string) => {
        router.post(`/family/chat-requests/${id}/approve`, {}, {
            onSuccess: () => toast.success('Chat aprobado'),
        });
    };

    const handleRejectChatRequest = (id: string) => {
        router.post(`/family/chat-requests/${id}/reject`, {}, {
            onSuccess: () => toast.info('Chat rechazado'),
        });
    };

    const handleApproveSession = (id: string) => {
        router.post(`/family/sessions/${id}/approve`, {}, {
            onSuccess: () => toast.success('Sesión aprobada'),
        });
    };

    const handleRejectSession = (id: string) => {
        router.post(`/family/sessions/${id}/reject`, {}, {
            onSuccess: () => toast.info('Sesión rechazada'),
        });
    };

    const handleApproveAppointmentReferral = (id: string) => {
        router.post(`/family/appointment-requests/${id}/approve`, {}, {
            onSuccess: () => toast.success('Solicitud de cita aprobada'),
        });
    };

    const handleRejectAppointmentReferral = (id: string) => {
        router.post(`/family/appointment-requests/${id}/reject`, {}, {
            onSuccess: () => toast.info('Solicitud de cita rechazada'),
        });
    };

    const pendingCount = chatRequests.length + sessionRequests.length + appointmentReferralRequests.length;

    return (
        <GamifiedLayout>
            <Head title="Dashboard Familia" />
            <div className="flex flex-col gap-8 max-w-3xl mx-auto pb-10">

                {/* ── Header ── */}
                <div className="flex items-start justify-between gap-4">
                    <div className="flex flex-col gap-2">
                        <h1 className="text-2xl font-bold text-text-main font-sans flex items-center gap-3">
                            <div className="p-1.5 bg-brand-surface rounded-xl shrink-0">
                                <User size={20} className="text-brand-primary" />
                            </div>
                            {selectedStudent ? `Dashboard de ${selectedStudent.name}` : 'Panel Familiar'}
                        </h1>
                        <div className="flex items-center gap-4 ml-10">
                            <span className="text-sm text-text-muted font-sans">
                                {selectedStudent
                                    ? `Grupo ${selectedStudent.group}`
                                    : 'Selecciona un alumno para revisar su progreso y solicitudes.'}
                            </span>
                            {selectedStudent && mood && (() => {
                                const { label, Icon, color } = moodConfig[mood];
                                return (
                                    <span className={`flex items-center gap-1 text-sm font-medium font-sans ${color}`}>
                                        <Icon size={15} />
                                        {label}
                                    </span>
                                );
                            })()}
                            {selectedStudent && riskLevel && riskLevel !== 'low' && (() => {
                                const { label, Icon, color } = riskConfig[riskLevel];
                                return (
                                    <span className={`flex items-center gap-1 text-sm font-medium font-sans ${color}`}>
                                        <Icon size={15} />
                                        {label}
                                    </span>
                                );
                            })()}
                        </div>
                    </div>
                    {pendingCount > 0 && (
                        <div className="flex items-center gap-1.5 bg-state-warning-subtle text-state-warning px-4 py-2 rounded-full font-bold font-sans text-sm shrink-0">
                            <AlertCircle size={15} />
                            {pendingCount} Pendiente{pendingCount !== 1 ? 's' : ''}
                        </div>
                    )}
                </div>

                {selectedStudent ? (
                    <div className="flex flex-col gap-8">

                        {/* ── Acciones requeridas ── */}
                        {pendingCount > 0 && (
                            <div className="flex flex-col gap-3">
                                <div className="flex items-center justify-between">
                                    <h2 className="text-base font-semibold text-text-main font-sans flex items-center gap-2">
                                        <AlertCircle size={17} className="text-state-warning" />
                                        Acciones requeridas
                                    </h2>
                                    <span className="text-xs font-bold text-state-warning bg-state-warning-subtle px-2.5 py-1 rounded-full font-sans">
                                        {pendingCount} pendiente{pendingCount !== 1 ? 's' : ''}
                                    </span>
                                </div>

                                <div className="flex flex-col gap-2">
                                    {chatRequests.map((req) => (
                                        <div
                                            key={req.id}
                                            className="bg-bg-card rounded-2xl outline-1 -outline-offset-1 outline-state-warning/30 overflow-hidden"
                                        >
                                            <div className="flex items-center gap-2 px-4 pt-3 pb-2.5 border-b border-state-warning/10">
                                                <MessageCircle size={13} className="text-state-warning" />
                                                <span className="text-xs font-bold text-state-warning uppercase tracking-wider font-sans">
                                                    Solicitud de Chat
                                                </span>
                                                <span className="ml-auto text-[11px] text-text-muted font-sans">{req.requestedAt}</span>
                                            </div>
                                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-4 py-3.5">
                                                <p className="text-sm text-text-main font-sans font-medium leading-snug">
                                                    {req.requestedBy === 'student'
                                                        ? `${req.studentName} ha solicitado hablar con orientación.`
                                                        : `Orientación (${req.sopName}) solicita iniciar un chat.`}
                                                </p>
                                                <div className="flex gap-2 shrink-0">
                                                    <Button
                                                        variant="ghost"
                                                        onClick={() => handleRejectChatRequest(req.id)}
                                                        className="text-state-error hover:bg-state-error-subtle/50 gap-1.5"
                                                    >
                                                        <X size={15} /> Rechazar
                                                    </Button>
                                                    <Button onClick={() => handleApproveChatRequest(req.id)}>Aprobar</Button>
                                                </div>
                                            </div>
                                        </div>
                                    ))}

                                    {appointmentReferralRequests.map((req) => (
                                        <div
                                            key={req.id}
                                            className="bg-bg-card rounded-2xl outline-1 -outline-offset-1 outline-state-warning/30 overflow-hidden"
                                        >
                                            <div className="flex items-center gap-2 px-4 pt-3 pb-2.5 border-b border-state-warning/10">
                                                <Calendar size={13} className="text-state-warning" />
                                                <span className="text-xs font-bold text-state-warning uppercase tracking-wider font-sans">
                                                    Solicitud de Cita
                                                </span>
                                                <span className="ml-auto text-[11px] text-text-muted font-sans">{req.requestedAt}</span>
                                            </div>
                                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-4 py-3.5">
                                                <div className="flex flex-col gap-0.5">
                                                    <p className="text-sm text-text-main font-sans font-medium leading-snug">
                                                        {req.studentName} solicita una cita con orientación.
                                                    </p>
                                                    {req.reason && (
                                                        <p className="text-xs text-text-muted font-sans line-clamp-2">{req.reason}</p>
                                                    )}
                                                </div>
                                                <div className="flex gap-2 shrink-0">
                                                    <Button
                                                        variant="ghost"
                                                        onClick={() => handleRejectAppointmentReferral(req.id)}
                                                        className="text-state-error hover:bg-state-error-subtle/50 gap-1.5"
                                                    >
                                                        <X size={15} /> Rechazar
                                                    </Button>
                                                    <Button onClick={() => handleApproveAppointmentReferral(req.id)}>Aprobar</Button>
                                                </div>
                                            </div>
                                        </div>
                                    ))}

                                    {sessionRequests.map((sess) => (
                                        <div
                                            key={sess.id}
                                            className="bg-bg-card rounded-2xl outline-1 -outline-offset-1 outline-state-warning/30 overflow-hidden"
                                        >
                                            <div className="flex items-center gap-2 px-4 pt-3 pb-2.5 border-b border-state-warning/10">
                                                <CalendarClock size={13} className="text-state-warning" />
                                                <span className="text-xs font-bold text-state-warning uppercase tracking-wider font-sans">
                                                    Sesión Programada
                                                </span>
                                                <span className="ml-auto text-[11px] text-text-muted font-sans">
                                                    {sess.startDate} · {sess.startTime}
                                                </span>
                                            </div>
                                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-4 py-3.5">
                                                <div className="flex flex-col gap-0.5">
                                                    <p className="text-sm text-text-main font-sans font-medium">{sess.title}</p>
                                                    <p className="text-xs text-text-muted font-sans">Con {sess.sopName}</p>
                                                </div>
                                                <div className="flex gap-2 shrink-0">
                                                    <Button
                                                        variant="ghost"
                                                        onClick={() => handleRejectSession(sess.id)}
                                                        className="text-state-error hover:bg-state-error-subtle/50 gap-1.5"
                                                    >
                                                        <X size={15} /> Rechazar
                                                    </Button>
                                                    <Button onClick={() => handleApproveSession(sess.id)}>Aprobar</Button>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* ── Solicitar contacto ── */}
                        <div className="flex flex-col gap-3">
                            <h2 className="text-base font-semibold text-text-main font-sans flex items-center gap-2">
                                <Plus size={17} className="text-brand-primary" />
                                Solicitar contacto
                            </h2>

                            <div className="flex flex-col sm:flex-row gap-3">
                                {hasPendingChatRequest ? (
                                    <div className="flex items-center gap-3 px-4 py-3.5 rounded-2xl bg-bg-app outline-1 -outline-offset-1 outline-border-line flex-1 cursor-default">
                                        <div className="p-2 bg-bg-card rounded-xl shrink-0">
                                            <Clock size={16} className="text-text-muted" />
                                        </div>
                                        <div className="flex flex-col items-start">
                                            <span className="text-sm font-semibold font-sans text-text-muted">Chat solicitado</span>
                                            <span className="text-xs text-text-muted font-sans font-normal">Pendiente de confirmación</span>
                                        </div>
                                    </div>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={handleRequestChat}
                                        className="group flex items-center gap-3 px-4 py-3.5 rounded-2xl bg-bg-card outline-1 -outline-offset-1 outline-border-line hover:outline-brand-primary hover:bg-brand-surface text-sm font-semibold text-text-main font-sans transition-all flex-1"
                                    >
                                        <div className="p-2 bg-brand-surface group-hover:bg-bg-card rounded-xl transition-colors shrink-0">
                                            <MessageCircle size={16} className="text-brand-primary" />
                                        </div>
                                        <div className="flex flex-col items-start">
                                            <span className="text-sm font-semibold font-sans">Chat con Orientación</span>
                                            <span className="text-xs text-text-muted font-sans font-normal">Solicitud inmediata</span>
                                        </div>
                                    </button>
                                )}

                                {hasPendingAppointment ? (
                                    <div className="flex items-center gap-3 px-4 py-3.5 rounded-2xl bg-bg-app outline-1 -outline-offset-1 outline-border-line flex-1 cursor-default">
                                        <div className="p-2 bg-bg-card rounded-xl shrink-0">
                                            <Clock size={16} className="text-text-muted" />
                                        </div>
                                        <div className="flex flex-col items-start">
                                            <span className="text-sm font-semibold font-sans text-text-muted">Cita solicitada</span>
                                            <span className="text-xs text-text-muted font-sans font-normal">Pendiente de confirmación</span>
                                        </div>
                                    </div>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => setApptSlideOpen(true)}
                                        className="group flex items-center gap-3 px-4 py-3.5 rounded-2xl bg-bg-card outline-1 -outline-offset-1 outline-border-line hover:outline-brand-primary hover:bg-brand-surface text-sm font-semibold text-text-main font-sans transition-all flex-1"
                                    >
                                        <div className="p-2 bg-brand-surface group-hover:bg-bg-card rounded-xl transition-colors shrink-0">
                                            <Calendar size={16} className="text-brand-primary" />
                                        </div>
                                        <div className="flex flex-col items-start">
                                            <span className="text-sm font-semibold font-sans">Solicitar cita</span>
                                            <span className="text-xs text-text-muted font-sans font-normal">El SOP confirmará la fecha</span>
                                        </div>
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* ── Actividad Reciente ── */}
                        <div className="flex flex-col gap-3">
                            <div className="flex items-center justify-between">
                                <h2 className="text-base font-semibold text-text-main font-sans flex items-center gap-2">
                                    <GamepadIcon size={17} className="text-brand-primary" />
                                    Actividad Reciente
                                </h2>
                                <span className="text-xs font-semibold bg-brand-surface text-brand-primary px-3 py-1 rounded-full font-sans">
                                    {gameSessions.length} registros
                                </span>
                            </div>

                            {gameSessions.length > 0 ? (
                                <div className="bg-bg-card rounded-2xl outline-1 -outline-offset-1 outline-border-line overflow-hidden divide-y divide-border-line">
                                    {gameSessions.map((session) => (
                                        <div
                                            key={session.id}
                                            className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-bg-app transition-colors"
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-lg bg-brand-surface flex items-center justify-center shrink-0">
                                                    <GamepadIcon size={14} className="text-brand-primary" />
                                                </div>
                                                <div className="flex flex-col gap-0.5">
                                                    <span className="text-sm font-semibold text-text-main font-sans">
                                                        {session.gameName}
                                                    </span>
                                                    <span className="text-xs text-text-muted font-sans">{session.playedAt}</span>
                                                </div>
                                            </div>
                                            <Badge
                                                label={session.isValid ? 'Válida' : 'Inválida'}
                                                variant={session.isValid ? 'green' : 'gray'}
                                            />
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="bg-bg-card p-10 rounded-2xl outline-1 -outline-offset-1 outline-border-line flex flex-col items-center justify-center gap-3 text-center">
                                    <div className="w-12 h-12 rounded-full bg-brand-surface flex items-center justify-center">
                                        <GamepadIcon size={20} className="text-brand-primary opacity-50" />
                                    </div>
                                    <p className="text-sm text-text-muted font-sans">
                                        No hay partidas registradas aún para este alumno.
                                    </p>
                                </div>
                            )}
                        </div>

                    </div>
                ) : (

                    /* ── Sin alumno asignado ── */
                    <div className="bg-bg-card p-14 rounded-2xl outline-1 -outline-offset-1 outline-border-line flex flex-col items-center justify-center gap-4 text-center">
                        <div className="bg-brand-surface p-5 rounded-2xl">
                            <User size={34} className="text-brand-primary" />
                        </div>
                        <div className="flex flex-col gap-1.5 max-w-sm">
                            <p className="text-base text-text-body font-semibold font-sans">
                                No tienes alumnos asignados actualmente.
                            </p>
                            <p className="text-sm text-text-muted font-sans leading-relaxed">
                                Cuando se te asigne un estudiante, podrás ver aquí su actividad reciente y solicitar contacto con orientación.
                            </p>
                        </div>
                    </div>

                )}
            </div>

            {/* ── SlideOver solicitud de cita ── */}
            <SlideOver
                isOpen={apptSlideOpen}
                onClose={() => { setApptSlideOpen(false); setApptReason(''); }}
                title="Solicitar cita con Orientación"
                description={selectedStudent ? `Alumno: ${selectedStudent.name}` : ''}
                width="md"
                footer={
                    <div className="flex justify-end gap-2 w-full">
                        <Button variant="ghost" onClick={() => { setApptSlideOpen(false); setApptReason(''); }}>
                            Cancelar
                        </Button>
                        <Button
                            disabled={!apptReason.trim()}
                            onClick={handleRequestAppointment}
                        >
                            Enviar solicitud
                        </Button>
                    </div>
                }
            >
                <div className="flex flex-col gap-5 p-1">
                    <p className="text-sm text-text-muted font-sans leading-relaxed">
                        Indica el motivo de la cita. El equipo de Orientación recibirá tu solicitud y confirmará la fecha y hora.
                    </p>
                    <TextArea
                        label="Motivo de la cita"
                        rows={5}
                        placeholder="Ej: Me gustaría hablar sobre el progreso académico y emocional de mi hijo/a..."
                        value={apptReason}
                        onChange={(e) => setApptReason(e.target.value)}
                        maxLength={500}
                    />
                </div>
            </SlideOver>
        </GamifiedLayout>
    );
}
