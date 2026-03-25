/**
 * PDF MERGER — app.js
 * Client-side PDF merging using pdf-lib (no upload, no compression)
 * Supports 100+ pages, drag-to-reorder, shuffle, direct download
 */

// ─── State ──────────────────────────────────────────────────────────────────
const state = {
  files: [],        // Array of { id, file, name, size, pageCount }
  mergedBlob: null,
  mergedPageCount: 0,
  dragSrcIndex: null,
};

// ─── DOM Refs ────────────────────────────────────────────────────────────────
const dropZone         = document.getElementById('dropZone');
const fileInput        = document.getElementById('fileInput');
const addMoreInput     = document.getElementById('addMoreInput');
const addMoreBtn       = document.getElementById('addMoreBtn');
const fileListSection  = document.getElementById('fileListSection');
const fileList         = document.getElementById('fileList');
const fileCountBadge   = document.getElementById('fileCount');
const totalPagesTag    = document.getElementById('totalPages');
const shuffleToggle    = document.getElementById('shuffleToggle');
const mergeBtn         = document.getElementById('mergeBtn');
const resetBtn         = document.getElementById('resetBtn');
const resetBtn2        = document.getElementById('resetBtn2');
const progressSection  = document.getElementById('progressSection');
const progressFill     = document.getElementById('progressFill');
const progressLabel    = document.getElementById('progressLabel');
const progressPct      = document.getElementById('progressPct');
const resultSection    = document.getElementById('resultSection');
const resultMeta       = document.getElementById('resultMeta');
const downloadBtn      = document.getElementById('downloadBtn');

// ─── Utilities ───────────────────────────────────────────────────────────────
function uid() {
  return Math.random().toString(36).slice(2, 9);
}

