import React, { useState, useEffect, useRef } from 'react';
import { router, Head } from '@inertiajs/react';
import { Send, X, MessageCircleHeart, Plus, Search } from 'lucide-react';
import { toast } from '@/lib/toast';
import MainLayout from '@/Layouts/MainLayout';
import { PageHeader } from '@/Components/shared/PageHeader';
import { Avatar } from '@/Components/ui/Avatar';
import { Button } from '@/Components/ui/Button';
import { SearchBar } from '@/Components/shared/SearchBar';
import { Badge } from '@/Components/ui/Badge';
import { AsyncSelect, AsyncOption } from '@/Components/shared/AsyncSelect';
import { SlideOver } from '@/Components/ui/SlideOver';

// ─── Tipos ────────────────────────────────────────────────────────────────────

export interface ChatConversation {
    id: string;
    studentId: string;
    studentName: string;
    studentEmail: string;
    lastMessage: string;
    lastMessageAt: string;
    unreadCount: number;
    status: 'pending_family' | 'pending_sop' | 'approved' | 'closed';
}

export interface ChatMessage {
    id: string;
    senderId: string;
    senderName: string;
    senderRole: 'sop' | 'student';
    content: string;
    sentAt: string;
}

type StatusFilter = 'all' | 'approved' | 'pending_family' | 'closed';

interface Props {
    conversations: ChatConversation[];
    activeConversation: ChatConversation | null;
    messages: ChatMessage[];
    currentUserId: string;
}

// ─── Sub-componente: SlideOver para iniciar chat ────────────────────────────

const InitiateChatSlideOver = ({ isOpen, onClose, loadStudents, onInitiate }: any) => {
    const [studentId, setStudentId] = useState('');
    const [selectKey, setSelectKey] = useState(0);

    const handleChange = (value: string) => setStudentId(value);

    const handleSubmit = () => {
        onInitiate(studentId);
        setStudentId('');
        setSelectKey((k) => k + 1);
    };

    return (
        <SlideOver isOpen={isOpen} onClose={onClose} title="Nueva conversación">
            <div className="flex flex-col gap-6 p-2 overflow-visible">
                <AsyncSelect
                    key={selectKey}
                    label="Seleccionar estudiante"
                    placeholder="Buscar estudiante..."
                    loadOptions={loadStudents}
                    value={studentId}
                    onChange={handleChange}
                />
                <Button
                    className="w-full"
                    disabled={!studentId}
                    onClick={handleSubmit}
                >
                    Crear conversación
                </Button>
            </div>
        </SlideOver>
    );
};

// ─── Componente principal ─────────────────────────────────────────────────────

