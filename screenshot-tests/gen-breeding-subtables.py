#!/usr/bin/env python3
"""Per-entry role/generic sub-table ticket decomposition for the breeding
pools. For each (role, free/paid, quality) root table: the root drops are
the role sub-table and the generic sub-table at 1 ticket each (the 50/50
branch). Emits each union trait's tickets in EACH sub-table (0 when
absent). The role sub-table's 1-ticket nested generic drop (fall-through)
is NOT a trait ticket and is excluded, matching the branch derivation:
pct = 0.5 * roleTickets/roleTotal + 0.5 * genericTickets/genericTotal.
Output: ~/workspace/your_files/km-breeding-subtables.csv
keyed like km-breeding-data.csv (role,paid,quality,trait_id)."""
import json, csv, collections, sys

BASE = '/home/hatch/workspace/km-gamedata/extracted'
OUT = '/home/hatch/workspace/your_files/km-breeding-subtables.csv'

tables = {}
for line in open(f'{BASE}/prototypes/lt.jsonl'):
    if '"lt.traits.' not in line:
        continue
    try:
        r = json.loads(line)
    except Exception:
        continue
    if r.get('id', '').startswith('lt.traits.'):
        tables[r['id']] = r

erol_records = [json.loads(l) for l in open(f'{BASE}/prototypes/erol.jsonl')]
roles = {}
for r in erol_records:
    key = r['name'].split('.', 1)[1]
    t = r.get('traits', {})
    sig = (tuple(t.get('lootTableByQuality', [])), tuple(t.get('lootTablePaid', [])))
    if key in roles and roles[key]['sig'] != sig:
        print(f'WARNING: role {key} variants differ', file=sys.stderr)
    roles.setdefault(key, {'sig': sig})
    roles[key]['byq'] = list(sig[0])
    roles[key]['paid'] = list(sig[1])

def subtable_trait_tickets(table_id):
    """etr trait_id -> tickets for DIRECT etr drops of one sub-table."""
    t = tables.get(table_id)
    out = collections.defaultdict(int)
    if t is None:
        return out
    for d in t.get('drops', []):
        iid = d.get('itemId')
        if iid and iid.startswith('etr.'):
            out[iid] += d.get('tickets', 0)
    return out

rows = []
for key in sorted(roles):
    info = roles[key]
    for kind, roots in (('free', info['byq']), ('paid', info['paid'])):
        for q, root_id in enumerate(roots, start=1):
            root = tables.get(root_id)
            if root is None:
                continue
            subs = [d.get('itemId') for d in root.get('drops', [])
                    if (d.get('itemId') or '').startswith('lt.')]
            role_sub = next((s for s in subs if '.generic.' not in s), None)
            gen_sub = next((s for s in subs if '.generic.' in s), None)
            rt = subtable_trait_tickets(role_sub) if role_sub else collections.defaultdict(int)
            gt = subtable_trait_tickets(gen_sub) if gen_sub else collections.defaultdict(int)
            for tid in sorted(set(rt) | set(gt)):
                rows.append({'role': key, 'paid': kind, 'quality': q,
                             'trait_id': tid, 'role_tickets': rt.get(tid, 0),
                             'generic_tickets': gt.get(tid, 0)})
with open(OUT, 'w', newline='') as f:
    w = csv.DictWriter(f, fieldnames=['role', 'paid', 'quality', 'trait_id', 'role_tickets', 'generic_tickets'])
    w.writeheader(); w.writerows(rows)
print('wrote', len(rows), 'rows to', OUT)
