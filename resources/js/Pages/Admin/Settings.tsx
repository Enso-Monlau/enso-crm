import React, { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import MainLayout from '@/Layouts/MainLayout';
import { PageHeader } from '@/Components/shared/PageHeader';
import { Tabs } from '@/Components/shared/Tabs';
import { Button } from '@/Components/ui/Button';
import { TextInput } from '@/Components/ui/TextInput';
import { Badge } from '@/Components/ui/Badge';
import { Head } from '@inertiajs/react';

export interface TagData {
    id: string;
    name: string;
    color: string; 
}

interface Props {
    tags: TagData[];
}

type SettingsTab = 'tags';

const TagsPanel: React.FC<{ tags: TagData[] }> = ({ tags: initialTags }) => {
    const [tags, setTags]           = useState<TagData[]>(initialTags);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [isCreating, setIsCreating] = useState(false);
    const [draftName, setDraftName] = useState('');
    const [draftColor, setDraftColor] = useState('#5d44a6');

    const resetForm = () => {
        setEditingId(null);
        setIsCreating(false);
        setDraftName('');
        setDraftColor('#5d44a6');
    };

    const handleStartEdit = (tag: TagData) => {
        setIsCreating(false);
        setEditingId(tag.id);
        setDraftName(tag.name);
        setDraftColor(tag.color);
    };

    const handleSaveEdit = () => {
        if (!draftName.trim()) return;
        setTags((prev) =>
            prev.map((t) =>
                t.id === editingId
                    ? { ...t, name: draftName.trim(), color: draftColor }
                    : t
            )
        );
        // TODO: PATCH /admin/tags/:id
        resetForm();
    };

    const handleCreate = () => {
        if (!draftName.trim()) return;
        const newTag: TagData = {
            id: `temp-${Date.now()}`,
            name: draftName.trim(),
            color: draftColor,
        };
        setTags((prev) => [...prev, newTag]);
        // TODO: POST /admin/tags
        resetForm();
    };

    const handleDelete = (id: string) => {
        setTags((prev) => prev.filter((t) => t.id !== id));
        // TODO: DELETE /admin/tags/:id
    };

    return (
        <div className="flex flex-col gap-6 max-w-2xl">
            <Head title="Settings" />
        

            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-base font-bold text-text-main font-sans">Etiquetas</h2>
                    <p className="text-sm text-text-muted font-sans mt-0.5">
                        Crea y gestiona las etiquetas que puedes asignar a studentos, colecciones y otros elementos.
                    </p>
                </div>
                {!isCreating && (
                    <Button
                        icon={<Plus size={16} />}
                        iconPosition="left"
                        onClick={() => { resetForm(); setIsCreating(true); }}
                    >
                        Nueva etiqueta
                    </Button>
                )}
            </div>

            {/* Formulario de creación */}
            {isCreating && (
                <div className="flex flex-col gap-4 p-5 bg-bg-card rounded-lg border border-brand-primary">
                    <div className="flex gap-4 items-end">
                        <div className="flex-1">
                            <TextInput
                                label="Nombre"
                                placeholder="Ej: NESE, NEE, Dislexia..."
                                value={draftName}
                                onChange={(e) => setDraftName(e.target.value)}
                                autoFocus
                            />
                        </div>
                        <div className="flex flex-col gap-1.5 shrink-0">
                            <label className="text-sm font-medium text-text-body font-sans">Color</label>
                            <input
                                type="color"
                                value={draftColor}
                                onChange={(e) => setDraftColor(e.target.value)}
                                className="w-10 h-10 rounded-lg cursor-pointer border border-border-line bg-bg-card p-0.5"
                            />
                        </div>
                    </div>
                    {/* Preview */}
                    {draftName && (
                        <div className="flex items-center gap-2">
                            <span className="text-xs text-text-muted">Preview:</span>
                            <span
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium"
                                style={{ backgroundColor: `${draftColor}20`, color: draftColor, outline: `1px solid ${draftColor}30` }}
                            >
                                {draftName}
                            </span>
                        </div>
                    )}
                    <div className="flex justify-end gap-2">
                        <Button variant="ghost" onClick={resetForm}>Cancelar</Button>
                        <Button onClick={handleCreate} disabled={!draftName.trim()}>Crear etiqueta</Button>
                    </div>
                </div>
            )}

            {/* Lista de tags */}
            <div className="flex flex-col gap-2">
                {tags.map((tag) => (
                    <div
                        key={tag.id}
                        className="flex items-center justify-between px-4 py-3 bg-bg-card rounded-lg border border-border-line"
                    >
                        {editingId === tag.id ? (
                            <div className="flex-1 flex gap-4 items-end">
                                <div className="flex-1">
                                    <TextInput
                                        value={draftName}
                                        onChange={(e) => setDraftName(e.target.value)}
                                        autoFocus
                                    />
                                </div>
                                <input
                                    type="color"
                                    value={draftColor}
                                    onChange={(e) => setDraftColor(e.target.value)}
                                    className="w-10 h-10 rounded-lg cursor-pointer border border-border-line bg-bg-card p-0.5 shrink-0"
                                />
                                <div className="flex gap-2 shrink-0">
                                    <Button variant="ghost" onClick={resetForm}>Cancelar</Button>
                                    <Button onClick={handleSaveEdit} disabled={!draftName.trim()}>Guardar</Button>
                                </div>
                            </div>
                        ) : (
                            <>
                                <span
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium"
                                    style={{ backgroundColor: `${tag.color}20`, color: tag.color, outline: `1px solid ${tag.color}30` }}
                                >
                                    {tag.name}
                                </span>
                                <div className="flex items-center gap-1">
                                    <Button
                                        variant="icon-only"
                                        icon={<Pencil size={15} />}
                                        aria-label="Editar etiqueta"
                                        onClick={() => handleStartEdit(tag)}
                                    />
                                    <Button
                                        variant="icon-only"
                                        icon={<Trash2 size={15} />}
                                        aria-label="Eliminar etiqueta"
                                        onClick={() => handleDelete(tag.id)}
                                        className="text-state-error hover:bg-state-error-subtle/50"
                                    />
                                </div>
                            </>
                        )}
                    </div>
                ))}

                {tags.length === 0 && !isCreating && (
                    <div className="py-12 flex items-center justify-center text-text-muted text-sm italic">
                        Sin etiquetas creadas
                    </div>
                )}
            </div>

        </div>
    );
};

// ─── Página ───────────────────────────────────────────────────────────────────

export default function Settings({ tags }: Props) {
    const [activeTab, setActiveTab] = useState<SettingsTab>('tags');

    const tabs = [
        { label: 'Etiquetas', value: 'tags' },
        // Futuros tabs aquí
    ];

    return (
        <MainLayout>
            <PageHeader
                title="Configuración"
                description="Gestión de etiquetas y ajustes globales del sistema"
            />

            <div className="flex flex-col gap-6">
                <Tabs
                    options={tabs}
                    value={activeTab}
                    onChange={(v) => setActiveTab(v as SettingsTab)}
                />

                {activeTab === 'tags' && <TagsPanel tags={tags} />}
            </div>
        </MainLayout>
    );
}