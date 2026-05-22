import { toast as sonner } from 'sonner';

type SonnerOpts = Parameters<typeof sonner>[1];

const success = (message: string, opts?: SonnerOpts) =>
    sonner.success(message, opts);

const error = (message: string, opts?: SonnerOpts) =>
    sonner.error(message, opts);

const warning = (message: string, opts?: SonnerOpts) =>
    sonner.warning(message, opts);

const info = (message: string, opts?: SonnerOpts) =>
    sonner.info(message, opts);

/**
 * Muestra un toast de confirmación antes de una acción destructiva.
 * No bloquea el hilo — reemplaza window.confirm().
 */
const confirmDelete = (
    label: string,
    onConfirm: () => void,
    description = 'Esta acción no se puede deshacer.',
) =>
    sonner(label, {
        description,
        action:  { label: 'Sí, eliminar', onClick: onConfirm },
        cancel:  { label: 'Cancelar',     onClick: () => {}  },
    });

export const toast = { success, error, warning, info, confirmDelete };
