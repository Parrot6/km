#!/usr/bin/env python3
"""Pull event banner art from the Kingdom Maker web client into assets/EventArt/.

Not part of the app runtime. Run by hand when a new client build ships
event art (needs network access to webgl.km.globalworldwide.com):

    pip install UnityPy brotli pillow
    python3 tools/event-art.py <client-build-url> <ev.jsonl>
    node screenshot-tests/gen-wiki-events.mjs <extractedDir>

<client-build-url> is the versioned folder the game page loads, e.g.
https://webgl.km.globalworldwide.com/20.86.110616%2Brel49.2.135.172388
(its index.html names it). <ev.jsonl> is prototypes/ev.jsonl from the
game-data extraction; each ev record's "sprite" names its banner.

How it finds the art: the build's Build/KM_GL_<hash>.data.br (the name is
in the page's network requests, or pass --data-url) holds a TextAsset
"manifest.webgl.en-us.hd", a protobuf listing every asset bundle with its
content hash (field 3: 1=name, 3=hash, 5=size) and every asset with the
bundle it lives in (field 4: 1=name, 4=bundle). Bundles are served at
StreamingAssets/bundles/<name>_<hash>.bundle.br. The script downloads only
the bundles that hold an ev sprite, unpacks the sprites with UnityPy and
writes 360px-wide webp thumbnails (quality 70) for banner-shaped art.
gen-wiki-events.mjs then sets each event's "img" to a sprite that has a
thumbnail; thumbnails no event uses can be deleted afterwards.
"""
import argparse, io, json, os, re, sys, urllib.request, warnings

import brotli
import UnityPy
from PIL import Image

warnings.filterwarnings('ignore')
UnityPy.config.FALLBACK_UNITY_VERSION = '2022.3.62f2'
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'EventArt')


def get(url):
    with urllib.request.urlopen(url, timeout=600) as r:
        return r.read()


def varint(b, i):
    r = s = 0
    while True:
        x = b[i]; i += 1; r |= (x & 0x7f) << s; s += 7
        if x < 0x80:
            return r, i


def pb(b):
    i, out = 0, {}
    while i < len(b):
        k, i = varint(b, i); f, t = k >> 3, k & 7
        if t == 0: v, i = varint(b, i)
        elif t == 2: n, i = varint(b, i); v = b[i:i + n]; i += n
        elif t == 1: v = b[i:i + 8]; i += 8
        elif t == 5: v = b[i:i + 4]; i += 4
        else: raise ValueError('wire type %d' % t)
        out.setdefault(f, []).append(v)
    return out


def unity_web_data(d):
    """Split a UnityWebData1.0 container into {name: bytes}."""
    assert d[:16] == b'UnityWebData1.0\0', 'not a UnityWebData file'
    end = int.from_bytes(d[16:20], 'little'); p = 20; files = {}
    while p < end:
        off, sz, nl = (int.from_bytes(d[p + k:p + k + 4], 'little') for k in (0, 4, 8))
        files[d[p + 12:p + 12 + nl].decode()] = d[off:off + sz]; p += 12 + nl
    return files


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('build_url')
    ap.add_argument('ev_jsonl')
    ap.add_argument('--data-url', help='Build/KM_GL_<hash>.data.br URL (default: read from the loader page)')
    a = ap.parse_args()
    base = a.build_url.rstrip('/')

    data_url = a.data_url
    if not data_url:
        sys.exit('Pass --data-url: the hashed KM_GL_<hash>.data.br name is only visible in the page\'s network requests.')
    web = unity_web_data(brotli.decompress(get(data_url)))
    env = UnityPy.load(web['data.unity3d'])
    manifest = None
    for o in env.objects:
        if o.type.name == 'TextAsset' and o.peek_name() == 'manifest.webgl.en-us.hd':
            s = o.read().m_Script
            manifest = s.encode('utf-8', 'surrogateescape') if isinstance(s, str) else bytes(s)
    if manifest is None:
        sys.exit('manifest.webgl.en-us.hd not found in the build data')
    top = pb(manifest)
    bundles, asset_bundle = {}, {}
    for rec in top.get(3, []):
        d = pb(rec); bundles[d[1][0].decode()] = d[3][0].decode()
    for rec in top.get(4, []):
        d = pb(rec)
        if 4 in d: asset_bundle.setdefault(d[1][0].decode().lower(), d[4][0].decode())

    sprites = set()
    for line in open(a.ev_jsonl, encoding='utf-8'):
        if line.strip():
            r = json.loads(line)
            if r.get('sprite'): sprites.add(r['sprite'].lower())
    need = {}
    for sp in sprites:
        if sp in asset_bundle: need.setdefault(asset_bundle[sp], set()).add(sp)
    print('%d ev sprites, %d in the client, in %d bundles' % (len(sprites), sum(map(len, need.values())), len(need)))

    os.makedirs(OUT, exist_ok=True)
    written = 0
    for bn, names in sorted(need.items()):
        raw = brotli.decompress(get('%s/StreamingAssets/bundles/%s_%s.bundle.br' % (base, bn, bundles[bn])))
        benv = UnityPy.load(raw)
        for o in benv.objects:
            if o.type.name != 'Sprite':
                continue
            nm = o.peek_name().lower()
            if nm not in names:
                continue
            im = o.read().image
            w, h = im.size
            if w / h < 1.5:   # banners only (the event header art is ~2.2:1)
                continue
            im = im.convert('RGB').resize((360, round(360 * h / w)), Image.LANCZOS)
            im.save(os.path.join(OUT, nm + '.webp'), 'WEBP', quality=70, method=6)
            written += 1
        print(bn, len(names))
    print('wrote %d thumbnails to %s' % (written, OUT))


if __name__ == '__main__':
    main()
