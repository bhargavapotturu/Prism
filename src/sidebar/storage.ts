/** Per-video chat persistence in chrome.storage.local. */

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  frameDataUrl?: string;
}

const key = (videoId: string) => `prism:chat:${videoId}`;

export async function loadChat(videoId: string): Promise<ChatMessage[]> {
  const result = await chrome.storage.local.get(key(videoId));
  const stored = result[key(videoId)];
  return Array.isArray(stored) ? (stored as ChatMessage[]) : [];
}

export async function saveChat(videoId: string, messages: ChatMessage[]): Promise<void> {
  await chrome.storage.local.set({ [key(videoId)]: messages });
}

export async function clearChat(videoId: string): Promise<void> {
  await chrome.storage.local.remove(key(videoId));
}
