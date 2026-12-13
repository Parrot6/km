// Create Noble from Screenshot: finds trait icons in a game screenshot by
// template matching (OpenCV). Icon scale is estimated per screenshot - see
// estimateIconScale() below. A small offline test suite for this lives in
// screenshot-tests/ (fixtures + expected traits + runner); it is not part
// of the app build and nothing in the app references it. Run it after
// changing anything in this file.
//
// The Additional screenshot input is HIDDEN for now (Matthew, 2026-12-01):
// the control stays in the markup and its code paths stay wired, but the
// row is never shown. Flip this to true to bring it back.
var AdditionalScreenshotEnabled = false;
// Gender combo: "Unknown" is the default/unset form state. A stored
// noble keeps the app's canonical null gender for unset (the builder
// does the same; a literal "Unknown" string would read as a real gender
// to the pairing rules). While a screenshot is loaded and Unknown is
// still chosen, the combo wears a light-red nudge to pick a gender.
function screenshotGenderValue() {
    var sel = document.getElementById('screenshotNobleGenderSelector');
    if (!sel || sel.value == 'Unknown') return null;
    return sel.value;
}
function updateScreenshotGenderHint() {
    var sel = document.getElementById('screenshotNobleGenderSelector');
    if (!sel) return;
    var input = document.getElementById('fileInput2');
    var img = document.getElementById('imageSrc');
    var hasImage = !!((input && input.files && input.files.length > 0)
        || (img && img.src && img.src.indexOf('blob:') === 0));
    sel.classList.toggle('genderUnknownAlert', hasImage && sel.value == 'Unknown');
}
function initializeUploadScreenshot() {
    if (!uploadScreenshotInitialized) {
        let imgElement = document.getElementById('imageSrc');
        let inputElement = document.getElementById('fileInput2');
        inputElement.addEventListener('change', (e) => {
            // A real screenshot was picked: hide the empty-state placeholder
            // backdrop (a separate visual element, never a parser input).
            var placeholder = document.getElementById('screenshotPlaceholder');
            if (placeholder && e.target.files[0]) placeholder.style.display = 'none';
            updateScreenshotGenderHint();
            imgElement.src = URL.createObjectURL(e.target.files[0]);
            let additionalInputElement = document.getElementById('fileInput3');
            additionalInputElement.value = null;
        }, false);
        imgElement.onload = function () {
            clearView(false);
            parseImageSafely(imgElement);
        };

        let imgElement2 = document.getElementById('imageSrc2');
        let additionalInputElement = document.getElementById('fileInput3');
        additionalInputElement.addEventListener('change', (e) => {
            imgElement2.src = URL.createObjectURL(e.target.files[0]);
        }, false);
        imgElement2.onload = function () {
            parseImageSafely(imgElement2, true);
        };


        createAllIconPictures();

        //Create ROLE select
        var temp = document.createDocumentFragment();
        for (var key of Object.keys(Roles)) {
            var opt = document.createElement('option');
            opt.value = Roles[key];
            opt.innerHTML = Roles[key];
            temp.appendChild(opt);
        }
        document.getElementById('screenshotRoleTypeSelector').innerHTML = '';
        document.getElementById('screenshotRoleTypeSelector').appendChild(temp);

        //Create TIER select
        var temp2 = document.createDocumentFragment();
        for (var key of Object.keys(TierQuality)) {
            var opt = document.createElement('option');
            opt.classList = TierQuality[key].toLowerCase();
            opt.value = TierQuality[key];
            opt.innerHTML = TierQuality[key];
            temp2.appendChild(opt);
        }
        document.getElementById('screenshotNobleTierSelector').innerHTML = '';
        document.getElementById('screenshotNobleTierSelector').appendChild(temp2);

        $("#additionalImageResult").hide();
        $("#additionalImageInputRow").hide();
        screenParrotInit();
        uploadScreenshotInitialized = true;
        clearView();
    }
}
//Results
var Inhereted = [];
var Innate = [];

var uploadScreenshotInitialized = false;
var Module = {
    // https://emscripten.org/docs/api_reference/module.html#Module.onRuntimeInitialized
    onRuntimeInitialized() {
        //document.getElementById('status').innerHTML = 'OpenCV.js is ready.';
    }
};
var IconRatio = 1;
function rescaleFrame(frame, scale) {
    let width = frame.shape[1] * scale;
    let height = frame.shape[0] * scale;
    return cv.resize(frame, (width, height), interpolation = cv.INTER_AREA);
}

function getGrayscale(img) {
    return cv.cvtColor(img, cv.COLOR_BGR2GRAY);
}

function getCropped(img, x, y, x2, y2) {
    return img[(x, y), (x2, y2)]
}

// Pixel size the trait templates are rendered at. 136 matches screenshots
// whose icons render at the "reference" size; parseImage re-renders the
// templates at 136 * the estimated icon scale for other screenshots.
var TemplateIconWidth = 136;

function createAllIconPictures() {
    var holder = document.getElementById('hiddenIconHolder');
    var iconWidth = TemplateIconWidth;

    $(".TraitTemplate").remove();

    doList(Combat);
    doList(Interaction);
    doList(Trading);
    doList(Exploration);
    doList(Mining);
    doList(Other);
    doList(Special);

    function doList(rawTraitList) {
        rawTraitList.forEach(row => {
            var cols = row.split(',');
            var name = cols[0];
            // Formidable's display icon is full-bleed art that matches poorly;
            // the parser uses a realigned parser-only template instead.
            let imageUrl = name === "Formidable"
                ? BaseUrl("assets/Templates/icon_lg_traits_formidable_template.png") + "?v=1"
                : BaseUrl("assets/Icons/icon_lg_traits_") + name.toLowerCase().replaceAll('-', '').replaceAll(' ', '').replaceAll('(', '_').replaceAll(')', '').replaceAll('.', '') + IconUrlSuffix;
            var img = document.createElement('img');
            img.id = TrimNameIconPictures(cols[0]) + "HiddenIcon";
            img.setAttribute('data-name', name);
            img.src = imageUrl;
            img.style.width = iconWidth + "px";
            img.classList = "TraitTemplate";
            holder.appendChild(img);
        })
    }

    updateAllIconPictures();
}
function TrimNameIconPictures(name) {
    return name.replaceAll(" ", "").replaceAll("(", "").replaceAll(")", "");
}
function updateAllIconPictures() {
    $(".TraitTemplate").addClass("d-none")
    if (document.getElementById('combatCheckbox').checked) {
        doList(Combat);
        $("#BastardHiddenIcon").removeClass("d-none");
        $("#InbredHiddenIcon").removeClass("d-none");
    }
    if (document.getElementById('interactionCheckbox').checked) doList(Interaction);
    if (document.getElementById('merchantCheckbox').checked) {
        $("#BastardHiddenIcon").removeClass("d-none");
        doList(Trading);
    }
    if (document.getElementById('explorerCheckbox').checked) {
        doList(Exploration);
        $("#BastardHiddenIcon").removeClass("d-none");
        $("#BrightHiddenIcon").removeClass("d-none");
    }
    if (document.getElementById('collierCheckbox').checked) doList(Mining);
    if (document.getElementById('otherCheckbox').checked) doList(Other);
    if (document.getElementById('specialCheckbox').checked) doList([Special[3]]);

    function doList(rawTraitList) {
        rawTraitList.forEach(row => {
            var cols = row.split(',');
            var name = TrimNameIconPictures(cols[0]);
            var id = name + "HiddenIcon";
            $("#" + id).removeClass("d-none");
        })
    }
}

