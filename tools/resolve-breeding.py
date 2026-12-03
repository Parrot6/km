#!/usr/bin/env python3
"""Resolve Kingdom Maker breeding / trait-pool loot tables.

Walks erol (role) records -> lt.traits.* root tables (per quality 1-6, free + paid)
-> sub-tables -> etr.* trait drops, computing each trait's effective probability
within its root table (ticket shares multiplied down the chain).

Semantics (verified against the data): every drop in every lt.traits.* table
carries groupId "a" and count 1, so a table roll is ONE ticket-weighted pick
within the group; picking a nested lt.* drop re-rolls that table instead.
Role sub-tables also contain a 1-ticket nested drop of the matching generic
sub-table (a rare fall-through into the generic pool).

Outputs (to ~/workspace/your_files/):
  km-breeding-data.csv        full resolved rows
  km-breeding-wiki-data.json  wiki-ready structure
  km-breeding-resolved.json   full internal dump (incl. analysis stats)
"""
import json, csv, collections, os, re, sys
from fractions import Fraction

# Extraction root / output dir: explicit inputs, overridable via env.
BASE = os.environ.get('KM_EXTRACTED_DIR') or os.path.expanduser('~/workspace/km-gamedata/extracted')
OUT = os.environ.get('KM_OUT_DIR') or os.path.expanduser('~/workspace/your_files')

QUALITY_NAMES = {1: 'Runt', 2: 'Normal', 3: 'Impressive', 4: 'Exceptional', 5: 'Legendary', 6: 'Mythical'}

# ---------- load ----------
loc = json.load(open(f'{BASE}/loc-en-US/localization/kmdata.en-US.json'))
etr = {}
for line in open(f'{BASE}/prototypes/etr.jsonl'):
    r = json.loads(line); etr[r['id']] = r
traits_json = {}
try:
    for r in json.load(open(f'{BASE}/traits.json')):
        traits_json[r['id']] = r
except Exception:
    pass

tables = {}
with open(f'{BASE}/prototypes/lt.jsonl') as f:
    for line in f:
        if '"lt.traits.' not in line:
            continue
        try:
            r = json.loads(line)
        except Exception:
            continue
        if r.get('id', '').startswith('lt.traits.'):
            tables[r['id']] = r

erol_records = [json.loads(l) for l in open(f'{BASE}/prototypes/erol.jsonl')]

# ---------- role display names ----------
def role_display(role_key):
    for k in (f'erol.{role_key}', f'loc.erol.{role_key}', f'role.{role_key}',
              f'erol.{role_key}.name', f'icon.erol.{role_key}'):
        v = loc.get(k)
        if isinstance(v, str) and v and not v.startswith('icon'):
            return v
    # search any loc key ending with the role key whose value is a plain name
    return role_key.replace('2', ' 2').title() if role_key != 'none' else 'No Role'

# ---------- trait names ----------
name_source = collections.Counter()
def trait_name(tid):
    v = loc.get(tid)
    if isinstance(v, str) and v.strip():
        name_source['loc'] += 1
        return v.strip()
    tj = traits_json.get(tid)
    if tj and tj.get('locName'):
        name_source['traits.json'] += 1
        return tj['locName']
    name_source['raw-id'] += 1
    return tid

# ---------- resolver ----------
missing_tables = collections.Counter()
missing_traits = collections.Counter()
empty_drops = collections.Counter()

def resolve(root_id):
    """Return {trait_id: Fraction probability} for one root table roll."""
    dist = collections.defaultdict(Fraction)
    def walk(tid, prob, depth):
        t = tables.get(tid)
        if t is None:
            missing_tables[tid] += 1
            return
        drops = t.get('drops', [])
        total = sum(d.get('tickets', 0) for d in drops)
        if total <= 0:
            return
        for d in drops:
            p = prob * Fraction(d.get('tickets', 0), total)
            iid = d.get('itemId')
            if iid is None:
                empty_drops[tid] += 1
                dist['__EMPTY__'] += p
            elif iid.startswith('lt.'):
                walk(iid, p, depth + 1)
            elif iid.startswith('etr.'):
                if iid not in etr:
                    missing_traits[iid] += 1
                dist[iid] += p
            else:
                dist[f'__OTHER__:{iid}'] += p
    walk(root_id, Fraction(1), 0)
    return dist

