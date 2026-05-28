import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';

type Status = 'idle' | 'testing' | 'ok' | 'fail';

function Options() {
  const [apiKey, setApiKey] = useState('');
  const [saved, setSaved] = useState(false);
  const [status, setStatus] = useState<Status>('idle');
  const [statusMsg, setStatusMsg] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    chrome.storage.sync.get('geminiApiKey', (result) => {
      if (result['geminiApiKey']) setApiKey(result['geminiApiKey'] as string);
    });
  }, []);

  function handleSave() {
    chrome.storage.sync.set({ geminiApiKey: apiKey }, () => {
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    });
  }

  async function handleTest() {
    // Read key from input at click-time — never hardcoded
    const key = inputRef.current?.value.trim() ?? '';
    if (!key) {
      setStatus('fail');
      setStatusMsg('Enter an API key first.');
      return;
    }
    // Quick shape check: Gemini keys start with "AIza" and are ≥ 30 chars
    if (!key.startsWith('AIza') || key.length < 30) {
      setStatus('fail');
      setStatusMsg('Key format looks wrong (expected AIza…, ≥30 chars).');
      return;
    }
    setStatus('testing');
    setStatusMsg('');
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`,
      );
      if (res.ok) {
        setStatus('ok');
        setStatusMsg('Connection successful ✓');
      } else {
        const body = await res.json().catch(() => ({})) as Record<string, unknown>;
        const msg = (body['error'] as { message?: string } | undefined)?.message ?? `HTTP ${res.status}`;
        setStatus('fail');
        setStatusMsg(`Failed: ${msg}`);
      }
    } catch (err) {
      setStatus('fail');
      setStatusMsg(`Network error: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', maxWidth: 480, margin: '40px auto', padding: '0 16px' }}>
      <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>Prism Settings</h1>
      <p style={{ color: '#666', fontSize: 13, marginBottom: 24 }}>
        Prism uses the Google Gemini API. Paste your API key below.
      </p>

      <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
        Gemini API Key
      </label>
      <input
        ref={inputRef}
        type="password"
        value={apiKey}
        onChange={(e) => setApiKey(e.target.value)}
        placeholder="AIza…"
        style={{
          width: '100%',
          boxSizing: 'border-box',
          padding: '8px 12px',
          borderRadius: 6,
          border: '1px solid #ccc',
          fontSize: 14,
          marginBottom: 12,
        }}
      />

      <div style={{ display: 'flex', gap: 8 }}>
        <button
          onClick={handleSave}
          style={{
            padding: '8px 16px',
            background: '#0284c7',
            color: '#fff',
            border: 'none',
            borderRadius: 6,
            cursor: 'pointer',
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          {saved ? 'Saved ✓' : 'Save'}
        </button>
        <button
          onClick={handleTest}
          disabled={status === 'testing'}
          style={{
            padding: '8px 16px',
            background: status === 'testing' ? '#aaa' : '#e5e7eb',
            color: '#111',
            border: 'none',
            borderRadius: 6,
            cursor: status === 'testing' ? 'not-allowed' : 'pointer',
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          {status === 'testing' ? 'Testing…' : 'Test connection'}
        </button>
      </div>

      {statusMsg && (
        <p
          style={{
            marginTop: 12,
            fontSize: 13,
            color: status === 'ok' ? '#16a34a' : '#dc2626',
          }}
        >
          {statusMsg}
        </p>
      )}

      <p style={{ marginTop: 32, fontSize: 11, color: '#999' }}>
        Your key is stored in chrome.storage.sync and never sent anywhere except
        the Gemini API endpoint.
      </p>
    </div>
  );
}

const root = document.getElementById('root');
if (root) createRoot(root).render(<Options />);
