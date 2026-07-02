// @ts-check
import { defineConfig } from 'astro/config';
import tailwind from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
// Static output — builds to ./dist for Cloudflare Pages (and any static host).
export default defineConfig({
	site: 'https://teleprompter.com',
	integrations: [sitemap()],
	vite: {
		plugins: [tailwind()],
	},
});
