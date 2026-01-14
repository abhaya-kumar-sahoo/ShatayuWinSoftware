/** @type {import('tailwindcss').Config} */
module.exports = {
    content: ["./index.html", "./renderer.js"],
    theme: {
        extend: {
            colors: {
                'kiosk-bg': '#0f172a',
                'kiosk-card': '#1e293b',
                'kiosk-primary': '#0080ff',
            }
        },
    },
    plugins: [],
}
