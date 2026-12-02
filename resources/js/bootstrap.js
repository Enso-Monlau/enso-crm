import axios from 'axios';
window.axios = axios;
window.axios.defaults.headers.common['X-Requested-With'] = 'XMLHttpRequest';

import Echo from 'laravel-echo';
import Pusher from 'pusher-js';

window.Pusher = Pusher;

// Solo inicializar Echo si las variables de entorno están configuradas
const reverbKey = import.meta.env.VITE_REVERB_APP_KEY;
if (reverbKey) {
    window.Echo = new Echo({
        broadcaster: 'reverb',
        key: reverbKey,
        wsHost: import.meta.env.VITE_REVERB_HOST,
        wsPort: Number(import.meta.env.VITE_REVERB_PORT),
        wssPort: Number(import.meta.env.VITE_REVERB_PORT),
        // En producción Reverb va detrás del proxy HTTPS (wss + ruta propia);
        // en local se usa ws directo. Ver VITE_REVERB_SCHEME / VITE_REVERB_PATH.
        wsPath: import.meta.env.VITE_REVERB_PATH,
        forceTLS: import.meta.env.VITE_REVERB_SCHEME === 'wss',
        enabledTransports: ['ws', 'wss'],
    });
}
