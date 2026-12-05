
/* --- Guide Modal Control --- */
function openGuideModal() {
    const modal = document.getElementById('guide-modal-overlay');
    if (modal) {
        modal.style.display = 'flex';
        document.body.style.overflow = 'hidden';
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }
}
function closeGuideModal() {
    const modal = document.getElementById('guide-modal-overlay');
    if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = '';
    }
}
function handleGuideOverlayClick(e) {
    if (e.target && e.target.id === 'guide-modal-overlay') {
        closeGuideModal();
    }
}
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeGuideModal();
});
