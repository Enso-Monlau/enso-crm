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
}

export const GameSlideOver: React.FC<GameSlideOverProps> = ({
    isOpen,
    onClose,
    game,
    categories,
    onSave,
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

    return (
        <SlideOver
            isOpen={isOpen}
            onClose={onClose}
            title="Editar juego"
            description={game.name}
            width="lg"
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>Cancelar</Button>
                    <Button onClick={handleSave} disabled={!name.trim()}>Guardar cambios</Button>
                </>
            }
        >
            <div className="flex flex-col gap-5">

                <TextInput
                    label="Nombre"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Nombre del juego..."
                />

                <TextArea
                    label="Descripción"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe el juego..."
                    rows={4}
                />

                <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-text-muted uppercase tracking-wider">
                        Categoría
                    </span>
                    <SelectInput
                        value={category}
                        placeholder="Seleccionar categoría..."
                        options={categories}
                        onChange={(e) => setCategory(e.target.value)}
                    />
                </div>

            </div>
        </SlideOver>
    );
};
