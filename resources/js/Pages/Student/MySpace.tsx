import React, { useState, useEffect, useRef } from 'react';
import { Heart, Send, X } from 'lucide-react';
import { router, Head } from '@inertiajs/react';
import GamifiedLayout from '@/Layouts/GamifiedLayout';
import { Button } from '@/Components/ui/Button';
import { Badge } from '@/Components/ui/Badge';

type SpaceStatus = 'none' | 'pending_tutor' | 'pending_sop' | 'approved' | 'closed' | 'rejected';

interface ChatMessage {
    id: string;
    senderId: string;
    senderName: string;
    senderRole: 'sop' | 'student';
    content: string;
    sentAt: string;
}

interface Props {
    status: SpaceStatus;
    conversationId: string | null;
    messages: ChatMessage[];
    currentUserId: string;
    sopName: string;
}

// ─── Pantallas ────────────────────────────────────────────────────────────────

const NoneScreen: React.FC<{ onRequest: () => void }> = ({ onRequest }) => (
    <div className="flex flex-col items-center justify-center py-16 gap-8 text-center max-w-sm mx-auto">
        <div className="flex flex-col gap-3">
            <h2 className="text-xl font-bold text-text-main font-sans">Mi espacio</h2>
            <p className="text-sm text-text-body font-sans leading-relaxed">
                ¿Necesitas hablar? Pulsa en el corazón para solicitar ayuda al equipo de orientación.
            </p>
        </div>

        <button
            type="button"
            onClick={onRequest}
            className="w-28 h-28 rounded-full bg-state-error-subtle flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-95 focus:outline-none focus-visible:ring-4 focus-visible:ring-state-error/30 shadow-lg"
            aria-label="Solicitar ayuda"
        >
            <Heart size={52} className="text-state-error fill-state-error" />
        </button>

        <p className="text-xs text-text-muted font-sans">
            Tu tutor legal recibirá una notificación para aprobar la solicitud.
        </p>
    </div>
);

const PendingScreen: React.FC<{ pendingTutor: boolean }> = ({ pendingTutor }) => (
    <div className="flex flex-col items-center justify-center py-16 gap-6 text-center max-w-sm mx-auto">
        <div className="w-20 h-20 rounded-full bg-state-error-subtle flex items-center justify-center">
            <Heart size={36} className="text-state-error fill-state-error opacity-60" />
        </div>
        <div className="flex flex-col gap-2">
            <Badge
                label={pendingTutor ? 'Esperando aprobación del tutor' : 'Esperando confirmación del equipo SOP'}
                variant="yellow"
                withDot
            />
            <p className="text-sm text-text-muted font-sans leading-relaxed">
                {pendingTutor
                    ? 'Tu solicitud está siendo revisada por tu tutor legal. Te avisaremos cuando esté lista.'
                    : 'Tu tutor ha aprobado la solicitud. El equipo de orientación la está revisando.'
                }
            </p>
        </div>
    </div>
);

const RejectedScreen: React.FC = () => (
    <div className="flex flex-col items-center justify-center py-16 gap-6 text-center max-w-sm mx-auto">
        <div className="w-20 h-20 rounded-full bg-state-error-subtle flex items-center justify-center">
            <Heart size={36} className="text-state-error fill-state-error opacity-40" />
        </div>
        <div className="flex flex-col gap-2">
            <Badge label="Solicitud rechazada" variant="red" withDot />
            <p className="text-sm text-text-muted font-sans leading-relaxed">
                Tu tutor legal ha rechazado esta solicitud. Si necesitas ayuda, habla con alguien de confianza o vuelve a intentarlo más tarde.
            </p>
        </div>
        <Button onClick={() => router.post('/student/support-request', {}, { preserveState: false })}>
            Volver a solicitar
        </Button>
    </div>
);

