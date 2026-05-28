# Prism — QA Test Plan

**Date:** 2026-05-28
**Scope:** Manual QA checklist for the Prism YouTube Q&A Chrome extension.
**Audience:** QA testers and developers verifying Phase 4 implementation.

---

## Pre-flight Checklist

Before starting any test:
- [ ] Extension built: `npm run build` produces `dist/manifest.json`
- [ ] Extension loaded: unpacked from `dist/` in `chrome://extensions`
- [ ] API key set: valid Gemini API key in **Extensions → Prism → Options**
- [ ] YouTube open: navigate to `youtube.com/watch?v=<videoId>` in a separate tab (keep it open across tests)
- [ ] Console clear: open DevTools (F12), switch to YouTube page tab, note any pre-test errors (should be none)
- [ ] Browser zoom: set to 100% to avoid rendering surprises
- [ ] Video selected: use a well-captioned, short video for the happy path (e.g., TED talk, music video with lyrics)

---

## Test Cases

### 1. Build and Load (No Console Errors)

**Objective:** Verify the extension builds and loads without errors.

**Steps:**
1. In terminal: `npm run build`
2. In Chrome: `chrome://extensions`, toggle "Developer mode" ON (top-right corner)
3. Click "Load unpacked", select `/path/to/Prism/dist`
4. Open a YouTube watch page (`youtube.com/watch?v=<videoId>`) in a new tab
5. Open DevTools (F12), go to **Console** tab
6. Look for any red errors or warnings related to Prism

**Pass criteria:**
- Build completes without errors
- Extension appears in `chrome://extensions` with "Manifest V3" indicator
- YouTube page loads normally
- Console shows only `[Prism] content script loaded` in blue (or no Prism-related logs)
- No red errors from Prism

---

### 2. Short Video Happy Path

**Objective:** Verify the basic flow: sidebar open, ask a question, receive a streamed answer with timestamps.

**Steps:**
1. On a YouTube watch page (short, captioned video — < 10 min):
   - Look for the **"Ask Prism"** tab on the right side of the page (slim, dark, vertical text)
   - Click the tab to expand the sidebar (~380px wide, collapsible)
2. In the expanded sidebar:
   - See the **chat message area** (empty for a new video)
   - See **suggested questions** as chips above the input box (e.g., "What is the main topic?")
   - Click one suggested question chip (or type your own question)
   - Watch the input field populate and the cursor auto-focus
3. Press Enter or click the **send button** (arrow icon)
4. Observe:
   - Spinning indicator appears (message being sent)
   - Streamed response appears word-by-word in the chat
   - Answer contains **`[mm:ss]` timestamps** (blue clickable links)
5. Click a `[mm:ss]` timestamp
6. Observe:
   - YouTube video **jumps to that second**

**Pass criteria:**
- Sidebar expands and collapses
- Suggested questions populate on empty chat
- Clicking a chip sends the question
- Answer streams back with visible word-by-word rendering
- Answer contains at least one `[mm:ss]` citation
- Clicking a timestamp seeks the video

---

### 3. Long Video (1hr+) with Spoiler-Safe Mode

**Objective:** Verify the extension handles longer videos and the spoiler-safe toggle restricts context to the current playhead.

**Steps:**
1. On a YouTube watch page with a long video (60+ min, well-captioned):
   - Expand the Prism sidebar
2. In the sidebar, locate the **"Spoiler-safe"** toggle (checkbox, near the input box)
3. Leave it **OFF** for now
4. Advance the video to approximately **30% through** (e.g., 30 min on a 100 min video)
5. Ask a question about the **ending or a later part** of the video (e.g., "Who wins in the end?" or "What happens in the final act?")
6. Observe the answer: it may reference later content (spoilers are not filtered)
7. Now **click the toggle to turn ON Spoiler-safe mode**
8. Ask the same question again
9. Observe the answer: it should **refuse to answer or only reference content up to the current playhead**
   - Expected reply: "I can only see up to [mm:ss] in the video, so I can't tell you about the ending" or similar

**Pass criteria:**
- Toggle is present and clickable
- With spoiler-safe OFF, model may answer freely
- With spoiler-safe ON, model restricts context to current playhead
- Playtime constraint message is clear

---

### 4. No Captions / Fallback to Title + Description

**Objective:** Verify graceful degradation when a video has no captions.

**Steps:**
1. Find a YouTube video **without captions** (e.g., a home video, private upload; test with `youtube.com/watch?v=…`)
   - To confirm no captions: right-click video → "Open transcript" should say "No captions available"
