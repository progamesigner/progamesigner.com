// @ts-check

import { readdirSync, readFileSync } from 'node:fs';
import partytown from '@astrojs/partytown';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, fontProviders } from 'astro/config';

// Draft case studies render with noindex, so keep them out of the sitemap too.
const caseStudyDir = new URL('./src/content/case-studies/', import.meta.url);
const draftPages = readdirSync(caseStudyDir)
  .filter((file) => /^draft:\s*true$/m.test(readFileSync(new URL(file, caseStudyDir), 'utf8')))
  .map((file) => {
    const [slug, lang] = file.replace(/\.md$/, '').split('.');
    return `${lang === 'en' ? '' : `/${lang}`}/work/${slug}/`;
  });

// Every character in the source, so the Chinese font ships only the glyphs the site can show.
const srcDir = new URL('./src/', import.meta.url);
const glyphs = new Set(Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)));
for (const file of readdirSync(srcDir, { recursive: true, encoding: 'utf8' })) {
  if (!/\.(astro|md|tsx?|yaml)$/.test(file)) continue;
  for (const char of readFileSync(new URL(file, srcDir), 'utf8')) if (char > '~') glyphs.add(char);
}

export default defineConfig({
  site: 'https://progamesigner.com',
  trailingSlash: 'always',
  build: { format: 'directory' },
  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'zh-tw'],
    routing: { prefixDefaultLocale: false },
  },
  fonts: [
    {
      provider: fontProviders.google(),
      name: 'Noto Sans TC',
      cssVariable: '--font-noto-tc',
      weights: ['400 700'],
      styles: ['normal'],
      fallbacks: [],
      // Falls back to the system font for the whole visit instead of moving the text when it arrives late.
      display: 'optional',
      options: { experimental: { glyphs: [[...glyphs].sort().join('')] } },
    },
  ],
  integrations: [
    react(),
    sitemap({
      filter: (page) => !draftPages.some((path) => page.endsWith(path)),
      i18n: { defaultLocale: 'en', locales: { en: 'en', 'zh-tw': 'zh-Hant-TW' } },
    }),
    // Partytown injects its worker into every page, so add it only when analytics is on.
    ...(process.env.PUBLIC_GA_ID ? [partytown({ config: { forward: ['dataLayer.push', 'gtag'] } })] : []),
  ],
  vite: {
    plugins: [tailwindcss()],
    build: { license: { fileName: 'licenses/dependencies.json' } },
  },
});
