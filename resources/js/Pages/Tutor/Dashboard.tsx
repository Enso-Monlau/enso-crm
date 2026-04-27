import { useState } from 'react';
import { Check, X, MessageCircle, User, BookOpen, Inbox } from 'lucide-react';
import { router, Head } from '@inertiajs/react';
import GamifiedLayout from '@/Layouts/GamifiedLayout';
import { Card } from '@/Components/ui/Card';
import { Badge } from '@/Components/ui/Badge';
import { Button } from '@/Components/ui/Button';
import { Avatar } from '@/Components/ui/Avatar';
import { InboxToolbar, InboxTab } from '@/Components/modules/InboxToolbar';
import { InboxListItem } from '@/Components/shared/InboxListItem';
import { MessageDetail } from '@/Components/modules/MessageDetail';
import { ComposeMessage } from '@/Components/modules/ComposeMessage';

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
    requestedBy: 'sop' | 'student';
}

export interface MessageData {
    id: string;
    senderName: string;
    senderEmail: string;
    time: string;
    date: string;
    preview: string;
    content: string;
    isStarred: boolean;
    tab: InboxTab;
}

interface Props {
    student: StudentSummary;
    chatRequests: ChatRequest[];
    activeChatExists: boolean;
    messages?: MessageData[];
    unreadCount?: number;
}


export default function TutorLegalDashboard({
    student,
    chatRequests,
    activeChatExists,
    messages = [],
    unreadCount = 0,
}: Props) {
    const [activeTab, setActiveTab]             = useState<InboxTab>('inbox');
    const [activeMessageId, setActiveMessageId] = useState<string | null>(null);
    const [isComposing, setIsComposing]         = useState(false);

    const filteredMessages = messages.filter((m) =>
        activeTab === 'starred' ? m.isStarred : m.tab === activeTab
    );

    const activeMessage = messages.find((m) => m.id === activeMessageId) ?? null;

    const handleTabChange = (tab: InboxTab) => {
        setActiveTab(tab);
        setActiveMessageId(null);
        setIsComposing(false);
    };

    const handleApprove = (requestId: string) => {
        router.post(`/family/chat-requests/${requestId}/approve`);
    };

    const handleReject = (requestId: string) => {
        router.post(`/family/chat-requests/${requestId}/reject`);
    };

    const renderInboxRight = () => {
        if (isComposing) return <ComposeMessage />;
        if (activeMessage) {
            return (
                <MessageDetail
                    senderName={activeMessage.senderName}
                    senderEmail={activeMessage.senderEmail}
                    date={activeMessage.date}
                    content={activeMessage.content}
                />
            );
        }
        return (
            <div className="w-full h-48 flex items-center justify-center bg-bg-card rounded-lg border border-border-line text-text-muted text-sm">
                Selecciona un mensaje para leerlo
            </div>
        );
    };

    return (
        <GamifiedLayout>
            <Head title="Dashboard" />
            <div className="flex flex-col gap-6 max-w-2xl mx-auto">

                {/* ── Tarjeta del alumno ── */}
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

                {/* ── Chat con orientación ── */}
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
                                                {req.requestedBy === 'student'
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

                {/* ── Inbox ── */}
                <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Inbox size={18} className="text-brand-primary" />
                            <h3 className="text-base font-bold text-text-main font-sans">
                                Inbox
                            </h3>
                        </div>
                        {unreadCount > 0 && (
                            <span className="text-xs font-semibold bg-brand-surface text-brand-primary px-3 py-1 rounded-full font-sans">
                                {unreadCount} nuevo{unreadCount > 1 ? 's' : ''}
                            </span>
                        )}
                    </div>

                    <InboxToolbar
                        activeTab={activeTab}
                        onTabChange={handleTabChange}
                        onCompose={() => { setActiveMessageId(null); setIsComposing(true); }}
                    />

                    <div className="flex flex-col gap-2">
                        {filteredMessages.length > 0 ? (
                            filteredMessages.map((message) => (
                                <InboxListItem
                                    key={message.id}
                                    senderEmail={message.senderEmail}
                                    time={message.time}
                                    preview={message.preview}
                                    isStarred={message.isStarred}
                                    isActive={message.id === activeMessageId}
                                    onClick={() => { setActiveMessageId(message.id); setIsComposing(false); }}
                                />
                            ))
                        ) : (
                            <div className="w-full py-10 flex items-center justify-center bg-bg-card rounded-lg border border-border-line text-text-muted text-sm">
                                No hay mensajes
                            </div>
                        )}
                    </div>

                    {renderInboxRight()}
                </div>

            </div>
        </GamifiedLayout>
    );
}
