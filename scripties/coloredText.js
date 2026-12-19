// Colored Text Generator sheet (#coloredText). Builds the <color=...> codes
// the game chat accepts, with a live preview. Two modes:
//   Rainbow  - every letter (or chunk) takes the next color of the list.
//   Keywords - listed words get their own color, everything else is plain.
// TextDecorator, keywordColoringDic and saveToolsState live in
// toolsController.js (the keyword list is cloud-synced by kmSync.js).

var CT_CODE_LIMIT = 512;
var CT_DEFAULT_KEYWORDS = {
    Legendary: "purple", Exceptional: "blue", Impressive: "green", Normal: "gray",
    Female: "pink", Male: "lightblue", Available: "green", Attack: "red", Mythic: "gold", Mythical: "gold"
};
var CT_PRESETS = {
    'Rainbow': ["#FF0000", "#FFA500", "#FFFF00", "#00FF00", "#0000FF", "#4B0082", "#9400D3"],
    'Fire': ["#FFD000", "#FF8C00", "#FF3B00", "#C40000"],
    'Ice': ["#FFFFFF", "#9BE7FF", "#3FA9FF", "#2B50FF"],
    'Gold': ["#FFF2A8", "#FFD700", "#C99700"],
    'Pastel': ["#FFB3BA", "#FFDFBA", "#FFFFBA", "#BAFFC9", "#BAE1FF"]
};
var CT_MAX_COLORS = 12;
var ctMode = 'rainbow';
var ctColors = CT_PRESETS['Rainbow'].slice();

function ctEl(id) { return document.getElementById(id); }

function initializeColoredText() {
    if (typeof migrateKeywordColoringDic === 'function') migrateKeywordColoringDic();
    try {
        var saved = JSON.parse(localStorage.getItem('coloredTextColors') || 'null');
        if (Array.isArray(saved) && saved.length) ctColors = saved.slice(0, CT_MAX_COLORS);
        ctMode = localStorage.getItem('coloredTextMode') === 'keywords' ? 'keywords' : 'rainbow';
    } catch (e) { /* defaults */ }
    drawColoredPresets();
    drawColoredColors();
    drawColoredKeywords();
    setColoredTextMode(ctMode);
}

function setColoredTextMode(mode) {
    ctMode = mode === 'keywords' ? 'keywords' : 'rainbow';
    try { localStorage.setItem('coloredTextMode', ctMode); } catch (e) { }
    ctEl('ctModeRainbow').classList.toggle('active', ctMode === 'rainbow');
    ctEl('ctModeKeywords').classList.toggle('active', ctMode === 'keywords');
    ctEl('ctRainbowPanel').style.display = ctMode === 'rainbow' ? '' : 'none';
    ctEl('ctKeywordPanel').style.display = ctMode === 'keywords' ? '' : 'none';
    ctEl('ctModeHint').textContent = ctMode === 'rainbow'
        ? 'Every letter takes the next color in your list.'
        : 'Only the keywords below get colored (rarities, Attack, and anything you add).';
    renderColoredText();
}

function ctEscapeRegex(t) { return t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

function buildColoredCode(text) {
    if (!text) return '';
    if (ctMode === 'rainbow') return TextDecorator(text, ctColors.slice());
    var keys = Object.keys(keywordColoringDic).filter(function (k) { return k !== ''; });
    if (!keys.length) return text;
    keys.sort(function (a, b) { return b.length - a.length; });
    var re = new RegExp(keys.map(ctEscapeRegex).join('|'), 'gi');
    var lower = {};
    keys.forEach(function (k) { lower[k.toLowerCase()] = keywordColoringDic[k]; });
    // One pass over the original text, so a color name or an earlier tag is
    // never matched again. The matched text keeps the way it was typed.
    return text.replace(re, function (m) {
        var color = lower[m.toLowerCase()];
        if (!color) return m;
        // A keyword saved with a leading space keeps that space uncolored.
        var lead = m.match(/^\s*/)[0];
        return lead + '<color=' + color + '>' + m.slice(lead.length) + '</color>';
    });
}

function renderColoredPreview(code) {
    var box = ctEl('ctPreview');
    box.textContent = '';
    if (!code) { box.classList.add('empty'); box.textContent = 'Your colored text shows here'; return; }
    box.classList.remove('empty');
    var re = /<color=([^>]*)>([\s\S]*?)<\/color>/g, last = 0, m;
    while ((m = re.exec(code)) !== null) {
        if (m.index > last) box.appendChild(document.createTextNode(code.slice(last, m.index)));
        var span = document.createElement('span');
        var c = m[1].trim();
        if (window.CSS && CSS.supports && CSS.supports('color', c)) span.style.color = c;
        span.textContent = m[2];
        box.appendChild(span);
        last = re.lastIndex;
    }
    if (last < code.length) box.appendChild(document.createTextNode(code.slice(last)));
}

function renderColoredText() {
    var text = ctEl('ctInput').value;
    var code = buildColoredCode(text);
    ctEl('ctOutput').value = code;
    renderColoredPreview(code);
    var count = ctEl('ctCount');
    count.textContent = code ? code.length + ' / ' + CT_CODE_LIMIT + ' characters in the code' : '';
    count.classList.toggle('over', code.length > CT_CODE_LIMIT);
}

function clearColoredText() {
    ctEl('ctInput').value = '';
    renderColoredText();
    ctEl('ctInput').focus();
}

function copyColoredText() {
    var code = ctEl('ctOutput').value;
    var btn = ctEl('ctCopyBtn');
    if (!code) { btn.textContent = 'Type something first'; setTimeout(function () { btn.textContent = 'Copy'; }, 1500); return; }
    var done = function (ok) {
        btn.textContent = ok ? 'Copied!' : 'Press and hold the code to copy';
        setTimeout(function () { btn.textContent = 'Copy'; }, 1800);
    };
    var fallback = function () {
        var out = ctEl('ctOutput');
        out.select();
        try { done(document.execCommand('copy')); } catch (e) { done(false); }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).then(function () { done(true); }, fallback);
    } else fallback();
}

