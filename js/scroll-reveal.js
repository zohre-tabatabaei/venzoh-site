(() => {
    // The page is rendered by React. Classes added before React has taken over make it report a
    // mismatch with the server's HTML, so the work below starts on its "vz:hydrated" signal
    // (see HydrationSignal.tsx), or after a short wait if that signal never comes.
    let begun = false;
    const begin = () => {
        if (begun) return;
        begun = true;
        start();
    };
    if (window.__vzHydrated) begin();
    else {
        document.addEventListener('vz:hydrated', begin, { once: true });
        window.setTimeout(begin, 3000);
    }

    function start() {
        // Progressive enhancement: without support or JS, all content stays visible.
        if (!document.querySelector('.work-page, .vz-home')) {
            document.documentElement.dataset.revealStatus = 'none';
            return;
        }

        let scrollIndicatorTimer;
        window.addEventListener('scroll', () => {
            document.body.classList.add('is-scrolling');
            window.clearTimeout(scrollIndicatorTimer);
            scrollIndicatorTimer = window.setTimeout(() => {
                document.body.classList.remove('is-scrolling');
            }, 700);
        }, { passive: true });

        if (!('IntersectionObserver' in window)) {
            document.documentElement.dataset.revealStatus = 'unsupported';
            return;
        }
        // This site intentionally uses the same entrance behavior as its homepage.
        document.documentElement.dataset.revealStatus = 'active';

        const selector = [
            '.work-page > .work-heading',
            '.work-section-title', '.project-card', '.work-upcoming',
            '.work-contact',
            '.services-hero > *', '.services-section-heading', '.service-card',
            '.levels-breadcrumb', '.levels-hero > *', '.levels-next-step > *',
            '.engagement-principle', '.engagement-card', '.engagement-pricing-note', '.optional-modules > *',
            '.services-stack', '.services-process > li',
            '.also-grid > li', '.services-visual-map',
            '.plans-demo-note', '.milestone-table-wrap', '.scope-clarity',
            '.phase-chart', '.proposal-actions', '.proposal-timeline > li',
            '.contact-form-heading', '.contact-form',
            '.privacy-sections > section',
            '.services-proposal > *',
            '.services-questions > div:first-child', '.services-questions details',
            '.about-hero > *', '.about-story > *', '.about-section-heading',
            '.about-timeline-grid > article', '.about-focus-grid > article',
            '.about-principles > *',
            '.case-breadcrumb', '.case-hero > *', '.case-image', '.case-visual-note',
            '.case-sections', '.case-overview > div',
            '.case-section:not(.case-overview):not(#next) > .home-eyebrow',
            '.case-section:not(.case-overview):not(#next) > h2',
            '.case-feature-grid > article', '.case-decisions > div',
            '.case-stage', '.case-section#next', '.case-related',
            '.proposal-hero > *', '.proposal-snapshot > *',
            '.proposal-section > .proposal-heading', '.proposal-card',
            '.proposal-deliverables > *', '.proposal-responsibilities > *',
            '.proposal-terms > *', '.proposal-note',
            // Homepage
            '.vz-hero-copy > *', '.vz-hero-visual', '.vz-facts > div',
            '.vz-section-head', '.vz-show', '.vz-pillars > article',
            '.vz-about-inner > *', '.vz-steps > li'
        ].join(',');
        // The openings enter by CSS as soon as the page arrives (scroll-reveal.css); keep in step.
        const opening = [
            '.work-page > .work-heading',
            '.services-hero > *', '.levels-breadcrumb', '.levels-hero > *', '.about-hero > *',
            '.contact-breadcrumb', '.contact-hero > *',
            '.case-breadcrumb', '.case-hero > *', '.proposal-hero > *',
            '.vz-hero-copy > *', '.vz-hero-visual'
        ].join(',');
        const candidates = Array.from(document.querySelectorAll(selector));
        // Never animate a block twice through both itself and a selected ancestor.
        const targets = candidates.filter(element =>
            !candidates.some(parent => parent !== element && parent.contains(element))
        );
        let observer;

        function reveal(element) {
            element.classList.remove('is-pending');
            if (observer) observer.unobserve(element);
        }

        function revealAll() {
            targets.forEach(reveal);
            if (observer) observer.disconnect();
        }

        try {
            const root = document.documentElement;
            observer = new IntersectionObserver(entries => {
                // On the homepage nothing is revealed while the opening animation is still playing.
                if (root.classList.contains('vz-intro-active')) return;
                entries.forEach(entry => {
                    if (entry.isIntersecting) reveal(entry.target);
                });
            }, { threshold: 0, rootMargin: '0px 0px -24px 0px' });

            const initialTargets = [];

            function holdBackBelowFold(block, depth) {
                if (depth > 4 || block.matches('table, svg, details, a, button')) return;
                Array.from(block.children).forEach(child => {
                    const box = child.getBoundingClientRect();
                    if (box.height === 0) return;
                    if (box.top >= window.innerHeight) {
                        child.classList.add('scroll-reveal', 'is-pending');
                        observer.observe(child);
                        targets.push(child);
                    } else if (box.bottom > window.innerHeight) {
                        holdBackBelowFold(child, depth + 1);
                    }
                });
            }

            const introPlaying = root.classList.contains('vz-intro-active');
            // Blocks on the first screen, after a fresh load or a reload: CSS has kept them hidden
            // until now (scroll-reveal.css), and they rise in with the opening.
            const entering = [];
            [...targets].forEach(element => {
                // Preserve previously passed sections on restored scroll positions.
                if (element.getBoundingClientRect().bottom <= 0) return;
                const box = element.getBoundingClientRect();
                if (!introPlaying && box.top < window.innerHeight && box.bottom > 0) {
                    if (!element.matches(opening)) {
                        element.classList.add('scroll-reveal', 'is-pending');
                        entering.push(element);
                    }
                    // A tall block that runs past the first screen enters as one, but whatever
                    // of it lies below still rises in, so scrolling reads the same on every block.
                    holdBackBelowFold(element, 0);
                    return;
                }
                element.classList.add('scroll-reveal', 'is-pending');
                observer.observe(element);

                // Behind the intro, the first screen is revealed once the intro ends.
                if (box.top < window.innerHeight && box.bottom > 0) {
                    initialTargets.push(element);
                }
            });

            // Keyboard navigation must never land inside invisible content.
            document.addEventListener('focusin', event => {
                const block = event.target.closest('.scroll-reveal.is-pending');
                if (block) reveal(block);
            });
            // Establish the starting pose, then reveal the first viewport immediately —
            // on the homepage, only once its opening animation has finished.
            if (targets.length) targets[0].getBoundingClientRect();
            if (root.classList.contains('vz-intro-active')) {
                let started = false;
                // Reveal whatever is on screen when the intro ends (the visitor may have scrolled meanwhile).
                const start = () => {
                    if (started) return;
                    started = true;
                    targets.filter(element => {
                        const box = element.getBoundingClientRect();
                        return element.classList.contains('is-pending') && box.top < window.innerHeight && box.bottom > 0;
                    }).forEach(reveal);
                };
                document.addEventListener('vz:intro-done', start, { once: true });
                window.setTimeout(start, 6000); // safety net if the intro never reports back
            } else {
                initialTargets.forEach(reveal);
                // one after the other, like the lines of the opening
                entering.forEach((element, index) => {
                    element.style.transitionDelay = `${0.08 + Math.min(index, 4) * 0.08}s`;
                    element.addEventListener('transitionend', () => {
                        element.style.transitionDelay = '';
                    }, { once: true });
                    reveal(element);
                });
            }
        } catch {
            revealAll();
        }
    }
})();
