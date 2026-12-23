import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const localized = z.object({ en: z.string().min(1), 'zh-tw': z.string().min(1) });
const node = z.object({ label: z.string(), detail: z.string() });

const projects = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/projects' }),
  schema: ({ image }) =>
    z
      .object({
        order: z.number().int(),
        tier: z.enum(['featured', 'shipped', 'community', 'misc']),
        name: z.string(),
        tagline: localized,
        status: z.enum(['live', 'maintained', 'archived', 'concept']),
        year: z.string(),
        stack: z.array(z.string()).min(1),
        links: z.object({
          try: z.url().optional(),
          source: z.url().optional(),
          // A project spread over several repositories lists each one by name.
          repos: z.array(z.object({ name: z.string(), url: z.url() })).default([]),
        }),
        cover: image().optional(),
      })
      .strict()
      // Cards outside the featured tier link straight out, so they need a single target.
      .refine(
        ({ tier, links }) => links.try ?? links.source ?? (tier === 'featured' && links.repos.length > 0),
        'A project needs a try or source link; a featured project may list repos instead',
      ),
});

const caseStudies = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/case-studies' }),
  schema: z
    .object({
      project: reference('projects'),
      lang: z.enum(['en', 'zh-tw']),
      summary: z.string(),
      role: z.string(),
      facts: z.array(z.object({ value: z.string(), label: z.string() })).default([]),
      diagram: z
        .object({
          caption: z.string(),
          steps: z.array(z.object({ label: z.string(), detail: z.string() })).min(2),
        })
        .optional(),
      // The Odin architecture map. Its layout is fixed in OdinArchitecture.astro; the text lives here.
      architecture: z
        .object({
          caption: z.string(),
          alt: z.string(),
          nodes: z
            .object({
              person: node,
              huginn: node,
              muninn: node,
              vault: node,
              sleipnir: node,
              skirnir: node,
              agents: node,
            })
            .strict(),
          flows: z.array(z.string()).length(7),
        })
        .strict()
        .optional(),
      draft: z.boolean().default(false),
    })
    .strict(),
});

export const collections = { projects, caseStudies };
