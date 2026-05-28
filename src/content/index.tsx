/**
 * Prism content script — mounts the Sidebar React component into YouTube's
 * secondary column, isolated inside a Shadow DOM.
 *
 * Shadow DOM approach: we create a host element, attach a shadow root, inject
 * the bundled Tailwind CSS string (imported as ?inline) into the shadow root's
 * own <style> tag. This scopes all Tailwind utility classes to our host and
 * prevents any bleed into YouTube's CSS.
 */

import React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Sidebar } from '../sidebar/Sidebar.js';
// Tailwind CSS imported as a raw string so we can inject it into the Shadow DOM
import sidebarCss from '../sidebar/sidebar.css?inline';

// ---------------------------------------------------------------------------
// Video helpers (exposed to sidebar via props)
// ---------------------------------------------------------------------------

function getPlayheadSec(): number {
  return (document.querySelector('video') as HTMLVideoElement | null)?.currentTime ?? 0;
}

function seekTo(sec: number): void {
  const v = document.querySelector('video') as HTMLVideoElement | null;
  if (v) v.currentTime = sec;
}

function captureFrame(): string | null {
  const v = document.querySelector('video') as HTMLVideoElement | null;
  if (!v) return null;
  const canvas = document.createElement('canvas');
  canvas.width = v.videoWidth || 640;
  canvas.height = v.videoHeight || 360;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.85);
}

function getPageMetadata(): { title: string; channel: string; description: string } {
  const title = document.title.replace(' - YouTube', '');
  const channel =
    (document.querySelector('ytd-channel-name yt-formatted-string') as HTMLElement | null)
      ?.innerText ?? '';
  const description =
    (document.querySelector('#description-inline-expander') as HTMLElement | null)
      ?.innerText ?? '';
  return { title, channel, description };
}

// Suppress unused warning — used by sidebar fallback flow
void getPageMetadata;

// ---------------------------------------------------------------------------
// Shadow DOM host + React root
// ---------------------------------------------------------------------------

let hostEl: HTMLElement | null = null;
let shadowRoot: ShadowRoot | null = null;
let reactRoot: Root | null = null;

function parseVideoId(): string | null {
  const params = new URLSearchParams(location.search);
  return params.get('v');
}

function findSecondary(): Element | null {
  return document.querySelector('#secondary-inner') ?? document.querySelector('#secondary');
}

function mount(videoId: string): void {
  const container = findSecondary();
  if (!container) return;

  // Avoid double-mounting
  if (hostEl && container.contains(hostEl)) {
    renderSidebar(videoId);
    return;
  }

  hostEl = document.createElement('div');
  hostEl.id = 'prism-host';
  hostEl.style.cssText = 'display:flex;flex-direction:row;position:relative;z-index:100;margin-bottom:8px;';

  shadowRoot = hostEl.attachShadow({ mode: 'open' });

  // Inject Tailwind CSS into shadow root for style isolation
  const style = document.createElement('style');
  style.textContent = sidebarCss;
  shadowRoot.appendChild(style);

  // React mount point inside shadow root
  const mountPoint = document.createElement('div');
  mountPoint.style.cssText = 'display:flex;flex-direction:row;';
  shadowRoot.appendChild(mountPoint);

  container.prepend(hostEl);

  reactRoot = createRoot(mountPoint);
  renderSidebar(videoId);
}

function renderSidebar(videoId: string): void {
  reactRoot?.render(
    <React.StrictMode>
      <Sidebar
        videoId={videoId}
        getPlayheadSec={getPlayheadSec}
        seekTo={seekTo}
        captureFrame={captureFrame}
      />
    </React.StrictMode>,
  );
}

function unmount(): void {
  reactRoot?.unmount();
  reactRoot = null;
  hostEl?.remove();
  hostEl = null;
  shadowRoot = null;
}

// ---------------------------------------------------------------------------
// SPA navigation detection
// ---------------------------------------------------------------------------

let currentVideoId: string | null = null;

function handleNavigation(): void {
  if (!location.pathname.startsWith('/watch')) {
    if (currentVideoId) {
      unmount();
      currentVideoId = null;
    }
    return;
  }

  const videoId = parseVideoId();
  if (!videoId) return;
  if (videoId === currentVideoId) return;

  currentVideoId = videoId;

  // YouTube renders async; wait a tick for #secondary to exist
  requestAnimationFrame(() => {
    const tryMount = (attempts = 0): void => {
      if (findSecondary()) {
        mount(videoId);
      } else if (attempts < 20) {
        setTimeout(() => tryMount(attempts + 1), 200);
      }
    };
    tryMount();
  });
}

// YouTube fires this event on SPA navigation
window.addEventListener('yt-navigate-finish', () => handleNavigation());

// Fallback: MutationObserver on #page-manager for URL changes
const pageManager = document.querySelector('#page-manager');
if (pageManager) {
  new MutationObserver(() => handleNavigation()).observe(pageManager, {
    attributes: true,
    subtree: false,
    childList: false,
  });
}

// Also watch for URL changes via polling as belt-and-suspenders
let lastHref = location.href;
setInterval(() => {
  if (location.href !== lastHref) {
    lastHref = location.href;
    handleNavigation();
  }
}, 1000);

// Initial page load
handleNavigation();

console.log('[Prism] content script loaded');
