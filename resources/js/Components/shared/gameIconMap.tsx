import React from 'react';
import {
    // Generales de juego y UI
    Activity, Gamepad2, Gamepad, Joystick, Play, Clock, Timer, Hourglass, 
    Trophy, Medal, Star, Target, Crosshair, Flag, Ticket,

    // RPG, Fantasía y Combate
    Sword, Swords, Shield, ShieldAlert, ShieldCheck, Crown, Castle, 
    Wand2, FlaskConical, Gem, Ghost, Skull, Flame, Sparkles, 
    Anvil, Hammer, Axe, Pickaxe, BowArrow,

    // Economía y Recompensas
    Coins, Banknote, Package, Box, 

    // Puzles, Tablero y Cartas
    Puzzle, Dices, ToyBrick, Blocks, Grid3X3, Layers, Hexagon, Shapes,
    Spade, Club, Heart, Diamond,

    // Aventura, Supervivencia y Mapa
    Compass, Map, MapPin, Tent, FlameKindling, Anchor, Magnet, Key, Lock, Unlock,

    // Ciencia y Sci-Fi
    Atom, Brain, Rocket, Orbit, Radar, Satellite, Bot, Cpu, Telescope, Zap,

    // Naturaleza y Elementos
    TreePine, Trees, Mountain, MountainSnow, Cloud, Droplet, Leaf,

    // Animales / Mascotas
    Cat, Dog, Rabbit, Bird, Fish, Bug, Snail,

    // Vehículos
    Car, Plane, Ship, Sailboat, Bike,

    // Aprendizaje, Lógica y Sentidos
    BookOpen, Calculator, Lightbulb, Sigma, PieChart, Ear, Eye, Music, Pencil, HeartPulse
} from 'lucide-react';

type IconComponent = React.ComponentType<{ size?: number; className?: string }>;

const ICON_MAP: Record<string, IconComponent> = {
    // Generales de juego y UI
    Activity, Gamepad2, Gamepad, Joystick, Play, Clock, Timer, Hourglass, 
    Trophy, Medal, Star, Target, Crosshair, Flag, Ticket,

    // RPG, Fantasía y Combate
    Sword, Swords, Shield, ShieldAlert, ShieldCheck, Crown, Castle, 
    Wand2, FlaskConical, Gem, Ghost, Skull, Flame, Sparkles, 
    Anvil, Hammer, Axe, Pickaxe, BowArrow,

    // Economía y Recompensas
    Coins, Banknote, Package, Box, 

    // Puzles, Tablero y Cartas
    Puzzle, Dices, ToyBrick, Blocks, Grid3X3, Layers, Hexagon, Shapes,
    Spade, Club, Heart, Diamond,

    // Aventura, Supervivencia y Mapa
    Compass, Map, MapPin, Tent, FlameKindling, Anchor, Magnet, Key, Lock, Unlock,

    // Ciencia y Sci-Fi
    Atom, Brain, Rocket, Orbit, Radar, Satellite, Bot, Cpu, Telescope, Zap,

    // Naturaleza y Elementos
    TreePine, Trees, Mountain, MountainSnow, Cloud, Droplet, Leaf,

    // Animales / Mascotas
    Cat, Dog, Rabbit, Bird, Fish, Bug, Snail,

    // Vehículos
    Car, Plane, Ship, Sailboat, Bike,

    // Aprendizaje, Lógica y Sentidos
    BookOpen, Calculator, Lightbulb, Sigma, PieChart, Ear, Eye, Music, Pencil, HeartPulse
};

export const GAME_ICON_NAMES = Object.keys(ICON_MAP);

export function getGameIcon(name: string | null | undefined, size = 32): React.ReactNode {
    if (!name) return <Package size={size} />;
    const Icon = ICON_MAP[name];
    return Icon ? <Icon size={size} /> : <Package size={size} />;
}