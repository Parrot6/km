// Tag-bump gate. The service worker serves every ?v=-tagged file
// cache-first forever (sw.js, km-assets-v2), so a file whose bytes change
// while its tag stays the same NEVER reaches a device that already has it.
// That happened: scripties/mainController.js shipped three different
// builds (v1.336-v1.338) all as mainController.js?v=306.
//
// For every file changed between BASE and HEAD, find each place the app
// references it with a ?v= tag (index.html and scripties/*.js, the lazy
// loaders included). If the file changed but none of those tags moved,
// fail. Also: a changed sw.js must change its cache version.
//
// Run: node screenshot-tests/updates/check-tags.mjs [BASE] [HEAD]   (defaults origin/main, HEAD)
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const BASE = process.argv[2] || 'origin/main';
const HEAD = process.argv[3] || 'HEAD';
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] });
const show = (ref, f) => { try { return git('show', ref + ':' + f); } catch (e) { return null; } };

const mergeBase = git('merge-base', BASE, HEAD).trim();
const changed = git('diff', '--name-only', mergeBase, HEAD).split('\n').filter(Boolean);
const referrers = ['index.html', ...git('ls-tree', '-r', '--name-only', HEAD, 'scripties').split('\n').filter(f => f.endsWith('.js'))];

function tagsFor(ref, file) {
    const base = path.posix.basename(file).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp('(?:^|[\\/\'"`])' + base + '\\?v=([\\w.-]+)', 'g');
    const out = new Set();
    for (const r of referrers) {
        const txt = show(ref, r);
        if (!txt) continue;
        for (const m of txt.matchAll(re)) out.add(r + ':' + m[1]);
    }
    return out;
}

let fails = 0;
for (const f of changed) {
    if (!/^(scripties|assets)\//.test(f)) continue;
    if (show(HEAD, f) === null) continue; // deleted
    const after = tagsFor(HEAD, f);
    if (!after.size) continue; // untagged: served stale-while-revalidate
    const before = tagsFor(mergeBase, f);
    const moved = [...after].some(t => !before.has(t));
    if (!moved) { fails++; console.log('FAIL ' + f + ' changed but its tag did not: ' + [...after].join(', ')); }
    else console.log('ok   ' + f);
}
if (changed.includes('sw.js')) {
    const ver = (t) => (t && t.match(/km-optimizer-v([\d.]+)/) || [])[1];
    const a = ver(show(mergeBase, 'sw.js')), b = ver(show(HEAD, 'sw.js'));
    if (a === b) { fails++; console.log('FAIL sw.js changed but its cache version is still v' + b); }
    else console.log('ok   sw.js v' + a + ' -> v' + b);
}
console.log(fails ? fails + ' tag problem(s)' : 'TAGS OK');
process.exit(fails ? 1 : 0);
