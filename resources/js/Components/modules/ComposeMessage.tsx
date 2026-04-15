import React, { useState } from 'react';
import { Button } from '../ui/Button';
import { Send } from 'lucide-react';

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface ComposeMessageProps {
    onSend?: (data: { to: string; cc: string; subject: string; body: string }) => void;
}

// ─── Sub-componente: campo de dirección ──────────────────────────────────────

const AddressInput = ({
    label,
    value,
    onChange,
    placeholder,
}: {
    label: string;
    value: string;
    onChange: (v: string) => void;
    placeholder: string;
}) => (
    <div className="w-full bg-bg-app rounded-lg p-2.5 flex items-center gap-4 focus-within:ring-2 focus-within:ring-brand-primary transition-all">
        <div className="w-16 h-10 bg-bg-card rounded flex items-center justify-center text-sm font-medium text-brand-primary shadow-sm shrink-0">
            {label}
        </div>
        <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="flex-1 bg-transparent border-none outline-none text-sm text-text-main placeholder:text-text-muted font-sans"
        />
    </div>
);

// ─── Componente ───────────────────────────────────────────────────────────────

export const ComposeMessage: React.FC<ComposeMessageProps> = ({ onSend }) => {
    const [to, setTo]           = useState('');
    const [cc, setCc]           = useState('');
    const [subject, setSubject] = useState('');
    const [body, setBody]       = useState('');

    const handleSend = () => {
        if (!to.trim() || !subject.trim() || !body.trim()) return;
        // TODO: POST /inbox/send
        onSend?.({ to, cc, subject, body });
    };

    const isValid = to.trim() && subject.trim() && body.trim();

    return (
        <div className="w-full bg-bg-card rounded-lg shadow-sm outline -outline-offset-1 outline-border-line p-6 flex flex-col gap-4">

            <AddressInput
                label="Para"
                value={to}
                onChange={setTo}
                placeholder="Destinatario..."
            />

            <AddressInput
                label="CC"
                value={cc}
                onChange={setCc}
                placeholder="Copia..."
            />

            <AddressInput
                label="Asunto"
                value={subject}
                onChange={setSubject}
                placeholder="Asunto del mensaje..."
            />

            <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                className="w-full h-64 mt-2 p-4 bg-bg-app rounded-lg resize-none outline-none text-sm text-text-main placeholder:text-text-muted font-sans focus:ring-2 focus:ring-brand-primary transition-all"
                placeholder="Escribe tu mensaje aquí..."
            />

            <div className="flex justify-end pt-4 border-t border-border-line">
                <Button
                    icon={<Send size={16} />}
                    iconPosition="right"
                    onClick={handleSend}
                    disabled={!isValid}
                >
                    Enviar mensaje
                </Button>
            </div>

        </div>
    );
};