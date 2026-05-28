import { defineManifest } from '@crxjs/vite-plugin';

export default defineManifest({
  manifest_version: 3,
  name: 'Prism',
  version: '0.1.0',
  description: 'YouTube Q&A assistant — ask questions about any video.',

  permissions: ['activeTab', 'storage'],

  host_permissions: [
    '*://*.youtube.com/*',
    'https://generativelanguage.googleapis.com/*',
  ],

  background: {
    service_worker: 'src/background/router.ts',
    type: 'module',
  },

  content_scripts: [
    {
      matches: ['*://*.youtube.com/watch*'],
      js: ['src/content/index.tsx'],
      run_at: 'document_idle',
    },
  ],

  options_page: 'src/options/index.html',

  action: {
    default_title: 'Prism',
  },
});
