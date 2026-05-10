import React, { useState, useEffect } from 'react';
import { SlideOver } from '../ui/SlideOver';
import { TextInput } from '../ui/TextInput';
import { TextArea } from '../ui/TextArea';
import { SelectInput } from '../shared/SelectInput';
import { Button } from '../ui/Button';

export interface GameSlideOverData {
    id: string;
    name: string;
    description: string;
    category: string;
}

interface GameSlideOverProps {
    isOpen: boolean;
    onClose: () => void;
    game: GameSlideOverData | null;
    categories: { value: string; label: string }[];
    onSave: (data: GameSlideOverData) => void;
    readOnly?: boolean;
}

export const GameSlideOver: React.FC<GameSlideOverProps> = ({
    isOpen,
    onClose,
    game,
    categories,
    onSave,
    readOnly = false,
}) => {
    const [name, setName]               = useState('');
    const [description, setDescription] = useState('');
    const [category, setCategory]       = useState('');

    useEffect(() => {
        if (game) {
            setName(game.name);
            setDescription(game.description);
            setCategory(game.category);
        }
    }, [game]);

    if (!game) return null;

    const handleSave = () => {
        if (!name.trim()) return;
        onSave({ id: game.id, name: name.trim(), description: description.trim(), category });
        onClose();
    };

    const categoryLabel = categories.find(c => c.value === category)?.label ?? category;

    return (
        <SlideOver
            isOpen={isOpen}
            onClose={onClose}
            title={readOnly ? 'Detalle del juego' : 'Editar juego'}
            description={game.name}
            width="lg"
            footer={
                readOnly ? (
                    <Button variant="ghost" onClick={onClose}>Cerrar</Button>
                ) : (
                    <>
                        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
                        <Button onClick={handleSave} disabled={!name.trim()}>Guardar cambios</Button>
                    </>
                )
            }
        >
            <div className="flex flex-col gap-5">

                {readOnly ? (
                    <div className="flex flex-col gap-1.5">
                        <span className="text-xs font-semibold text-text-muted uppercase tracking-wider font-sans">Nombre</span>
                        <p className="text-sm font-sans text-text-main px-3 py-2 bg-bg-app rounded-lg border border-border-line">
                            {name || '—'}
                        </p>
                    </div>
                ) : (
                    <TextInput
                        label="Nombre"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Nombre del juego..."
                    />
                )}

                {readOnly ? (
                    <div className="flex flex-col gap-1.5">
                        <span className="text-xs font-semibold text-text-muted uppercase tracking-wider font-sans">Descripción</span>
                        <p className="text-sm font-sans text-text-main px-3 py-2 bg-bg-app rounded-lg border border-border-line leading-relaxed min-h-20">
                            {description || '—'}
                        </p>
                    </div>
                ) : (
                    <TextArea
                        label="Descripción"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Describe el juego..."
                        rows={4}
                    />
                )}

                <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-text-muted uppercase tracking-wider">
                        Categoría
                    </span>
                    {readOnly ? (
                        <p className="text-sm font-sans text-text-main px-3 py-2 bg-bg-app rounded-lg border border-border-line">
                            {categoryLabel || '—'}
                        </p>
                    ) : (
                        <SelectInput
                            value={category}
                            placeholder="Seleccionar categoría..."
                            options={categories}
                            onChange={(e) => setCategory(e.target.value)}
                        />
                    )}
                </div>

            </div>
        </SlideOver>
    );
};
