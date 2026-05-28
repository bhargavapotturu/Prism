# Prism — 90-Second Demo Script

**Date:** 2026-05-28  
**Length:** 90 seconds (14–15 beats, ~6 seconds per beat)  
**Scope:** Showcase all four differentiators: timestamp citations + click-to-seek, multimodal frame capture, spoiler-safe mode, auto-suggested questions + Quiz me.

---

## Demo Prep Checklist

Before recording, confirm:
- [ ] Extension built and loaded unpacked: `npm run build`, then `chrome://extensions`
- [ ] Valid Gemini API key in **Extensions → Prism → Options**; test connection passes
- [ ] YouTube video selected:
  - **Primary video (for most of demo):** a well-captioned, ~20–30 min video (e.g., a TED talk, podcast excerpt, or educational video)
  - Example: "Why Do We Dream?" TED-Ed (~5 min) or any music video with lyrics
  - _Why:_ Short enough for a quick demo, long enough to show spoiler-safe toggle
- [ ] Browser zoom: 100%
- [ ] Browser window: full-screen or 1920×1080 resolution
- [ ] DevTools: closed (or open to "Console" tab only, in a split pane; optional)
- [ ] Microphone and screen capture software: ready
- [ ] Prism sidebar: not open yet (start with collapsed state)

---

## Voiceover Script + On-Screen Actions

### Segment 1: Intro + Extension Load (0:00–0:06)

**VOICEOVER:**  
> "Prism is a Chrome extension that lets you ask questions about any YouTube video. It uses AI to understand the transcript and provide instant answers—with timestamps you can click to jump to relevant moments."

**ON-SCREEN:**
- [ ] Show YouTube homepage or search results (no video playing yet)
- [ ] Pan to Chrome address bar, show `extensions` icon (top-right), click to reveal Prism extension icon
- [ ] Click Prism icon (or navigate directly to a YouTube watch page)

---

### Segment 2: Sidebar Collapse/Expand + Suggested Questions (0:06–0:15)

**VOICEOVER:**  
> "Open any YouTube video. On the right side, you'll see Prism's slim 'Ask Prism' tab. Click it to expand the panel."

**ON-SCREEN:**
- [ ] YouTube video already loaded and playing (muted; use captions visible in video)
- [ ] Locate the **"Ask Prism"** vertical tab on the right edge (dark, slim, 36px)
- [ ] Click the tab to expand (sidebar slides out, ~380px wide)
- [ ] Show the **empty chat area** with **3–5 suggested question chips** appearing above the input box
  - "Voiceover (cont.):" *These smart suggestions are generated from the video's content, so you can start asking right away.*

---

### Segment 3: Timestamp Citations + Click-to-Seek (0:15–0:30)

**VOICEOVER:**  
> "Let me ask a question about the video. I'll click one of the suggestions—or you can type your own—and Prism will stream back an answer with timestamps."

**ON-SCREEN:**
- [ ] Click a suggested question chip (e.g., "What is the main topic?")
- [ ] Watch the text populate and send the message (spinner appears briefly)
- [ ] Show the **streamed response** appearing word-by-word in the chat
- [ ] Highlight a **`[mm:ss]` timestamp link** in the answer (e.g., `[01:23]`, rendered in blue)
- [ ] **Click the timestamp**
- [ ] Show the **video seeking to that exact moment** (timeline scrubber jumps, video pauses/plays at the cited moment)
- [ ] VOICEOVER (cont.): *"Every answer cites moments in the video, and you can click any timestamp to jump straight to that part. No more scrubbing through the timeline."*

---

### Segment 4: Frame Capture + Multimodal (0:30–0:45)

**VOICEOVER:**  
> "Prism also lets you capture what's on screen right now and ask about it directly."

**ON-SCREEN:**
- [ ] Show the **camera icon button** in the chat input area (next to the send button)
- [ ] Click the camera icon
- [ ] A small **frame thumbnail** appears in the input field (showing the current video frame)
- [ ] Type a question like "What's happening in this frame?" or "Describe the action"
- [ ] Send the message
- [ ] Show the **streamed response** describing visual details from the captured frame
- [ ] VOICEOVER (cont.): *"So you can ask about visuals, not just the transcript. This is perfect for 'What's happening on screen right now?' questions."*

---

### Segment 5: Spoiler-Safe Toggle (0:45–0:60)

**VOICEOVER:**  
> "Got concerns about spoilers? Use the spoiler-safe toggle. It restricts the AI to only the part of the video you've watched so far."

