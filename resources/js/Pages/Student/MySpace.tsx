import React, { useState, useEffect, useRef } from 'react';
import { Heart, Send } from 'lucide-react';
import GamifiedLayout from '@/Layouts/GamifiedLayout';
import { Button } from '@/Components/ui/Button';
import { Avatar } from '@/Components/ui/Avatar';
import { Badge } from '@/Components/ui/Badge';
import { Head } from '@inertiajs/react';

type SpaceStatus = 'none' | 'pending_tutor' | 'pending_sop' | 'approved' | 'closed';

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
    sopAvatar?: string;
}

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
            className="
                w-28 h-28 rounded-full
                bg-state-error-subtle
                flex items-center justify-center
                transition-all duration-200
                hover:scale-110 hover:bg-state-error-subtle
                active:scale-95
                focus:outline-none focus-visible:ring-4 focus-visible:ring-state-error/30
                shadow-lg
            "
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

    // TODO: conectar WebSocket
    // useEffect(() => {
    //     const channel = Echo.private(`chat.${conversationId}`)
    //         .listen('MessageSent', (e) => setMessages(prev => [...prev, e.message]));
    //     return () => channel.stopListening('MessageSent');
    // }, [conversationId]);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSend = () => {
        if (!input.trim() || isClosed) return;
        // TODO: POST /chat/:conversationId/messages
        const optimistic: ChatMessage = {
            id: `tmp-${Date.now()}`,
            senderId: currentUserId,
            senderName: 'Tú',
            senderRole: 'student',
            content: input.trim(),
            sentAt: 'Ahora',
        };
        setMessages((prev) => [...prev, optimistic]);
        setInput('');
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
                <div className="ml-auto">
                    {isClosed
                        ? <Badge label="Cerrado" variant="gray"  withDot />
                        : <Badge label="Activo"  variant="green" withDot />
                    }
                </div>
            </div>

            {isClosed && (
                <div className="px-5 py-3 bg-bg-app text-text-muted text-sm text-center border-b border-border-line shrink-0">
                    Esta conversación está cerrada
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
                            <div className={`
                                px-4 py-2.5 rounded-2xl text-sm font-sans leading-relaxed
                                ${isOwn
                                    ? 'bg-state-error text-white rounded-br-sm'
                                    : 'bg-bg-card text-text-main rounded-bl-sm border border-border-line'
                                }
                            `}>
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

export default function studentSpace({
    status,
    conversationId,
    messages,
    currentUserId,
    sopName,
}: Props) {
    const [currentStatus, setCurrentStatus] = useState<SpaceStatus>(status);

    const handleRequest = () => {
        // TODO: POST /chat/request
        setCurrentStatus('pending_tutor');
    };

    return (
        <GamifiedLayout>
            <Head title="My Space" />
        
            {currentStatus === 'none' && (
                <NoneScreen onRequest={handleRequest} />
            )}

            {(currentStatus === 'pending_tutor' || currentStatus === 'pending_sop') && (
                <PendingScreen pendingTutor={currentStatus === 'pending_tutor'} />
            )}

            {(currentStatus === 'approved' || currentStatus === 'closed') && conversationId && (
                <ChatScreen
                    messages={messages}
                    currentUserId={currentUserId}
                    sopName={sopName}
                    isClosed={currentStatus === 'closed'}
                    conversationId={conversationId}
                />
            )}
        </GamifiedLayout>
    );
}