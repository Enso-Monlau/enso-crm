import React, { useState, useEffect, useRef } from 'react';
import { Heart, Send, X, Clock, MessageCircleHeart, ShieldAlert, UserX, CalendarX } from 'lucide-react';
import { router, Head } from '@inertiajs/react';
import { toast } from '@/lib/toast';
import GamifiedLayout from '@/Layouts/GamifiedLayout';
import { Button } from '@/Components/ui/Button';
import { Badge } from '@/Components/ui/Badge';

type SpaceStatus = 'none' | 'pending_family' | 'pending_sop' | 'approved' | 'closed' | 'rejected';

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
    hasFamily: boolean;
    isMinor: boolean | null;
    birthdateKnown: boolean;
    conversationId: string | null;
    messages: ChatMessage[];
    currentUserId: string;
    sopName: string;
}

// ─── Pantallas ────────────────────────────────────────────────────────────────

const NoBirthdateScreen: React.FC = () => (
    <div className="flex flex-col items-center justify-center py-16 px-6 gap-8 text-center max-w-md mx-auto bg-bg-card outline-1 -outline-offset-1 outline-border-line rounded-4xl shadow-sm mt-8">
        <div className="w-24 h-24 rounded-full bg-state-warning-subtle flex items-center justify-center">
            <CalendarX size={40} className="text-state-warning" />
        </div>
        <div className="flex flex-col gap-3 items-center">
            <Badge label="Fecha de nacimiento no registrada" variant="yellow" />
            <h2 className="text-xl font-bold text-text-main font-sans">Función no disponible</h2>
            <p className="text-sm text-text-body font-sans leading-relaxed max-w-xs">
                Para acceder a esta función necesitas tener tu fecha de nacimiento registrada. Actualízala desde tu perfil.
            </p>
        </div>
        <Button onClick={() => router.get('/profile')}>Ir a mi perfil</Button>
    </div>
);

const NoFamilyScreen: React.FC = () => (
    <div className="flex flex-col items-center justify-center py-16 px-6 gap-8 text-center max-w-md mx-auto bg-bg-card outline-1 -outline-offset-1 outline-border-line rounded-4xl shadow-sm mt-8">
        <div className="w-24 h-24 rounded-full bg-bg-app flex items-center justify-center">
            <UserX size={40} className="text-text-muted" />
        </div>
        <div className="flex flex-col gap-3 items-center">
            <Badge label="Sin familiar asignado" variant="gray" />
            <h2 className="text-xl font-bold text-text-main font-sans">Función no disponible</h2>
            <p className="text-sm text-text-body font-sans leading-relaxed max-w-xs">
                Para poder solicitar ayuda al equipo de orientación necesitas tener un familiar legal registrado en el sistema. Habla con tu centro para que lo den de alta.
            </p>
        </div>
    </div>
);

const NoneScreen: React.FC<{ onRequest: () => void }> = ({ onRequest }) => (
    <div className="flex flex-col items-center justify-center py-16 px-6 gap-10 text-center max-w-lg mx-auto bg-bg-card outline-1 -outline-offset-1 outline-border-line rounded-4xl shadow-sm mt-8">
        <div className="flex flex-col gap-3 items-center">
            <h2 className="text-2xl font-bold text-text-main font-sans">Mi espacio seguro</h2>
            <p className="text-sm text-text-body font-sans leading-relaxed max-w-sm">
                ¿Sientes que necesitas hablar con alguien? Toca el corazón para solicitar ayuda al equipo de orientación. Estamos aquí para escucharte.
            </p>
        </div>

        <div className="relative">
            <button
                type="button"
                onClick={onRequest}
                className="group relative w-32 h-32 rounded-full bg-state-error-subtle flex items-center justify-center transition-all duration-300 hover:scale-105 active:scale-95 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-state-error z-10"
                aria-label="Solicitar ayuda"
            >
                <div className="absolute inset-0 rounded-full bg-state-error-subtle animate-ping opacity-50 group-hover:opacity-100 duration-1000 pointer-events-none" />
                <Heart size={64} className="text-state-error fill-state-error relative z-20 transition-transform group-hover:scale-110 duration-300" />
            </button>
        </div>
    </div>
);

