import React, { useState, useEffect, useRef } from 'react';
import { router, Head } from '@inertiajs/react';
import { Send, X, MessageCircleHeart, Plus, ChevronDown } from 'lucide-react';
import { toast } from '@/lib/toast';
import MainLayout from '@/Layouts/MainLayout';
import { PageHeader } from '@/Components/shared/PageHeader';
import { Avatar } from '@/Components/ui/Avatar';
import { Button } from '@/Components/ui/Button';
import { SearchBar } from '@/Components/shared/SearchBar';
import { Badge } from '@/Components/ui/Badge';
import { AsyncSelect, AsyncOption } from '@/Components/shared/AsyncSelect';

// ─── Tipos ────────────────────────────────────────────────────────────────────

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

type StatusFilter = 'all' | 'approved' | 'pending_tutor' | 'closed';

interface Props {
    conversations: ChatConversation[];
    activeConversation: ChatConversation | null;
    messages: ChatMessage[];
    currentUserId: string;
}

// ─── Componente principal ─────────────────────────────────────────────────────

export default function SopChat({
    conversations: initialConversations,
    activeConversation,
    messages: initialMessages,
    currentUserId,
}: Props) {
    const [search, setSearch]               = useState('');
    const [statusFilter, setStatusFilter]   = useState<StatusFilter>('all');
    const [conversations, setConversations] = useState<ChatConversation[]>(initialConversations);
    const [messages, setMessages]           = useState<ChatMessage[]>(initialMessages);
    const [input, setInput]                 = useState('');
    const [sending, setSending]             = useState(false);
    const [showInitiate, setShowInitiate]   = useState(false);
    const [selectedStudentId, setSelectedStudentId] = useState('');
    const bottomRef                         = useRef<HTMLDivElement>(null);

    const loadStudentsForChat = async (q: string): Promise<AsyncOption[]> => {
        const res = await fetch(`/api/students/search-for-chat?q=${encodeURIComponent(q)}`);
        return res.json();
    };

    const handleInitiateChat = () => {
        if (!selectedStudentId) return;
        router.post('/sop/chat/initiate', { student_id: selectedStudentId }, {
            onSuccess: () => { setShowInitiate(false); setSelectedStudentId(''); toast.success('Chat iniciado'); },
        });
    };

    // Sincronizar con navegación Inertia
    useEffect(() => { setMessages(initialMessages);       }, [initialMessages]);
    useEffect(() => { setConversations(initialConversations); }, [initialConversations]);

    // Conversación activa "viva": se actualiza cuando llega un evento WebSocket
    // (p.e. cuando alguien cierra el chat, el panel derecho refleja el nuevo estado)
    const liveActive = activeConversation
        ? (conversations.find(c => c.id === activeConversation.id) ?? activeConversation)
        : null;

    // ── Suscripción al inbox SOP para actualizar la lista de conversaciones ────
    // Usamos una referencia estable al handler para que stopListening solo elimine
    // ESTE listener y no los del Header (que también escucha sop.inbox).
    useEffect(() => {
        if (!window.Echo) return;

        const channel = window.Echo.private('sop.inbox');

        const handler = (event: { conversation: ChatConversation }) => {
            const incoming = event.conversation;

            setConversations(prev => {
                const idx = prev.findIndex(c => c.id === incoming.id);

                if (idx >= 0) {
                    const updated = [...prev];
                    updated.splice(idx, 1);
                    return [incoming, ...updated];
                }

                if (['pending_tutor', 'approved', 'closed'].includes(incoming.status)) {
                    return [incoming, ...prev];
                }

                return prev;
            });
        };

        channel.listen('.SupportRequestUpdated', handler);

        return () => {
            // Pasamos el handler específico para no eliminar el listener del Header
            channel.stopListening('.SupportRequestUpdated', handler);
        };
    }, []);

    // ── Suscripción al canal de mensajes de la conversación activa ────────────
    useEffect(() => {
        if (!liveActive || liveActive.status !== 'approved' || !window.Echo) return;

        const channel = window.Echo.private(`chat.${liveActive.id}`);
        channel.listen('.ChatMessageSent', (e: ChatMessage) => {
            setMessages(prev => [...prev, e]);
        });

        return () => {
            window.Echo.leaveChannel(`private-chat.${liveActive.id}`);
        };
    // liveActive.status cambia via WebSocket → efecto se re-ejecuta y desuscribe
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [liveActive?.id, liveActive?.status]);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const filteredConversations = conversations.filter(c => {
        const matchesSearch = c.studentName.toLowerCase().includes(search.toLowerCase());
        const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
        return matchesSearch && matchesStatus;
    });

    const handleSend = async () => {
        if (!input.trim() || !liveActive || sending) return;
        const content = input.trim();
        setInput('');
        setSending(true);
        try {
            const socketId = window.Echo?.socketId() ?? '';
            const { data } = await window.axios.post(
                `/sop/chat/${liveActive.id}/messages`,
                { content },
                { headers: { 'X-Socket-ID': socketId } },
            );
            setMessages(prev => [...prev, data as ChatMessage]);
        } catch {
            setInput(content);
        } finally {
            setSending(false);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const statusBadge = (status: ChatConversation['status']) => {
        switch (status) {
            case 'pending_sop':   return <Badge label="Revisión"        variant="yellow" withDot />;
            case 'pending_tutor': return <Badge label="Esperando tutor" variant="yellow" withDot />;
            case 'approved':      return <Badge label="Activo"          variant="green"  withDot />;
            case 'closed':        return <Badge label="Cerrado"         variant="gray"   withDot />;
        }
    };

    return (
        <MainLayout>
            <Head title="Chat de Orientación" />

            <PageHeader
                title="Chat de Orientación"
                description="Gestiona las conversaciones con los estudiantes. Requieren autorización previa del tutor legal."
            />

            <div className="flex gap-6 h-[calc(100vh-12rem)] min-h-125 pb-6">

                {/* ── Columna izquierda: Lista de conversaciones ── */}
                <div className="w-80 xl:w-96 shrink-0 flex flex-col gap-3 h-full bg-bg-app rounded-2xl p-4 outline-1 -outline-offset-1 outline-border-line">

                    {/* Botón Nuevo chat */}
                    <button
                        type="button"
                        onClick={() => setShowInitiate(v => !v)}
                        className="flex items-center justify-between w-full px-4 py-2.5 rounded-xl bg-brand-primary text-white text-sm font-semibold font-sans hover:bg-brand-primary/90 transition-colors"
                    >
                        <span className="flex items-center gap-2">
                            <Plus size={16} />
                            Nuevo chat
                        </span>
                        <ChevronDown size={15} className={`transition-transform ${showInitiate ? 'rotate-180' : ''}`} />
                    </button>

                    {/* Panel de inicio de chat — búsqueda asíncrona */}
                    {showInitiate && (
                        <div className="flex flex-col gap-2 p-3 bg-bg-card rounded-xl outline-1 -outline-offset-1 outline-border-line">
                            <AsyncSelect
                                placeholder="Buscar alumno..."
                                value={selectedStudentId}
                                onChange={(val) => setSelectedStudentId(val)}
                                loadOptions={loadStudentsForChat}
                            />
                            <button
                                type="button"
                                disabled={!selectedStudentId}
                                onClick={handleInitiateChat}
                                className="w-full py-2 rounded-lg bg-brand-primary text-white text-sm font-semibold font-sans disabled:opacity-40 hover:bg-brand-primary/90 transition-colors"
                            >
                                Iniciar chat
                            </button>
                        </div>
                    )}

                    {/* Filtros de estado */}
                    <div className="flex gap-1 flex-wrap">
                        {([
                            { key: 'all',          label: 'Todos'           },
                            { key: 'approved',     label: 'Activo'          },
                            { key: 'pending_tutor',label: 'Esp. tutor'      },
                            { key: 'closed',       label: 'Cerrado'         },
                        ] as { key: StatusFilter; label: string }[]).map(f => (
                            <button
                                key={f.key}
                                type="button"
                                onClick={() => setStatusFilter(f.key)}
                                className={`px-2.5 py-1 rounded-lg text-xs font-semibold font-sans transition-colors ${
                                    statusFilter === f.key
                                        ? 'bg-brand-primary text-white'
                                        : 'bg-bg-card text-text-muted hover:text-text-main outline-1 -outline-offset-1 outline-border-line'
                                }`}
                            >
                                {f.label}
                            </button>
                        ))}
                    </div>

                    <SearchBar
                        variant="compact"
                        placeholder="Buscar estudiante..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        className="w-full bg-bg-card"
                    />

                    <div className="flex-1 flex flex-col gap-2 overflow-y-auto pr-1">
                        {filteredConversations.map(conv => {
                            const isActive = liveActive?.id === conv.id;
                            return (
                                <button
                                    key={conv.id}
                                    type="button"
                                    onClick={() => router.get(`/sop/chat/${conv.id}`)}
                                    className={`
                                        w-full text-left p-4 rounded-xl transition-all duration-200
                                        outline-1 -outline-offset-1
                                        ${isActive
                                            ? 'bg-brand-surface outline-brand-primary shadow-sm'
                                            : 'bg-bg-card outline-border-line hover:bg-bg-app hover:outline-brand-primary/30'
                                        }
                                    `}
                                >
                                    <div className="flex items-start gap-3">
                                        <Avatar name={conv.studentName} size="sm" className="shrink-0 mt-0.5" />
                                        <div className="flex-1 min-w-0 flex flex-col gap-1">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className={`text-sm font-semibold truncate font-sans ${isActive ? 'text-brand-primary' : 'text-text-main'}`}>
                                                    {conv.studentName}
                                                </span>
                                                <span className="text-xs text-text-muted shrink-0 font-sans">
                                                    {conv.lastMessageAt}
                                                </span>
                                            </div>
                                            <p className="text-xs text-text-muted truncate font-sans">
                                                {conv.lastMessage}
                                            </p>
                                            <div className="flex items-center justify-between mt-1">
                                                {statusBadge(conv.status)}
                                                {conv.unreadCount > 0 && (
                                                    <span className="w-5 h-5 rounded-full bg-brand-primary text-white text-[10px] flex items-center justify-center font-bold shadow-sm">
                                                        {conv.unreadCount}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </button>
                            );
                        })}

                        {filteredConversations.length === 0 && (
                            <div className="flex flex-col items-center justify-center h-40 text-center gap-2 opacity-60">
                                <MessageCircleHeart size={32} className="text-text-muted" />
                                <span className="text-sm text-text-muted font-sans italic">
                                    No se encontraron conversaciones
                                </span>
                            </div>
                        )}
                    </div>
                </div>

                {/* ── Columna derecha: Conversación activa ── */}
                <div className="flex-1 min-w-0 flex flex-col bg-bg-card rounded-2xl outline-1 -outline-offset-1 outline-border-line overflow-hidden shadow-sm">

                    {liveActive ? (
                        <>
                            {/* Header */}
                            <div className="flex items-center gap-4 px-6 py-5 border-b border-border-line shrink-0 bg-bg-card z-10">
                                <Avatar name={liveActive.studentName} size="md" />
                                <div className="flex flex-col flex-1 min-w-0">
                                    <span className="text-base font-bold text-text-main font-sans truncate">
                                        {liveActive.studentName}
                                    </span>
                                    <span className="text-sm text-text-muted font-sans truncate">
                                        {liveActive.studentEmail}
                                    </span>
                                </div>
                                <div className="flex items-center gap-4 shrink-0">
                                    {statusBadge(liveActive.status)}
                                    {liveActive.status === 'approved' && (
                                        <button
                                            type="button"
                                            onClick={() => router.post(`/sop/chat/${liveActive.id}/close`, {}, {
                                                onSuccess: () => toast.info('Conversación cerrada'),
                                            })}
                                            className="p-2 rounded-xl text-text-muted hover:text-state-error hover:bg-state-error-subtle transition-colors focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-state-error"
                                            aria-label="Cerrar conversación"
                                            title="Finalizar conversación"
                                        >
                                            <X size={20} />
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* Avisos de estado */}
                            {(liveActive.status === 'pending_tutor' || liveActive.status === 'pending_sop') && (
                                <div className="px-6 py-3 bg-state-warning-subtle text-state-warning text-sm font-medium font-sans text-center border-b border-border-line shrink-0">
                                    Esperando autorización del tutor legal para habilitar los mensajes.
                                </div>
                            )}
                            {liveActive.status === 'closed' && (
                                <div className="px-6 py-3 bg-bg-app text-text-muted text-sm font-sans text-center border-b border-border-line shrink-0">
                                    Esta conversación ha sido finalizada.
                                </div>
                            )}

                            {/* Mensajes */}
                            <div className="flex-1 overflow-y-auto px-6 py-6 flex flex-col gap-4 bg-bg-app">
                                {messages.length === 0 && (
                                    <div className="flex flex-col items-center justify-center h-full text-center gap-3 opacity-60">
                                        <MessageCircleHeart size={48} className="text-text-muted" />
                                        <p className="text-sm text-text-muted font-sans">
                                            Aún no hay mensajes en esta conversación.
                                        </p>
                                    </div>
                                )}
                                {messages.map(msg => {
                                    const isOwn = msg.senderId === currentUserId;
                                    return (
                                        <div
                                            key={msg.id}
                                            className={`flex flex-col gap-1 max-w-[85%] sm:max-w-[70%] ${isOwn ? 'self-end items-end' : 'self-start items-start'}`}
                                        >
                                            <span className="text-xs text-text-muted px-2 font-sans">
                                                {isOwn ? 'Tú' : msg.senderName} · {msg.sentAt}
                                            </span>
                                            <div
                                                className={`px-5 py-3 rounded-2xl text-sm font-sans leading-relaxed outline-1 -outline-offset-1 ${
                                                    isOwn
                                                        ? 'bg-brand-primary text-white rounded-br-sm outline-brand-primary shadow-sm'
                                                        : 'bg-bg-card text-text-main rounded-bl-sm outline-border-line shadow-sm'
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
                            <div className="px-6 py-5 border-t border-border-line shrink-0 flex gap-3 items-end bg-bg-card">
                                <textarea
                                    value={input}
                                    onChange={e => setInput(e.target.value)}
                                    onKeyDown={handleKeyDown}
                                    placeholder={liveActive.status === 'approved' ? 'Escribe tu mensaje aquí...' : 'Chat deshabilitado'}
                                    disabled={liveActive.status !== 'approved'}
                                    rows={1}
                                    className="flex-1 max-h-32 min-h-11 resize-none bg-bg-app rounded-xl px-4 py-3 text-sm text-text-main font-sans placeholder:text-text-muted outline-1 -outline-offset-1 outline-border-line focus:outline-brand-primary focus:bg-bg-card transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                />
                                <button
                                    type="button"
                                    onClick={handleSend}
                                    disabled={!input.trim() || liveActive.status !== 'approved' || sending}
                                    className="w-11 h-11 rounded-xl bg-brand-primary flex items-center justify-center shrink-0 hover:bg-brand-primary/90 disabled:opacity-40 disabled:hover:bg-brand-primary transition-all focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
                                    aria-label="Enviar mensaje"
                                >
                                    <Send size={18} className="text-white ml-0.5" />
                                </button>
                            </div>
                        </>
                    ) : (
                        <div className="flex-1 flex flex-col items-center justify-center text-center gap-4 bg-bg-app">
                            <div className="bg-brand-surface p-5 rounded-full">
                                <MessageCircleHeart size={40} className="text-brand-primary" />
                            </div>
                            <div className="flex flex-col gap-1">
                                <h3 className="text-lg font-bold text-text-main font-sans">Bandeja de mensajes</h3>
                                <p className="text-sm text-text-muted font-sans">
                                    Selecciona una conversación en el panel izquierdo para comenzar.
                                </p>
                            </div>
                        </div>
                    )}

                </div>
            </div>
        </MainLayout>
    );
}