2. Expand the Prism sidebar
3. Try to ask a question: "What is this video about?"
4. Observe the answer:
   - Model should use the **video title**, **channel name**, and **description** as fallback context
   - Answer should acknowledge: "I don't see captions, but based on the title and description…"
   - Answer should still cite timestamps if it infers structure, or gracefully refuse

**Pass criteria:**
- Extension does not crash or show error on no-caption video
- Answer is generated using fallback metadata (title, channel, description)
- Fallback message is clear and friendly

---

### 5. SPA Navigation (Video to Video While Chat is Open)

**Objective:** Verify the sidebar detects video changes and resets chat appropriately.

**Steps:**
1. On a YouTube watch page with Prism sidebar expanded:
   - Ask a question and receive an answer
   - Note the chat history in the sidebar
2. Without closing the sidebar:
   - Click on a **recommendation card** (right column) to navigate to a different video, OR
   - Manually navigate to a different `youtube.com/watch?v=<different-videoId>` URL
3. Observe the sidebar:
   - Chat history should **clear** (new videoId, new chat thread)
   - Suggested questions should populate for the new video

**Pass criteria:**
- Sidebar remains visible and functional across navigation
- Chat resets for a new videoId
- Suggested questions repopulate for the new video

---

### 6. API Key Not Set (No Key in Options)

**Objective:** Verify friendly error handling when no API key is configured.

**Steps:**
1. In Chrome: `chrome://extensions`, find Prism, click **Options**
2. Note the **API Key field**: it should be empty (or delete the current key)
3. Leave the field blank and click **Save**
4. Return to a YouTube watch page
5. Expand the Prism sidebar and ask a question
6. Observe:
   - A clear error message appears in the chat: "API key not configured. Please set one in **Extension options**" or similar
   - A clickable link or button is present to navigate to the Options page

**Pass criteria:**
- Error message is displayed clearly
- No network request is attempted (no hanging spinner)
- User is guided to the Options page to add a key

---

### 7. API Key Invalid (Wrong Format or Revoked)

**Objective:** Verify error handling for an invalid or revoked API key.

**Steps:**
1. In Chrome: `chrome://extensions` → **Prism Options**
2. In the **API Key field**, paste an **invalid key** (e.g., `AIza_invalid_key_1234567890`)
3. Click **Save**
4. Return to YouTube and expand the Prism sidebar
5. Ask a question
6. Observe:
   - Spinner appears, then a clear error: "API key invalid" or "Authentication failed"
   - No repeated attempts; error is shown once and input is ready for a retry

**Pass criteria:**
- Invalid key is caught (spinner appears, then error)
- Error message is clear
- User can ask another question once the key is fixed

---

### 8. Test Connection Button (Options Page)

**Objective:** Verify the "Test connection" button validates the API key before saving.

**Steps:**
1. In Chrome: `chrome://extensions` → **Prism Options**
2. Paste a **valid Gemini API key** in the field
3. Click **Test connection** (without clicking Save first)
4. Observe:
   - Button shows "Testing…" state (disabled, grayed out)
   - After ~2 seconds, button returns to normal
   - Status message appears: **"Connection successful ✓"** (green text)
5. Now test with an **invalid key**:
   - Clear the field and paste `AIza_invalid`
   - Click **Test connection**
   - Status message appears: **"Failed: …"** (red text, shows error detail)

**Pass criteria:**
- "Test connection" button is clickable
- Valid key produces "Connection successful ✓"
- Invalid key produces a failure message with detail
- Button state updates correctly

---

### 9. Rate Limit Response (429 Handling)

**Objective:** Verify graceful handling of Gemini API rate-limit responses.

**Steps:**
1. Rapidly ask 5–10 questions in succession (< 30 seconds apart)
2. Observe responses:
   - Initial questions should stream normally
   - When rate limit is hit, a message appears: "Rate limit exceeded. Please wait a moment and try again."
   - No hard error or page crash
3. Wait 60 seconds
4. Ask a new question
5. Observe: response works normally again

**Pass criteria:**
- Rate-limit error is caught and displayed gracefully
- Subsequent requests work after waiting
- No page refresh or extension reload required

---

### 10. Frame Capture (Multimodal)

**Objective:** Verify the camera button captures the current video frame and sends it with the question.

