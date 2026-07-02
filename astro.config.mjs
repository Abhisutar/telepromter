// @ts-check
import { defineConfig } from 'astro/config';
import tailwind from '@tailwindcss/vite';
import vercel from '@astrojs/vercel';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
	site: 'https://teleprompter.com',
	integrations: [sitemap(), vercel()],
	vite: {
		plugins: [tailwind()],
	},
});
