// Shared modal helper functions used by admin pages
// Inject namespaced CSS once to prevent application styles from overriding overlay
(function injectModalStyles() {
    if (document.getElementById('clw-modal-styles')) return;
    const css = `
        .clw-modal-overlay { position: fixed; z-index: 22000 !important; left: 0; top: 0; width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; background-color: rgba(0,0,0,0.55) !important; }
        .clw-modal-container { max-width: 700px; width: 92%; background: #fff; border-radius: 10px; box-shadow: 0 24px 80px rgba(0,0,0,0.45); overflow: hidden; }
        .clw-modal-content { padding: 0; }
        .clw-modal-header { padding: 12px 16px; color: #fff; }
        .clw-modal-body { padding: 16px; }
        .clw-modal-footer { display:flex; gap:10px; justify-content:flex-end; padding:12px 16px; }
        .clw-modal-close-btn { cursor: pointer; border: none; background: transparent; font-size: 18px; }
    `;
    const style = document.createElement('style');
    style.id = 'clw-modal-styles';
    style.appendChild(document.createTextNode(css));
    document.head.appendChild(style);
})();

function createOverlay() {
    const overlay = document.createElement('div');
    overlay.className = 'clw-modal-overlay';
    overlay.tabIndex = -1;
    overlay.addEventListener('click', function(e) {
        // clicking outside modal content closes overlay
        if (e.target === overlay) overlay.remove();
    });
    return overlay;
}

function buildContainer(title, headerColorHex) {
    const container = document.createElement('div');
    container.className = 'clw-modal-container';
    container.innerHTML = `
        <div class="clw-modal-content">
            <div class="clw-modal-header" style="background: ${headerColorHex || '#2563eb'};">
                <div style="display:flex; align-items:center; justify-content:space-between;">
                    <h3 style="margin:0; font-size:16px;">${title}</h3>
                    <button class="clw-modal-close-btn" aria-label="Close">&times;</button>
                </div>
            </div>
            <div class="clw-modal-body"></div>
            <div class="clw-modal-footer"></div>
        </div>
    `;
    // wire close button
    const closeBtn = container.querySelector('.clw-modal-close-btn');
    closeBtn.addEventListener('click', () => {
        const overlay = container.closest('.clw-modal-overlay');
        if (overlay) overlay.remove();
    });
    return container;
}

function showConfirmModal(title, message, onConfirm) {
    const overlay = createOverlay();
    const container = buildContainer(title, '#f59e0b');
    container.querySelector('.clw-modal-body').innerHTML = message;
    const footer = container.querySelector('.clw-modal-footer');

    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'btn btn-secondary';
    cancelBtn.textContent = 'Cancel';
    cancelBtn.addEventListener('click', () => overlay.remove());

    const okBtn = document.createElement('button');
    okBtn.className = 'btn btn-primary';
    okBtn.textContent = 'OK';
    okBtn.addEventListener('click', function() {
        try { onConfirm(); } catch (e) { console.error(e); }
        overlay.remove();
    });

    footer.appendChild(cancelBtn);
    footer.appendChild(okBtn);
    overlay.appendChild(container);
    document.body.appendChild(overlay);
    // focus the OK button for accessibility
    setTimeout(() => okBtn.focus(), 10);
}

function showInputModal(title, message, placeholder, onSubmit) {
    const overlay = createOverlay();
    const container = buildContainer(title, '#ef4444');
    const body = container.querySelector('.clw-modal-body');
    body.innerHTML = `${message}<textarea id="inputModalTextarea" class="form-control" rows="4" placeholder="${placeholder}" style="width:100%; margin-top:12px; padding:10px; border:1px solid #e5e7eb; border-radius:6px;"></textarea>`;
    const footer = container.querySelector('.clw-modal-footer');

    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'btn btn-secondary';
    cancelBtn.textContent = 'Cancel';
    cancelBtn.addEventListener('click', () => overlay.remove());

    const okBtn = document.createElement('button');
    okBtn.className = 'btn btn-danger';
    okBtn.textContent = 'OK';
    okBtn.addEventListener('click', function() {
        const value = body.querySelector('#inputModalTextarea').value;
        overlay.remove();
        try { onSubmit(value); } catch (e) { console.error(e); }
    });

    footer.appendChild(cancelBtn);
    footer.appendChild(okBtn);
    overlay.appendChild(container);
    document.body.appendChild(overlay);
    setTimeout(() => body.querySelector('#inputModalTextarea').focus(), 80);
}

function showAlertModal(title, message) {
    const overlay = createOverlay();
    const container = buildContainer(title, '#2563eb');
    container.querySelector('.clw-modal-body').innerHTML = `<p style="margin:0; font-size:14px;">${message}</p>`;
    const footer = container.querySelector('.clw-modal-footer');
    const okBtn = document.createElement('button');
    okBtn.className = 'btn btn-primary';
    okBtn.textContent = 'OK';
    okBtn.addEventListener('click', () => overlay.remove());
    footer.appendChild(okBtn);
    overlay.appendChild(container);
    document.body.appendChild(overlay);
    setTimeout(() => okBtn.focus(), 10);
}

// Export these to global for legacy compatibility
window.showConfirmModal = window.showConfirmModal || showConfirmModal;
window.showInputModal = window.showInputModal || showInputModal;
window.showAlertModal = window.showAlertModal || showAlertModal;
