import { useState } from 'react';
import { router } from '@inertiajs/react';
import { ArrowLeft, UserPlus } from 'lucide-react';
import MainLayout from '@/Layouts/MainLayout';
import { TextInput } from '@/Components/ui/TextInput';
import { SelectInput } from '@/Components/shared/SelectInput';
import { Button } from '@/Components/ui/Button';
import { Head } from '@inertiajs/react';
import { toast } from '@/lib/toast';

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface RoleOption { value: string; label: string; }

interface Props {
    availableRoles: RoleOption[];
}

interface FormData {
    name: string;
    last_name_1: string;
    last_name_2: string;
    email: string;
    phone_number: string;
    birthdate: string;
    roleId: string;
}

// ─── Página ───────────────────────────────────────────────────────────────────

export default function UsersCreate({ availableRoles }: Props) {
    const [form, setForm]     = useState<FormData>({
        name: '', last_name_1: '', last_name_2: '',
        email: '', phone_number: '', birthdate: '', roleId: '',
    });
    const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({});

    const validate = (): boolean => {
        const e: typeof errors = {};
        if (!form.name.trim())        e.name        = 'El nombre es obligatorio';
        if (!form.last_name_1.trim()) e.last_name_1 = 'El primer apellido es obligatorio';
        if (!form.email.trim())       e.email       = 'El email es obligatorio';
        if (!form.birthdate)          e.birthdate   = 'La fecha de nacimiento es obligatoria';
        if (!form.roleId)             e.roleId      = 'Selecciona un rol';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const handleSubmit = () => {
        if (!validate()) return;
        router.post('/admin/users', {
            name: form.name, last_name_1: form.last_name_1, last_name_2: form.last_name_2,
            email: form.email, phone_number: form.phone_number,
            birthdate: form.birthdate, roleId: form.roleId,
        }, {
            onError: (backendErrors) => {
                setErrors(backendErrors);
                toast.error('Revisa los campos del formulario');
            },
        });
    };

    const bind = <K extends keyof FormData>(key: K) => ({
        value: form[key] as string,
        onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
            setForm((prev) => ({ ...prev, [key]: e.target.value })),
    });

    return (
        <MainLayout>
            <Head title="Nuevo usuario" />

            <div className="max-w-2xl mx-auto flex flex-col gap-8 p-6">

                {/* Header */}
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => router.get('/admin/users')}
                        className="w-9 h-9 rounded-lg border border-border-line bg-bg-card flex items-center justify-center text-text-muted hover:text-text-main hover:border-text-muted transition-colors"
                    >
                        <ArrowLeft size={16} />
                    </button>
                    <div>
                        <h1 className="text-xl font-bold text-text-main font-sans">Nuevo usuario</h1>
                        <p className="text-sm text-text-muted font-sans">Crea un usuario Enso local en el sistema</p>
                    </div>
                </div>

                <div className="flex flex-col gap-6">

                    {/* Identidad */}
                    <section className="bg-bg-card rounded-xl border border-border-line p-6 flex flex-col gap-5">
                        <div className="flex items-center gap-2 pb-3 border-b border-border-line">
                            <UserPlus size={16} className="text-brand-primary" />
                            <span className="text-sm font-semibold text-text-main">Identidad</span>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <TextInput
                                label="Nombre"
                                placeholder="Maria"
                                error={errors.name}
                                required
                                {...bind('name')}
                            />
                            <TextInput
                                label="Primer apellido"
                                placeholder="García"
                                error={errors.last_name_1}
                                required
                                {...bind('last_name_1')}
                            />
                        </div>

                        <TextInput
                            label="Segundo apellido"
                            placeholder="López"
                            {...bind('last_name_2')}
                        />

                        <TextInput
                            label="Fecha de nacimiento"
                            type="date"
                            error={errors.birthdate}
                            required
                            {...bind('birthdate')}
                        />
                    </section>

                    {/* Contacto */}
                    <section className="bg-bg-card rounded-xl border border-border-line p-6 flex flex-col gap-5">
                        <span className="text-sm font-semibold text-text-main pb-3 border-b border-border-line block">
                            Contacto
                        </span>

                        <TextInput
                            label="Email"
                            type="email"
                            placeholder="maria.garcia@centre.cat"
                            error={errors.email}
                            required
                            {...bind('email')}
                        />

                        <TextInput
                            label="Teléfono"
                            type='text'
                            placeholder="600 111 222"
                            error={errors.phone_number}
                            {...bind('phone_number')}
                        />
                    </section>

                    {/* Acceso */}
                    <section className="bg-bg-card rounded-xl border border-border-line p-6 flex flex-col gap-5">
                        <span className="text-sm font-semibold text-text-main pb-3 border-b border-border-line block">
                            Rol en ensō
                        </span>

                        <SelectInput
                            label="Rol"
                            placeholder="Selecciona un rol"
                            value={form.roleId}
                            onChange={(e) => setForm({ ...form, roleId: e.target.value })}
                            options={availableRoles}
                            required
                        />
                        {errors.roleId && (
                            <p className="text-xs text-state-error -mt-3">{errors.roleId}</p>
                        )}
                    </section>

                    <div className="flex justify-end">
                        <Button onClick={handleSubmit}>Crear usuario</Button>
                    </div>

                </div>
            </div>
        </MainLayout>
    );
}
