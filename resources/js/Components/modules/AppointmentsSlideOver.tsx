import React, { useState } from 'react';
import { TriangleAlert, Trash2, Video, MapPin } from 'lucide-react';
import { SlideOver } from '../ui/SlideOver';
import { TextInput } from '../ui/TextInput';
import { Button } from '../ui/Button';
import { AsyncSelect, AsyncOption } from '../shared/AsyncSelect';
import { SelectedItem } from '../shared/SelectedItem';

export interface AppointmentSlideOverData {
    id?: string;
    title: string;
    startDate: string;
    startTime: string;
    endDate: string;
    endTime: string;
    attendees: { id: string; name: string }[];
    isOnline?: boolean;
    location?: string;
    meetingLink?: string;
    outlookEventId?: string;
    status?: 'pending_tutor' | 'approved' | 'rejected';
    rejectedByTutor?: string;
}

interface AppointmentSlideOverProps {
    isOpen: boolean;
    onClose: () => void;
    appointment?: AppointmentSlideOverData;
    loadUsers: (query: string) => Promise<AsyncOption[]>;
    onSave: (data: AppointmentSlideOverData) => void;
    onDelete?: (id: string) => void;
}

const emptyAppointment: AppointmentSlideOverData = {
    title:       '',
    startDate:   '',
    startTime:   '',
    endDate:     '',
    endTime:     '',
    attendees:   [],
    isOnline:    false,
    location:    '',
    meetingLink: '',
};