function formatBytes(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

function showToast(msg, type = '') {
  let toast = document.querySelector('.toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.className = `toast ${type}`;
  void toast.offsetWidth;
  toast.classList.add('show');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove('show'), 3200);
}

function setProgress(pct, label) {
  progressFill.style.width = pct + '%';
  progressPct.textContent = Math.round(pct) + '%';
  if (label) progressLabel.textContent = label;
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// ─── Count PDF pages without fully parsing ───────────────────────────────────
async function countPdfPages(file) {
  try {
    const buf = await file.arrayBuffer();
    const pdfDoc = await PDFLib.PDFDocument.load(buf, { ignoreEncryption: false });
    return pdfDoc.getPageCount();
  } catch (e) {
    return '?';
  }
}

// ─── File ingestion ───────────────────────────────────────────────────────────
async function addFiles(fileList) {
  const newFiles = Array.from(fileList).filter(f => f.type === 'application/pdf' || f.name.endsWith('.pdf'));
  if (!newFiles.length) {
    showToast('Please select valid PDF files.', 'error');
    return;
  }

  mergeBtn.disabled = true;
  for (const file of newFiles) {
    const id = uid();
    const entry = { id, file, name: file.name, size: file.size, pageCount: '…' };
    state.files.push(entry);
    renderFileCard(entry);
    // Count pages async
    countPdfPages(file).then(count => {
      entry.pageCount = count;
      const card = document.querySelector(`[data-id="${id}"] .file-card-pages`);
      if (card) card.textContent = count + ' pages';
      updateTotals();
    });
  }

  updateTotals();
  fileListSection.style.display = 'block';
  mergeBtn.disabled = false;
}

function updateTotals() {
  fileCountBadge.textContent = state.files.length;
  const known = state.files.filter(f => typeof f.pageCount === 'number');
  const total = known.reduce((a, f) => a + f.pageCount, 0);
  totalPagesTag.textContent = known.length === state.files.length
    ? total + ' pages total'
    : '… counting pages';
}

// ─── Render file card ─────────────────────────────────────────────────────────
function renderFileCard(entry) {
  const card = document.createElement('div');
  card.className = 'file-card';
  card.dataset.id = entry.id;
  card.draggable = true;

  card.innerHTML = `
    <span class="file-card-drag" title="Drag to reorder">⠿</span>
    <span class="file-card-icon">📄</span>
    <div class="file-card-info">
      <div class="file-card-name" title="${entry.name}">${entry.name}</div>
      <div class="file-card-meta">
        <span>${formatBytes(entry.size)}</span>
        <span class="file-card-pages">${entry.pageCount} pages</span>
      </div>
    </div>
    <button class="file-card-remove" data-id="${entry.id}" title="Remove">✕</button>
  `;

  // Drag-to-reorder
  card.addEventListener('dragstart', onDragStart);
  card.addEventListener('dragover', onDragOver);
  card.addEventListener('dragleave', onDragLeave);
  card.addEventListener('drop', onDrop);
  card.addEventListener('dragend', onDragEnd);

  // Remove button
  card.querySelector('.file-card-remove').addEventListener('click', e => {
    const id = e.currentTarget.dataset.id;
    state.files = state.files.filter(f => f.id !== id);
    card.remove();
    updateTotals();
    if (state.files.length === 0) fileListSection.style.display = 'none';
  });

  document.getElementById('fileList').appendChild(card);
}

// ─── Drag-to-reorder ──────────────────────────────────────────────────────────
function getCardIndex(card) {
  return [...document.getElementById('fileList').children].indexOf(card);
}

function onDragStart(e) {
  state.dragSrcIndex = getCardIndex(e.currentTarget);
  e.currentTarget.classList.add('dragging');
  e.dataTransfer.effectAllowed = 'move';
}

function onDragOver(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
  e.currentTarget.classList.add('drag-over');
}

function onDragLeave(e) {
  e.currentTarget.classList.remove('drag-over');
}

function onDrop(e) {
  e.preventDefault();
  const target = e.currentTarget;
  target.classList.remove('drag-over');
  const destIndex = getCardIndex(target);
  if (state.dragSrcIndex === null || state.dragSrcIndex === destIndex) return;

  // Reorder state.files
  const [moved] = state.files.splice(state.dragSrcIndex, 1);
  state.files.splice(destIndex, 0, moved);

  // Reorder DOM
  const fl = document.getElementById('fileList');
  const cards = [...fl.children];
  const srcCard = cards[state.dragSrcIndex];
  if (state.dragSrcIndex < destIndex) {
    fl.insertBefore(srcCard, target.nextSibling);
  } else {
    fl.insertBefore(srcCard, target);
  }
}

function onDragEnd(e) {
  e.currentTarget.classList.remove('dragging');
  state.dragSrcIndex = null;
  document.querySelectorAll('.file-card').forEach(c => c.classList.remove('drag-over'));
}

// ─── Merge ────────────────────────────────────────────────────────────────────
async function mergePdfs() {
  if (state.files.length < 1) {
    showToast('Add at least one PDF to merge.', 'error');
    return;
  }

  // Show progress
  fileListSection.style.display = 'none';
  resultSection.style.display = 'none';
  progressSection.style.display = 'block';
  setProgress(0, 'Starting merge…');

  try {
    const { PDFDocument } = PDFLib;
    const merged = await PDFDocument.create();
    const doShuffle = shuffleToggle.checked;

    // Step 1: Load all source PDFs and collect page indices
    let pageQueue = []; // { srcDoc, pageIndex }

    for (let i = 0; i < state.files.length; i++) {
      const entry = state.files[i];
      const pct = ((i + 1) / state.files.length) * 40;
      setProgress(pct, `Loading file ${i + 1} of ${state.files.length}: ${entry.name}`);

      const buf = await entry.file.arrayBuffer();
      const srcDoc = await PDFDocument.load(buf);
      const count = srcDoc.getPageCount();

      for (let p = 0; p < count; p++) {
        pageQueue.push({ srcDoc, pageIndex: p });
      }
    }

    const total = pageQueue.length;

    // Step 2: Shuffle if toggled
    if (doShuffle) {
      pageQueue = shuffle(pageQueue);
      setProgress(42, `Shuffling ${total} pages randomly…`);
      await new Promise(r => setTimeout(r, 200));
    }

    // Step 3: Copy pages — group by srcDoc to batch copyPages calls efficiently
    setProgress(45, 'Copying pages…');

    // Group consecutive pages from the same doc for efficiency
    // But since shuffle may mix them, we copy one-by-one using copyPages
    for (let i = 0; i < pageQueue.length; i++) {
      const { srcDoc, pageIndex } = pageQueue[i];

      // pdf-lib API: merged.copyPages(srcDoc, [indices]) returns array of copied pages
      const [page] = await merged.copyPages(srcDoc, [pageIndex]);
      merged.addPage(page);

      const pct = 45 + ((i + 1) / total) * 50;
      setProgress(pct, `Merging page ${i + 1} of ${total}…`);
    }

    setProgress(97, 'Saving final PDF…');
    await new Promise(r => setTimeout(r, 100));

    // Save with no extra compression to preserve original quality
    const mergedBytes = await merged.save({ useObjectStreams: false });
    state.mergedBlob = new Blob([mergedBytes], { type: 'application/pdf' });
    state.mergedPageCount = total;

    setProgress(100, 'Done!');
    await new Promise(r => setTimeout(r, 400));

    // Show result
    progressSection.style.display = 'none';
    resultSection.style.display = 'block';
    resultMeta.textContent = `${total} pages · ${formatBytes(mergedBytes.byteLength)} · ${state.files.length} file${state.files.length > 1 ? 's' : ''} merged${doShuffle ? ' · shuffled' : ''}`;

  } catch (err) {
    console.error('Merge error:', err);
    progressSection.style.display = 'none';
    fileListSection.style.display = 'block';
    showToast('Merge failed: ' + (err.message || 'Unknown error'), 'error');
  }
}

// ─── Download ─────────────────────────────────────────────────────────────────
function downloadMerged() {
  if (!state.mergedBlob) return;
  const url = URL.createObjectURL(state.mergedBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'merged_' + Date.now() + '.pdf';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  showToast('Download started!', 'success');
}

// ─── Reset ────────────────────────────────────────────────────────────────────
function resetAll() {
  state.files = [];
  state.mergedBlob = null;
  state.mergedPageCount = 0;

  document.getElementById('fileList').innerHTML = '';
  fileListSection.style.display = 'none';
  progressSection.style.display = 'none';
  resultSection.style.display = 'none';
  shuffleToggle.checked = false;
  fileInput.value = '';
  addMoreInput.value = '';
  setProgress(0, '');
  showToast('Reset complete.', '');
}

// ─── Drop zone events ─────────────────────────────────────────────────────────
dropZone.addEventListener('dragover', e => {
  e.preventDefault();
  dropZone.classList.add('dragover');
});
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
dropZone.addEventListener('drop', e => {
  e.preventDefault();
  dropZone.classList.remove('dragover');
  addFiles(e.dataTransfer.files);
});
// Fix: label inside dropZone already opens fileInput natively.
// If we also fire fileInput.click() on every dropZone click, the dialog opens
// twice — the first selection gets cancelled, so files only appear on the 2nd try.
// Solution: skip programmatic click when the click came from the label itself.
dropZone.addEventListener('click', e => {
  if (e.target.closest('label')) return;
  fileInput.click();
});

fileInput.addEventListener('change', e => {
  if (!e.target.files.length) return;
  addFiles(e.target.files);
  e.target.value = '';
});
addMoreInput.addEventListener('change', e => {
  if (!e.target.files.length) return;
  addFiles(e.target.files);
  e.target.value = '';
});
addMoreBtn.addEventListener('click', () => addMoreInput.click());

mergeBtn.addEventListener('click', mergePdfs);
downloadBtn.addEventListener('click', downloadMerged);
resetBtn.addEventListener('click', resetAll);
resetBtn2.addEventListener('click', resetAll);
