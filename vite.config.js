import { defineConfig } from 'vite'

const proxy = {
    '/api/minecraft': {
        target: 'https://api.minecraftservices.com',
        changeOrigin: true,
        rewrite: path => path.replace(/^\/api\/minecraft/, ''),
    },
    '/api/mc-heads': {
        target: 'https://mc-heads.net',
        changeOrigin: true,
        rewrite: path => path.replace(/^\/api\/mc-heads/, ''),
    },
    '/api/minotar': {
        target: 'https://minotar.net',
        changeOrigin: true,
        rewrite: path => path.replace(/^\/api\/minotar/, ''),
    },
}

export default defineConfig({
    server: { proxy },
    preview: { proxy },
})
