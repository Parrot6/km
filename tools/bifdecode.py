#!/usr/bin/env python3
"""Decode a Kingdom Maker 'BiF' prototypes-client-*.bin into per-family JSONL.
usage: bifdecode.py <bin> <outdir>
"""
import sys, struct, json, os, collections
sys.setrecursionlimit(100000)
src, outdir = sys.argv[1], sys.argv[2]
d = open(src, 'rb').read()
assert d[:3] == b"BiF", d[:4]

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
# root header: id=1, type 'n'
rid, p = varint(p); rt = d[p]; p += 1
assert rid == 1 and rt == 0x6e, (rid, rt)
rlen, p = varint(p)
root_end = p + rlen
one, p = varint(p)
rcount_zz, p = varint(p)
rcount = rcount_zz >> 1
nodes = {}          # id -> python value (lazy refs resolved later)
next_id = [2]
INTS = None; TAIL = None
pending = []        # (container, key/index, ref) to resolve
class Ref:
    def __repr__(s): return "R%d" % s.i
    __slots__ = ('i',)
    def __init__(s, i): s.i = i
def read_ref(p):
    v, p = varint(p)
    if v == next_id[0]:
        p = define(v, p)
    return Ref(v), p
def define(k, p):
    next_id[0] += 1
    t = d[p]; p += 1
    if t == 1:
        val = None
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
    elif t == 10:
        ks, p = varint(p); r, p = read_ref(p); val = {strs[ks]: r}
    elif t == 0x6d:
        x, p = varint(p); koff, p = varint(p); cnt, p = varint(p); B, p = varint(p)
        if cnt: y, p = varint(p)
        val = {'__keys': (koff, cnt)}
        vals = []
        for _ in range(cnt):
            r, p = read_ref(p); vals.append(r)
        val['__vals'] = vals
    elif t == 0x6f:
        x, p = varint(p); off, p = varint(p); c, p = varint(p)
        val = ('ints', zz(off), zz(c))
    elif t == 0x70:
        x, p = varint(p); off, p = varint(p); c, p = varint(p)
        val = ('strs', zz(off), zz(c))
    elif t == 0x71:
        x, p = varint(p); ids, p = varint(p); name, p = varint(p); F, p = varint(p)
        tc, p = varint(p); tc = zz(tc)
        tags = []
        for _ in range(tc):
            s, p = varint(p); tags.append(strs[s])
        G, p = varint(p)
        lvl = None
        if G:
            lv, p = varint(p); lvl = zz(lv)
        c0, p = varint(p); c1, p = varint(p)
        props, p = read_ref(p)
        val = {'__rec': True, 'id': strs[ids], 'name': strs[name], 'F': F, 'G': G, 'level': lvl,
               'coding': [strs[c0], strs[c1]], 'tags': tags, '__props': props}
    else:
        raise ValueError('unknown type %d at node %d pos %d' % (t, k, p))
    nodes[k] = val
    return p

entries = []
TRACE=[]
for i in range(rcount):
    ks, p = varint(p)
    r, p = read_ref(p)
    if ks >= len(strs):
        print("bad key", i, ks, p, next_id[0], entries[-3:], file=sys.stderr); break
    entries.append((strs[ks], r))
    if i%20000==0: print("E",i,strs[ks],r,p,file=sys.stderr)
print('records', len(entries), 'nodes', next_id[0] - 1, 'pos', p, 'root_end', root_end, file=sys.stderr)
# after root: int stream header 'l'
k, p2 = varint(p)
print('after root token', k, d[p2], file=sys.stderr)
pickle_out = None
import pickle


# ---- side streams ----
def read_stream_after_root(p):
    # skip secondary index until the 'l' container: find by scanning for node id == next_id and type 0x6c
    target = next_id[0]
    while True:
        v, p2 = varint(p)
        if v == target and d[p2] == 0x6c:
            return p2 + 1
        p = p2
p = read_stream_after_root(p)
blen, p = varint(p); one_, p = varint(p); nints, p = varint(p); nints = zz(nints); zero_, p = varint(p)
INTS = []
for _ in range(nints):
    v, p = varint(p); INTS.append(zz(v))
hdr = []
for _ in range(5):
    v, p = varint(p); hdr.append(v)
TAIL = []
while p < len(d):
    v, p = varint(p); TAIL.append(v)
INTS_FULL = [zz(zero_)] + INTS
print('ints', len(INTS), 'hdr', hdr, 'tail', len(TAIL), file=sys.stderr)

cache = {}
def res(x, depth=0):
    if isinstance(x, Ref):
        i = x.i
        if i in cache: return cache[i]
        v = res(nodes[i], depth + 1)
        cache[i] = v
        return v
    if isinstance(x, list):
        return [res(e, depth + 1) for e in x]
    if isinstance(x, tuple):
        kind, off, c = x
        if kind == 'ints': return INTS_FULL[off:off + c]
        return [strs[s] for s in TAIL[off:off + c]]
    if isinstance(x, dict):
        if '__rec' in x:
            out = {'id': x['id'], 'name': x['name']}
            if x['level'] is not None: out['level'] = x['level']
            out['coding'] = x['coding']
            if x['tags']: out['tags'] = x['tags']
            props = res(x['__props'], depth + 1)
            if isinstance(props, dict):
                for k, v in props.items(): out[k] = v
            else:
                out['__props'] = props
            if x['F'] != 1: out['__F'] = x['F']
            return out
        if '__keys' in x:
            koff, cnt = x['__keys']
            keys = [strs[s] for s in TAIL[koff:koff + cnt]]
            return {k: res(v, depth + 1) for k, v in zip(keys, x['__vals'])}
        return {k: res(v, depth + 1) for k, v in x.items()}
    return x

fams = collections.defaultdict(list)
for key, r in entries:
    rec = res(r)
    if isinstance(rec, dict) and rec.get('id') != key:
        rec['__key'] = key
    fam = key.split('.')[0]
    fams[fam].append(rec)
os.makedirs(outdir, exist_ok=True)
for fam, recs in fams.items():
    with open(os.path.join(outdir, fam + '.jsonl'), 'w') as f:
        for r in recs: f.write(json.dumps(r, ensure_ascii=False) + '\n')
print('families', len(fams), 'records', sum(len(v) for v in fams.values()), file=sys.stderr)
