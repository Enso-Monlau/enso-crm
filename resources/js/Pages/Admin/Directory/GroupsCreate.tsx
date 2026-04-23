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

interface RoleOption {
    value: string;
    label: string;
}

interface TutorOption {
    value: string;
    label: string;
}

interface Props {
    availableRoles: RoleOption[];
    availableTutors: TutorOption[];
}

interface FormData {
    name: string;
    description: string;
    stage: 'eso' | 'fp' | 'brand' | '';
    year: string;
    tutorId: string;
    roleId: string;
}

// ─── Página ───────────────────────────────────────────────────────────────────

export default function GroupsCreate({ availableRoles, availableTutors }: Props) {
    const [form, setForm] = useState<FormData>({
        name:        '',
        description: '',
        stage:       '',
        year:        '',
        tutorId:     '',
        roleId:      '',
    });
    const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({});

    const validate = (): boolean => {
        const newErrors: typeof errors = {};
        if (!form.name.trim()) newErrors.name = 'El nombre es obligatorio';
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = () => {
        if (!validate()) return;
        router.post('/admin/groups', form as unknown as Record<string, string>);
    };

    return (
        <MainLayout>
            <Head title="Groups" />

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

                    <SelectInput
                        label="Tutor responsable"
                        placeholder="Selecciona un tutor"
                        value={form.tutorId}
                        onChange={(e) => setForm({ ...form, tutorId: e.target.value })}
                        options={availableTutors}
                    />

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