function createScreenshotNoble() {
    var name = document.getElementById('nobleScreenshotName').value;
    if (name == '') {
        alert('Name your noble first!');
        return;
    }
    var playerName = document.getElementById('playerNameInput').value;

    if (playerName == "") {
        // Store the current hash to compare later
        const currentHash = window.location.hash;

        // Navigate to the new hash
        window.location.href = BaseUrl('#tools');

        // Listen for the hashchange event
        window.addEventListener('hashchange', function handler() {
            // Remove the event listener to prevent multiple triggers
            window.removeEventListener('hashchange', handler);

            // Check if the hash has changed to the expected value
            if (window.location.hash === '#tools') {
                alert('Please set your Name on the Tools sheet before creating this noble!');
            }
        }, { once: true }); // 'once: true' auto-removes the listener after one trigger
        return false;
    }
    if (Nobles[name] !== undefined) {
        if (!confirm("Do you want to overwrite " + name + "?")) return;
    }
    var inheretedCopy = {};
    var innateCopy = {};
    Inhereted.forEach(traitName => {
        console.log(traitName);
        var copy = TraitList[traitName].copy(x => { previewTraitBox(x); }, x => { hideNoblePreviewCard(x); });
        inheretedCopy[copy.ID] = copy;
    })
    Innate.forEach(traitName => {
        console.log(traitName);
        var copy = TraitList[traitName].copy(x => { previewTraitBox(x); }, x => { hideNoblePreviewCard(x); });
        innateCopy[copy.ID] = copy;
    })
    Nobles[name] = new Noble(document.getElementById('nobleScreenshotName').value, document.getElementById('screenshotNobleTierSelector').value, inheretedCopy, innateCopy, document.getElementById('screenshotRoleTypeSelector').value, null, null, null, null, null, screenshotGenderValue());
    if (Nobles[name].OnlineTags.Online) delistNoble(Nobles[name], true);
    // No automatic upload on creation: a screenshot-created noble is a
    // local noble; cloud sync shares it with alliance members as usual.
    saveState();
    alert(name + ' Added!');
    clearView();
}

function editScreenshotNoble() {
    var inheretedCopy = {};
    var innateCopy = {};
    Inhereted.forEach(name => {
        var copy = TraitList[name].copy(x => { previewTraitBox(x); }, x => { hideNoblePreviewCard(x); });
        inheretedCopy[copy.ID] = copy;
    });
    Innate.forEach(name => {
        var copy = TraitList[name].copy(x => { previewTraitBox(x); }, x => { hideNoblePreviewCard(x); });
        innateCopy[copy.ID] = copy;
    });
    editNoble(new Noble(document.getElementById('nobleScreenshotName').value, document.getElementById('screenshotNobleTierSelector').value, inheretedCopy, innateCopy, document.getElementById('screenshotRoleTypeSelector').value, null, null, null, null, null, document.getElementById('#screenshotNobleGenderSelector'.value)));
}

// Builds the cropped template mat and its grayscale copy for a template
// <img>, exactly as the main matching loop does. Caller deletes both mats.
function buildScreenshotTemplate(el) {
    let templateImage = cv.imread(el.id);
    let cropAmount = .22;
    let roi = new cv.Rect(templateImage.cols * (cropAmount + .06), templateImage.rows * (cropAmount + .05), templateImage.cols - templateImage.cols * (cropAmount * 2), templateImage.rows - templateImage.rows * ((cropAmount + .04) * 2));
    let cropped = templateImage.roi(roi);
    templateImage.delete();
    let gray = new cv.Mat();
    cv.cvtColor(cropped, gray, cv.COLOR_BGR2GRAY, 0);
    return { color: cropped, gray: gray };
}

// Template matching only finds icons at (very near) the template's pixel
// size, and phones render the game's icons at different sizes even when
// their screenshots have identical dimensions - the scale cannot be
// derived from the screenshot width. So estimate it from the screenshot
// itself: match a spread of the visible templates against a half-size
// copy of the search area at several scales and keep the scale whose
// best anchor scores are highest. Returns 1 when nothing matches well
// enough to trust (the historical behaviour).
function estimateIconScale(sourceImage, templateElements) {
    const scales = [0.72, 0.78, 0.84, 0.90, 0.96, 1.02, 1.08, 1.15, 1.22, 1.30];
    const anchorEls = [];
    const step = Math.max(1, Math.floor(templateElements.length / 4));
    for (let i = 0; i < templateElements.length && anchorEls.length < 4; i += step) {
        anchorEls.push(templateElements[i]);
    }
    if (!anchorEls.length) return 1;
    // Build each anchor's grayscale template once; the scale loop resizes
    // it. An anchor whose image failed to load is skipped, not fatal -
    // with no usable anchors the estimate falls back to 1 as before.
    const anchors = [];
    for (const el of anchorEls) {
        if (!el.naturalWidth) continue;
        try { anchors.push(buildScreenshotTemplate(el)); } catch (ex) { /* unreadable template - not an anchor */ }
    }
    if (!anchors.length) return 1;
    // Probe the anchors against a downscaled copy of the search area,
    // matching WITHOUT a mask (masked matching is drastically slower in
    // OpenCV.js) - the probe only needs each anchor's best score per
    // scale, not a location. A scale's score is the mean of the top-3
    // anchor scores.
    function probe(divisor, scaleList) {
        const small = new cv.Mat();
        cv.resize(sourceImage, small, new cv.Size(Math.round(sourceImage.cols / divisor), Math.round(sourceImage.rows / divisor)), 0, 0, cv.INTER_AREA);
        const smallGray = new cv.Mat();
        cv.cvtColor(small, smallGray, cv.COLOR_BGR2GRAY, 0);
        small.delete();
        const results = [];
        for (const s of scaleList) {
            let scores = [];
            for (const t of anchors) {
                let tw = Math.max(8, Math.round(t.gray.cols * s / divisor));
                let th = Math.max(8, Math.round(t.gray.rows * s / divisor));
                let templ = new cv.Mat();
                cv.resize(t.gray, templ, new cv.Size(tw, th), 0, 0, cv.INTER_AREA);
                let dst = new cv.Mat();
                cv.matchTemplate(smallGray, templ, dst, cv.TM_CCOEFF_NORMED);
                let mm = cv.minMaxLoc(dst);
                scores.push(mm.maxVal);
                templ.delete();
                dst.delete();
            }
            scores.sort((a, b) => b - a);
            let top = scores.slice(0, 3);
            results.push({ s: s, score: top.reduce((a, b) => a + b, 0) / top.length });
        }
        smallGray.delete();
        return results;
    }
    // Two stages: the quarter-size probe over the full grid is cheap but
    // coarse - on soft screenshots (recompressed / downscaled copies, as
    // opposed to the phone's originals) its argmax can sit one grid step
    // below the true scale, and a one-step error costs real traits in the
    // main pass (Joachim's normal view: quarter probe picks 0.78 and 10
    // traits are found; at the true 0.84 it finds 22). Re-probing the
    // winner and its grid neighbours at half size discriminates far more
    // sharply (0.996 vs 0.914 there), so trust the refined result.
    const coarse = probe(4, scales);
    const coarseBest = coarse.reduce((a, b) => b.score > a.score ? b : a);
    const wi = scales.indexOf(coarseBest.s);
    const refineScales = scales.slice(Math.max(0, wi - 1), Math.min(scales.length, wi + 2));
    const refined = probe(2, refineScales);
    const best = refined.reduce((a, b) => b.score > a.score ? b : a);
    anchors.forEach(t => { t.color.delete(); t.gray.delete(); });
    if (best.score < 0.55) return 1;
    return best.s;
}

