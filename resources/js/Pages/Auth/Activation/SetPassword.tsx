import React from "react";
import { Head, useForm } from "@inertiajs/react";
import { Logo } from "@/Components/ui/Logo";
import { Button } from "@/Components/ui/Button";
import { TextInput } from "@/Components/ui/TextInput";

type SetPasswordProps = {
    token: string;
    email: string;
};

export default function SetPassword({ token, email }: SetPasswordProps) {
    const { data, setData, post, processing, errors } = useForm({
        password: "",
        password_confirmation: "",
    });

    const submit = (e) => {
        e.preventDefault();
        post(`/activate/${token}`);
    };

    return (
        <div className="relative min-h-screen w-full flex flex-col items-center justify-center bg-bg-app overflow-hidden font-sans">
            <Head title="Activar cuenta" />

            <div
                className="absolute inset-0 z-0 opacity-50"
                style={{
                    backgroundImage:
                        "radial-gradient(#e5e7eb 1px, transparent 1px)",
                    backgroundSize: "32px 32px",
                }}
            />
            <div className="absolute inset-0 z-0 bg-linear-to-t from-bg-app via-transparent to-transparent" />

            <div className="relative z-10 w-full max-w-md px-4">
                <div className="bg-bg-card rounded-2xl shadow-xl border border-border-line p-8 md:p-10 text-center">
                    <div className="flex justify-center mb-8 h-22">
                        <Logo className="text-brand-primary h-full w-auto" />
                    </div>

                    <h1 className="text-2xl font-semibold text-text-main mb-2 tracking-tight">
                        Crea tu contraseña
                    </h1>

                    <p className="text-text-body text-sm mb-8">
                        Estás activando la cuenta asociada a:
                        <br />
                        <span className="font-semibold">{email}</span>
                    </p>

                    <form
                        onSubmit={submit}
                        className="flex flex-col gap-4 mb-6"
                    >
                        <TextInput
                            label="Contraseña"
                            type="password"
                            value={data.password}
                            onChange={(e) =>
                                setData("password", e.target.value)
                            }
                            placeholder="••••••••"
                            required
                            error={errors.password}
                        />

                        <TextInput
                            label="Confirmar contraseña"
                            type="password"
                            value={data.password_confirmation}
                            onChange={(e) =>
                                setData("password_confirmation", e.target.value)
                            }
                            placeholder="••••••••"
                            required
                            error={errors.password_confirmation}
                        />

                        <Button
                            type="submit"
                            variant="primary"
                            className="w-full mt-2"
                            isLoading={processing}
                        >
                            Activar cuenta
                        </Button>
                    </form>
                </div>

                <div className="mt-8 text-center">
                    <p className="text-xs text-text-muted font-medium font-mono">
                        &copy; {new Date().getFullYear()} ENSO v1.0.0
                    </p>
                </div>
            </div>
        </div>
    );
}
