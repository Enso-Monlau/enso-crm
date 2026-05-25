import React, { useState, useEffect } from 'react';
import { TriangleAlert, Trash2, Video, MapPin, Clock } from 'lucide-react';
import { SlideOver } from '../ui/SlideOver';
import { TextInput } from '../ui/TextInput';
import { Button } from '../ui/Button';
import { AsyncSelect, AsyncOption } from '../shared/AsyncSelect';
import { SelectedItem } from '../shared/SelectedItem';
import { SegmentedControl } from '../shared/SegmentedControl';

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
    status?: 'pending_family' | 'approved' | 'rejected';
    rejectedByFamily?: string;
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
    const isPending  = appointment?.status === 'pending_family';

    const [draft, setDraft] = useState<AppointmentSlideOverData>(
        appointment ?? emptyAppointment
    );

    useEffect(() => {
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
    };

    const handleDelete = () => {
        if (appointment?.id) onDelete?.(appointment.id);
    };

    const isValid = draft.title.trim() && draft.startDate && draft.startTime && draft.endDate && draft.endTime;

    return (
        <SlideOver
            isOpen={isOpen}
            onClose={onClose}
            title={isEditing ? 'Detalles de la cita' : 'Nueva cita'}
            description={
                appointment?.outlookEventId
                    ? 'Sincronizada automáticamente con Outlook'
                    : 'Gestión local de sesiones de orientación'
            }
            width="lg"
            footer={
                <div className="flex items-center justify-between w-full">
                    {isEditing && onDelete && !appointment?.outlookEventId ? (
                        <Button
                            variant="danger-icon"
                            icon={<Trash2 size={18} />}
                            aria-label="Eliminar cita"
                            onClick={handleDelete}
                        />
                    ) : <div />}
                    
                    <div className="flex gap-3">
                        <Button variant="secondary" onClick={onClose}>Cancelar</Button>
                        {!isRejected && (
                            <Button onClick={handleSave} disabled={!isValid}>
                                {isEditing ? 'Guardar cambios' : 'Agendar cita'}
                            </Button>
                        )}
                    </div>
                </div>
            }
        >
            <div className="flex flex-col gap-6">

                {/* Status Banners */}
                {isRejected && (
                    <div className="flex items-start gap-3 px-5 py-4 bg-state-error-subtle rounded-xl outline-1 -outline-offset-1 outline-state-error/30">
                        <TriangleAlert size={20} className="text-state-error shrink-0 mt-0.5" />
                        <div className="flex flex-col gap-1">
                            <p className="text-sm font-bold text-state-error font-sans">
                                Cita denegada por el familiar legal
                            </p>
                            {appointment?.rejectedByFamily && (
                                <p className="text-sm text-state-error/80 font-sans">
                                    Rechazada por <span className="font-bold">{appointment.rejectedByFamily}</span>.
                                </p>
                            )}
                            <p className="text-xs text-state-error/70 font-sans mt-1">
                                Esta cita no se llevará a cabo. Debes eliminarla y proponer una nueva fecha.
                            </p>
                        </div>
                    </div>
                )}

                {isPending && (
                    <div className="flex items-start gap-3 px-5 py-4 bg-state-warning-subtle rounded-xl outline-1 -outline-offset-1 outline-state-warning/30">
                        <Clock size={20} className="text-state-warning shrink-0 mt-0.5" />
                        <div className="flex flex-col gap-0.5">
                            <p className="text-sm font-bold text-state-warning font-sans">
                                Pendiente de autorización
                            </p>
                            <p className="text-xs text-state-warning/80 font-sans">
                                Se ha notificado al familiar legal. La sesión no estará confirmada hasta su aprobación.
                            </p>
                        </div>
                    </div>
                )}

                {/* Formulario */}
                <div className="flex flex-col gap-5">
                    <TextInput
                        label="Título de la sesión"
                        placeholder="Ej: Seguimiento trimestral con Marc G."
                        value={draft.title}
                        onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                        required
                        disabled={isRejected}
                    />

                    {/* Fechas en Grid */}
                    <div className="grid grid-cols-1 gap-5">
                        <div className="flex flex-col gap-2">
                            <span className="text-sm font-bold text-text-main font-sans">Inicio</span>
                            <div className="flex gap-2">
                                <TextInput
                                    type="date"
                                    className="w-full"
                                    value={draft.startDate}
                                    onChange={(e) => setDraft({ ...draft, startDate: e.target.value })}
                                    disabled={isRejected}
                                />
                                <TextInput
                                    type="time"
                                    className="w-full"
                                    value={draft.startTime}
                                    onChange={(e) => setDraft({ ...draft, startTime: e.target.value })}
                                    disabled={isRejected}
                                />
                            </div>
                        </div>

                        <div className="flex flex-col gap-2">
                            <span className="text-sm font-bold text-text-main font-sans">Fin</span>
                            <div className="flex gap-2">
                                <TextInput
                                    type="date"
                                    className="w-full"
                                    value={draft.endDate}
                                    onChange={(e) => setDraft({ ...draft, endDate: e.target.value })}
                                    disabled={isRejected}
                                />
                                <TextInput
                                    type="time"
                                    className="w-full"
                                    value={draft.endTime}
                                    onChange={(e) => setDraft({ ...draft, endTime: e.target.value })}
                                    disabled={isRejected}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Modalidad */}
                    <div className="flex flex-col gap-4 bg-bg-app p-4 rounded-2xl outline-1 -outline-offset-1 outline-border-line">
                        {!isRejected ? (
                            <SegmentedControl
                                label="Modalidad"
                                fullWidth
                                value={draft.isOnline ? 'online' : 'presencial'}
                                onChange={(val) => setDraft({ ...draft, isOnline: val === 'online' })}
                                options={[
                                    { label: 'Presencial', value: 'presencial', icon: <MapPin size={18} /> },
                                    { label: 'Videollamada', value: 'online', icon: <Video size={18} /> }
                                ]}
                            />
                        ) : (
                            <div className="flex flex-col gap-1.5">
                                <span className="text-sm font-bold text-text-main font-sans">Modalidad</span>
                                <div className="flex items-center gap-2 text-sm text-text-body font-sans px-2">
                                    {draft.isOnline 
                                        ? <><Video size={16} className="text-text-muted" /> Videollamada</>
                                        : <><MapPin size={16} className="text-text-muted" /> Presencial</>
                                    }
                                </div>
                            </div>
                        )}

                        {draft.isOnline ? (
                            <TextInput
                                label="Enlace de la reunión (Teams, Meet…)"
                                placeholder="https://teams.microsoft.com/..."
                                value={draft.meetingLink ?? ''}
                                onChange={(e) => setDraft({ ...draft, meetingLink: e.target.value })}
                                disabled={isRejected}
                            />
                        ) : (
                            <TextInput
                                label="Ubicación física"
                                placeholder="Ej: Despacho de orientación, Aula B2..."
                                value={draft.location ?? ''}
                                onChange={(e) => setDraft({ ...draft, location: e.target.value })}
                                disabled={isRejected}
                            />
                        )}
                    </div>

                    {/* Asistentes */}
                    <div className="flex flex-col gap-3">
                        {!isRejected && (
                            <AsyncSelect
                                label="Añadir asistentes"
                                placeholder="Buscar por nombre o correo..."
                                loadOptions={loadUsers}
                                value=""
                                onChange={handleAttendeeSelect}
                            />
                        )}
                        
                        {draft.attendees.length > 0 && (
                            <div className="flex flex-col gap-2 mt-2">
                                <p className="text-xs font-bold text-text-muted uppercase tracking-wider font-sans">
                                    Asistentes ({draft.attendees.length})
                                </p>
                                <div className="flex flex-col gap-2">
                                    {draft.attendees.map((a) => (
                                        !isRejected ? (
                                            <SelectedItem
                                                key={a.id}
                                                title={a.name}
                                                onRemove={() => removeAttendee(a.id)}
                                            />
                                        ) : (
                                            <div key={a.id} className="px-4 py-2.5 bg-bg-app rounded-xl text-sm font-semibold text-text-main font-sans outline-1 -outline-offset-1 outline-border-line">
                                                {a.name}
                                            </div>
                                        )
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                </div>
            </div>
        </SlideOver>
    );
};