#!/usr/bin/env python3
"""Decode KM 'BiF' prototype pack, inline-key variant (byte4==0, e.g. client-loot).
usage: bifdecode0.py <bin> <outdir>"""
import sys, struct, json, os, collections
sys.setrecursionlimit(1000000)
src, outdir = sys.argv[1], sys.argv[2]
d = open(src, 'rb').read()
assert d[:3] == b'BiF'
def varint(p):
    r = 0; s = 0
    while True:
        b = d[p]; p += 1; r |= (b & 0x7f) << s; s += 7
        if b < 0x80: return r, p
def zz(v): return (v >> 1) ^ -(v & 1)
p = 5
n, p = varint(p)
lens = []
for _ in range(n):
    l, p = varint(p); lens.append(l)
strs = [None]
for l in lens:
    strs.append(d[p:p + l].decode('utf-8', 'replace')); p += l
rid, p = varint(p); rt = d[p]; p += 1
assert rid == 1 and rt in (0x67, 0x68), (rid, rt)  # 0x68: single-event files in client-loot1/loot1
rlen, p = varint(p); one, p = varint(p); rc, p = varint(p); rcount = zz(rc)
nodes = {}; nid = [2]
class Ref:
    __slots__ = ('i',)
    def __init__(s, i): s.i = i
    def __repr__(s): return 'R%d' % s.i
def read_ref(p):
    v, p = varint(p)
    if v == nid[0]:
        p = define(v, p)
    return Ref(v), p
def define(k, p):
    nid[0] += 1
    t = d[p]; p += 1
    if t == 1: val = None
    elif t == 2:
        v, p = varint(p); val = bool(v)
    elif t == 3:
        v, p = varint(p); val = strs[v]
    elif t == 4:
        v, p = varint(p); val = zz(v)
    elif t == 5:
        val = struct.unpack('<d', d[p:p + 8])[0]; p += 8
    elif t == 7:
        x, p = varint(p); c, p = varint(p); c = zz(c)
        val = []
        for _ in range(c):
            r, p = read_ref(p); val.append(r)
    elif t == 8:
        kr, p = read_ref(p)
        keys = nodes[kr.i]
        vals = []
        for _ in range(len(keys)):
            r, p = read_ref(p); vals.append(r)
        val = {'__k': keys, '__v': vals}
    elif t == 9:
        c, p = varint(p); c = zz(c)
        keys = []
        for _ in range(c):
            s, p = varint(p); keys.append(strs[s])
        val = keys
    elif t == 10:
        ks, p = varint(p); r, p = read_ref(p); val = {'__k': [strs[ks]], '__v': [r]}
    elif t == 0x66:
        x, p = varint(p); ids, p = varint(p); name, p = varint(p); F, p = varint(p)
        tc, p = varint(p); tc = zz(tc)
        tags = []
        for _ in range(tc):
            s, p = varint(p); tags.append(strs[s])
        G, p = varint(p); lvl = None
        if G:
            lv, p = varint(p); lvl = zz(lv)
        c0, p = varint(p); c1, p = varint(p)
        e0, p = varint(p)
        link = None
        if e0 == 1:
            lx, p = varint(p); link = []
            for _ in range(zz(lx)):
                r, p = read_ref(p); link.append(r)
        elif e0 != 0:
            raise ValueError('e0=%d at node %d pos %d' % (e0, k, p))
        spr, p = varint(p); e2, p = varint(p); e3, p = varint(p)
        props, p = read_ref(p)
        val = {'__rec': True, 'id': strs[ids], 'name': strs[name], 'level': lvl, 'coding': [strs[c0], strs[c1]],
               'tags': tags, '__props': props, '__extra': (F, e0, e2, e3)}
    else:
        raise ValueError('unknown type %d at node %d pos %d' % (t, k, p))
    nodes[k] = val
    return p
entries = []
for i in range(rcount):
    ks, p = varint(p)
    if ks >= len(strs):
        print('BAD', i, ks, p, entries[-3:], file=sys.stderr); break
    r, p = read_ref(p)
    entries.append((strs[ks], r))
    if i % 50000 == 0: print('E', i, strs[ks], p, file=sys.stderr)
print('records', len(entries), 'nodes', nid[0] - 1, 'pos', p, 'len', len(d), file=sys.stderr)
cache = {}
def res(x):
    if isinstance(x, Ref):
        if x.i in cache: return cache[x.i]
        v = res(nodes[x.i]); cache[x.i] = v; return v
    if isinstance(x, list): return [res(e) for e in x]
    if isinstance(x, dict):
        if '__rec' in x:
            out = {'id': x['id'], 'name': x['name']}
            if x['level'] is not None: out['level'] = x['level']
            out['coding'] = x['coding']
            if x['tags']: out['tags'] = x['tags']
            pr = res(x['__props'])
            if isinstance(pr, dict): out.update(pr)
            else: out['__props'] = pr
            return out
        return {k: res(v) for k, v in zip(x['__k'], x['__v'])}
    return x
fams = collections.defaultdict(list)
for key, r in entries:
    rec = res(r)
    fams[key.split('.')[0]].append(rec)
os.makedirs(outdir, exist_ok=True)
for fam, recs in fams.items():
    with open(os.path.join(outdir, fam + '.jsonl'), 'w') as f:
        for r in recs: f.write(json.dumps(r, ensure_ascii=False) + '\n')
print('families', len(fams), file=sys.stderr)