// ---- Rainbow colors ----
function saveColoredColors() {
    try { localStorage.setItem('coloredTextColors', JSON.stringify(ctColors)); } catch (e) { }
}
function drawColoredPresets() {
    var holder = ctEl('ctPresets');
    holder.textContent = '';
    Object.keys(CT_PRESETS).forEach(function (name) {
        var cols = CT_PRESETS[name];
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'ctPreset';
        b.textContent = name;
        b.style.backgroundImage = 'linear-gradient(90deg,' + (cols.length > 1 ? cols.join(',') : cols[0] + ',' + cols[0]) + ')';
        b.onclick = function () { ctColors = cols.slice(); saveColoredColors(); drawColoredColors(); renderColoredText(); };
        holder.appendChild(b);
    });
}
function drawColoredColors() {
    var holder = ctEl('ctColors');
    holder.textContent = '';
    ctColors.forEach(function (color, i) {
        var cell = document.createElement('span');
        cell.className = 'ctColorCell';
        var input = document.createElement('input');
        input.type = 'color';
        input.value = color;
        input.oninput = function () { ctColors[i] = input.value; saveColoredColors(); renderColoredText(); };
        cell.appendChild(input);
        if (ctColors.length > 1) {
            var x = document.createElement('button');
            x.type = 'button';
            x.className = 'ctColorX';
            x.title = 'Remove this color';
            x.textContent = '×';
            x.onclick = function () { ctColors.splice(i, 1); saveColoredColors(); drawColoredColors(); renderColoredText(); };
            cell.appendChild(x);
        }
        holder.appendChild(cell);
    });
    if (ctColors.length < CT_MAX_COLORS) {
        var add = document.createElement('button');
        add.type = 'button';
        add.className = 'ctColorAdd';
        add.title = 'Add a color';
        add.textContent = '+';
        add.onclick = function () {
            ctColors.push(ctColors[ctColors.length - 1] || '#ffffff');
            saveColoredColors(); drawColoredColors(); renderColoredText();
        };
        holder.appendChild(add);
    }
}

// ---- Keywords ----
function drawColoredKeywords() {
    var holder = ctEl('ctKeywords');
    holder.textContent = '';
    var keys = Object.keys(keywordColoringDic);
    if (!keys.length) { holder.textContent = 'No keywords yet.'; return; }
    keys.forEach(function (key) {
        var chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'ctChip';
        chip.title = 'Remove "' + key.trim() + '"';
        var color = keywordColoringDic[key];
        var word = document.createElement('span');
        word.textContent = key.trim();
        if (window.CSS && CSS.supports && CSS.supports('color', color)) word.style.color = color;
        var x = document.createElement('span');
        x.className = 'ctChipX';
        x.textContent = '×';
        chip.appendChild(word);
        chip.appendChild(x);
        chip.onclick = function () {
            delete keywordColoringDic[key];
            saveToolsState(); drawColoredKeywords(); renderColoredText();
        };
        holder.appendChild(chip);
    });
}
function addColoredKeyword() {
    var keyBox = ctEl('ctAddKey');
    var key = keyBox.value.trim();
    if (!key) { keyBox.focus(); return; }
    // Replace an existing entry that only differs by capitalisation or a leading space.
    Object.keys(keywordColoringDic).forEach(function (k) {
        if (k.trim().toLowerCase() === key.toLowerCase()) delete keywordColoringDic[k];
    });
    keywordColoringDic[key] = ctEl('ctAddColor').value;
    saveToolsState();
    keyBox.value = '';
    drawColoredKeywords();
    renderColoredText();
}
function resetColoredKeywords() {
    keywordColoringDic = JSON.parse(JSON.stringify(CT_DEFAULT_KEYWORDS));
    saveToolsState();
    drawColoredKeywords();
    renderColoredText();
}
