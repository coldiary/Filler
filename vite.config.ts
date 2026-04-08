import { defineConfig, type Plugin, build as viteBuild } from 'vite';
import { resolve } from 'path';
import { readFileSync, writeFileSync, cpSync, mkdirSync } from 'fs';

const ROOT = __dirname;

/**
 * Plugin that builds standalone IIFE scripts (content scripts, save-prompt)
 * and copies static extension files (manifest.json, icons) after the main build.
 */
function chromeExtensionPlugin(): Plugin {
  return {
    name: 'chrome-extension',
    async closeBundle() {
      // Build content script as self-contained IIFE (no chunk imports)
      await viteBuild({
        configFile: false,
        build: {
          outDir: resolve(ROOT, 'dist'),
          emptyOutDir: false,
          lib: {
            entry: resolve(ROOT, 'src/content/content.ts'),
            name: 'FillerContent',
            formats: ['iife'],
            fileName: () => 'content/content.js',
          },
          rollupOptions: {
            output: { extend: true },
          },
        },
      });

      // Build save-prompt as self-contained IIFE
      await viteBuild({
        configFile: false,
        build: {
          outDir: resolve(ROOT, 'dist'),
          emptyOutDir: false,
          lib: {
            entry: resolve(ROOT, 'src/save-prompt/save-prompt.ts'),
            name: 'FillerSavePrompt',
            formats: ['iife'],
            fileName: () => 'save-prompt/save-prompt.js',
          },
          rollupOptions: {
            output: { extend: true },
          },
        },
      });

      // Copy manifest.json
      const manifest = readFileSync(resolve(ROOT, 'src/manifest.json'), 'utf-8');
      mkdirSync(resolve(ROOT, 'dist'), { recursive: true });
      writeFileSync(resolve(ROOT, 'dist/manifest.json'), manifest);

      // Copy icons
      cpSync(resolve(ROOT, 'icons'), resolve(ROOT, 'dist/icons'), { recursive: true });

      // Copy save-prompt CSS (injected dynamically via chrome.scripting.insertCSS)
      cpSync(
        resolve(ROOT, 'src/save-prompt/save-prompt.css'),
        resolve(ROOT, 'dist/save-prompt/save-prompt.css'),
      );
    },
  };
}

export default defineConfig({
  root: 'src',
  base: './',
  build: {
    outDir: resolve(ROOT, 'dist'),
    emptyOutDir: true,
    rollupOptions: {
      input: {
        // HTML entry points (ESM, can use shared chunks)
        'popup/popup': resolve(ROOT, 'src/popup/popup.html'),
        'profiles/profile-editor': resolve(ROOT, 'src/profiles/profile-editor.html'),
        'settings/settings': resolve(ROOT, 'src/settings/settings.html'),
        // Service worker (ESM module — can use imports)
        'background/service-worker': resolve(ROOT, 'src/background/service-worker.ts'),
      },
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: 'chunks/[name]-[hash].js',
        assetFileNames: '[name].[ext]',
      },
    },
  },
  plugins: [chromeExtensionPlugin()],
});
