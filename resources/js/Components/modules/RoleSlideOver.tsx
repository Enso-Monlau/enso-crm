import React, { useState } from 'react';
import { SlideOver } from '../ui/SlideOver';
import { Tabs } from '../shared/Tabs';
import { TextInput } from '../ui/TextInput';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { AsyncSelect, AsyncOption } from '../shared/AsyncSelect';

// ─── Tipos ────────────────────────────────────────────────────────────────────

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

// ─── Componente ───────────────────────────────────────────────────────────────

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
        { label: 'Info',     value: 'info'        },
        { label: 'Permisos', value: 'permissions' },
    ];

    const removeSlug = (slugId: string) => {
        setDraft((prev) => ({
            ...prev,
            slugs: prev.slugs.filter((s) => s.id !== slugId),
        }));
    };

    const handleSlugSelect = (value: string, option?: AsyncOption) => {
        if (!value || !option) return;
        if (draft.slugs.some((s) => s.id === value)) return;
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
        <div className="px-4 py-3 bg-state-info-subtle rounded-lg text-sm text-state-info">
            Los roles del sistema no pueden modificarse.
        </div>
    );

    return (
        <SlideOver
            isOpen={isOpen}
            onClose={onClose}
            title={
                <div className="flex items-center gap-2">
                    <span>{draft.label}</span>
                    {draft.isSystem && (
                        <Badge label="Sistema" variant="gray" withDot={false} />
                    )}
                </div>
            }
            description={`Slug interno: ${draft.name}`}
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
                    <>
                        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
                        <Button onClick={handleSave}>Guardar cambios</Button>
                    </>
                ) : (
                    <Button variant="ghost" onClick={onClose}>Cerrar</Button>
                )
            }
        >
            {/* ── Tab Info ── */}
            {activeTab === 'info' && (
                <div className="flex flex-col gap-5">
                    {draft.isSystem && systemBanner}
                    <TextInput
                        label="Nombre visible"
                        value={draft.label}
                        onChange={(e) => setDraft({ ...draft, label: e.target.value })}
                        disabled={draft.isSystem}
                    />
                    <TextInput
                        label="Slug interno"
                        value={draft.name}
                        disabled
                        className="opacity-60"
                    />
                </div>
            )}

            {/* ── Tab Permisos ── */}
            {activeTab === 'permissions' && (
                <div className="flex flex-col gap-5">
                    {draft.isSystem && systemBanner}

                    {/* Buscador asíncrono de slugs — solo roles no-sistema */}
                    {!draft.isSystem && (
                        <AsyncSelect
                            label="Añadir permiso"
                            placeholder="Buscar slug por nombre..."
                            loadOptions={loadSlugs}
                            value=""
                            onChange={handleSlugSelect}
                        />
                    )}

                    {/* Slugs asignados */}
                    <div className="flex flex-col gap-2">
                        <p className="text-xs font-semibold text-text-muted uppercase tracking-wider">
                            Permisos asignados ({draft.slugs.length})
                        </p>
                        <div className="flex flex-col gap-1.5 max-h-96 overflow-y-auto">
                            {draft.slugs.length > 0 ? (
                                draft.slugs.map((slug) => (
                                    <div
                                        key={slug.id}
                                        className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-bg-card outline -outline-offset-1 outline-border-line"
                                    >
                                        <div className="flex flex-col min-w-0">
                                            <span className="text-sm font-mono text-text-main truncate">
                                                {slug.name}
                                            </span>
                                            {slug.description && (
                                                <span className="text-xs text-text-muted truncate">
                                                    {slug.description}
                                                </span>
                                            )}
                                        </div>
                                        {!draft.isSystem && (
                                            <button
                                                type="button"
                                                onClick={() => removeSlug(slug.id)}
                                                className="text-xs text-text-muted hover:text-state-error transition-colors px-2 py-1 shrink-0"
                                            >
                                                Quitar
                                            </button>
                                        )}
                                    </div>
                                ))
                            ) : (
                                <p className="text-sm text-text-muted italic">
                                    Sin permisos asignados
                                </p>
                            )}
                        </div>
                    </div>

                </div>
            )}

        </SlideOver>
    );
};