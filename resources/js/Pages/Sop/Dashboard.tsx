import React, { useState } from 'react';
import { router, Head } from '@inertiajs/react';
import { CalendarPlus, BookOpen, Users, MessageCircleHeart, MessageSquare, GraduationCap, Share2, AlertTriangle, MessageCircle, Calendar, Layers, Check, X } from 'lucide-react';
import { toast } from '@/lib/toast';
import MainLayout from '@/Layouts/MainLayout';
import { PageHeader } from '@/Components/shared/PageHeader';
import { DashboardQuickActions } from '@/Components/modules/DashboardQuickActions';
import { QuickActionButton } from '@/Components/shared/QuickActionButton';
import { SopActiveCasesPanel, SopActiveCase } from '@/Components/modules/SopActiveCasesPanel';
import { PendingCollectionsPanel, PendingStudent } from '@/Components/modules/PendingCollectionsPanel';
import { Badge } from '@/Components/ui/Badge';

type DashView = 'chats' | 'alumnos' | 'derivaciones';

interface Referral {
    id: string;
    senderName: string;
    senderRole: 'teacher' | 'family';
    studentName: string;
    studentId: string;
    type: 'chat' | 'appointment' | 'general';
    urgency: 'normal' | 'high';
    reason: string;
    createdAt: string;
}

interface Props {
    activeCases: SopActiveCase[];
    pendingStudents: PendingStudent[];
    pendingReferrals: Referral[];
}

const typeIcon = (type: Referral['type']) => {
    if (type === 'chat')        return <MessageCircle size={14} className="shrink-0" />;
    if (type === 'appointment') return <Calendar size={14} className="shrink-0" />;
    return <Layers size={14} className="shrink-0" />;
};

const typeLabel = (type: Referral['type']) =>
    type === 'chat' ? 'Chat' : type === 'appointment' ? 'Cita' : 'General';

