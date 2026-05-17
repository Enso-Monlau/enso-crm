import React from 'react';
import { Head, Link } from '@inertiajs/react';
import { Logo } from '@/Components/ui/Logo';
import { Button } from '@/Components/ui/Button';

export default function Error() {
  return (
    <div className="relative min-h-screen w-full flex flex-col items-center justify-center bg-bg-app overflow-hidden font-sans">
      <Head title="Error de activación" />

      {/* Fondo con patrón */}
      <div
        className="absolute inset-0 z-0 opacity-50"
        style={{
          backgroundImage: "radial-gradient(#e5e7eb 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      />
      <div className="absolute inset-0 z-0 bg-linear-to-t from-bg-app via-transparent to-transparent" />

      <div className="relative z-10 w-full max-w-md px-4">
        <div className="bg-bg-card rounded-2xl shadow-xl border border-border-line p-8 md:p-10 text-center">

          <div className="flex justify-center mb-8 h-22">
            <Logo className="text-brand-primary h-full w-auto" />
          </div>

          <h1 className="text-2xl font-semibold text-red-600 mb-2 tracking-tight">
            Enlace no válido o expirado
          </h1>

          <p className="text-text-body text-sm mb-8">
            El enlace de activación puede haber expirado o ya fue utilizado.
          </p>

          <Link href="/login">
            <Button variant="secondary" className="w-full">
              Volver al login
            </Button>
          </Link>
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