function waitForTemplateImages() {
    // Resolve from each image's CURRENT state, not only from future
    // events. An image that already finished - loaded OR errored - has
    // complete === true and will never fire load/error again, so waiting
    // for its event can only resolve by timeout: the three Special
    // dungeon-cooldown icons 404 permanently, and every template rebuild
    // used to burn a 4-second timer on them. An image still in flight
    // always settles with load or error while it stays in the document,
    // so the promise below is guaranteed to settle without any timer.
    // (An errored icon is simply an unusable template - the matcher
    // skips elements with no naturalWidth.)
    const imgs = Array.from(document.querySelectorAll('.TraitTemplate'));
    return Promise.all(imgs.map(img => img.complete ? Promise.resolve() : new Promise(res => {
        img.addEventListener('load', res, { once: true });
        img.addEventListener('error', res, { once: true });
    })));
}

async function findText(image) {
    // Never rejects: parseImage awaits this promise to learn the role /
    // threshold for THIS screenshot, so every path through here must
    // settle it - and must still refresh the template pool - or the
    // parse would wait on a promise that never completes. OCR is work
    // in a worker thread; it settles when the work settles, and any
    // failure (worker failed to start, recognize threw) lands in the
    // catch and still runs the finally.
    let worker = null;
    try {
    worker = await Tesseract.createWorker('eng');
    await worker.setParameters({
        tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 ,'
    });
    const ret = await worker.recognize(image, lang = 'eng', config = '--psm 7');
    var text = ret.data.text;
    console.log(text)
    var lines = text.split("\n");
    var name = lines[0].split(" ").filter(a => a.length >= 4);
    var className = lines[1].split(",")[0].split(" ");
    className = className[className.length - 1]
    document.getElementById('nobleScreenshotName').value = name.join(" ");

    $(".screenshotUploadClassCheckbox.autochecked").prop("checked", false);

    var higherThreshhold = .88;
    var standardThreshold = .88;

    document.getElementById('thresholdInput').value = standardThreshold;
    if (text.indexOf("Ranger") > 0 || text.indexOf("Explorer") > 0) {
        document.getElementById('screenshotRoleTypeSelector').value = "Explorer";
        document.getElementById('explorerCheckbox').checked = true;
    }
    else if (text.indexOf("Agent") > 0 || text.indexOf("Merchant") > 0) {
        document.getElementById('screenshotRoleTypeSelector').value = "Merchant";
        document.getElementById('merchantCheckbox').checked = true;
    }
    else if (text.indexOf("Collier") > 0 || text.indexOf("Prospector") > 0 || text.indexOf("Surveyor") > 0) {
        document.getElementById('screenshotRoleTypeSelector').value = "Collier";
        document.getElementById('collierCheckbox').checked = true;
        document.getElementById('thresholdInput').value = .85;
    }
    else if (text.indexOf("Marshal") > 0 || text.indexOf("Captain") > 0 || text.indexOf("Justicar") > 0) {
        document.getElementById('screenshotRoleTypeSelector').value = "Captain";
        document.getElementById('combatCheckbox').checked = true;
    }
    else if (text.indexOf("Knight") > 0 || text.indexOf("Paladin") > 0 || text.indexOf("Sentinel") > 0) {
        document.getElementById('screenshotRoleTypeSelector').value = "Knight";
        document.getElementById('combatCheckbox').checked = true;
    }
    else if (text.indexOf("Subjugator") > 0 || text.indexOf("Conqueror") > 0 || text.indexOf("Vanquisher") > 0) {
        document.getElementById('screenshotRoleTypeSelector').value = "Subjugator";
        document.getElementById('combatCheckbox').checked = true;
    }
    else {
        document.getElementById('combatCheckbox').checked = true;
        document.getElementById('explorerCheckbox').checked = true;
        document.getElementById('merchantCheckbox').checked = true;
        document.getElementById('collierCheckbox').checked = true;
    }

    if (text.indexOf("Mythic") > 0) {
        // The option value is "Mythical" (TierQuality) - setting "Mythic"
        // matches no option and leaves the selector blank.
        document.getElementById('screenshotNobleTierSelector').value = "Mythical";
    }
    if (text.indexOf("Legendary") > 0 || text.indexOf("egendary") > 0) {
        document.getElementById('screenshotNobleTierSelector').value = "Legendary";
    }
    if (text.indexOf("Exceptional") > 0) {
        document.getElementById('screenshotNobleTierSelector').value = "Exceptional";
    }
    if (text.indexOf("Impressive") > 0) {
        document.getElementById('screenshotNobleTierSelector').value = "Impressive";
    }
    if (text.indexOf("Normal") > 0) {
        document.getElementById('screenshotNobleTierSelector').value = "Normal";
    }
    } catch (ex) {
        console.log('Screenshot OCR failed - parsing with the current trait pool.', ex);
    } finally {
        if (worker) {
            try { await worker.terminate(); } catch (ex) { /* already gone */ }
        }
        updateAllIconPictures();

        // Signal completion by adding a flag class to the container
        $('#hiddenIconHolder').addClass('updates-complete');
    }
}

// parseImage's synchronous prologue (cv.imread of the picked file, the
// OCR crop, the frame reads) runs before its async phase's try/finally
// exists - a throw there (undecodable image, OpenCV not ready) used to
// strand the spinner on screen forever. This wrapper is the guarantee:
// whatever the prologue does, a failure is surfaced in the output log
// and every spinner is removed.
function parseImageSafely(imgElement, additional = false) {
    try {
        parseImage(imgElement, additional);
    } catch (ex) {
        console.log(ex);
        const log = document.getElementById('uploadScreenshotOutputLog');
        if (log) log.innerHTML = `<div>Detection failed before it could start: ${ex && ex.message ? ex.message : ex}</div>`;
        document.querySelectorAll('.loading-spinner').forEach(s => s.remove());
    }
}