export const AppointmentSlideOver: React.FC<AppointmentSlideOverProps> = ({
    isOpen,
    onClose,
    appointment,
    loadUsers,
    onSave,
    onDelete,
}) => {
    const isEditing  = !!appointment?.id;
    const isRejected = appointment?.status === 'rejected';
    const isPending  = appointment?.status === 'pending_tutor';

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

    const toggleOnline = () => {
        setDraft((prev) => ({
            ...prev,
            isOnline:    !prev.isOnline,
            location:    '',
            meetingLink: '',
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
                            variant="danger-icon"
                            icon={<Trash2 size={16} />}
                            aria-label="Eliminar cita"
                            onClick={handleDelete}
                        />
                    ) : (
                        <div />
                    )}
                    <div className="flex gap-2">
                        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
                        {!isRejected && (
                            <Button onClick={handleSave} disabled={!isValid}>
                                {isEditing ? 'Guardar cambios' : 'Crear cita'}
                            </Button>
                        )}
                    </div>
                </div>
            }
        >
            <div className="flex flex-col gap-5">

                {/* Status banners */}
                {isRejected && (
                    <div className="flex items-start gap-3 px-4 py-3 bg-state-warning-subtle rounded-lg border border-state-warning/40">
                        <TriangleAlert size={18} className="text-state-warning shrink-0 mt-0.5" />
                        <div className="flex flex-col gap-0.5">
                            <p className="text-sm font-semibold text-state-warning">
                                Sesión rechazada por el tutor
                            </p>
                            {appointment?.rejectedByTutor && (
                                <p className="text-sm text-text-body">
                                    Rechazada por{' '}
                                    <span className="font-medium">{appointment.rejectedByTutor}</span>.
                                </p>
                            )}
                            <p className="text-xs text-text-muted mt-0.5">
                                Puedes eliminar esta cita y crear una nueva para reprogramarla.
                            </p>
                        </div>
                    </div>
                )}

                {isPending && (
                    <div className="flex items-center gap-2 px-4 py-2.5 bg-state-warning-subtle/60 rounded-lg border border-state-warning/30">
                        <span className="text-xs font-medium text-state-warning">
                            Pendiente de aprobación del tutor legal
                        </span>
                    </div>
                )}

                {/* Title */}
                <TextInput
                    label="Título"
                    placeholder="Ej: Sesión de seguimiento con Marc G."
                    value={draft.title}
                    onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                    required
                    disabled={isRejected}
                />

                {/* Inicio */}
                <div className="flex flex-col gap-1.5">
                    <span className="text-sm font-medium text-text-body font-sans">Inicio</span>
                    <div className="grid grid-cols-2 gap-3">
                        <TextInput
                            type="date"
                            value={draft.startDate}
                            onChange={(e) => setDraft({ ...draft, startDate: e.target.value })}
                            disabled={isRejected}
                        />
                        <TextInput
                            type="time"
                            value={draft.startTime}
                            onChange={(e) => setDraft({ ...draft, startTime: e.target.value })}
                            disabled={isRejected}
                        />
                    </div>
                </div>

                {/* Fin */}
                <div className="flex flex-col gap-1.5">
                    <span className="text-sm font-medium text-text-body font-sans">Fin</span>
                    <div className="grid grid-cols-2 gap-3">
                        <TextInput
                            type="date"
                            value={draft.endDate}
                            onChange={(e) => setDraft({ ...draft, endDate: e.target.value })}
                            disabled={isRejected}
                        />
                        <TextInput
                            type="time"
                            value={draft.endTime}
                            onChange={(e) => setDraft({ ...draft, endTime: e.target.value })}
                            disabled={isRejected}
                        />
                    </div>
                </div>

                {/* Modalidad */}
                <div className="flex flex-col gap-3">
                    <span className="text-sm font-medium text-text-body font-sans">Modalidad</span>

                    {/* Toggle is_online */}
                    {!isRejected && (
                        <button
                            type="button"
                            onClick={toggleOnline}
                            className={`flex items-center gap-3 w-full px-4 py-3 rounded-lg border transition-colors text-left ${
                                draft.isOnline
                                    ? 'border-brand-primary bg-brand-surface text-brand-primary'
                                    : 'border-border-line bg-bg-app text-text-body hover:border-brand-primary/50'
                            }`}
                        >
                            {/* Pill toggle */}
                            <span
                                className={`relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors ${
                                    draft.isOnline ? 'bg-brand-primary' : 'bg-border-line'
                                }`}
                            >
                                <span
                                    className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${
                                        draft.isOnline ? 'translate-x-4' : 'translate-x-0'
                                    }`}
                                />
                            </span>
                            {draft.isOnline
                                ? <><Video size={15} className="shrink-0" /><span className="text-sm font-medium">Online (videollamada)</span></>
                                : <><MapPin size={15} className="shrink-0" /><span className="text-sm font-medium">Presencial</span></>
                            }
                        </button>
                    )}

                    {/* Show current mode readonly when rejected */}
                    {isRejected && (
                        <div className="flex items-center gap-2 px-4 py-2.5 bg-bg-app rounded-lg border border-border-line text-sm text-text-body">
                            {draft.isOnline
                                ? <><Video size={14} className="text-text-muted" /> Online</>
                                : <><MapPin size={14} className="text-text-muted" /> Presencial</>
                            }
                        </div>
                    )}

                    {/* Conditional field */}
                    {draft.isOnline ? (
                        draft.meetingLink ? (
                            /* Readonly meeting link when viewing */
                            <div className="flex flex-col gap-1.5">
                                <span className="text-xs font-semibold text-text-muted uppercase tracking-wider">
                                    Enlace de la reunión
                                </span>
                                <a
                                    href={draft.meetingLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-sm text-brand-primary underline break-all px-3 py-2 bg-brand-surface rounded-lg border border-brand-primary/20"
                                >
                                    {draft.meetingLink}
                                </a>
                            </div>
                        ) : (
                            <TextInput
                                label="Enlace de la reunión (Teams, Meet…)"
                                placeholder="https://teams.microsoft.com/..."
                                value={draft.meetingLink ?? ''}
                                onChange={(e) => setDraft({ ...draft, meetingLink: e.target.value })}
                                disabled={isRejected}
                            />
                        )
                    ) : (
                        <TextInput
                            label="Ubicación"
                            placeholder="Sala de reuniones B2, despacho 3…"
                            value={draft.location ?? ''}
                            onChange={(e) => setDraft({ ...draft, location: e.target.value })}
                            disabled={isRejected}
                        />
                    )}
                </div>

                {/* Asistentes */}
                {!isRejected && (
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
                                <div className="flex flex-col gap-1">
                                    {draft.attendees.map((a) => (
                                        <SelectedItem
                                            key={a.id}
                                            title={a.name}
                                            onRemove={() => removeAttendee(a.id)}
                                        />
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {isRejected && draft.attendees.length > 0 && (
                    <div className="flex flex-col gap-1.5">
                        <p className="text-xs font-semibold text-text-muted uppercase tracking-wider">
                            Asistentes ({draft.attendees.length})
                        </p>
                        <div className="flex flex-col gap-1">
                            {draft.attendees.map((a) => (
                                <div key={a.id} className="px-3 py-2 bg-bg-app rounded-lg text-sm text-text-body">
                                    {a.name}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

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
