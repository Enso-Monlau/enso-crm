import React, { useState } from 'react';
import { SlideOver } from '../ui/SlideOver';
import { Tabs } from '../shared/Tabs';
import { TextInput } from '../ui/TextInput';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { AsyncSelect, AsyncOption } from '../shared/AsyncSelect';
import { Lock, Key, X } from 'lucide-react';

type RoleTab = 'info' | 'permissions';

export interface RoleSlideOverData {
    id: string;
    name: string;       // slug interno — no editable
    label: string;      // nombre legible — editable
    slugs: { id: string; name: string; description?: string }[];
    isSystem: boolean;
}

interface RoleSlideOverProps {
    isOpen: boolean;
    onClose: () => void;
    role: RoleSlideOverData;
    /** Búsqueda asíncrona de slugs disponibles */
    loadSlugs: (query: string) => Promise<AsyncOption[]>;
    onSave: (data: RoleSlideOverData) => void;
}

export const RoleSlideOver: React.FC<RoleSlideOverProps> = ({
    isOpen,
    onClose,
    role,
    loadSlugs,
    onSave,
}) => {
    const [activeTab, setActiveTab] = useState<RoleTab>('info');
    const [draft, setDraft]         = useState<RoleSlideOverData>(role);

    React.useEffect(() => {
        setDraft(role);
        setActiveTab('info');
    }, [role.id, isOpen]);

    const tabs = [
        { label: 'Información general', value: 'info' },
        { label: 'Permisos del sistema', value: 'permissions' },
    ];

    const removeSlug = (slugId: string) => {
        setDraft((prev) => ({
            ...prev,
            slugs: prev.slugs.filter((s) => s.id !== slugId),
        }));
    };

    const handleSlugSelect = (value: string, option?: AsyncOption) => {
        if (!value || !option || draft.slugs.some((s) => s.id === value)) return;
        setDraft((prev) => ({
            ...prev,
            slugs: [...prev.slugs, {
                id: value,
                name: option.label,
                description: (option.meta?.description as string) ?? undefined,
            }],
        }));
    };

    const handleSave = () => {
        onSave(draft);
        onClose();
    };

    const systemBanner = (
        <div className="flex items-start gap-3 px-5 py-4 bg-state-info-subtle rounded-xl outline-1 -outline-offset-1 outline-state-info/30 mb-2">
            <Lock size={20} className="text-state-info shrink-0 mt-0.5" />
            <div className="flex flex-col gap-1">
                <p className="text-sm font-bold text-state-info font-sans">Rol protegido del sistema</p>
                <p className="text-sm text-state-info/80 font-sans leading-relaxed">
                    Este es un rol central para el funcionamiento de la plataforma. Su configuración interna y permisos no pueden ser alterados.
                </p>
            </div>
        </div>
    );

    return (
        <SlideOver
            isOpen={isOpen}
            onClose={onClose}
            title={
                <div className="flex items-center gap-3">
                    <span className="font-bold tracking-tight">{draft.label}</span>
                    {draft.isSystem && <Badge label="Sistema" variant="gray" withDot={false} />}
                </div>
            }
            width="lg"
            headerTabs={
                <Tabs
                    options={tabs}
                    value={activeTab}
                    onChange={(v) => setActiveTab(v as RoleTab)}
                />
            }
            footer={
                !draft.isSystem ? (
                    <div className="flex justify-between w-full">
                        <div />
                        <div className="flex gap-3">
                            <Button variant="ghost" onClick={onClose}>Cancelar</Button>
                            <Button onClick={handleSave}>Guardar configuración</Button>
                        </div>
                    </div>
                ) : (
                    <Button variant="secondary" onClick={onClose} className="w-full">Cerrar visualización</Button>
                )
            }
        >
            {/* ── Tab Info ── */}
            {activeTab === 'info' && (
                <div className="flex flex-col gap-6">
                    {draft.isSystem && systemBanner}
                    
                    <div className="flex flex-col gap-5 p-5 bg-bg-app/30 rounded-2xl outline-1 -outline-offset-1 outline-border-line">
                        <TextInput
                            label="Nombre visible"
                            value={draft.label}
                            onChange={(e) => setDraft({ ...draft, label: e.target.value })}
                            disabled={draft.isSystem}
                        />
                        
                        <div className="flex flex-col gap-1.5">
                            <span className="text-sm font-bold text-text-main font-sans">Slug interno (Identificador)</span>
                            <div className="px-4 py-3 bg-bg-app rounded-xl outline-1 -outline-offset-1 outline-border-line opacity-70">
                                <span className="text-sm font-mono text-text-main">{draft.name}</span>
                            </div>
                            <span className="text-xs text-text-muted font-sans ml-1">Utilizado en el código fuente para validaciones (ej: @can('edit-users')). No modificable.</span>
                        </div>
                    </div>
                </div>
            )}

            {/* ── Tab Permisos ── */}
            {activeTab === 'permissions' && (
                <div className="flex flex-col gap-6">
                    {draft.isSystem && systemBanner}

                    <div className="flex flex-col gap-5 p-5 bg-bg-app/30 rounded-2xl outline-1 -outline-offset-1 outline-border-line">
                        <div className="flex flex-col gap-1">
                            <span className="text-sm font-bold text-text-main font-sans flex items-center gap-2">
                                <Key size={16} className="text-brand-primary" /> Permisos asignados ({draft.slugs.length})
                            </span>
                            <span className="text-xs text-text-muted font-sans">
                                Define las acciones exactas que los usuarios con este rol pueden realizar.
                            </span>
                        </div>

                        {!draft.isSystem && (
                            <div className="z-10 relative">
                                <AsyncSelect
                                    label=""
                                    placeholder="Buscar y añadir permiso por nombre..."
                                    loadOptions={loadSlugs}
                                    value=""
                                    onChange={handleSlugSelect}
                                />
                            </div>
                        )}

                        <div className="flex flex-col gap-2 max-h-96 overflow-y-auto pr-1">
                            {draft.slugs.length > 0 ? (
                                draft.slugs.map((slug) => (
                                    <div
                                        key={slug.id}
                                        className="flex items-center justify-between px-4 py-3 rounded-xl bg-bg-card outline-1 -outline-offset-1 outline-border-line shadow-sm"
                                    >
                                        <div className="flex flex-col min-w-0">
                                            <span className="text-sm font-mono font-bold text-text-main truncate">
                                                {slug.name}
                                            </span>
                                            {slug.description && (
                                                <span className="text-xs text-text-muted font-sans truncate mt-0.5">
                                                    {slug.description}
                                                </span>
                                            )}
                                        </div>
                                        {!draft.isSystem && (
                                            <button
                                                type="button"
                                                onClick={() => removeSlug(slug.id)}
                                                className="text-text-muted hover:text-state-error hover:bg-state-error-subtle transition-colors p-2 rounded-lg shrink-0"
                                                title="Eliminar permiso"
                                            >
                                                <X size={16} />
                                            </button>
                                        )}
                                    </div>
                                ))
                            ) : (
                                <div className="py-6 flex flex-col items-center justify-center bg-bg-card rounded-xl outline-1 -outline-offset-1 outline-border-line border-dashed">
                                    <p className="text-sm text-text-muted italic font-sans">
                                        Sin permisos asignados
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </SlideOver>
    );
};