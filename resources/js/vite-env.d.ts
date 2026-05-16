/// <reference types="vite/client" />

import type Echo from 'laravel-echo';
import type { AxiosInstance } from 'axios';

declare global {
    interface Window {
        Echo: Echo;
        axios: AxiosInstance;
        Pusher: unknown;
    }
}
