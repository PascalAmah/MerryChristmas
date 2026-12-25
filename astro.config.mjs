import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export default defineConfig({
  site: process.env.SITE_URL || process.env.URL || (host ? `https://${host}` : 'http://localhost:4321'),
  vite: { plugins: [tailwindcss()] },
});