function parseImage(imgElement, additional = false) {
    const loadingSpinner = document.createElement('div');
    loadingSpinner.className = 'loading-spinner';
    loadingSpinner.innerHTML = '<div class="spinner"></div><div class="loading-spinner-label">Scanning screenshot&hellip;</div>';
    document.body.appendChild(loadingSpinner);

    let original = cv.imread(imgElement);
    var width = original.cols;

    if (!document.querySelector('.TraitTemplate')) {
        createAllIconPictures();
    }

    var ThisElemName = "";
    var SkillName = "";
    //Results
    if (!additional) {
        Inhereted = [];
        Innate = [];
        ThisElemName = "";
        SkillName = "";
    }


    //origin X, origin Y, WIDTH, HEIGHT
    let rect = new cv.Rect(50, original.rows * .2, original.cols - 70, original.rows * .7);
    let sourceImage = original.roi(rect);
    cv.imshow('canvasOutput', sourceImage);

    // let rectTop = new cv.Rect(0, 0, (original.cols * .7), (original.rows * .2));
    let rectTop = new cv.Rect(original.cols * .18, original.rows * .095, original.cols * .6, original.rows * .08);
    let sourceImageTop = original.roi(rectTop);
    let img = new cv.Mat();
    cv.cvtColor(sourceImageTop, img, cv.COLOR_RGBA2GRAY, 0);

    cv.imshow('canvasOutputMask', img);
    let findTextPromise = null;
    if (!additional) {
        findTextPromise = findText(document.getElementById('canvasOutputMask'));
    }

    let mythFrame = cv.imread("mythframe");
    let mythFrame2 = cv.imread("mythframe2");
    let legFrame = cv.imread("legframe");
    let excFrame = cv.imread("excframe");
    let impFrame = cv.imread("impframe");
    let normalFrame = cv.imread("normalframe");

    var idlist = {};


    // Add CSS for the spinner if not already present
    if (!document.getElementById('spinner-styles')) {
        const style = document.createElement('style');
        style.id = 'spinner-styles';
        style.textContent = `
            .loading-spinner {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.5);
                display: flex;
                flex-direction: column;
                justify-content: center;
                align-items: center;
                gap: 12px;
                z-index: 9999;
            }
            .loading-spinner-label {
                color: #f3f3f3;
                font-size: 16px;
            }
            .spinner {
                width: 50px;
                height: 50px;
                border: 5px solid #f3f3f3;
                border-top: 5px solid #3498db;
                border-radius: 50%;
                animation: spin 1s linear infinite;
            }
            @keyframes spin {
                0% { transform: rotate(0deg); }
                100% { transform: rotate(360deg); }
            }
        `;
        document.head.appendChild(style);
    }

    // Remove the spinner when processing is complete - ALL of them, so
    // overlapping parses can never strand one on screen.
    const removeSpinner = () => {
        document.querySelectorAll('.loading-spinner').forEach(s => s.remove());
    };

    const outputLog = document.getElementById("uploadScreenshotOutputLog");
    outputLog.innerHTML = "";
    // Wait for findText to finish before snapshotting the template pool:
    // findText is what sets the role checkboxes (hence which
    // .TraitTemplate elements are visible) and the threshold for THIS
    // screenshot. The previous handshake - a MutationObserver watching
    // for an 'updates-complete' class on #hiddenIconHolder - could miss
    // the signal entirely (class already present from an earlier parse,
    // or the observer's 5s fallback firing before OCR finished) and the
    // parse then ran against a stale pool. Awaiting the promise is the
    // whole handshake: findText never rejects and settles on every
    // path, so this wait completes exactly when the OCR work does -
    // no observer, no timeout.
    const poolReady = findTextPromise ? findTextPromise : Promise.resolve();
    poolReady.then(async () => {
    try {
        let allCandidates = [];
        let idlist = {};

        // estimateIconScale measures scale relative to the templates'
        // CURRENT rendered width, but its result is applied below as an
        // absolute width derived from 136px - so the templates must sit
        // at the 136px reference when the estimate runs. An earlier parse
        // leaves them rebuilt at its own scale; without this reset the
        // next parse's estimate is off by that whole factor and its
        // templates land far from the real icon size (second parses in a
        // session found 0 traits: Collier -> Ranger, Joachim normal ->
        // squished). The rebuild is cheap - the browser has the icon
        // images cached.
        if (TemplateIconWidth !== 136) {
            TemplateIconWidth = 136;
            createAllIconPictures();
            await waitForTemplateImages();
        }

        // Collect all visible template elements upfront
        let elements = $('.TraitTemplate:not(.d-none)').get();

        // Phones render the game's icons at different pixel sizes even at
        // the same screenshot resolution, and template matching is
        // single-scale: estimate this screenshot's icon scale and rebuild
        // the templates at that size before matching (see the
        // screenshot-tests/ suite referenced at the top of this file).
        let iconScale = estimateIconScale(sourceImage, elements);
        if (Math.abs(iconScale - 1) > 0.02) {
            TemplateIconWidth = Math.round(136 * iconScale);
            createAllIconPictures();
            await waitForTemplateImages();
            elements = $('.TraitTemplate:not(.d-none)').get();
            outputLog.innerHTML += `<div>Icon scale ${iconScale.toFixed(2)} - templates rebuilt at ${TemplateIconWidth}px</div>`;
        }

        const BATCH_SIZE = 10; // Process 10 templates at a time (fast progress), then yield for UI

        // One matching pass over a set of template elements at a template
        // size factor (1 = the estimated icon scale). Candidates land in
        // the shared allCandidates list, so a second pass merges into the
        // same global dedup + overlap rules below. When zeroCollector is
        // given, elements that produced no match are collected into it.
        async function matchPass(passElements, passFactor, zeroCollector) {
        const passScale = iconScale * passFactor;
        for (let i = 0; i < passElements.length; i += BATCH_SIZE) {
            const batch = passElements.slice(i, i + BATCH_SIZE);

            for (let elem of batch) {
                var ThisElemName = elem.dataset.name.split("Hidden")[0];
                if (idlist[elem.id]) {
                    continue;
                }
                idlist[elem.id] = true;

                if (!elem.naturalWidth) {
                    // Icon failed to load (missing asset, network error):
                    // it can never match, and cv.imread on it would throw
                    // and abort the whole parse. Skip just this template.
                    console.log(`${ThisElemName} template image unavailable - skipped`);
                    outputLog.innerHTML += `<div>${ThisElemName}: Template image unavailable - skipped</div>`;
                    continue;
                }

                let maskImageOriginal = cv.imread(elem.id);
                if (passFactor !== 1) {
                    let resizedTemplate = new cv.Mat();
                    cv.resize(maskImageOriginal, resizedTemplate, new cv.Size(Math.max(8, Math.round(maskImageOriginal.cols * passFactor)), Math.max(8, Math.round(maskImageOriginal.rows * passFactor))), 0, 0, cv.INTER_AREA);
                    maskImageOriginal.delete();
                    maskImageOriginal = resizedTemplate;
                }
                let cropAmount = .22;
                let rect = new cv.Rect(
                    maskImageOriginal.cols * (cropAmount + .06),
                    maskImageOriginal.rows * (cropAmount + .05),
                    maskImageOriginal.cols - (maskImageOriginal.cols * ((cropAmount - 0.0) * 2)),
                    maskImageOriginal.rows - (maskImageOriginal.rows * ((cropAmount + .04) * 2)));
                let maskImage = maskImageOriginal.roi(rect);

                let templateCols = maskImage.cols;
                let templateRows = maskImage.rows;

                let threshold = parseFloat(document.getElementById('thresholdInput').value);

                let dst = new cv.Mat();
                let mask = new cv.Mat();

                cv.matchTemplate(sourceImage, maskImage, dst, cv.TM_CCOEFF_NORMED, mask);

                let globalMm = cv.minMaxLoc(dst);

                // Threshold + dilate + contours
                let binary = new cv.Mat();
                cv.threshold(dst, binary, threshold, 1.0, cv.THRESH_BINARY);

                let binary8 = new cv.Mat();
                binary.convertTo(binary8, cv.CV_8UC1, 255);

                let kernelSize = Math.max(5, Math.round(21 * passScale));
                let kernel = cv.getStructuringElement(cv.MORPH_ELLIPSE, new cv.Size(kernelSize, kernelSize));
                let dilated = new cv.Mat();
                cv.dilate(binary8, dilated, kernel);

                let contours = new cv.MatVector();
                let hierarchy = new cv.Mat();
                cv.findContours(dilated, contours, hierarchy, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);

                let matches = [];
                for (let j = 0; j < contours.size(); ++j) {
                    let contour = contours.get(j);
                    let boundingRect = cv.boundingRect(contour);

                    let roiRect = new cv.Rect(
                        boundingRect.x,
                        boundingRect.y,
                        boundingRect.width,
                        boundingRect.height
                    );
                    let roi = dst.roi(roiRect);

                    let mm = cv.minMaxLoc(roi);
                    if (mm.maxVal >= threshold) {
                        let globalX = boundingRect.x + mm.maxLoc.x;
                        let globalY = boundingRect.y + mm.maxLoc.y;
                        matches.push({
                            x: globalX,
                            y: globalY,
                            score: mm.maxVal
                        });
                    }

                    roi.delete();
                }

                matches.sort((a, b) => b.score - a.score);

                if (matches.length === 0) {
                    if (zeroCollector) zeroCollector.push(elem);
                    console.log(`${ThisElemName} no match above threshold (best: ${(globalMm.maxVal * 100).toFixed(1)}%)`);
                    outputLog.innerHTML += `<div>${ThisElemName}: No match above threshold (best: ${(globalMm.maxVal * 100).toFixed(1)}%)</div>`;
                } else {
                    console.log(`${ThisElemName} found ${matches.length} distinct candidate(s) above threshold`);
                    outputLog.innerHTML += `<div>${ThisElemName}: Found ${matches.length} distinct candidate(s) above threshold</div>`;
                }

                // Process matches and collect candidates
                for (let match of matches) {
                    let maxPointX = match.x;
                    let maxPointY = match.y;

                    const frameX = maxPointX - (0.5 * templateCols) - 5;
                    const frameY = maxPointY + templateRows + 10;
                    const frameW = 2 * templateCols;
                    const frameH = templateRows;

                    let resultCatagory = 1;
                    let SkillName = ThisElemName + "Normal";

                    // Rarity from the frame's actual colour. Matching the
                    // little frame-arc templates kept confusing the green
                    // (Impressive) and teal (Exceptional) frames, so sample
                    // the frame ring's pixels and classify by hue. Bands
                    // measured on every screenshot-tests fixture (cleanly
                    // separated): gold 33-41, purple 249-286 (red art can
                    // spill to ~311), teal 178-193, green 110-145.
                    //
                    // The verdict comes from ONE ring, never a pool: the
                    // frame band sits at ~0.44-0.49 of the icon size, and
                    // rings inside it sample the icon's ART, whose blue
                    // backgrounds (hue ~185-235) pooled into the old
                    // three-ring median and could outvote the frame -
                    // on squished Joachim a purple-framed Tough/Wise over
                    // blue art pooled to a teal median, the false
                    // Exceptional claim then ate the global dedup slot
                    // and the real Exceptional icon was rejected as a
                    // duplicate. The frame is by construction the
                    // OUTERMOST ring whose samples agree on one hue (the
                    // art inside and the background outside are not a
                    // uniform ring at a frame colour), so scan the rings
                    // outside-in and classify from the first one at
                    // least 75% of whose saturated samples sit within
                    // 20 degrees of its median; failing that, two
                    // adjacent rings reporting the same median hue
                    // corroborate a frame the centre estimate smears
                    // (see the pair scan below). No qualifying ring -
                    // e.g. the grey/silver Impressive frame (Inbred),
                    // whose ring is mostly desaturated - stays
                    // inconclusive and the frame-template matching
                    // below decides instead.
                    let hueRarity = null;
                    let hueSat = null;
                    let paleGold = false;
                    try {
                        let iconSize = (templateCols / 0.56 + templateRows / 0.48) / 2;
                        let ccx = maxPointX - 0.5 * templateCols + iconSize / 2;
                        let ccy = maxPointY - (0.27 / 0.48) * templateRows + iconSize / 2;
                        let ringStats = [];
                        for (let rf of [0.44, 0.455, 0.47, 0.49]) {
                            let ringHues = [];
                            let ringSats = [];
                            for (let deg = 12; deg <= 168; deg += 4) {
                                let ang = deg * Math.PI / 180;
                                let px = Math.round(ccx + rf * iconSize * Math.cos(ang));
                                let py = Math.round(ccy + rf * iconSize * Math.sin(ang));
                                if (px < 0 || py < 0 || px >= sourceImage.cols || py >= sourceImage.rows) continue;
                                let pix = sourceImage.ucharPtr(py, px);
                                let r = pix[0] / 255, g = pix[1] / 255, b = pix[2] / 255;
                                let mx = Math.max(r, g, b), mn = Math.min(r, g, b), dd = mx - mn;
                                if (mx <= 0.22 || dd === 0 || dd / mx <= 0.30) continue;
                                let hue;
                                if (mx === r) hue = 60 * (((g - b) / dd) % 6);
                                else if (mx === g) hue = 60 * ((b - r) / dd + 2);
                                else hue = 60 * ((r - g) / dd + 4);
                                if (hue < 0) hue += 360;
                                ringHues.push(hue);
                                ringSats.push(dd / mx);
                            }
                            if (ringHues.length >= 15) {
                                ringHues.sort((a, b) => a - b);
                                let medHue = ringHues[ringHues.length >> 1];
                                let within = 0;
                                for (let h of ringHues) {
                                    let dh = Math.abs(h - medHue);
                                    if (Math.min(dh, 360 - dh) <= 20) within++;
                                }
                                ringSats.sort((a, b) => a - b);
                                ringStats.push({ rf: rf, medHue: medHue, agree: within / ringHues.length, medSat: ringSats[ringSats.length >> 1] });
                            }
                        }
                        const bandOf = (medHue) =>
                            medHue >= 25 && medHue < 60 ? "Mythical" :
                            medHue >= 95 && medHue < 168 ? "Impressive" :
                            medHue >= 168 && medHue < 210 ? "Exceptional" :
                            medHue >= 235 && medHue < 330 ? "Legendary" : null;
                        // A verdict needs evidence AT the frame: rings
                        // inside 0.455 sample art only, and an icon whose
                        // frame yields almost no saturated samples there
                        // (the grey/silver Impressive frame) has no frame
                        // colour to read - its art must not decide.
                        for (let i = ringStats.length - 1; i >= 0 && !hueRarity; i--) {
                            if (ringStats[i].rf < 0.455 || ringStats[i].agree < 0.75) continue;
                            hueRarity = bandOf(ringStats[i].medHue);
                            if (hueRarity) hueSat = ringStats[i].medSat;
                            // A uniform ring whose median sits in a gap
                            // between bands is not a frame colour - keep
                            // scanning inward.
                        }
                        // Corroboration for a smeared centre: when the
                        // computed centre is a few px off (the realigned
                        // Formidable template guarantees a small offset),
                        // every ring straddles the frame and no single
                        // ring reaches 75% - but two ADJACENT rings still
                        // report the same median hue, because both cross
                        // the same frame band. Two neighbouring rings
                        // agreeing on one in-band median is the frame;
                        // a single colour plateau inside the art does
                        // not survive the outside-in order, since the
                        // frame rings are met first.
                        //
                        // The pair may only CORROBORATE the frame, never
                        // outvote it: the outermost ring sits at the
                        // frame itself, so when its median hue is in a
                        // rarity band, a pair reporting a DIFFERENT hue
                        // is reading the icon's art, not the frame -
                        // Formidable's gold armour is exactly such a
                        // plateau (etta-justicar / etta-panel: the
                        // purple-framed innate Formidable's 0.49 ring
                        // medians 269-272, Legendary, but at 0.40-0.55
                        // agreement no single ring qualifies, and the
                        // 0.47/0.455 pair both cross the gold helm and
                        // called it Mythical at saturation 0.61-0.63,
                        // eating the real FormidableMythical's dedup
                        // slot). When a pair is vetoed, the frame
                        // ring's own median is the verdict: it is the
                        // only read taken AT the frame, and the
                        // alternatives are worse - the frame-template
                        // strips read the same icon Exceptional in
                        // etta-panel (0.69 vs Legendary 0.39) while
                        // the ring median sits at 269, squarely
                        // Legendary, in both Etta screenshots.
                        const frameRing = ringStats.length ? ringStats[ringStats.length - 1] : null;
                        const frameBand = frameRing && frameRing.rf >= 0.455 ? bandOf(frameRing.medHue) : null;
                        let pairVetoedByFrame = false;
                        for (let i = ringStats.length - 2; i >= 0 && !hueRarity; i--) {
                            let outer = ringStats[i + 1], inner = ringStats[i];
                            if (outer.rf < 0.455 || outer.agree < 0.5 || inner.agree < 0.5) continue;
                            let dh = Math.abs(outer.medHue - inner.medHue);
                            if (Math.min(dh, 360 - dh) > 10) continue;
                            let pairHue = (outer.medHue + inner.medHue) / 2;
                            if (frameBand) {
                                let fdh = Math.abs(pairHue - frameRing.medHue);
                                if (Math.min(fdh, 360 - fdh) > 10) { pairVetoedByFrame = true; continue; }
                            }
                            hueRarity = bandOf(pairHue);
                            if (hueRarity) hueSat = Math.min(outer.medSat, inner.medSat);
                        }
                        if (!hueRarity && pairVetoedByFrame && frameBand) {
                            hueRarity = frameBand;
                            hueSat = frameRing.medSat;
                        }
                        // A Mythical verdict needs DEEP gold, not just a
                        // warm hue. The gold frame is a strongly saturated
                        // metal: on every screenshot-tests fixture its
                        // verdict ring's median saturation is 0.87+, while
                        // the plain (Normal) frame has no colour of its
                        // own, so under the scene's warm light - and with
                        // warm art like Shrewd's desk behind the ring -
                        // its samples come back warm-hued but PALE
                        // (median saturation 0.39-0.45 on Abdiel's
                        // ShrewdNormal) and impersonate the gold frame,
                        // eating the real ShrewdMythical's dedup slot.
                        // A coherent warm ring that never reaches deep
                        // saturation is light on a colourless frame, so
                        // the trait is Normal - the frame templates are
                        // not consulted, because their strips rank by
                        // shape and call this frame Exceptional. (The
                        // pinned Formidable slip in joachim-normal is
                        // unaffected: its gold armour reads 0.54-0.60,
                        // above the 0.5 line, and stays Mythical.)
                        if (hueRarity === "Mythical" && hueSat !== null && hueSat < 0.5) {
                            hueRarity = null;
                            paleGold = true;
                        }
                    } catch (ex) {
                        hueRarity = null;
                    }

                    if (hueRarity) {
                        resultCatagory = { Mythical: 5, Legendary: 4, Exceptional: 3, Impressive: 2 }[hueRarity];
                        SkillName = ThisElemName + hueRarity;
                    } else if (paleGold) {
                        resultCatagory = 1;
                        SkillName = ThisElemName + "Normal";
                    } else try {
                        let frameAreaCopy = sourceImage.clone();
                        let frameArea = frameAreaCopy.roi(new cv.Rect(frameX, frameY, frameW, frameH));

                        let framedst = new cv.Mat();
                        let framemask = new cv.Mat();

                        let scores = {};
                        [mythFrame, mythFrame2, legFrame, excFrame, impFrame, normalFrame].forEach((frameMat, idx) => {
                            cv.matchTemplate(frameMat, frameArea, framedst, cv.TM_CCOEFF_NORMED, framemask);
                            scores[["Mythical", "Mythical2", "Legendary", "Exceptional", "Impressive", "Normal"][idx]] = cv.minMaxLoc(framedst, framemask).maxVal;
                            framedst.delete();
                            framemask.delete();
                            framedst = new cv.Mat();
                            framemask = new cv.Mat();
                        });

                        let maxRarity = Object.keys(scores).reduce((a, b) => scores[a] > scores[b] ? a : b);
                        if (maxRarity === "Mythical") resultCatagory = 5, SkillName = ThisElemName + "Mythical";
                        if (maxRarity === "Mythical2") resultCatagory = 5, SkillName = ThisElemName + "Mythical";
                        if (maxRarity === "Legendary") resultCatagory = 4, SkillName = ThisElemName + "Legendary";
                        if (maxRarity === "Exceptional") resultCatagory = 3, SkillName = ThisElemName + "Exceptional";
                        if (maxRarity === "Impressive") resultCatagory = 2, SkillName = ThisElemName + "Impressive";

                        frameArea.delete();
                        frameAreaCopy.delete();
                    } catch (ex) {
                        console.log("Frame detection failed for " + ThisElemName, ex);
                    }

                    let isInherited = frameX < (original.cols / 2);

                    let finalname = (ThisElemName + " " + resultCatagory)
                        .replace("Fixated ", "").replace("Meticulous ", "")
                        .replace("Discerning ", "").replace("(", "").replace(")", "");

                    let scoreLocX = maxPointX + 10;
                    let scoreLocY = maxPointY + 30;

                    allCandidates.push({
                        score: match.score,
                        scoreLoc: { x: scoreLocX, y: scoreLocY },
                        skillName: SkillName,
                        isInherited: isInherited,
                        drawing: {
                            matchTL: new cv.Point(maxPointX, maxPointY),
                            matchBR: new cv.Point(maxPointX + templateCols, maxPointY + templateRows),
                            frameTL: new cv.Point(frameX, frameY),
                            frameBR: new cv.Point(frameX + frameW, frameY + frameH),
                            score: match.score,
                            scoreLoc: new cv.Point(scoreLocX, scoreLocY),
                            scoreLocShadow: new cv.Point(scoreLocX + 1, scoreLocY + 2),
                            finalname: finalname,
                            textLoc: new cv.Point(maxPointX - (.4 * templateCols) + 1, maxPointY + templateRows + 37),
                            textLocShadow: new cv.Point(maxPointX - (.4 * templateCols) + 3, maxPointY + templateRows + 39)
                        }
                    });
                }

                // Cleanup per template
                dst.delete();
                mask.delete();
                binary.delete();
                binary8.delete();
                kernel.delete();
                dilated.delete();
                contours.delete();
                hierarchy.delete();
                maskImage.delete();
                maskImageOriginal.delete();
            }

            // Yield after each batch - keeps UI responsive while making good progress
            await new Promise(resolve => setTimeout(resolve, 0));
        }
        }

        const zeroCandidateElems = [];
        await matchPass(elements, 1, zeroCandidateElems);

        // Bounded second pass: templates with ZERO candidates at the
        // estimated scale get one retry with their templates shrunk by a
        // 0.04 scale step. The estimator's grid floor (0.72) sits above
        // some real layouts - Joachim's squished view renders icons at
        // ~0.68, where Bellicose scores 0.94 and Formidable 0.89, vs 0.84
        // and 0.77 at the 0.72 build - and an undersize miss costs the
        // whole trait. Same threshold, same dedup/overlap rules: the
        // retry only adds candidates to the shared pool.
        if (zeroCandidateElems.length && iconScale - 0.04 >= 0.60) {
            zeroCandidateElems.forEach(el => delete idlist[el.id]);
            await matchPass(zeroCandidateElems, (iconScale - 0.04) / iconScale, null);
            outputLog.innerHTML += `<div>Second pass at scale ${(iconScale - 0.04).toFixed(2)} retried ${zeroCandidateElems.length} unmatched template(s)</div>`;
        }

        // Global NMS and drawing
        allCandidates.sort((a, b) => b.score - a.score);

        const OVERLAP_THRESHOLD = Math.round(50 * iconScale);

        let accepted = []; // {scoreLoc: {x,y}, skillName}
        let usedSkillNames = new Set();
        let drawCandidates = [];

        for (let cand of allCandidates) {
            // Duplicate skill name check — GLOBAL: the same trait at
            // the same rarity never appears twice anywhere on a noble
            // (Matthew, 2026-11-30), so a second candidate with the
            // same name is always a cross-match or a rarity misread.
            var candKey = cand.skillName;
            if (usedSkillNames.has(candKey)) {
                console.log(`Rejected duplicate ${cand.skillName} - ${(cand.score * 100).toFixed(1)}%`);
                outputLog.innerHTML += `<div>${cand.skillName}: Rejected duplicate - ${(cand.score * 100).toFixed(1)}%</div>`;
                continue;
            }

            // Overlap check against better (already accepted) candidates
            let overlappingBetterSkill = null;
            for (let acc of accepted) {
                let dx = cand.scoreLoc.x - acc.scoreLoc.x;
                let dy = cand.scoreLoc.y - acc.scoreLoc.y;
                if (Math.hypot(dx, dy) < OVERLAP_THRESHOLD) {
                    overlappingBetterSkill = acc.skillName;
                    break; // Take the first (highest-confidence) conflicting match
                }
            }

            if (overlappingBetterSkill) {
                console.log(`Rejected ${cand.skillName} - ${(cand.score * 100).toFixed(1)}% (slot taken by ${overlappingBetterSkill})`);
                outputLog.innerHTML += `<div>${cand.skillName}: Rejected - ${(cand.score * 100).toFixed(1)}% (slot taken by ${overlappingBetterSkill})</div>`;
                continue;
            }

            // Accepted
            accepted.push({
                scoreLoc: cand.scoreLoc,
                skillName: cand.skillName
            });
            usedSkillNames.add(candKey);
            if (cand.isInherited) {
                Inhereted.push(cand.skillName);
            } else {
                Innate.push(cand.skillName);
            }
            drawCandidates.push(cand.drawing);
        }

        // Drawing
        let colorfound = new cv.Scalar(255, 0, 255, 255);
        let colorfoundNum = new cv.Scalar(0, 0, 0, 255);

        drawCandidates.forEach(cand => {
            try {
                cv.rectangle(sourceImage, cand.matchTL, cand.matchBR, colorfound, 2);
                cv.rectangle(sourceImage, cand.frameTL, cand.frameBR, colorfound, 2);

                let scoreText = cand.score.toFixed(2).toString().replace("0.", "") + "%";
                cv.putText(sourceImage, scoreText, cand.scoreLocShadow, cv.FONT_HERSHEY_COMPLEX_SMALL, 1, colorfoundNum, 2, cv.LINE_AA);
                cv.putText(sourceImage, scoreText, cand.scoreLoc, cv.FONT_HERSHEY_COMPLEX_SMALL, 1, colorfound, 1, cv.LINE_AA);
                cv.putText(sourceImage, cand.finalname, cand.textLocShadow, cv.FONT_HERSHEY_COMPLEX_SMALL, .7, colorfoundNum, 2, cv.LINE_AA);
                cv.putText(sourceImage, cand.finalname, cand.textLoc, cv.FONT_HERSHEY_COMPLEX_SMALL, .7, colorfound, 1, cv.LINE_AA);
            } catch (ex) {
                console.log("tried to draw offscreen", ex);
            }
        });

        console.log("Inherited:", Inhereted);
        console.log("Innate:", Innate);

    } catch (ex) {
        console.log(ex);
        outputLog.innerHTML += `<div>Detection failed: ${ex && ex.message ? ex.message : ex}</div>`;
    } finally {
        // The spinner comes down FIRST, unconditionally - rendering the
        // results below is best-effort and must never be able to strand
        // it on screen.
        removeSpinner();
        try {
            let nameshot = original.roi(rectTop);
            if (additional) {
                cv.imshow('additionalCanvasOutputResult', sourceImage);
                $("#additionalImageResult").show();
            } else {
                cv.imshow('canvasNameSectionResult', nameshot);
                cv.imshow('canvasOutputResult', sourceImage);
                if (AdditionalScreenshotEnabled) $("#additionalImageInputRow").show();
            }
            if (nameshot) nameshot.delete();
        } catch (ex) {
            console.log(ex);
        }
    }
});
}

