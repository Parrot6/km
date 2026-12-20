// Example-screenshot popup shared by every screenshot importer.
//
// Each importer gets a small image button (the upload-screenshot icon)
// that opens one popup: a grayed-out example of the game screen the
// importer expects, a line on how to take it, and a Choose Screenshot
// button that starts that importer's normal file pick. The popup only
// SHOWS an example; nothing here reads or parses an image.
//
// Add an importer: one entry in ImageExamples, then put
// imageExampleButtonHtml('key') in markup or imageExampleButton('key')
// in a controller.
var ImageExamples = {
    noble: {
        title: 'Upload noble screenshot',
        src: 'assets/Images/screenshotPlaceholder.jpg?v=1',
        hint: "Open the noble in the game and screenshot its main page, with the name and every trait icon in view.",
        choose: function () {
            // From the Noble Builder the importer lives on another sheet:
            // go there, then open the picker in the same tap (the input
            // exists while its sheet is hidden, and the sheet wires its
            // change handler on navigation, long before a file comes back).
            if (window.location.hash != '#uploadScreenshot') window.location.hash = 'uploadScreenshot';
            var input = document.getElementById('fileInput2');
            if (input) input.click();
        }
    },
    army: {
        title: 'Upload army screenshots',
        src: 'assets/Images/Examples/armyExample.jpg?v=2',
        hint: "Open one army's own screen (\"<name>'s Army\") and screenshot it, then scroll down and screenshot the rest. Pick both at once — they are joined into one army. Pick more screenshots to import several armies at once — parts join up by the army name at the top.",
        choose: function () {
            if (typeof showArmyImport === 'function') showArmyImport();
        }
    },
    resources: {
        title: 'Upload resources screenshots',
        src: 'assets/Images/Examples/resourcesExample.jpg?v=1',
        hint: "Scroll the game's Resources screen and take a screenshot per section, with the section title (e.g. “Materials”) in view. Pick them all at once.",
        choose: function () {
            var input = document.getElementById('resourceImportInput');
            if (input) input.click();
        }
    }
};

var IMAGE_EXAMPLE_ICON = 'assets/Icons/uploadScreenshot.svg';

function imageExampleButtonHtml(key) {
    return '<button type="button" class="imageExampleBtn" title="See an example screenshot"'
        + ' aria-label="See an example screenshot" onclick="event.stopPropagation(); showImageExample(\'' + key + '\')">'
        + '<img src="' + IMAGE_EXAMPLE_ICON + '" alt=""></button>';
}

function imageExampleButton(key) {
    var holder = document.createElement('span');
    holder.innerHTML = imageExampleButtonHtml(key);
    return holder.firstChild;
}

function imageExampleEnsureStyles() {
    if (document.getElementById('imageExampleStyles')) return;
    var style = document.createElement('style');
    style.id = 'imageExampleStyles';
    style.textContent =
        '.imageExampleBtn{display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;padding:0;'
        + 'margin:0 4px;vertical-align:middle;border-radius:8px;border:1px solid #8a8fb5;'
        + 'background:linear-gradient(#ffffff,#d6d9f0);box-shadow:0 1px 3px rgba(0,0,0,.4);cursor:pointer;flex:0 0 auto;}'
        + '.imageExampleBtn img{width:22px;height:22px;pointer-events:none;}'
        + '.imageExampleBtn.imageExampleBtnText{width:auto;gap:6px;padding:0 14px 0 8px;font-weight:600;color:#10203a;white-space:nowrap;}'
        + '.imageExampleBtn:hover{background:linear-gradient(#ffffff,#bfe9ff);}'
        + '#imageExamplePopup{display:none;position:fixed;inset:0;z-index:2100;background:rgba(0,0,0,.65);'
        + 'align-items:center;justify-content:center;}'
        + '#imageExamplePanel{position:relative;width:min(88vw,420px);max-height:90vh;overflow-y:auto;text-align:center;'
        + 'color:#fff;background:linear-gradient(#1c2a44,#0b1730);border:2px solid #9bff3c;border-radius:18px;'
        + 'box-shadow:0 6px 24px rgba(0,0,0,.6);padding:12px 16px 16px;}'
        + '#imageExampleTitle{font-size:1.25rem;font-weight:bold;margin:0 28px 8px;}'
        + '#imageExampleImg{display:block;margin:0 auto;max-width:100%;max-height:52vh;object-fit:contain;'
        + 'filter:grayscale(1);opacity:.35;border-radius:8px;pointer-events:none;}'
        + '#imageExampleHint{font-size:.9rem;opacity:.85;margin:10px 4px 12px;}'
        + '#imageExampleClose{position:absolute;top:6px;right:8px;width:30px;height:30px;padding:0;line-height:1;'
        + 'font-size:20px;font-weight:bold;color:#fff;background:transparent;border:0;cursor:pointer;}'
        + '#imageExampleChoose{font-weight:bold;color:#fff;border-radius:18px;padding:6px 18px;}';
    document.head.appendChild(style);
}

function imageExampleEnsurePopup() {
    var popup = document.getElementById('imageExamplePopup');
    if (popup) return popup;
    popup = document.createElement('div');
    popup.id = 'imageExamplePopup';
    popup.innerHTML =
        '<div id="imageExamplePanel" role="dialog" aria-modal="true" aria-labelledby="imageExampleTitle">'
        + '<button type="button" id="imageExampleClose" aria-label="Close">&times;</button>'
        + '<div id="imageExampleTitle"></div>'
        + '<img id="imageExampleImg" alt="">'
        + '<div id="imageExampleHint"></div>'
        + '<button type="button" id="imageExampleChoose" class="btn btn-primary">Choose Screenshot</button>'
        + '</div>';
    document.body.appendChild(popup);
    popup.addEventListener('click', function (e) { if (e.target === popup) hideImageExample(); });
    document.getElementById('imageExampleClose').onclick = hideImageExample;
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && popup.style.display === 'flex') hideImageExample();
    });
    return popup;
}

function showImageExample(key) {
    var ex = ImageExamples[key];
    if (!ex) return;
    imageExampleEnsureStyles();
    var popup = imageExampleEnsurePopup();
    document.getElementById('imageExampleTitle').textContent = ex.title;
    document.getElementById('imageExampleImg').src = ex.src;
    document.getElementById('imageExampleHint').textContent = ex.hint;
    document.getElementById('imageExampleChoose').onclick = function () {
        hideImageExample();
        ex.choose();
    };
    popup.style.display = 'flex';
}

function hideImageExample() {
    var popup = document.getElementById('imageExamplePopup');
    if (popup) popup.style.display = 'none';
}

// Buttons in static markup render before any popup opens: style them now.
if (document.head) imageExampleEnsureStyles();
else document.addEventListener('DOMContentLoaded', imageExampleEnsureStyles);