const ChatScreen: React.FC<{
    messages: ChatMessage[];
    currentUserId: string;
    sopName: string;
    isClosed: boolean;
    conversationId: string;
}> = ({ messages: initialMessages, currentUserId, sopName, isClosed, conversationId }) => {
    const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
    const [input, setInput]       = useState('');
    const bottomRef               = useRef<HTMLDivElement>(null);

    // Polling en tiempo real
    useEffect(() => {
        if (isClosed) return;
        const interval = setInterval(() => {
            router.reload({ only: ['messages', 'status'] });
        }, 4000);
        return () => clearInterval(interval);
    }, [isClosed]);

    // Sincronizar mensajes cuando Inertia recarga
    useEffect(() => {
        setMessages(initialMessages);
    }, [initialMessages]);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSend = () => {
        if (!input.trim() || isClosed) return;
        const content = input.trim();
        const optimistic: ChatMessage = {
            id: `tmp-${Date.now()}`,
            senderId: currentUserId,
            senderName: 'Tú',
            senderRole: 'student',
            content,
            sentAt: 'Ahora',
        };
        setMessages(prev => [...prev, optimistic]);
        setInput('');
        router.post(
            `/student/support-request/${conversationId}/messages`,
            { content },
            { preserveState: true },
        );
    };

    const handleClose = () => {
        router.post(`/student/support-request/${conversationId}/close`, {}, { preserveState: false });
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
    };

    return (
        <div className="flex flex-col h-[calc(100vh-10rem)] min-h-0 bg-bg-card rounded-2xl border border-border-line overflow-hidden">

            {/* Header */}
            <div className="flex items-center gap-3 px-5 py-4 border-b border-border-line shrink-0">
                <div className="w-9 h-9 rounded-full bg-state-error-subtle flex items-center justify-center shrink-0">
                    <Heart size={18} className="text-state-error fill-state-error" />
                </div>
                <div className="flex flex-col">
                    <span className="text-sm font-bold text-text-main font-sans">Mi espacio</span>
                    <span className="text-xs text-text-muted font-sans">{sopName} · Orientación</span>
                </div>
                <div className="ml-auto flex items-center gap-3">
                    {isClosed
                        ? <Badge label="Cerrado" variant="gray" withDot />
                        : <Badge label="Activo" variant="green" withDot />
                    }
                    {!isClosed && (
                        <button
                            type="button"
                            onClick={handleClose}
                            className="p-1.5 rounded-lg text-text-muted hover:text-state-error hover:bg-state-error-subtle transition-colors"
                            aria-label="Cerrar conversación"
                            title="Cerrar conversación"
                        >
                            <X size={16} />
                        </button>
                    )}
                </div>
            </div>

            {isClosed && (
                <div className="px-5 py-3 bg-bg-app text-text-muted text-sm text-center border-b border-border-line shrink-0">
                    Esta conversación ha sido cerrada. Si lo necesitas, puedes iniciar una nueva solicitud.
                </div>
            )}

            {/* Mensajes */}
            <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-3 bg-bg-app">
                {messages.length === 0 && (
                    <div className="py-12 text-center text-text-muted text-sm italic">
                        Este es tu espacio seguro. Escribe cuando quieras.
                    </div>
                )}
                {messages.map((msg) => {
                    const isOwn = msg.senderId === currentUserId;
                    return (
                        <div
                            key={msg.id}
                            className={`flex flex-col gap-1 max-w-[78%] ${isOwn ? 'self-end items-end' : 'self-start items-start'}`}
                        >
                            <span className="text-xs text-text-muted px-1">
                                {isOwn ? 'Tú' : msg.senderName} · {msg.sentAt}
                            </span>
                            <div className={`px-4 py-2.5 rounded-2xl text-sm font-sans leading-relaxed ${isOwn
                                ? 'bg-state-error text-white rounded-br-sm'
                                : 'bg-bg-card text-text-main rounded-bl-sm border border-border-line'
                            }`}>
                                {msg.content}
                            </div>
                        </div>
                    );
                })}
                <div ref={bottomRef} />
            </div>

            {/* Input */}
            {!isClosed && (
                <div className="px-5 py-4 border-t border-border-line shrink-0 flex gap-3 items-end bg-bg-card">
                    <textarea
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Escribe aquí..."
                        rows={1}
                        className="flex-1 resize-none bg-bg-app rounded-lg px-4 py-2.5 text-sm text-text-main placeholder:text-text-muted border border-border-line focus:border-state-error focus:outline-none transition-colors"
                    />
                    <button
                        type="button"
                        onClick={handleSend}
                        disabled={!input.trim()}
                        className="w-10 h-10 rounded-full bg-state-error flex items-center justify-center shrink-0 hover:opacity-90 disabled:opacity-40 transition-opacity"
                        aria-label="Enviar"
                    >
                        <Send size={16} className="text-white" />
                    </button>
                </div>
            )}
        </div>
    );
};

// ─── Página principal ─────────────────────────────────────────────────────────

export default function StudentSpace({
    status,
    conversationId,
    messages,
    currentUserId,
    sopName,
}: Props) {

    // Polling para detectar cambios de estado (aprobación / rechazo del tutor)
    useEffect(() => {
        if (status === 'approved' || status === 'closed' || status === 'rejected') return;
        const interval = setInterval(() => {
            router.reload({ only: ['status', 'conversationId', 'messages', 'sopName'] });
        }, 5000);
        return () => clearInterval(interval);
    }, [status]);

    const handleRequest = () => {
        router.post('/student/support-request', {}, { preserveState: false });
    };

    return (
        <GamifiedLayout>
            <Head title="Mi espacio" />

            {status === 'none' && (
                <NoneScreen onRequest={handleRequest} />
            )}

            {status === 'rejected' && (
                <RejectedScreen />
            )}

            {(status === 'pending_tutor' || status === 'pending_sop') && (
                <PendingScreen pendingTutor={status === 'pending_tutor'} />
            )}

            {(status === 'approved' || status === 'closed') && conversationId && (
                <ChatScreen
                    messages={messages}
                    currentUserId={currentUserId}
                    sopName={sopName}
                    isClosed={status === 'closed'}
                    conversationId={conversationId}
                />
            )}
        </GamifiedLayout>
    );
}