function clearView(removeImage = true) {
    document.getElementById('fileInput3').value = "";
    document.getElementById('canvasNameSectionResult').width = 0;
    document.getElementById('canvasNameSectionResult').height = 0;
    document.getElementById('canvasOutputResult').width = 0;
    document.getElementById('canvasOutputResult').height = 0;
    document.getElementById('additionalCanvasOutputResult').width = 0;
    document.getElementById('additionalCanvasOutputResult').height = 0;
    $("#additionalImageResult").hide();
    $("#additionalImageInputRow").hide();
    Inhereted = [];
    Innate = [];
    document.getElementById('nobleScreenshotName').value = "";
    if (removeImage) {
        document.getElementById('fileInput2').value = null;
        // Full reset: restore the empty-state placeholder backdrop.
        var placeholder = document.getElementById('screenshotPlaceholder');
        if (placeholder) placeholder.style.display = 'block';
    }
    document.getElementById('fileInput3').value = null;
    // Gender starts at Unknown on every load/reset of the form; refresh
    // the nudge last, once the file input above has been cleared.
    var genderSel = document.getElementById('screenshotNobleGenderSelector');
    if (genderSel) genderSel.value = 'Unknown';
    updateScreenshotGenderHint();
}
// ---------------------------------------------------------------------
// Screen Parrot auto-read (v1.364): Matthew's overlay app serves the
// latest tap-capture at http://127.0.0.1:<port>/latest.png and its
// timestamp at /status. While this sheet is open and the toggle is
// on, poll /status about once a second; a capture newer than the
// last one processed (persisted, so reopening the sheet never
// re-reads the same shot — including one taken before the sheet was
// opened) is fetched and fed into the exact seam a picked file
// enters: imageSrc object URL, whose onload clears and parses with
// the sheet's current role/threshold/tier settings. An unreachable
// parrot is a quiet status line, never an error: polling continues
// so it connects the moment he enables the app, and the manual file
// flow is untouched either way.
var screenParrotTimer = null;
var screenParrotPollBusy = false;

