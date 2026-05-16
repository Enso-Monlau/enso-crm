import React, { useState, useEffect } from "react";
import { SlideOver } from "../ui/SlideOver";
import { TextInput } from "../ui/TextInput";
import { TextArea } from "../ui/TextArea";
import { SelectInput } from "../shared/SelectInput";
import { Button } from "../ui/Button";
import { getGameIcon, GAME_ICON_NAMES } from "@/Components/shared/gameIconMap";

// ─── Paleta de colores predefinidos ──────────────────────────────────────────

const PRESET_COLORS = [
    "#5D44A6",
    "#3182CE",
    "#805AD5",
    "#D53F8C",
    "#38A169",
    "#D69E2E",
    "#DD6B20",
    "#E53E3E",
    "#718096",
    "#2D3748",
];

// ─── Tipos ────────────────────────────────────────────────────────────────────

export interface GameSlideOverData {
    id: string;
    name: string;
    description: string;
    category: string;
    icon?: string | null;
    color?: string | null;
}

interface GameSlideOverProps {
    isOpen: boolean;
    onClose: () => void;
    game: GameSlideOverData | null;
    categories: { value: string; label: string }[];
    onSave: (data: GameSlideOverData) => void;
    readOnly?: boolean;
}

// ─── Componente ───────────────────────────────────────────────────────────────

export const GameSlideOver: React.FC<GameSlideOverProps> = ({
    isOpen,
    onClose,
    game,
    categories,
    onSave,
    readOnly = false,
}) => {
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [category, setCategory] = useState("");
    const [icon, setIcon] = useState<string | null>(null);
    const [color, setColor] = useState<string | null>(null);

    useEffect(() => {
        if (game) {
            setName(game.name);
            setDescription(game.description);
            setCategory(game.category);
            setIcon(game.icon ?? null);
            setColor(game.color ?? null);
        }
    }, [game]);

    if (!game) return null;

    const handleSave = () => {
        if (!name.trim()) return;
        onSave({
            id: game.id,
            name: name.trim(),
            description: description.trim(),
            category,
            icon,
            color,
        });
        onClose();
    };

    const categoryLabel =
        categories.find((c) => c.value === category)?.label ?? category;

    return (
        <SlideOver
            isOpen={isOpen}
            onClose={onClose}
            title={readOnly ? "Detalle del juego" : "Editar juego"}
            description={game.name}
            width="lg"
            footer={
                readOnly ? (
                    <Button variant="ghost" onClick={onClose}>
                        Cerrar
                    </Button>
                ) : (
                    <>
                        <Button variant="ghost" onClick={onClose}>
                            Cancelar
                        </Button>
                        <Button onClick={handleSave} disabled={!name.trim()}>
                            Guardar cambios
                        </Button>
                    </>
                )
            }
        >
            <div className="flex flex-col gap-5">
                {/* Nombre */}
                <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-text-muted uppercase tracking-wider font-sans">
                        Nombre
                    </span>
                    <p className="text-sm font-sans text-text-main px-3 py-2 bg-bg-app rounded-lg border border-border-line">
                        {name || "—"}
                    </p>
                </div>

                {/* Descripción */}
                {readOnly ? (
                    <div className="flex flex-col gap-1.5">
                        <span className="text-xs font-semibold text-text-muted uppercase tracking-wider font-sans">
                            Descripción
                        </span>
                        <p className="text-sm font-sans text-text-main px-3 py-2 bg-bg-app rounded-lg border border-border-line leading-relaxed min-h-20">
                            {description || "—"}
                        </p>
                    </div>
                ) : (
                    <TextArea
                        label="Descripción"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Describe el juego..."
                        rows={3}
                    />
                )}

                {/* Categoría */}
                <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-text-muted uppercase tracking-wider">
                        Categoría
                    </span>
                    {readOnly ? (
                        <p className="text-sm font-sans text-text-main px-3 py-2 bg-bg-app rounded-lg border border-border-line">
                            {categoryLabel || "—"}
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

                {/* Color */}
                <div className="flex flex-col gap-2">
                    <span className="text-xs font-semibold text-text-muted uppercase tracking-wider">
                        Color del juego
                    </span>
                    {readOnly ? (
                        <div className="flex items-center gap-2">
                            <div
                                className="w-7 h-7 rounded-md border border-border-line"
                                style={{ backgroundColor: color ?? "#5D44A6" }}
                            />
                            <span className="text-sm text-text-muted font-mono">
                                {color ?? "—"}
                            </span>
                        </div>
                    ) : (
                        <div className="flex flex-col gap-2">
                            <div className="flex items-center gap-3">
                                <input
                                    type="color"
                                    value={color ?? "#5D44A6"}
                                    onChange={(e) => setColor(e.target.value)}
                                    className="w-9 h-9 rounded-md border border-border-line cursor-pointer p-0.5 bg-bg-card"
                                />
                                <span className="text-xs text-text-muted font-mono">
                                    {color ?? "#5D44A6"}
                                </span>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                                {PRESET_COLORS.map((c) => (
                                    <button
                                        key={c}
                                        type="button"
                                        title={c}
                                        onClick={() => setColor(c)}
                                        className={`w-6 h-6 rounded-md border-2 transition-transform hover:scale-110 ${color === c ? "border-text-main scale-110" : "border-transparent"}`}
                                        style={{ backgroundColor: c }}
                                    />
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Icono */}
                <div className="flex flex-col gap-2">
                    <span className="text-xs font-semibold text-text-muted uppercase tracking-wider">
                        Icono del juego
                    </span>
                    {readOnly ? (
                        <div
                            className="w-12 h-12 rounded-xl flex items-center justify-center"
                            style={{
                                backgroundColor: `${color ?? "#5D44A6"}20`,
                                color: color ?? "#5D44A6",
                            }}
                        >
                            {getGameIcon(icon, 24)}
                        </div>
                    ) : (
                        <div className="grid grid-cols-8 gap-1.5 p-3 bg-bg-app rounded-lg border border-border-line">
                            {GAME_ICON_NAMES.map((name) => (
                                <button
                                    key={name}
                                    type="button"
                                    title={name}
                                    onClick={() => setIcon(name)}
                                    className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all hover:scale-110 ${
                                        icon === name
                                            ? "ring-2 ring-offset-1 ring-brand-primary"
                                            : "hover:bg-bg-card"
                                    }`}
                                    style={{
                                        backgroundColor:
                                            icon === name
                                                ? `${color ?? "#5D44A6"}20`
                                                : undefined,
                                        color:
                                            icon === name
                                                ? (color ?? "#5D44A6")
                                                : undefined,
                                    }}
                                >
                                    {getGameIcon(name, 18)}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </SlideOver>
    );
};
