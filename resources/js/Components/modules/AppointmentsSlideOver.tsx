import React, { useState } from 'react';
import { SlideOver } from '../ui/SlideOver';
import { TextInput } from '../ui/TextInput';
import { Button } from '../ui/Button';
import { AsyncSelect, AsyncOption } from '../shared/AsyncSelect';
import { Badge } from '../ui/Badge';
import { X } from 'lucide-react';

// ─── Tipos ────────────────────────────────────────────────────────────────────

export interface AppointmentSlideOverData {
    id?: string;
    title: string;
    startDate: string;  // 'YYYY-MM-DD'
    startTime: string;  // 'HH:MM'
    endDate: string;
    endTime: string;
    attendees: { id: string; name: string }[];
    outlookEventId?: string;
}

interface AppointmentSlideOverProps {
    isOpen: boolean;
    onClose: () => void;
    /** Si se pasa, es edición. Si no, es creación. */
    appointment?: AppointmentSlideOverData;
    loadUsers: (query: string) => Promise<AsyncOption[]>;
    onSave: (data: AppointmentSlideOverData) => void;
    onDelete?: (id: string) => void;
}

const emptyAppointment: AppointmentSlideOverData = {
    title: '',
    startDate: '',
    startTime: '',
    endDate: '',
    endTime: '',
    attendees: [],
};

// ─── Componente ───────────────────────────────────────────────────────────────

export const AppointmentSlideOver: React.FC<AppointmentSlideOverProps> = ({
    isOpen,
    onClose,
    appointment,
    loadUsers,
    onSave,
    onDelete,
}) => {
    const isEditing = !!appointment?.id;
    const [draft, setDraft] = useState<AppointmentSlideOverData>(
        appointment ?? emptyAppointment
    );

    React.useEffect(() => {
        setDraft(appointment ?? emptyAppointment);
    }, [appointment, isOpen]);

    const handleAttendeeSelect = (value: string, option?: AsyncOption) => {
        if (!value || !option) return;
        if (draft.attendees.some((a) => a.id === value)) return;
        setDraft((prev) => ({
            ...prev,
            attendees: [...prev.attendees, { id: value, name: option.label }],
        }));
    };

    const removeAttendee = (id: string) => {
        setDraft((prev) => ({
            ...prev,
            attendees: prev.attendees.filter((a) => a.id !== id),
        }));
    };

    const handleSave = () => {
        if (!draft.title.trim() || !draft.startDate || !draft.startTime) return;
        onSave(draft);
        onClose();
    };

    const handleDelete = () => {
        if (appointment?.id) onDelete?.(appointment.id);
        onClose();
    };

    const isValid = draft.title.trim() && draft.startDate && draft.startTime && draft.endDate && draft.endTime;

    return (
        <SlideOver
            isOpen={isOpen}
            onClose={onClose}
            title={isEditing ? 'Editar cita' : 'Nueva cita'}
            description={
                appointment?.outlookEventId
                    ? 'Sincronizado con Outlook'
                    : 'Cita local de ensō'
            }
            width="lg"
            footer={
                <div className="flex items-center justify-between w-full">
                    {isEditing && onDelete ? (
                        <Button
                            variant="ghost"
                            onClick={handleDelete}
                            className="text-state-error hover:bg-state-error-subtle/50"
                        >
                            Eliminar cita
                        </Button>
                    ) : (
                        <div />
                    )}
                    <div className="flex gap-2">
                        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
                        <Button onClick={handleSave} disabled={!isValid}>
                            {isEditing ? 'Guardar cambios' : 'Crear cita'}
                        </Button>
                    </div>
                </div>
            }
        >
            <div className="flex flex-col gap-5">

                <TextInput
                    label="Título"
                    placeholder="Ej: Sesión de seguimiento con Marc G."
                    value={draft.title}
                    onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                    required
                />

                {/* Fecha y hora de inicio */}
                <div className="flex flex-col gap-1.5">
                    <span className="text-sm font-medium text-text-body font-sans">Inicio</span>
                    <div className="grid grid-cols-2 gap-3">
                        <TextInput
                            type="date"
                            value={draft.startDate}
                            onChange={(e) => setDraft({ ...draft, startDate: e.target.value })}
                        />
                        <TextInput
                            type="time"
                            value={draft.startTime}
                            onChange={(e) => setDraft({ ...draft, startTime: e.target.value })}
                        />
                    </div>
                </div>

                {/* Fecha y hora de fin */}
                <div className="flex flex-col gap-1.5">
                    <span className="text-sm font-medium text-text-body font-sans">Fin</span>
                    <div className="grid grid-cols-2 gap-3">
                        <TextInput
                            type="date"
                            value={draft.endDate}
                            onChange={(e) => setDraft({ ...draft, endDate: e.target.value })}
                        />
                        <TextInput
                            type="time"
                            value={draft.endTime}
                            onChange={(e) => setDraft({ ...draft, endTime: e.target.value })}
                        />
                    </div>
                </div>

                {/* Asistentes */}
                <div className="flex flex-col gap-3">
                    <AsyncSelect
                        label="Añadir asistente"
                        placeholder="Buscar usuario por nombre o email..."
                        loadOptions={loadUsers}
                        value=""
                        onChange={handleAttendeeSelect}
                    />

                    {draft.attendees.length > 0 && (
                        <div className="flex flex-col gap-1.5">
                            <p className="text-xs font-semibold text-text-muted uppercase tracking-wider">
                                Asistentes ({draft.attendees.length})
                            </p>
                            <div className="flex flex-wrap gap-2">
                                {draft.attendees.map((a) => (
                                    <div
                                        key={a.id}
                                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-brand-surface text-brand-primary text-xs font-medium"
                                    >
                                        {a.name}
                                        <button
                                            type="button"
                                            onClick={() => removeAttendee(a.id)}
                                            className="hover:text-state-error transition-colors"
                                        >
                                            <X size={12} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Badge Outlook si está sincronizado */}
                {appointment?.outlookEventId && (
                    <div className="flex items-center gap-2 px-4 py-3 bg-state-info-subtle rounded-lg">
                        <span className="text-sm text-state-info">
                            Esta cita está sincronizada con Outlook ({appointment.outlookEventId})
                        </span>
                    </div>
                )}

            </div>
        </SlideOver>
    );
};