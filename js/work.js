// Match the closed card's height without stretching when its details expand.
(() => {
    const cards = document.querySelectorAll('.project-card');

    function sizePreviews() {
        cards.forEach(card => {
            const preview = card.querySelector('.project-preview, .project-identity');
            const information = card.querySelector('.project-information');
            if (!preview || !information) return;

            preview.style.height = '';
            if (window.matchMedia('(max-width: 700px)').matches) return;

            const closedInformation = information.cloneNode(true);
            closedInformation.querySelectorAll('details').forEach(details => {
                details.open = false;
            });
            closedInformation.setAttribute('aria-hidden', 'true');
            closedInformation.inert = true;
            Object.assign(closedInformation.style, {
                position: 'fixed',
                visibility: 'hidden',
                pointerEvents: 'none',
                top: '0',
                left: '0',
                width: `${information.getBoundingClientRect().width}px`
            });
            card.appendChild(closedInformation);
            const height = Math.max(
                preview.getBoundingClientRect().height,
                closedInformation.getBoundingClientRect().height
            );
            closedInformation.remove();
            preview.style.height = `${Math.ceil(height)}px`;
        });
    }

    let pendingFrame;
    function scheduleSizing() {
        cancelAnimationFrame(pendingFrame);
        pendingFrame = requestAnimationFrame(sizePreviews);
    }

    sizePreviews();
    window.addEventListener('load', scheduleSizing);
    window.addEventListener('resize', scheduleSizing);
    if (document.fonts) document.fonts.ready.then(scheduleSizing);
})();
