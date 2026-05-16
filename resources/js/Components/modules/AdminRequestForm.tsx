import React, { useState } from 'react';
import { Send, Check } from 'lucide-react';
import { Button } from '../ui/Button';
import { TextInput } from '../ui/TextInput';
import { TextArea } from '../ui/TextArea';

type RequestType = 'suggestion' | 'create_user' | 'modify_role' | 'other';

const REQUEST_TYPES: { value: RequestType; label: string }[] = [
    { value: 'suggestion',  label: 'Sugerencia de mejora' },
    { value: 'create_user', label: 'Solicitar creación de usuario' },
    { value: 'modify_role', label: 'Solicitar cambio de rol/permisos' },
    { value: 'other',       label: 'Otro' },
];

interface AdminRequestFormProps {
    className?: string;
}

export const AdminRequestForm: React.FC<AdminRequestFormProps> = ({ className = '' }) => {
    const [type,      setType]      = useState<RequestType>('suggestion');
    const [subject,   setSubject]   = useState('');
    const [body,      setBody]      = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [sent,      setSent]      = useState(false);

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!subject.trim() || !body.trim()) return;

        setIsLoading(true);
        try {
            await window.axios.post('/api/admin-requests', { type, subject, body });
            setSent(true);
            setSubject('');
            setBody('');
            setType('suggestion');
            setTimeout(() => setSent(false), 4000);
        } catch {
            // Keep form data on error
        } finally {
            setIsLoading(false);
        }
    };

    if (sent) {
        return (
            <div className={`flex flex-col items-center justify-center gap-3 py-10 ${className}`}>
                <div className="w-14 h-14 rounded-full bg-state-success-subtle flex items-center justify-center">
                    <Check size={28} className="text-state-success" />
                </div>
                <p className="text-base font-bold text-state-success font-sans">
                    Solicitud enviada correctamente
                </p>
                <p className="text-sm text-text-muted font-sans text-center max-w-sm">
                    Hemos recibido tu solicitud. El administrador la revisará y se pondrá en contacto contigo a la brevedad.
                </p>
            </div>
        );
    }

    return (
        <form onSubmit={handleSubmit} className={`flex flex-col gap-5 ${className}`}>

            <div className="flex flex-col gap-2">
                <label className="text-sm font-bold text-text-main font-sans">
                    Tipo de solicitud
                </label>
                <select
                    value={type}
                    onChange={e => setType(e.target.value as RequestType)}
                    className="h-11 w-full rounded-xl outline-1 -outline-offset-1 outline-border-line bg-bg-card px-4 text-sm text-text-main font-sans focus:outline-brand-primary transition-all cursor-pointer"
                >
                    {REQUEST_TYPES.map(t => (
                        <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                </select>
            </div>

            <TextInput
                label="Asunto"
                placeholder="Resume brevemente tu solicitud..."
                value={subject}
                onChange={e => setSubject(e.target.value)}
                required
            />

            <TextArea
                label="Descripción"
                placeholder="Detalla tu solicitud con toda la información necesaria..."
                rows={4}
                value={body}
                onChange={e => setBody(e.target.value)}
                required
            />

            <div className="flex justify-end pt-2">
                <Button
                    type="submit"
                    icon={<Send size={18} />}
                    iconPosition="left"
                    isLoading={isLoading}
                    disabled={!subject.trim() || !body.trim()}
                >
                    Enviar solicitud
                </Button>
            </div>
        </form>
    );
};
