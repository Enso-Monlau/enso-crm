import React from 'react';
import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Compass, Home } from 'lucide-react';
import { Logo } from '@/Components/ui/Logo';

export default function NotFound() {
    return (
        <div className="min-h-screen bg-bg-app flex flex-col items-center justify-center p-6">
            <Head title="Página no encontrada" />
            
            <div className="max-w-md w-full bg-bg-card p-10 rounded-4xl outline-1 -outline-offset-1 outline-border-line flex flex-col items-center text-center shadow-sm gap-8">
                
                {/* Icono animado */}
                <div className="relative">
                    <div className="absolute inset-0 rounded-full bg-brand-surface animate-ping opacity-60 duration-1000 pointer-events-none"></div>
                    <div className="w-24 h-24 rounded-full bg-brand-surface flex items-center justify-center relative z-10">
                        <Logo className="text-brand-primary w-12" />
                    </div>
                </div>

                {/* Textos */}
                <div className="flex flex-col gap-3 items-center">
                    <span className="text-xs font-bold text-brand-primary uppercase tracking-wider font-sans bg-brand-surface px-3 py-1 rounded-full">
                        Error 404
                    </span>
                    <h1 className="text-2xl font-bold text-text-main font-sans">
                        Te has desviado del camino
                    </h1>
                    <p className="text-sm text-text-body font-sans leading-relaxed">
                        No hemos podido encontrar la página que buscas. Es posible que haya sido eliminada, movida o que la dirección sea incorrecta.
                    </p>
                </div>

                <Link 
                    href="/" 
                    className="flex items-center gap-2 px-6 py-3 bg-brand-primary text-white rounded-xl text-sm font-semibold font-sans hover:bg-brand-primary/90 transition-all focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary w-full sm:w-auto justify-center"
                >
                    <ArrowLeft size={18} />
                    Volver al inicio
                </Link>
            </div>
        </div>
    );
}