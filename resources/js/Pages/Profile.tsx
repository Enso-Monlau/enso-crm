import { useForm, Head, usePage } from '@inertiajs/react';
import MainLayout from '@/Layouts/MainLayout';
import GamifiedLayout from '@/Layouts/GamifiedLayout';
import { TextInput } from '@/Components/ui/TextInput';
import type { PageProps } from '@/types';
import { Button } from '@/Components/ui/Button';
import { PageHeader } from '@/Components/shared/PageHeader';
import { User, Lock, Database, BadgeCheck } from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Profile {
    id: number;
    name: string;
    last_name_1: string;
    last_name_2: string;
    email: string;
    phone_number: string;
    source: 'local' | 'ad';
    status: string;
    role: string;
}

interface LegacyData {
    name?: string;
    last_name_1?: string;
    last_name_2?: string;
    birthdate?: string;
    dni?: string;
    address?: string;
    postal_code?: string;
    phone_number?: string;
}

interface Props {
    profile: Profile;
    legacyData: LegacyData | null;
}

// ─── Section wrapper ──────────────────────────────────────────────────────────

function Section({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
    return (
        <div className="bg-bg-card rounded-xl border border-border-line p-6 flex flex-col gap-5">
            <div className="flex items-center gap-2">
                <span className="text-brand-primary">{icon}</span>
                <h2 className="text-base font-semibold text-text-main font-sans">{title}</h2>
            </div>
            {children}
        </div>
    );
}

function ReadOnlyField({ label, value }: { label: string; value?: string | null }) {
    return (
        <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-text-muted uppercase tracking-wider">{label}</span>
            <span className="text-sm text-text-body bg-bg-app px-3 py-2 rounded-lg border border-border-line">
                {value || <span className="text-text-muted italic">—</span>}
            </span>
        </div>
    );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function Profile({ profile, legacyData }: Props) {
    const { props } = usePage<PageProps>();
    const role    = props.auth?.user?.role;
    const isLocal = profile.source === 'local';

    const Layout = (role === 'student' || role === 'tutor') ? GamifiedLayout : MainLayout;

    const { data, setData, put, processing, errors, wasSuccessful } = useForm({
        name:             profile.name,
        last_name_1:      profile.last_name_1,
        last_name_2:      profile.last_name_2,
        phone_number:     profile.phone_number,
        current_password: '',
        password:         '',
        password_confirmation: '',
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        put('/profile');
    };

    return (
        <Layout>
            <Head title="Mi perfil" />

            <PageHeader
                title="Mi perfil"
                description="Gestiona tu información personal y credenciales de acceso"
            />

            <form onSubmit={handleSubmit} className="flex flex-col gap-6 max-w-2xl">

                {/* ── Información ENSO (editable) ── */}
                <Section icon={<User size={18} />} title="Información personal">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <TextInput
                            label="Nombre"
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            required
                        />
                        <TextInput
                            label="Primer apellido"
                            value={data.last_name_1}
                            onChange={(e) => setData('last_name_1', e.target.value)}
                        />
                        <TextInput
                            label="Segundo apellido"
                            value={data.last_name_2}
                            onChange={(e) => setData('last_name_2', e.target.value)}
                        />
                        <TextInput
                            label="Teléfono"
                            value={data.phone_number}
                            onChange={(e) => setData('phone_number', e.target.value)}
                            placeholder="600 000 000"
                        />
                    </div>

                    {/* Read-only account fields */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border-line">
                        <ReadOnlyField label="Correo electrónico" value={profile.email} />
                        <ReadOnlyField label="Rol" value={profile.role} />
                        <ReadOnlyField label="Estado" value={profile.status} />
                        <ReadOnlyField label="Cuenta" value={isLocal ? 'Local' : 'Azure AD'} />
                    </div>

                    {wasSuccessful && (
                        <p className="text-sm text-state-success font-medium flex items-center gap-1.5">
                            <BadgeCheck size={15} /> Perfil actualizado correctamente.
                        </p>
                    )}

                    {errors.name && <p className="text-sm text-state-error">{errors.name}</p>}

                    <div className="flex justify-end">
                        <Button type="submit" disabled={processing}>
                            {processing ? 'Guardando…' : 'Guardar cambios'}
                        </Button>
                    </div>
                </Section>

                {/* ── Cambio de contraseña (solo local) ── */}
                {isLocal && (
                    <Section icon={<Lock size={18} />} title="Cambiar contraseña">
                        <p className="text-sm text-text-muted">
                            Deja los campos en blanco si no quieres cambiar la contraseña.
                        </p>
                        <div className="flex flex-col gap-4">
                            <TextInput
                                label="Contraseña actual"
                                type="password"
                                value={data.current_password}
                                onChange={(e) => setData('current_password', e.target.value)}
                                placeholder="••••••••"
                            />
                            <TextInput
                                label="Nueva contraseña"
                                type="password"
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                placeholder="Mínimo 8 caracteres"
                            />
                            <TextInput
                                label="Confirmar nueva contraseña"
                                type="password"
                                value={data.password_confirmation}
                                onChange={(e) => setData('password_confirmation', e.target.value)}
                                placeholder="••••••••"
                            />
                        </div>
                        {errors.current_password && (
                            <p className="text-sm text-state-error">{errors.current_password}</p>
                        )}
                        {errors.password && (
                            <p className="text-sm text-state-error">{errors.password}</p>
                        )}
                    </Section>
                )}

                {/* ── Datos del sistema legado (Azure AD, solo lectura) ── */}
                {legacyData && (
                    <Section icon={<Database size={18} />} title="Datos del sistema institucional (Azure AD)">
                        <p className="text-xs text-text-muted">
                            Esta información proviene del sistema institucional y no puede editarse desde aquí.
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <ReadOnlyField label="Nombre" value={legacyData.name} />
                            <ReadOnlyField label="Primer apellido" value={legacyData.last_name_1} />
                            <ReadOnlyField label="Segundo apellido" value={legacyData.last_name_2} />
                            <ReadOnlyField label="Fecha de nacimiento" value={legacyData.birthdate} />
                            <ReadOnlyField label="DNI / Documento" value={legacyData.dni} />
                            <ReadOnlyField label="Teléfono" value={legacyData.phone_number} />
                            <ReadOnlyField label="Dirección" value={legacyData.address} />
                            <ReadOnlyField label="Código postal" value={legacyData.postal_code} />
                        </div>
                    </Section>
                )}

            </form>
        </Layout>
    );
}
