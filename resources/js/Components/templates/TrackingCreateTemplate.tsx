import { router, useForm, Head } from '@inertiajs/react';
import { FileText } from 'lucide-react';
import MainLayout from '@/Layouts/MainLayout';
import { TextArea } from '@/Components/ui/TextArea';
import { Button } from '@/Components/ui/Button';
import { BackButton } from '@/Components/ui/BackButton';
import { VisibilityToggle } from '@/Components/shared/VisibilityToggle';
import { FileUploader } from '@/Components/shared/FileUploader';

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

    return (
        <MainLayout>
            <Head title="Nuevo seguimiento" />

            <div className="max-w-2xl mx-auto flex flex-col gap-8 p-6">

                {/* Header */}
                <div className="flex items-center gap-4">
                    <BackButton onClick={() => router.get(baseUrl)} />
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
                            <VisibilityToggle
                                value={data.is_private}
                                onChange={(v) => setData('is_private', v)}
                            />
                            <p className="text-xs text-text-muted font-sans">
                                {data.is_private
                                    ? 'Solo tú podrás ver este seguimiento.'
                                    : 'Todo el equipo con acceso a este alumno podrá verlo.'
                                }
                            </p>
                        </div>

                        <FileUploader
                            file={data.file}
                            onFileChange={(f) => setData('file', f)}
                            error={errors.file}
                        />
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
