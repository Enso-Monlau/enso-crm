import { useEffect, useState } from 'react';
import {
    Check,
    X,
    MessageCircle,
    CalendarClock,
    GamepadIcon,
    ShieldAlert,
    AlertCircle,
    User,
    SmilePlus,
    Smile,
    Meh,
    Frown,
    Plus,
    Calendar,
} from 'lucide-react';
import { router, Head } from '@inertiajs/react';
import { toast } from '@/lib/toast';
import GamifiedLayout from '@/Layouts/GamifiedLayout';
import { Badge } from '@/Components/ui/Badge';
import { Button } from '@/Components/ui/Button';

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface StudentSummary {
    id: string;
    name: string;
    group: string;
    stage: string;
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

interface GameSession {
    id: string;
    gameName: string;
    playedAt: string;
    isValid: boolean;
}

type MoodValue = 'bad' | 'regular' | 'good' | 'great';
type RiskLevel = 'low' | 'medium' | 'high';

interface Props {
    students: StudentSummary[];
    selectedStudent: StudentSummary | null;
    mood: MoodValue | null;
    riskLevel: RiskLevel | null;
    gameSessions: GameSession[];
    chatRequests: ChatRequest[];
    sessionRequests: SessionRequest[];
}

// ─── Helpers de display ───────────────────────────────────────────────────────

const moodConfig: Record<MoodValue, { label: string; icon: React.ElementType; iconColor: string; variant: 'green' | 'yellow' | 'gray' | 'red' }> = {
    great:   { label: 'Muy bien',  icon: SmilePlus, iconColor: 'text-state-success', variant: 'green'  },
    good:    { label: 'Bien',      icon: Smile,     iconColor: 'text-state-success', variant: 'green'  },
    regular: { label: 'Regular',   icon: Meh,       iconColor: 'text-state-warning', variant: 'yellow' },
    bad:     { label: 'Mal',       icon: Frown,     iconColor: 'text-state-error',   variant: 'red'    },
};

const riskConfig: Record<RiskLevel, { label: string; variant: 'green' | 'yellow' | 'red' }> = {
    low:    { label: 'Bajo',  variant: 'green'  },
    medium: { label: 'Medio', variant: 'yellow' },
    high:   { label: 'Alto',  variant: 'red'    },
};

// ─── Componente principal ─────────────────────────────────────────────────────

export default function TutorDashboard({
    selectedStudent,
    mood,
    riskLevel,
    gameSessions,
    chatRequests,
    sessionRequests,
}: Props) {
    const [showApptForm, setShowApptForm] = useState(false);
    const [apptForm, setApptForm]         = useState({ title: '', start_time: '', end_time: '', observations: '' });

    // Polling en tiempo real para solicitudes pendientes
    useEffect(() => {
        const interval = setInterval(() => {
            router.reload({ only: ['chatRequests', 'sessionRequests'] });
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
        if (!selectedStudent || !apptForm.title || !apptForm.start_time || !apptForm.end_time) return;
        router.post('/family/sessions', {
            student_id:   selectedStudent.id,
            title:        apptForm.title,
            start_time:   apptForm.start_time,
            end_time:     apptForm.end_time,
            observations: apptForm.observations,
        }, {
            onSuccess: () => {
                setShowApptForm(false);
                setApptForm({ title: '', start_time: '', end_time: '', observations: '' });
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

    const pendingCount = chatRequests.length + sessionRequests.length;

    return (
        <GamifiedLayout>
            <Head title="Dashboard Tutoría" />
            <div className="flex flex-col gap-8 max-w-3xl mx-auto pb-10">

                {/* ── Header ── */}
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-text-main font-sans flex items-center gap-2">
                            <User size={24} className="text-brand-primary" />
                            {selectedStudent ? `Dashboard de ${selectedStudent.name}` : 'Panel de Tutoría'}
                        </h1>
                        <p className="text-sm text-text-muted font-sans mt-1">
                            {selectedStudent 
                                ? `Grupo ${selectedStudent.group} · ${selectedStudent.stage}` 
                                : 'Selecciona un alumno para revisar su progreso y solicitudes.'}
                        </p>
                    </div>
                    {pendingCount > 0 && (
                        <div className="flex items-center gap-1.5 bg-state-warning-subtle text-state-warning px-4 py-2 rounded-full font-bold font-sans text-sm shrink-0">
                            <AlertCircle size={16} />
                            {pendingCount} Pendiente{pendingCount !== 1 ? 's' : ''}
                        </div>
                    )}
                </div>

                {selectedStudent ? (
                    <div className="flex flex-col gap-8">
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="bg-bg-card p-5 rounded-xl outline-1 -outline-offset-1 outline-border-line flex flex-col gap-3">
                                <div className="flex items-center gap-2">
                                    <Smile size={18} className="text-brand-primary" />
                                    <span className="text-xs font-bold text-text-muted uppercase tracking-wider font-sans">
                                        Estado hoy
                                    </span>
                                </div>
                                {mood ? (
                                    <div className="flex items-center gap-3 mt-1">
                                        {(() => {
                                            const MoodIcon = moodConfig[mood].icon;
                                            return <MoodIcon size={36} strokeWidth={1.5} className={moodConfig[mood].iconColor} />;
                                        })()}
                                        <Badge
                                            withDot={false}
                                            label={moodConfig[mood].label}
                                            variant={moodConfig[mood].variant}
                                        />
                                    </div>
                                ) : (
                                    <p className="text-sm text-text-muted italic font-sans mt-2">Sin registro hoy</p>
                                )}
                            </div>

                            <div className="bg-bg-card p-5 rounded-xl outline-1 -outline-offset-1 outline-border-line flex flex-col gap-3">
                                <div className="flex items-center gap-2">
                                    <ShieldAlert size={18} className="text-brand-primary" />
                                    <span className="text-xs font-bold text-text-muted uppercase tracking-wider font-sans">
                                        Nivel de Riesgo
                                    </span>
                                </div>
                                {riskLevel ? (
                                    <div className="mt-2">
                                        <Badge
                                            label={riskConfig[riskLevel].label}
                                            variant={riskConfig[riskLevel].variant}
                                            withDot
                                        />
                                    </div>
                                ) : (
                                    <p className="text-sm text-text-muted italic font-sans mt-2">Evaluación pendiente</p>
                                )}
                            </div>
                        </div>

                        {pendingCount > 0 && (
                            <div className="flex flex-col gap-4">
                                <h2 className="text-lg font-semibold text-text-main font-sans flex items-center gap-2">
                                    <AlertCircle size={20} className="text-state-warning" />
                                    Acciones requeridas
                                </h2>

                                <div className="flex flex-col gap-3">
                                    {chatRequests.map((req) => (
                                        <div key={req.id} className="bg-state-warning-subtle/30 p-4 rounded-xl outline-1 -outline-offset-1 outline-state-warning/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                            <div className="flex gap-3">
                                                <div className="mt-1 bg-bg-card p-2 rounded-full h-fit outline-1 -outline-offset-1 outline-border-line">
                                                    <MessageCircle size={18} className="text-state-warning" />
                                                </div>
                                                <div className="flex flex-col gap-1">
                                                    <span className="text-xs font-bold text-state-warning uppercase tracking-wider font-sans">
                                                        Solicitud de Chat
                                                    </span>
                                                    <p className="text-sm text-text-main font-sans font-medium">
                                                        {req.requestedBy === 'student'
                                                            ? `${req.studentName} ha solicitado hablar con orientación.`
                                                            : `Orientación (${req.sopName}) solicita iniciar un chat.`
                                                        }
                                                    </p>
                                                    <span className="text-xs text-text-muted font-sans">
                                                        {req.requestedAt}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="flex gap-2 shrink-0">
                                                <Button variant="ghost" onClick={() => handleRejectChatRequest(req.id)} className="text-state-error hover:bg-state-error-subtle/50">
                                                    <X size={18} />
                                                </Button>
                                                <Button onClick={() => handleApproveChatRequest(req.id)}>
                                                    Aprobar
                                                </Button>
                                            </div>
                                        </div>
                                    ))}

                                    {sessionRequests.map((sess) => (
                                        <div key={sess.id} className="bg-state-warning-subtle/30 p-4 rounded-xl outline-1 -outline-offset-1 outline-state-warning/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                            <div className="flex gap-3">
                                                <div className="mt-1 bg-bg-card p-2 rounded-full h-fit outline-1 -outline-offset-1 outline-border-line">
                                                    <CalendarClock size={18} className="text-state-warning" />
                                                </div>
                                                <div className="flex flex-col gap-1">
                                                    <span className="text-xs font-bold text-state-warning uppercase tracking-wider font-sans">
                                                        Sesión Programada
                                                    </span>
                                                    <p className="text-sm text-text-main font-sans font-medium">
                                                        {sess.title}
                                                    </p>
                                                    <p className="text-sm text-text-body font-sans">
                                                        Con {sess.sopName}
                                                    </p>
                                                    <span className="text-xs text-text-muted font-sans">
                                                        {sess.startDate} · {sess.startTime}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="flex gap-2 shrink-0">
                                                <Button variant="ghost" onClick={() => handleRejectSession(sess.id)} className="text-state-error hover:bg-state-error-subtle/50">
                                                    <X size={18} />
                                                </Button>
                                                <Button onClick={() => handleApproveSession(sess.id)}>
                                                    Aprobar
                                                </Button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* ── Solicitar contacto con Orientación ── */}
                        <div className="flex flex-col gap-4">
                            <h2 className="text-lg font-semibold text-text-main font-sans flex items-center gap-2">
                                <Plus size={20} className="text-brand-primary" />
                                Solicitar contacto
                            </h2>

                            <div className="flex flex-col sm:flex-row gap-3">
                                <button
                                    type="button"
                                    onClick={handleRequestChat}
                                    className="flex items-center gap-2 px-4 py-3 rounded-xl bg-bg-card outline-1 -outline-offset-1 outline-border-line hover:outline-brand-primary hover:bg-brand-surface text-sm font-semibold text-text-main font-sans transition-all flex-1 justify-center"
                                >
                                    <MessageCircle size={16} className="text-brand-primary" />
                                    Solicitar chat de Orientación
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setShowApptForm(v => !v)}
                                    className="flex items-center gap-2 px-4 py-3 rounded-xl bg-bg-card outline-1 -outline-offset-1 outline-border-line hover:outline-brand-primary hover:bg-brand-surface text-sm font-semibold text-text-main font-sans transition-all flex-1 justify-center"
                                >
                                    <Calendar size={16} className="text-brand-primary" />
                                    Solicitar cita
                                </button>
                            </div>

                            {/* Formulario inline de cita */}
                            {showApptForm && (
                                <div className="flex flex-col gap-4 p-4 bg-bg-card rounded-xl outline-1 -outline-offset-1 outline-border-line">
                                    <span className="text-sm font-semibold text-text-main font-sans">Nueva solicitud de cita</span>

                                    <div className="flex flex-col gap-1">
                                        <label className="text-xs font-bold text-text-muted uppercase tracking-wider font-sans">Motivo / título</label>
                                        <input
                                            type="text"
                                            placeholder="Ej: Seguimiento trimestral"
                                            value={apptForm.title}
                                            onChange={e => setApptForm(f => ({ ...f, title: e.target.value }))}
                                            className="text-sm bg-bg-app rounded-lg px-3 py-2 outline-1 -outline-offset-1 outline-border-line text-text-main font-sans focus:outline-brand-primary w-full"
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="flex flex-col gap-1">
                                            <label className="text-xs font-bold text-text-muted uppercase tracking-wider font-sans">Inicio</label>
                                            <input
                                                type="datetime-local"
                                                value={apptForm.start_time}
                                                onChange={e => setApptForm(f => ({ ...f, start_time: e.target.value }))}
                                                className="text-sm bg-bg-app rounded-lg px-3 py-2 outline-1 -outline-offset-1 outline-border-line text-text-main font-sans focus:outline-brand-primary w-full"
                                            />
                                        </div>
                                        <div className="flex flex-col gap-1">
                                            <label className="text-xs font-bold text-text-muted uppercase tracking-wider font-sans">Fin</label>
                                            <input
                                                type="datetime-local"
                                                value={apptForm.end_time}
                                                onChange={e => setApptForm(f => ({ ...f, end_time: e.target.value }))}
                                                className="text-sm bg-bg-app rounded-lg px-3 py-2 outline-1 -outline-offset-1 outline-border-line text-text-main font-sans focus:outline-brand-primary w-full"
                                            />
                                        </div>
                                    </div>

                                    <div className="flex flex-col gap-1">
                                        <label className="text-xs font-bold text-text-muted uppercase tracking-wider font-sans">Observaciones (opcional)</label>
                                        <textarea
                                            rows={2}
                                            placeholder="Motivo de la cita, contexto..."
                                            value={apptForm.observations}
                                            onChange={e => setApptForm(f => ({ ...f, observations: e.target.value }))}
                                            className="text-sm bg-bg-app rounded-lg px-3 py-2 outline-1 -outline-offset-1 outline-border-line text-text-main font-sans focus:outline-brand-primary resize-none w-full"
                                        />
                                    </div>

                                    <div className="flex gap-2 justify-end">
                                        <Button variant="ghost" onClick={() => setShowApptForm(false)}>
                                            Cancelar
                                        </Button>
                                        <Button
                                            onClick={handleRequestAppointment}
                                            disabled={!apptForm.title || !apptForm.start_time || !apptForm.end_time}
                                        >
                                            Enviar solicitud
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* ── Historial de partidas ── */}
                        <div className="flex flex-col gap-4">
                            <div className="flex items-center justify-between">
                                <h2 className="text-lg font-semibold text-text-main font-sans flex items-center gap-2">
                                    <GamepadIcon size={20} className="text-brand-primary" />
                                    Actividad Reciente
                                </h2>
                                <span className="text-xs font-semibold bg-brand-surface text-brand-primary px-3 py-1 rounded-full font-sans">
                                    {gameSessions.length} registros
                                </span>
                            </div>

                            {gameSessions.length > 0 ? (
                                <div className="flex flex-col gap-2">
                                    {gameSessions.map((session) => (
                                        <div key={session.id} className="bg-bg-card p-3 rounded-xl outline-1 -outline-offset-1 outline-border-line flex items-center justify-between gap-4 hover:bg-bg-app transition-colors">
                                            <div className="flex flex-col gap-0.5">
                                                <span className="text-sm font-semibold text-text-main font-sans">
                                                    {session.gameName}
                                                </span>
                                                <span className="text-xs text-text-muted font-sans">
                                                    {session.playedAt}
                                                </span>
                                            </div>
                                            <Badge
                                                label={session.isValid ? 'Válida' : 'Inválida'}
                                                variant={session.isValid ? 'green' : 'gray'}
                                            />
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="bg-bg-card p-8 rounded-xl outline-1 -outline-offset-1 outline-border-line text-center">
                                    <p className="text-sm text-text-muted font-sans">
                                        No hay partidas registradas aún para este alumno.
                                    </p>
                                </div>
                            )}
                        </div>

                    </div>
                ) : (
                    <div className="bg-bg-card p-12 rounded-xl outline-1 -outline-offset-1 outline-border-line flex flex-col items-center justify-center gap-3">
                        <div className="bg-brand-surface p-4 rounded-full text-brand-primary">
                            <User size={32} />
                        </div>
                        <p className="text-base text-text-body font-medium font-sans text-center">
                            No tienes alumnos asignados actualmente.
                        </p>
                        <p className="text-sm text-text-muted font-sans text-center max-w-sm">
                            Cuando se te asigne un estudiante, podrás ver aquí su estado emocional, nivel de riesgo y actividad reciente.
                        </p>
                    </div>
                )}
            </div>
        </GamifiedLayout>
    );
}