// Should the "Import from Screen Parrot (Tools sheet)" suite run?
//
// Prints "run=true" or "run=false" (for $GITHUB_OUTPUT) plus the reason.
// The suite only needs to run when something it covers changed:
//   - the import code and what it writes into (FILES below)
//   - shared menu / navigation code that opens the Tools sheet
//   - the suite itself, its reference data, or the Checks workflow
//   - the Tools sheet markup inside index.html
// index.html changes on every release (script ?v= tags), so for it only
// the #toolsSheet block is compared, with ?v= numbers ignored.
//
// Usage: node screenshot-tests/screenparrot/needed.mjs <base-ref>
import { execFileSync } from 'node:child_process';

const base = process.argv[2] || 'origin/main';
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 64 << 20 });

const FILES = new Set([
    'scripties/screenParrotImport.js',
    'scripties/armyDetailImport.js',
    'scripties/recordBabiesController.js',
    'scripties/kmSync.js',
    'scripties/toolsController.js',
    'scripties/navigationLogic.js',
    'scripties/mainController.js',
    '.github/workflows/checks.yml',
]);
const PREFIXES = ['screenshot-tests/screenparrot/', 'screenshot-tests/army-detail/'];

function toolsSheet(html) {
    const lines = html.split('\n');
    const start = lines.findIndex(l => l.includes('id="toolsSheet"'));
    if (start < 0) return '';
    let depth = 0;
    const out = [];
    for (let i = start; i < lines.length; i++) {
        const l = lines[i];
        out.push(l.replace(/\?v=\d+/g, ''));
        depth += (l.match(/<div\b/g) || []).length - (l.match(/<\/div>/g) || []).length;
        if (depth <= 0) break;
    }
    return out.join('\n');
}

function decide() {
    let mergeBase;
    try { mergeBase = git('merge-base', base, 'HEAD').trim(); }
    catch (e) { return [true, 'no merge base with ' + base]; }
    const changed = git('diff', '--name-only', mergeBase, 'HEAD').split('\n').filter(Boolean);
    for (const f of changed) {
        if (FILES.has(f) || PREFIXES.some(p => f.startsWith(p))) return [true, f + ' changed'];
    }
    if (changed.includes('index.html')) {
        let old = '';
        try { old = git('show', mergeBase + ':index.html'); } catch (e) { return [true, 'index.html is new']; }
        const now = git('show', 'HEAD:index.html');
        if (toolsSheet(old) !== toolsSheet(now)) return [true, 'Tools sheet in index.html changed'];
    }
    return [false, 'nothing the import test covers changed (' + changed.length + ' files)'];
}

const [run, why] = decide();
console.log('run=' + run);
console.error((run ? 'RUN: ' : 'SKIP: ') + why);
