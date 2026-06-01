import { useState } from 'react';
import axios from 'axios';

interface Props {
    studentId: string;
    isOpen: boolean;
    onClose: () => void;
    onSuccess: (message: string) => void;
    onError: (message: string) => void;
}

const MODES = [
    {
        value: 'snapshot',
        label: 'Estado actual',
        description: 'Basado en el análisis más reciente de Ensō·Insight',
    },
    {
        value: 'comparative',
        label: 'Evolución reciente',
        description: 'Compara los dos últimos análisis para observar cambios',
    },
] as const;

const AUDIENCES = [
    {
        value: 'sop',
        label: 'Equipo SOP',
        description: 'Lenguaje técnico-psicopedagógico para orientación',
    },
    {
        value: 'teacher',
        label: 'Tutor/a',
        description: 'Accesible, centrado en la observación en aula',
    },
    {
        value: 'family',
        label: 'Familia',
        description: 'Muy claro y cercano, sin tecnicismos',
    },
] as const;

const TYPES = [
    {
        value: 'standard',
        label: 'Estándar',
        description: 'Basado en métricas cognitivas e insights de Ensō·Insight',
    },
    {
        value: 'advanced',
        label: 'Avanzado',
        description: 'Incluye el contexto de seguimiento SOP (procesado localmente)',
    },
] as const;

type Mode     = typeof MODES[number]['value'];
type Audience = typeof AUDIENCES[number]['value'];
type ReportType = typeof TYPES[number]['value'];

export function GenerateReportModal({
    studentId,
    isOpen,
    onClose,
    onSuccess,
    onError,
}: Props) {
    const [mode, setMode]       = useState<Mode>('snapshot');
    const [audience, setAudience] = useState<Audience>('sop');
    const [reportType, setReportType] = useState<ReportType>('standard');
    const [loading, setLoading] = useState(false);

    if (!isOpen) return null;

    const handleGenerate = async () => {
        setLoading(true);
        try {
            const { data } = await axios.post(`/api/students/${studentId}/reports`, {
                mode,
                audience,
                type: reportType,
            });

            const link = document.createElement('a');
            link.href = `/api/students/${studentId}/reports/${data.id}/download`;
            link.download = '';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            onSuccess('Informe generado y descargado correctamente.');
            onClose();
        } catch (err: unknown) {
            if (axios.isAxiosError(err) && err.response?.data?.message) {
                onError(err.response.data.message);
            } else {
                onError('Error al generar el informe.');
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
            onClick={onClose}
        >
            <div
                className="bg-bg-card rounded-xl outline-1 -outline-offset-1 outline-border-line w-full max-w-md mx-4 p-6 flex flex-col gap-5"
                onClick={e => e.stopPropagation()}
            >
                {/* Cabecera */}
                <div>
                    <h2 className="text-base font-semibold text-text-main font-sans">
                        Generar informe · Ensō·Report
                    </h2>
                    <p className="text-sm text-text-muted font-sans mt-1">
                        Selecciona el alcance y el destinatario del informe.
                    </p>
                </div>

                {/* Modo */}
                <div className="flex flex-col gap-2">
                    <span className="text-xs font-semibold text-text-muted uppercase tracking-wider font-sans">
                        Alcance
                    </span>
                    <div className="flex flex-col gap-2">
                        {MODES.map(m => (
                            <label
                                key={m.value}
                                className={`flex items-start gap-3 px-4 py-3 rounded-lg cursor-pointer outline-1 -outline-offset-1 transition-colors ${
                                    mode === m.value
                                        ? 'bg-brand-surface outline-brand-primary'
                                        : 'bg-bg-app outline-border-line hover:bg-bg-card'
                                }`}
                            >
                                <input
                                    type="radio"
                                    name="mode"
                                    value={m.value}
                                    checked={mode === m.value}
                                    onChange={() => setMode(m.value)}
                                    className="mt-0.5 accent-brand-primary"
                                />
                                <div>
                                    <p className="text-sm font-medium text-text-main font-sans">
                                        {m.label}
                                    </p>
                                    <p className="text-xs text-text-muted font-sans">
                                        {m.description}
                                    </p>
                                </div>
                            </label>
                        ))}
                    </div>
                </div>

                {/* Audiencia */}
                <div className="flex flex-col gap-2">
                    <span className="text-xs font-semibold text-text-muted uppercase tracking-wider font-sans">
                        Destinatario
                    </span>
                    <div className="flex flex-col gap-2">
                        {AUDIENCES.map(a => (
                            <label
                                key={a.value}
                                className={`flex items-start gap-3 px-4 py-3 rounded-lg cursor-pointer outline-1 -outline-offset-1 transition-colors ${
                                    audience === a.value
                                        ? 'bg-brand-surface outline-brand-primary'
                                        : 'bg-bg-app outline-border-line hover:bg-bg-card'
                                }`}
                            >
                                <input
                                    type="radio"
                                    name="audience"
                                    value={a.value}
                                    checked={audience === a.value}
                                    onChange={() => setAudience(a.value)}
                                    className="mt-0.5 accent-brand-primary"
                                />
                                <div>
                                    <p className="text-sm font-medium text-text-main font-sans">
                                        {a.label}
                                    </p>
                                    <p className="text-xs text-text-muted font-sans">
                                        {a.description}
                                    </p>
                                </div>
                            </label>
                        ))}
                    </div>
                </div>

                {/* Tipo de informe */}
                <div className="flex flex-col gap-2">
                    <span className="text-xs font-semibold text-text-muted uppercase tracking-wider font-sans">
                        Tipo de informe
                    </span>
                    <div className="flex flex-col gap-2">
                        {TYPES.map(t => (
                            <label
                                key={t.value}
                                className={`flex items-start gap-3 px-4 py-3 rounded-lg cursor-pointer outline-1 -outline-offset-1 transition-colors ${
                                    reportType === t.value
                                        ? 'bg-brand-surface outline-brand-primary'
                                        : 'bg-bg-app outline-border-line hover:bg-bg-card'
                                }`}
                            >
                                <input
                                    type="radio"
                                    name="type"
                                    value={t.value}
                                    checked={reportType === t.value}
                                    onChange={() => setReportType(t.value)}
                                    className="mt-0.5 accent-brand-primary"
                                />
                                <div>
                                    <p className="text-sm font-medium text-text-main font-sans">
                                        {t.label}
                                    </p>
                                    <p className="text-xs text-text-muted font-sans">
                                        {t.description}
                                    </p>
                                </div>
                            </label>
                        ))}
                    </div>
                </div>

                {/* Acciones */}
                <div className="flex gap-2 justify-end pt-1">
                    <button
                        onClick={onClose}
                        disabled={loading}
                        className="px-4 py-2 text-sm font-medium text-text-body bg-bg-app rounded-lg outline-1 -outline-offset-1 outline-border-line hover:bg-bg-card transition-colors disabled:opacity-50"
                    >
                        Cancelar
                    </button>
                    <button
                        onClick={handleGenerate}
                        disabled={loading}
                        className="px-4 py-2 text-sm font-medium bg-brand-primary text-white rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50"
                    >
                        {loading ? 'Generando...' : 'Generar y descargar'}
                    </button>
                </div>
            </div>
        </div>
    );
}
