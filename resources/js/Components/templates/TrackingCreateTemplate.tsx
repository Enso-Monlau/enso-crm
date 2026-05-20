import { useRef } from 'react';
import { router, useForm, Head } from '@inertiajs/react';
import { ArrowLeft, FileText, Paperclip, X, Lock, LockOpen } from 'lucide-react';
import MainLayout from '@/Layouts/MainLayout';
import { TextArea } from '@/Components/ui/TextArea';
import { Button } from '@/Components/ui/Button';

// ─── Tipos ────────────────────────────────────────────────────────────────────

export interface TrackingCreateTemplateProps {
    student: { id: string; name: string };
    baseUrl: string;
}

// ─── Template ─────────────────────────────────────────────────────────────────

export default function TrackingCreateTemplate({ student, baseUrl }: TrackingCreateTemplateProps) {
    const today = new Date().toLocaleDateString('es-ES', {
        day: '2-digit', month: '2-digit', year: 'numeric',
    });

    const fileRef = useRef<HTMLInputElement>(null);

    const { data, setData, post, processing, errors } = useForm<{
        notes: string;
        file: File | null;
        is_private: boolean;
    }>({
        notes: '',
        file: null,
        is_private: true,
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        post(`${baseUrl}/trackings`, { forceFormData: true });
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setData('file', e.target.files?.[0] ?? null);
    };

    const clearFile = () => {
        setData('file', null);
        if (fileRef.current) fileRef.current.value = '';
    };

    return (
        <MainLayout>
            <Head title="Nuevo seguimiento" />

            <div className="max-w-2xl mx-auto flex flex-col gap-8 p-6">

                {/* Header */}
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => router.get(baseUrl)}
                        className="w-9 h-9 rounded-lg border border-border-line bg-bg-card flex items-center justify-center text-text-muted hover:text-text-main hover:border-text-muted transition-colors"
                    >
                        <ArrowLeft size={16} />
                    </button>
                    <div className="flex flex-col gap-0.5">
                        <h1 className="text-xl font-bold text-text-main font-sans">Nuevo seguimiento</h1>
                        <p className="text-sm text-text-muted font-sans">Registra una nueva entrada de seguimiento para el alumno</p>
                    </div>
                </div>

                {/* Formulario */}
                <form onSubmit={handleSubmit} className="flex flex-col gap-6">

                    <div className="bg-bg-card rounded-xl border border-border-line p-6 flex flex-col gap-5">
                        <div className="flex items-center gap-2 pb-3 border-b border-border-line">
                            <FileText size={16} className="text-brand-primary" />
                            <span className="text-sm font-semibold text-text-main">Información del seguimiento</span>
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <span className="text-sm font-medium text-text-body font-sans">Fecha</span>
                            <div className="px-3 py-2.5 bg-bg-app rounded-md outline-1 -outline-offset-1 outline-border-line text-sm text-text-muted font-sans">
                                {today}
                            </div>
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <span className="text-sm font-medium text-text-body font-sans">Alumno</span>
                            <div className="px-3 py-2.5 bg-bg-app rounded-md outline-1 -outline-offset-1 outline-border-line text-sm text-text-muted font-sans truncate">
                                {student.name}
                            </div>
                        </div>

                        <TextArea
                            label="Observaciones"
                            rows={6}
                            value={data.notes}
                            onChange={e => setData('notes', e.target.value)}
                            placeholder="Escribe las observaciones del seguimiento..."
                            required
                            error={errors.notes}
                        />

                        {/* Toggle de visibilidad */}
                        <div className="flex flex-col gap-2">
                            <span className="text-sm font-medium text-text-body font-sans">Visibilidad</span>
                            <button
                                type="button"
                                onClick={() => setData('is_private', !data.is_private)}
                                className={`self-start flex items-center gap-2.5 px-3 py-2 rounded-lg border transition-all duration-200 ${
                                    data.is_private
                                        ? 'border-border-line bg-bg-app text-text-muted hover:border-text-muted'
                                        : 'border-brand-primary bg-brand-surface text-brand-primary'
                                }`}
                            >
                                <span className={`transition-transform duration-300 ${data.is_private ? 'rotate-0' : 'rotate-12'}`}>
                                    {data.is_private
                                        ? <Lock size={15} />
                                        : <LockOpen size={15} />
                                    }
                                </span>
                                <span className="text-sm font-medium font-sans leading-none">
                                    {data.is_private ? 'Privado' : 'Visible para el equipo'}
                                </span>
                            </button>
                            <p className="text-xs text-text-muted font-sans">
                                {data.is_private
                                    ? 'Solo tú podrás ver este seguimiento.'
                                    : 'Todo el equipo con acceso a este alumno podrá verlo.'
                                }
                            </p>
                        </div>

                        <div className="flex flex-col gap-2">
                            <span className="text-sm font-medium text-text-body font-sans">Adjuntar PDF</span>

                            {data.file ? (
                                <div className="flex items-center gap-3 px-4 py-3 bg-bg-card rounded-lg outline-1 -outline-offset-1 outline-border-line">
                                    <span className="text-lg shrink-0">📄</span>
                                    <span className="flex-1 min-w-0 text-sm font-medium text-text-main truncate">
                                        {data.file.name}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={clearFile}
                                        className="text-text-muted hover:text-state-error transition-colors p-1 rounded shrink-0"
                                    >
                                        <X size={15} />
                                    </button>
                                </div>
                            ) : (
                                <label className="flex items-center gap-3 px-4 py-3 bg-bg-app rounded-lg outline-1 -outline-offset-1 outline-dashed outline-border-line cursor-pointer hover:bg-bg-card hover:outline-brand-primary transition-colors">
                                    <Paperclip size={16} className="text-text-muted shrink-0" />
                                    <span className="text-sm text-text-muted font-sans">
                                        Seleccionar PDF (máx. 10 MB)
                                    </span>
                                    <input
                                        ref={fileRef}
                                        type="file"
                                        accept="application/pdf"
                                        className="hidden"
                                        onChange={handleFileChange}
                                    />
                                </label>
                            )}

                            {errors.file && (
                                <span className="text-xs text-state-error font-sans">{errors.file}</span>
                            )}
                        </div>
                    </div>

                    <div className="flex justify-end gap-3">
                        <Button variant="ghost" type="button" onClick={() => router.get(baseUrl)}>
                            Cancelar
                        </Button>
                        <Button
                            type="submit"
                            isLoading={processing}
                            disabled={!data.notes.trim() || processing}
                        >
                            Guardar seguimiento
                        </Button>
                    </div>

                </form>
            </div>
        </MainLayout>
    );
}
