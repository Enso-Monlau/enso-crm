import React, { useState, useEffect, useRef } from 'react';
import { router } from '@inertiajs/react';
import { Plus, Send, X } from 'lucide-react';
import MainLayout from '@/Layouts/MainLayout';
import { PageHeader } from '@/Components/shared/PageHeader';
import { Avatar } from '@/Components/ui/Avatar';
import { Button } from '@/Components/ui/Button';
import { SearchBar } from '@/Components/shared/SearchBar';
import { Badge } from '@/Components/ui/Badge';
import { Head } from '@inertiajs/react';


export interface ChatConversation {
    id: string;
    studentId: string;
    studentName: string;
    studentEmail: string;
    lastMessage: string;
    lastMessageAt: string;
    unreadCount: number;
    status: 'pending_tutor' | 'pending_sop' | 'approved' | 'closed'; 
}

export interface ChatMessage {
    id: string;
    senderId: string;
    senderName: string;
    senderRole: 'sop' | 'student';
    content: string;
    sentAt: string;
}

interface Props {
    conversations: ChatConversation[];
    activeConversation: ChatConversation | null;
    messages: ChatMessage[];
    currentUserId: string;
}


export default function SopChat({
    conversations,
    activeConversation,
    messages: initialMessages,
    currentUserId,
}: Props) {
    const [search, setSearch]       = useState('');
    const [messages, setMessages]   = useState<ChatMessage[]>(initialMessages);
    const [input, setInput]         = useState('');
    const bottomRef                 = useRef<HTMLDivElement>(null);

    // Polling en tiempo real (mensajes y lista de conversaciones)
    useEffect(() => {
        const isActive = activeConversation?.status === 'approved';
        const interval = setInterval(() => {
            router.reload({ only: isActive ? ['messages', 'conversations'] : ['conversations'] });
        }, 4000);
        return () => clearInterval(interval);
    }, [activeConversation?.id, activeConversation?.status]);

    // Sincronizar mensajes cuando Inertia recarga
    useEffect(() => {
        setMessages(initialMessages);
    }, [initialMessages]);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const filteredConversations = conversations.filter((c) =>
        c.studentName.toLowerCase().includes(search.toLowerCase())
    );

    const handleSend = () => {
        if (!input.trim() || !activeConversation) return;
        const content = input.trim();
        const optimistic: ChatMessage = {
            id: `tmp-${Date.now()}`,
            senderId: currentUserId,
            senderName: 'Tú',
            senderRole: 'sop',
            content,
            sentAt: 'Ahora',
        };
        setMessages((prev) => [...prev, optimistic]);
        setInput('');
        router.post(
            `/sop/chat/${activeConversation.id}/messages`,
            { content },
            { preserveState: true },
        );
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const statusBadge = (status: ChatConversation['status']) => {
        switch (status) {
            case 'pending_sop': return <Badge label='Pendiente' variant='yellow' withDot />
            case 'pending_tutor':  return <Badge label="Pendiente" variant="yellow" withDot />;
            case 'approved': return <Badge label="Activo"    variant="green"  withDot />;
            case 'closed':   return <Badge label="Cerrado"   variant="gray"   withDot />;
        }
    };

    return (
        <MainLayout>
            <Head title="Chat" />
            
            <PageHeader
                title="Chat de soporte"
                description="Conversaciones con studentado — requieren aprobación del tutor legal"
            />

            <div className="flex gap-5 h-[calc(100vh-14rem)] min-h-0">

                {/* ── Columna izquierda: lista de conversaciones (30%) ── */}
                <div className="w-80 xl:w-96 shrink-0 flex flex-col gap-3 h-full">

                    <div className="flex items-center gap-2">
                        <SearchBar
                            variant="compact"
                            placeholder="Buscar studento..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="flex-1"
                        />
                        <Button
                            variant="secondary"
                            icon={<Plus size={16} />}
                            onClick={() => {/* TODO: SlideOver para seleccionar studento */}}
                            aria-label="Nueva conversación"
                        />
                    </div>

                    <div className="flex-1 flex flex-col gap-2 overflow-y-auto">
                        {filteredConversations.map((conv) => (
                            <button
                                key={conv.id}
                                type="button"
                                onClick={() => router.get(`/sop/chat/${conv.id}`)}
                                className={`
                                    w-full text-left p-4 rounded-lg transition-colors
                                    outline -outline-offset-1
                                    ${activeConversation?.id === conv.id
                                        ? 'bg-brand-surface outline-brand-primary'
                                        : 'bg-bg-card outline-border-line hover:bg-bg-app'
                                    }
                                `}
                            >
                                <div className="flex items-start gap-3">
                                    <Avatar name={conv.studentName} size="sm" className="shrink-0 mt-0.5" />
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between gap-2 mb-1">
                                            <span className="text-sm font-semibold text-text-main truncate">
                                                {conv.studentName}
                                            </span>
                                            <span className="text-xs text-text-muted shrink-0">
                                                {conv.lastMessageAt}
                                            </span>
                                        </div>
                                        <p className="text-xs text-text-muted truncate mb-2">
                                            {conv.lastMessage}
                                        </p>
                                        <div className="flex items-center justify-between">
                                            {statusBadge(conv.status)}
                                            {conv.unreadCount > 0 && (
                                                <span className="w-5 h-5 rounded-full bg-brand-primary text-white text-xs flex items-center justify-center font-bold">
                                                    {conv.unreadCount}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </button>
                        ))}

                        {filteredConversations.length === 0 && (
                            <div className="py-12 text-center text-text-muted text-sm italic">
                                Sin conversaciones
                            </div>
                        )}
                    </div>
                </div>

                {/* ── Columna derecha: chat abierto (70%) ── */}
                <div className="flex-1 min-w-0 flex flex-col bg-bg-card rounded-lg border border-border-line overflow-hidden">

                    {activeConversation ? (
                        <>
                            {/* Header del chat */}
                            <div className="flex items-center gap-3 px-5 py-4 border-b border-border-line shrink-0">
                                <Avatar name={activeConversation.studentName} size="sm" />
                                <div className="flex flex-col">
                                    <span className="text-sm font-bold text-text-main">
                                        {activeConversation.studentName}
                                    </span>
                                    <span className="text-xs text-text-muted">
                                        {activeConversation.studentEmail}
                                    </span>
                                </div>
                                <div className="ml-auto flex items-center gap-3">
                                    {statusBadge(activeConversation.status)}
                                    {activeConversation.status === 'approved' && (
                                        <button
                                            type="button"
                                            onClick={() => router.post(`/sop/chat/${activeConversation.id}/close`)}
                                            className="p-1.5 rounded-lg text-text-muted hover:text-state-error hover:bg-state-error-subtle transition-colors"
                                            aria-label="Cerrar conversación"
                                            title="Cerrar conversación"
                                        >
                                            <X size={16} />
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* Avisos de estado */}
                            {(activeConversation.status === 'pending_tutor' || activeConversation.status === 'pending_sop') && (
                                <div className="px-5 py-3 bg-state-warning-subtle text-state-warning text-sm text-center border-b border-border-line shrink-0">
                                    Esperando aprobación del tutor legal para activar el chat
                                </div>
                            )}
                            {activeConversation.status === 'closed' && (
                                <div className="px-5 py-3 bg-bg-app text-text-muted text-sm text-center border-b border-border-line shrink-0">
                                    Esta conversación ha sido cerrada
                                </div>
                            )}

                            {/* Mensajes */}
                            <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-3 bg-bg-app">
                                {messages.map((msg) => {
                                    const isOwn = msg.senderId === currentUserId;
                                    return (
                                        <div
                                            key={msg.id}
                                            className={`flex flex-col gap-1 max-w-[70%] ${isOwn ? 'self-end items-end' : 'self-start items-start'}`}
                                        >
                                            <span className="text-xs text-text-muted px-1">
                                                {isOwn ? 'Tú' : msg.senderName} · {msg.sentAt}
                                            </span>
                                            <div
                                                className={`px-4 py-2.5 rounded-2xl text-sm font-sans leading-relaxed ${
                                                    isOwn
                                                        ? 'bg-brand-primary text-white rounded-br-sm'
                                                        : 'bg-bg-card text-text-main rounded-bl-sm border border-border-line'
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
                            <div className="px-5 py-4 border-t border-border-line shrink-0 flex gap-3 items-end bg-bg-card">
                                <textarea
                                    value={input}
                                    onChange={(e) => setInput(e.target.value)}
                                    onKeyDown={handleKeyDown}
                                    placeholder="Escribe un mensaje... (Enter para enviar)"
                                    disabled={activeConversation.status !== 'approved'}
                                    rows={1}
                                    className="flex-1 resize-none bg-bg-app rounded-lg px-4 py-2.5 text-sm text-text-main placeholder:text-text-muted outline -outline-offset-1 outline-border-line focus:outline-brand-primary transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                />
                                <Button
                                    icon={<Send size={16} />}
                                    onClick={handleSend}
                                    disabled={!input.trim() || activeConversation.status !== 'approved'}
                                    aria-label="Enviar mensaje"
                                />
                            </div>
                        </>
                    ) : (
                        <div className="flex-1 flex items-center justify-center text-text-muted text-sm italic">
                            Selecciona una conversación para comenzar
                        </div>
                    )}

                </div>
            </div>
        </MainLayout>
    );
}