export default function SopChat({
    conversations: initialConversations,
    activeConversation,
    messages: initialMessages,
    currentUserId,
}: Props) {
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
    const [conversations, setConversations] = useState<ChatConversation[]>(initialConversations);
    const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
    const [input, setInput] = useState('');
    const [sending, setSending] = useState(false);
    const [showInitiate, setShowInitiate] = useState(false);
    
    const bottomRef = useRef<HTMLDivElement>(null);

    const loadStudentsForChat = async (q: string): Promise<AsyncOption[]> => {
        const res = await fetch(`/api/students/search-for-chat?q=${encodeURIComponent(q)}`);
        return res.json();
    };

    const handleInitiateChat = (studentId: string) => {
        router.post('/sop/chat/initiate', { student_id: studentId }, {
            onSuccess: () => { setShowInitiate(false); toast.success('Conversación iniciada correctamente'); },
        });
    };

    useEffect(() => { setMessages(initialMessages); }, [initialMessages]);
    useEffect(() => { setConversations(initialConversations); }, [initialConversations]);

    const liveActive = activeConversation
        ? (conversations.find(c => c.id === activeConversation.id) ?? activeConversation)
        : null;

    useEffect(() => {
        if (!window.Echo) return;
        const channel = window.Echo.private('sop.inbox');
        const handler = (event: { conversation: ChatConversation }) => {
            setConversations(prev => {
                const idx = prev.findIndex(c => c.id === event.conversation.id);
                if (idx >= 0) {
                    const updated = [...prev];
                    updated.splice(idx, 1);
                    return [event.conversation, ...updated];
                }
                return [event.conversation, ...prev];
            });
        };
        channel.listen('.SupportRequestUpdated', handler);
        return () => { channel.stopListening('.SupportRequestUpdated', handler); };
    }, []);

    useEffect(() => {
        if (!liveActive || liveActive.status !== 'approved' || !window.Echo) return;
        const channel = window.Echo.private(`chat.${liveActive.id}`);
        channel.listen('.ChatMessageSent', (e: ChatMessage) => setMessages(prev => [...prev, e]));
        return () => { window.Echo.leaveChannel(`private-chat.${liveActive.id}`); };
    }, [liveActive?.id, liveActive?.status]);

    useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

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
            const { data } = await window.axios.post(`/sop/chat/${liveActive.id}/messages`, { content }, { headers: { 'X-Socket-ID': socketId } });
            setMessages(prev => [...prev, data as ChatMessage]);
        } catch {
            setInput(content);
        } finally {
            setSending(false);
        }
    };

    const statusBadge = (status: ChatConversation['status']) => {
        switch (status) {
            case 'pending_sop':   return <Badge label="Revisión" variant="yellow" withDot />;
            case 'pending_family': return <Badge label="Espera familiar" variant="yellow" withDot />;
            case 'approved':      return <Badge label="Activo" variant="green" withDot />;
            case 'closed':        return <Badge label="Cerrado" variant="gray" withDot />;
        }
    };

    return (
        <MainLayout>
            <Head title="Chat de Orientación" />
            <PageHeader title="Chat de Orientación" description="Gestión de conversaciones y seguimiento directo con alumnos." />

            <div className="flex gap-6 h-[calc(100vh-12rem)] min-h-125 pb-6">
                
                {/* ── Columna izquierda: Inbox ── */}
                <div className="w-80 xl:w-96 shrink-0 flex flex-col gap-4 h-full bg-bg-card rounded-2xl p-4 outline-1 -outline-offset-1 outline-border-line shadow-sm">
                    
                    <Button onClick={() => setShowInitiate(true)} icon={<Plus size={16} />} className="w-full">
                        Nuevo chat
                    </Button>

                    <SearchBar variant="compact" placeholder="Buscar alumno..." value={search} onChange={e => setSearch(e.target.value)} className="w-full bg-bg-app" />

                    <div className="flex gap-1 overflow-x-auto pb-1 scrollbar-hide">
                        {(['all', 'approved', 'pending_family', 'closed'] as StatusFilter[]).map(f => (
                            <button key={f} onClick={() => setStatusFilter(f)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all ${statusFilter === f ? 'bg-brand-primary text-white' : 'bg-bg-app text-text-muted hover:bg-border-line'}`}>
                                {f === 'pending_family' ? 'Espera Familiar' : f}
                            </button>
                        ))}
                    </div>

                    <div className="flex-1 overflow-y-auto space-y-2">
                        {filteredConversations.map(conv => (
                            <button key={conv.id} onClick={() => router.get(`/sop/chat/${conv.id}`)} className={`w-full text-left p-4 rounded-xl outline-1 -outline-offset-1 transition-all ${liveActive?.id === conv.id ? 'bg-brand-surface outline-brand-primary shadow-sm' : 'bg-bg-card outline-border-line hover:bg-bg-app'}`}>
                                <div className="flex items-start gap-3">
                                    <Avatar name={conv.studentName} size="sm" />
                                    <div className="flex-1 min-w-0">
                                        <div className="flex justify-between items-center mb-1">
                                            <span className="text-sm font-bold text-text-main truncate">{conv.studentName}</span>
                                            <span className="text-xs text-text-muted">{conv.lastMessageAt}</span>
                                        </div>
                                        <p className="text-xs text-text-muted truncate">{conv.lastMessage}</p>
                                        <div className="mt-2 flex justify-between items-center">
                                            {statusBadge(conv.status)}
                                            {conv.unreadCount > 0 && <span className="w-5 h-5 rounded-full bg-brand-primary text-white text-[10px] flex items-center justify-center font-bold">{conv.unreadCount}</span>}
                                        </div>
                                    </div>
                                </div>
                            </button>
                        ))}
                    </div>
                </div>

                {/* ── Columna derecha: Chat ── */}
                <div className="flex-1 min-w-0 flex flex-col bg-bg-card rounded-2xl outline-1 -outline-offset-1 outline-border-line overflow-hidden shadow-sm">
                    {liveActive ? (
                        <>
                            <div className="flex items-center gap-4 px-6 py-5 border-b border-border-line shrink-0 bg-bg-card">
                                <Avatar name={liveActive.studentName} size="md" />
                                <div className="flex-1 min-w-0">
                                    <p className="text-base font-bold text-text-main truncate">{liveActive.studentName}</p>
                                    <p className="text-sm text-text-muted truncate">{liveActive.studentEmail}</p>
                                </div>
                                {liveActive.status === 'approved' && (
                                    <Button
                                        variant="ghost"
                                        icon={<X size={18}/>}
                                        onClick={() => toast.confirm(
                                            '¿Cerrar esta conversación?',
                                            () => router.post(`/sop/chat/${liveActive.id}/close`),
                                            { description: 'El alumno y su familiar serán notificados del cierre.' },
                                        )}
                                    />
                                )}
                            </div>

                            <div className="flex-1 overflow-y-auto px-6 py-6 flex flex-col gap-4 bg-bg-app">
                                {messages.map(msg => {
                                    const isOwn = msg.senderId === currentUserId;
                                    return (
                                        <div key={msg.id} className={`flex flex-col gap-1 max-w-[75%] ${isOwn ? 'self-end items-end' : 'self-start'}`}>
                                            <span className="text-xs text-text-muted px-2">{isOwn ? 'Tú' : msg.senderName} · {msg.sentAt}</span>
                                            <div className={`px-5 py-3 rounded-2xl text-sm ${isOwn ? 'bg-brand-primary text-white rounded-br-sm' : 'bg-bg-card text-text-main rounded-bl-sm outline-1 -outline-offset-1 outline-border-line'}`}>
                                                {msg.content}
                                            </div>
                                        </div>
                                    );
                                })}
                                <div ref={bottomRef} />
                            </div>

                            <div className="px-6 py-5 border-t border-border-line flex gap-3 items-center bg-bg-card">
                                <textarea value={input} onChange={e => setInput(e.target.value)} disabled={liveActive.status !== 'approved'} placeholder="Escribe un mensaje..." className="flex-1 bg-bg-app rounded-xl p-3 text-sm outline-1 -outline-offset-1 outline-border-line focus:outline-brand-primary" rows={1} />
                                <Button onClick={handleSend} disabled={!input.trim() || sending} icon={<Send size={18}/>} />
                            </div>
                        </>
                    ) : (
                        <div className="flex-1 flex flex-col items-center justify-center text-text-muted opacity-60">
                            <MessageCircleHeart size={48} />
                            <p className="mt-4">Selecciona una conversación</p>
                        </div>
                    )}
                </div>
            </div>

            <InitiateChatSlideOver isOpen={showInitiate} onClose={() => setShowInitiate(false)} loadStudents={loadStudentsForChat} onInitiate={handleInitiateChat} />
        </MainLayout>
    );
}