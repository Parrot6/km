// ─── Guided tour engine ─────────────────────────────────────────────────────
// Draws a spotlight around a real element on the page and a step bubble
// beside it (Back / Next / Skip). The WORDS and the order of every tour
// live in scripties/tourSteps.js — edit that file to add, change or
// remove steps; this file should rarely need touching.
//
// How a step runs:
//   1. step.page   — go to that page first (e.g. "#trading").
//   2. step.menu   — true opens the side menu for the step; otherwise the
//                    menu is closed. step.click — tap this element first
//                    (open a tab, expand a section).
//   3. step.target — wait up to ~1.5 s for the element to show. If it never
//                    shows (the page changed, it's hidden on phones, the
//                    user has no data yet…) the step is SKIPPED, so a stale
//                    selector never breaks a tour. No target = a centred
//                    card.
//
// Entry points: the floating help parrot (tour for the page you're on,
// else the welcome tour; on/off switch on the Tools page), the Site Tour
// menu item, the Tools page, and a one-time "Take a quick tour?" offer on
// a device's first visit.
// Finished/offered state lives in localStorage (kmTourDone,
// kmTourOffered); Tools > "Show the tour offer again" resets it.
var KmTour = (function () {
    var DONE_KEY = 'kmTourDone';
    var OFFER_KEY = 'kmTourOffered';
    var WAIT_MS = 1500;

    var tourName = null, steps = [], index = 0, runId = 0;
    var els = null, currentTarget = null;

    function tours() { return window.KmTourSteps || {}; }
    function has(name) { var t = tours()[name]; return !!(t && t.steps && t.steps.length); }
    function currentPage() { return (window.location.hash || '#icons').split('/')[0]; }

    // The tour for the page you're on: the first tour whose "page" matches.
    function tourForPage(hash) {
        hash = hash || currentPage();
        var all = tours();
        for (var k in all) if (all[k].page === hash && has(k)) return k;
        return null;
    }

    function readDone() {
        try { return JSON.parse(localStorage.getItem(DONE_KEY) || '{}') || {}; } catch (e) { return {}; }
    }
    function markDone(name) {
        var d = readDone(); d[name] = true;
        try { localStorage.setItem(DONE_KEY, JSON.stringify(d)); } catch (e) { /* storage unavailable */ }
    }

    function build() {
        if (els) return els;
        var blocker = document.createElement('div');
        blocker.id = 'kmTourBlocker';
        var spot = document.createElement('div');
        spot.id = 'kmTourSpot';
        var bubble = document.createElement('div');
        bubble.id = 'kmTourBubble';
        bubble.setAttribute('role', 'dialog');
        bubble.setAttribute('aria-live', 'polite');
        bubble.innerHTML =
            '<div class="kmTourHead"><span class="kmTourCount"></span>' +
            '<button type="button" class="kmTourClose" aria-label="Close tour">×</button></div>' +
            '<div class="kmTourTitle"></div><div class="kmTourText"></div>' +
            '<div class="kmTourButtons"><button type="button" class="kmTourSkip">Skip tour</button>' +
            '<button type="button" class="kmTourHide" title="Hide the helper parrot (turn it back on in Tools)">Hide help</button>' +
            '<span class="kmTourSpacer"></span>' +
            '<button type="button" class="kmTourBack">Back</button>' +
            '<button type="button" class="kmTourNext">Next</button></div>';
        document.body.appendChild(blocker);
        document.body.appendChild(spot);
        document.body.appendChild(bubble);
        bubble.querySelector('.kmTourClose').onclick = function () { stop(false); };
        bubble.querySelector('.kmTourSkip').onclick = function () { stop(false); };
        // Page tours: "Hide help" closes the tour and turns the helper parrot
        // off (same as the switch on Tools, where it can be turned back on).
        bubble.querySelector('.kmTourHide').onclick = function () {
            stop(false);
            if (typeof setHelpWidgetShown === 'function') setHelpWidgetShown(false);
            showHiddenNotice();
        };
        bubble.querySelector('.kmTourBack').onclick = function () { go(index - 1, -1); };
        bubble.querySelector('.kmTourNext').onclick = function () { go(index + 1, 1); };
        blocker.onclick = function (e) { e.stopPropagation(); };
        els = { blocker: blocker, spot: spot, bubble: bubble };
        window.addEventListener('resize', place);
        window.addEventListener('scroll', place, true);
        document.addEventListener('keydown', function (e) {
            if (!tourName) return;
            if (e.key === 'Escape') stop(false);
            else if (e.key === 'ArrowRight') go(index + 1, 1);
            else if (e.key === 'ArrowLeft') go(index - 1, -1);
        });
        return els;
    }

    function visible(el) {
        if (!el) return false;
        var r = el.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) return false;
        var s = window.getComputedStyle(el);
        return s.visibility !== 'hidden' && s.display !== 'none';
    }
    function find(selector) {
        var list;
        try { list = document.querySelectorAll(selector); } catch (e) { return null; }
        for (var i = 0; i < list.length; i++) if (visible(list[i])) return list[i];
        return null;
    }
    function waitFor(selector, id) {
        return new Promise(function (resolve) {
            var start = Date.now();
            (function poll() {
                if (id !== runId) return resolve(null);
                var el = find(selector);
                if (el || Date.now() - start > WAIT_MS) return resolve(el);
                setTimeout(poll, 100);
            })();
        });
    }
    function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

    function menuOpen() {
        var m = document.querySelector('.menu');
        return !!(m && m.classList.contains('showMenu'));
    }
    function setMenu(open) {
        if (typeof toggleMenu !== 'function') return;
        if (open && !menuOpen()) toggleMenu();
        if (!open && menuOpen()) toggleMenu(true);
    }

    // Show step i; dir (+1/-1) is where to keep looking if it gets skipped.
    async function go(i, dir) {
        if (!tourName) return;
        if (i < 0) i = 0;
        if (i >= steps.length) return stop(true);
        var id = ++runId;
        var step = steps[i];
        var navigated = false;
        if (step.page && currentPage() !== step.page) {
            window.location.hash = step.page;
            navigated = true;
        }
        setMenu(step.menu === true);
        if (navigated) await sleep(350);
        else if (step.menu !== undefined) await sleep(250);
        if (id !== runId) return;
        // step.click: tap something first (e.g. open a tab) — skipped quietly
        // if it isn't there.
        if (step.click) {
            var c = await waitFor(step.click, id);
            if (id !== runId) return;
            if (c) { c.click(); await sleep(250); }
        }
        var el = null;
        if (step.target) {
            el = await waitFor(step.target, id);
            if (id !== runId) return;
            if (!el) {
                // Missing element: skip this step, keep going the same way.
                if (dir < 0 && i === 0) return go(1, 1);
                return go(i + (dir || 1), dir || 1);
            }
            // A tall target (a whole list) would be centred on its middle,
            // which can be empty space: show its top instead.
            if (el.getBoundingClientRect().height > window.innerHeight * 0.6) {
                window.scrollBy(0, el.getBoundingClientRect().top - 60);
            } else {
                el.scrollIntoView({ block: 'center', inline: 'nearest' });
            }
            await sleep(50); // let the scroll settle before measuring
        }
        index = i;
        currentTarget = el;
        render(step);
    }

    function render(step) {
        var b = els.bubble;
        b.querySelector('.kmTourCount').textContent = 'Step ' + (index + 1) + ' of ' + steps.length;
        b.querySelector('.kmTourTitle').textContent = step.title || '';
        // Text is our own (tourSteps.js); <b>, <i> and <br> are allowed in it.
        b.querySelector('.kmTourText').innerHTML = step.text || '';
        b.querySelector('.kmTourBack').style.visibility = index === 0 ? 'hidden' : 'visible';
        var last = index === steps.length - 1;
        b.querySelector('.kmTourNext').textContent = last ? 'Done' : 'Next';
        // Page tours (opened from the parrot) show a red "Hide help" instead
        // of "Skip tour"; the welcome tour keeps "Skip tour".
        var isPageTour = !!(tours()[tourName] && tours()[tourName].page);
        var skip = b.querySelector('.kmTourSkip'), hide = b.querySelector('.kmTourHide');
        skip.style.display = isPageTour ? 'none' : '';
        skip.style.visibility = last ? 'hidden' : 'visible';
        hide.style.display = isPageTour ? '' : 'none';
        b.style.display = 'block';
        els.blocker.style.display = 'block';
        place();
        b.querySelector('.kmTourNext').focus({ preventScroll: true });
    }

    // The fixed "menu" button sits over the top-right corner. When a
    // spotlight lands next to it, hide it for that step so the highlight
    // can't be mistaken for the menu.
    function hamburgerNear(r) {
        var h = document.querySelector('.hamburger');
        if (!h || !r) return false;
        var m = 12, hr = h.getBoundingClientRect();
        return !(r.right + m < hr.left || r.left - m > hr.right || r.bottom + m < hr.top || r.top - m > hr.bottom);
    }
    function place() {
        if (!tourName || !els) return;
        var stepNow = steps[index] || {};
        document.body.classList.toggle('kmTourHideMenuBtn',
            !!(currentTarget && !stepNow.menu && hamburgerNear(currentTarget.getBoundingClientRect())));
        var b = els.bubble, spot = els.spot;
        var vw = window.innerWidth, vh = window.innerHeight, pad = 6, gap = 12;
        var narrow = vw < 600;
        b.classList.toggle('kmTourDocked', false);
        if (!currentTarget || !visible(currentTarget)) {
            spot.style.display = 'none';
            els.blocker.classList.add('kmTourDim');
            b.style.left = Math.max(8, (vw - b.offsetWidth) / 2) + 'px';
            b.style.top = Math.max(8, (vh - b.offsetHeight) / 2) + 'px';
            return;
        }
        els.blocker.classList.remove('kmTourDim');
        var r = currentTarget.getBoundingClientRect();
        spot.style.display = 'block';
        spot.style.left = (r.left - pad) + 'px';
        spot.style.top = (r.top - pad) + 'px';
        spot.style.width = (r.width + pad * 2) + 'px';
        spot.style.height = (r.height + pad * 2) + 'px';
        var bw = b.offsetWidth, bh = b.offsetHeight, top;
        if (narrow) {
            // Phones: dock the bubble to the screen edge away from the target.
            b.classList.add('kmTourDocked');
            bh = b.offsetHeight;
            // Judge by the visible top of the target, so a tall list that
            // starts near the top keeps its first rows uncovered.
            var anchor = r.height > vh * 0.6 ? Math.max(r.top, 0) : r.top + r.height / 2;
            top = anchor > vh / 2 ? 8 : vh - bh - 8;
            b.style.left = '8px';
            b.style.top = top + 'px';
            return;
        }
        // placement: "right" puts the bubble beside the target when it fits.
        var step = steps[index] || {};
        if (step.placement === 'right' && r.right + pad + gap + bw < vw - 8) {
            b.style.left = (r.right + pad + gap) + 'px';
            b.style.top = Math.min(Math.max(8, r.top - pad), vh - bh - 8) + 'px';
            return;
        }
        if (r.bottom + gap + bh < vh) top = r.bottom + pad + gap;
        else if (r.top - gap - bh > 0) top = r.top - pad - gap - bh;
        else top = Math.max(8, vh - bh - 8);
        var left = r.left + r.width / 2 - bw / 2;
        left = Math.min(Math.max(8, left), vw - bw - 8);
        b.style.left = left + 'px';
        b.style.top = top + 'px';
    }

    function start(name) {
        if (!has(name)) return false;
        hideOffer();
        build();
        tourName = name;
        // Steps without their own page run on the tour's page.
        var tourPage = tours()[name].page;
        steps = tours()[name].steps.map(function (st) {
            return (st.page || !tourPage) ? st : Object.assign({ page: tourPage }, st);
        });
        go(0, 1);
        return true;
    }

    function stop(finished) {
        if (!tourName) return;
        markDone(tourName);
        var t = tours()[tourName];
        tourName = null; runId++;
        currentTarget = null;
        if (els) {
            els.bubble.style.display = 'none';
            els.spot.style.display = 'none';
            els.blocker.style.display = 'none';
        }
        setMenu(false);
        document.body.classList.remove('kmTourHideMenuBtn');
        // A finished welcome tour can hand off to the page you ended on.
        if (finished && t && t.then && has(t.then)) start(t.then);
    }

    // The help parrot: this page's tour, else the welcome tour.
    function startHere() {
        return start(tourForPage() || 'welcome');
    }

    // ── One-time offer on a device's first visit ──
    function hideOffer() {
        var o = document.getElementById('kmTourOffer');
        if (o) o.remove();
    }
    function showOffer() {
        if (document.getElementById('kmTourOffer') || tourName) return;
        var o = document.createElement('div');
        o.id = 'kmTourOffer';
        o.setAttribute('role', 'dialog');
        o.innerHTML =
            '<div class="kmTourTitle">New here? Take a quick tour</div>' +
            '<div class="kmTourText">About a minute: where every tool is and what it does. ' +
            'You can replay it any time by tapping the help parrot.</div>' +
            '<div class="kmTourButtons"><button type="button" class="kmTourSkip">Not now</button>' +
            '<span class="kmTourSpacer"></span>' +
            '<button type="button" class="kmTourNext">Show me around</button></div>';
        document.body.appendChild(o);
        try { localStorage.setItem(OFFER_KEY, '1'); } catch (e) { /* storage unavailable */ }
        o.querySelector('.kmTourSkip').onclick = hideOffer;
        o.querySelector('.kmTourNext').onclick = function () { start('welcome'); };
    }
    // After "Hide help": tell them where the parrot comes back.
    function showHiddenNotice() {
        hideOffer();
        var o = document.createElement('div');
        o.id = 'kmTourOffer';
        o.setAttribute('role', 'dialog');
        o.innerHTML =
            '<div class="kmTourTitle">Help hidden</div>' +
            '<div class="kmTourText">You can turn it back on any time on the <b>Tools</b> page (the gear), ' +
            'under <b>Help</b> &gt; <b>Show the helper parrot</b>.</div>' +
            '<div class="kmTourButtons"><button type="button" class="kmTourSkip">Go to Tools</button>' +
            '<span class="kmTourSpacer"></span>' +
            '<button type="button" class="kmTourNext">Got it</button></div>';
        document.body.appendChild(o);
        o.querySelector('.kmTourSkip').onclick = function () { hideOffer(); window.location.hash = '#tools'; };
        o.querySelector('.kmTourNext').onclick = hideOffer;
    }
    function popupOpen() {
        var w = document.getElementById('whatsNewPopup');
        return !!(w && visible(w)) || menuOpen();
    }
    function maybeOffer() {
        var offered = null;
        try { offered = localStorage.getItem(OFFER_KEY); } catch (e) { return; }
        if (offered || !has('welcome')) return;
        if (navigator.webdriver) return; // keep automated test runs clean
        var tries = 0;
        (function wait() {
            if (tourName) return;
            if (popupOpen() && tries++ < 120) return setTimeout(wait, 1000);
            showOffer();
        })();
    }
    function resetOffer() {
        try { localStorage.removeItem(OFFER_KEY); localStorage.removeItem(DONE_KEY); } catch (e) { /* storage unavailable */ }
        showOffer();
    }

    $(function () { setTimeout(maybeOffer, 2500); });

    return {
        start: start, stop: stop, startHere: startHere, has: has,
        tourForPage: tourForPage, showOffer: showOffer, resetOffer: resetOffer,
        isRunning: function () { return !!tourName; }, done: readDone
    };
})();
