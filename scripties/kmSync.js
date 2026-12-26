// KM Cloud Sync — client engine for the KM Cloud Storage design (v1).
// Local storage stays the working copy; the server is the durable mirror.
// Nothing in this file ever deletes local data as part of signing in, and an
// empty/partial cloud state never overwrites local data.
//
// The pure section (manifest build inputs, diff classification, merge
// decisions) is free of browser globals so it can be unit-tested in node;
// it is exported as window.kmSyncPure (and module.exports under node).
(function () {
    'use strict';

    // ------------------------------------------------------------------
    // Pure logic
    // ------------------------------------------------------------------

    // Key groups synced as whole-doc blobs (design section 3.2). Doc shape is
    // {localStorageKey: rawStoredString} so a restore is byte-exact. The
    // 'base' group is special: its keys are dynamic (baseDesignState:<name>),
    // collected by prefix, and its doc shape is {keys: {fullKey: value}}.
    var BLOB_GROUPS = {
        settings: {
            keys: ['SelectedXX', 'SelectedXY', 'playerNameInput', 'allianceCodeInput',
                'loadShardInput', 'NobleFilterEfficiencies', 'quickbarLinks',
                'IsHelpShown', 'mapHomeX', 'mapHomeY', 'keywordColoringDic', 'ResearchPlan', 'ResearchPlanBaseline', 'ChampionInventory',
                'SavedDiscordWebHooks', 'BuilderSeparateClassTraits', 'NoblesCompactView']
        },
        army: { keys: ['ArmyTemplates', 'ActiveArmyTemplate'] },
        trading: {
            keys: ['CurrentTradePayout', 'CurrentTradeCosts', 'CurrentXPBonus',
                'CurrentTradeSpeed', 'NoblePayouts', 'Events', 'Resources', 'MyResources']
        },
        base: { prefix: 'baseDesignState:', extraKeys: ['baseDesignSaveNames'] },
        nursery: { keys: ['RecordedBabyCouples', 'currentUploadBabyConfig', 'RecordBabyHiddenServerIds', 'RecordBabyHiddenClientRefs'] }
    };
    var BLOB_GROUP_NAMES = Object.keys(BLOB_GROUPS);

    // True only for the five real blob groups. The server also stores
    // preserved conflict losers as '<group>.conflict-<date>' rows in the
    // same table, and they arrive in manifests and deltas beside the
    // real groups. They are an archive, never data to apply: writing
    // one's entries into localStorage put the LOSING side of every blob
    // conflict back over the winner, and the next flush uploaded it.
    function isSyncGroup(key) {
        return typeof key === 'string' && Object.prototype.hasOwnProperty.call(BLOB_GROUPS, key);
    }

    function dateStamp(d) {
        // "28 Nov 2026" — used in conflict copy names (design section 4.3).
        return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    }

    function isoDate(d) {
        // "2026-11-28" — used in conflict blob doc keys.
        var m = String(d.getMonth() + 1).padStart(2, '0');
        var day = String(d.getDate()).padStart(2, '0');
        return d.getFullYear() + '-' + m + '-' + day;
    }

    function suffixedCopyName(name, d) {
        return name + ' (from this device, ' + dateStamp(d) + ')';
    }

    // Strip the "(from this device, <date>)" conflict-copy suffix from
    // a noble name — repeatedly, since a copy of a copy stacked it.
    // Matthew ordered the suffix gone (2026-12-08): copies keep the
    // plain name now, and names already carrying it are cleaned on
    // load/install. Display- and storage-safe: nobles are identified
    // by uuid everywhere it matters; the name is only the roster key.
    function stripDeviceSuffix(name) {
        if (typeof name !== 'string') return name;
        var out = name;
        var prev = null;
        while (prev !== out) {
            prev = out;
            out = out.replace(/\s*\(from this device,[^)]*\)\s*$/, '');
        }
        out = out.trim();
        return out === '' ? name : out;
    }

    function conflictDocKey(stateKey, d) {
        return stateKey + '.conflict-' + isoDate(d);
    }

    // Stable stringify (object keys sorted recursively) for deep-equality.
    function stableStringify(value) {
        if (value === null || typeof value !== 'object') return JSON.stringify(value);
        if (Array.isArray(value)) {
            return '[' + value.map(stableStringify).join(',') + ']';
        }
        var keys = Object.keys(value).sort();
        var parts = [];
        for (var i = 0; i < keys.length; i++) {
            parts.push(JSON.stringify(keys[i]) + ':' + stableStringify(value[keys[i]]));
        }
        return '{' + parts.join(',') + '}';
    }

    // True when two serialized noble JSON strings describe the same noble,
    // even if key order differs (serialization-noise guard for section 4.3).
    function nobleJsonEqual(a, b) {
        if (a === b) return true;
        try {
            return stableStringify(JSON.parse(a)) === stableStringify(JSON.parse(b));
        } catch (e) {
            return false;
        }
    }

    // The meaningful content of a noble: the fields that define the noble
    // itself, as opposed to the runtime/display state that rides along in
    // the serialized record (Selected, NobleHTML, and each
    // trait's card/runtime fields — a trait's identity is its ID, its only
    // per-noble state is its MythicTier). (The generated StatSummaryHTML
    // is derived at noble initialization and is not serialized at all.)
    // Two records with equal
    // projections are the same noble even when their raw JSON differs
    // byte-for-byte. Works on live Noble instances and parsed JSON alike
    // (same field names).
    function nobleProjection(noble) {
        function traits(list) {
            var out = [];
            if (!list) return out;
            // A noble's trait collections exist in two shapes in the
            // wild: arrays of trait objects (builder-made nobles) and
            // objects keyed by trait ID (imported / older saves —
            // reloadTraits preserves whichever shape was stored). The
            // old code called .forEach on the value and threw for the
            // map shape, which failed EVERY sync flush for any account
            // holding such a noble (offline + endless retry on the
            // Tools page). For map entries the key IS the trait ID;
            // the value may be a bare {} with no ID of its own.
            var entries = [];
            if (Array.isArray(list)) {
                list.forEach(function (t) { entries.push({ t: t, key: null }); });
            } else if (typeof list === 'object') {
                Object.keys(list).forEach(function (k) { entries.push({ t: list[k], key: k }); });
            }
            entries.forEach(function (e) {
                var t = e.t;
                if (!t) return;
                out.push({
                    id: t.ID || e.key || (t.Name && t.Tier ? t.Name + t.Tier : null),
                    mythic: t.MythicTier || null
                });
            });
            // Canonical order so the array and map shapes of the same
            // noble produce the same content tag.
            out.sort(function (a, b) {
                var x = String(a.id), y = String(b.id);
                return x < y ? -1 : x > y ? 1 : 0;
            });
            return out;
        }
        if (!noble || typeof noble !== 'object') return {};
        var proj = {
            name: noble.Name == null ? null : noble.Name,
            tier: noble.Tier == null ? null : noble.Tier,
            level: noble.Level == null ? null : noble.Level,
            role: noble.Role == null ? null : noble.Role,
            gender: noble.Gender == null ? null : noble.Gender,
            talentRank: noble.TalentRank == null ? null : noble.TalentRank,
            talentsUpgraded: noble.TalentsUpraded || {},
            talentRanks: noble.TalentRanks || {},
            inherited: traits(noble.InheretedTraits),
            innate: traits(noble.InnateTraits),
            tags: noble.OnlineTags || {},
            // Nobles keep no army data since 2026-12-10 (army templates
            // reference their commander instead). The key stays, always
            // null, so tags of nobles that already had no army do not
            // move. Builds from before that change still upload records
            // carrying an ArmyComposition (and re-add a default one on
            // load); counting it made the same noble look edited on both
            // sides, and every such sync kept a duplicate copy.
            army: null
        };
        // Planned noble gear (Level Up > Gear, 2026-12-12). Only present
        // when something is equipped, so nobles without gear keep the
        // content tag they had before the field existed.
        var gear = noble.Gear;
        if (gear && typeof gear === 'object' && !Array.isArray(gear) && Object.keys(gear).length) proj.gear = gear;
        // Actually-equipped gear read by Screen Parrot (2026-12-18),
        // separate from the planner's planned Gear above. Same
        // only-when-present rule so existing tags do not move.
        var equipped = noble.Equipped;
        if (equipped && typeof equipped === 'object' && !Array.isArray(equipped) && Object.keys(equipped).length) proj.equipped = equipped;
        return proj;
    }

    // A noble's content without its name: two roster entries with equal
    // substance strings are the same noble, whatever they are called.
    function nobleSubstanceString(noble) {
        var p = nobleProjection(noble);
        p.name = null;
        return stableStringify(p);
    }

    // Field-by-field three-way merge of one noble edited in two places.
    // base: the projection both sides last agreed on (this device's copy
    // of what the cloud held at its last confirmed sync), or null when
    // unknown. A field changed on one side only takes that side's value;
    // a field both sides changed to different values is a conflict and
    // keeps the cloud value in `merged` (the caller keeps the local
    // version as a copy). Map fields (tags, talents) merge per key.
    // No base: every differing field is a conflict (the old behaviour).
    // Returns {merged: record, conflicts: [field], tookLocal: [field]}.
    var MERGE_FIELDS = {
        name: 'Name', tier: 'Tier', level: 'Level', role: 'Role', gender: 'Gender',
        talentRank: 'TalentRank', talentsUpgraded: 'TalentsUpraded', talentRanks: 'TalentRanks',
        inherited: 'InheretedTraits', innate: 'InnateTraits', tags: 'OnlineTags', gear: 'Gear', equipped: 'Equipped'
    };
    var MERGE_MAP_FIELDS = { talentsUpgraded: true, talentRanks: true, tags: true, gear: true, equipped: true };
    var OPTIONAL_MERGE_FIELDS = { gear: true, equipped: true };
    function mergeNobleRecords(base, localRec, cloudRec) {
        function eq(x, y) { return stableStringify(x === undefined ? null : x) === stableStringify(y === undefined ? null : y); }
        function clone(v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); }
        function plain(o) { return o && typeof o === 'object' && !Array.isArray(o); }
        var L = nobleProjection(localRec), C = nobleProjection(cloudRec);
        var merged = clone(cloudRec) || {};
        var conflicts = [], tookLocal = [];
        Object.keys(MERGE_FIELDS).forEach(function (k) {
            var raw = MERGE_FIELDS[k];
            var l = L[k], c = C[k];
            // gear is left out of a projection when empty, so a missing
            // value (in either side or the base) means "no gear", not
            // "unknown".
            var optional = !!OPTIONAL_MERGE_FIELDS[k];
            if (optional) { l = l || {}; c = c || {}; }
            if (eq(l, c)) return;
            if (!base || (!Object.prototype.hasOwnProperty.call(base, k) && !optional)) { conflicts.push(k); return; }
            var b = optional ? (base[k] || {}) : base[k];
            if (eq(c, b)) { merged[raw] = clone(localRec[raw]); tookLocal.push(k); return; }
            if (eq(l, b)) return;
            if (MERGE_MAP_FIELDS[k] && plain(l) && plain(c) && plain(b)) {
                var out = plain(merged[raw]) ? merged[raw] : {};
                var keys = {};
                [l, c, b].forEach(function (o) { Object.keys(o).forEach(function (sk) { keys[sk] = true; }); });
                Object.keys(keys).forEach(function (sk) {
                    if (eq(l[sk], c[sk])) return;
                    if (eq(c[sk], b[sk])) {
                        if (l[sk] === undefined) delete out[sk]; else out[sk] = clone(l[sk]);
                        tookLocal.push(k + '.' + sk);
                        return;
                    }
                    if (eq(l[sk], b[sk])) return;
                    conflicts.push(k + '.' + sk);
                });
                merged[raw] = out;
                return;
            }
            conflicts.push(k);
        });
        return { merged: merged, conflicts: conflicts, tookLocal: tookLocal };
    }

    // "Arga (3)" -> "Arga"; also drops any "(from this device, ...)".
    function nobleBaseName(name) {
        if (typeof name !== 'string') return name;
        var out = name;
        var prev = null;
        while (prev !== out) {
            prev = out;
            out = stripDeviceSuffix(out.replace(/\s*\(\d+\)\s*$/, ''));
        }
        out = out.trim();
        return out === '' ? name : out;
    }

    // Exact duplicates left by the sync conflict-copy path: entries that
    // share a base name ("Arga", "Arga (2)", ...) AND identical content.
    // A copy whose content differs in any way (edited traits, level,
    // tags...) is a real version and is never returned. In each group the
    // plain-named entry (else the lowest "(n)") is kept.
    // list: [{uuid, name, substance}]. Returns [{remove, removeName, keep, keepName}].
    function findDuplicateNobleCopies(list) {
        var groups = {};
        (list || []).forEach(function (n) {
            if (!n || !n.uuid || typeof n.name !== 'string' || typeof n.substance !== 'string') return;
            var key = nobleBaseName(n.name) + '\x00' + n.substance;
            (groups[key] = groups[key] || []).push(n);
        });
        function rank(n) {
            var base = nobleBaseName(n.name);
            if (n.name === base) return 0;
            var m = /\((\d+)\)\s*$/.exec(n.name);
            return m ? Number(m[1]) : 1e9;
        }
        var out = [];
        Object.keys(groups).forEach(function (key) {
            var g = groups[key];
            if (g.length < 2) return;
            var seen = {};
            g = g.filter(function (n) { if (seen[n.uuid]) return false; seen[n.uuid] = true; return true; });
            g.sort(function (a, b) {
                var d = rank(a) - rank(b);
                if (d) return d;
                return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
            });
            for (var i = 1; i < g.length; i++) {
                out.push({ remove: g[i].uuid, removeName: g[i].name, keep: g[0].uuid, keepName: g[0].name });
            }
        });
        return out;
    }

    // The canonical string a noble's content tag is computed over: the
    // tag is sha256 of this string (see localNobles). Since the
    // 2026-11-29 contract change the server stores and returns this
    // tag verbatim instead of deriving a hash from the raw record.
    function nobleProjectionString(noble) {
        return stableStringify(nobleProjection(noble));
    }

    // A blob doc counts as "empty" when it has no keys, or every value is an
    // empty/absent placeholder ('' / 'null' / '{}' / '[]'). Used by the
    // settings default-vs-real rule in section 4.3.
    function isEmptyBlobDoc(docObj) {
        if (!docObj || typeof docObj !== 'object') return true;
        var keys = Object.keys(docObj);
        // The base group's doc wraps its entries in {keys: {...}}.
        if (keys.length === 1 && keys[0] === 'keys' && docObj.keys && typeof docObj.keys === 'object') {
            return isEmptyBlobDoc(docObj.keys);
        }
        if (keys.length === 0) return true;
        for (var i = 0; i < keys.length; i++) {
            var v = docObj[keys[i]];
            if (v === null || v === undefined) continue;
            if (typeof v === 'object') {
                if (!isEmptyBlobDoc(v)) return false;
                continue;
            }
            var s = String(v).trim();
            if (s === '' || s === 'null' || s === '{}' || s === '[]' || s === 'undefined') continue;
            return false;
        }
        return true;
    }

    function indexBy(list, field) {
        var out = {};
        (list || []).forEach(function (item) { out[item[field]] = item; });
        return out;
    }

    // Classify nobles by uuid + content hash (design section 4.2 step 3).
    // localList / cloudList: [{uuid, hash, deleted?}]. Returns uuid arrays.
    // A cloud row the account has tombstoned (deleted flag, no hash or
    // content) is never a conflict and never a download: with a local
    // holder it lands in cloudDeleted for reconciliation; without one it
    // is simply already gone.
    function classifyNobles(localList, cloudList) {
        var local = indexBy(localList, 'uuid');
        var cloud = indexBy(cloudList, 'uuid');
        var plan = { upload: [], skip: [], conflicts: [], download: [], cloudDeleted: [] };
        Object.keys(local).forEach(function (uuid) {
            if (!cloud[uuid]) plan.upload.push(uuid);
            else if (cloud[uuid].deleted) plan.cloudDeleted.push(uuid);
            // Skip when the content tags match, or when the cloud still
            // reports the legacy raw-record hash and the local record is
            // byte-identical to it (pre-tag rows not yet re-uploaded).
            else if (cloud[uuid].hash === local[uuid].hash) plan.skip.push(uuid);
            else if (local[uuid].legacyHash && cloud[uuid].hash === local[uuid].legacyHash) plan.skip.push(uuid);
            else plan.conflicts.push(uuid);
        });
        Object.keys(cloud).forEach(function (uuid) {
            if (!local[uuid] && !cloud[uuid].deleted) plan.download.push(uuid);
        });
        return plan;
    }

    // Classify blob groups by state_key + content hash.
    // localList / cloudList: [{key, hash}]. Returns state_key arrays.
    function classifyBlobs(localList, cloudList) {
        var local = indexBy(localList, 'key');
        var cloud = indexBy((cloudList || []).filter(function (b) { return isSyncGroup(b && b.key); }), 'key');
        var plan = { upload: [], skip: [], conflicts: [], download: [] };
        Object.keys(local).forEach(function (key) {
            if (!cloud[key]) plan.upload.push(key);
            else if (cloud[key].hash === local[key].hash) plan.skip.push(key);
            else plan.conflicts.push(key);
        });
        Object.keys(cloud).forEach(function (key) {
            if (!local[key]) plan.download.push(key);
        });
        return plan;
    }

    // Blob conflict resolution (design section 4.3): later updated_at wins,
    // loser preserved as a conflict doc — except settings, where an untouched
    // empty cloud default loses cleanly to real local data (no artifact).
    // Times are epoch ms; returns {winner: 'local'|'cloud', preserveLoser: bool}.
    function planBlobResolution(stateKey, localDocObj, cloudDocObj, localUpdatedAt, cloudUpdatedAt) {
        if (stateKey === 'settings' && isEmptyBlobDoc(cloudDocObj) && !isEmptyBlobDoc(localDocObj)) {
            return { winner: 'local', preserveLoser: false };
        }
        if (stateKey === 'settings' && isEmptyBlobDoc(localDocObj) && !isEmptyBlobDoc(cloudDocObj)) {
            return { winner: 'cloud', preserveLoser: false };
        }
        if ((localUpdatedAt || 0) > (cloudUpdatedAt || 0)) {
            return { winner: 'local', preserveLoser: true };
        }
        return { winner: 'cloud', preserveLoser: true };
    }

    // Decide what a per-item syncNobles result means (design sections 4.3/5).
    // result: {status, reason?}. Returns 'accepted' | 'remint' | 'conflict' | 'failed'.
    function resolveUploadResult(result) {
        if (!result) return 'failed';
        if (result.status === 'accepted' || result.status === 'ok') return 'accepted';
        if (result.status === 'foreign' || result.status === 'foreign-owner' ||
            result.status === 'foreign_uuid' ||
            result.reason === 'foreign' || result.reason === 'foreign-owner' ||
            result.reason === 'foreign_uuid' ||
            result.reason === 'owned-by-other') return 'remint';
        if (result.status === 'conflict') return 'conflict';
        return 'failed';
    }

    // Split noble upload items into requests of at most maxCount nobles and
    // roughly maxBytes of payload (design section 4.2 step 4: 25 / 512 KB).
    // items: [{uuid, noble_json}].
    function chunkNobles(items, maxCount, maxBytes) {
        maxCount = maxCount || 25;
        maxBytes = maxBytes || 512 * 1024;
        var chunks = [];
        var current = [];
        var currentBytes = 0;
        (items || []).forEach(function (item) {
            var size = (item.noble_json ? item.noble_json.length : 0) + (item.uuid ? item.uuid.length : 0) + 96;
            if (current.length > 0 && (current.length >= maxCount || currentBytes + size > maxBytes)) {
                chunks.push(current);
                current = [];
                currentBytes = 0;
            }
            current.push(item);
            currentBytes += size;
        });
        if (current.length > 0) chunks.push(current);
        return chunks;
    }

    // Tombstones (ongoing sync only, design section 5): uuids that were
    // synced before (in the marker) but are no longer present locally.
    // Absence at first sign-in is never passed through here.
    // ---- noble record shape repair --------------------------------
    // v1.211 dropped the Noble constructor's statSummary parameter. A
    // caller still using the old 12-argument layout (a stale cached
    // script next to the new constructor) shifted every argument after
    // the traits one slot left, and the noble was saved like that:
    //   Role        <- the old stat summary (HTML or undefined)
    //   Level       <- the role name ("Level Captain - Captain")
    //   UUID        <- false (sync then minted a fresh id)
    //   OnlineTags  <- the defaults, plus the uuid spelled out one
    //                  character per key ('0','1',...)
    //   ArmyComposition <- the real OnlineTags
    //   Gender      <- the real ArmyComposition ([object Object] on
    //                  the breeding button)
    // The real Level and Gender went into a parameter that is never
    // stored, so they cannot be recovered: Level falls back to the
    // army composition's recorded level or 1, Gender to unset.
    // Everything else is put back. Mutates and returns true when the
    // record changed. Safe on healthy records (returns false).
    var NOBLE_ROLES = ['Captain', 'Knight', 'Merchant', 'Subjugator', 'Explorer', 'Collier'];
    function looksLikeOnlineTags(o) {
        if (!o || typeof o !== 'object' || Array.isArray(o)) return false;
        return 'Showoff' in o || 'Online' in o || 'Trade' in o || 'Imported' in o || 'Free' in o;
    }
    function repairNobleRecord(r) {
        if (!r || typeof r !== 'object') return false;
        var changed = false;
        var tags = (r.OnlineTags && typeof r.OnlineTags === 'object' && !Array.isArray(r.OnlineTags)) ? r.OnlineTags : null;
        // 1. The uuid spelled into OnlineTags, one character per key.
        var spelled = '';
        if (tags && typeof tags['0'] === 'string' && tags['0'].length === 1) {
            for (var i = 0; typeof tags[String(i)] === 'string' && tags[String(i)].length === 1; i++) {
                spelled += tags[String(i)];
                delete tags[String(i)];
            }
            changed = true;
        }
        if (typeof r.UUID !== 'string' || !r.UUID) {
            if (spelled) { r.UUID = spelled; changed = true; }
            else if (r.UUID !== undefined) { delete r.UUID; changed = true; } // false/null: the constructor mints one
        }
        // 2. The real OnlineTags sitting in ArmyComposition, and the real
        //    ArmyComposition sitting in Gender.
        if (looksLikeOnlineTags(r.ArmyComposition)) {
            r.OnlineTags = Object.assign({}, tags || {}, r.ArmyComposition);
            r.ArmyComposition = (r.Gender && typeof r.Gender === 'object') ? r.Gender : null;
            r.Gender = null;
            changed = true;
        } else if (r.Gender && typeof r.Gender === 'object') {
            if (r.ArmyComposition == null) r.ArmyComposition = r.Gender;
            r.Gender = null;
            changed = true;
        }
        // 3. The role name sitting in Level.
        if (typeof r.Level === 'string' && NOBLE_ROLES.indexOf(r.Level) !== -1) {
            r.Role = r.Level;
            var armyLevel = r.ArmyComposition && typeof r.ArmyComposition === 'object' ? Number(r.ArmyComposition.Level) : NaN;
            r.Level = (isFinite(armyLevel) && armyLevel >= 1) ? armyLevel : 1;
            changed = true;
        } else if (typeof r.Level === 'string' && r.Level.trim() !== '' && isFinite(Number(r.Level))) {
            r.Level = Number(r.Level);
            changed = true;
        } else if (r.Level != null && typeof r.Level !== 'number') {
            r.Level = 1;
            changed = true;
        }
        // 4. Gender is 'Male', 'Female' or unset; Role is a role name.
        if (r.Gender != null && r.Gender !== 'Male' && r.Gender !== 'Female') {
            r.Gender = null;
            changed = true;
        }
        if (r.Role != null && NOBLE_ROLES.indexOf(r.Role) === -1) {
            r.Role = 'Captain';
            changed = true;
        }
        return changed;
    }

    // A conflicted tombstone may be re-sent at the row's current
    // version only when the cloud row's content is exactly what this
    // device last confirmed (marker hash): the version moved without
    // anyone changing the noble. No confirmed hash, no current hash,
    // or a different hash means the cloud copy is newer than the
    // delete, and the delete must not override it.
    function tombstoneRetryAllowed(confirmedHash, currentHash) {
        return !!confirmedHash && !!currentHash && confirmedHash === currentHash;
    }

    // What a tombstoned DELTA row does to this device's copy:
    // 'none'   — the noble is not held here;
    // 'remove' — held, and unchanged since this device confirmed it
    //            (tag or legacy raw hash equals the marker's hash): the
    //            local copy IS the deleted noble;
    // 'keep'   — held but changed since confirmation, OR never
    //            confirmed here at all. Local data is never destroyed by
    //            cloud state it was not reconciled against (the first-
    //            sync rule); the noble re-uploads at the tombstone's
    //            version, which brings it back on every device. The old
    //            delta path removed never-confirmed nobles outright.
    function deltaTombstoneAction(localHash, localLegacy, syncedHash) {
        if (localHash === undefined) return 'none';
        if (syncedHash === undefined || syncedHash === null || syncedHash === '') return 'keep';
        if (localHash === syncedHash || (localLegacy !== undefined && localLegacy === syncedHash)) return 'remove';
        return 'keep';
    }

    function deriveTombstones(syncedUuids, localUuids) {
        var local = {};
        (localUuids || []).forEach(function (u) { local[u] = true; });
        return (syncedUuids || []).filter(function (u) { return !local[u]; });
    }

    // Build the serialized doc string for one blob group from raw stored
    // strings. entries: {localStorageKey: rawString}. Base group wraps.
    function buildBlobDocString(stateKey, entries) {
        if (stateKey === 'base') return JSON.stringify({ keys: entries || {} });
        return JSON.stringify(entries || {});
    }

    function parseBlobDoc(docString) {
        if (docString == null) return null;
        if (typeof docString === 'object') return docString;
        try { return JSON.parse(docString); } catch (e) { return null; }
    }

    var Pure = {
        BLOB_GROUPS: BLOB_GROUPS,
        BLOB_GROUP_NAMES: BLOB_GROUP_NAMES,
        isSyncGroup: isSyncGroup,
        dateStamp: dateStamp,
        isoDate: isoDate,
        suffixedCopyName: suffixedCopyName,
        stripDeviceSuffix: stripDeviceSuffix,
        conflictDocKey: conflictDocKey,
        stableStringify: stableStringify,
        nobleJsonEqual: nobleJsonEqual,
        nobleProjection: nobleProjection,
        nobleProjectionString: nobleProjectionString,
        nobleSubstanceString: nobleSubstanceString,
        nobleBaseName: nobleBaseName,
        findDuplicateNobleCopies: findDuplicateNobleCopies,
        mergeNobleRecords: mergeNobleRecords,
        isEmptyBlobDoc: isEmptyBlobDoc,
        classifyNobles: classifyNobles,
        classifyBlobs: classifyBlobs,
        planBlobResolution: planBlobResolution,
        resolveUploadResult: resolveUploadResult,
        chunkNobles: chunkNobles,
        deriveTombstones: deriveTombstones,
        tombstoneRetryAllowed: tombstoneRetryAllowed,
        repairNobleRecord: repairNobleRecord,
        deltaTombstoneAction: deltaTombstoneAction,
        buildBlobDocString: buildBlobDocString,
        parseBlobDoc: parseBlobDoc,
        sha256Hex: null // attached below (needs crypto.subtle at call time)
    };

    // SHA-256 hex of the exact string given (design: hash what is sent/stored).
    function sha256Hex(str) {
        var subtle = (typeof crypto !== 'undefined' && crypto.subtle) ? crypto.subtle : null;
        if (!subtle) return Promise.reject(new Error('crypto.subtle unavailable'));
        var bytes = new TextEncoder().encode(str);
        return subtle.digest('SHA-256', bytes).then(function (buf) {
            var out = '';
            var view = new Uint8Array(buf);
            for (var i = 0; i < view.length; i++) {
                out += view[i].toString(16).padStart(2, '0');
            }
            return out;
        });
    }
    Pure.sha256Hex = sha256Hex;

    if (typeof window !== 'undefined') window.kmSyncPure = Pure;
    if (typeof module !== 'undefined' && module.exports) module.exports = Pure;

    // ------------------------------------------------------------------
    // Browser engine (not loaded under node)
    // ------------------------------------------------------------------
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    var MARKER_KEY = 'km_sync';
    var PROGRESS_KEY = 'km_sync_progress';
    var DELETES_KEY = 'km_deleted_uuids';
    // uuid -> ms when this device deleted it. Lets a conflicted
    // tombstone tell "the version moved under unrelated bookkeeping"
    // apart from "someone edited or restored this noble AFTER I
    // deleted it" (see settleTombstones).
    var DELETE_TIMES_KEY = 'km_deleted_at';
    // group -> ms of this device's LATEST local edit to that blob group.
    // A blob conflict is "newest edit wins"; the old stamp
    // (marker.blobTimes) was written once at first sync and never moved,
    // so every later conflict compared the cloud's last write against
    // that old time and the cloud nearly always won.
    var EDIT_TIMES_KEY = 'km_blob_edit_times';
    var blobSeen = {};          // group -> raw snapshot last observed

    var marker = null;        // km_sync record (ongoing-sync mode) or null
    var progress = null;      // km_sync_progress record during first sign-in
    var mode = 'signed-out';  // signed-out|cloud-off|checking|awaiting-confirm|declined|first-sync|idle|syncing|offline|error
    var lastPanelHtml = null;  // last signed-in panel markup rendered (no-op render guard)
    var statusText = '';
    var summaryText = '';
    var claimNote = '';
    // A note a sync raised about something it did to the roster (a
    // deleted noble kept, a conflict copy, nobles added from the cloud).
    // It used to be written into summaryText, and the very next flush
    // — which a restore itself triggers — replaced it with the compact
    // summary, so the player never saw it. Notes now live beside the
    // summary for NOTE_TTL_MS (persisted in the marker across reloads).
    var NOTE_TTL_MS = 24 * 60 * 60 * 1000;
    var syncNote = '';
    var syncNoteAt = 0;
    function setSyncNote(text) {
        syncNote = text;
        syncNoteAt = Date.now();
        if (marker) { marker.lastNote = text; marker.lastNoteAt = syncNoteAt; }
    }
    function currentSyncNote() {
        if (!syncNote && marker && marker.lastNote) { syncNote = marker.lastNote; syncNoteAt = marker.lastNoteAt || 0; }
        if (!syncNote || Date.now() - syncNoteAt > NOTE_TTL_MS) return '';
        return syncNote;
    }
    // Recently Deleted Nobles expander (settings account area).
    var deletedState = { email: null, loaded: false, loading: false, error: false, open: false, missingOpen: false, nobles: [], activeUuids: null, downloading: false, restoring: {}, restoringAll: false, actionError: '' };
    var lastDeletedHtml = null;
    var pendingPlan = null;   // first-sign-in plan awaiting confirmation
    var pendingManifests = null;
    var flushing = false;
    var flushQueued = false;
    var debounceTimer = null;
    var failStreak = 0;
    var retryTimer = null;
    var lastSyncedFingerprint = null;
    var suppressDirty = false;
    var initialized = false;

    function storageGet(key) {
        try {
            var raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : null;
        } catch (e) { return null; }
    }
    function storageSet(key, value) {
        try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* quota etc. */ }
    }
    function storageRemove(key) {
        try { localStorage.removeItem(key); } catch (e) { /* ignore */ }
    }

    // uuid -> projection string of the noble as the cloud last held it
    // when this device confirmed it: the common ancestor for a
    // field-by-field merge (mergeNobleRecords). Local only; old builds
    // never read it, so it changes nothing on the server.
    var BASE_KEY = 'km_noble_base';
    var nobleBases = null;
    function baseOf(uuid) {
        nobleBases = nobleBases || storageGet(BASE_KEY) || {};
        var s = nobleBases[uuid];
        if (!s) return null;
        try { return JSON.parse(s); } catch (e) { return null; }
    }
    function setBase(uuid, rec) {
        if (!uuid) return;
        nobleBases = nobleBases || storageGet(BASE_KEY) || {};
        if (rec && typeof rec === 'object') nobleBases[uuid] = Pure.nobleProjectionString(rec);
        else delete nobleBases[uuid];
        storageSet(BASE_KEY, nobleBases);
    }
    function setBaseJson(uuid, json) {
        try { setBase(uuid, JSON.parse(json)); } catch (e) { /* unparseable: leave the base */ }
    }

    function loadMarker() { marker = storageGet(MARKER_KEY); }
    function saveMarker() { if (marker) storageSet(MARKER_KEY, marker); }

    // Explicit local-deletion journal. A synced noble's cloud tombstone is
    // derived ONLY from an entry here — recorded by the UI delete paths at
    // the moment of deletion — never from a noble merely being absent
    // locally. Absence can also mean the roster failed to load (a script
    // 404/splash on a half-deployed build leaves the in-memory roster
    // empty); treating that as "deleted everything" wiped a player's
    // whole cloud roster on the v1.305 first load inside the promote
    // window (2026-12-08). Deletion intent is now the only source.
    function loadDeletes() { return storageGet(DELETES_KEY) || []; }
    function saveDeletes(list) { storageSet(DELETES_KEY, list); }
    function loadDeleteTimes() { return storageGet(DELETE_TIMES_KEY) || {}; }
    function noteLocalDeletion(uuid) {
        if (!uuid) return;
        var list = loadDeletes();
        if (list.indexOf(uuid) === -1) { list.push(uuid); saveDeletes(list); }
        var times = loadDeleteTimes();
        times[uuid] = Date.now();
        storageSet(DELETE_TIMES_KEY, times);
        invalidateDeletedPanel();
        notifyDirty();
    }
    function forgetLocalDeletion(uuid) {
        var list = loadDeletes();
        var i = list.indexOf(uuid);
        if (i !== -1) { list.splice(i, 1); saveDeletes(list); }
        var times = loadDeleteTimes();
        if (times[uuid] !== undefined) { delete times[uuid]; storageSet(DELETE_TIMES_KEY, times); }
    }
    function groupSnapshot(stateKey) {
        try {
            return groupStorageKeys(stateKey).sort().map(function (k) {
                return k + '=' + (localStorage.getItem(k) || '');
            }).join('\x00');
        } catch (e) { return null; }
    }
    function loadEditTimes() { return storageGet(EDIT_TIMES_KEY) || {}; }
    // Record the time of any local edit to a blob group since the last
    // observation. Called on every local save (notifyDirty) and at the
    // start of a flush; sync's own write-backs are folded in silently
    // by resetBlobSeen so they never read as edits.
    function noteBlobEdits() {
        var times = null;
        BLOB_GROUP_NAMES.forEach(function (k) {
            var snap = groupSnapshot(k);
            if (snap === null) return;
            if (blobSeen[k] !== undefined && blobSeen[k] !== snap) {
                times = times || loadEditTimes();
                times[k] = Date.now();
            }
            blobSeen[k] = snap;
        });
        if (times) storageSet(EDIT_TIMES_KEY, times);
    }
    function resetBlobSeen() {
        BLOB_GROUP_NAMES.forEach(function (k) {
            var snap = groupSnapshot(k);
            if (snap !== null) blobSeen[k] = snap;
        });
    }
    // When this device last edited the group. Unknown (an edit made
    // before edit times were tracked) counts as now: the edit is
    // pending, so it happened after the last confirmed sync.
    function localEditTime(stateKey) {
        var t = loadEditTimes()[stateKey];
        return (typeof t === 'number' && t > 0) ? t : Date.now();
    }
    // The cloud row's last write as epoch ms. The server's updated_at is
    // a zone-less local datetime; updated_at_ms (epoch, from the server)
    // is preferred whenever present.
    function cloudWriteTime(cur) {
        if (cur && typeof cur.updated_at_ms === 'number' && cur.updated_at_ms > 0) return cur.updated_at_ms;
        var ms = cur && cur.updated_at ? Date.parse(String(cur.updated_at).replace(' ', 'T')) : 0;
        return isNaN(ms) ? 0 : ms;
    }
    function loadProgress() { progress = storageGet(PROGRESS_KEY); }
    function saveProgress() { if (progress) storageSet(PROGRESS_KEY, progress); }
    function clearProgress() { progress = null; storageRemove(PROGRESS_KEY); }

    function authToken() {
        return window.kmAuth ? window.kmAuth.getToken() : null;
    }

    function currentEmail() {
        var e = window.kmAuth && typeof window.kmAuth.getEmail === 'function' ? window.kmAuth.getEmail() : null;
        return e ? String(e).trim().toLowerCase() : null;
    }

    // The in-memory marker is only usable for the account that is signed
    // in NOW. The marker is loaded from storage at startup whatever the
    // session, and used to drive flushes regardless of who was signed
    // in: after a Google account switch the old account's marker pushed
    // into the new account (reminting ids it called foreign), pulled the
    // new account's delta past the first-sync confirmation, and healed
    // its nobles in. Modes before a verified ongoing sync never flush.
    var NO_FLUSH_MODES = { 'signed-out': true, checking: true, 'awaiting-confirm': true, declined: true, 'first-sync': true };
    function markerForCurrentAccount() {
        if (!marker) return false;
        var email = currentEmail();
        if (!email || !marker.email) return false;
        return String(marker.email).trim().toLowerCase() === email;
    }
    // The roster finished loading from storage (mainController's
    // loadState sets NoblesRosterLoaded). Until then the in-memory
    // roster is empty or partial, and a cloud noble installed into it
    // would be saved OVER the full stored roster, losing every noble
    // that never reached the cloud. A mainController too old to set the
    // flag leaves it undefined: treated as loaded (the old behaviour).
    function rosterReady() {
        return typeof NoblesRosterLoaded === 'undefined' || NoblesRosterLoaded === true;
    }
    function syncAllowed() {
        return !!authToken() && markerForCurrentAccount() && !NO_FLUSH_MODES[mode];
    }

    // One KM cloud call. Resolves {ok, status, json, html} — html=true when
    // the host's bot check answered with a page instead of JSON (section 5:
    // back off, never treat as data). Never rejects.
    function kmApi(path, options) {
        options = options || {};
        var token = authToken();
        var headers = { 'Authorization': 'Bearer ' + token, 'X-Arcade-Token': token };
        var fetchOpts = { method: options.method || 'GET', headers: headers };
        if (options.body !== undefined) {
            headers['Content-Type'] = 'application/json';
            fetchOpts.body = JSON.stringify(options.body);
        }
        return fetch(ApiUrl(path), fetchOpts).then(function (res) {
            return res.text().then(function (text) {
                var trimmed = (text || '').trim();
                // Judge the answer by its BODY, not its Content-Type
                // header. A bot-check splash is a markup body: it
                // starts with '<' and never parses as JSON. Real JSON
                // labelled text/html has reached this app before —
                // the recordBaby endpoint served its {"ok":true}
                // answer as text/html until the server was fixed
                // (PR #679) — and a header-based veto throws the body
                // away unparsed, so the caller can never recover data
                // that was actually fine; the Record Babies sheet's
                // own pre-kmApi fetch judged by body shape alone for
                // exactly this reason (v1.320). So: a body that parses
                // as JSON is data whatever its header claims; a body
                // that does not parse keeps the splash treatment
                // (markup, an HTML header, or any non-empty non-JSON
                // body is never data).
                var json = null;
                var parsed = false;
                if (trimmed && trimmed.charAt(0) !== '<') {
                    try { json = JSON.parse(trimmed); parsed = true; } catch (e) { /* not JSON */ }
                }
                var looksHtml = !parsed && (trimmed.charAt(0) === '<' ||
                    (res.headers.get('content-type') || '').indexOf('text/html') >= 0 ||
                    trimmed.length > 0);
                return { ok: res.ok, status: res.status, json: json, html: looksHtml };
            });
        }).catch(function () {
            return { ok: false, status: 0, json: null, html: false, networkError: true };
        });
    }

    function noteFailure() {
        failStreak++;
        return Math.min(30000, 1000 * Math.pow(2, failStreak));
    }
    function noteSuccess() { failStreak = 0; }

    // ---------------- local inventory ----------------

    function newUuid() {
        return Date.now().toString(36) + Math.random().toString(36).slice(2);
    }

    // The roster as sync sees it: [{uuid, name, json, hash, legacyHash}].
    // Serialization is JSON.stringify of the noble object — the exact
    // string localStorage holds per noble and the exact string sent as
    // noble_json. `hash` is the content tag: sha256 over the noble's
    // canonical projection (meaningful fields only), so records that
    // differ only in runtime/display state tag identically on every
    // device. `legacyHash` is the pre-tag sha256 of the raw record,
    // kept so rows/markers written before content tags still compare
    // correctly during the transition.
    function localNobles() {
        var out = [];
        if (typeof Nobles === 'undefined' || !Nobles) return Promise.resolve(out);
        var names = Object.keys(Nobles);
        var chain = Promise.resolve();
        var mintedAny = false;
        names.forEach(function (key) {
            chain = chain.then(function () {
                var noble = Nobles[key];
                if (!noble || !noble.Name) return;
                if (!noble.UUID) { noble.UUID = newUuid(); mintedAny = true; }
                var json = JSON.stringify(noble);
                return sha256Hex(json).then(function (legacyHash) {
                    return sha256Hex(Pure.nobleProjectionString(noble)).then(function (tag) {
                        out.push({ uuid: noble.UUID, name: noble.Name, json: json, hash: tag, legacyHash: legacyHash });
                    });
                });
            });
        });
        return chain.then(function () {
            if (mintedAny && typeof saveState === 'function') saveState();
            return out;
        });
    }

    function groupStorageKeys(stateKey) {
        var group = Pure.BLOB_GROUPS[stateKey];
        if (!group) return [];
        var keys = [];
        if (group.keys) keys = keys.concat(group.keys);
        if (group.extraKeys) keys = keys.concat(group.extraKeys);
        if (group.prefix) {
            for (var i = 0; i < localStorage.length; i++) {
                var k = localStorage.key(i);
                if (k && k.indexOf(group.prefix) === 0) keys.push(k);
            }
        }
        return keys;
    }

    // One blob group as {key, doc, hash, entries} (doc = serialized string).
    function localBlob(stateKey) {
        var entries = {};
        groupStorageKeys(stateKey).forEach(function (k) {
            var v = null;
            try { v = localStorage.getItem(k); } catch (e) { /* ignore */ }
            if (v !== null && v !== undefined) entries[k] = v;
        });
        var doc = Pure.buildBlobDocString(stateKey, entries);
        return sha256Hex(doc).then(function (hash) {
            return { key: stateKey, doc: doc, hash: hash, entries: entries };
        });
    }

    function localBlobs() {
        var out = [];
        var chain = Promise.resolve();
        Pure.BLOB_GROUP_NAMES.forEach(function (stateKey) {
            chain = chain.then(function () {
                return localBlob(stateKey).then(function (b) { out.push(b); });
            });
        });
        return chain.then(function () { return out; });
    }

    function buildLocalManifest() {
        return Promise.all([localNobles(), localBlobs()]).then(function (parts) {
            return { nobles: parts[0], blobs: parts[1] };
        });
    }

    // ---------------- cloud manifest / content ----------------

    function cloudManifestFrom(json) {
        json = json || {};
        return {
            account_id: json.account_id != null ? json.account_id : null,
            sync_counter: json.sync_counter || 0,
            nobles: (json.nobles || []).map(function (n) {
                return { uuid: n.uuid, version: n.version || 0, hash: n.hash || '', updated_at: n.updated_at || null, deleted: !!(n.deleted || n.deleted_at) };
            }),
            blobs: (json.blobs || []).filter(function (b) {
                return Pure.isSyncGroup(b && (b.state_key || b.key));
            }).map(function (b) {
                return { key: b.state_key || b.key, version: b.version || 0, hash: b.hash || '', updated_at: b.updated_at || null };
            })
        };
    }

    // Full content read (design section 5: since=0 is the recovery/full
    // form). Returns {noblesByUuid: {uuid: {noble_json, version, hash,
    // deleted_at}}, blobsByKey: {key: {doc, version, hash, deleted_at}},
    // sync_counter} or null when content is unavailable.
    function fetchCloudContent() {
        return kmApi('syncState?since=0').then(function (res) {
            if (!res.ok || !res.json) return null;
            var out = { noblesByUuid: {}, blobsByKey: {}, sync_counter: res.json.sync_counter || 0 };
            (res.json.nobles || []).forEach(function (n) {
                out.noblesByUuid[n.uuid] = n;
            });
            (res.json.blobs || []).forEach(function (b) {
                if (!Pure.isSyncGroup(b && (b.state_key || b.key))) return;
                out.blobsByKey[b.state_key || b.key] = b;
            });
            return out;
        });
    }

    // ---------------- applying cloud data locally ----------------

    function rehydrate(jsonString) {
        try {
            var parsed = JSON.parse(jsonString);
            if (typeof reloadTraits === 'function') reloadTraits(parsed);
            if (typeof rehydrateNobleJson === 'function') return rehydrateNobleJson(parsed);
            return parsed;
        } catch (e) { return null; }
    }

    // Insert/replace a noble in the local roster from its cloud JSON.
    // The server row's uuid is the noble's identity: legacy rows can
    // carry a noble_json whose embedded UUID is stale or missing, and
    // installing one of those under its embedded id made the noble
    // unrecognisable to sync (the reconcile Download "did nothing":
    // the rows installed, but under ids the cloud does not know, so
    // they still counted as missing — and the next flush re-uploaded
    // them as duplicates). Callers with a cloud row pass its uuid.
    function installCloudNoble(jsonString, authoritativeUuid) {
        var noble = rehydrate(jsonString);
        if (!noble || !noble.Name) return null;
        if (authoritativeUuid && noble.UUID !== authoritativeUuid) {
            noble.UUID = authoritativeUuid;
        }
        // Name cleanup: the "(from this device, ...)" suffix never
        // belongs on a roster name. If the plain name is held by a
        // DIFFERENT noble, take the next free "(n)" form rather than
        // overwriting it in the name-keyed roster.
        var plain = Pure.stripDeviceSuffix(noble.Name);
        var finalName = plain;
        if (Nobles[finalName] && Nobles[finalName].UUID !== noble.UUID) {
            var i = 2;
            while (Nobles[plain + ' (' + i + ')'] && Nobles[plain + ' (' + i + ')'].UUID !== noble.UUID) i++;
            finalName = plain + ' (' + i + ')';
        }
        noble.Name = finalName;
        // One uuid, one roster entry. A noble renamed on another device
        // arrives under its new name; the old-name entry holding the
        // same uuid is that same noble's stale copy. Left in place it
        // was a twin sharing one identity: deleting the stale twin
        // journaled the live noble's uuid, and the next time that noble
        // was absent here the journal tombstoned it on every device.
        Object.keys(Nobles).forEach(function (k) {
            if (k !== finalName && Nobles[k] && Nobles[k].UUID === noble.UUID) delete Nobles[k];
        });
        Nobles[finalName] = noble;
        return noble;
    }

    function persistLocal() {
        // saveState() calls kmSync.notifyDirty() — sync's own write-back
        // must not re-trigger a flush, or every flush schedules the next
        // one ~2.5s later forever.
        suppressDirty = true;
        try {
            if (typeof saveState === 'function') saveState();
            if (typeof refreshNobles === 'function') {
                try { refreshNobles(); } catch (e) { /* screen may not be built yet */ }
            }
        } finally { suppressDirty = false; }
    }

    // Additive tool-state keys: absence from an incoming doc is NOT a
    // deletion. These keys accumulate user state (an inventory, a plan),
    // and an older or partial doc — this device's own previous upload
    // echoed back, a doc written before the key existed — must never
    // erase them by omission.
    var ADDITIVE_BLOB_KEYS = { ChampionInventory: true, ResearchPlan: true, ResearchPlanBaseline: true };
    // Grow-only lists (Record Babies deletions made on any device): an
    // incoming doc is UNIONED with the local list, never a replacement,
    // so two devices deleting different records both keep their deletes.
    var UNION_BLOB_KEYS = { RecordBabyHiddenServerIds: true, RecordBabyHiddenClientRefs: true };
    function unionListString(localRaw, incomingRaw) {
        function parse(raw) {
            try { var v = JSON.parse(raw || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; }
        }
        var out = parse(localRaw);
        parse(incomingRaw).forEach(function (v) { if (out.indexOf(v) === -1) out.push(v); });
        return JSON.stringify(out);
    }

    // Write a blob doc's entries back into localStorage (+ live globals for
    // the keys other screens hold in memory).
    function applyBlobDoc(stateKey, docObj) {
        if (!docObj || !Pure.isSyncGroup(stateKey)) return;
        var entries = stateKey === 'base' ? (docObj.keys || {}) : docObj;
        var groupKeys = {};
        groupStorageKeys(stateKey).forEach(function (k) { groupKeys[k] = true; });
        Object.keys(entries).forEach(function (k) { groupKeys[k] = true; });
        Object.keys(groupKeys).forEach(function (k) {
            try {
                if (UNION_BLOB_KEYS[k]) {
                    if (entries[k] !== undefined && entries[k] !== null) {
                        localStorage.setItem(k, unionListString(localStorage.getItem(k), entries[k]));
                    }
                }
                else if (entries[k] === undefined && ADDITIVE_BLOB_KEYS[k]) {
                    // absent ≠ deleted for additive keys — keep the local value
                }
                else if (entries[k] === undefined || entries[k] === null) localStorage.removeItem(k);
                else localStorage.setItem(k, entries[k]);
            } catch (e) { /* ignore */ }
        });
        // Refresh in-memory copies where the app keeps them.
        try {
            if (stateKey === 'settings') {
                if (entries.quickbarLinks !== undefined && typeof quickbarLinks !== 'undefined') {
                    quickbarLinks = JSON.parse(entries.quickbarLinks || '{}');
                    if (typeof refreshQuickBar === 'function') refreshQuickBar();
                }
                if (entries.SavedDiscordWebHooks !== undefined && typeof SavedDiscordWebHooks !== 'undefined') {
                    SavedDiscordWebHooks = JSON.parse(entries.SavedDiscordWebHooks || '{}');
                }
                if (entries.keywordColoringDic !== undefined && typeof keywordColoringDic !== 'undefined') {
                    keywordColoringDic = JSON.parse(entries.keywordColoringDic || '{}');
                    if (typeof migrateKeywordColoringDic === 'function') migrateKeywordColoringDic();
                }
                ['playerNameInput', 'allianceCodeInput', 'loadShardInput'].forEach(function (id) {
                    var el = document.getElementById(id);
                    if (el && entries[id] !== undefined) el.value = entries[id];
                });
                // A pulled blank name: refill it from the server profile.
                if (window.AlliancePortal && window.AlliancePortal.fillBlankName) window.AlliancePortal.fillBlankName();
                if (entries.mapHomeX !== undefined && typeof MapHome !== 'undefined') {
                    MapHome.X = entries.mapHomeX;
                    MapHome.Y = entries.mapHomeY;
                }
                if (entries.ChampionInventory !== undefined && typeof refreshChampionInventoryFromSync === 'function') {
                    // localStorage already holds the applied value (above);
                    // reload the in-memory inventory and re-render if open.
                    refreshChampionInventoryFromSync();
                }
            }
            if (stateKey === 'army' && typeof loadArmyTemplates === 'function') {
                // localStorage already holds the applied values (above);
                // refresh the live globals the army sheet reads, and
                // redraw the sheet so its cards edit the new objects.
                if (typeof refreshArmyTemplatesFromStorage === 'function') refreshArmyTemplatesFromStorage();
                else loadArmyTemplates();
            }
            if (stateKey === 'nursery') {
                if (entries.RecordedBabyCouples !== undefined && typeof RecordedBabyCouples !== 'undefined') {
                    RecordedBabyCouples = JSON.parse(entries.RecordedBabyCouples || '{}');
                }
                if (entries.currentUploadBabyConfig !== undefined && typeof currentUploadBabyConfig !== 'undefined') {
                    currentUploadBabyConfig = JSON.parse(entries.currentUploadBabyConfig);
                }
            }
        } catch (e) { /* globals refresh is best-effort; storage is authoritative */ }
    }

    // ---------------- shared upload helpers ----------------

    // Upload one chunk of nobles. items: [{uuid, json, hash, baseVersion}].
    // Returns per-item results array (aligned by uuid) or null on transport
    // failure (HTML/network/5xx) — caller keeps the items unconfirmed.
    function postNobleChunk(items) {
        var body = {
            nobles: items.map(function (it) {
                return { uuid: it.uuid, noble_json: it.json, hash: it.hash, base_version: it.baseVersion || 0 };
            })
        };
        return kmApi('syncNobles', { method: 'POST', body: body }).then(function (res) {
            if (res.status === 503) { mode = 'cloud-off'; return null; }
            if (res.status === 401) { onUnauthorized(); return null; }
            if (!res.ok || !res.json) return null;
            var results = res.json.results || res.json.nobles || [];
            var byUuid = {};
            results.forEach(function (r) { if (r && r.uuid) byUuid[r.uuid] = r; });
            return byUuid;
        });
    }

    // Post tombstones and return the server's PER-ITEM results
    // ({uuid: result}) — the endpoint answers 200 with individual
    // accepted / conflict / rejected entries inside, so an HTTP ok alone
    // must never be read as "every delete landed". Resolves null on
    // transport failure (caller keeps the items unconfirmed and retries
    // next flush).
    function postTombstones(tombstones) {
        if (!tombstones.length) return Promise.resolve({});
        var body = {
            nobles: [],
            tombstones: tombstones.map(function (t) {
                return { uuid: t.uuid, base_version: t.baseVersion || 0 };
            })
        };
        return kmApi('syncNobles', { method: 'POST', body: body }).then(function (res) {
            if (res.status === 503) { mode = 'cloud-off'; return null; }
            if (res.status === 401) { onUnauthorized(); return null; }
            if (!res.ok || !res.json) return null;
            var results = res.json.results || [];
            var byUuid = {};
            results.forEach(function (r) { if (r && r.uuid) byUuid[r.uuid] = r; });
            return byUuid;
        });
    }

    // PUT one blob doc. Returns {outcome:'accepted', version} |
    // {outcome:'conflict', current} | {outcome:'failed'}.
    function putBlob(stateKey, doc, hash, baseVersion, updatedAtIso) {
        var body = { state_key: stateKey, doc: doc, hash: hash, base_version: baseVersion || 0, updated_at: updatedAtIso };
        return kmApi('putState', { method: 'POST', body: body }).then(function (res) {
            if (res.status === 503) { mode = 'cloud-off'; return { outcome: 'failed' }; }
            if (res.status === 401) { onUnauthorized(); return { outcome: 'failed' }; }
            if (res.status === 409) {
                var cur = (res.json && (res.json.current || res.json)) || {};
                return {
                    outcome: 'conflict',
                    current: {
                        doc: cur.doc != null ? cur.doc : null,
                        version: cur.version || 0,
                        hash: cur.hash || '',
                        updated_at: cur.updated_at || null,
                        updated_at_ms: cur.updated_at_ms || null
                    }
                };
            }
            if (!res.ok || !res.json) return { outcome: 'failed' };
            return { outcome: 'accepted', version: res.json.version || (baseVersion || 0) + 1 };
        });
    }

    // Resolve a blob conflict per section 4.3 and finish the write.
    // ctx: {localDoc, localHash, localUpdatedAt(ms), current:{doc,version,updated_at}}
    // Returns {applied:'local'|'cloud', version} or null on failure.
    function resolveBlobConflict(stateKey, ctx) {
        var cloudDocObj = Pure.parseBlobDoc(ctx.current.doc);
        var localDocObj = Pure.parseBlobDoc(ctx.localDoc);
        var cloudMs = cloudWriteTime(ctx.current);
        var plan = Pure.planBlobResolution(stateKey, localDocObj, cloudDocObj, ctx.localUpdatedAt || 0, cloudMs);
        var conflictKey = Pure.conflictDocKey(stateKey, new Date());
        var preserve = function (loserDoc) {
            if (!plan.preserveLoser || loserDoc == null) return Promise.resolve();
            var docStr = typeof loserDoc === 'string' ? loserDoc : JSON.stringify(loserDoc);
            return sha256Hex(docStr).then(function (h) {
                return putBlob(conflictKey, docStr, h, 0, new Date().toISOString()).then(function (res) {
                    // One archive per group per day already exists: keep
                    // this loser too, under a time-suffixed key, instead
                    // of silently dropping it on the 409.
                    if (res && res.outcome === 'conflict') {
                        var t = new Date();
                        var hms = String(t.getHours()).padStart(2, '0') + String(t.getMinutes()).padStart(2, '0') + String(t.getSeconds()).padStart(2, '0');
                        return putBlob(conflictKey + 'T' + hms, docStr, h, 0, t.toISOString());
                    }
                });
            }).then(function () { /* artifact is best-effort */ });
        };
        if (plan.winner === 'local') {
            return preserve(ctx.current.doc).then(function () {
                return putBlob(stateKey, ctx.localDoc, ctx.localHash, ctx.current.version, new Date(ctx.localUpdatedAt || Date.now()).toISOString());
            }).then(function (res) {
                if (res.outcome === 'accepted') return { applied: 'local', version: res.version };
                return null;
            });
        }
        return preserve(ctx.localDoc).then(function () {
            noteBlobEdits();
            applyBlobDoc(stateKey, cloudDocObj);
            resetBlobSeen();
            return { applied: 'cloud', version: ctx.current.version };
        });
    }

    function onUnauthorized() {
        mode = 'error';
        statusText = 'Problem: session expired — sign in again to sync. Your data is safe on this device.';
        if (window.kmAuth) window.kmAuth.refreshProfile();
        renderPanel();
    }

    // ---------------- first sign-in (design section 4.2) ----------------

    function markerMatchesAccount(manifest, email) {
        if (!marker) return false;
        if (manifest && manifest.account_id != null && marker.account_id != null) {
            return String(marker.account_id) === String(manifest.account_id);
        }
        return marker.email === email;
    }

    function prepareFirstSync(manifest) {
        if (!rosterReady()) {
            // Plan against the real roster, never a not-yet-loaded one.
            mode = 'checking';
            setTimeout(function () { if (mode === 'checking') prepareFirstSync(manifest); }, 1000);
            return Promise.resolve(null);
        }
        mode = 'checking';
        statusText = 'Checking what needs to sync…';
        renderPanel();
        return buildLocalManifest().then(function (local) {
            var noblePlan = Pure.classifyNobles(local.nobles, manifest.nobles);
            var blobPlan = Pure.classifyBlobs(local.blobs, manifest.blobs);
            pendingManifests = { local: local, cloud: manifest };
            pendingPlan = { nobles: noblePlan, blobs: blobPlan };
            var uploadCount = noblePlan.upload.length + blobPlan.upload.length;
            var conflictCount = noblePlan.conflicts.length + blobPlan.conflicts.length;
            if (uploadCount === 0 && conflictCount === 0 && noblePlan.cloudDeleted.length === 0) {
                // Nothing to upload: pure download/restore path (step 6).
                return runFirstSync();
            }
            mode = 'awaiting-confirm';
            statusText = 'Upload ' + noblePlan.upload.length + ' nobles and ' + blobPlan.upload.length +
                ' setting groups to account ' + (window.kmAuth ? window.kmAuth.getEmail() : '') + '?' +
                (conflictCount ? ' ' + conflictCount + ' item(s) differ from the cloud copy — both versions will be kept.' : '') +
                (noblePlan.cloudDeleted.length ? ' ' + noblePlan.cloudDeleted.length + ' noble(s) were deleted on your account — unchanged copies here will be removed, changed copies kept and re-uploaded.' : '') +
                (noblePlan.download.length ? ' ' + noblePlan.download.length + ' nobles from your account will be added to this device.' : '');
            renderPanel();
            return null;
        }).catch(function (err) {
            if (window.console && console.error) console.error('[kmSync] prepare failed', err);
            mode = 'error';
            statusText = 'Problem: could not prepare sync' + (err && err.message ? ' (' + err.message + ')' : '') + '. Your data is safe on this device.';
            renderPanel();
        });
    }

    function freshProgress(email) {
        return {
            email: email,
            startedAt: Date.now(),
            confirmedNobles: {},   // uuid -> server version
            confirmedNobleHashes: {}, // uuid -> hash of the noble_json that was confirmed
            adoptedHashes: {},     // uuid -> cloud hash adopted as synced
            confirmedBlobs: {},    // state_key -> server version
            confirmedBlobHashes: {}, // state_key -> hash of the doc that was confirmed
            appliedCloud: {},      // state_key -> true when the cloud doc was applied locally this run
            deletedNobles: {},     // uuid -> tombstone version reconciled this run
            reminted: {},          // old uuid -> new uuid
            failures: []           // {kind, id, reason}
        };
    }

    function runFirstSync() {
        if (!pendingPlan || !pendingManifests) return Promise.resolve();
        var local = pendingManifests.local;
        var cloud = pendingManifests.cloud;
        var plan = pendingPlan;
        var email = window.kmAuth ? window.kmAuth.getEmail() : null;
        loadProgress();
        if (!progress || progress.email !== email) {
            progress = freshProgress(email);
            saveProgress();
        }
        // Confirmations from older builds carry no content hash; they are
        // only honoured when the hash matches what this run is sending.
        progress.confirmedNobleHashes = progress.confirmedNobleHashes || {};
        progress.confirmedBlobHashes = progress.confirmedBlobHashes || {};
        progress.deletedNobles = progress.deletedNobles || {};
        mode = 'first-sync';
        statusText = 'Syncing…';
        renderPanel();
        var phase = 'starting';

        var counts = { uploaded: 0, already: 0, downloaded: 0, conflicts: 0, reminted: 0, failed: 0, removed: 0 };
        counts.already = plan.nobles.skip.length + plan.blobs.skip.length;
        var localNobleByUuid = {};
        local.nobles.forEach(function (n) { localNobleByUuid[n.uuid] = n; });
        var localBlobByKey = {};
        local.blobs.forEach(function (b) { localBlobByKey[b.key] = b; });
        var cloudNobleByUuid = {};
        cloud.nobles.forEach(function (n) { cloudNobleByUuid[n.uuid] = n; });
        var cloudBlobByKey = {};
        cloud.blobs.forEach(function (b) { cloudBlobByKey[b.key] = b; });

        // Content for downloads/conflicts is fetched lazily, once.
        var contentPromise = null;
        function cloudContent() {
            if (!contentPromise) contentPromise = fetchCloudContent();
            return contentPromise;
        }

        // Reconcile one uuid the account has tombstoned while this device
        // still holds a local copy. The tombstone carries no content, so
        // there is nothing to fetch and nothing to conflict-compare:
        // - unchanged since this sync (or this account's marker) last
        //   confirmed it → the local copy IS the deleted noble; remove it
        //   and record the deletion as reconciled.
        // - changed since confirmation, or never confirmed here → local
        //   data is never destroyed by cloud state: keep the noble and
        //   re-upload it at the tombstone's version; the server upsert
        //   clears the tombstone and the noble is back on the account
        //   deliberately, on every device alike.
        function resolveCloudDeleted(uuid) {
            var localNoble = localNobleByUuid[uuid];
            if (!localNoble) return Promise.resolve();
            if (progress.deletedNobles[uuid]) return Promise.resolve();
            var cloudRow = cloudNobleByUuid[uuid];
            var tombVersion = cloudRow ? (cloudRow.version || 0) : 0;
            var confirmedHash = progress.confirmedNobleHashes[uuid] || progress.adoptedHashes[uuid] || null;
            if (!confirmedHash && marker && markerMatchesAccount(cloud, email) && marker.nobleHashes) {
                confirmedHash = marker.nobleHashes[uuid] || null;
            }
            if (confirmedHash && confirmedHash === localNoble.hash) {
                if (typeof Nobles !== 'undefined' && Nobles) {
                    var heldName = null;
                    Object.keys(Nobles).forEach(function (k) { if (Nobles[k] && Nobles[k].UUID === uuid) heldName = k; });
                    if (heldName) delete Nobles[heldName];
                }
                progress.confirmedNobles[uuid] = tombVersion;
                progress.deletedNobles[uuid] = tombVersion;
                counts.removed++;
                saveProgress();
                return Promise.resolve();
            }
            var item = { uuid: uuid, json: localNoble.json, hash: localNoble.hash, baseVersion: tombVersion };
            return postNobleChunk([item]).then(function (results) {
                if (!results) {
                    counts.failed++;
                    progress.failures.push({ kind: 'noble', id: uuid, reason: 'no response from server' });
                    saveProgress();
                    return;
                }
                var r = results[uuid];
                if (Pure.resolveUploadResult(r) === 'accepted') {
                    progress.confirmedNobles[uuid] = r.version || (item.baseVersion + 1);
                    progress.confirmedNobleHashes[uuid] = item.hash;
                    counts.uploaded++;
                    saveProgress();
                    return;
                }
                if (Pure.resolveUploadResult(r) === 'conflict' && r && r.version) {
                    // The tombstone's version moved under us (the
                    // account's own sync activity): retry once at the
                    // version the server reports.
                    item.baseVersion = r.version;
                    return postNobleChunk([item]).then(function (results2) {
                        var r2 = results2 && results2[uuid];
                        if (r2 && Pure.resolveUploadResult(r2) === 'accepted') {
                            progress.confirmedNobles[uuid] = r2.version || (item.baseVersion + 1);
                            progress.confirmedNobleHashes[uuid] = item.hash;
                            counts.uploaded++;
                        } else {
                            counts.failed++;
                            progress.failures.push({ kind: 'noble', id: uuid, reason: 'deleted-row conflict' });
                        }
                        saveProgress();
                    });
                }
                counts.failed++;
                progress.failures.push({ kind: 'noble', id: uuid, reason: (r && (r.reason || r.status)) || 'rejected' });
                saveProgress();
            });
        }

        // --- upload local-only nobles (chunked, resumable) ---
        phase = 'uploading nobles';
        var uploadItems = plan.nobles.upload
            .filter(function (uuid) {
                if (!progress.confirmedNobles[uuid]) return true;
                var n = localNobleByUuid[uuid];
                return !n || progress.confirmedNobleHashes[uuid] !== n.hash;
            })
            .map(function (uuid) {
                var n = localNobleByUuid[uuid];
                return { uuid: uuid, json: n.json, hash: n.hash, baseVersion: 0 };
            });
        var chain = Promise.resolve();
        Pure.chunkNobles(uploadItems).forEach(function (chunk) {
            chain = chain.then(function () {
                return postNobleChunk(chunk).then(function (results) {
                    if (!results) { counts.failed += chunk.length; progress.failures.push({ kind: 'noble-chunk', id: String(chunk.length ? chunk[0].uuid : '?').slice(0, 8), reason: 'no response from server' }); return; }
                    var remints = [];
                    chunk.forEach(function (item) {
                        var r = results[item.uuid];
                        var action = Pure.resolveUploadResult(r);
                        if (action === 'accepted') {
                            progress.confirmedNobles[item.uuid] = r.version || 1;
                            progress.confirmedNobleHashes[item.uuid] = item.hash;
                            counts.uploaded++;
                        } else if (action === 'remint') {
                            remints.push(item);
                        } else if (action === 'conflict' && r.current && r.current.noble_json) {
                            // Server already has a version of this uuid: treat
                            // through the conflict path below.
                            plan.nobles.conflicts.push(item.uuid);
                            cloudNobleByUuid[item.uuid] = { uuid: item.uuid, version: r.version || 0, hash: r.current.hash || '' };
                        } else {
                            counts.failed++;
                            progress.failures.push({ kind: 'noble', id: item.uuid, reason: (r && (r.reason || r.status)) || 'rejected' });
                        }
                    });
                    saveProgress();
                    // Foreign-owned uuids: mint a fresh uuid locally, re-upload.
                    remints.forEach(function (item) {
                        var noble = Nobles[localNobleByUuid[item.uuid].name];
                        if (!noble) return;
                        var oldUuid = item.uuid;
                        noble.UUID = newUuid();
                        progress.reminted[oldUuid] = noble.UUID;
                        counts.reminted++;
                        delete progress.confirmedNobles[oldUuid];
                    });
                    if (remints.length) {
                        persistLocal();
                        return localNobles().then(function (fresh) {
                            var freshByUuid = {};
                            fresh.forEach(function (n) { freshByUuid[n.uuid] = n; });
                            var retry = remints.map(function (item) {
                                var n = freshByUuid[progress.reminted[item.uuid]];
                                return n ? { uuid: n.uuid, json: n.json, hash: n.hash, baseVersion: 0 } : null;
                            }).filter(Boolean);
                            return postNobleChunk(retry).then(function (retryResults) {
                                if (!retryResults) { counts.failed += retry.length; return; }
                                retry.forEach(function (item) {
                                    var r = retryResults[item.uuid];
                                    if (Pure.resolveUploadResult(r) === 'accepted') {
                                        progress.confirmedNobles[item.uuid] = r.version || 1;
                                        progress.confirmedNobleHashes[item.uuid] = item.hash;
                                        counts.uploaded++;
                                    } else {
                                        counts.failed++;
                                        progress.failures.push({ kind: 'noble', id: item.uuid, reason: 'rejected after re-mint' });
                                    }
                                });
                                saveProgress();
                            });
                        });
                    }
                });
            });
        });

        // --- cloud-deleted rows held locally: reconcile, never fail ---
        chain = chain.then(function () {
            phase = 'reconciling deletions';
            var delChain = Promise.resolve();
            (plan.nobles.cloudDeleted || []).forEach(function (uuid) {
                delChain = delChain.then(function () { return resolveCloudDeleted(uuid); });
            });
            return delChain;
        });

        // --- noble conflicts: cloud keeps the uuid, local kept as a copy ---
        chain = chain.then(function () {
            var conflictChain = Promise.resolve();
            plan.nobles.conflicts.forEach(function (uuid) {
                conflictChain = conflictChain.then(function () {
                    var localNoble = localNobleByUuid[uuid];
                    if (!localNoble) return;
                    if (progress.confirmedNobles[uuid] && progress.adoptedHashes[uuid]) return;
                    return cloudContent().then(function (content) {
                        var cloudRow = content && content.noblesByUuid[uuid];
                        if (cloudRow && (cloudRow.deleted || cloudRow.deleted_at)) {
                            // A tombstone reached the conflict path (it can
                            // land between the manifest read and an upload
                            // answer): reconcile it like any cloud-deleted
                            // row instead of failing on its missing content.
                            return resolveCloudDeleted(uuid);
                        }
                        if (!cloudRow || !cloudRow.noble_json) {
                            counts.failed++;
                            progress.failures.push({ kind: 'noble', id: uuid, reason: 'cloud content unavailable' });
                            saveProgress();
                            return;
                        }
                        if (Pure.nobleJsonEqual(localNoble.json, cloudRow.noble_json)) {
                            // Same noble, serialization noise only: adopt.
                            progress.confirmedNobles[uuid] = cloudRow.version || cloudNobleByUuid[uuid].version || 1;
                            progress.adoptedHashes[uuid] = cloudRow.hash || cloudNobleByUuid[uuid].hash;
                            saveProgress();
                            return;
                        }
                        // Substance check via the projection tag: a claimed
                        // legacy row reports a raw-record hash, so raw
                        // inequality alone must not mint a copy when the two
                        // records are the same noble in substance (only
                        // runtime/display state or serialization differs).
                        var cloudObj = null;
                        try { cloudObj = JSON.parse(cloudRow.noble_json); } catch (e) { cloudObj = null; }
                        var substance = cloudObj
                            ? sha256Hex(Pure.nobleProjectionString(cloudObj))
                            : Promise.resolve(null);
                        return substance.then(function (cloudTag) {
                            if (cloudTag && cloudTag === localNoble.hash) {
                                progress.confirmedNobles[uuid] = cloudRow.version || cloudNobleByUuid[uuid].version || 1;
                                progress.adoptedHashes[uuid] = cloudRow.hash || cloudNobleByUuid[uuid].hash;
                                saveProgress();
                                return;
                            }
                            // Build the local copy under a fresh uuid.
                            // Plain name (no "(from this device, ...)"
                            // suffix — Matthew ordered it gone); the
                            // cloud version's name is reserved below so
                            // the copy steps aside to "(2)" when both
                            // carry the same plain name.
                            var copyName = Pure.stripDeviceSuffix(localNoble.name);
                            var taken = {};
                            Object.keys(Nobles).forEach(function (k) { taken[k] = true; });
                            if (cloudObj && cloudObj.Name) taken[Pure.stripDeviceSuffix(cloudObj.Name)] = true;
                            var finalName = copyName;
                            var i = 2;
                            while (taken[finalName]) { finalName = copyName + ' (' + i + ')'; i++; }
                            var copyObj = JSON.parse(localNoble.json);
                            copyObj.Name = finalName;
                            copyObj.UUID = newUuid();
                            var copyJson = JSON.stringify(copyObj);
                            // The copy uploads under its CONTENT TAG like
                            // every other noble — a raw-record hash here
                            // could never match the copy's tag again, so
                            // the copy re-conflicted (and re-copied) on
                            // every retried first sync.
                            return sha256Hex(Pure.nobleProjectionString(copyObj)).then(function (copyHash) {
                                return postNobleChunk([{ uuid: copyObj.UUID, json: copyJson, hash: copyHash, baseVersion: 0 }]).then(function (results) {
                                    var r = results && results[copyObj.UUID];
                                    if (Pure.resolveUploadResult(r) !== 'accepted') {
                                        counts.failed++;
                                        progress.failures.push({ kind: 'noble', id: uuid, reason: 'conflict copy rejected' });
                                        saveProgress();
                                        return;
                                    }
                                    progress.confirmedNobles[copyObj.UUID] = r.version || 1;
                                    // Install both versions locally: the copy
                                    // preserves the local version, the cloud
                                    // version takes the uuid (and its name key).
                                    var copyNoble = rehydrate(copyJson);
                                    if (copyNoble) Nobles[finalName] = copyNoble;
                                    delete Nobles[localNoble.name];
                                    installCloudNoble(cloudRow.noble_json, uuid);
                                    progress.confirmedNobles[uuid] = cloudRow.version || cloudNobleByUuid[uuid].version || 1;
                                    progress.adoptedHashes[uuid] = cloudRow.hash || cloudNobleByUuid[uuid].hash;
                                    counts.conflicts++;
                                    counts.uploaded++;
                                    saveProgress();
                                });
                            });
                        });
                    });
                });
            });
            return conflictChain;
        });

        // --- downloads: cloud-only nobles ---
        chain = chain.then(function () {
            phase = 'downloading';
            if (!plan.nobles.download.length) return;
            return cloudContent().then(function (content) {
                plan.nobles.download.forEach(function (uuid) {
                    var row = content && content.noblesByUuid[uuid];
                    if (row && (row.deleted || row.deleted_at)) {
                        // Tombstoned on the account and not held locally:
                        // already gone — nothing to download, no failure.
                        progress.confirmedNobles[uuid] = row.version || (cloudNobleByUuid[uuid] && cloudNobleByUuid[uuid].version) || 0;
                        progress.deletedNobles[uuid] = progress.confirmedNobles[uuid];
                        return;
                    }
                    if (!row || !row.noble_json) {
                        counts.failed++;
                        progress.failures.push({ kind: 'noble', id: uuid, reason: 'cloud content unavailable' });
                        return;
                    }
                    if (installCloudNoble(row.noble_json, uuid)) {
                        progress.confirmedNobles[uuid] = row.version || cloudNobleByUuid[uuid].version || 1;
                        progress.adoptedHashes[uuid] = row.hash || cloudNobleByUuid[uuid].hash;
                        counts.downloaded++;
                    }
                });
                saveProgress();
            });
        });

        // --- blobs: uploads, conflicts, downloads ---
        chain = chain.then(function () {
            phase = 'syncing data groups';
            var blobChain = Promise.resolve();
            var doPut = function (stateKey) {
                var b = localBlobByKey[stateKey];
                if (!b) return Promise.resolve();
                // A confirmation only counts for the exact doc it confirmed:
                // if the local doc changed since (the app writes settings as
                // it is used), the group must be sent again.
                if (progress.confirmedBlobs[stateKey] && progress.confirmedBlobHashes[stateKey] === b.hash) return Promise.resolve();
                var baseVersion = cloudBlobByKey[stateKey] ? cloudBlobByKey[stateKey].version : 0;
                var localTime = localEditTime(stateKey);
                return putBlob(stateKey, b.doc, b.hash, baseVersion, new Date(localTime).toISOString()).then(function (res) {
                    if (res.outcome === 'accepted') {
                        progress.confirmedBlobs[stateKey] = res.version;
                        progress.confirmedBlobHashes[stateKey] = b.hash;
                        counts.uploaded++;
                        saveProgress();
                        return;
                    }
                    if (res.outcome === 'conflict') {
                        return resolveBlobConflict(stateKey, {
                            localDoc: b.doc, localHash: b.hash, localUpdatedAt: localTime,
                            current: res.current
                        }).then(function (resolved) {
                            if (resolved) {
                                progress.confirmedBlobs[stateKey] = resolved.version;
                                if (resolved.applied === 'local') progress.confirmedBlobHashes[stateKey] = b.hash;
                                counts.uploaded++;
                                if (resolved.applied === 'cloud') { counts.downloaded++; progress.appliedCloud[stateKey] = true; }
                            } else {
                                counts.failed++;
                                progress.failures.push({ kind: 'blob', id: stateKey, reason: 'conflict unresolved' });
                            }
                            saveProgress();
                        });
                    }
                    counts.failed++;
                    progress.failures.push({ kind: 'blob', id: stateKey, reason: 'rejected' });
                    saveProgress();
                });
            };
            plan.blobs.upload.forEach(function (stateKey) {
                blobChain = blobChain.then(function () { return doPut(stateKey); });
            });
            plan.blobs.conflicts.forEach(function (stateKey) {
                blobChain = blobChain.then(function () { return doPut(stateKey); });
            });
            plan.blobs.download.forEach(function (stateKey) {
                if (!Pure.isSyncGroup(stateKey)) return;
                blobChain = blobChain.then(function () {
                    if (progress.confirmedBlobs[stateKey] && progress.appliedCloud[stateKey]) return;
                    return cloudContent().then(function (content) {
                        var row = content && content.blobsByKey[stateKey];
                        var docObj = row && Pure.parseBlobDoc(row.doc);
                        if (!docObj) {
                            counts.failed++;
                            progress.failures.push({ kind: 'blob', id: stateKey, reason: 'cloud content unavailable' });
                            return;
                        }
                        applyBlobDoc(stateKey, docObj);
                        progress.confirmedBlobs[stateKey] = row.version || (cloudBlobByKey[stateKey] && cloudBlobByKey[stateKey].version) || 1;
                        progress.appliedCloud[stateKey] = true;
                        counts.downloaded++;
                        saveProgress();
                    });
                });
            });
            return blobChain;
        });

        // --- verify, then (and only then) write the marker ---
        chain = chain.then(function () {
            phase = 'verifying';
            persistLocal();
            return kmApi('syncState').then(function (res) {
                if (!res.ok || !res.json) throw new Error('verify fetch failed');
                var finalCloud = cloudManifestFrom(res.json);
                return buildLocalManifest().then(function (finalLocal) {
                    var cloudHashes = {};
                    finalCloud.nobles.forEach(function (n) { cloudHashes[n.uuid] = n.hash; });
                    var ok = counts.failed === 0;
                    var problems = [];
                    if (counts.failed > 0) problems.push(counts.failed + ' item(s) failed during sync');
                    // Verify checks that the server holds what this run SENT
                    // (the plan-time snapshot), not that local data stood
                    // still during the sync — the app keeps writing settings
                    // (e.g. while the user navigates), and a mid-sync local
                    // edit is the next sync's business, not a failure.
                    var planNobleHash = {};
                    local.nobles.forEach(function (n) { planNobleHash[n.uuid] = n.hash; });
                    finalLocal.nobles.forEach(function (n) {
                        var expect = planNobleHash[n.uuid] !== undefined ? planNobleHash[n.uuid] : n.hash;
                        if (cloudHashes[n.uuid] === undefined) { ok = false; problems.push('noble ' + String(n.uuid).slice(0, 8) + ' not on server'); }
                        else if (cloudHashes[n.uuid] !== expect && progress.adoptedHashes[n.uuid] !== cloudHashes[n.uuid]) { ok = false; problems.push('noble ' + String(n.uuid).slice(0, 8) + ' hash differs'); }
                    });
                    var cloudBlobHashes = {};
                    finalCloud.blobs.forEach(function (b) { cloudBlobHashes[b.key] = b.hash; });
                    var planBlobByKey = {};
                    local.blobs.forEach(function (b) { planBlobByKey[b.key] = b; });
                    finalLocal.blobs.forEach(function (b) {
                        var planB = planBlobByKey[b.key];
                        var expectHash = planB ? planB.hash : b.hash;
                        if (progress.appliedCloud && progress.appliedCloud[b.key]) expectHash = cloudBlobHashes[b.key];
                        if (cloudBlobHashes[b.key] !== undefined) {
                            if (cloudBlobHashes[b.key] !== expectHash) {
                                ok = false;
                                var diffKey = '';
                                if (planB && planB.entries && b.entries) {
                                    var allKeys = {};
                                    Object.keys(planB.entries).forEach(function (k) { allKeys[k] = 1; });
                                    Object.keys(b.entries).forEach(function (k) { allKeys[k] = 1; });
                                    Object.keys(allKeys).forEach(function (k) {
                                        if (!diffKey && planB.entries[k] !== b.entries[k]) diffKey = k;
                                    });
                                }
                                problems.push('group ' + b.key + ' hash differs' + (diffKey ? ' (local key ' + diffKey + ' changed)' : ''));
                            }
                        } else if (!Pure.isEmptyBlobDoc(Pure.parseBlobDoc(b.doc))) {
                            // Cloud does not hold this group at all, but local
                            // has real data in it: the upload did not land.
                            ok = false; problems.push('group ' + b.key + ' not on server');
                        }
                    });
                    if (!ok) throw new Error('verify mismatch [' + problems.slice(0, 4).join('; ') + (problems.length > 4 ? '; +' + (problems.length - 4) + ' more' : '') + '] of ' + finalLocal.nobles.length + ' nobles/' + finalLocal.blobs.length + ' groups, server lists ' + finalCloud.nobles.length + '/' + finalCloud.blobs.length);
                    var nobleVersions = {}, nobleHashes = {}, blobVersions = {}, blobHashes = {}, blobTimes = {};
                    var finalLocalUuids = {};
                    finalLocal.nobles.forEach(function (n) { finalLocalUuids[n.uuid] = true; });
                    finalCloud.nobles.forEach(function (n) {
                        // A row the account still holds as a tombstone and
                        // this device does not hold is fully reconciled:
                        // keep it out of the marker so it is never mistaken
                        // for a synced noble awaiting a delete.
                        if (n.deleted && !finalLocalUuids[n.uuid]) return;
                        nobleVersions[n.uuid] = n.version; nobleHashes[n.uuid] = n.hash;
                    });
                    finalLocal.nobles.forEach(function (n) { if (nobleHashes[n.uuid] === undefined) { nobleHashes[n.uuid] = n.hash; } });
                    finalCloud.blobs.forEach(function (b) { blobVersions[b.key] = b.version; blobHashes[b.key] = b.hash; });
                    finalLocal.blobs.forEach(function (b) {
                        blobTimes[b.key] = Date.now();
                        if (blobHashes[b.key] === undefined) blobHashes[b.key] = b.hash;
                        if (blobVersions[b.key] === undefined) blobVersions[b.key] = progress.confirmedBlobs[b.key] || 0;
                    });
                    marker = {
                        account_id: finalCloud.account_id != null ? finalCloud.account_id : cloud.account_id,
                        email: email,
                        nobleVersions: nobleVersions,
                        nobleHashes: nobleHashes,
                        blobVersions: blobVersions,
                        blobHashes: blobHashes,
                        blobTimes: blobTimes,
                        syncCounter: finalCloud.sync_counter || 0,
                        lastSyncAt: Date.now(),
                        lastChangeAt: Date.now(),
                        claimedIdentity: null,
                        lastSummary: null
                    };
                    summaryText = 'Uploaded ' + counts.uploaded + ' · already there ' + counts.already +
                        ' · downloaded ' + counts.downloaded + ' · conflicts kept as copies ' + counts.conflicts +
                        ' · re-minted ' + counts.reminted +
                        (counts.removed ? ' · removed (deleted on your account) ' + counts.removed : '');
                    marker.lastSummary = summaryText;
                    saveMarker();
                    clearProgress();
                    pendingPlan = null;
                    pendingManifests = null;
                    mode = 'idle';
                    statusText = 'Synced · ' + new Date(marker.lastSyncAt).toLocaleTimeString();
                    noteSuccess();
                    renderPanel();
                    claimIdentity();
                });
            });
        });

        return chain.catch(function (err) {
            // Local data is untouched; progress marker resumes next attempt.
            // Surface the failing step + reason in the panel so a screenshot
            // of the Account section is enough to diagnose any stop.
            if (window.console && console.error) console.error('[kmSync] first sync stopped at', phase, err);
            mode = 'error';
            statusText = "Sync didn't finish — your data is safe on this device; we'll retry.";
            summaryText = 'Stopped while ' + phase + (err && err.message ? ': ' + err.message : '') +
                (progress && progress.failures && progress.failures.length
                    ? ' First problem: ' + progress.failures[0].kind + ' ' + progress.failures[0].id + ' — ' + progress.failures[0].reason + '.'
                    : '') +
                ' Uploaded so far are confirmed on the server; nothing was lost.';
            renderPanel();
        });
    }

    // ---------------- ongoing sync (design section 5) ----------------

    function flush() {
        if (!syncAllowed()) return Promise.resolve();
        if (mode === 'cloud-off') return Promise.resolve();
        if (!rosterReady()) {
            // The roster has not loaded (yet, or at all): nothing may be
            // pulled into it, pushed from it or healed into it. Retry
            // shortly; a roster that never loads never syncs.
            clearTimeout(retryTimer);
            retryTimer = setTimeout(function () { flush(); }, 3000);
            return Promise.resolve();
        }
        if (flushing) { flushQueued = true; return Promise.resolve(); }
        flushing = true;
        var fpAtStart = localFingerprint();
        var fpAfterPull = null;
        var changedThisFlush = lastSyncedFingerprint !== null && fpAtStart !== lastSyncedFingerprint;
        var tombstonesSettled = false;
        var applied = { nobles: 0, blobs: 0 };
        var pushLanded = false;
        mode = 'syncing';
        statusText = 'Syncing…';
        renderPanel();

        // Honour the server's per-item tombstone answers. A conflicted
        // tombstone is retried ONCE at the row's current version (the
        // delete intent is unchanged — the version moved under the
        // account's own sync activity); a second refusal restores the
        // cloud row locally and tells the user, instead of silently
        // dropping the delete and letting the noble resurrect on a
        // later sync.
        function settleTombstones(list) {
            function clearEntry(uuid) {
                settledCount++;
                delete marker.nobleVersions[uuid];
                delete marker.nobleHashes[uuid];
                forgetLocalDeletion(uuid);
            }
            function nobleHeldLocally(uuid) {
                if (typeof Nobles === 'undefined' || !Nobles) return false;
                return Object.keys(Nobles).some(function (k) { return Nobles[k] && Nobles[k].UUID === uuid; });
            }
            // True when the marker entry is settled by this result:
            // accepted/noop, foreign or otherwise rejected (not this
            // account's row to delete), or a conflict whose current row
            // is itself already deleted (the delete stands).
            function applyResult(t, r) {
                var action = Pure.resolveUploadResult(r);
                if (action === 'accepted' || action === 'remint') { clearEntry(t.uuid); return true; }
                if (r && r.status === 'rejected') { clearEntry(t.uuid); return true; }
                if (action === 'conflict') {
                    var cur = r.current || {};
                    if (cur.deleted || cur.deleted_at) { clearEntry(t.uuid); return true; }
                }
                return false;
            }
            var settledCount = 0;
            // The delete lost to a newer cloud copy: install that copy,
            // forget the delete intent (a journal entry left behind
            // would fire again the next time the noble is absent), and
            // tell the user. Returns false when there was no content
            // to restore (the entry stays and is retried next flush).
            function restoreFromCloud(t, cur, version) {
                if (!cur || !cur.noble_json || !installCloudNoble(cur.noble_json, t.uuid)) return false;
                settledCount++;
                marker.nobleVersions[t.uuid] = cur.version || version || 1;
                if (cur.hash) marker.nobleHashes[t.uuid] = cur.hash;
                forgetLocalDeletion(t.uuid);
                var restoredName = t.uuid;
                try { restoredName = JSON.parse(cur.noble_json).Name || restoredName; } catch (e) { /* keep uuid */ }
                setSyncNote('A noble you deleted was restored because it changed elsewhere: ' + restoredName + '. If you still want it gone, delete it again.');
                changedThisFlush = true;
                return true;
            }
            return postTombstones(list).then(function (results) {
                if (!results) return 0; // transport failure: entries stay, retried next flush
                pushLanded = true;
                var retries = [];
                list.forEach(function (t) {
                    var r = results[t.uuid];
                    if (applyResult(t, r)) return;
                    if (Pure.resolveUploadResult(r) === 'conflict' && !nobleHeldLocally(t.uuid)) {
                        var cur = (r && r.current) || {};
                        // Retry at the current version ONLY when the
                        // cloud row still holds exactly the content this
                        // device confirmed before deleting it: then the
                        // version moved under bookkeeping, not an edit.
                        // A row whose content changed (edited, or
                        // replaced on another device) is newer than the
                        // delete; forcing the delete through it wiped
                        // nobles off every device. That copy is kept.
                        if (Pure.tombstoneRetryAllowed(marker.nobleHashes[t.uuid], cur.hash)) {
                            retries.push({ uuid: t.uuid, baseVersion: (r && (r.version || cur.version)) || 0, first: r });
                        } else {
                            restoreFromCloud(t, cur, r && r.version);
                        }
                    }
                    // Anything else keeps its marker entry and is retried
                    // next flush — a delete is never silently dropped.
                });
                saveMarker();
                if (!retries.length) return settledCount;
                return postTombstones(retries).then(function (results2) {
                    if (!results2) return settledCount;
                    retries.forEach(function (t) {
                        var r2 = results2[t.uuid];
                        if (applyResult(t, r2)) return;
                        var cur2 = (r2 && r2.current) || (t.first && t.first.current) || {};
                        if (cur2.deleted || cur2.deleted_at) { clearEntry(t.uuid); return; }
                        restoreFromCloud(t, cur2, r2 && r2.version);
                        // No restorable content: keep the marker entry;
                        // the tombstone is retried next flush.
                    });
                    saveMarker();
                    return settledCount;
                });
            });
        }

        var work = Promise.resolve();

        // Fetch the delta since the marker's counter and apply it as
        // additions/updates/tombstones only. Blob rows carry the same
        // two protections the noble path has: a row whose hash is the
        // marker's confirmed hash for its key is never re-applied (it
        // is this client's own earlier upload echoed back because the
        // pull counter had not yet advanced past it — re-applying it
        // rolled local state back to that upload), and a row that
        // would overwrite a locally-dirty blob is skipped so the
        // push/conflict path in step 2 settles which side wins.
        function pullDelta() {
            return pullDeltaPage(marker.syncCounter || 0);
        }

        // One delta page, then — while the server says more pages
        // remain (complete=false) — the next page, all inside this
        // one pull. The server caps a delta page at 500 merged rows
        // ordered by km_version and answers page_counter = the
        // largest stamp included; for an incomplete page the marker
        // may only advance to page_counter, never to sync_counter.
        // The pre-fix client confirmed sync_counter after page 1, so
        // every row past the first page was skipped by that pull AND
        // by every later delta (the marker already sat past them) —
        // a restore-all of a large roster landed only partially and
        // the rest stayed stranded as cloud-only nobles.
        function pullDeltaPage(since) {
            return kmApi('syncState?since=' + encodeURIComponent(since)).then(function (res) {
                if (res.status === 503) { mode = 'cloud-off'; throw new Error('cloud-off'); }
                if (res.status === 401) { onUnauthorized(); throw new Error('unauthorized'); }
                if (!res.ok || !res.json) throw new Error('delta fetch failed');
                noteSuccess();
                var deltaNobles = res.json.nobles || [];
                var deltaBlobs = res.json.blobs || [];
                return localNobles().then(function (currentLocal) {
                    var localHashByUuid = {};
                    var localLegacyByUuid = {};
                    currentLocal.forEach(function (n) {
                        localHashByUuid[n.uuid] = n.hash;
                        localLegacyByUuid[n.uuid] = n.legacyHash;
                    });
                    // Rows apply in order; the projection check below is
                    // async (sha256), so the row handlers are chained.
                    var chain = Promise.resolve();
                    deltaNobles.forEach(function (row) {
                        chain = chain.then(function () { return applyDeltaNoble(row); });
                    });
                    deltaBlobs.forEach(function (row) {
                        chain = chain.then(function () { return applyDeltaBlob(row); });
                    });
                    return chain.then(function () {
                        var morePages = res.json.complete === false
                            && res.json.page_counter != null
                            && res.json.page_counter > since;
                        if (morePages) {
                            marker.syncCounter = res.json.page_counter;
                            saveMarker();
                            return pullDeltaPage(res.json.page_counter);
                        }
                        if (res.json.sync_counter != null) marker.syncCounter = res.json.sync_counter;
                        saveMarker();
                    });

                    function applyDeltaBlob(row) {
                        var key = row.state_key || row.key;
                        // Conflict archives ('<group>.conflict-<date>')
                        // and any other non-group row are never applied.
                        if (!Pure.isSyncGroup(key)) return Promise.resolve();
                        if (row.deleted || row.deleted_at) {
                            delete marker.blobVersions[key];
                            delete marker.blobHashes[key];
                            return Promise.resolve();
                        }
                        if (row.doc == null) return Promise.resolve();
                        // Self-echo: the row is exactly what the marker
                        // last confirmed for this key. Never re-apply it
                        // over local state.
                        if (row.hash && marker.blobHashes[key] === row.hash) {
                            marker.blobVersions[key] = row.version || marker.blobVersions[key] || 1;
                            return Promise.resolve();
                        }
                        return localBlob(key).then(function (local) {
                            // Locally dirty: local content moved since
                            // the last confirmed sync. The cloud row must
                            // not overwrite it here; step 2's push (and
                            // its conflict path) settles it.
                            if (marker.blobHashes[key] !== undefined && local.hash !== marker.blobHashes[key]) return;
                            var docObj = Pure.parseBlobDoc(row.doc);
                            if (!docObj) return;
                            applyBlobDoc(key, docObj);
                            marker.blobVersions[key] = row.version || 1;
                            marker.blobHashes[key] = row.hash;
                            applied.blobs++;
                        });
                    }

                    function applyDeltaNoble(row) {
                        var syncedHash = marker.nobleHashes[row.uuid];
                        var localHash = localHashByUuid[row.uuid];
                        var localLegacy = localLegacyByUuid[row.uuid];
                        // Dirty means the meaningful content moved since
                        // the last confirmed sync. A marker still holding
                        // a legacy raw-record hash counts as matched when
                        // the current record is byte-identical to it.
                        var locallyDirty = localHash !== undefined && syncedHash !== undefined
                            && localHash !== syncedHash && localLegacy !== syncedHash;
                        if (row.deleted || row.deleted_at) {
                            var tombAction = Pure.deltaTombstoneAction(localHash, localLegacy, syncedHash);
                            if (tombAction === 'keep') {
                                // Deleted in the cloud but edited here (or
                                // never confirmed here): keep the local
                                // noble. It re-uploads below AT THE
                                // TOMBSTONE'S VERSION — base 0 against a
                                // tombstone only ever conflicted, so the
                                // kept noble never reached the cloud again.
                                marker.nobleVersions[row.uuid] = row.version || 0;
                                delete marker.nobleHashes[row.uuid];
                            } else if (tombAction === 'remove') {
                                var name = null;
                                Object.keys(Nobles).forEach(function (k) { if (Nobles[k].UUID === row.uuid) name = k; });
                                if (name) delete Nobles[name];
                                delete marker.nobleVersions[row.uuid];
                                delete marker.nobleHashes[row.uuid];
                                applied.nobles++;
                            }
                            return Promise.resolve();
                        }
                        if (!row.noble_json) return Promise.resolve();
                        if (localHash === row.hash || (localLegacy !== undefined && localLegacy === row.hash)) {
                            marker.nobleVersions[row.uuid] = row.version || marker.nobleVersions[row.uuid] || 1;
                            marker.nobleHashes[row.uuid] = row.hash;
                            setBaseJson(row.uuid, row.noble_json);
                            return Promise.resolve();
                        }
                        var cloudObj = null;
                        try { cloudObj = JSON.parse(row.noble_json); } catch (e) { cloudObj = null; }
                        if (!cloudObj) {
                            if (installCloudNoble(row.noble_json, row.uuid)) applied.nobles++;
                            marker.nobleVersions[row.uuid] = row.version || 1;
                            marker.nobleHashes[row.uuid] = row.hash;
                            return Promise.resolve();
                        }
                        return sha256Hex(Pure.nobleProjectionString(cloudObj)).then(function (cloudTag) {
                            if (localHash !== undefined && cloudTag === localHash) {
                                // Same noble in substance — only runtime/
                                // display state differs between the two
                                // records. Take the cloud record so both
                                // sides converge; never a conflict copy.
                                // The marker takes THIS build's tag: a row
                                // uploaded by an older build carries a tag
                                // that still counts the legacy army, and
                                // confirming that one made this device
                                // re-upload the same noble every pull.
                                if (installCloudNoble(row.noble_json, row.uuid)) applied.nobles++;
                                marker.nobleVersions[row.uuid] = row.version || 1;
                                marker.nobleHashes[row.uuid] = localHash;
                                setBase(row.uuid, cloudObj);
                                return;
                            }
                            if (locallyDirty) {
                                // Both sides moved: merge field by field
                                // against the last agreed version. Only a
                                // field changed on BOTH sides keeps the
                                // local version as a plain-named copy
                                // (the uuid takes the merge, which uses
                                // the cloud value for that field).
                                var localName = null;
                                Object.keys(Nobles).forEach(function (k) { if (Nobles[k].UUID === row.uuid) localName = k; });
                                if (localName) {
                                    var localRec = JSON.parse(JSON.stringify(Nobles[localName]));
                                    var m = Pure.mergeNobleRecords(baseOf(row.uuid), localRec, cloudObj);
                                    if (m.conflicts.length) {
                                        var copyObj = localRec;
                                        var copyName = Pure.stripDeviceSuffix(localName);
                                        var taken = {};
                                        Object.keys(Nobles).forEach(function (k) { taken[k] = true; });
                                        if (cloudObj && cloudObj.Name) taken[Pure.stripDeviceSuffix(cloudObj.Name)] = true;
                                        if (m.merged.Name) taken[Pure.stripDeviceSuffix(m.merged.Name)] = true;
                                        var finalName = copyName, i = 2;
                                        while (taken[finalName]) { finalName = copyName + ' (' + i + ')'; i++; }
                                        copyObj.Name = finalName;
                                        copyObj.UUID = newUuid();
                                        var copyNoble = rehydrate(JSON.stringify(copyObj));
                                        if (copyNoble) Nobles[finalName] = copyNoble;
                                        setSyncNote('A noble edited in two places was kept as a copy (' + m.conflicts.join(', ') + ' changed on both): ' + finalName);
                                    }
                                    delete Nobles[localName];
                                    if (installCloudNoble(JSON.stringify(m.merged), row.uuid)) applied.nobles++;
                                    // The marker confirms the CLOUD row; the
                                    // merge (when it kept local edits) differs
                                    // from it and uploads in this flush's push.
                                    marker.nobleVersions[row.uuid] = row.version || 1;
                                    marker.nobleHashes[row.uuid] = cloudTag;
                                    setBase(row.uuid, cloudObj);
                                    return;
                                }
                            }
                            if (installCloudNoble(row.noble_json, row.uuid)) applied.nobles++;
                            marker.nobleVersions[row.uuid] = row.version || 1;
                            marker.nobleHashes[row.uuid] = row.hash;
                            setBase(row.uuid, cloudObj);
                        });
                    }
                });
            });
        }

        // Pull, then write back anything the pull changed (sync's own
        // write-backs must not read as fresh local edits afterwards).
        function pullAndPersist() {
            var before = applied.nobles + applied.blobs;
            noteBlobEdits();
            return pullDelta().then(function () {
                if (applied.nobles + applied.blobs > before) { changedThisFlush = true; persistLocal(); }
                resetBlobSeen();
                saveMarker();
            });
        }

        // 1) Pull the delta since our last confirmed counter.
        work = work.then(pullAndPersist);

        // 2) Push local changes detected by hash-diff against the marker,
        // plus tombstones for previously-synced nobles deleted locally.
        work = work.then(function () {
            // The pull phase is done, including its write-backs into
            // localStorage (persistLocal / applyBlobDoc). Capture the
            // fingerprint NOW: sync's own write-backs must not count as
            // local changes, or the post-flush fingerprint never matches
            // and every later saveState() re-triggers a flush — the
            // Tools page status cycled Syncing…/Synced every few
            // seconds forever. Edits made during the push below still
            // diverge from this capture and trigger the next flush.
            fpAfterPull = localFingerprint();
            return buildLocalManifest().then(function (local) {
                var localUuids = local.nobles.map(function (n) { return n.uuid; });
                // Tombstones come ONLY from the explicit deletion journal
                // (see loadDeletes): a synced noble missing locally is not,
                // by itself, a deletion — the roster may simply have
                // failed to load on this device.
                var journal = loadDeletes();
                var tombstones = Pure.deriveTombstones(Object.keys(marker.nobleVersions), localUuids)
                    .filter(function (uuid) { return journal.indexOf(uuid) !== -1; })
                    .map(function (uuid) { return { uuid: uuid, baseVersion: marker.nobleVersions[uuid] || 0 }; });
                // Journal hygiene: entries for nobles the marker no longer
                // tracks (settled another way, or never synced) are dropped.
                var liveJournal = journal.filter(function (uuid) { return marker.nobleVersions[uuid] !== undefined; });
                if (liveJournal.length !== journal.length) saveDeletes(liveJournal);
                // Seed merge bases: a noble whose content is exactly what the
                // cloud confirmed is its own common ancestor.
                local.nobles.forEach(function (n) {
                    if (marker.nobleHashes[n.uuid] === n.hash && !baseOf(n.uuid)) setBaseJson(n.uuid, n.json);
                });
                var dirty = local.nobles.filter(function (n) {
                    return marker.nobleHashes[n.uuid] !== n.hash;
                }).map(function (n) {
                    changedThisFlush = true;
                    return { uuid: n.uuid, json: n.json, hash: n.hash, baseVersion: marker.nobleVersions[n.uuid] || 0, name: n.name };
                });

                var chain = Promise.resolve();
                if (tombstones.length) changedThisFlush = true;
                if (tombstones.length) {
                    chain = chain.then(function () {
                        return settleTombstones(tombstones);
                    }).then(function (settled) { if (settled > 0) tombstonesSettled = true; });
                }
                Pure.chunkNobles(dirty).forEach(function (chunk) {
                    chain = chain.then(function () {
                        return postNobleChunk(chunk).then(function (results) {
                            if (!results) throw new Error('upload failed');
                            pushLanded = true;
                            // Content tags of conflicting cloud rows, as
                            // THIS build computes them: the row's stored
                            // tag may come from an older build whose
                            // projection differs (the legacy army), so
                            // tag inequality alone must not mint a copy.
                            var cloudTags = {};
                            return Promise.all(chunk.map(function (item) {
                                var r = results[item.uuid];
                                if (Pure.resolveUploadResult(r) !== 'conflict' || !r.current || !r.current.noble_json) return null;
                                var obj = null;
                                try { obj = JSON.parse(r.current.noble_json); } catch (e) { obj = null; }
                                if (!obj) return null;
                                return sha256Hex(Pure.nobleProjectionString(obj)).then(function (t) { cloudTags[item.uuid] = t; });
                            })).then(function () {
                            var remints = [];
                            chunk.forEach(function (item) {
                                var r = results[item.uuid];
                                var action = Pure.resolveUploadResult(r);
                                if (action === 'accepted') {
                                    marker.nobleVersions[item.uuid] = r.version || (item.baseVersion + 1);
                                    marker.nobleHashes[item.uuid] = item.hash;
                                    setBaseJson(item.uuid, item.json);
                                } else if (action === 'remint') {
                                    remints.push(item);
                                } else if (action === 'conflict' && r.current && (r.current.deleted || r.current.deleted_at)) {
                                    // The cloud row is a tombstone this device
                                    // never deleted on purpose: the local noble
                                    // is kept and re-sent at the tombstone's
                                    // version next flush (an upsert at the
                                    // current version clears the tombstone).
                                    marker.nobleVersions[item.uuid] = r.version || r.current.version || 0;
                                    delete marker.nobleHashes[item.uuid];
                                    changedThisFlush = true;
                                } else if (action === 'conflict' && r.current && r.current.noble_json
                                    && r.current.hash && (r.current.hash === item.hash)) {
                                    // Same content, only the version moved
                                    // (a restore, a bookkeeping bump): adopt
                                    // the cloud version. Never a copy.
                                    marker.nobleVersions[item.uuid] = r.version || r.current.version || 1;
                                    marker.nobleHashes[item.uuid] = item.hash;
                                } else if (action === 'conflict' && r.current && r.current.noble_json
                                    && cloudTags[item.uuid] && cloudTags[item.uuid] === item.hash) {
                                    // Same noble in substance (only the
                                    // legacy army or runtime state differs):
                                    // adopt the cloud version, keep the local
                                    // record. Never a copy.
                                    marker.nobleVersions[item.uuid] = r.version || r.current.version || 1;
                                    marker.nobleHashes[item.uuid] = item.hash;
                                    setBaseJson(item.uuid, item.json);
                                } else if (action === 'conflict' && r.current && r.current.noble_json) {
                                    // Edited here and in the cloud: merge
                                    // field by field against the last agreed
                                    // version. A field changed on both sides
                                    // keeps the local version as a plain-named
                                    // copy; the uuid takes the merge.
                                    var cur = null;
                                    try { cur = JSON.parse(r.current.noble_json); } catch (e) { cur = null; }
                                    var localRec = JSON.parse(item.json);
                                    var m = cur ? Pure.mergeNobleRecords(baseOf(item.uuid), localRec, cur)
                                        : { merged: null, conflicts: ['all'], tookLocal: [] };
                                    if (m.conflicts.length) {
                                        var copyObj = JSON.parse(item.json);
                                        var copyName = Pure.stripDeviceSuffix(item.name);
                                        var taken = {};
                                        Object.keys(Nobles).forEach(function (k) { taken[k] = true; });
                                        if (cur && cur.Name) taken[Pure.stripDeviceSuffix(cur.Name)] = true;
                                        if (m.merged && m.merged.Name) taken[Pure.stripDeviceSuffix(m.merged.Name)] = true;
                                        var finalName = copyName, i = 2;
                                        while (taken[finalName]) { finalName = copyName + ' (' + i + ')'; i++; }
                                        copyObj.Name = finalName;
                                        copyObj.UUID = newUuid();
                                        var copyNoble = rehydrate(JSON.stringify(copyObj));
                                        if (copyNoble) Nobles[finalName] = copyNoble;
                                        setSyncNote('A noble edited in two places was kept as a copy (' + m.conflicts.join(', ') + ' changed on both): ' + finalName);
                                    }
                                    delete Nobles[item.name];
                                    installCloudNoble(m.merged ? JSON.stringify(m.merged) : r.current.noble_json, item.uuid);
                                    marker.nobleVersions[item.uuid] = r.version || r.current.version || 1;
                                    // Confirm the cloud row; a merge that kept
                                    // local edits differs from it and goes up
                                    // on the next flush.
                                    marker.nobleHashes[item.uuid] = cloudTags[item.uuid] || r.current.hash || item.hash;
                                    if (cur) setBase(item.uuid, cur);
                                    if (m.tookLocal.length) flushQueued = true;
                                }
                                // rejected: stays dirty, retried next flush.
                            });
                            saveMarker();
                            if (remints.length) {
                                remints.forEach(function (item) {
                                    if (Nobles[item.name]) Nobles[item.name].UUID = newUuid();
                                });
                                persistLocal();
                            }
                            if (remints.length) setSyncNote('Some imported nobles were re-minted fresh ids for your account.');
                            });
                        });
                    });
                });

                // Blobs: dirty = hash differs from the marker's synced hash.
                local.blobs.forEach(function (b) {
                    chain = chain.then(function () {
                        if (marker.blobHashes[b.key] === b.hash) return;
                        changedThisFlush = true;
                        var stamp = localEditTime(b.key);
                        marker.blobTimes = marker.blobTimes || {};
                        marker.blobTimes[b.key] = stamp;
                        return putBlob(b.key, b.doc, b.hash, marker.blobVersions[b.key] || 0, new Date(stamp).toISOString()).then(function (res) {
                            if (res.outcome !== 'failed') pushLanded = true;
                            if (res.outcome === 'accepted') {
                                marker.blobVersions[b.key] = res.version;
                                marker.blobHashes[b.key] = b.hash;
                                saveMarker();
                                return;
                            }
                            if (res.outcome === 'conflict') {
                                return resolveBlobConflict(b.key, {
                                    localDoc: b.doc, localHash: b.hash, localUpdatedAt: stamp,
                                    current: res.current
                                }).then(function (resolved) {
                                    if (resolved) {
                                        marker.blobVersions[b.key] = resolved.version;
                                        if (resolved.applied === 'cloud') {
                                            return localBlob(b.key).then(function (nb) {
                                                marker.blobHashes[b.key] = nb.hash;
                                                saveMarker();
                                            });
                                        }
                                        marker.blobHashes[b.key] = b.hash;
                                        saveMarker();
                                    }
                                });
                            }
                        });
                    });
                });

                return chain.then(function () { persistLocal(); });
            });
        });

        // 3) If this flush wrote anything, pull once more. The writes
        // advanced the server's sync counter past the value step 1
        // pulled with; the marker must move past our own writes, or
        // the NEXT flush receives this flush's uploads as a "delta"
        // and (before the guards above) re-applied them over newer
        // local data. The guarded pull makes the catch-up safe: our
        // own rows return with the marker's confirmed hashes and are
        // skipped, locally-dirty rows are left to the push/conflict
        // path, and anything another device wrote meanwhile still
        // lands. A failed catch-up is not fatal — the counter just
        // stays stale and the guards protect the next flush.
        work = work.then(function () {
            if (!pushLanded) return;
            return pullAndPersist().catch(function () { /* counter stays stale; guards protect the next flush */ });
        });

        return work.then(function () {
            // The post-pull capture (see step 2): it includes this
            // flush's own write-backs, so they don't read as fresh local
            // changes afterwards. Edits made during the push still leave
            // the live fingerprint different and trigger the next flush
            // via notifyDirty.
            var fpDone = fpAfterPull !== null ? fpAfterPull : fpAtStart;
            if (fpDone !== null) lastSyncedFingerprint = fpDone;
            marker.lastSyncAt = Date.now();
            if (changedThisFlush) marker.lastChangeAt = marker.lastSyncAt;
            // The stored summary refreshes on every sync (it used to freeze
            // at the first sync's text forever). Notes raised during a
            // flush live beside it (setSyncNote), so refreshing it can
            // no longer erase them.
            summaryText = compactSummary();
            marker.lastSummary = summaryText;
            saveMarker();
            mode = 'idle';
            statusText = 'Synced · ' + new Date(marker.lastSyncAt).toLocaleTimeString();
            renderPanel();
            // A flush that settled tombstones changed what the
            // recovery panel should show — refetch it now rather
            // than leaving the counts stale until some later visit.
            if (tombstonesSettled) {
                invalidateDeletedPanel();
                maybeFetchDeletedNobles();
            }
            dedupeNobleCopies();
            maybeHealMissingNobles();
        }).catch(function (err) {
            if ((err && err.message === 'cloud-off') || mode === 'cloud-off') {
                mode = 'cloud-off';
                statusText = "Cloud sync isn't enabled yet";
            } else if (mode !== 'error') {
                var delay = noteFailure();
                mode = 'offline';
                statusText = 'Offline — changes kept on this device';
                clearTimeout(retryTimer);
                retryTimer = setTimeout(function () { flush(); }, delay);
            }
            renderPanel();
        }).then(function () {
            flushing = false;
            if (flushQueued) { flushQueued = false; flush(); }
        });
    }

    // ---------------- identity claim (design section 2.2) ----------------

    function claimIdentity() {
        if (!syncAllowed()) return;
        var name = null, shard = null;
        try {
            name = localStorage.getItem('playerNameInput');
            shard = localStorage.getItem('loadShardInput');
        } catch (e) { /* ignore */ }
        if (!name || !shard) return;
        var pair = name + '|' + shard;
        if (marker.claimedIdentity === pair) return;
        kmApi('claimIdentity', { method: 'POST', body: { player_name: name, shard_code: shard } }).then(function (res) {
            if (!res.ok || !res.json) return;
            var status = res.json.status || res.json.claim || '';
            marker.claimedIdentity = pair;
            if (status === 'claimed-by-other') {
                claimNote = 'Note: the name "' + name + '" on shard ' + shard +
                    ' was already claimed by another account — if this is you on another Google account, your listings live under that account.';
                marker.claimNote = claimNote;
            }
            saveMarker();
            renderPanel();
        });
    }

    // ---------------- auth / lifecycle ----------------

    function onAuthChanged() {
        if (!authToken()) {
            // Signed out: forget the in-memory marker (the stored copy is
            // kept and re-adopted only if the same account signs back in).
            marker = null;
            mode = 'signed-out';
            statusText = '';
            summaryText = '';
            pendingPlan = null;
            renderPanel();
            return;
        }
        if (mode === 'first-sync' || mode === 'syncing') return;
        mode = 'checking';
        statusText = 'Checking your account…';
        renderPanel();
        kmApi('syncState').then(function (res) {
            if (res.status === 503) {
                mode = 'cloud-off';
                statusText = "Cloud sync isn't enabled yet";
                renderPanel();
                return;
            }
            if (res.status === 401) { onUnauthorized(); return; }
            if (!res.ok || !res.json) {
                mode = 'offline';
                statusText = 'Offline — changes kept on this device';
                renderPanel();
                return;
            }
            noteSuccess();
            var manifest = cloudManifestFrom(res.json);
            var email = window.kmAuth ? window.kmAuth.getEmail() : null;
            loadMarker();
            if (marker && markerMatchesAccount(manifest, email)
                && (!marker.email || !email || String(marker.email).toLowerCase() === String(email).toLowerCase())) {
                if (!marker.email && email) marker.email = email;
                marker.account_id = manifest.account_id != null ? manifest.account_id : marker.account_id;
                mode = 'idle';
                if (marker.lastSummary) summaryText = marker.lastSummary;
                if (marker.claimNote) claimNote = marker.claimNote;
                renderPanel();
                claimIdentity();
                flush();
            } else {
                // Another account's marker: never used under this one.
                marker = null;
                loadProgress();
                prepareFirstSync(manifest);
            }
        });
    }

    // Everything sync reads, as raw localStorage strings (roster + every
    // blob group's keys). Sync should only run when something actually
    // changed — a settings edit, a noble added/edited, and so on.
    function localFingerprint() {
        try {
            var parts = ['Nobles=' + (localStorage.getItem('Nobles') || '')];
            var seen = {};
            Pure.BLOB_GROUP_NAMES.forEach(function (stateKey) {
                groupStorageKeys(stateKey).forEach(function (k) {
                    if (seen[k]) return;
                    seen[k] = true;
                    parts.push(k + '=' + (localStorage.getItem(k) || ''));
                });
            });
            return parts.join('\x00');
        } catch (e) { return null; }
    }

    function localChanged() {
        if (lastSyncedFingerprint === null) return true;
        var fp = localFingerprint();
        return fp === null || fp !== lastSyncedFingerprint;
    }

    function notifyDirty() {
        if (suppressDirty) return;
        noteBlobEdits();
        if (!syncAllowed()) return;
        if (!localChanged()) return;
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(function () { flush(); }, 2500);
    }

    function syncNow() {
        if (!authToken()) return;
        if (markerForCurrentAccount() && !NO_FLUSH_MODES[mode]) { mode = 'idle'; flush(); }
        else onAuthChanged();
    }

    function confirmFirstSync() {
        if (mode !== 'awaiting-confirm') return;
        runFirstSync();
    }

    function declineFirstSync() {
        mode = 'declined';
        statusText = 'Sync not set up — your data stays on this device only.';
        pendingPlan = null;
        pendingManifests = null;
        renderPanel();
    }

    function setupSync() {
        pendingPlan = null;
        onAuthChanged();
    }

    // ---------------- account panel UI ----------------

    function esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    // The standing sync summary: totals + when the data last changed.
    // No internal ids — just what a player would want to see.
    function compactSummary() {
        if (!marker) return '';
        // The count is the LOCAL roster — the number the Nobles
        // screen shows. It used to count marker.nobleVersions, which
        // still holds entries for nobles that are no longer here
        // (just-deleted ones whose tombstones have not settled,
        // cloud-only rows), so the line read 17 while the roster
        // held 6 (Matthew, 2026-12-08).
        var nobles = (typeof Nobles !== 'undefined' && Nobles)
            ? Object.keys(Nobles).length
            : Object.keys(marker.nobleVersions || {}).length;
        var when = marker.lastChangeAt || marker.lastSyncAt;
        var text = nobles + (nobles === 1 ? ' noble' : ' nobles') + ' · settings backed up';
        if (when) {
            var d = new Date(when);
            text += ' · last changed ' + d.toLocaleDateString() + ' ' +
                d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
        }
        return text;
    }

    // ---------------- deleted nobles recovery ----------------
    // The expander lives directly under the account panel on the
    // settings sheet. The list comes from GET /KM/deletedNobles and
    // restores go through POST /KM/restoreNobles, whose fresh
    // km_version stamps make the restored rows arrive on the next
    // ordinary DELTA sync (flush below) — no marker reset, no
    // first-sync. A splash/HTML or network answer is an ERROR state
    // with a retry, never an empty list (section 5 rule).

    function deletedSummary(row) {
        var noble = null;
        try { noble = JSON.parse(row.noble_json || ''); } catch (e) { noble = null; }
        var name = Pure.stripDeviceSuffix((noble && noble.Name) || row.player_name || 'Unknown noble');
        var meta = [];
        if (noble) {
            if (noble.Level != null && noble.Level !== '') meta.push('Level ' + noble.Level);
            if (noble.Role) meta.push(String(noble.Role));
            if (noble.Tier) meta.push(String(noble.Tier));
        }
        if (row.deleted_at) {
            var d = new Date(String(row.deleted_at).replace(' ', 'T'));
            if (!isNaN(d.getTime())) {
                meta.push('Deleted ' + d.toLocaleDateString() + ' ' +
                    d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }));
            }
        }
        return { name: name, meta: meta.join(' · ') };
    }

    // Uuids of the nobles in the local roster right now.
    // Automatic reconcile: active cloud nobles this device lacks are
    // downloaded without the player having to find the Settings
    // expander. A delta sync only carries rows stamped past this
    // device's marker, so a noble whose row was un-deleted, claimed
    // or re-stamped behind the marker — or that this device lost
    // locally after its stamp went by — never arrived, and the roster
    // said the noble wasn't there (Abdiel Parrot6, 2026-12-10). Runs
    // after a successful flush, at most once per HEAL_INTERVAL_MS.
    // Never touches a uuid in the local deletion journal (deleted
    // here on purpose) or a tombstoned row; it only ever ADDS nobles.
    var HEAL_INTERVAL_MS = 10 * 60 * 1000;
    var lastHealAt = 0;
    var healing = false;
    function maybeHealMissingNobles() {
        if (healing || !syncAllowed() || !rosterReady()) return Promise.resolve(0);
        if (lastHealAt && Date.now() - lastHealAt < HEAL_INTERVAL_MS) return Promise.resolve(0);
        healing = true;
        lastHealAt = Date.now();
        return kmApi('deletedNobles?active_uuids=1').then(function (res) {
            if (!res.ok || res.html || !res.json || !Array.isArray(res.json.active_uuids)) {
                lastHealAt = 0; // try again after the next flush
                return 0;
            }
            var local = localNobleUuidSet();
            var journal = {};
            loadDeletes().forEach(function (u) { journal[u] = true; });
            var tombstoned = {};
            (res.json.nobles || []).forEach(function (r) { if (r && r.uuid) tombstoned[r.uuid] = true; });
            var missing = {};
            var missingCount = 0;
            res.json.active_uuids.forEach(function (u) {
                if (!local[u] && !journal[u] && !tombstoned[u]) { missing[u] = true; missingCount++; }
            });
            if (!missingCount) return 0;
            var have = Object.keys(local).concat(Object.keys(journal));
            return kmApi('downloadNobles', { method: 'POST', body: { have: have } }).then(function (dl) {
                if (!dl.ok || dl.html || !dl.json || !Array.isArray(dl.json.nobles)) {
                    lastHealAt = 0;
                    return 0;
                }
                var installed = [];
                dl.json.nobles.forEach(function (row) {
                    if (!row || !row.uuid || !missing[row.uuid] || !row.noble_json) return;
                    var n = installCloudNoble(row.noble_json, row.uuid);
                    if (!n) return;
                    installed.push(n.Name);
                    marker.nobleVersions[row.uuid] = row.version || 1;
                    if (row.hash) marker.nobleHashes[row.uuid] = row.hash;
                    setBaseJson(row.uuid, row.noble_json);
                });
                if (!installed.length) return 0;
                saveMarker();
                persistLocal();
                // persistLocal suppresses notifyDirty; these installs are
                // sync's own write-back, so the fingerprint moves with them.
                lastSyncedFingerprint = localFingerprint();
                setSyncNote('Added ' + installed.length + (installed.length === 1 ? ' noble' : ' nobles')
                    + ' from your cloud backup that this device was missing: ' + installed.join(', ') + '.');
                saveMarker();
                invalidateDeletedPanel();
                renderPanel();
                return installed.length;
            });
        }).then(function (n) { healing = false; return n; }, function () { healing = false; lastHealAt = 0; return 0; });
    }

    // Clean up exact duplicates the conflict-copy path left behind
    // (Parrot6, 2026-12-10: builds before and after the army change
    // disagreed about every noble's content, so each sync kept a copy).
    // Only entries with the same base name AND identical content go;
    // each removal is journaled like a manual delete, so it lands in
    // Recently Deleted Nobles and can be restored from there. Army
    // commanders and breeding picks pointing at a removed copy move to
    // the noble that is kept. Listed (online) nobles are left alone.
    function dedupeNobleCopies() {
        if (!syncAllowed() || !rosterReady()) return 0;
        if (typeof Nobles === 'undefined' || !Nobles) return 0;
        var list = [];
        Object.keys(Nobles).forEach(function (k) {
            var n = Nobles[k];
            if (!n || !n.UUID || n.Name !== k) return;
            if (n.OnlineTags && n.OnlineTags.Online === true) return;
            list.push({ uuid: n.UUID, name: k, substance: Pure.nobleSubstanceString(n) });
        });
        var dups = Pure.findDuplicateNobleCopies(list);
        if (!dups.length) return 0;
        var renames = {};
        var removed = [];
        dups.forEach(function (d) {
            var n = Nobles[d.removeName];
            if (!n || n.UUID !== d.remove || !Nobles[d.keepName]) return;
            noteLocalDeletion(d.remove);
            if (typeof SelectedXX !== 'undefined' && SelectedXX === n) SelectedXX = Nobles[d.keepName];
            if (typeof SelectedXY !== 'undefined' && SelectedXY === n) SelectedXY = Nobles[d.keepName];
            delete Nobles[d.removeName];
            renames[d.removeName] = d.keepName;
            removed.push(d.removeName);
        });
        if (!removed.length) return 0;
        try {
            var raw = localStorage.getItem('ArmyTemplates');
            var templates = raw ? JSON.parse(raw) : null;
            var moved = false;
            if (templates && typeof templates === 'object') {
                Object.keys(templates).forEach(function (tn) {
                    ((templates[tn] && templates[tn].armies) || []).forEach(function (a) {
                        if (a && a.commander && renames[a.commander]) { a.commander = renames[a.commander]; moved = true; }
                    });
                });
            }
            if (moved) {
                localStorage.setItem('ArmyTemplates', JSON.stringify(templates));
                if (typeof refreshArmyTemplatesFromStorage === 'function') {
                    try { refreshArmyTemplatesFromStorage(); } catch (e) { /* sheet not built yet */ }
                }
            }
        } catch (e) { /* templates unreadable: leave them */ }
        persistLocal();
        setSyncNote('Removed ' + removed.length + ' duplicate ' + (removed.length === 1 ? 'noble' : 'nobles')
            + ' (exact copies made by sync): ' + removed.join(', ')
            + '. Restore any of them from Recently Deleted Nobles if needed.');
        saveMarker();
        renderPanel();
        // The deletions (and any moved commanders) go up on the next flush.
        flushQueued = true;
        return removed.length;
    }

    function localNobleUuidSet() {
        var set = {};
        if (typeof Nobles !== 'undefined' && Nobles) {
            Object.keys(Nobles).forEach(function (k) {
                if (Nobles[k] && Nobles[k].UUID) set[Nobles[k].UUID] = true;
            });
        }
        return set;
    }

    // Active cloud nobles this device lacks: in the account's active
    // uuid list, not in the local roster, and not in the local
    // deletion journal (a journal entry means this device deleted it
    // on purpose — it is not "missing"). These are typically rows
    // un-deleted by hand server-side: active again, but their
    // km_version was never bumped, so no delta will ever carry them.
    function cloudMissingUuids() {
        if (!deletedState.loaded || !Array.isArray(deletedState.activeUuids)) return [];
        var local = localNobleUuidSet();
        var journal = {};
        loadDeletes().forEach(function (u) { journal[u] = true; });
        // A tombstoned noble is never "missing": the same fetch
        // returns the account's deleted rows, and excluding them here
        // keeps the missing set correct even against a stale
        // active_uuids snapshot (the 11 nobles Matthew had just
        // deleted showed up in BOTH expanders, 2026-12-08). The
        // server's active_uuids is active-only (deleted_at IS NULL)
        // — this subtraction is the client-side guarantee.
        var tombstoned = {};
        (deletedState.nobles || []).forEach(function (r) { if (r && r.uuid) tombstoned[r.uuid] = true; });
        return deletedState.activeUuids.filter(function (u) { return !local[u] && !journal[u] && !tombstoned[u]; });
    }

    // The recovery panel's data is a snapshot; anything that changes
    // the truth — a local deletion, a flush that settled tombstones,
    // opening the Settings sheet — invalidates it so the next render
    // refetches instead of showing stale counts.
    function invalidateDeletedPanel() {
        deletedState.loaded = false;
        deletedState.error = false;
    }

    function fetchDeletedNobles() {
        if (deletedState.loading || !authToken()) return;
        deletedState.loading = true;
        deletedState.error = false;
        renderDeletedPanel();
        kmApi('deletedNobles?active_uuids=1').then(function (res) {
            deletedState.loading = false;
            if (res.ok && !res.html && res.json && Array.isArray(res.json.nobles)) {
                deletedState.nobles = res.json.nobles;
                // An older server without the reconcile half simply
                // omits active_uuids: the restore list still works,
                // the missing-download block stays hidden.
                deletedState.activeUuids = Array.isArray(res.json.active_uuids) ? res.json.active_uuids : null;
                deletedState.loaded = true;
                deletedState.email = window.kmAuth ? window.kmAuth.getEmail() : null;
            } else {
                deletedState.error = true;
            }
            renderDeletedPanel();
        });
    }

    function maybeFetchDeletedNobles() {
        if (!authToken()) return;
        var email = window.kmAuth ? window.kmAuth.getEmail() : null;
        if (deletedState.loaded && deletedState.email !== email) {
            deletedState.loaded = false;
            deletedState.nobles = [];
            deletedState.activeUuids = null;
            deletedState.open = false;
            deletedState.missingOpen = false;
        }
        if (!deletedState.loaded && !deletedState.loading && !deletedState.error) {
            fetchDeletedNobles();
        }
    }

    // Body shared by both recovery expanders: the load states
    // (loading / splash error) are identical because both sections
    // compute from the one deletedNobles fetch; the loaded content
    // differs — tombstones with Restore in the first expander, the
    // active-but-missing Download in the second.
    function deletedBodyHtml(forMissing) {
        if (deletedState.loading) return '<div class="kmDeletedNote">Loading…</div>';
        if (deletedState.error) {
            return '<div class="kmDeletedError">Couldn\'t load your deleted nobles.<br>' +
                '<button onclick="kmSync.retryDeletedNobles()">Retry</button></div>';
        }
        var html = '';
        if (deletedState.actionError) {
            html += '<div class="kmDeletedError">' + esc(deletedState.actionError) + '</div>';
        }
        if (forMissing) {
            var missing = cloudMissingUuids();
            if (missing.length === 0) {
                html += '<div class="kmDeletedNote">Nothing missing — every cloud noble is on this device.</div>';
            } else {
                html += '<div class="kmDeletedRow"><div>' +
                    '<div class="kmDeletedName">' + missing.length + (missing.length === 1 ? ' noble' : ' nobles') + '</div>' +
                    '<div class="kmDeletedMeta">Active in your cloud backup, missing here.</div>' +
                    '</div><button onclick="kmSync.downloadMissingNobles()"' +
                    (deletedState.downloading ? ' disabled' : '') + '>Download</button></div>';
            }
            return html;
        }
        if (deletedState.nobles.length === 0) {
            html += '<div class="kmDeletedNote">No deleted nobles.</div>';
        } else {
            html += '<div class="kmDeletedNote">Deleted nobles are kept for 60 days.</div>';
            html += '<button class="kmDeletedRestoreAll" onclick="kmSync.restoreAllDeletedNobles()"' +
                (deletedState.restoringAll ? ' disabled' : '') + '>Restore all</button>';
        }
        deletedState.nobles.forEach(function (row) {
            var s = deletedSummary(row);
            html += '<div class="kmDeletedRow"><div>' +
                '<div class="kmDeletedName">' + esc(s.name) + '</div>' +
                (s.meta ? '<div class="kmDeletedMeta">' + esc(s.meta) + '</div>' : '') +
                '</div><button onclick="kmSync.restoreDeletedNoble(\'' + esc(row.uuid) + '\')"' +
                (deletedState.restoring[row.uuid] ? ' disabled' : '') + '>Restore</button></div>';
        });
        return html;
    }

    function renderDeletedPanel() {
        var host = document.getElementById('kmDeletedNoblesPanel');
        if (!host) return;
        if (!authToken()) {
            if (lastDeletedHtml !== '') { host.innerHTML = ''; lastDeletedHtml = ''; }
            return;
        }
        var html = '';
        var title = 'Recently Deleted Nobles';
        if (deletedState.loaded) title += ' (' + deletedState.nobles.length + ')';
        html += '<div class="kmDeletedHeader" onclick="kmSync.toggleDeletedNobles()">' +
            '<span>' + esc(title) + '</span>' +
            '<span class="kmDeletedChevron">' + (deletedState.open ? '▾' : '▸') + '</span></div>';
        if (deletedState.open) {
            html += '<div class="kmDeletedBody">';
            html += deletedBodyHtml(false);
            html += '</div>';
        }
        var missingTitle = 'In the Cloud but Not on This Device';
        if (deletedState.loaded) missingTitle += ' (' + cloudMissingUuids().length + ')';
        html += '<div class="kmDeletedHeader" onclick="kmSync.toggleMissingNobles()">' +
            '<span>' + esc(missingTitle) + '</span>' +
            '<span class="kmDeletedChevron">' + (deletedState.missingOpen ? '▾' : '▸') + '</span></div>';
        if (deletedState.missingOpen) {
            html += '<div class="kmDeletedBody">';
            html += deletedBodyHtml(true);
            html += '</div>';
        }
        if (html === lastDeletedHtml) return;
        lastDeletedHtml = html;
        host.innerHTML = html;
    }

    function toggleDeletedNobles() {
        deletedState.open = !deletedState.open;
        // An errored load stays an error with a Retry button until the
        // user retries — opening the expander must not silently
        // re-fetch and mask that the first answer was a splash.
        if (deletedState.open && !deletedState.loaded && !deletedState.loading && !deletedState.error) fetchDeletedNobles();
        renderDeletedPanel();
    }

    function toggleMissingNobles() {
        deletedState.missingOpen = !deletedState.missingOpen;
        // Same discipline as the deleted expander: an errored load
        // stays an error with a Retry button until the user retries.
        if (deletedState.missingOpen && !deletedState.loaded && !deletedState.loading && !deletedState.error) fetchDeletedNobles();
        renderDeletedPanel();
    }

    function retryDeletedNobles() {
        deletedState.error = false;
        fetchDeletedNobles();
    }

    function restoreDeletedNoble(uuid) {
        if (!uuid || deletedState.restoring[uuid]) return;
        deletedState.restoring[uuid] = true;
        deletedState.actionError = '';
        renderDeletedPanel();
        kmApi('restoreNobles', { method: 'POST', body: { uuids: [uuid] } }).then(function (res) {
            delete deletedState.restoring[uuid];
            var restored = false;
            if (res.ok && !res.html && res.json && Array.isArray(res.json.results)) {
                res.json.results.forEach(function (r) {
                    if (r && r.uuid === uuid && r.status === 'restored') restored = true;
                });
            }
            if (restored) {
                forgetLocalDeletion(uuid);
                deletedState.nobles = deletedState.nobles.filter(function (row) { return row.uuid !== uuid; });
                renderDeletedPanel();
                flush();
            } else if (res.ok && !res.html && res.json) {
                // Server says it is not a deleted noble of this account
                // (restored elsewhere, or pruned): refresh the list.
                deletedState.loaded = false;
                renderDeletedPanel();
                fetchDeletedNobles();
            } else {
                deletedState.actionError = 'Restore didn\'t go through — check your connection and try again.';
                renderDeletedPanel();
            }
        });
    }

    // Download the active-but-missing nobles: the client sends the
    // uuids it HAS, the server returns the account's active rows
    // outside that set, and each installs through the normal
    // cloud-noble path (installCloudNoble) and persists via
    // persistLocal (saveState). The marker learns the rows' version
    // and hash so later syncs treat them as ordinary synced nobles.
    function downloadMissingNobles() {
        if (deletedState.downloading) return;
        if (!rosterReady() || (marker && !markerForCurrentAccount())) {
            deletedState.actionError = 'Your nobles are still loading — try again in a moment.';
            renderDeletedPanel();
            return;
        }
        deletedState.downloading = true;
        deletedState.actionError = '';
        renderDeletedPanel();
        var have = Object.keys(localNobleUuidSet());
        kmApi('downloadNobles', { method: 'POST', body: { have: have } }).then(function (res) {
            deletedState.downloading = false;
            if (res.ok && !res.html && res.json && Array.isArray(res.json.nobles)) {
                var installed = 0;
                res.json.nobles.forEach(function (row) {
                    if (!row || !row.noble_json) return;
                    if (installCloudNoble(row.noble_json, row.uuid)) {
                        installed++;
                        if (marker) {
                            marker.nobleVersions = marker.nobleVersions || {};
                            marker.nobleHashes = marker.nobleHashes || {};
                            marker.nobleVersions[row.uuid] = row.version || 1;
                            if (row.hash) marker.nobleHashes[row.uuid] = row.hash;
                        }
                    }
                });
                if (installed > 0) {
                    saveMarker();
                    persistLocal();
                } else if (res.json.nobles.length > 0) {
                    deletedState.actionError = 'Download didn\'t install — try again.';
                }
                renderDeletedPanel();
            } else {
                deletedState.actionError = 'Download didn\'t go through — check your connection and try again.';
                renderDeletedPanel();
            }
        });
    }

    function restoreAllDeletedNobles() {
        if (deletedState.restoringAll || deletedState.nobles.length === 0) return;
        deletedState.restoringAll = true;
        deletedState.actionError = '';
        renderDeletedPanel();
        kmApi('restoreNobles', { method: 'POST', body: { all: true } }).then(function (res) {
            deletedState.restoringAll = false;
            if (res.ok && !res.html && res.json && typeof res.json.restored === 'number') {
                deletedState.nobles.forEach(function (row) { forgetLocalDeletion(row.uuid); });
                deletedState.nobles = [];
                renderDeletedPanel();
                flush();
            } else {
                deletedState.actionError = 'Restore didn\'t go through — check your connection and try again.';
                renderDeletedPanel();
            }
        });
    }

    function renderPanel() {
        var panel = document.getElementById('kmAccountPanel');
        if (!panel) return;
        renderDeletedPanel();
        maybeFetchDeletedNobles();
        var email = window.kmAuth ? window.kmAuth.getEmail() : null;
        var signedIn = !!authToken();
        if (!signedIn) {
            try {
                if (sessionStorage.getItem('parrot6.signinFailed') === '1') {
                    sessionStorage.removeItem('parrot6.signinFailed');
                    statusText = 'Sign-in did not complete. Please try again.';
                }
            } catch (e) { /* private mode */ }
        }
        var html = '';
        if (!signedIn) {
            // Signed out: the sign-in box sits in the always-visible area
            // and the Account / Nobles expander stays hidden.
            var detailsHost = document.getElementById('kmAccountDetails');
            if (detailsHost) detailsHost.style.display = 'none';
            html += '<div class="kmAccountText">Sign in to back up your nobles and settings, and sync them across devices.</div>';
            html += '<div id="kmGoogleBtnHost" class="kmGoogleBtnHost"></div>';
            if (statusText) html += '<div class="kmAccountStatus">' + esc(statusText) + '</div>';
            lastPanelHtml = null;
            panel.innerHTML = html;
            var host = document.getElementById('kmGoogleBtnHost');
            if (host && window.kmAuth) {
                window.kmAuth.mountButton(host, function () { onAuthChanged(); }, function (msg) {
                    statusText = 'Problem: ' + msg;
                    var st = panel.querySelector('.kmAccountStatus');
                    if (st) st.textContent = statusText;
                    else renderPanel();
                });
            }
            return;
        }
        // "Signed in as" and the sync status stay outside the expander;
        // the rest of the account panel lives inside Account / Nobles.
        var topHtml = '<div class="kmAccountText">Signed in as <b>' + esc(email || '…') + '</b></div>';
        topHtml += '<div class="kmAccountStatus">' + esc(statusText) + '</div>';
        if (summaryText) {
            // "last changed ..." sits on its own line on narrow screens.
            var cut = summaryText.indexOf(' \u00b7 last changed ');
            if (cut < 0) html += '<div class="kmAccountSummary">' + esc(summaryText) + '</div>';
            else html += '<div class="kmAccountSummary">' + esc(summaryText.slice(0, cut)) +
                '<span class="kmSummarySep"> \u00b7 </span><span class="kmSummaryWhen">' +
                esc(summaryText.slice(cut + 3)) + '</span></div>';
        }
        var note = currentSyncNote();
        if (note) html += '<div class="kmAccountSummary">' + esc(note) + '</div>';
        if (claimNote) html += '<div class="kmAccountSummary">' + esc(claimNote) + '</div>';
        if (mode === 'awaiting-confirm') {
            html += '<div class="row g-0 justify-content-center">' +
                '<button class="col-auto me-2" onclick="kmSync.confirmFirstSync()">Upload</button>' +
                '<button class="col-auto" onclick="kmSync.declineFirstSync()">Not now</button></div>';
        } else if (mode === 'declined') {
            html += '<button onclick="kmSync.setupSync()">Set up cloud sync</button>';
        } else if (mode !== 'cloud-off') {
            html += '<button onclick="kmSync.syncNow()">Sync now</button>';
        }
        html += '<button class="kmSignOutBtn" onclick="kmAuth.signOut()">Sign out</button>';
        // Rewriting innerHTML with identical content still repaints the
        // panel (a visible flicker on the Tools page). Skip no-op renders.
        var key = topHtml + '\u0001' + html;
        if (key === lastPanelHtml) return;
        lastPanelHtml = key;
        panel.innerHTML = topHtml;
        var detailPanel = document.getElementById('kmAccountDetailPanel');
        if (detailPanel) detailPanel.innerHTML = html;
        var details = document.getElementById('kmAccountDetails');
        if (details) details.style.display = '';
    }

    function init() {
        if (initialized) return;
        initialized = true;
        loadMarker();
        resetBlobSeen();
        loadProgress();
        if (window.kmAuth) {
            window.kmAuth.onChange(onAuthChanged);
            // Always: with no local token this picks up a cookie-only
            // session (redirect sign-in return, sibling-app sign-in).
            window.kmAuth.refreshProfile();
        }
        document.addEventListener('visibilitychange', function () {
            if (document.visibilityState === 'hidden' && localChanged()) flush();
        });
        // The panel lives on the tools sheet, which is display:none until
        // navigated to; the Google button measures its (hidden) container
        // at render time and comes out misplaced. Re-render on arrival.
        window.addEventListener('hashchange', function () {
            if (location.hash === '#tools') {
                // Opening Settings always refreshes the recovery
                // panel's snapshot — its counts must be current when
                // the player looks, not as of the last fetch.
                invalidateDeletedPanel();
                renderPanel();
            }
        });
        renderPanel();
        if (authToken()) onAuthChanged();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    window.kmSync = {
        init: init,
        notifyDirty: notifyDirty,
        noteLocalDeletion: noteLocalDeletion,
        // The one authenticated KM call, shared so other sheets (the
        // Record Babies sheet's post + fetch) ride the same token
        // path, splash discipline and {ok, status, json, html} shape
        // instead of hand-rolling their own fetch.
        api: kmApi,
        toggleDeletedNobles: toggleDeletedNobles,
        toggleMissingNobles: toggleMissingNobles,
        retryDeletedNobles: retryDeletedNobles,
        restoreDeletedNoble: restoreDeletedNoble,
        restoreAllDeletedNobles: restoreAllDeletedNobles,
        downloadMissingNobles: downloadMissingNobles,
        syncNow: syncNow,
        confirmFirstSync: confirmFirstSync,
        declineFirstSync: declineFirstSync,
        setupSync: setupSync,
        flush: flush,
        healMissingNobles: function () { lastHealAt = 0; return maybeHealMissingNobles(); },
        _getState: function () { return { mode: mode, marker: marker, statusText: statusText }; }
    };
})();
