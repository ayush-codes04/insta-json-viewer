# insta-json-viewer

Convert Instagram **messages export** JSON files (`message_1.json`, etc.) into a clean, readable HTML chat viewer—100% locally in your browser, with no backend or uploads.

> **Scope:** This only works for Instagram **messages/DM JSON exports**. It won't parse other export categories like followers, posts, saved items, or profile data.

## Features

- **Chronological rendering** with date dividers and timestamps
- **Meta encoding fix** for Mojibake / UTF-8 export strings
- **Media support** for photos, GIFs, videos, audio/voice notes, and shared links
- **Reactions & doodles** (including emoji reactions and sticker/doodle reactions)
- **Call duration notes** on call-ended entries
- **Adaptive themes** (dark default + automatic light mode via `prefers-color-scheme`)
- **Export to HTML** via **Save HTML Chat** to download a formatted copy

## Project Structure

```text
insta-json-viewer/
    ├── index.html
    ├── standalone.html # All-in-one file (HTML + CSS + JS mixed together)
    ├── css/
    │ └── style.css
    ├── js/
    │ └── viewer.js
    ├── .gitignore
    ├── LICENSE
    └── README.md
```


## Expected Media Folder Layout

```text
If you don't edit resolveMediaPath(), keep the viewer near your export files like this:

**Doodles / stickers (from messages/photos/):** expected at ../photos/<file> relative to the viewer (or adjust if your export puts it elsewhere).

**Chat media (photos/, audio/, videos/, gifs/):** expected alongside the viewer (for example, inside photos/<chat_folder>/photos/ or photos/, audio/, videos/, gifs/ depending on how you arrange your export).

Simply, it should be like this:
    messages/
    ├── photos/ # Doodles, stickers, and group icons (../photos/)
    └── <chat_folder>/
        ├── message_1.json
        ├── photos/     # Chat images
        ├── videos/     # Chat videos
        ├── audio/      # Voice notes
        └── gifs/       # GIFs
```