**Steps:**
1. On a YouTube video, expand the Prism sidebar
2. In the chat input area, locate the **camera icon button** (next to the input box)
3. Click the camera icon
4. Observe: a small **thumbnail appears in the input area** showing the captured frame (e.g., showing the video's current scene)
5. Type a question: "What's happening in this frame?" or "Describe what you see"
6. Press Enter to send
7. Observe: the answer describes the visible content (e.g., "I see a person standing in a kitchen…")

**Pass criteria:**
- Camera button is present and clickable
- Clicking it captures and displays the frame thumbnail
- Answer references visual details from the frame (multimodal)

---

### 11. Suggested Questions + Auto-Population

**Objective:** Verify auto-generated suggested questions appear and populate the input on click.

**Steps:**
1. On a new video (or after clearing chat), expand the Prism sidebar
2. Before asking any question, observe the chat area:
   - 3–5 **suggested question chips** should appear above the input box (e.g., "What's the main topic?", "Summarize this video")
3. Click one chip
4. Observe:
   - Question text populates the **input field**
   - Cursor is in the input field
   - Pressing Enter immediately sends the question

**Pass criteria:**
- Suggested questions appear automatically on empty chat
- Clicking a chip populates and focuses the input field
- Question can be sent immediately or edited before sending

---

### 12. Quiz Mode + Reveal + Citations

**Objective:** Verify the "Quiz me" button generates a 5-question comprehension quiz with reveal functionality.

**Steps:**
1. On a video (with captions), expand the Prism sidebar
2. Locate the **"Quiz me"** button (often near the input area or in a menu)
3. Click **"Quiz me"**
4. Observe:
   - Spinner appears, then a **quiz card** renders showing 5 multiple-choice questions
   - Each question lists 4 choices (A, B, C, D)
   - Format is clear and readable
5. For each question:
   - Click one of the choice buttons (e.g., "A")
   - Observe: the choice is highlighted (selected state)
   - A **"Reveal"** button appears below the choices
6. Click **"Reveal"**:
   - Correct answer is highlighted (e.g., green background, checkmark)
   - A **`[mm:ss]` timestamp link** appears (citation)
7. Click the timestamp
8. Observe: video seeks to that timestamp

**Pass criteria:**
- Quiz mode generates 5 MC questions
- Choices are selectable and highlighted
- Reveal button shows correct answer
- Citations are present and seekable

---

### 13. Per-Video Chat Persistence

**Objective:** Verify chat history persists per-videoId and resets for different videos.

**Steps:**
1. On **Video A** (`youtube.com/watch?v=ABC123`):
   - Expand Prism sidebar
   - Ask 2–3 questions and receive answers
   - Note the chat history
2. Without closing the sidebar:
   - Navigate to **Video B** (`youtube.com/watch?v=XYZ789`)
   - Chat history should clear
3. Ask 1–2 new questions on Video B
4. Now manually navigate back to **Video A** (find it in your history or search)
5. Observe: the **original chat with Video A is restored** (same questions and answers as step 1)

**Pass criteria:**
- Chat is stored per-videoId
- Switching videos clears and reloads chat correctly
- Returning to a video restores its chat history

---

### 14. Collapse and Expand Sidebar

**Objective:** Verify the sidebar can be toggled open and closed without losing state.

**Steps:**
1. On a YouTube video with an expanded Prism sidebar:
   - Ask a question and receive an answer (chat history visible)
2. Click the **"Ask Prism"** tab on the right edge
3. Observe: sidebar collapses to a thin vertical tab (36px wide)
4. Click the tab again
5. Observe:
   - Sidebar expands to full width (~380px)
   - **Chat history is still there** (questions and answers intact)
   - Input field is ready for a new question

**Pass criteria:**
- Sidebar collapse/expand is smooth and responsive
- Chat state is preserved across collapse/expand
- Visual layout adjusts correctly

---

### 15. Citation Seek Accuracy

**Objective:** Verify `[mm:ss]` timestamps are accurate and seek to the correct position.

**Steps:**
1. On a video (10+ min, well-captioned), ask a question that generates multiple timestamps
2. For each timestamp returned:
   - Note the displayed `[mm:ss]` (e.g., `[02:30]`)
   - Click the timestamp link
   - Observe: video jumps to that time
   - Manually verify the timestamp is **within ±2 seconds of the stated position** (visual inspection of the timeline)
3. Repeat for 3–5 different timestamps

**Pass criteria:**
- Timestamps are clickable links
- Seek position is within ±2 seconds of displayed time
- No broken timestamps (all links work)

---

### 16. Clear Chat Button

**Objective:** Verify the clear chat function works and resets the chat for the current video.

**Steps:**
1. On a video with Prism sidebar expanded and chat history:
   - Chat shows previous questions and answers
2. Locate the **Clear button** (trash icon or "Clear chat" text)
3. Click it
4. Observe:
   - All messages are removed
   - Chat area is now empty
   - Suggested questions reappear
   - Sidebar remains open and ready for a new question
5. Ask a new question
6. Observe: chat now shows only the new question and answer

**Pass criteria:**
- Clear button is present and clickable
- Chat is fully emptied
- Suggested questions reappear after clear
- Can ask a new question immediately

---

### 17. Markdown Rendering in Answers

**Objective:** Verify answers render rich markdown correctly (bold, italic, lists, etc.).

**Steps:**
1. Ask a question that would benefit from formatted text (e.g., "Summarize the key points")
2. Observe the streamed answer:
   - **Bold text** (e.g., `**word**`) renders with bold styling
   - *Italic text* (e.g., `*word*`) renders with italic styling
   - Bullet lists render with proper indentation and bullets
   - Code blocks (if any) render in monospace

**Pass criteria:**
- Markdown is rendered, not shown as plain text
- Layout is clean and readable
- No HTML injection or security issues

---

### 18. Empty Input Handling

**Objective:** Verify the extension handles empty input gracefully.

**Steps:**
1. On a video with Prism sidebar expanded
2. Click the **send button** without typing anything
3. Observe: either
   - Send button is disabled (grayed out), preventing empty send, OR
   - A friendly message appears: "Please type a question"

**Pass criteria:**
- Empty questions are not sent
- User receives clear feedback

---

### 19. Long Question Handling

**Objective:** Verify the input field handles long text and wraps appropriately.

**Steps:**
1. Type a very long question (200+ characters) in the input box
2. Observe: text wraps within the input box, does not overflow
3. Send the question
4. Observe: answer is generated and streamed correctly

**Pass criteria:**
- Input field expands or wraps for long text
- Message is sent correctly
- Answer is generated without error

---

### 20. Keyboard Navigation

**Objective:** Verify keyboard shortcuts work (optional but nice-to-have).

**Steps:**
1. In the chat input field, type a question
2. Press **Enter** to send
3. Observe: message is sent (no need to click send button)
4. Suggested questions: press **Tab** to navigate between chips
5. Press **Enter** on a chip to select it

**Pass criteria:**
- Enter key sends messages
- Tab navigates suggested question chips (bonus)
- No unexpected keyboard behavior

---

## Edge Cases (Bonus)

### 21. Network Offline

**Objective:** Verify the extension handles offline gracefully.

**Steps:**
1. Expand Prism sidebar on a video
2. Open DevTools (F12), go to **Network** tab
3. Click the throttling dropdown (usually set to "No throttling") and select **"Offline"**
4. Ask a question
5. Observe: error message appears within 5 seconds: "Network error. Check your connection."

**Pass criteria:**
- Offline state is detected
- Error message is clear
- No hanging spinner (timeout < 5 sec)

---

### 22. Extremely Short Video (< 10 seconds)

**Objective:** Verify the extension works with very short videos.

**Steps:**
1. Navigate to a 5-second YouTube video (e.g., a short clip)
2. Expand Prism sidebar
3. Ask a question
4. Observe: answer is generated normally (treats the short transcript as valid)

**Pass criteria:**
- Short videos work without error
- Answer respects the short context

---

## Verification Checklist

Before marking the extension as ready for release:

- [ ] All 20 main test cases pass
- [ ] No console errors on any YouTube watch page
- [ ] Build `npm run build` completes without warnings
- [ ] No API keys present: `git grep -iE "AIza[0-9A-Za-z_-]{20,}"` returns empty
- [ ] All unit tests pass: `npx vitest run`
- [ ] TypeScript check passes: `npm run typecheck`
- [ ] Extension loads unpacked without warnings in `chrome://extensions`

---

## Notes for Testers

1. **Suggested questions:** These are generated on-demand by the LLM on the first question of a new video. If they don't appear immediately, wait 3–5 seconds or refresh the page.
2. **Timestamps:** The model formats timestamps as `[MM:SS]` or `[H:MM:SS]`. Hours are included for videos > 59 minutes.
3. **Spoiler-safe mode:** Only filters the transcript sent to the model; does not affect already-streamed answers.
4. **Frame capture:** Works best on high-bandwidth connections. On slow networks, the image data may be compressed.
5. **Rate limit:** Gemini Free tier has a ~60 requests/min limit. If you hit it during testing, wait 1 minute and retry.

---

## Final Sign-Off

QA tester name: ____________  
Date completed: ____________  
Result: [ ] PASS [ ] FAIL (if FAIL, list blockers below)

**Blockers (if any):**

---
