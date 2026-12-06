(function () {
  // ---------- DOM refs ----------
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

  // ---------- constants & state ----------
  const MAX_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
  let currentFile = null;
  let statusTimeout = null;

  // ---------- helpers ----------
  function formatFileSize(bytes) {
    if (bytes === 0) return '0 B';
    const mb = bytes / (1024 * 1024);
    if (mb >= 0.01) return mb.toFixed(2) + ' MB';
    const kb = bytes / 1024;
    return kb.toFixed(1) + ' KB';
  }

  function showStatus(text, type = 'info') {
    if (statusTimeout) {
      clearTimeout(statusTimeout);
      statusTimeout = null;
    }
    statusMessage.textContent = text;
    statusMessage.classList.remove('hidden', 'error', 'success');
    if (type === 'error') statusMessage.classList.add('error');
    if (type === 'success') statusMessage.classList.add('success');

    const timeoutMs = type === 'error' ? 7000 : 5000;
    statusTimeout = setTimeout(() => {
      statusMessage.classList.add('hidden');
      statusTimeout = null;
    }, timeoutMs);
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
    if (!file) {
      resetState();
      return;
    }

    const isSoFile = file.name.toLowerCase().endsWith('.so');
    if (!isSoFile) {
      showStatus(
        `❌ "${file.name}" is not a .so file. Please select a shared library.`,
        'error'
      );
      resetState(true);
      return;
    }

    if (file.size > MAX_SIZE_BYTES) {
      showStatus(
        `❌ File too large (${formatFileSize(file.size)}). Maximum allowed is 10 MB.`,
        'error'
      );
      resetState(true);
      return;
    }

    currentFile = file;

    previewFileName.textContent = file.name;
    previewFileSize.textContent =
      formatFileSize(file.size) +
      ` · ${(file.size / (1024 * 1024)).toFixed(2)} MB`;
    previewFileBadge.textContent = '.so';
    filePreview.classList.remove('hidden');

    uploadBtn.disabled = false;
    showStatus(
      `✅ "${file.name}" ready · ${formatFileSize(file.size)}`,
      'success'
    );
  }

  // ---------- event listeners ----------
  function openFilePicker(e) {
    e.preventDefault();
    fileInput.click();
  }

  browseTrigger.addEventListener('click', openFilePicker);
  dropZone.addEventListener('click', (e) => {
    if (e.target === fileInput) return;
    fileInput.click();
  });

  fileInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0] || null;
    handleFile(file);
  });

  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('drag-over');
  });

  dropZone.addEventListener('dragleave', (e) => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
  });

  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
    const file = e.dataTransfer.files?.[0] || null;
    if (file) {
      fileInput.value = '';
      handleFile(file);
    }
  });

  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => e.preventDefault());

  clearBtn.addEventListener('click', () => {
    resetState();
    showStatus('Cleared. Select a .so file to upload.', 'info');
  });

  uploadBtn.addEventListener('click', () => {
    if (!currentFile) {
      showStatus('No file selected.', 'error');
      return;
    }

    if (currentFile.size > MAX_SIZE_BYTES) {
      showStatus(
        `❌ File exceeds 10 MB limit (${formatFileSize(currentFile.size)}).`,
        'error'
      );
      resetState(true);
      return;
    }

    uploadBtn.disabled = true;
    showStatus(
      `⏳ Uploading "${currentFile.name}" (${formatFileSize(
        currentFile.size
      )})...`,
      'info'
    );

    // Simulated upload — replace this with your real fetch/FormData logic
    setTimeout(() => {
      showStatus(
        `✅ Upload complete! "${currentFile.name}" (${formatFileSize(
          currentFile.size
        )}) was "uploaded" successfully.`,
        'success'
      );
      if (currentFile) uploadBtn.disabled = false;
      else uploadBtn.disabled = true;
    }, 1200);
  });

  window.addEventListener('dragleave', (e) => {
    if (e.relatedTarget === null) dropZone.classList.remove('drag-over');
  });

  // init
  uploadBtn.disabled = true;
  filePreview.classList.add('hidden');
  statusMessage.classList.add('hidden');
})();
