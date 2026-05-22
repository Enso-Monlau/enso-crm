import { useState } from 'react';
import { router } from '@inertiajs/react';
import { ArrowLeft, Users } from 'lucide-react';
import MainLayout from '@/Layouts/MainLayout';
import { TextInput } from '@/Components/ui/TextInput';
import { TextArea } from '@/Components/ui/TextArea';
import { SelectInput } from '@/Components/shared/SelectInput';
import { Button } from '@/Components/ui/Button';
import { Head } from '@inertiajs/react';
import { toast } from '@/lib/toast';

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface TutorOption { value: string; label: string; }
interface RoleOption  { value: string; label: string; }

export interface GroupsCreateTemplateProps {
    availableTutors: TutorOption[];
    availableRoles:  RoleOption[];
    defaultRoleId?:  string;
    backUrl:         string;
    submitUrl:       string;
}

interface FormData {
    name:        string;
    description: string;
    roleId:      string;
    tutorIds:    string[];
}

// ─── Template ─────────────────────────────────────────────────────────────────

export default function GroupsCreateTemplate({
    availableTutors, availableRoles, defaultRoleId = '', backUrl, submitUrl,
}: GroupsCreateTemplateProps) {
    const [form, setForm]     = useState<FormData>({ name: '', description: '', roleId: defaultRoleId, tutorIds: [] });
    const [errors, setErrors] = useState<{ name?: string }>({});

    const selectedTutors   = availableTutors.filter((t) => form.tutorIds.includes(t.value));
    const unselectedTutors = availableTutors.filter((t) => !form.tutorIds.includes(t.value));

    const addTutor = (value: string) => {
        if (!value || form.tutorIds.includes(value)) return;
        setForm((prev) => ({ ...prev, tutorIds: [...prev.tutorIds, value] }));
    };

    const removeTutor = (value: string) =>
        setForm((prev) => ({ ...prev, tutorIds: prev.tutorIds.filter((id) => id !== value) }));

    const validate = (): boolean => {
        if (!form.name.trim()) {
            setErrors({ name: 'El nombre es obligatorio' });
            return false;
        }
        setErrors({});
        return true;
    };

    const handleSubmit = () => {
        if (!validate()) return;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        router.post(submitUrl, form as any, {
            onError: () => toast.error('Revisa los campos del formulario'),
        });
    };

    return (
        <MainLayout>
            <Head title="Nuevo grupo" />

            <div className="max-w-2xl mx-auto flex flex-col gap-8 p-6">

                {/* Header */}
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => router.get(backUrl)}
                        className="w-9 h-9 rounded-lg border border-border-line bg-bg-card flex items-center justify-center text-text-muted hover:text-text-main hover:border-text-muted transition-colors"
                    >
                        <ArrowLeft size={16} />
                    </button>
                    <div className="flex flex-col gap-0.5">
                        <h1 className="text-xl font-bold text-text-main font-sans">Nuevo grupo</h1>
                        <p className="text-sm text-text-muted font-sans">Crea un grupo Enso en el sistema</p>
                    </div>
                </div>

                {/* Formulario */}
                <div className="flex flex-col gap-6">

                    {/* Sección: Identidad */}
                    <div className="bg-bg-card rounded-xl border border-border-line p-6 flex flex-col gap-5">
                        <div className="flex items-center gap-2 pb-3 border-b border-border-line">
                            <Users size={16} className="text-brand-primary" />
                            <span className="text-sm font-semibold text-text-main">Información del grupo</span>
                        </div>

                        <TextInput
                            label="Nombre del grupo"
                            placeholder="Ej: Alumnado ESO con seguimiento"
                            value={form.name}
                            onChange={(e) => setForm({ ...form, name: e.target.value })}
                            error={errors.name}
                            required
                        />

                        <TextArea
                            label="Descripción"
                            placeholder="Descripción opcional del grupo..."
                            rows={3}
                            value={form.description}
                            onChange={(e) => setForm({ ...form, description: e.target.value })}
                        />

                        <SelectInput
                            label="Rol del grupo"
                            placeholder="Selecciona un rol..."
                            options={availableRoles}
                            value={form.roleId}
                            onChange={(e) => setForm({ ...form, roleId: e.target.value })}
                        />
                    </div>

                    {/* Sección: Responsables */}
                    <div className="bg-bg-card rounded-xl border border-border-line p-6 flex flex-col gap-4">
                        <div className="flex items-center justify-between pb-3 border-b border-border-line">
                            <span className="text-sm font-semibold text-text-main">Tutores responsables</span>
                            <span className="text-xs text-text-muted bg-bg-app px-2.5 py-1 rounded-full">
                                {selectedTutors.length} seleccionados
                            </span>
                        </div>

                        {unselectedTutors.length > 0 && (
                            <SelectInput
                                placeholder="Añadir responsable..."
                                value=""
                                options={unselectedTutors}
                                onChange={(e) => addTutor(e.target.value)}
                            />
                        )}

                        {selectedTutors.length > 0 ? (
                            <div className="flex flex-col gap-1.5">
                                {selectedTutors.map((tutor) => (
                                    <div
                                        key={tutor.value}
                                        className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-bg-app border border-border-line"
                                    >
                                        <span className="text-sm font-medium text-text-main">{tutor.label}</span>
                                        <button
                                            type="button"
                                            onClick={() => removeTutor(tutor.value)}
                                            className="text-xs text-text-muted hover:text-state-error transition-colors"
                                        >
                                            Quitar
                                        </button>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-sm text-text-muted italic">Sin responsables asignados</p>
                        )}
                    </div>

                    {/* Footer */}
                    <div className="flex justify-end">
                        <Button onClick={handleSubmit}>
                            Crear grupo
                        </Button>
                    </div>

                </div>
            </div>
        </MainLayout>
    );
}