const PendingScreen: React.FC<{ pendingFamily: boolean }> = ({ pendingFamily }) => (
    <div className="flex flex-col items-center justify-center py-16 px-6 gap-8 text-center max-w-md mx-auto bg-bg-card outline-1 -outline-offset-1 outline-border-line rounded-4xl shadow-sm mt-8">
        <div className="w-24 h-24 rounded-full bg-state-warning-subtle flex items-center justify-center relative">
            <div className="absolute inset-0 rounded-full border-4 border-state-warning/20 border-t-state-warning animate-spin pointer-events-none" />
            <Clock size={40} className="text-state-warning" />
        </div>
        <div className="flex flex-col gap-3 items-center">
            <Badge label={pendingFamily ? 'Autorización pendiente' : 'Revisión en curso'} variant="yellow" withDot />
            <h2 className="text-xl font-bold text-text-main font-sans">
                {pendingFamily ? 'Esperando a tu familiar' : 'Esperando al equipo'}
            </h2>
            <p className="text-sm text-text-body font-sans leading-relaxed">
                {pendingFamily
                    ? 'Tu solicitud está siendo revisada por tu familiar legal. Te avisaremos en cuanto la apruebe.'
                    : 'Tu familiar ya ha aprobado la solicitud. El equipo de orientación se pondrá en contacto contigo pronto.'
                }
            </p>
        </div>
    </div>
);

