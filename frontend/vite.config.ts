import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { cwd, env } from 'node:process'

export default defineConfig(({ command, mode }) => {
  if (command === 'build' && (env.VERCEL_ENV === 'production' || env.VERCEL_ENV === 'preview')) {
    const apiOrigin = loadEnv(mode, cwd(), 'VITE_').VITE_API_URL
    const url = URL.parse(apiOrigin ?? '')
    if (!url || url.protocol !== 'https:' || apiOrigin !== url.origin) {
      throw new Error('Set VITE_API_URL to the HTTPS API origin, without a trailing slash, before building on Vercel.')
    }
  }
  return { plugins: [react(), tailwindcss()] }
})