export default function SopDashboard({ activeCases, pendingStudents, pendingReferrals }: Props) {
    const [view, setView] = useState<DashView>('chats');

    return (
        <MainLayout>
            <Head title="Panel de Orientación" />

            <div className="max-w-7xl mx-auto pb-10 flex flex-col">
                <PageHeader
                    title="Panel SOP"
                    description="Seguimiento y orientación del alumnado"
                />

                <div className="flex flex-col gap-8">

                    <div className="flex flex-col lg:flex-row gap-8 items-start">

                        <div className="flex-1 min-w-0 w-full flex flex-col gap-4">

                            {/* Selector de vista */}
                            <div className="flex gap-1 p-1 bg-bg-app rounded-xl border border-border-line w-fit">
                                <button
                                    onClick={() => setView('chats')}
                                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold font-sans transition-colors ${
                                        view === 'chats'
                                            ? 'bg-bg-card text-text-main shadow-sm'
                                            : 'text-text-muted hover:text-text-main'
                                    }`}
                                >
                                    <MessageSquare size={16} />
                                    Chats pendientes
                                </button>
                                <button
                                    onClick={() => setView('alumnos')}
                                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold font-sans transition-colors ${
                                        view === 'alumnos'
                                            ? 'bg-bg-card text-text-main shadow-sm'
                                            : 'text-text-muted hover:text-text-main'
                                    }`}
                                >
                                    <GraduationCap size={16} />
                                    Mis alumnos
                                </button>
                                <button
                                    onClick={() => setView('derivaciones')}
                                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold font-sans transition-colors ${
                                        view === 'derivaciones'
                                            ? 'bg-bg-card text-text-main shadow-sm'
                                            : 'text-text-muted hover:text-text-main'
                                    }`}
                                >
                                    <Share2 size={16} />
                                    Derivaciones
                                    {pendingReferrals.length > 0 && (
                                        <span className="ml-1 px-1.5 py-0.5 rounded-full bg-state-error text-white text-[10px] font-bold leading-none">
                                            {pendingReferrals.length}
                                        </span>
                                    )}
                                </button>
                            </div>

                            {view === 'chats' && (
                                <SopActiveCasesPanel
                                    cases={activeCases}
                                    viewAllHref="/sop/chat"
                                />
                            )}
                            {view === 'alumnos' && (
                                <PendingCollectionsPanel
                                    students={pendingStudents}
                                    viewAllHref="/sop/cases/students"
                                />
                            )}
                            {view === 'derivaciones' && (
                                <div className="flex flex-col gap-3">
                                    {pendingReferrals.length === 0 ? (
                                        <div className="bg-bg-card rounded-2xl p-10 outline-1 -outline-offset-1 outline-border-line flex flex-col items-center gap-3 text-center">
                                            <Share2 size={32} className="text-text-muted opacity-40" />
                                            <p className="text-sm text-text-muted font-sans italic">No hay derivaciones pendientes</p>
                                        </div>
                                    ) : (
                                        <div className="bg-bg-card rounded-2xl outline-1 -outline-offset-1 outline-border-line overflow-hidden">
                                            <table className="w-full text-sm">
                                                <thead>
                                                    <tr className="border-b border-border-line">
                                                        <th className="text-left px-4 py-3 text-xs font-bold text-text-muted uppercase tracking-wider font-sans">Alumno</th>
                                                        <th className="text-left px-4 py-3 text-xs font-bold text-text-muted uppercase tracking-wider font-sans">Remitente</th>
                                                        <th className="text-left px-4 py-3 text-xs font-bold text-text-muted uppercase tracking-wider font-sans hidden sm:table-cell">Tipo</th>
                                                        <th className="px-4 py-3 text-xs font-bold text-text-muted uppercase tracking-wider font-sans w-24 text-right">Acciones</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-border-line">
                                                    {pendingReferrals.slice(0, 5).map(ref => (
                                                        <tr key={ref.id} className={`hover:bg-bg-app transition-colors ${ref.urgency === 'high' ? 'bg-state-error-subtle/20' : ''}`}>
                                                            <td className="px-4 py-3">
                                                                <div className="flex items-center gap-2">
                                                                    {ref.urgency === 'high' && <AlertTriangle size={13} className="text-state-error shrink-0" />}
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => router.get(`/sop/students/${ref.studentId}/report`)}
                                                                        className="font-semibold text-text-main font-sans hover:text-brand-primary transition-colors text-left"
                                                                    >
                                                                        {ref.studentName}
                                                                    </button>
                                                                </div>
                                                            </td>
                                                            <td className="px-4 py-3">
                                                                <div className="flex items-center gap-1.5">
                                                                    <Badge
                                                                        label={ref.senderRole === 'family' ? 'Familia' : 'Docente'}
                                                                        variant={ref.senderRole === 'family' ? 'yellow' : 'blue'}
                                                                        withDot={false}
                                                                    />
                                                                    <span className="text-xs text-text-muted font-sans truncate">{ref.senderName}</span>
                                                                </div>
                                                            </td>
                                                            <td className="px-4 py-3 hidden sm:table-cell">
                                                                <Badge label={typeLabel(ref.type)} variant="gray" />
                                                            </td>
                                                            <td className="px-4 py-3">
                                                                <div className="flex items-center justify-end gap-1">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => router.post(`/sop/referrals/${ref.id}/resolve`, {}, { onSuccess: () => toast.success('Derivación resuelta') })}
                                                                        className="p-1.5 rounded-lg text-state-success hover:bg-state-success-subtle transition-colors"
                                                                        title="Resolver"
                                                                    >
                                                                        <Check size={15} />
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => router.post(`/sop/referrals/${ref.id}/dismiss`, {}, { onSuccess: () => toast.info('Derivación desestimada') })}
                                                                        className="p-1.5 rounded-lg text-text-muted hover:text-state-error hover:bg-state-error-subtle transition-colors"
                                                                        title="Desestimar"
                                                                    >
                                                                        <X size={15} />
                                                                    </button>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>

                                            <div className="px-4 py-3 border-t border-border-line flex items-center justify-between">
                                                <span className="text-xs text-text-muted font-sans">
                                                    {pendingReferrals.length} derivación{pendingReferrals.length !== 1 ? 'es' : ''} pendiente{pendingReferrals.length !== 1 ? 's' : ''}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => router.get('/sop/cases/referrals')}
                                                    className="text-xs font-semibold text-brand-primary font-sans hover:underline"
                                                >
                                                    Ver historial completo →
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        <div className="w-full lg:w-80 shrink-0">
                            <DashboardQuickActions title="Acciones rápidas">
                                <QuickActionButton
                                    title="Chat de orientación"
                                    icon={<MessageCircleHeart size={20} />}
                                    theme="brand"
                                    onClick={() => router.get('/sop/chat')}
                                />
                                <QuickActionButton
                                    title="Ver alumnado"
                                    icon={<Users size={20} />}
                                    theme="success"
                                    onClick={() => router.get('/sop/cases/students')}
                                />
                                <QuickActionButton
                                    title="Agendar cita"
                                    icon={<CalendarPlus size={20} />}
                                    theme="warning"
                                    onClick={() => router.get('/sop/calendar')}
                                />
                                <QuickActionButton
                                    title="Ver grupos"
                                    icon={<Users size={20} />}
                                    theme="brand"
                                    onClick={() => router.get('/sop/cases/groups')}
                                />
                                <QuickActionButton
                                    title="Colecciones"
                                    icon={<BookOpen size={20} />}
                                    theme="warning"
                                    onClick={() => router.get('/sop/collections')}
                                />
                            </DashboardQuickActions>
                        </div>

                    </div>

                </div>
            </div>
        </MainLayout>
    );
}
