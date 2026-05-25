import { useForm, Head, usePage } from "@inertiajs/react";
import MainLayout from "@/Layouts/MainLayout";
import GamifiedLayout from "@/Layouts/GamifiedLayout";
import { TextInput } from "@/Components/ui/TextInput";
import type { PageProps } from "@/types";
import { Button } from "@/Components/ui/Button";
import { PageHeader } from "@/Components/shared/PageHeader";
import { User, Lock, Database, BadgeCheck, Shield } from "lucide-react";

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface Profile {
    id: number;
    name: string;
    last_name_1: string;
    last_name_2: string;
    email: string;
    phone_number: string;
    birthdate: string | null;
    birthdateEditable: boolean;
    source: "local" | "ad";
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

// ─── Componentes Auxiliares ───────────────────────────────────────────────────

function Section({
    icon,
    title,
    description,
    children,
}: {
    icon: React.ReactNode;
    title: string;
    description?: string;
    children: React.ReactNode;
}) {
    return (
        <div className="bg-bg-card rounded-2xl outline-1 -outline-offset-1 outline-border-line p-6 sm:p-8 flex flex-col gap-6 shadow-sm">
            <div className="flex flex-col gap-1 border-b border-border-line pb-4">
                <div className="flex items-center gap-3">
                    <div className="bg-brand-surface p-2.5 rounded-xl text-brand-primary">
                        {icon}
                    </div>
                    <h2 className="text-lg font-bold text-text-main font-sans tracking-tight">
                        {title}
                    </h2>
                </div>
                {description && (
                    <p className="text-sm text-text-muted font-sans mt-1 ml-14">
                        {description}
                    </p>
                )}
            </div>
            {children}
        </div>
    );
}

function ReadOnlyField({
    label,
    value,
}: {
    label: string;
    value?: string | null;
}) {
    return (
        <div className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-text-muted uppercase tracking-wider font-sans px-1">
                {label}
            </span>
            <div className="text-sm font-medium text-text-main bg-bg-app/50 px-4 py-3 rounded-xl outline-1 -outline-offset-1 outline-border-line flex items-center min-h-[44px]">
                {value || (
                    <span className="text-text-muted italic font-normal">
                        —
                    </span>
                )}
            </div>
        </div>
    );
}

// ─── Página Principal ─────────────────────────────────────────────────────────

export default function Profile({ profile, legacyData }: Props) {
    const { props } = usePage<PageProps>();
    const role = props.auth?.user?.role;
    const isLocal = profile.source === "local";

    const Layout =
        role === "student" || role === "family" ? GamifiedLayout : MainLayout;

    const { data, setData, put, processing, errors, wasSuccessful } = useForm({
        name: profile.name,
        last_name_1: profile.last_name_1,
        last_name_2: profile.last_name_2,
        phone_number: profile.phone_number,
        birthdate: profile.birthdate ?? "",
        current_password: "",
        password: "",
        password_confirmation: "",
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        put("/profile");
    };

    return (
        <Layout>
            <Head title="Mi perfil" />

            <div className="max-w-4xl mx-auto pb-10 flex flex-col">
                <PageHeader
                    title="Mi perfil"
                    description="Gestiona tu información personal y credenciales de acceso al sistema"
                />

                <form onSubmit={handleSubmit} className="flex flex-col gap-8">
                    {/* ── Datos de la cuenta (Solo lectura) ── */}
                    <Section
                        icon={<Shield size={20} />}
                        title="Datos de la cuenta"
                        description="Información vinculada a tu acceso. Estos datos son administrados por el sistema."
                    >
                        <div className="flex flex-col gap-10">

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                            <ReadOnlyField
                                label="Correo electrónico"
                                value={profile.email}
                            />
                            <ReadOnlyField
                                label="Rol asignado"
                                value={profile.role}
                            />
                            <ReadOnlyField
                                label="Estado"
                                value={profile.status}
                            />
                            <ReadOnlyField
                                label="Origen de cuenta"
                                value={isLocal ? "Cuenta Local" : "Azure AD"}
                            />
                        </div>

                        {legacyData && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 border-t-1 border-border-line pt-8">
                                <ReadOnlyField
                                    label="Nombre"
                                    value={legacyData.name}
                                />
                                <ReadOnlyField
                                    label="Primer apellido"
                                    value={legacyData.last_name_1}
                                />
                                <ReadOnlyField
                                    label="Segundo apellido"
                                    value={legacyData.last_name_2}
                                />
                                <ReadOnlyField
                                    label="DNI / Documento"
                                    value={legacyData.dni}
                                />
                                <ReadOnlyField
                                    label="Fecha de nacimiento"
                                    value={legacyData.birthdate}
                                />
                                <ReadOnlyField
                                    label="Teléfono institucional"
                                    value={legacyData.phone_number}
                                />
                                <ReadOnlyField
                                    label="Dirección"
                                    value={legacyData.address}
                                />
                                <ReadOnlyField
                                    label="Código postal"
                                    value={legacyData.postal_code}
                                />
                            </div>
                            
                        )}
                                                </div>

                    </Section>

                    {isLocal && (
                        <Section
                            icon={<User size={20} />}
                            title="Información personal"
                        >
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                <TextInput
                                    label="Nombre"
                                    value={data.name}
                                    onChange={(e) =>
                                        setData("name", e.target.value)
                                    }
                                    required
                                />
                                <TextInput
                                    label="Primer apellido"
                                    value={data.last_name_1}
                                    onChange={(e) =>
                                        setData("last_name_1", e.target.value)
                                    }
                                />
                                <TextInput
                                    label="Segundo apellido"
                                    value={data.last_name_2}
                                    onChange={(e) =>
                                        setData("last_name_2", e.target.value)
                                    }
                                />
                                <TextInput
                                    label="Teléfono"
                                    value={data.phone_number}
                                    onChange={(e) =>
                                        setData("phone_number", e.target.value)
                                    }
                                    placeholder="Ej: 600 000 000"
                                />

                                {/* Fecha de nacimiento — editable para local y AD sin legacy birthdate */}
                                {profile.birthdateEditable && (
                                    <TextInput
                                        label="Fecha de nacimiento"
                                        type="date"
                                        value={data.birthdate}
                                        onChange={(e) =>
                                            setData("birthdate", e.target.value)
                                        }
                                        error={errors.birthdate}
                                        required
                                    />
                                )}

                                {/* AD con birthdate en sistema institucional: ya aparece en la sección legada */}
                                {!profile.birthdateEditable &&
                                    profile.birthdate && (
                                        <ReadOnlyField
                                            label="Fecha de nacimiento"
                                            value={new Date(
                                                profile.birthdate,
                                            ).toLocaleDateString("es-ES")}
                                        />
                                    )}
                            </div>
                            {errors.name && (
                                <p className="text-sm text-state-error font-sans px-1">
                                    {errors.name}
                                </p>
                            )}
                        </Section>
                    )}

                    {/* ── Cambio de contraseña (Solo local) ── */}
                    {isLocal && (
                        <Section
                            icon={<Lock size={20} />}
                            title="Seguridad"
                            description="Deja los campos en blanco si no deseas cambiar tu contraseña actual."
                        >
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                                <TextInput
                                    label="Contraseña actual"
                                    type="password"
                                    value={data.current_password}
                                    onChange={(e) =>
                                        setData(
                                            "current_password",
                                            e.target.value,
                                        )
                                    }
                                    placeholder="••••••••"
                                />
                                <TextInput
                                    label="Nueva contraseña"
                                    type="password"
                                    value={data.password}
                                    onChange={(e) =>
                                        setData("password", e.target.value)
                                    }
                                    placeholder="Mínimo 8 caracteres"
                                />
                                <TextInput
                                    label="Confirmar nueva"
                                    type="password"
                                    value={data.password_confirmation}
                                    onChange={(e) =>
                                        setData(
                                            "password_confirmation",
                                            e.target.value,
                                        )
                                    }
                                    placeholder="••••••••"
                                />
                            </div>

                            {errors.current_password && (
                                <p className="text-sm text-state-error font-sans px-1">
                                    {errors.current_password}
                                </p>
                            )}
                            {errors.password && (
                                <p className="text-sm text-state-error font-sans px-1">
                                    {errors.password}
                                </p>
                            )}
                        </Section>
                    )}

                    {/* ── Banner de éxito y Botón de guardado ── */}
                                        {isLocal && (
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-bg-card outline-1 -outline-offset-1 outline-border-line p-4 sm:px-8 rounded-2xl shadow-sm">
                        <div className="flex-1 w-full">
                            {wasSuccessful && (
                                <div className="flex items-center gap-2 text-state-success bg-state-success-subtle px-4 py-2 rounded-lg outline-1 -outline-offset-1 outline-state-success/30 w-fit">
                                    <BadgeCheck size={18} />
                                    <span className="text-sm font-bold font-sans">
                                        Perfil actualizado correctamente
                                    </span>
                                </div>
                            )}
                        </div>
                        <Button
                            type="submit"
                            disabled={processing}
                            className="w-full sm:w-auto px-8"
                        >
                            {processing ? "Guardando…" : "Guardar cambios"}
                        </Button>
                    </div>)}

                    {/* ── Datos del sistema legado (Azure AD, solo lectura) ── */}
                </form>
            </div>
        </Layout>
    );
}