# direct-appearance tickets: trait -> {subtable_id: tickets}
direct = collections.defaultdict(dict)
for tid, t in tables.items():
    for d in t.get('drops', []):
        iid = d.get('itemId')
        if iid and iid.startswith('etr.'):
            direct[iid][tid] = direct[iid].get(tid, 0) + d.get('tickets', 0)

# ---------- roles: dedupe erol variants (identical table sets) ----------
roles = {}
for r in erol_records:
    name = r['name']  # e.g. erol.agent
    key = name.split('.', 1)[1]
    t = r.get('traits', {})
    sig = (tuple(t.get('lootTableByQuality', [])), tuple(t.get('lootTablePaid', [])))
    if key in roles and roles[key]['sig'] != sig:
        print(f'WARNING: role {key} variants differ in table sets', file=sys.stderr)
    roles.setdefault(key, {'sig': sig, 'variants': []})
    roles[key]['variants'].append(r['id'])
    roles[key]['byq'] = list(sig[0])
    roles[key]['paid'] = list(sig[1])

results = {}   # role -> {'free': {q: dist}, 'paid': {q: dist}}
for key, info in sorted(roles.items()):
    results[key] = {'free': {}, 'paid': {}}
    for q, tid in enumerate(info['byq'], start=1):
        results[key]['free'][q] = resolve(tid)
    for q, tid in enumerate(info['paid'], start=1):
        results[key]['paid'][q] = resolve(tid)

# sanity: every distribution sums to 1 (modulo EMPTY bucket)
bad_sums = []
for key, kinds in results.items():
    for kind, qs in kinds.items():
        for q, dist in qs.items():
            s = sum(dist.values())
            if abs(float(s) - 1.0) > 1e-9:
                bad_sums.append((key, kind, q, float(s)))
print('distributions not summing to 1:', bad_sums)

# ---------- primary tickets per (role,kind,quality,trait) ----------
def primary_tickets(role_key, kind, q, trait_id, dist):
    """Tickets of the trait in the sub-table contributing most to its probability."""
    info = roles[role_key]
    root = (info['byq'] if kind == 'free' else info['paid'])[q - 1]
    best = (Fraction(-1), 0)
    def walk(tid, prob):
        nonlocal best
        t = tables.get(tid)
        if t is None:
            return
        drops = t.get('drops', [])
        total = sum(d.get('tickets', 0) for d in drops)
        if total <= 0:
            return
        for d in drops:
            p = prob * Fraction(d.get('tickets', 0), total)
            iid = d.get('itemId')
            if iid == trait_id and p > best[0]:
                best = (p, d.get('tickets', 0))
            elif iid and iid.startswith('lt.'):
                walk(iid, p)
    walk(root, Fraction(1))
    return best[1]

# ---------- CSV ----------
rows = []
for key in sorted(results):
    for kind in ('free', 'paid'):
        for q in sorted(results[key][kind]):
            dist = results[key][kind][q]
            for tid, p in dist.items():
                if tid.startswith('__'):
                    continue
                e = etr.get(tid, {})
                rows.append({
                    'role': key, 'paid': 'paid' if kind == 'paid' else 'free', 'quality': q,
                    'quality_name': QUALITY_NAMES[q], 'trait_id': tid,
                    'trait_name': trait_name(tid), 'tier': e.get('tier'),
                    'tickets': primary_tickets(key, kind, q, tid, dist),
                    'effective_pct': round(float(p) * 100, 4),
                })
rows.sort(key=lambda r: (r['role'], r['paid'], r['quality'], -r['effective_pct'], r['trait_id']))
with open(f'{OUT}/km-breeding-data.csv', 'w', newline='') as f:
    w = csv.DictWriter(f, fieldnames=['role', 'paid', 'quality', 'quality_name', 'trait_id', 'trait_name', 'tier', 'tickets', 'effective_pct'])
    w.writeheader(); w.writerows(rows)

