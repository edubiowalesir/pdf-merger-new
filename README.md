# 📄 PDF Merger

A simple, fast, and **100% client-side** PDF merger tool. No uploads. No compression. No data leaves your browser.

![PDF Merger Screenshot](screenshot.png)

## ✨ Features

- **Merge 100+ page PDFs** — handles large files with ease
- **Zero compression** — output is byte-for-byte faithful to originals
- **Shuffle pages** — randomize page order with one toggle
- **Drag & drop** — reorder files before merging
- **Direct download** — saves merged PDF straight to your system
- **Reset button** — start fresh instantly
- **100% local** — no server, no upload, complete privacy
- **Responsive UI** — works on desktop and mobile

## 🚀 Usage

### Option 1: Open directly (no install needed)
1. Clone or download this repo
2. Open `index.html` in any modern browser
3. That's it!

```bash
git clone https://github.com/rahul65ar/pdf-merger.git
cd pdf-merger
# Open index.html in your browser
```

### Option 2: Serve locally (optional)
```bash
# Using Python
python -m http.server 8080

# Using Node.js
npx serve .

# Using VS Code Live Server extension
# Right-click index.html → Open with Live Server
```

Then visit `http://localhost:8080`

## 📁 Project Structure

```
pdf-merger/
├── index.html      # Main HTML structure
├── style.css       # All styles
├── app.js          # Merge logic (pdf-lib based)
└── README.md       # You're here
```

## 🛠️ How It Works

- Uses **[pdf-lib](https://pdf-lib.js.org/)** (loaded from CDN) for lossless PDF manipulation
- All file reading is done via the **File API** in the browser
- Pages are copied with `copyPagesFrom()` — no re-encoding, no quality loss
- The output blob is saved using a temporary `<a>` download link

## 🔒 Privacy

No file data is ever sent to any server. Everything runs in your browser tab. You can even disconnect from the internet after the page loads.

## 🌐 Browser Support

| Browser | Support |
|---------|---------|
| Chrome 80+ | ✅ Full |
| Firefox 75+ | ✅ Full |
| Edge 80+ | ✅ Full |
| Safari 14+ | ✅ Full |
| Mobile Chrome | ✅ Full |

## 📦 Dependencies

- [pdf-lib v1.17.1](https://pdf-lib.js.org/) — loaded from cdnjs (no npm required)
- [Google Fonts](https://fonts.google.com/) — Manrope + Space Mono (loaded from CDN)

## 🤝 Contributing

Pull requests are welcome! Feel free to:
- Report bugs via Issues
- Suggest features
- Improve accessibility or performance

## 📄 License

MIT License — free to use, modify, and distribute.

---

Made with ❤️ for educators and students.
