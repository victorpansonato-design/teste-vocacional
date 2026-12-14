import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
export default defineConfig({ server: { fs: { allow: ['../..'] } }, plugins: [viteSingleFile()], build: { target: 'es2022' } })