**ON-SCREEN:**
- [ ] Advance the video to roughly **30% through** (use the progress bar; keep sidebar visible)
- [ ] In the sidebar, locate the **spoiler-safe toggle** (checkbox or switch, off by default)
- [ ] Leave it **OFF** and ask a question about the *ending* or a *later part* of the video (e.g., "What happens at the end?")
- [ ] Show the response (may include spoilers)
- [ ] Now **click the toggle to turn it ON** (checkbox becomes checked; UI shows it's active)
- [ ] Ask the same question again (or a different ending-spoiler question)
- [ ] Show the **new response** that acknowledges the playhead position: *"I can only see up to [mm:ss], so I can't tell you about the ending yet."*
- [ ] VOICEOVER (cont.): *"The extension respects your position in the video and won't spoil anything ahead."*

---

### Segment 6: Quiz Mode + Reveal (0:60–0:75)

**VOICEOVER:**  
> "Want to test your knowledge? Click 'Quiz me' to generate a quick comprehension quiz."

**ON-SCREEN:**
- [ ] Look for the **"Quiz me"** button (usually in the chat area, input section, or a menu icon)
- [ ] Click **"Quiz me"**
- [ ] Show the spinner briefly, then a **quiz card** renders with 5 multiple-choice questions
- [ ] For the first question, click one of the answer choices (e.g., "B")
- [ ] The choice is highlighted (selected state visible)
- [ ] Click the **"Reveal"** button (or it auto-appears)
- [ ] Show the **correct answer highlighted** (green, checkmark, or clear marker)
- [ ] A **`[mm:ss]` timestamp link** appears below the correct answer (citation)
- [ ] Click the timestamp and show the **video seeking to the cited moment** (proving the quiz cites the transcript)
- [ ] VOICEOVER (cont.): *"Each quiz question has a timestamp citation, so you can verify the answer right in the video. Great for learning and retention."*

---

### Segment 7: Chat Persistence + Second Video (0:75–0:85) *Optional; can skip if tight on time*

**VOICEOVER:**  
> "Your chat history is saved per video. Switch to a different YouTube video and the chat resets—but if you come back, your conversation is restored."

**ON-SCREEN:**
- [ ] In the YouTube sidebar or recommendations, click a **different video**
- [ ] Show the Prism chat clearing (empty state with new suggested questions)
- [ ] (Optional) Navigate back to the first video (via browser history or search)
- [ ] Show the **original chat restored** (previous questions and answers still there)

---

### Segment 8: Closing + Call-to-Action (0:85–0:90)

**VOICEOVER:**  
> "Prism turns your favorite videos into interactive study partners. Get your free Gemini API key at aistudio.google.com/apikey, set it in the Prism options, and you're ready to explore any video with AI."

**ON-SCREEN:**
- [ ] (Optional) Show the **Options page** briefly (API key field + "Test connection" button)
- [ ] Final shot: collapsing sidebar back to the tab (or screenshot of the video with Prism expanded)
- [ ] Text overlay (optional): *"Prism — Ask. Learn. Seek."* or *"Available on GitHub: [link]"*

---

## Timing Breakdown

| Segment | Duration | Content |
|---------|----------|---------|
| Intro + Load | 0:00–0:06 | What is Prism, show extension icon |
| Sidebar + Suggestions | 0:06–0:15 | Expand, show suggested questions |
| Timestamps + Seek | 0:15–0:30 | Ask, stream answer, click timestamp, seek |
| Frame Capture | 0:30–0:45 | Camera button, frame thumbnail, visual answer |
| Spoiler-Safe | 0:45–0:60 | Toggle, show restricted context |
| Quiz Mode | 0:60–0:75 | Quiz me, reveal, citation seek |
| Chat Persistence | 0:75–0:85 | (Optional) Switch videos, restore chat |
| Closing | 0:85–0:90 | Call-to-action, API key + GitHub |

**Total:** ~90 seconds (89–91 sec acceptable)

---

## Recording Notes

1. **Audio:** Speak clearly and at a natural pace. Record voiceover separately and sync with video afterward for best quality.
2. **Cursor visibility:** Make sure the mouse cursor is visible throughout (or hide it consistently).
3. **Transitions:** Use smooth scene cuts (fade, cross-dissolve) between segments.
4. **Captions:** Optionally add on-screen text labels (e.g., "Timestamp Citations", "Frame Capture", "Spoiler-Safe Toggle") at the start of each segment.
5. **Music:** Optional background music (royalty-free, ~60–80 dB, under voiceover) to keep energy up.
6. **Performance:** If the extension is slow, trim wait time by editing (speed up the "loading" moment) rather than re-recording.
7. **Video quality:** Aim for 1080p or higher. Prism's sidebar should be clearly readable.

---

## Troubleshooting During Recording

| Issue | Solution |
|-------|----------|
| Suggested questions don't appear | Wait 3–5 sec; they are generated on first load. Or refresh page. |
| Timestamp not clickable | Ensure answer is fully rendered. Try clicking another timestamp. |
| Frame capture button missing | Check that sidebar is fully expanded (380px). Camera button is in input area. |
| Quiz mode doesn't load | Ensure sufficient context (long enough video). Click "Quiz me" once per video. |
| Video doesn't seek to timestamp | Confirm video is not in a restricted state (some YT videos block seeking). Try a different video. |
| Extension not visible | Refresh YouTube page; check `chrome://extensions` that Prism is enabled. |

---

## Post-Recording Checklist

- [ ] Total runtime is 85–95 seconds (measure with editor)
- [ ] All four differentiators are shown clearly
- [ ] Voiceover is audible and synchronized with on-screen actions
- [ ] No console errors visible (DevTools not in shot, or minimized)
- [ ] No API keys or personal info visible on screen
- [ ] Video quality is 1080p or better
- [ ] File is saved as `.mp4` or `.webm` for easy sharing

---
