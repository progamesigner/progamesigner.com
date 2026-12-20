import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "progamesigner",
    compatibilityDate: "2026-10-16",
    workersDev: false,
    previewUrls: true,
    assets: { notFoundHandling: "404-page" },
  },
});
