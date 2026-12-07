# Random Words for Zepp OS

A lightweight, silent Zepp OS Mini Program for the **Amazfit Active 2 (Round)** that displays random vocabulary words, full definitions, and pronunciations fetched from your own HTTPS JSON API.

## Features

- **Bring Your Own JSON API:** Configure any public `https://` endpoint directly from the Zepp App settings page—no hardcoded servers or API keys.
- **Zero Text Truncation:** Uses Zepp OS dynamic multiline text measurement (`getTextLayout`) so long words and definitions wrap cleanly across cards without `...` clipping.
- **Color-Coded AMOLED Cards:** Distinct emerald (Word), amber (Definition), and sky-blue (Pronunciation) cards built for high contrast and low battery draw on round OLED screens.
- **Silent, Distraction-Free UX:** Zero vibrations on button taps, refreshes, or warnings—ideal for quick reading anywhere.
- **Instant Startup & Offline View:** Caches the most recent word locally on the watch (`LocalStorage`) and updates widgets in place with minimal CPU overhead.
- **Auto-Hiding Settings Alerts:** Clean companion settings UI with URL validation, active endpoint status, 2-step removal, and 3-second auto-dismissing banners.

## Expected API JSON Format

Your HTTPS `GET` endpoint should return a single random word object per request:

```json
{
  "status": "success",
  "data": {
    "id": 8783,
    "word": "Xystus",
    "definition": "Covered walkway for exercises",
    "pronunciation": "sstus"
  }
}
```

- `status` must equal `"success"`.
- `data.word` and `data.definition` are required.
- `data.pronunciation` is optional (the pronunciation card hides automatically if omitted).

## How It Works

| Component | Runtime | Responsibility |
|---|---|---|
| **Device App** (`page/`) | Amazfit Active 2 | Displays the cached word across dynamic multiline cards and requests fresh words when you tap **Next** or the top logo. |
| **Side Service** (`app-side/`) | Zepp Phone App | Reads the saved HTTPS URL from `settingsStorage`, fetches JSON with a 10-second timeout, validates the payload, and sends sanitized fields over Bluetooth (`@zeppos/zml`). |
| **Settings App** (`setting/`) | Zepp Phone App | Validates and saves your API URL locally on the phone. |

## Required Assets (`assets/default.r/`)

Place transparent 32-bit RGBA PNG icons in `assets/default.r/`:

| File | Size | Purpose |
|---|---|---|
| `icon.png` | `248×248 px` | App launcher & top centered watch logo |
| `ic_word.png` | `36×36 px` | Word card icon |
| `ic_def.png` | `36×36 px` | Definition card icon |
| `ic_pron.png` | `36×36 px` | Pronunciation card icon |
| `ic_next.png` | `32×32 px` | Circular Next button icon (idle) |
| `ic_loading.png` | `32×32 px` | Circular Next button icon (loading) |

## Setup & Installation

### Prerequisites
- **Node.js 24+** (`nvm install 24`)
- **Zeus CLI** (`npm i -g @zeppos/zeus-cli`)
- **Zepp App** signed into the same account used with `zeus login`
- Compatible Zepp OS 3.0+ round watch (tested on **Amazfit Active 2 Round**, 466×466)

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/mskian/zepp-random-words.git
cd zepp-random-words
pnpm install
```

### 2. Authenticate Zeus CLI
```bash
zeus login
zeus status
```

### 3. Enable Developer Mode & Sideload
1. In the Zepp App, open **Profile → Settings → About** and tap the **Zepp logo 7 times**.
2. Run preview mode from the project root:
   ```bash
   zeus preview
   ```
3. In the Zepp App, go to **Profile → [Your Watch] → Developer Mode → Mini Program → + → Scan** and scan the QR code.

## Usage

1. Open **Developer Mode → Mini Program → Random Words → Settings** in the Zepp App.
2. Paste your HTTPS Random Word API URL and tap **Save API URL**.
3. Open **Random Words** on your Amazfit watch to load your first word automatically.
4. Scroll to read long definitions and tap the circular **Next** button (or the top logo) anytime to fetch a new word.

## License

MIT License