# ---------- wiki JSON ----------
wiki = {'quality_names': {str(k): v for k, v in QUALITY_NAMES.items()}, 'roles': []}
for key in sorted(results):
    entry = {'role': key, 'display_name': role_display(key), 'free': {}, 'paid': {}}
    for kind in ('free', 'paid'):
        for q in sorted(results[key][kind]):
            lst = []
            for tid, p in sorted(results[key][kind][q].items(), key=lambda kv: (-kv[1], kv[0])):
                if tid.startswith('__'):
                    continue
                lst.append({'trait_id': tid, 'trait_name': trait_name(tid),
                            'tier': etr.get(tid, {}).get('tier'),
                            'effective_pct': round(float(p) * 100, 4)})
            entry[kind][str(q)] = lst
    wiki['roles'].append(entry)
json.dump(wiki, open(f'{OUT}/km-breeding-wiki-data.json', 'w'), indent=1)

# ---------- analysis stats ----------
stats = {}
stats['roles'] = {k: {'variants': v['variants'], 'display': role_display(k)} for k, v in sorted(roles.items())}
stats['name_source'] = dict(name_source)
stats['missing_tables'] = dict(missing_tables)
stats['missing_traits'] = dict(missing_traits)
stats['empty_drops'] = dict(empty_drops)
stats['bad_sums'] = bad_sums
stats['total_rows'] = len(rows)
# reachable tables
reachable = set()
def mark(tid):
    if tid in reachable or tid not in tables:
        return
    reachable.add(tid)
    for d in tables[tid].get('drops', []):
        iid = d.get('itemId')
        if iid and iid.startswith('lt.'):
            mark(iid)
for info in roles.values():
    for tid in list(info['byq']) + list(info['paid']):
        mark(tid)
stats['tables_total'] = len(tables)
stats['tables_reachable'] = len(reachable)
stats['tables_orphan'] = sorted(set(tables) - reachable)
# pool sizes + distinct traits
all_traits = set()
pool_sizes = {}
for key in sorted(results):
    pool_sizes[key] = {}
    for kind in ('free', 'paid'):
        pool_sizes[key][kind] = {}
        for q in sorted(results[key][kind]):
            ts = {t for t in results[key][kind][q] if not t.startswith('__')}
            pool_sizes[key][kind][q] = len(ts)
            all_traits |= ts
stats['pool_sizes'] = pool_sizes
stats['distinct_traits_in_pools'] = len(all_traits)
stats['pool_trait_ids'] = sorted(all_traits)
# weight by (quality, etr tier) across direct sub-table appearances reached from free roots
wt = collections.defaultdict(collections.Counter)
for key in sorted(results):
    for q, root in enumerate(roles[key]['byq'], start=1):
        seen = set()
        stack = [root]
        while stack:
            tid = stack.pop()
            if tid in seen or tid not in tables:
                continue
            seen.add(tid)
            for d in tables[tid].get('drops', []):
                iid = d.get('itemId')
                if iid and iid.startswith('lt.'):
                    stack.append(iid)
                elif iid and iid.startswith('etr.'):
                    wt[(q, etr.get(iid, {}).get('tier'))][d.get('tickets')] += 1
stats['weight_by_quality_tier'] = {f'Q{q}/T{t}': dict(c) for (q, t), c in sorted(wt.items(), key=lambda kv: str(kv[0]))}
# paid vs free: same membership? same weights?
pf = {}
for key in sorted(results):
    pf[key] = {}
    for q in sorted(set(results[key]['free']) | set(results[key]['paid'])):
        f = {t: p for t, p in results[key]['free'][q].items() if not t.startswith('__')}
        p_ = {t: p for t, p in results[key]['paid'][q].items() if not t.startswith('__')}
        pf[key][q] = {'same_members': set(f) == set(p_),
                      'same_probs': set(f) == set(p_) and all(abs(float(f[t] - p_[t])) < 1e-12 for t in f),
                      'free_n': len(f), 'paid_n': len(p_),
                      'only_free': sorted(set(f) - set(p_)), 'only_paid': sorted(set(p_) - set(f))}
stats['paid_vs_free'] = pf
json.dump(stats, open(f'{OUT}/km-breeding-resolved.json', 'w'), indent=1, default=str)
print('rows:', len(rows), '| distinct traits:', len(all_traits), '| name sources:', dict(name_source))
print('tables:', len(tables), 'reachable:', len(reachable), 'orphans:', len(set(tables) - reachable))
print('missing tables:', dict(missing_tables), '| missing traits:', dict(missing_traits), '| empty drops:', dict(empty_drops))
