'use strict';

/* ============================================================
   SMARTHIRE – script.js  (full upload-to-results flow)
   ============================================================ */


/* ── Navbar: scroll-to-opaque ────────────────────────────── */
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 40);
}, { passive: true });

/* ── Hamburger menu ──────────────────────────────────────── */
const hamburger = document.getElementById('hamburger');
const navMenu = document.getElementById('nav-menu');
let menuOpen = false;

hamburger.addEventListener('click', () => {
    menuOpen = !menuOpen;
    hamburger.classList.toggle('open', menuOpen);
    hamburger.setAttribute('aria-expanded', menuOpen);
    navMenu.classList.toggle('open', menuOpen);
});

navMenu.querySelectorAll('.nav-link, .nav-cta').forEach(link => {
    link.addEventListener('click', closeMenu);
});

document.addEventListener('click', e => {
    if (menuOpen && !navMenu.contains(e.target) && !hamburger.contains(e.target)) closeMenu();
});

function closeMenu() {
    menuOpen = false;
    hamburger.classList.remove('open');
    hamburger.setAttribute('aria-expanded', 'false');
    navMenu.classList.remove('open');
}

/* ── Active nav link on scroll ───────────────────────────── */
const sections = document.querySelectorAll('section[id]');
const navLinks = document.querySelectorAll('.nav-link');

const sectionObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            navLinks.forEach(l => l.classList.remove('active'));
            const match = document.querySelector(`.nav-link[href="#${entry.target.id}"]`);
            if (match) match.classList.add('active');
        }
    });
}, { threshold: 0.4 });

sections.forEach(s => sectionObserver.observe(s));

/* ── Fade-in on scroll ───────────────────────────────────── */
const fadeEls = document.querySelectorAll('.fade-in');
const fadeObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            fadeObserver.unobserve(entry.target);
        }
    });
}, { threshold: 0.12 });

fadeEls.forEach(el => fadeObserver.observe(el));

/* ===========================================================
   UPLOAD FLOW
   =========================================================== */
const resumeInput = document.getElementById('resumeInput');
const uploadBtn = document.getElementById('uploadBtn');
const browseBtn = document.getElementById('browseBtn');
const uploadZone = document.getElementById('uploadZone');
const uploadModal = document.getElementById('uploadModal');
const umFileName = document.getElementById('umFileName');
const umProgressFill = document.getElementById('umProgressFill');
const umProgressPct = document.getElementById('umProgressPct');
const umTitle = document.getElementById('umTitle');
const umSub = document.getElementById('umSub');
const featureSection = document.querySelector('[data-hidden-until-upload]');

const stepIds = ['s1', 's2', 's3', 's4'];
const stepEls = ['step1', 'step2', 'step3', 'step4'].map(id => document.getElementById(id));

/* Open file picker on button/zone clicks */
uploadBtn?.addEventListener('click', () => resumeInput.click());
browseBtn?.addEventListener('click', (e) => { e.stopPropagation(); resumeInput.click(); });
uploadZone?.addEventListener('click', () => resumeInput.click());
uploadZone?.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') resumeInput.click(); });

/* Drag-and-drop */
uploadZone?.addEventListener('dragover', e => {
    e.preventDefault();
    uploadZone.classList.add('dragover');
});
uploadZone?.addEventListener('dragleave', () => uploadZone.classList.remove('dragover'));
uploadZone?.addEventListener('drop', e => {
    e.preventDefault();
    uploadZone.classList.remove('dragover');
    const file = e.dataTransfer?.files?.[0];
    if (file) processFile(file);
});

/* File selected via input */
resumeInput?.addEventListener('change', () => {
    const file = resumeInput.files?.[0];
    if (file) processFile(file);
});

/* ── Validate & kick off simulation ─────────────────────── */
function processFile(file) {
    const allowed = ['.pdf', '.doc', '.docx'];
    const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
    if (!allowed.includes(ext)) {
        showToast('⚠️ Please upload a PDF, DOC, or DOCX file.', true);
        return;
    }
    if (file.size > 10 * 1024 * 1024) {
        showToast('⚠️ File too large. Max size is 10 MB.', true);
        return;
    }

    /* update upload zone UI */
    uploadZone.classList.add('uploaded');
    uploadZone.querySelector('.uz-title').textContent = `✅ ${file.name}`;
    uploadZone.querySelector('.uz-sub').textContent = `${(file.size / 1024).toFixed(1)} KB — Processing…`;

    /* show modal */
    umFileName.textContent = file.name;
    resetModal();
    uploadModal.removeAttribute('hidden');

    runAnalysisSimulation();
}

/* ── Simulation: 4 steps, each ~600 ms ──────────────────── */
function resetModal() {
    stepEls.forEach((el, i) => {
        el.classList.remove('active', 'done');
        document.getElementById(stepIds[i]).textContent = '⏳';
    });
    umProgressFill.style.width = '0%';
    umProgressPct.textContent = '0%';
    document.querySelector('.upload-modal')?.classList.remove('success');
    umTitle.textContent = 'Analyzing Your Resume…';
    umSub.textContent = 'Our AI is reading your resume against 1,200+ job requirements';
}

