import { useEffect } from 'react';
import { Check, X, MessageCircle, CalendarClock, GamepadIcon, ShieldAlert, Smile } from 'lucide-react';
import { router, Head } from '@inertiajs/react';
import GamifiedLayout from '@/Layouts/GamifiedLayout';
import { Card } from '@/Components/ui/Card';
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

const moodConfig: Record<MoodValue, { label: string; emoji: string; variant: 'green' | 'yellow' | 'gray' | 'red' }> = {
    great:   { label: 'Muy bien',  emoji: '😄', variant: 'green'  },
    good:    { label: 'Bien',      emoji: '🙂', variant: 'green'  },
    regular: { label: 'Regular',   emoji: '😐', variant: 'yellow' },
    bad:     { label: 'Mal',       emoji: '😞', variant: 'red'    },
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

    // Polling en tiempo real para solicitudes pendientes
    useEffect(() => {
        const interval = setInterval(() => {
            router.reload({ only: ['chatRequests', 'sessionRequests'] });
        }, 5000);
        return () => clearInterval(interval);
    }, []);

    const handleApproveChatRequest = (id: string) => {
        router.post(`/family/chat-requests/${id}/approve`);
    };

    const handleRejectChatRequest = (id: string) => {
        router.post(`/family/chat-requests/${id}/reject`);
    };

    const handleApproveSession = (id: string) => {
        router.post(`/family/sessions/${id}/approve`);
    };

    const handleRejectSession = (id: string) => {
        router.post(`/family/sessions/${id}/reject`);
    };

    const pendingCount = chatRequests.length + sessionRequests.length;

    return (
        <GamifiedLayout>
            <Head title="Dashboard" />
            <div className="flex flex-col gap-6 max-w-2xl mx-auto">

                {selectedStudent ? (
                    <>
                        {/* ── Estado del alumno ── */}
                        <div className="grid grid-cols-2 gap-3">
                            <Card className="p-4 gap-3">
                                <div className="flex items-center gap-2">
                                    <Smile size={16} className="text-brand-primary" />
                                    <span className="text-xs font-semibold text-text-muted uppercase tracking-wider font-sans">
                                        Estado hoy
                                    </span>
                                </div>
                                {mood ? (
                                    <div className="flex items-center gap-2">
                                        <span className="text-2xl">{moodConfig[mood].emoji}</span>
                                        <Badge
                                            label={moodConfig[mood].label}
                                            variant={moodConfig[mood].variant}
                                        />
                                    </div>
                                ) : (
                                    <p className="text-sm text-text-muted italic font-sans">Sin registrar</p>
                                )}
                            </Card>

                            <Card className="p-4 gap-3">
                                <div className="flex items-center gap-2">
                                    <ShieldAlert size={16} className="text-brand-primary" />
                                    <span className="text-xs font-semibold text-text-muted uppercase tracking-wider font-sans">
                                        Riesgo
                                    </span>
                                </div>
                                {riskLevel ? (
                                    <Badge
                                        label={riskConfig[riskLevel].label}
                                        variant={riskConfig[riskLevel].variant}
                                        withDot
                                    />
                                ) : (
                                    <p className="text-sm text-text-muted italic font-sans">Sin datos</p>
                                )}
                            </Card>
                        </div>

                        {/* ── Historial de partidas ── */}
                        <div className="flex flex-col gap-3">
                            <div className="flex items-center gap-2">
                                <GamepadIcon size={18} className="text-brand-primary" />
                                <h3 className="text-base font-bold text-text-main font-sans">
                                    Últimas partidas
                                </h3>
                            </div>

                            {gameSessions.length > 0 ? (
                                <Card className="divide-y divide-border-line p-0 overflow-hidden">
                                    {gameSessions.map((session) => (
                                        <div
                                            key={session.id}
                                            className="flex items-center justify-between gap-3 px-4 py-3"
                                        >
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
                                </Card>
                            ) : (
                                <Card className="p-5">
                                    <p className="text-sm text-text-muted italic font-sans">
                                        No hay partidas registradas aún.
                                    </p>
                                </Card>
                            )}
                        </div>

                        {/* ── Solicitudes pendientes de aprobación ── */}
                        <div className="flex flex-col gap-3">
                            <div className="flex items-center justify-between">
                                <h3 className="text-base font-bold text-text-main font-sans">
                                    Solicitudes pendientes
                                </h3>
                                {pendingCount > 0 && (
                                    <span className="text-xs font-semibold bg-state-warning-subtle text-state-warning px-3 py-1 rounded-full font-sans">
                                        {pendingCount} pendiente{pendingCount !== 1 ? 's' : ''}
                                    </span>
                                )}
                            </div>

                            {/* Chat requests */}
                            {chatRequests.length > 0 && (
                                <div className="flex flex-col gap-3">
                                    <div className="flex items-center gap-2">
                                        <MessageCircle size={15} className="text-text-muted" />
                                        <span className="text-sm font-semibold text-text-muted font-sans">
                                            Chat con orientación
                                        </span>
                                    </div>
                                    {chatRequests.map((req) => (
                                        <Card key={req.id} className="gap-4 p-5">
                                            <div className="flex flex-col gap-1.5">
                                                <Badge label="Pendiente de aprobación" variant="yellow" withDot />
                                                <p className="text-sm text-text-body font-sans">
                                                    {req.requestedBy === 'student'
                                                        ? `${req.studentName} ha solicitado hablar con el equipo de orientación`
                                                        : `El equipo de orientación (${req.sopName}) solicita iniciar un chat con ${req.studentName}`
                                                    }
                                                </p>
                                                <span className="text-xs text-text-muted font-sans">
                                                    Solicitado {req.requestedAt}
                                                </span>
                                            </div>
                                            <div className="flex gap-2 justify-end">
                                                <Button
                                                    variant="ghost"
                                                    icon={<X size={16} />}
                                                    iconPosition="left"
                                                    onClick={() => handleRejectChatRequest(req.id)}
                                                    className="text-state-error hover:bg-state-error-subtle/50"
                                                >
                                                    Rechazar
                                                </Button>
                                                <Button
                                                    icon={<Check size={16} />}
                                                    iconPosition="left"
                                                    onClick={() => handleApproveChatRequest(req.id)}
                                                >
                                                    Aprobar
                                                </Button>
                                            </div>
                                        </Card>
                                    ))}
                                </div>
                            )}

                            {/* Session requests */}
                            {sessionRequests.length > 0 && (
                                <div className="flex flex-col gap-3">
                                    <div className="flex items-center gap-2">
                                        <CalendarClock size={15} className="text-text-muted" />
                                        <span className="text-sm font-semibold text-text-muted font-sans">
                                            Sesiones con orientación
                                        </span>
                                    </div>
                                    {sessionRequests.map((sess) => (
                                        <Card key={sess.id} className="gap-4 p-5">
                                            <div className="flex flex-col gap-1.5">
                                                <Badge label="Sesión pendiente de aprobación" variant="yellow" withDot />
                                                <p className="text-sm font-semibold text-text-main font-sans">
                                                    {sess.title}
                                                </p>
                                                <p className="text-sm text-text-body font-sans">
                                                    {sess.sopName} ha solicitado una sesión con {selectedStudent.name}
                                                </p>
                                                <span className="text-xs text-text-muted font-sans">
                                                    {sess.startDate} · {sess.startTime}
                                                </span>
                                            </div>
                                            <div className="flex gap-2 justify-end">
                                                <Button
                                                    variant="ghost"
                                                    icon={<X size={16} />}
                                                    iconPosition="left"
                                                    onClick={() => handleRejectSession(sess.id)}
                                                    className="text-state-error hover:bg-state-error-subtle/50"
                                                >
                                                    Rechazar
                                                </Button>
                                                <Button
                                                    icon={<Check size={16} />}
                                                    iconPosition="left"
                                                    onClick={() => handleApproveSession(sess.id)}
                                                >
                                                    Aprobar
                                                </Button>
                                            </div>
                                        </Card>
                                    ))}
                                </div>
                            )}

                            {pendingCount === 0 && (
                                <Card className="p-5">
                                    <p className="text-sm text-text-muted italic font-sans">
                                        No hay solicitudes pendientes.
                                    </p>
                                </Card>
                            )}
                        </div>
                    </>
                ) : (
                    <Card className="p-10">
                        <p className="text-sm text-text-muted italic font-sans text-center">
                            No tienes alumnos asignados.
                        </p>
                    </Card>
                )}

            </div>
        </GamifiedLayout>
    );
}
