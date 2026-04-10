import React, { useState, useEffect, useRef } from 'react';
import { MessageCircle, Send } from 'lucide-react';
import GamifiedLayout from '../../Layouts/GamifiedLayout';
import { Avatar } from '../../Components/ui/Avatar';
import { Button } from '../../Components/ui/Button';
import { Badge } from '../../Components/ui/Badge';

export interface ChatMessage {
    id: string;
    senderId: string;
    senderName: string;
    senderRole: 'sop' | 'alumn';
    content: string;
    sentAt: string;
}

type ConversationStatus = 'none' | 'pending' | 'approved' | 'closed';

interface Props {
    status: ConversationStatus;
    conversationId: string | null;
    messages: ChatMessage[];
    currentUserId: string;
    sopName: string;
}

export default function AlumnChat({
    status,
    conversationId,
    messages: initialMessages,
    currentUserId,
    sopName,
}: Props) {
    const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
    const [input, setInput]       = useState('');
    const [requested, setRequested] = useState(false);
    const bottomRef               = useRef<HTMLDivElement>(null);

    // TODO: conectar WebSocket
    // useEffect(() => {
    //     if (!conversationId) return;
    //     const channel = Echo.private(`chat.${conversationId}`)
    //         .listen('MessageSent', (e: { message: ChatMessage }) => {
    //             setMessages((prev) => [...prev, e.message]);
    //         });
    //     return () => channel.stopListening('MessageSent');
    // }, [conversationId]);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSend = () => {
        if (!input.trim() || status !== 'approved') return;
        // TODO: POST /chat/:conversationId/messages
        const optimistic: ChatMessage = {
            id: `tmp-${Date.now()}`,
            senderId: currentUserId,
            senderName: 'Tú',
            senderRole: 'alumn',
            content: input.trim(),
            sentAt: 'Ahora',
        };
        setMessages((prev) => [...prev, optimistic]);
        setInput('');
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const handleRequestChat = () => {
        // TODO: POST /chat/request
        setRequested(true);
    };

    // ── Sin conversación: pantalla de solicitud ──
    if (status === 'none') {
        return (
            <GamifiedLayout>
                <div className="flex flex-col items-center justify-center py-20 gap-6 text-center max-w-md mx-auto">
                    <div className="w-16 h-16 rounded-full bg-brand-surface flex items-center justify-center">
                        <MessageCircle size={32} className="text-brand-primary" />
                    </div>
                    <div className="flex flex-col gap-2">
                        <h2 className="text-xl font-bold text-text-main font-sans">
                            Chat de orientación
                        </h2>
                        <p className="text-sm text-text-muted font-sans leading-relaxed">
                            Puedes chatear con el equipo de orientación (SOP). Tu tutor legal tendrá que aprobar primero la solicitud.
                        </p>
                    </div>
                    {requested ? (
                        <Badge label="Solicitud enviada — esperando aprobación" variant="yellow" withDot />
                    ) : (
                        <Button onClick={handleRequestChat}>
                            Solicitar chat con orientación
                        </Button>
                    )}
                </div>
            </GamifiedLayout>
        );
    }

    // ── Pendiente de aprobación ──
    if (status === 'pending') {
        return (
            <GamifiedLayout>
                <div className="flex flex-col items-center justify-center py-20 gap-4 text-center max-w-md mx-auto">
                    <Badge label="Pendiente de aprobación" variant="yellow" withDot />
                    <p className="text-sm text-text-muted font-sans">
                        Tu tutor legal debe aprobar el chat antes de que puedas empezar. Te avisaremos cuando esté listo.
                    </p>
                </div>
            </GamifiedLayout>
        );
    }

    // ── Chat activo o cerrado ──
    return (
        <GamifiedLayout>
            <div className="flex flex-col h-[calc(100vh-12rem)] min-h-0 bg-bg-card rounded-lg outline -outline-offset-1 outline-border-line overflow-hidden">

                {/* Header */}
                <div className="flex items-center gap-3 px-5 py-4 border-b border-border-line shrink-0">
                    <Avatar name={sopName} size="sm" className="bg-brand-surface text-brand-primary" />
                    <div className="flex flex-col">
                        <span className="text-sm font-bold text-text-main">{sopName}</span>
                        <span className="text-xs text-text-muted">Equipo de orientación</span>
                    </div>
                    <div className="ml-auto">
                        {status === 'closed'
                            ? <Badge label="Cerrado" variant="gray" withDot />
                            : <Badge label="Activo"  variant="green" withDot />
                        }
                    </div>
                </div>

                {status === 'closed' && (
                    <div className="px-5 py-3 bg-bg-app text-text-muted text-sm text-center border-b border-border-line shrink-0">
                        Esta conversación está cerrada
                    </div>
                )}

                {/* Mensajes */}
                <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-3 bg-bg-app">
                    {messages.length === 0 && (
                        <div className="flex-1 flex items-center justify-center text-text-muted text-sm italic py-12">
                            Aún no hay mensajes. ¡Empieza la conversación!
                        </div>
                    )}
                    {messages.map((msg) => {
                        const isOwn = msg.senderId === currentUserId;
                        return (
                            <div
                                key={msg.id}
                                className={`flex flex-col gap-1 max-w-[75%] ${isOwn ? 'self-end items-end' : 'self-start items-start'}`}
                            >
                                <span className="text-xs text-text-muted px-1">
                                    {isOwn ? 'Tú' : msg.senderName} · {msg.sentAt}
                                </span>
                                <div
                                    className={`px-4 py-2.5 rounded-2xl text-sm font-sans leading-relaxed ${
                                        isOwn
                                            ? 'bg-brand-primary text-white rounded-br-sm'
                                            : 'bg-bg-card text-text-main rounded-bl-sm outline -outline-offset-1 outline-border-line'
                                    }`}
                                >
                                    {msg.content}
                                </div>
                            </div>
                        );
                    })}
                    <div ref={bottomRef} />
                </div>

                {/* Input */}
                {status === 'approved' && (
                    <div className="px-5 py-4 border-t border-border-line shrink-0 flex gap-3 items-end bg-bg-card">
                        <textarea
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder="Escribe tu mensaje..."
                            rows={1}
                            className="flex-1 resize-none bg-bg-app rounded-xl px-4 py-2.5 text-sm text-text-main placeholder:text-text-muted outline -outline-offset-1 outline-border-line focus:outline-brand-primary transition-all"
                        />
                        <Button
                            icon={<Send size={16} />}
                            onClick={handleSend}
                            disabled={!input.trim()}
                            aria-label="Enviar mensaje"
                        />
                    </div>
                )}

            </div>
        </GamifiedLayout>
    );
}