#!/usr/bin/env python3
"""Pull named sprites (e.g. trait icons) out of the Kingdom Maker web client.

Not part of the app runtime. Needs network access to webgl.km.globalworldwide.com:

    pip install UnityPy brotli pillow
    python3 tools/client-sprites.py <build-url> <data-file-name> <outdir> icon_lg_traits_ruthless [...]

<build-url> is the current client folder, e.g.
https://webgl.km.globalworldwide.com/20.86.151558%2Brel49.2.146.172520
(the live version is "version" in the game's dynamic config, which the
client fetches from config.km.globalworldwide.com). <data-file-name> is the
hashed Build/KM_GL_<hash>.data.br named in that folder's
Build/KM_GL.loader.js (use the non-astc one).

The data file holds the asset-bundle manifest (see event-art.py); each
named sprite is looked up there, its bundle is downloaded from
StreamingAssets/bundles/<name>_<hash>.bundle.br, and the sprite is written
as <outdir>/<name>_mRes.png at its native size.
"""
import importlib.util, os, sys, urllib.request, warnings

import brotli
import UnityPy

warnings.filterwarnings('ignore')
UnityPy.config.FALLBACK_UNITY_VERSION = '2022.3.62f2'
_spec = importlib.util.spec_from_file_location('event_art', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'event-art.py'))
ea = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(ea)


def get(url):
    with urllib.request.urlopen(url, timeout=600) as r:
        return r.read()


def main():
    if len(sys.argv) < 5:
        sys.exit(__doc__)
    base, data_name, outdir = sys.argv[1].rstrip('/'), sys.argv[2], sys.argv[3]
    want = {n.lower() for n in sys.argv[4:]}
    web = ea.unity_web_data(brotli.decompress(get('%s/Build/%s' % (base, data_name))))
    env = UnityPy.load(web['data.unity3d'])
    manifest = None
    for o in env.objects:
        if o.type.name == 'TextAsset' and o.peek_name() == 'manifest.webgl.en-us.hd':
            s = o.read().m_Script
            manifest = s.encode('utf-8', 'surrogateescape') if isinstance(s, str) else bytes(s)
    if manifest is None:
        sys.exit('manifest.webgl.en-us.hd not found in the build data')
    top = ea.pb(manifest)
    bundles, asset_bundle = {}, {}
    for rec in top.get(3, []):
        d = ea.pb(rec); bundles[d[1][0].decode()] = d[3][0].decode()
    for rec in top.get(4, []):
        d = ea.pb(rec)
        if 4 in d: asset_bundle.setdefault(d[1][0].decode().lower(), d[4][0].decode())
    need = {}
    for n in want:
        if n not in asset_bundle:
            print('not in this client build:', n); continue
        need.setdefault(asset_bundle[n], set()).add(n)
    os.makedirs(outdir, exist_ok=True)
    for bn, names in need.items():
        benv = UnityPy.load(brotli.decompress(get('%s/StreamingAssets/bundles/%s_%s.bundle.br' % (base, bn, bundles[bn]))))
        for o in benv.objects:
            if o.type.name == 'Sprite' and o.peek_name().lower() in names:
                nm = o.peek_name().lower()
                o.read().image.save(os.path.join(outdir, nm + '_mRes.png'))
                print('wrote', nm, 'from', bn)


if __name__ == '__main__':
    main()
