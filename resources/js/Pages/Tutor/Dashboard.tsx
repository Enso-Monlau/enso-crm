import React from 'react';
import { Check, X, MessageCircle, User, BookOpen } from 'lucide-react';
import GamifiedLayout from '../../Layouts/GamifiedLayout';
import { Card } from '../../Components/ui/Card';
import { Badge } from '../../Components/ui/Badge';
import { Button } from '../../Components/ui/Button';
import { Avatar } from '../../Components/ui/Avatar';

export interface StudentSummary {
    id: string;
    name: string;
    group: string;
    stage: string;
    relationshipType: string; 
}

export interface ChatRequest {
    id: string;
    studentName: string;
    sopName: string;
    requestedAt: string;
    requestedBy: 'sop' | 'alumn';
}

interface Props {
    student: StudentSummary;
    chatRequests: ChatRequest[];         
    activeChatExists: boolean;          
}


export default function TutorLegalDashboard({
    student,
    chatRequests,
    activeChatExists,
}: Props) {

    const handleApprove = (requestId: string) => {
        // TODO: POST /tutor-legal/chat-requests/:id/approve
        console.log('Aprobar solicitud:', requestId);
    };

    const handleReject = (requestId: string) => {
        // TODO: POST /tutor-legal/chat-requests/:id/reject
        console.log('Rechazar solicitud:', requestId);
    };

    return (
        <GamifiedLayout>
            <div className="flex flex-col gap-6 max-w-2xl mx-auto">
                <Card className="gap-4 p-6">
                    <div className="flex items-center gap-4">
                        <Avatar name={student.name} size="lg" className="bg-brand-surface text-brand-primary shrink-0" />
                        <div className="flex flex-col gap-1">
                            <h2 className="text-lg font-bold text-text-main font-sans">
                                {student.name}
                            </h2>
                            <p className="text-sm text-text-muted font-sans">
                                {student.relationshipType}
                            </p>
                        </div>
                    </div>

                    <div className="h-px bg-border-line" />

                    <div className="grid grid-cols-2 gap-4">
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-brand-surface flex items-center justify-center shrink-0">
                                <User size={16} className="text-brand-primary" />
                            </div>
                            <div className="flex flex-col">
                                <span className="text-xs text-text-muted font-sans">Grupo</span>
                                <span className="text-sm font-semibold text-text-main font-sans">
                                    {student.group}
                                </span>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-brand-surface flex items-center justify-center shrink-0">
                                <BookOpen size={16} className="text-brand-primary" />
                            </div>
                            <div className="flex flex-col">
                                <span className="text-xs text-text-muted font-sans">Etapa</span>
                                <span className="text-sm font-semibold text-text-main font-sans">
                                    {student.stage}
                                </span>
                            </div>
                        </div>
                    </div>
                </Card>

                <div className="flex flex-col gap-3">
                    <div className="flex items-center gap-2">
                        <MessageCircle size={18} className="text-brand-primary" />
                        <h3 className="text-base font-bold text-text-main font-sans">
                            Chat con orientación
                        </h3>
                    </div>

                    {chatRequests.length > 0 ? (
                        <div className="flex flex-col gap-3">
                            {chatRequests.map((req) => (
                                <Card key={req.id} className="gap-4 p-5">
                                    <div className="flex items-start justify-between gap-4">
                                        <div className="flex flex-col gap-1.5">
                                            <div className="flex items-center gap-2">
                                                <Badge label="Pendiente de aprobación" variant="yellow" withDot />
                                            </div>
                                            <p className="text-sm text-text-body font-sans">
                                                {req.requestedBy === 'alumn'
                                                    ? `${req.studentName} ha solicitado hablar con el equipo de orientación`
                                                    : `El equipo de orientación (${req.sopName}) solicita iniciar un chat con ${req.studentName}`
                                                }
                                            </p>
                                            <span className="text-xs text-text-muted font-sans">
                                                Solicitado {req.requestedAt}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex gap-2 justify-end">
                                        <Button
                                            variant="ghost"
                                            icon={<X size={16} />}
                                            iconPosition="left"
                                            onClick={() => handleReject(req.id)}
                                            className="text-state-error hover:bg-state-error-subtle/50"
                                        >
                                            Rechazar
                                        </Button>
                                        <Button
                                            icon={<Check size={16} />}
                                            iconPosition="left"
                                            onClick={() => handleApprove(req.id)}
                                        >
                                            Aprobar
                                        </Button>
                                    </div>
                                </Card>
                            ))}
                        </div>
                    ) : activeChatExists ? (
                        <Card className="p-5">
                            <div className="flex items-center gap-3">
                                <Badge label="Chat activo" variant="green" withDot />
                                <p className="text-sm text-text-body font-sans">
                                    {student.name} tiene un chat activo con el equipo de orientación.
                                </p>
                            </div>
                        </Card>
                    ) : (
                        <Card className="p-5">
                            <p className="text-sm text-text-muted font-sans italic">
                                No hay solicitudes de chat pendientes.
                            </p>
                        </Card>
                    )}
                </div>

            </div>
        </GamifiedLayout>
    );
}