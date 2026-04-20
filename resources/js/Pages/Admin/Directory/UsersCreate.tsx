import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { ArrowLeft, Save } from 'lucide-react';
import MainLayout from '@/Layouts/MainLayout';
import { PageHeader } from '@/Components/shared/PageHeader';
import { TextInput } from '@/Components/ui/TextInput';
import { SelectInput } from '@/Components/shared/SelectInput';
import { Button } from '@/Components/ui/Button';
import { Card } from '@/Components/ui/Card';
import { Head } from '@inertiajs/react';

interface RoleOption {
    value: string;
    label: string;
}

interface Props {
    availableRoles: RoleOption[];
}

interface FormData {
    name: string;
    email: string;
    status: 'active' | 'inactive';
    roleId: string;
    source: 'local' | 'ad';
}

export default function Create({ availableRoles }: Props) {
    const [form, setForm] = useState<FormData>({
        name:   '',
        email:  '',
        status: 'active',
        roleId: '',
        source: 'local',
    });
    const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({});

    const validate = (): boolean => {
        const newErrors: typeof errors = {};
        if (!form.name.trim())  newErrors.name  = 'El nombre es obligatorio';
        if (!form.email.trim()) newErrors.email = 'El email es obligatorio';
        if (!form.roleId)       newErrors.roleId = 'Selecciona un rol';
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = () => {
        if (!validate()) return;
        router.post('/admin/users', {
            name:   form.name,
            email:  form.email,
            status: form.status,
            roleId: form.roleId,
            source: form.source,
        });
    };

    return (
        <MainLayout>
            <Head title="Users" />

            <div className="mb-6">
                <Button
                    variant="ghost"
                    icon={<ArrowLeft size={16} />}
                    iconPosition="left"
                    onClick={() => router.get('/admin/users')}
                >
                    Volver a usuarios
                </Button>
            </div>

            <PageHeader
                title="Nuevo usuario"
                description="Crea un nuevo usuario en el sistema ensō"
            />

            <div className="max-w-lg">
                <Card className="gap-6 p-6">

                    <TextInput
                        label="Nombre completo"
                        placeholder="Ej: Maria García López"
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        error={errors.name}
                        required
                    />

                    <TextInput
                        label="Email"
                        type="email"
                        placeholder="Ej: maria.garcia@centre.cat"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        error={errors.email}
                        required
                    />

                    <SelectInput
                        label="Rol"
                        placeholder="Selecciona un rol"
                        value={form.roleId}
                        onChange={(e) => setForm({ ...form, roleId: e.target.value })}
                        options={availableRoles}
                        required
                    />

                    <SelectInput
                        label="Estado"
                        value={form.status}
                        onChange={(e) => setForm({ ...form, status: e.target.value as FormData['status'] })}
                        options={[
                            { value: 'active',   label: 'Activo'   },
                            { value: 'inactive', label: 'Inactivo' },
                        ]}
                    />

                    <SelectInput
                        label="Origen"
                        value={form.source}
                        onChange={(e) => setForm({ ...form, source: e.target.value as FormData['source'] })}
                        options={[
                            { value: 'local', label: 'Local (ensō)' },
                            { value: 'ad',    label: 'Azure AD'     },
                        ]}
                    />

                    <div className="flex justify-end pt-2 border-t border-border-line">
                        <Button
                            icon={<Save size={16} />}
                            iconPosition="left"
                            onClick={handleSubmit}
                        >
                            Crear usuario
                        </Button>
                    </div>

                </Card>
            </div>
        </MainLayout>
    );
}