const RejectedScreen: React.FC = () => (
    <div className="flex flex-col items-center justify-center py-16 px-6 gap-8 text-center max-w-md mx-auto bg-bg-card outline-1 -outline-offset-1 outline-border-line rounded-4xl shadow-sm mt-8">
        <div className="w-24 h-24 rounded-full bg-state-error-subtle flex items-center justify-center">
            <ShieldAlert size={40} className="text-state-error" />
        </div>
        <div className="flex flex-col gap-3 items-center">
            <Badge label="Solicitud rechazada" variant="red" withDot />
            <h2 className="text-xl font-bold text-text-main font-sans">No se pudo autorizar</h2>
            <p className="text-sm text-text-body font-sans leading-relaxed">
                Tu familiar legal ha denegado esta solicitud. Si sigues necesitando ayuda, habla con alguien de confianza en persona o vuelve a intentarlo más tarde.
            </p>
        </div>
        <Button onClick={() => router.post('/student/support-request', {}, { preserveState: false, onSuccess: () => toast.success('Solicitud enviada') })} className="w-full sm:w-auto">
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
    const [sending, setSending]   = useState(false);
    const bottomRef               = useRef<HTMLDivElement>(null);

    useEffect(() => { setMessages(initialMessages); }, [initialMessages]);

    useEffect(() => {
        if (isClosed || !window.Echo) return;

        const channel = window.Echo.private(`chat.${conversationId}`);
        channel.listen('.ChatMessageSent', (e: ChatMessage) => {
            setMessages(prev => [...prev, e]);
        });

        return () => {
            window.Echo.leaveChannel(`private-chat.${conversationId}`);
        };
    }, [conversationId, isClosed]);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSend = async () => {
        if (!input.trim() || isClosed || sending) return;
        const content = input.trim();
        setInput('');
        setSending(true);
        try {
            const socketId = window.Echo?.socketId() ?? '';
            const { data } = await window.axios.post(
                `/student/support-request/${conversationId}/messages`,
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

    const handleClose = () => {
        toast.confirm(
            '¿Cerrar esta conversación?',
            () => router.post(`/student/support-request/${conversationId}/close`, {}, {
                preserveState: false,
                onSuccess: () => toast.info('Conversación cerrada'),
            }),
            { description: 'Podrás abrir una nueva solicitud cuando lo necesites.' },
        );
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
    };

    return (
        <div className="flex flex-col h-[calc(100vh-8rem)] max-h-200 min-h-0 bg-bg-card rounded-4xl outline-1 -outline-offset-1 outline-border-line overflow-hidden shadow-sm">

            {/* Header */}
            <div className="flex items-center gap-4 px-6 py-5 border-b border-border-line shrink-0 bg-bg-card z-10">
                <div className="w-12 h-12 rounded-full bg-state-error-subtle flex items-center justify-center shrink-0">
                    <Heart size={24} className="text-state-error fill-state-error" />
                </div>
                <div className="flex flex-col flex-1 min-w-0">
                    <span className="text-base font-bold text-text-main font-sans truncate">Conversación con Orientación</span>
                    {sopName && sopName !== '—' && (
                        <span className="text-sm text-text-muted font-sans truncate">{sopName}</span>
                    )}
                </div>
                {!isClosed && (
                    <button
                        type="button"
                        onClick={handleClose}
                        className="p-2 rounded-xl text-text-muted hover:text-state-error hover:bg-state-error-subtle transition-colors focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-state-error"
                        aria-label="Cerrar conversación"
                        title="Cerrar conversación"
                    >
                        <X size={20} />
                    </button>
                )}
            </div>

            {isClosed && (
                <div className="px-5 py-3 bg-bg-app text-text-muted text-sm text-center border-b border-border-line shrink-0 font-sans">
                    Esta conversación ha sido cerrada. Si necesitas más ayuda, puedes iniciar una nueva solicitud desde el inicio.
                </div>
            )}

            {/* Mensajes */}
            <div className="flex-1 overflow-y-auto px-6 py-6 flex flex-col gap-4 bg-bg-app">
                {messages.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-full text-center gap-3 opacity-60">
                        <MessageCircleHeart size={48} className="text-text-muted" />
                        <p className="text-sm text-text-muted font-sans max-w-xs">
                            Este es tu espacio seguro y privado. Escribe aquí lo que necesites, cuando te sientas listo.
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
                            <div className={`px-5 py-3 rounded-2xl text-sm font-sans leading-relaxed outline-1 -outline-offset-1 ${
                                isOwn
                                    ? 'bg-brand-primary text-white rounded-br-sm outline-brand-primary shadow-sm'
                                    : 'bg-bg-card text-text-main rounded-bl-sm outline-border-line shadow-sm'
                            }`}>
                                {msg.content}
                            </div>
                        </div>
                    );
                })}
                <div ref={bottomRef} />
            </div>

            {/* Input (oculto si está cerrado) */}
            {!isClosed && (
                <div className="px-6 py-5 border-t border-border-line shrink-0 flex gap-3 items-end bg-bg-card">
                    <textarea
                        value={input}
                        onChange={e => setInput(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Escribe tu mensaje aquí..."
                        rows={1}
                        className="flex-1 max-h-32 min-h-11 resize-none bg-bg-app rounded-xl px-4 py-3 text-sm text-text-main font-sans placeholder:text-text-muted outline-1 -outline-offset-1 outline-border-line focus:outline-brand-primary focus:bg-bg-card transition-all"
                    />
                    <button
                        type="button"
                        onClick={handleSend}
                        disabled={!input.trim() || sending}
                        className="w-11 h-11 rounded-xl bg-brand-primary flex items-center justify-center shrink-0 hover:bg-brand-primary/90 disabled:opacity-40 disabled:hover:bg-brand-primary transition-all focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
                        aria-label="Enviar"
                    >
                        <Send size={18} className="text-white ml-0.5" />
                    </button>
                </div>
            )}
        </div>
    );
};

// ─── Página principal ─────────────────────────────────────────────────────────

export default function StudentSpace({
    status,
    hasFamily,
    isMinor,
    birthdateKnown,
    conversationId,
    messages,
    currentUserId,
    sopName,
}: Props) {

    // Echo: near-instant status updates from SOP (close, approve, etc.)
    useEffect(() => {
        if (!window.Echo || !currentUserId) return;
        const channel = window.Echo.private(`notifications.user.${currentUserId}`);
        channel.listen('.SupportRequestUpdated', () => {
            router.reload({ only: ['status', 'conversationId', 'messages', 'sopName'] });
        });
        return () => window.Echo.leaveChannel(`private-notifications.user.${currentUserId}`);
    }, [currentUserId]);

    // Polling fallback for any non-terminal state (pending approval OR active chat)
    useEffect(() => {
        if (status === 'closed' || status === 'rejected' || status === 'none') return;
        const interval = setInterval(() => {
            router.reload({ only: ['status', 'conversationId', 'messages', 'sopName'] });
        }, 5000);
        return () => clearInterval(interval);
    }, [status]);

    const handleRequest = () => {
        router.post('/student/support-request', {}, {
            preserveState: false,
            onSuccess: () => toast.success('Solicitud enviada'),
        });
    };

    return (
        <GamifiedLayout>
            <Head title="Mi espacio" />

            <div className="max-w-4xl mx-auto w-full">

                {/* Sin fecha de nacimiento: bloqueado — debe ir al perfil */}
                {status === 'none' && !birthdateKnown && (
                    <NoBirthdateScreen />
                )}

                {/* Menor sin familiar: bloqueado */}
                {status === 'none' && birthdateKnown && isMinor === true && !hasFamily && (
                    <NoFamilyScreen />
                )}

                {/* Puede solicitar: adulto (con o sin familiar) o menor con familiar */}
                {status === 'none' && birthdateKnown && (hasFamily || isMinor !== true) && (
                    <NoneScreen onRequest={handleRequest} />
                )}

                {status === 'rejected' && (
                    <RejectedScreen />
                )}

                {(status === 'pending_family' || status === 'pending_sop') && (
                    <PendingScreen pendingFamily={status === 'pending_family'} />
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

            </div>
        </GamifiedLayout>
    );
}