async function runAnalysisSimulation() {
    const delays = [700, 650, 750, 600];
    const targets = [22, 50, 78, 100];

    for (let i = 0; i < stepEls.length; i++) {
        stepEls[i].classList.add('active');
        document.getElementById(stepIds[i]).textContent = '⏳';
        await animateProgress(
            i === 0 ? 0 : targets[i - 1],
            targets[i],
            delays[i]
        );
        stepEls[i].classList.remove('active');
        stepEls[i].classList.add('done');
        document.getElementById(stepIds[i]).textContent = '✅';
    }

    /* success state */
    document.querySelector('.upload-modal').classList.add('success');
    umTitle.textContent = '🎉 Analysis Complete!';
    umSub.textContent = 'Your results are ready. Scroll down to see your score.';

    await sleep(900);
    uploadModal.setAttribute('hidden', '');

    /* reveal dashboard */
    revealDashboard();
}

function animateProgress(from, to, duration) {
    return new Promise(resolve => {
        const start = performance.now();
        function tick(now) {
            const t = Math.min((now - start) / duration, 1);
            const val = Math.round(from + (to - from) * easeOutCubic(t));
            umProgressFill.style.width = val + '%';
            umProgressPct.textContent = val + '%';
            if (t < 1) requestAnimationFrame(tick);
            else resolve();
        }
        requestAnimationFrame(tick);
    });
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }

/* ── Reveal dashboard & trigger all animations ───────────── */
function revealDashboard() {
    featureSection.classList.add('revealed');

    /* re-observe newly visible fade-in elements */
    featureSection.querySelectorAll('.fade-in').forEach(el => {
        el.classList.remove('visible');
        fadeObserver.observe(el);
    });

    /* scroll smoothly */
    setTimeout(() => {
        featureSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);

    /* score ring */
    scoreRingObserved = false;
    const scoreRing = document.getElementById('scoreRing');
    if (scoreRing) {
        const so = new IntersectionObserver(entries => {
            if (entries[0].isIntersecting && !scoreRingObserved) {
                scoreRingObserved = true;
                animateScore();
                so.disconnect();
            }
        }, { threshold: 0.4 });
        so.observe(scoreRing);
    }

    /* mini-bars */
    const scoreCard = document.querySelector('.score-card');
    if (scoreCard) {
        scoreCard.classList.remove('visible');
        const bo = new IntersectionObserver(entries => {
            if (entries[0].isIntersecting) {
                scoreCard.classList.add('visible');
                bo.disconnect();
            }
        }, { threshold: 0.3 });
        bo.observe(scoreCard);
    }

    showToast('✅ Resume analyzed! Check your results below.');
}

/* ── Score ring counter animation ────────────────────────── */
const TARGET_SCORE = 82;
let scoreRingObserved = false;

function animateScore() {
    const scoreRingEl = document.getElementById('scoreRing');
    const scoreNumberEl = document.getElementById('scoreNumber');
    if (!scoreRingEl || !scoreNumberEl) return;

    const duration = 1600;
    const startTime = performance.now();

    function tick(now) {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const ease = easeOutCubic(progress);
        const current = Math.round(ease * TARGET_SCORE);
        const deg = (current / 100) * 360;

        scoreNumberEl.textContent = current;
        scoreRingEl.style.background =
            `conic-gradient(var(--steel) ${deg}deg, var(--gray-200) ${deg}deg)`;

        if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
}

/* ── Download Report button ───────────────────────────────── */
const downloadBtn = document.getElementById('downloadBtn');
if (downloadBtn) {
    downloadBtn.addEventListener('click', () => {
        downloadBtn.textContent = '✓ Report Ready!';
        downloadBtn.style.background = 'linear-gradient(135deg,#0d9488,#047857)';
        setTimeout(() => {
            downloadBtn.innerHTML = `
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                    <polyline points="7 10 12 15 17 10"/>
                    <line x1="12" y1="15" x2="12" y2="3"/>
                </svg>
                Download Full Report`;
            downloadBtn.style.background = '';
        }, 2500);
    });
}

/* ── Contact form ─────────────────────────────────────────── */
const contactForm = document.getElementById('contactForm');
if (contactForm) {
    contactForm.addEventListener('submit', e => {
        e.preventDefault();
        showToast('🎉 Message sent! We\'ll get back to you shortly.');
        contactForm.reset();
    });
}

/* ── Toast notification ───────────────────────────────────── */
function showToast(msg, isError = false) {
    document.querySelector('.toast')?.remove();
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = msg;
    Object.assign(toast.style, {
        position: 'fixed',
        bottom: '2rem',
        right: '2rem',
        background: isError
            ? 'linear-gradient(135deg,#dc2626,#b91c1c)'
            : 'linear-gradient(135deg,#1e5070,#5b8fa6)',
        color: '#fff',
        fontFamily: "'Inter',sans-serif",
        fontWeight: '600',
        fontSize: '.9rem',
        padding: '1rem 1.5rem',
        borderRadius: '12px',
        boxShadow: '0 8px 30px rgba(0,0,0,.25)',
        zIndex: '9999',
        transform: 'translateY(20px)',
        opacity: '0',
        transition: 'all .35s cubic-bezier(.4,0,.2,1)',
        maxWidth: 'min(340px,90vw)',
    });
    document.body.appendChild(toast);
    requestAnimationFrame(() => {
        toast.style.transform = 'translateY(0)';
        toast.style.opacity = '1';
    });
    setTimeout(() => {
        toast.style.transform = 'translateY(20px)';
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 400);
    }, 3800);
}