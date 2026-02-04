import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
/** @type {import('tailwindcss').Config} */

export default {
    content: [
        "./resources/**/*.blade.php",
        "./resources/**/*.tsx",
        "./resources/**/*.ts",
    ],
    theme: {
        extend: {},
    },
    plugins: [],
}
