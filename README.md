# 🌱 StorySeed Studio

An interactive Grade 1 English Writing, Spelling & Phonics game studio built for young learners.

## ✨ Features
- **🌱 Seed Story Adventure (Personal Narrative):** Pick a forest animal buddy (`Dino Pip`, `Bunny Momo`, `Fox Sunny`, `Panda Lulu`) and walk through a 2D side-scrolling forest trail — zooming in from a big topic to a tiny seed moment, planning across 3 pages, sketching with 100+ emojis, bringing characters to life (move, talk, feel, think), and drawing enlarged **Pop-Out Words**.
- **📚 Teaching Book Adventure (Nonfiction):** Choose a topic (or your own custom topic), plan chapters on your fingers, write Twin Sentences, and build **Good Teaching Pictures** for every page (draw or upload a photo + Labels + Arrows + real 2x Zoom-In lens).
- **🚗 Word Crash & Phonics Lab:**
  - **Crash the Parts!:** Split English words into Phonics chunks with whole-word IPA alignment and natural mastered audio.
  - **Say → Slide → Hear → Write:** Stretch sounds slowly and build words tile by tile.
  - **Try It Two Ways:** Practice short vs. long vowels (Magic *e*) with listening quizzes.
- **🎤 Voice & Multimodal Input:** Tap-to-speak voice input on every text box, plus offline handwriting Photo → Text OCR when running the local macOS companion server.
- **📖 My Bookshelf:** Publish illustrated storybooks and teaching books locally in the browser (`localStorage`) with interactive page flipping and zoomable teaching pictures.

## 🚀 Live Static Deployment (GitHub Pages)
StorySeed Studio runs 100% statically on **GitHub Pages** — pre-baked whole-word IPA audio bundles (`assets/phonics/`) are included so Phonics games work identically on iPad, iPhone, Mac, and desktop browsers with zero backend required.

## 💻 Optional Local macOS Mode (Unlimited Dynamic IPA + Offline Vision OCR)
On macOS, you can optionally run the local companion server for live Oxford Dictionary IPA alignment on *any* newly typed English word and offline Apple Vision handwriting OCR:

```bash
swiftc -O mac_phonics.swift -o mac_phonics
swiftc -O mac_ocr.swift -o mac_ocr
python3 server.py
# Open http://localhost:8765/
```
