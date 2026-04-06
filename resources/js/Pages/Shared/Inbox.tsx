import React, { useState } from 'react';
import MainLayout from '../../Layouts/MainLayout';
import { PageHeader } from '../../Components/shared/PageHeader';
import { InboxToolbar, InboxTab } from '../../Components/modules/InboxToolbar';
import { InboxListItem } from '../../Components/shared/InboxListItem';
import { MessageDetail } from '../../Components/modules/MessageDetail';
import { ComposeMessage } from '../../Components/modules/ComposeMessage';

// ─── Tipos ────────────────────────────────────────────────────────────────────

export interface MessageData {
    id: string;
    senderName: string;
    senderEmail: string;
    time: string;
    date: string;
    preview: string;
    content: string;
    isStarred: boolean;
    tab: InboxTab; // 'inbox' | 'starred' | 'sent' | 'trash'
}

interface Props {
    messages: MessageData[];
    unreadCount: number;
}

// ─── Página ───────────────────────────────────────────────────────────────────

export default function Inbox({ messages, unreadCount }: Props) {
    const [activeTab, setActiveTab]         = useState<InboxTab>('inbox');
    const [activeMessageId, setActiveMessageId] = useState<string | null>(null);
    const [isComposing, setIsComposing]     = useState(false);

    // Filtra mensajes según la pestaña activa.
    // 'starred' muestra mensajes de cualquier tab marcados como favoritos.
    const filtered = messages.filter((m) =>
        activeTab === 'starred' ? m.isStarred : m.tab === activeTab
    );

    const activeMessage = messages.find((m) => m.id === activeMessageId) ?? null;

    const handleTabChange = (tab: InboxTab) => {
        setActiveTab(tab);
        setActiveMessageId(null);
        setIsComposing(false);
    };

    const handleCompose = () => {
        setActiveMessageId(null);
        setIsComposing(true);
    };

    const handleSelectMessage = (id: string) => {
        setActiveMessageId(id);
        setIsComposing(false);
    };

    // Panel derecho: compose, mensaje abierto, o vacío
    const renderRightPanel = () => {
        if (isComposing) {
            return <ComposeMessage />;
        }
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
            <div className="w-full h-64 flex items-center justify-center bg-bg-card rounded-lg outline -outline-offset-1 outline-border-line text-text-muted text-sm">
                Selecciona un mensaje para leerlo
            </div>
        );
    };

    return (
        <MainLayout>
            <PageHeader
                title="Inbox"
                description={
                    unreadCount > 0
                        ? `${unreadCount} mensaje${unreadCount > 1 ? 's' : ''} nuevo${unreadCount > 1 ? 's' : ''}`
                        : 'Sin mensajes nuevos'
                }
            />

            <div className="flex flex-col lg:flex-row gap-5 items-start">

                {/* Columna izquierda — 30% */}
                <div className="w-full lg:w-80 xl:w-96 shrink-0 flex flex-col gap-3">

                    <InboxToolbar
                        activeTab={activeTab}
                        onTabChange={handleTabChange}
                        onCompose={handleCompose}
                    />

                    <div className="flex flex-col gap-2">
                        {filtered.length > 0 ? (
                            filtered.map((message) => (
                                <InboxListItem
                                    key={message.id}
                                    senderEmail={message.senderEmail}
                                    time={message.time}
                                    preview={message.preview}
                                    isStarred={message.isStarred}
                                    isActive={message.id === activeMessageId}
                                    onClick={() => handleSelectMessage(message.id)}
                                />
                            ))
                        ) : (
                            <div className="w-full py-12 flex items-center justify-center bg-bg-card rounded-lg outline -outline-offset-1 outline-border-line text-text-muted text-sm">
                                No hay mensajes
                            </div>
                        )}
                    </div>

                </div>

                {/* Columna derecha — 70% */}
                <div className="flex-1 min-w-0">
                    {renderRightPanel()}
                </div>

            </div>
        </MainLayout>
    );
}