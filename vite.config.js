import { readdirSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { quizApi } from './server/quiz.js'

// The main page plus one page per mini-project
const pages = Object.fromEntries(
  readdirSync('projects', { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => [d.name, `projects/${d.name}/index.html`])
)

export default defineConfig({
  plugins: [
    react(),
    { name: 'quiz-api', configureServer(server) { server.middlewares.use((req, res, next) => { quizApi(req, res).then((done) => done || next()) }) } }
  ],
  server: { port: 5173, strictPort: true },
  build: { rollupOptions: { input: { main: 'index.html', ...pages } }, chunkSizeWarningLimit: 700 }
})
