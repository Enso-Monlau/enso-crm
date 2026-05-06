import { useState } from 'react';
import { router } from '@inertiajs/react';
import { ArrowLeft, Save } from 'lucide-react';
import MainLayout from '@/Layouts/MainLayout';
import { PageHeader } from '@/Components/shared/PageHeader';
import { TextInput } from '@/Components/ui/TextInput';
import { SelectInput } from '@/Components/shared/SelectInput';
import { Button } from '@/Components/ui/Button';
import { Card } from '@/Components/ui/Card';
import { Head } from '@inertiajs/react';

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface TutorOption { value: string; label: string; }
interface RoleOption  { value: string; label: string; }

interface Props {
    availableRoles: RoleOption[];
    availableTutors: TutorOption[];
}

interface FormData {
    name: string;
    description: string;
    stage: 'eso' | 'fp' | 'brand' | '';
    year: string;
    tutorIds: string[];
    roleId: string;
}

// ─── Página ───────────────────────────────────────────────────────────────────

export default function GroupsCreate({ availableRoles, availableTutors }: Props) {
    const [form, setForm]     = useState<FormData>({
        name:        '',
        description: '',
        stage:       '',
        year:        '',
        tutorIds:    [],
        roleId:      '',
    });
    const [errors, setErrors] = useState<{ name?: string }>({});

    // Lista de tutores ya seleccionados (como objetos {value, label})
    const selectedTutors = availableTutors.filter((t) => form.tutorIds.includes(t.value));
    const unselectedTutors = availableTutors.filter((t) => !form.tutorIds.includes(t.value));

    const addTutor = (value: string) => {
        if (!value || form.tutorIds.includes(value)) return;
        setForm((prev) => ({ ...prev, tutorIds: [...prev.tutorIds, value] }));
    };

    const removeTutor = (value: string) => {
        setForm((prev) => ({ ...prev, tutorIds: prev.tutorIds.filter((id) => id !== value) }));
    };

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
        router.post('/admin/groups', form as unknown as Record<string, unknown>);
    };

    return (
        <MainLayout>
            <Head title="Nuevo grupo" />

            <div className="mb-6">
                <Button
                    variant="ghost"
                    icon={<ArrowLeft size={16} />}
                    iconPosition="left"
                    onClick={() => router.get('/admin/groups')}
                >
                    Volver a grupos
                </Button>
            </div>

            <PageHeader
                title="Nuevo grupo"
                description="Crea un nuevo grupo Enso en el sistema"
            />

            <div className="max-w-lg">
                <Card className="gap-6 p-6">

                    <TextInput
                        label="Nombre del grupo"
                        placeholder="Ej: Alumnado ESO con seguimiento"
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        error={errors.name}
                        required
                    />

                    <TextInput
                        label="Descripción"
                        placeholder="Descripción opcional del grupo"
                        value={form.description}
                        onChange={(e) => setForm({ ...form, description: e.target.value })}
                    />

                    <SelectInput
                        label="Etapa"
                        placeholder="Selecciona una etapa"
                        value={form.stage}
                        onChange={(e) => setForm({ ...form, stage: e.target.value as FormData['stage'] })}
                        options={[
                            { value: 'eso',   label: 'ESO'          },
                            { value: 'fp',    label: 'FP'           },
                            { value: 'brand', label: 'Otra / Brand' },
                        ]}
                    />

                    <TextInput
                        label="Curso académico"
                        placeholder="Ej: 2024-2025"
                        value={form.year}
                        onChange={(e) => setForm({ ...form, year: e.target.value })}
                    />

                    {/* ── Tutores responsables (múltiple) ── */}
                    <div className="flex flex-col gap-2">
                        <span className="text-sm font-medium text-text-main">
                            Tutores responsables
                        </span>

                        {unselectedTutors.length > 0 && (
                            <SelectInput
                                placeholder="Añadir responsable..."
                                value=""
                                options={unselectedTutors}
                                onChange={(e) => addTutor(e.target.value)}
                            />
                        )}

                        {selectedTutors.length > 0 && (
                            <div className="flex flex-col gap-1.5">
                                {selectedTutors.map((tutor) => (
                                    <div
                                        key={tutor.value}
                                        className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-bg-card border border-border-line"
                                    >
                                        <span className="text-sm font-medium text-text-main">
                                            {tutor.label}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => removeTutor(tutor.value)}
                                            className="text-xs text-text-muted hover:text-state-error transition-colors px-2 py-1"
                                        >
                                            Quitar
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <SelectInput
                        label="Rol asignado al grupo"
                        placeholder="Selecciona un rol"
                        value={form.roleId}
                        onChange={(e) => setForm({ ...form, roleId: e.target.value })}
                        options={availableRoles}
                    />

                    <div className="flex justify-end pt-2 border-t border-border-line">
                        <Button
                            icon={<Save size={16} />}
                            iconPosition="left"
                            onClick={handleSubmit}
                        >
                            Crear grupo
                        </Button>
                    </div>

                </Card>
            </div>
        </MainLayout>
    );
}