function screenParrotEnabled() {
    var toggle = document.getElementById('screenParrotToggle');
    return !toggle || toggle.checked;
}
function screenParrotPort() {
    var port = parseInt(localStorage.getItem('screenParrotPort'), 10);
    return (port >= 1 && port <= 65535) ? port : 8765;
}
function screenParrotSetStatus(text) {
    var el = document.getElementById('screenParrotStatus');
    if (el && el.textContent !== text) el.textContent = text;
}
function screenParrotSheetOpen() {
    var sheet = document.getElementById('uploadScreenshotSheet');
    return !!(sheet && sheet.style.display === 'block' && sheet.classList.contains('active'));
}
function screenParrotInit() {
    var toggle = document.getElementById('screenParrotToggle');
    if (toggle) toggle.checked = localStorage.getItem('screenParrotEnabled') !== '0';
    var portField = document.getElementById('screenParrotPort');
    if (portField) portField.value = screenParrotPort();
    window.addEventListener('hashchange', screenParrotSyncPolling);
    screenParrotSyncPolling();
}
function screenParrotToggleChanged() {
    localStorage.setItem('screenParrotEnabled', screenParrotEnabled() ? '1' : '0');
    screenParrotSyncPolling();
}
function screenParrotPortChanged() {
    var portField = document.getElementById('screenParrotPort');
    var port = portField ? parseInt(portField.value, 10) : NaN;
    if (!(port >= 1 && port <= 65535)) port = 8765;
    localStorage.setItem('screenParrotPort', String(port));
    if (portField) portField.value = port;
    if (screenParrotTimer) screenParrotPoll();
}
function screenParrotSyncPolling() {
    var shouldPoll = screenParrotEnabled() && window.location.hash === '#uploadScreenshot';
    if (shouldPoll && !screenParrotTimer) {
        screenParrotPoll();
        screenParrotTimer = setInterval(screenParrotPoll, 1000);
    } else if (!shouldPoll && screenParrotTimer) {
        clearInterval(screenParrotTimer);
        screenParrotTimer = null;
        if (!screenParrotEnabled()) screenParrotSetStatus('Screen Parrot auto-read off');
    }
}
async function screenParrotFetch(path) {
    var controller = (typeof AbortController === 'function') ? new AbortController() : null;
    var abortTimer = controller ? setTimeout(function () { controller.abort(); }, 3000) : null;
    try {
        return await fetch('http://127.0.0.1:' + screenParrotPort() + path, {
            cache: 'no-store',
            signal: controller ? controller.signal : undefined
        });
    } finally {
        if (abortTimer) clearTimeout(abortTimer);
    }
}
async function screenParrotPoll() {
    if (screenParrotPollBusy) return;
    screenParrotPollBusy = true;
    try {
        var res = await screenParrotFetch('/status');
        if (!res.ok) throw new Error('status ' + res.status);
        var status = await res.json();
        if (!status || typeof status !== 'object') throw new Error('bad status payload');
        if (status.running === false) {
            screenParrotSetStatus('Screen Parrot not running');
            return;
        }
        var lastCapture = status.lastCapture || null;
        var processed = localStorage.getItem('screenParrotLastCapture');
        var isNew = !!lastCapture && lastCapture !== processed
            && (!processed || !(Date.parse(lastCapture) <= Date.parse(processed)));
        if (!isNew) {
            screenParrotSetStatus(lastCapture
                ? 'Screen Parrot connected'
                : 'Screen Parrot connected — waiting for a capture');
            return;
        }
        // The sheet must be visible while parsing, and a parse already
        // running (manual or parrot) finishes first: defer this
        // capture to a later poll without marking it processed.
        if (!screenParrotSheetOpen() || document.querySelector('.loading-spinner')) return;
        var imgRes = await screenParrotFetch('/latest.png');
        if (!imgRes.ok) throw new Error('latest.png ' + imgRes.status);
        var blob = await imgRes.blob();
        if (!blob || !blob.size || (blob.type && blob.type.indexOf('image/') !== 0)) {
            throw new Error('latest.png was not an image');
        }
        // Same seam as the file input: placeholder away, object URL
        // into imageSrc, onload clears and parses.
        var placeholder = document.getElementById('screenshotPlaceholder');
        if (placeholder) placeholder.style.display = 'none';
        document.getElementById('fileInput3').value = null;
        document.getElementById('imageSrc').src = URL.createObjectURL(blob);
        updateScreenshotGenderHint();
        localStorage.setItem('screenParrotLastCapture', lastCapture);
        screenParrotSetStatus('Screen Parrot capture received — reading…');
    } catch (e) {
        // Not reachable (app off, wrong port, no capture server):
        // one quiet line, keep polling, never disturb the sheet. The
        // error name rides along so a phone report is self-describing
        // (TypeError = network/PNA block, AbortError = timeout).
        var why = (e && e.name && e.name !== 'Error') ? e.name
            : (e && e.message) ? e.message : 'Error';
        screenParrotSetStatus('Screen Parrot not reachable (' + why + ')');
    } finally {
        screenParrotPollBusy = false;
    }
}
