(function () {
  const MAX_SIZE_BYTES = 10 * 1024 * 1024;

  const dropZone = document.getElementById('dropZone');
  const fileInput = document.getElementById('fileInput');
  const browseTrigger = document.getElementById('browseTrigger');
  const clearBtn = document.getElementById('clearBtn');
  const uploadBtn = document.getElementById('uploadBtn');
  const filePreview = document.getElementById('filePreview');
  const previewFileName = document.getElementById('previewFileName');
  const previewFileSize = document.getElementById('previewFileSize');
  const previewFileBadge = document.getElementById('previewFileBadge');
  const statusMessage = document.getElementById('statusMessage');
  const libraryList = document.getElementById('libraryList');

  let currentFile = null;
  let statusTimeout = null;

  function formatFileSize(bytes) {
    if (bytes === 0) return '0 B';
    const mb = bytes / (1024 * 1024);
    if (mb >= 0.01) return mb.toFixed(2) + ' MB';
    return (bytes / 1024).toFixed(1) + ' KB';
  }

  function showStatus(text, type = 'info') {
    if (statusTimeout) clearTimeout(statusTimeout);
    statusMessage.textContent = text;
    statusMessage.classList.remove('hidden', 'error', 'success');
    if (type === 'error') statusMessage.classList.add('error');
    if (type === 'success') statusMessage.classList.add('success');
    statusTimeout = setTimeout(
      () => statusMessage.classList.add('hidden'),
      type === 'error' ? 7000 : 5000
    );
  }

  function resetState(keepStatus = false) {
    currentFile = null;
    fileInput.value = '';
    filePreview.classList.add('hidden');
    uploadBtn.disabled = true;
    if (!keepStatus) statusMessage.classList.add('hidden');
    dropZone.classList.remove('drag-over');
  }

  function handleFile(file) {
    if (!file) return resetState();

    if (!file.name.toLowerCase().endsWith('.so')) {
      showStatus(`❌ "${file.name}" is not a .so file.`, 'error');
      return resetState(true);
    }
    if (file.size > MAX_SIZE_BYTES) {
      showStatus(`❌ File too large (${formatFileSize(file.size)}). Max 10 MB.`, 'error');
      return resetState(true);
    }

    currentFile = file;
    previewFileName.textContent = file.name;
    previewFileSize.textContent = `${formatFileSize(file.size)} · ${(file.size / (1024 * 1024)).toFixed(2)} MB`;
    previewFileBadge.textContent = '.so';
    filePreview.classList.remove('hidden');
    uploadBtn.disabled = false;
    showStatus(`✅ "${file.name}" ready · ${formatFileSize(file.size)}`, 'success');
  }

  // ---------- load library list ----------
  async function loadLibraries() {
    libraryList.innerHTML = '<div class="empty">Loading…</div>';
    try {
      const res = await fetch('/api/libraries');
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || 'Failed to load');
      if (data.libraries.length === 0) {
        libraryList.innerHTML = '<div class="empty">No libraries uploaded yet.</div>';
        return;
      }
      libraryList.innerHTML = '';
      data.libraries.forEach((lib) => {
        const item = document.createElement('div');
        item.className = 'library-item';
        item.innerHTML = `
          <div class="info">
            <div class="name">${escapeHtml(lib.storedAs)}</div>
            <div class="meta">${lib.sizeMB} MB · ${new Date(lib.uploadedAt).toLocaleString()}</div>
          </div>
          <div class="actions">
            <a class="btn" href="${lib.downloadUrl}">⬇ Download</a>
            <button class="btn btn-danger" data-name="${escapeHtml(lib.storedAs)}">🗑 Delete</button>
          </div>
        `;
        libraryList.appendChild(item);
      });

      libraryList.querySelectorAll('.btn-danger').forEach((btn) => {
        btn.addEventListener('click', () => deleteLibrary(btn.dataset.name));
      });
    } catch (err) {
      libraryList.innerHTML = `<div class="empty">⚠ ${escapeHtml(err.message)}</div>`;
    }
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  async function deleteLibrary(name) {
    if (!confirm(`Delete "${name}"?`)) return;
    try {
      const res = await fetch(`/api/libraries/${encodeURIComponent(name)}`, { method: 'DELETE' });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || 'Delete failed');
      showStatus(`🗑 Deleted "${name}".`, 'success');
      loadLibraries();
    } catch (err) {
      showStatus(`❌ ${err.message}`, 'error');
    }
  }

  // ---------- upload ----------
  async function doUpload() {
    if (!currentFile) return showStatus('No file selected.', 'error');
    if (currentFile.size > MAX_SIZE_BYTES) {
      showStatus('❌ File exceeds 10 MB.', 'error');
      return resetState(true);
    }

    const formData = new FormData();
    formData.append('library', currentFile);

    uploadBtn.disabled = true;
    showStatus(`⏳ Uploading "${currentFile.name}"…`, 'info');

    try {
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        throw new Error(data.error || `Upload failed (${res.status})`);
      }

      showStatus(
        `✅ Uploaded "${data.file.originalName}" · ${data.file.sizeMB} MB`,
        'success'
      );
      resetState(true);
      loadLibraries();
    } catch (err) {
      showStatus(`❌ ${err.message}`, 'error');
      if (currentFile) uploadBtn.disabled = false;
    }
  }

  // ---------- listeners ----------
  browseTrigger.addEventListener('click', (e) => { e.preventDefault(); fileInput.click(); });
  dropZone.addEventListener('click', (e) => { if (e.target !== fileInput) fileInput.click(); });
  fileInput.addEventListener('change', (e) => handleFile(e.target.files?.[0] || null));

  dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('drag-over'); });
  dropZone.addEventListener('dragleave', (e) => { e.preventDefault(); dropZone.classList.remove('drag-over'); });
  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
    const file = e.dataTransfer.files?.[0];
    if (file) { fileInput.value = ''; handleFile(file); }
  });
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => e.preventDefault());

  clearBtn.addEventListener('click', () => {
    resetState();
    showStatus('Cleared.', 'info');
  });

  uploadBtn.addEventListener('click', doUpload);

  // init
  resetState();
  loadLibraries();
})();
