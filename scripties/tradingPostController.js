var CurrentTradePayout = 0;
var CurrentTradeCosts = 0;
var CurrentTradeSpeed = 0;
var CurrentTradePayoutOffset = 0;
var CurrentXPBonus = 0;
// The trade filter is remembered on the device (Parrot6, 2026-12-16).
var CurrentTradeFilter = localStorage['TradeFilter'] ?? "Sapphire Gem";
var SelectedTrade = null;
var tradingScreenInitialized = false;
var Trades = {};

// ---- Selected merchant (Parrot6, 2026-12-16) ----
// The trading post's merchant is its own selection (it used to borrow
// and overwrite the Nobles page's SelectedNoble with a copy). It shows
// as the Nursery's small-icon noble card with the Nursery's swap button
// over its top right; the swap opens the shared noble picker
// (nurseryController.js) filtered to merchants. Agents are merchants
// past level 40 (TalentTiers.Merchant = Merchant, Agent), so the one
// role filter covers both.
var TradingMerchant = null;
var TRADING_MERCHANT_KEY = 'TradingMerchant';

function isTradingMerchant(noble) {
    return !!noble && noble.Role === Roles.Merchant;
}
function tradingMerchantList() {
    return Object.keys(Nobles).map(function (k) { return Nobles[k]; }).filter(isTradingMerchant);
}
// The selected merchant: the one picked last (saved by name), else the
// first merchant in the roster, else null.
function resolveTradingMerchant() {
    if (TradingMerchant && Nobles[TradingMerchant.Name] === TradingMerchant && isTradingMerchant(TradingMerchant)) return TradingMerchant;
    var saved = localStorage[TRADING_MERCHANT_KEY];
    if (saved && isTradingMerchant(Nobles[saved])) TradingMerchant = Nobles[saved];
    else TradingMerchant = tradingMerchantList()[0] || null;
    return TradingMerchant;
}

// A one-slot instance of the Nursery's pair control (renderBreederPairSlot
// / openBreederPickerFor): same card, swap button and picker, with the
// picker limited to merchants and without the alliance pool.
var TradingMerchantControl = {
    showNotes: false,
    noPool: true,
    pickerTitle: 'Select Merchant',
    searchPlaceholder: 'Search merchants…',
    emptyText: 'No merchant nobles yet. Add one on the Nobles page.',
    placeholderTitle: 'Merchant',
    placeholderText: 'Tap to select a merchant',
    swapLabel: 'Swap merchant',
    filter: isTradingMerchant,
    get: function (slot) { return slot == 'TP' ? TradingMerchant : null; },
    set: function (slot, noble) {
        if (slot != 'TP') return;
        TradingMerchant = noble;
        localStorage[TRADING_MERCHANT_KEY] = noble ? noble.Name : '';
    },
    onPicked: function () {
        renderTradingMerchant();
        updateTotalPayoutsDisplay();
        updatePayout();
        updateTradeDatatables();
    }
};

function renderTradingMerchant() {
    resolveTradingMerchant();
    renderBreederPairSlot(TradingMerchantControl, 'TP', document.getElementById('tradingPostMerchant'));
}

function initializeTradingScreen() {
    renderTradingMerchant();
    var terrainSel = document.getElementById('tradeTerrainSelect');
    if (terrainSel && !terrainSel.options.length) {
        TRADE_TERRAINS.forEach(function (t) {
            var o = document.createElement('option');
            o.value = t[0];
            o.textContent = t[1];
            terrainSel.appendChild(o);
        });
        terrainSel.onchange = function () { setTradeTerrain(this.value); };
    }
    if (terrainSel) terrainSel.value = tradeTerrain();
    var guildSel = document.getElementById('tradeGuildSelect');
    if (guildSel && !guildSel.options.length) {
        TRADE_GUILDS.forEach(function (g) {
            var o = document.createElement('option');
            o.value = g.id;
            o.textContent = g.label;
            guildSel.appendChild(o);
        });
        guildSel.onchange = function () { setTradeGuild(this.value); };
    }
    if (guildSel) guildSel.value = tradeGuild().id;

    createEvents();
    loadEventsState();
    buildTpEventFillRow();

    for (key in AvailableTrades) {
        Trades[key] = new Trade(key, AvailableTrades[key].Cost, AvailableTrades[key].Payout, AvailableTrades[key].Description, AvailableTrades[key].Icon, AvailableTrades[key].PayoutPrimary, 1, AvailableTrades[key].Type ?? "", AvailableTrades[key].Kind ?? "");
    }
    loadPlannedTrades();
    resetLayout();
    updateTotalPayoutsDisplay();
    updatePayout();
    Trades['Common Emerald Trade Down'].selectThisTrade();
    updateTradeDatatables();
    // Gear and research data load on demand; once they're in, the
    // merchant's minimums are complete — re-apply them.
    loadTradeBonusData(function () {
        updateTotalPayoutsDisplay();
        updatePayout();
        updateTradeDatatables();
    });

    // Re-measure the Events DataTable when its tab opens
    document.querySelectorAll('.tradeTableTab').forEach((tab, index) => {
        tab.addEventListener('click', () => {
            selectTradeTableTab(index);  // Your existing tab switcher
            const tables = [null, null, null, null];  // Trades, Planned, Events, Resources (no DataTables)
            if (tables[index]) {
                tables[index].columns.adjust().draw(false);  // Adjust columns, draw without reset (smooth)
            }
        });
    });

    if (!tradingScreenInitialized) {
        var TradeFilterHolder = document.getElementById('TradeFilterHolder');
        var row = document.createElement('div');
        row.classList = "row";

        var comboLabel = document.createElement('div');
        comboLabel.innerText = "Filter Trades:"
        comboLabel.classList = "tradeFilterComboLabel col-auto";


        // Create the select element
        var select = document.createElement('select');
        select.id = 'tradeCategorySelect'; // Optional: Add an ID for styling or event handling
        select.classList = 'col'; // Optional: Bootstrap class for styling

        // Add onchange event to set TradeFilter
        select.addEventListener('change', function () {
            CurrentTradeFilter = this.value; // Set global TradeFilter to selected value
            localStorage['TradeFilter'] = CurrentTradeFilter;
            refreshTradeCards();
        });

        // Populate options from WMTradeCatagories keys
        Object.keys(WMTradeCatagories).forEach(key => {
            var option = document.createElement('option');
            option.value = WMTradeCatagories[key];
            option.innerHTML = key; // Display the category name (e.g., "Ruby Gem")
            select.appendChild(option);
        });
        select.value = CurrentTradeFilter ?? "";
        // A saved filter that no longer exists falls back to the first option.
        if (select.value !== CurrentTradeFilter) {
            select.selectedIndex = 0;
            CurrentTradeFilter = select.value;
        }

        row.appendChild(comboLabel);
        row.appendChild(select);
        TradeFilterHolder.prepend(row);

        // Create edit modal once
        createEditModal();
        populateResources();  // Populate resources grid
    }

    tradingScreenInitialized = true;
}

// ---- Trade bonuses (Parrot6, 2026-12-16) ----
// Four totals, each the % a trade's [i] shows in-game. Each has a floor:
// what the merchant alone gives — traits, talents, level stats and gear
// (computeNobleCombinedStats, the Details window's Noble Bonuses), plus,
// for XP, the "Activity Bonus: Trading" research planned in the Research
// Tree Planner. What the player enters above the floor (county, alliance,
// event and other buffs the app can't see) is kept per merchant as
// "extra", so the total follows the merchant when its gear or level
// changes. NoblePayouts[name] keeps its old payout/cost/speed/xp totals
// too, so an older build reading the same synced data still works.
var TRADE_BONUS_STATS = [
    // noLevel: the Agent level stat "Trade Payout" (mod.elm.trade.payout)
    // isn't on the game's trade Modifiers screen; the Reward tab's lines
    // add up to its total without it (Parrot6's level 80 merchant,
    // 2026-12-16). Cost and speed level stats do show there.
    { key: 'payout', input: 'additionalPayout', names: ['trade payout', 'trading payout'], terrain: 'trade payout', noLevel: true },
    { key: 'cost', input: 'additionalCostEfficiency', names: ['trade cost efficiency', 'trading costs'] },
    { key: 'speed', input: 'additionalTradingSpeed', names: ['trading speed'], terrain: 'trading speed' },
    { key: 'xp', input: 'additionalXP', names: ['experience gain (trade)'], research: 'mod.re.nob.activity.trade' }
];
// Terrain-only bonuses ("Trading Speed (Grass)" from the Agrarian talents,
// "Trade Payout (Sand)" gear, ...) count only for the terrain picked here,
// saved on the device. '' = none of them count.
var TRADE_TERRAINS = [['', 'Terrain not set'], ['grass', 'Grass'], ['sand', 'Sand'], ['snow', 'Snow'], ['lava', 'Lava']];
function tradeTerrain() {
    var t = localStorage['TradeTerrain'] || '';
    return TRADE_TERRAINS.some(function (x) { return x[0] === t; }) ? t : '';
}
function setTradeTerrain(t) {
    localStorage['TradeTerrain'] = t || '';
    updateTotalPayoutsDisplay();
    updatePayout();
    updateTradeDatatables();
}
// County guild buffs. A Merchants Guild held by an alliance member gives
// every Trade Post in its county "County Trade Payout" and "County Trade
// Speed" (mod.pl.ally.cou.trade.*). The game data names these mods but not
// their size, which the server sets; +30% each is what the game's trade
// Modifiers screen showed (Parrot6, 2026-12-16). Saved on the device.
var TRADE_GUILDS = [
    { id: '', label: 'No guild', mods: {} },
    { id: 'merchants', label: 'Merchants Guild', mods: { payout: 30, speed: 30 } }
];
function tradeGuild() {
    var id = localStorage['TradeGuild'] || '';
    return TRADE_GUILDS.find(function (g) { return g.id === id; }) || TRADE_GUILDS[0];
}
function setTradeGuild(id) {
    var before = tradeGuild();
    localStorage['TradeGuild'] = id || '';
    var after = tradeGuild();
    // Totals typed before this picker existed already hold the county
    // buff as "extra"; move it into the floor instead of counting it twice.
    TRADE_BONUS_STATS.forEach(function (st) {
        var gain = (after.mods[st.key] || 0) - (before.mods[st.key] || 0);
        if (gain <= 0) return;
        for (var name in NoblePayouts) {
            var rec = NoblePayouts[name];
            if (!rec || !rec.extra) continue;
            var ex = parseFloat(rec.extra[st.key]) || 0;
            rec.extra[st.key] = roundTradeBonus(Math.max(0, ex - gain));
        }
    });
    updateTotalPayoutsDisplay();
    updatePayout();
    updateTradeDatatables();
}
var TRADE_BONUS_SOURCES = [['traits', 'Traits'], ['talents', 'Talents'], ['level', 'Level'], ['gear', 'Gear'], ['research', 'Research'], ['county', 'County']];

function loadTradeBonusData(cb) {
    var pending = 2;
    var done = function () { if (--pending === 0 && cb) cb(); };
    if (typeof nobleGearData === 'function') nobleGearData(function () { done(); });
    else done();
    if (typeof nobleDetailsLoadScript === 'function') nobleDetailsLoadScript('scripties/researchData.js?v=1', 'ResearchData', done);
    else done();
}

function roundTradeBonus(v) {
    return Math.round((parseFloat(v) || 0) * 10) / 10;
}

// { payout: { total, parts: { traits, talents, level, gear, research } }, ... }
function tradeBonusFloors(noble) {
    var out = {};
    var sources = {};
    if (noble && typeof computeNobleCombinedStats === 'function') {
        try { computeNobleCombinedStats(noble, sources); } catch (e) { console.error(e); sources = {}; }
    }
    var research = null;
    try { research = typeof researchPlanStats === 'function' ? researchPlanStats() : null; } catch (e) { research = null; }
    var terrain = tradeTerrain();
    var guild = tradeGuild();
    TRADE_BONUS_STATS.forEach(function (st) {
        var parts = {};
        var names = st.names.slice();
        if (terrain && st.terrain) names.push(st.terrain + ' (' + terrain + ')');
        ['traits', 'talents', 'level', 'gear'].forEach(function (src) {
            var sum = 0;
            if (src === 'level' && st.noLevel) { parts[src] = 0; return; }
            (sources[src] || []).forEach(function (l) {
                if (!l[2]) return;
                if (names.indexOf(String(l[0]).trim().toLowerCase()) >= 0) sum += l[1];
            });
            parts[src] = roundTradeBonus(sum);
        });
        parts.research = st.research && research && research[st.research] ? roundTradeBonus(research[st.research] * 100) : 0;
        parts.county = noble ? (guild.mods[st.key] || 0) : 0;
        var total = 0;
        for (var k in parts) total += parts[k];
        out[st.key] = { total: roundTradeBonus(total), parts: parts };
    });
    return out;
}

var TradeBonusFloors = null;

// The saved record for a merchant, migrated to { extra: {...} }. An old
// record held totals only; whatever it had above today's floor is extra.
function tradeBonusRecord(noble, floors) {
    if (!noble) return null;
    var rec = NoblePayouts[noble.Name];
    if (!rec || typeof rec !== 'object') rec = NoblePayouts[noble.Name] = {};
    if (!rec.extra) {
        rec.extra = {};
        TRADE_BONUS_STATS.forEach(function (st) {
            var old = parseFloat(rec[st.key]);
            rec.extra[st.key] = isFinite(old) ? Math.max(0, roundTradeBonus(old - floors[st.key].total)) : 0;
        });
    }
    return rec;
}

function updateTotalPayoutsDisplay() {
    var noble = resolveTradingMerchant();
    TradeBonusFloors = tradeBonusFloors(noble);
    var rec = tradeBonusRecord(noble, TradeBonusFloors);
    TRADE_BONUS_STATS.forEach(function (st) {
        var input = document.getElementById(st.input);
        var floor = TradeBonusFloors[st.key];
        var extra = rec ? (parseFloat(rec.extra[st.key]) || 0) : 0;
        input.min = floor.total;
        input.value = roundTradeBonus(floor.total + extra);
        input.disabled = !noble;
        var minEl = document.getElementById(st.input + 'Min');
        if (minEl) {
            var bits = TRADE_BONUS_SOURCES.filter(function (s) { return floor.parts[s[0]]; })
                .map(function (s) { return s[1] + ' ' + (floor.parts[s[0]] > 0 ? '+' : '') + floor.parts[s[0]] + '%'; });
            minEl.innerText = noble ? 'Min +' + floor.total + '%' + (bits.length ? ' (' + bits.join(', ') + ')' : ' from this merchant') : '';
        }
    });
}

// Raise a box that was left below its floor back to the floor.
function clampTradeBonus(input) {
    var min = parseFloat(input.min) || 0;
    var v = parseFloat(input.value);
    if (!isFinite(v) || v < min) {
        input.value = min;
        updatePayout();
    }
}

function loadTradingState() {
    NoblePayouts = JSON.parse(localStorage['NoblePayouts'] ?? "{}");
}
function saveTradingState() {
    localStorage['CurrentTradePayout'] = document.getElementById('additionalPayout').value;
    localStorage['CurrentTradeCosts'] = document.getElementById('additionalCostEfficiency').value;
    localStorage['CurrentXPBonus'] = document.getElementById('additionalXP').value
    localStorage['CurrentTradeSpeed'] = document.getElementById('additionalTradingSpeed').value;
    localStorage['NoblePayouts'] = JSON.stringify(NoblePayouts);
}

function refreshTradeCards() {
    // Get the holder element
    var holder = document.getElementById('TradesHolder');

    drawTradeCards(holder);
}
function resetLayout() {
    loadTradingState();
}
var NoblePayouts = {};
// Read the four boxes (never below the merchant's floors) into the
// Current* multipliers and save them on the merchant's record.
function updatePayout(refresh = true) {
    var noble = resolveTradingMerchant();
    if (!TradeBonusFloors) TradeBonusFloors = tradeBonusFloors(noble);
    var rec = tradeBonusRecord(noble, TradeBonusFloors);
    var totals = {};
    TRADE_BONUS_STATS.forEach(function (st) {
        var floor = TradeBonusFloors[st.key].total;
        var v = parseFloat(document.getElementById(st.input).value);
        if (!isFinite(v) || v < floor) v = floor;
        totals[st.key] = roundTradeBonus(v);
        if (rec) {
            rec.extra[st.key] = roundTradeBonus(v - floor);
            rec[st.key] = totals[st.key];
        }
    });
    CurrentTradePayout = totals.payout + 100;
    CurrentTradeCosts = totals.cost + 100;
    CurrentTradeSpeed = totals.speed + 100;
    CurrentXPBonus = totals.xp + 100;

    if (refresh) {
        refreshTradeCards();
        renderPlannedTrades();
    }
    saveTradingState();
}

// The four totals (floor + saved extra) for any merchant; zeros without one.
function tradeBonusTotals(noble) {
    var out = { payout: 0, cost: 0, speed: 0, xp: 0 };
    if (!noble) return out;
    var floors = tradeBonusFloors(noble);
    var rec = tradeBonusRecord(noble, floors);
    TRADE_BONUS_STATS.forEach(function (st) {
        out[st.key] = roundTradeBonus(floors[st.key].total + (parseFloat(rec.extra[st.key]) || 0));
    });
    return out;
}

function drawTradeCards(parent) {
    parent.innerHTML = '';
    const temp = document.createElement('div');
    for (key in Trades) {
        if (CurrentTradeFilter != null && CurrentTradeFilter != "") {
            // "kind:<family>" values (v1.215 sections) match the trade's
            // dataset family; plain values keep the original behaviour of
            // matching any filter word against the trade name.
            if (CurrentTradeFilter.startsWith("kind:")) {
                if (Trades[key].Kind === CurrentTradeFilter.slice(5)) {
                    Trades[key].drawTrade(parent);
                }
                continue;
            }
            var currentFilterWords = CurrentTradeFilter.split(" ");
            currentFilterWords.forEach(word => {
                if (key.indexOf(word) > 0) {
                    Trades[key].drawTrade(parent);
                    return;
                }
            })
        } else {
            Trades[key].drawTrade(temp);
        }
    }
    while (temp.firstChild) {
        parent.appendChild(temp.firstChild);
    }
}

// Make string printouts for Trade card htmls
function printTradeRewardsWithMultipliers(Rewards, Quantity) {
    var stringSoFar = "";
    for (key in Rewards) {
        if (key == "Barter Merit") {
            stringSoFar += col12this(GetTradeResourcePrefix(key) + key + ": " + getTradeRewardsWithMultipliers(Rewards[key], 100, 0, Quantity));
            continue;
        }
        if (key == "Noble XP") {
            stringSoFar += col12this(GetTradeResourcePrefix(key) + key + ": " + getTradeRewardsWithMultipliers(Rewards[key], CurrentXPBonus, 0, Quantity));
            continue;
        }
        stringSoFar += col12this(GetTradeResourcePrefix(key) + key + ": " + getTradeRewardsWithMultipliers(Rewards[key], CurrentTradePayout, -CurrentTradePayoutOffset, Quantity));
    }
    return stringSoFar;

    function col12this(content) {
        return `<div class="col-12">${content}</div>`;
    }
}
function printTradeCostsWithMultipliers(Cost, Quantity) {
    var stringSoFar = "";
    for (var key in Cost) {
        if (key == "Time") continue;
        var thisCost = Cost[key];
        var required = getCostWithMultipliers(thisCost, CurrentTradeCosts, 0, Quantity);
        var available = getResource ? getResource(key) : null;
        var isInsufficient = (available !== null && available < required);
        var content = GetTradeResourcePrefix(key) + key + ": " + required;
        if (isInsufficient) {
            stringSoFar += `<div class="col-12" style="color:lightcoral;">${content}</div>`;
        } else {
            stringSoFar += `<div class="col-12">${content}</div>`;
        }
    }
    return stringSoFar;
}

// Calcuate the COST/PAYOUT/TIME
function getTradeRewardsWithMultipliers(quant, bonus, offset = 0, quantity = 1) {
    return Math.ceil(parseFloat((parseInt(quant) * (parseFloat(bonus) + parseFloat(offset)) / 100))) * quantity;
}
function getCostWithMultipliers(quant, bonus, offset = 0, quantity = 1) {
    return Math.ceil(parseFloat(parseInt(quant) * (100 / (parseFloat(offset) + parseFloat(bonus))))) * quantity;
}
function getTimeWithMultipliers(quant, quantity = 1) {
    return Math.round(parseFloat((parseInt(quant) * (100 / Math.max(parseFloat(CurrentTradeSpeed), 1)) * quantity)));
}

class Trade {
    Name = "Undefined Trade";
    Description = "Undefined Description";
    Icon = null;
    Rewards = {
        'Noble XP': 453,
        'Common Ruby': 23,
        'Barter Merit': 4,
    };
    RewardPrimary = 'Common Ruby';
    Cost = {
        CostQuantity: 15,
        CostType: "Common Emerald",
        Time: 600,
    };
    Quantity = 1;
    TradeHTML = null;
    Type = "wandering";
    Kind = "";
    constructor(name, cost, rewards, description, icon, payoutPrimary, quantity = 1, type = "", kind = "") {
        this.Name = name;
        this.Cost = cost;
        this.Rewards = rewards;
        this.Description = description;
        this.Icon = icon;
        this.RewardPrimary = payoutPrimary;
        this.Quantity = quantity;
        this.Type = type;
        this.Kind = kind;
        this.createTradeHTML();
    }
    refreshDisplay() {
        var element = $(this.TradeHTML);
        $(element).after(this.createTradeHTML());
        $(element).remove();
        if (SelectedTrade == this) {
            this.selectThisTrade();
        }
    }
    createTradeHTML() {
        var colHolder = document.createElement('div');
        colHolder.classList = "col-sm-12 col-md-6 col-lg-4 px-1 py-1";
        var col = document.createElement('div');
        col.classList = "tradeCardHolder pb-3";
        if (this.Name.toLowerCase().indexOf("uncommon") >= 0 && this.Type == "Wandering") col.classList.add("uncommonTrade");
        if (this.Name.toLowerCase().indexOf("rare") >= 0 && this.Type == "Wandering") col.classList.add("rareTrade");
        if (this.Type) col.classList.add(this.Type);
        col.style.position = "relative";
        col.style.cursor = "pointer";
        colHolder.appendChild(col);

        var buttonHolder = document.createElement('div');
        buttonHolder.classList = "addTrade";
        var addButton = document.createElement('div');
        addButton.classList = "addTradePlusButton";
        addButton.innerHTML = "+";
        addButton.setAttribute('data-id', this.Name);
        addButton.onclick = (e) => {
            e.stopPropagation();
            var key = e.target.dataset.id;
            addPlannedTrade(key, Trades[key].Quantity);
            // Brief confirmation on the button itself (was an alert()).
            addButton.innerHTML = "✓";
            addButton.classList.add('added');
            setTimeout(() => { addButton.innerHTML = "+"; addButton.classList.remove('added'); }, 900);
        }
        var input = document.createElement('input');
        input.type = "Number";
        input.style.width = "60px";
        input.style.borderRadius = "8px 0px 0px 8px";
        input.value = this.Quantity;
        input.setAttribute('data-id', this.Name);
        input.style.zIndex = "15";
        input.addEventListener('click', (e) => e.stopPropagation(), true);
        input.oninput = (e) => {
            Trades[e.target.dataset.id].Quantity = parseInt(e.target.value);
            this.refreshDisplay();
        }
        buttonHolder.appendChild(input);
        buttonHolder.appendChild(addButton);
        col.appendChild(buttonHolder);

        var row1 = document.createElement('div');
        row1.classList = "row g-0"
        var row1col1 = document.createElement('div');
        row1col1.classList = "col-auto";
        var icon = document.createElement('img');
        icon.src = this.Icon;
        icon.style.width = "60px";
        icon.style.height = "60px";
        icon.style.marginRight = "8px";
        row1col1.appendChild(icon);

        var row1col2 = document.createElement('div');
        row1col2.classList = "col";
        row1.appendChild(row1col1);
        row1.appendChild(row1col2);
        var row1col2row1 = document.createElement('div');
        row1col2row1.classList = "tradeCardSectionLabel";
        row1col2row1.style.position = "relative";
        var nameSpan = document.createElement('span');
        nameSpan.innerText = this.Name + (this.Quantity > 1 ? " (x" + this.Quantity + ")" : "");
        row1col2row1.appendChild(nameSpan);
        var infoButton = document.createElement('button');
        infoButton.innerHTML = '<span class="material-icons" style="font-size:16px; vertical-align: middle; color: #1976d2; background: #fff; border-radius: 50%; padding: 1px 2px; box-sizing: border-box; font-weight: bold; margin-top: -6;">info_outline</span>';
        infoButton.style.cssText = 'position: absolute; right: -14px; top: 0; background: none; border: none; font-size: 16px; cursor: pointer; color: blue;';
        infoButton.onclick = (e) => {
            e.stopPropagation();
            this.selectThisTrade();
            // Badge HTML
            let badge = '';
            if (this.Type && this.Type.toLowerCase() === 'wandering') {
                badge = `<span class="tradeCardHolder Wandering ms-2" style="height: 25px !important; padding: 3px 6px !important; font-size: 14px; line-height: 40px; margin-top: auto; margin-bottom: auto;">Wandering</span>`;
            } else {
                badge = `<span class="tradeCardHolder ms-2" style="height: 25px !important; padding: 3px 6px !important; font-size: 14px; line-height: 40px; margin-top: auto; margin-bottom: auto;">Merchant</span>`;
            }
            // Populate modal content
            document.getElementById('tradeInfoModalLabel').innerHTML = `${this.Name} ${badge}`;
            document.getElementById('tradeInfoModalBody').innerHTML = `
                <p>${this.Description}</p>
                <h6 class="tradeCardSectionLabel">Rewards:</h6>
                <div>${printTradeRewardsWithMultipliers(this.Rewards, this.Quantity)}</div>
                <h6 class="tradeCardSectionLabel">Costs:</h6>
                <div>${printTradeCostsWithMultipliers(this.Cost, this.Quantity)}</div>
                <h6 class="tradeCardSectionLabel">Time:</h6>
                <p>${secondsToHoursMinutes(getTimeWithMultipliers(this.Cost.Time, this.Quantity))}</p>
            `;
            // Update DataTables
            updateTradeDatatables();
            selectModalTradeTableTab(0);
            // Show modal
            var modalEl = new bootstrap.Modal(document.getElementById('tradeInfoModal'));
            modalEl.show();
        };
        row1col2row1.appendChild(infoButton);
        var row1col2row2 = document.createElement('div');
        row1col2row2.innerText = this.Description;
        row1col2.appendChild(row1col2row1);
        row1col2.appendChild(row1col2row2);

        var row2 = document.createElement('div');
        row2.classList = "row g-0 tradeCardSectionLabel";
        row2.innerText = "Rewards";
        var row3 = document.createElement('div');
        row3.classList = "row g-0"
        row3.innerHTML = printTradeRewardsWithMultipliers(this.Rewards, this.Quantity);
        row3.style.paddingLeft = "10px";

        var row4 = document.createElement('div');
        row4.classList = "row g-0 tradeCardSectionLabel"
        row4.innerText = "Cost to Start";

        var row5 = document.createElement('div');
        row5.classList = "row g-0"
        row5.innerHTML = printTradeCostsWithMultipliers(this.Cost, this.Quantity);
        row5.style.paddingBottom = "4px";
        row5.style.paddingLeft = "10px";

        var row6 = document.createElement('div');
        row6.classList = "row g-0"
        row6.style.position = "absolute";
        row6.style.bottom = "0";

        try {
            row6.innerHTML = `<div class="row g-0"><div class="ms-2 col-12 mt-1">${secondsToHoursMinutes(getTimeWithMultipliers(this.Cost.Time, this.Quantity))}</div></div>`
        } catch (e) {
            row6.innerText = "??:??:??";
        }

        col.appendChild(row1);
        col.appendChild(row2);
        col.appendChild(row3);
        col.appendChild(row4);
        col.appendChild(row5);
        col.appendChild(row6);

        colHolder.appendChild(col);

        // Remove dynamic modal creation: modal is now always in index.html
        // ...existing code...

        col.onclick = () => {
            if (SelectedTrade == this) return;
            this.selectThisTrade();
        }
        this.TradeHTML = colHolder;
        return this.TradeHTML;
    }
    selectThisTrade() {
        SelectedTrade = this;
        var col = (this.TradeHTML.firstElementChild || this.TradeHTML.firstChild);
        $('.tradeHovered').removeClass('tradeHovered');
        col.classList.add("tradeHovered");
        updateTradeDatatables();
    }
    drawTrade(parent) {
        this.createTradeHTML(); //Refresh
        if (SelectedTrade == this) this.selectThisTrade();
        parent.appendChild(this.TradeHTML);
    }
}

//Trade Table Tab
var tradePayoutTable;
var tradeCostTable;
function populateTradeDatatable() {
    // Modern API: Use DataTable() with capital D/T
    if (!$.fn.DataTable.isDataTable("#modaltradeTable")) {
        tradePayoutTable = $("#modaltradeTable").DataTable({
            "ordering": false,
            "searching": false
        });
    }
    if (!$.fn.DataTable.isDataTable("#modaltradeTableCost")) {
        tradeCostTable = $("#modaltradeTableCost").DataTable({
            "ordering": false,
            "searching": false
        });
    }

    // No else-block clears here—handle in update functions
}
function updateTradeDatatables() {
    //createTradeTableHeader('tradeTableHead', ["Added Payout % Breakpoints", SelectedTrade.RewardPrimary.toString(), "Total Payout %"]);
    createTradeTableHeader('modaltradeTableHead', ["Added Payout % Breakpoints", SelectedTrade.RewardPrimary.toString(), "Total Payout %"]);
    var costHeaders = ["Added Cost Efficiency % Breakpoints"];
    Object.keys(SelectedTrade.Cost).forEach(key => {
        if (key != "Time") costHeaders.push(key);
    });
    if (costHeaders.length == 2) costHeaders.push("-");
    costHeaders.push("Total Cost Efficiency %");
    //createTradeTableHeader('tradeTableCostHead', costHeaders);
    createTradeTableHeader('modaltradeTableCostHead', costHeaders);

    populateTradeDatatable();

    updateTradePayoutDatatable(tradePayoutTable, SelectedTrade.Rewards[SelectedTrade.RewardPrimary], 100);
    updateTradeCostDatatable(tradeCostTable, SelectedTrade.Cost, 100);
    renderPlannedTrades();
    updateEventsDatatable();
}

function createTradeTableHeader(headId, columnNames) {
    const tableHead = document.getElementById(headId);
    const headRow = document.createElement('tr');

    // Clear existing content
    tableHead.innerHTML = "";

    // Iterate through columnNames array
    columnNames.forEach(name => {
        const td = document.createElement('td');
        td.appendChild(document.createTextNode(name));
        headRow.appendChild(td);
    });

    // Append the row to the table head
    tableHead.appendChild(headRow);
}
function secondsToHoursMinutes(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60; // Calculate remaining seconds
    return hours > 0
        ? `${hours}h${minutes}m${remainingSeconds}s`
        : `${minutes}m${remainingSeconds}s`;
}
// ---- Planned trades (Parrot6, 2026-12-16) ----
// Each planned trade is { trade, qty, merchant }: the trade's key, how
// many, and which merchant runs it. Amounts are worked out when drawn,
// from that merchant's current bonuses, so editing the quantity or the
// merchant (or the merchant's gear) updates the plan. Saved on the device
// as localStorage['PlannedTrades'].
var PlannedTrades = [];
function loadPlannedTrades() {
    try { PlannedTrades = JSON.parse(localStorage['PlannedTrades'] || '[]') || []; } catch (e) { PlannedTrades = []; }
    PlannedTrades = PlannedTrades.filter(function (p) { return p && Trades[p.trade]; });
}
function savePlannedTrades() {
    localStorage['PlannedTrades'] = JSON.stringify(PlannedTrades);
}
function addPlannedTrade(key, qty) {
    PlannedTrades.push({ trade: key, qty: Math.max(1, parseInt(qty) || 1), merchant: TradingMerchant ? TradingMerchant.Name : '' });
    savePlannedTrades();
    renderPlannedTrades();
}
function plannedTradeMerchant(p) {
    var n = p.merchant && Nobles[p.merchant];
    return isTradingMerchant(n) ? n : resolveTradingMerchant();
}
// { rewards, costs, time } for one planned trade at its merchant's bonuses.
function plannedTradeResult(p, totalsCache) {
    var t = Trades[p.trade];
    var noble = plannedTradeMerchant(p);
    var key = noble ? noble.Name : '';
    if (!totalsCache[key]) totalsCache[key] = tradeBonusTotals(noble);
    var b = totalsCache[key];
    var qty = Math.max(1, parseInt(p.qty) || 1);
    var rewards = {}, costs = {};
    Object.keys(t.Rewards).forEach(function (k) {
        if (k == "Barter Merit") rewards[k] = (parseInt(t.Rewards[k]) || 0) * qty;
        else if (k == "Noble XP") rewards[k] = getTradeRewardsWithMultipliers(t.Rewards[k], b.xp + 100, 0, qty);
        else rewards[k] = getTradeRewardsWithMultipliers(t.Rewards[k], b.payout + 100, 0, qty);
    });
    Object.keys(t.Cost).forEach(function (k) {
        if (k == "Time") return;
        costs[k] = getCostWithMultipliers(t.Cost[k], b.cost + 100, 0, qty);
    });
    var time = Math.round((parseInt(t.Cost.Time) || 0) * (100 / Math.max(b.speed + 100, 1)) * qty);
    return { rewards: rewards, costs: costs, time: time, merchant: key };
}
function tpAmountsHtml(map) {
    return Object.keys(map).map(function (k) {
        var icon = tradeResourceIconPath(k) || (resourceToImage && resourceToImage[k]);
        var v = Number(map[k]).toLocaleString('en-US');
        return '<span class="tpAmt">' + (icon ? GetResourceIconHTML(icon, k) : tpEsc(k) + ': ') + v + '</span>';
    }).join('');
}
function tpEsc(t) {
    return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function renderPlannedTrades() {
    var countEl = document.getElementById('tpPlannedCount');
    if (countEl) countEl.textContent = PlannedTrades.length ? '(' + PlannedTrades.length + ')' : '';
    var holder = document.getElementById('tpPlannedList');
    if (!holder) return;
    if (!PlannedTrades.length) {
        holder.innerHTML = '<div class="tpPlanEmpty">No planned trades yet. Tap <b>+</b> on a trade to add it here.</div>';
        return;
    }
    var merchants = tradingMerchantList();
    var cache = {};
    var totals = { rewards: {}, costs: {}, events: {}, time: {} };
    var html = '';
    PlannedTrades.forEach(function (p, i) {
        var t = Trades[p.trade];
        var r = plannedTradeResult(p, cache);
        Object.keys(r.rewards).forEach(function (k) { totals.rewards[k] = (totals.rewards[k] || 0) + r.rewards[k]; });
        Object.keys(r.costs).forEach(function (k) { totals.costs[k] = (totals.costs[k] || 0) + r.costs[k]; });
        totals.time[r.merchant] = (totals.time[r.merchant] || 0) + r.time;
        var ev = computeEventPayouts(r.costs);
        Object.keys(ev).forEach(function (k) { totals.events[k] = (totals.events[k] || 0) + ev[k]; });
        var opts = merchants.map(function (n) {
            return '<option value="' + tpEsc(n.Name) + '"' + (n.Name === r.merchant ? ' selected' : '') + '>' + tpEsc(n.Name) + '</option>';
        }).join('');
        html += '<div class="tpPlanCard">'
            + '<div class="tpPlanHead">' + (t.Icon ? '<img class="tpPlanIcon" src="' + tpEsc(t.Icon) + '" alt="">' : '')
            + '<span class="tpPlanName">' + tpEsc(t.Name) + '</span>'
            + '<button type="button" class="tpPlanDel" title="Remove" onclick="removePlannedTrade(' + i + ')">✕</button></div>'
            + '<div class="tpPlanControls">'
            + '<span class="tpQty"><button type="button" onclick="stepPlannedTrade(' + i + ',-1)">−</button>'
            + '<input type="number" min="1" inputmode="numeric" value="' + (parseInt(p.qty) || 1) + '" onchange="setPlannedTradeQty(' + i + ',this.value)">'
            + '<button type="button" onclick="stepPlannedTrade(' + i + ',1)">+</button></span>'
            + (merchants.length ? '<select class="tpPlanMerchant" onchange="setPlannedTradeMerchant(' + i + ',this.value)">' + opts + '</select>' : '')
            + '<span class="tpPlanTime">⏱ ' + secondsToHoursMinutes(r.time) + '</span>'
            + '</div>'
            + '<div class="tpPlanLine"><span class="tpPlanLbl">Get</span>' + tpAmountsHtml(r.rewards) + '</div>'
            + '<div class="tpPlanLine"><span class="tpPlanLbl">Pay</span>' + tpAmountsHtml(r.costs) + '</div>'
            + (Object.keys(ev).length ? '<div class="tpPlanLine tpPlanEvents"><span class="tpPlanLbl">Events</span>'
                + Object.keys(ev).map(function (k) { return '<span class="tpAmt">' + tpEsc(k) + ' ' + ev[k].toLocaleString('en-US') + '</span>'; }).join('') + '</div>' : '')
            + '</div>';
    });
    var timeHtml = Object.keys(totals.time).map(function (k) {
        return '<span class="tpAmt">' + tpEsc(k || 'No merchant') + ' ⏱ ' + secondsToHoursMinutes(totals.time[k]) + '</span>';
    }).join('');
    html += '<div class="tpPlanCard tpPlanTotal">'
        + '<div class="tpPlanHead"><span class="tpPlanName">All planned trades</span></div>'
        + '<div class="tpPlanLine"><span class="tpPlanLbl">Get</span>' + tpAmountsHtml(totals.rewards) + '</div>'
        + '<div class="tpPlanLine"><span class="tpPlanLbl">Pay</span>' + tpAmountsHtml(totals.costs) + '</div>'
        + (Object.keys(totals.events).length ? '<div class="tpPlanLine tpPlanEvents"><span class="tpPlanLbl">Events</span>'
            + Object.keys(totals.events).map(function (k) { return '<span class="tpAmt">' + tpEsc(k) + ' ' + totals.events[k].toLocaleString('en-US') + '</span>'; }).join('') + '</div>' : '')
        + '<div class="tpPlanLine"><span class="tpPlanLbl">Time</span>' + timeHtml + '</div>'
        + '<div class="tpPlanActions"><button type="button" class="apply-trades-btn" onclick="applyTradesToResources()">Apply Trades</button>'
        + '<button type="button" class="tpPlanClear" onclick="clearPlannedTrades()">Clear all</button></div>'
        + '<div class="tpPlanHint">Apply Trades takes the total cost from your Resources and adds the total payout.</div>'
        + '</div>';
    holder.innerHTML = html;
}
function removePlannedTrade(i) {
    PlannedTrades.splice(i, 1);
    savePlannedTrades();
    renderPlannedTrades();
}
function setPlannedTradeQty(i, v) {
    if (!PlannedTrades[i]) return;
    PlannedTrades[i].qty = Math.max(1, parseInt(v) || 1);
    savePlannedTrades();
    renderPlannedTrades();
}
function stepPlannedTrade(i, d) {
    if (!PlannedTrades[i]) return;
    setPlannedTradeQty(i, (parseInt(PlannedTrades[i].qty) || 1) + d);
}
function setPlannedTradeMerchant(i, name) {
    if (!PlannedTrades[i]) return;
    PlannedTrades[i].merchant = name;
    savePlannedTrades();
    renderPlannedTrades();
}
function clearPlannedTrades() {
    if (!PlannedTrades.length || !confirm('Remove all planned trades?')) return;
    PlannedTrades = [];
    savePlannedTrades();
    renderPlannedTrades();
}
function applyTradesToResources() {
    if (!PlannedTrades.length) return;
    var cache = {};
    var totalRewards = {}, totalCosts = {};
    PlannedTrades.forEach(function (p) {
        var r = plannedTradeResult(p, cache);
        Object.keys(r.rewards).forEach(function (k) { totalRewards[k] = (totalRewards[k] || 0) + r.rewards[k]; });
        Object.keys(r.costs).forEach(function (k) { totalCosts[k] = (totalCosts[k] || 0) + r.costs[k]; });
    });
    Object.entries(totalRewards).forEach(([key, value]) => {
        let current = getResource(key) || 0;
        saveResource(key, current + value);
    });
    Object.entries(totalCosts).forEach(([key, value]) => {
        let current = getResource(key) || 0;
        saveResource(key, current - value);
    });
    alert("Trades applied to resources!");
}

function updateTradePayoutDatatable(table, value, count) {
    table.clear();
    if (value == null) {
        table.draw();
        return;
    }
    var runningBestTotal = 0;
    for (var i = 0; i < count; i++) {
        var newTotal = getTradeRewardsWithMultipliers(value, CurrentTradePayout, i);
        if (i == 0) runningBestTotal = newTotal;
        if (newTotal > runningBestTotal || i == 0) {
            runningBestTotal = newTotal;
            let rowData = [];
            rowData.push(i);
            var cellHtml = newTotal;
            rowData.push(cellHtml);
            rowData.push(CurrentTradePayout + i);
            table.row.add(rowData);  // Modern add
        }
    }
    table.draw();  // At end
}
function updateTradeCostDatatable(table, costs, count) {
    table.clear();
    if (costs == null) {
        table.draw();
        return;
    }
    var runningBestTotal = 0;
    const firstKey = Object.keys(costs)[0];
    for (var i = 0; i < count; i++) {
        // Use the first "COST" as the primary cost for iteration breakpoints
        var newTotal = getCostWithMultipliers(costs[firstKey], CurrentTradeCosts, i);
        if (i == 0) runningBestTotal = newTotal;
        if (newTotal < runningBestTotal || i == 0) {
            runningBestTotal = newTotal;
            let rowData = [];
            rowData.push(i);
            Object.keys(costs).forEach(key => {
                if (key != "Time") {
                    var number = getCostWithMultipliers(costs[key], CurrentTradeCosts, i);
                    var cellHtml = GetStringOrResource(key) + number;
                    rowData.push(cellHtml);
                }
            });
            if (rowData.length == 2) rowData.push("-");
            rowData.push(CurrentTradeCosts + i - 100);
            table.row.add(rowData);  // Modern add
        }
    }
    table.draw();  // At end
}
// Your events (Parrot6, 2026-12-16): one card per saved event, in the
// Planned tab's card style: active switch, name, the game event's
// description, its points-per-unit table as material icons, Edit / Delete.
// The search box above filters by name/description; every action keeps
// the event's true Events[] index.
var tpEventsSearchText = '';
function updateEventsDatatable() {
    var holder = document.getElementById('tpEventsList');
    if (!holder) return;
    var html = '';
    var shown = 0;
    (Events || []).forEach(function (event, i) {
        if (tpEventsSearchText) {
            var haystack = (event.Name + ' ' + (event.Description || '')).toLowerCase();
            if (!haystack.includes(tpEventsSearchText)) return;
        }
        shown++;
        var pay = {};
        Object.keys(event.Rewards || {}).forEach(function (k) { if (event.Rewards[k] > 0) pay[k] = event.Rewards[k]; });
        var info = tpEventInfo(event.Name);
        html += '<div class="tpPlanCard tpEventCard' + (event.isActive ? '' : ' inactive') + '">'
            + tpEventArtHtml(info, 'tpEvArtShort')
            + '<div class="tpPlanHead">'
            + '<label class="kmSwitch" title="Count this event in Planned"><input type="checkbox"' + (event.isActive ? ' checked' : '') + ' onchange="toggleEvent(' + i + ')">'
            + '<span class="kmSwitchTrack"><span class="kmSwitchKnob"></span></span></label>'
            + '<span class="tpPlanName">' + tpEsc(event.Name) + '</span>'
            + (info && info.ty ? '<span class="tpEvType">' + tpEsc(TP_EVENT_TYPE_LABELS[info.ty] || info.ty) + '</span>' : '')
            + '</div>'
            + (event.Description ? '<div class="tpEventSub">' + tpEsc(event.Description) + '</div>' : '')
            + (info && info.d ? '<div class="tpEventDesc">' + tpEsc(info.d) + '</div>' : '')
            + '<div class="tpPlanLine"><span class="tpPlanLbl">Points</span>'
            + (Object.keys(pay).length ? tpAmountsHtml(pay) + '<span class="tpEventPer">per unit spent</span>' : '<span class="tpEventPer">No payout table yet. Tap Edit.</span>') + '</div>'
            + '<div class="tpPlanActions"><button type="button" onclick="editEvent(' + i + ')">Edit</button>'
            + '<button type="button" class="tpPlanClear" onclick="deleteEvent(' + i + ')">Delete</button></div>'
            + '</div>';
    });
    if (!Events || !Events.length) html = '<div class="tpPlanEmpty">No events yet. Add a game event above.</div>';
    else if (!shown) html = '<div class="tpPlanEmpty">No events match your search.</div>';
    html += '<div class="tpEventCustom"><button type="button" onclick="addNewEvent()">+ Custom event</button></div>';
    holder.innerHTML = html;
}
function computeEventPayouts(costObj) {
    let payouts = {};
    let activeEvents = Events.filter(e => e.isActive);
    activeEvents.forEach(event => {
        let points = 0;
        Object.keys(costObj).forEach(key => {
            if (key !== "Time" && event.Rewards[key] > 0) {
                points += costObj[key] * event.Rewards[key];
            }
        });
        if (points > 0) {
            payouts[event.Name] = points;
        }
    });
    return payouts;
}
function GetStringOrResource(resourceKey) {
    if (resourceToImage[resourceKey]) {
        return GetResourceIconHTML(resourceToImage[resourceKey], resourceKey);
    } else {
        return resourceKey + ": ";
    }
}
// Icon-only prefix for trade card lines. The card printers append the
// resource name themselves ("<prefix><name>: <qty>"), so a resource
// without art gets an empty prefix — GetStringOrResource's text
// fallback ("<name>: ") would print the name twice on those lines.
function GetTradeResourcePrefix(resourceKey) {
    var iconPath = tradeResourceIconPath(resourceKey);
    return iconPath ? GetResourceIconHTML(iconPath, resourceKey) : "";
}
function GetResourceIconHTML(path, resourceTooltip) {
    // Prefer the game's own icon for a known resource name (scripties/resourceIcons.js).
    if (typeof ResourceIconsByName !== 'undefined' && ResourceIconsByName[resourceTooltip]) path = ResourceIconsByName[resourceTooltip];
    // data-info: tapping the icon shows its name + game description (scripties/iconInfo.js).
    var name = String(resourceTooltip == null ? '' : resourceTooltip)
        .replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return '<img class="resourceIcon" alt="' + name + '" data-info="' + name + '" src="' + BaseUrl('assets/' + path) + '"> ';
}

function selectTradeTableTab(tabIndex) {
    $('.tradeTableTab').removeClass('selected');
    $('.tradeTableTab').eq(tabIndex).addClass('selected');
    $('.tradeTableHolder').removeClass('selected');
    $('.tradeTableHolder').eq(tabIndex).addClass('selected');
}
function selectModalTradeTableTab(tabIndex) {
    $('.modaltradeTableTab').removeClass('selected');
    $('.modaltradeTableTab').eq(tabIndex).addClass('selected');
    $('.modaltradeTableHolder').removeClass('selected');
    $('.modaltradeTableHolder').eq(tabIndex).addClass('selected');
}
var WMTradeCatagories = {
    "Show All": "",
    "- Gems": "Ruby Emerald Sapphire Gem",
    "-- Ruby": "Ruby Gem",
    "-- Emerald": "Emerald Gem",
    "-- Sapphire": "Sapphire Gem",
    "- Metals": "Steel Iron Bronze",
    "-- Bronze": "Bronze Metal",
    "-- Iron": "Iron Metal",
    "-- Steel": "Steel Metal",
    "- Minerals": "Salt Sulphur Mercury",
    "-- Salt": "Salt Mineral",
    "-- Sulphur": "Sulphur Mineral",
    "-- Mercury": "Mercury Mineral",
    "- Mysterious Ore": "Impure Pure Purification",
    // v1.215 families: matched on the dataset's kind field (the "kind:"
    // prefix in drawTradeCards), one section per trade family.
    "- Common Sells": "kind:sell",
    "- Bulk": "kind:bulk",
    "- Protected": "kind:protected",
    "- Barter": "kind:barter",
    "- Unmodded Trade-Downs": "kind:unmodded",
    "- Mysterious Ore (Small/Medium)": "kind:mysterious-sm",
    "- Special": "kind:special"
};
// AvailableTrades is built from the generated TradeData dataset
// (scripties/tradeData.js — screenshot-tests/gen-trade-data.mjs) whose
// values come from the game's own et.tp.* trade records. Do not
// hand-edit trade numbers here; refresh the extraction and re-run the
// generator instead. The built shape is the one this file has always
// consumed: Cost/Payout maps keyed by resource name, Time in seconds.
// Trade-card display art for the resources resourceToImage does not
// carry (Food, Wood and the Protected variants). resourceToImage also
// drives the event reward editor, so those keys are deliberately NOT
// added there — this map is read only by Trading Post card rendering
// (the card icon below and the card cost/reward lines). The Protected
// variants have no distinct game art (protection is a state of the
// base resource), so they show the base resource's icon. The trade
// dataset generator (screenshot-tests/gen-trade-data.mjs) treats the
// same set as icon-bearing when it derives each trade's iconResource.
var tradeResourceImage = {
    'Food': 'ResourceIcons/food_128x128.webp',
    'Wood': 'ResourceIcons/wood_128x128.webp',
    'Protected Food': 'ResourceIcons/food_128x128.webp',
    'Protected Wood': 'ResourceIcons/wood_128x128.webp',
    'Protected Stone': 'ResourceIcons/stone_128x128.webp',
    'Protected Silver': 'ResourceIcons/silver_128x128.webp'
};
function tradeResourceIconPath(resourceKey) {
    return resourceToImage[resourceKey] || tradeResourceImage[resourceKey] || null;
}
var AvailableTrades = {};
TradeData.forEach(function (trade) {
    var cost = {};
    trade.inputs.forEach(function (input) { cost[input.resource] = input.quantity; });
    cost.Time = trade.durationSeconds;
    var payout = {};
    trade.outputs.forEach(function (output) { payout[output.resource] = output.quantity; });
    var entry = {
        Description: trade.description,
        Cost: cost,
        Icon: trade.icon ?? BaseUrl('assets/' + (tradeResourceIconPath(trade.iconResource ?? trade.payoutPrimary) || resourceToImage['Silver'])),
        Payout: payout,
        PayoutPrimary: trade.payoutPrimary
    };
    if (trade.type) entry.Type = trade.type;
    if (trade.kind) entry.Kind = trade.kind;
    AvailableTrades[trade.name] = entry;
});
// EVENTS 
var Events = [];
var EventsData = {
    Prestige: {
        "Uncommon Ruby": 100,
        "Uncommon Emerald": 200,
    }
}

class Event {
    Name = "Undefined Trade";
    Description = "Undefined Description";
    Rewards = {
        "Uncommon Ruby": 100,
        'Common Ruby': 23,
        'Barter Merit': 240,
    };
    isActive = true;  // Default to active
    constructor(name, rewards, description) {
        this.Name = name;
        this.Description = description;
        rewards = rewards || {};
        Object.keys(resourceToImage || {}).forEach(key => {
            this.Rewards[key] = 0;
        });
        Object.keys(rewards).forEach(key => {
            this.Rewards[key] = rewards[key];
        });
    }
}
function createEvents() {
    Object.keys(EventsData).forEach(key => {
        Events.push(new Event(key, EventsData[key], "Prestige Event"));
    });
    loadEventsState();  // Load persisted events, overriding initial if present
}
function toggleEvent(index) {
    Events[index].isActive = !Events[index].isActive;
    saveEventsState();
    updateTradeDatatables();
}
// Delete a saved event row (v1.213, Matthew's request). Same confirm
// pattern as the app's other destructive actions; the removal goes
// through the normal save path (saveEventsState -> localStorage
// 'Events', which rides the trading sync group), and computeEventPayouts
// reads the live Events array, so the event stops counting at once.
function deleteEvent(index) {
    const event = Events[index];
    if (!event) return;
    if (!confirm('Delete the event "' + event.Name + '"? This cannot be undone.')) return;
    Events.splice(index, 1);
    saveEventsState();
    updateTradeDatatables();
}
function createEditModal() {
    if ($('#editEventModal').length > 0) return;

    const modalHtml = `
        <div class="modal fade" id="editEventModal" tabindex="-1" aria-labelledby="editEventModalLabel" aria-hidden="true">
            <div class="modal-dialog modal-lg">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title" id="editEventModalLabel">Edit Payout Table</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                    </div>
                    <div class="modal-body">
                        <div id="editForm"></div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
                        <button type="button" id="applyEdit" class="btn btn-primary">Apply</button>
                    </div>
                </div>
            </div>
        </div>
    `;

    $('body').append(modalHtml);

    window.editModalInstance = new bootstrap.Modal(document.getElementById('editEventModal'));
}
function editEvent(index) {
    const event = Events[index];
    let formHtml = '';
    Object.keys(resourceToImage).forEach(key => {
        const safeId = 'edit_' + key.replace(/[^a-zA-Z0-9]/g, '_');
        const val = event.Rewards[key] || 0;
        const iconHtml = resourceToImage[key] ? GetResourceIconHTML(resourceToImage[key], key) : '';
        formHtml += `
            <div class="row mb-3">
                    <label for="${safeId}" class="align-items-center col-auto">
                        ${iconHtml}
                        <span>${key}:</span>
                    </label>
                    <input type="number" class="col" id="${safeId}" value="${val}" min="0">
            </div>
        `;
    });

    $('#editForm').html(formHtml);

    // Manual show modal with ARIA attributes
    const modalEl = document.getElementById('editEventModal');
    modalEl.setAttribute('role', 'dialog');
    modalEl.setAttribute('aria-modal', 'true');
    modalEl.setAttribute('aria-hidden', 'false');
    modalEl.style.display = 'block';
    modalEl.classList.add('show');
    document.body.classList.add('modal-open');
    document.body.style.overflow = 'hidden';
    document.body.style.paddingRight = '17px';  // Approximate for scrollbar width

    // Focus first input for accessibility
    const firstInput = modalEl.querySelector('input[type="number"]');
    if (firstInput) firstInput.focus();

    $('#applyEdit').off('click').on('click', () => {
        Object.keys(resourceToImage).forEach(key => {
            const safeId = 'edit_' + key.replace(/[^a-zA-Z0-9]/g, '_');
            event.Rewards[key] = parseInt($(`#${safeId}`).val()) || 0;
        });
        console.log('Updated event:', event);
        saveEventsState();  // Persist changes

        // Blur active element to release focus before hiding
        if (document.activeElement) {
            document.activeElement.blur();
        }

        // Manual hide modal with ARIA cleanup
        modalEl.setAttribute('aria-hidden', 'true');
        modalEl.classList.remove('show');
        setTimeout(() => {
            modalEl.style.display = 'none';
        }, 150);  // Small delay to allow transition, avoiding abrupt focus lock

        document.body.classList.remove('modal-open');
        document.body.style.overflow = '';
        document.body.style.paddingRight = '';

        // Shift focus back to the triggering button or body
        const triggerButton = document.querySelector(`[onclick="editEvent(${index})"]`);
        if (triggerButton) {
            triggerButton.focus();
        } else {
            document.body.focus();
        }

        updateTradeDatatables();
    });

    // Manual close on X button (.btn-close)
    $(modalEl).find('.btn-close').off('click.editClose').on('click.editClose', () => {
        if (document.activeElement) {
            document.activeElement.blur();
        }
        modalEl.setAttribute('aria-hidden', 'true');
        modalEl.classList.remove('show');
        setTimeout(() => {
            modalEl.style.display = 'none';
        }, 150);
        document.body.classList.remove('modal-open');
        document.body.style.overflow = '';
        document.body.style.paddingRight = '';
        const triggerButton = document.querySelector(`[onclick="editEvent(${index})"]`);
        if (triggerButton) {
            triggerButton.focus();
        } else {
            document.body.focus();
        }
    });

    // Manual close on Close button
    $(modalEl).find('.btn-secondary').off('click.editClose').on('click.editClose', () => {
        if (document.activeElement) {
            document.activeElement.blur();
        }
        modalEl.setAttribute('aria-hidden', 'true');
        modalEl.classList.remove('show');
        setTimeout(() => {
            modalEl.style.display = 'none';
        }, 150);
        document.body.classList.remove('modal-open');
        document.body.style.overflow = '';
        document.body.style.paddingRight = '';
        const triggerButton = document.querySelector(`[onclick="editEvent(${index})"]`);
        if (triggerButton) {
            triggerButton.focus();
        } else {
            document.body.focus();
        }
    });

    // Close on backdrop click or ESC (manual)
    $(document).off('keydown.editModal').on('keydown.editModal', (e) => {
        if (e.key === 'Escape') {
            if (document.activeElement) {
                document.activeElement.blur();
            }
            modalEl.setAttribute('aria-hidden', 'true');
            modalEl.classList.remove('show');
            setTimeout(() => {
                modalEl.style.display = 'none';
            }, 150);
            document.body.classList.remove('modal-open');
            document.body.style.overflow = '';
            document.body.style.paddingRight = '';
            const triggerButton = document.querySelector(`[onclick="editEvent(${index})"]`);
            if (triggerButton) {
                triggerButton.focus();
            } else {
                document.body.focus();
            }
        }
    });
    $(modalEl).off('click.editModal').on('click.editModal', (e) => {
        if (e.target === modalEl) {
            if (document.activeElement) {
                document.activeElement.blur();
            }
            modalEl.setAttribute('aria-hidden', 'true');
            modalEl.classList.remove('show');
            setTimeout(() => {
                modalEl.style.display = 'none';
            }, 150);
            document.body.classList.remove('modal-open');
            document.body.style.overflow = '';
            document.body.style.paddingRight = '';
            const triggerButton = document.querySelector(`[onclick="editEvent(${index})"]`);
            if (triggerButton) {
                triggerButton.focus();
            } else {
                document.body.focus();
            }
        }
    });
}
function addNewEvent() {
    const name = prompt("Enter event name:");
    if (!name) return;
    const description = prompt("Enter event description (optional):") || "New Event";
    const newEvent = new Event(name, {}, description);  // Empty rewards, edit later
    Events.push(newEvent);
    saveEventsState();
    updateTradeDatatables();
    // Optionally auto-open edit for the new event
    const newIndex = Events.length - 1;
    setTimeout(() => editEvent(newIndex), 100);  // Delay to let table render
}
function loadEventsState() {
    const savedEvents = localStorage['Events'];
    if (savedEvents) {
        const parsedEvents = JSON.parse(savedEvents);
        // Merge or replace - here, replace with parsed, preserving structure
        Events.length = 0;
        parsedEvents.forEach(savedEvent => {
            const event = new Event(savedEvent.Name, savedEvent.Rewards, savedEvent.Description);
            event.isActive = savedEvent.isActive;
            Events.push(event);
        });
    }
}

function saveEventsState() {
    localStorage['Events'] = JSON.stringify(Events);
}

// GAME EVENT PAYOUT FILL (v1.204): the Events dataset (shared with the wiki
// Events browser, generated by screenshot-tests/gen-wiki-events.mjs) carries
// KmEventPayouts — per game event + player-level band, the points-per-unit
// for every SPEND objective whose material is one of this tool's trade
// resources. Two selects above the events table pick an event and a band;
// picking a band fills that event's payout table (Event.Rewards) with the
// dataset values, in exactly the shape the manual table uses, and the
// values stay editable through the existing Edit dialog afterwards.
var kmEventPayoutState = { loading: false, loaded: false, failed: false };
var KM_EVENTS_DATA_URL = 'scripties/wikiData/events.json.gz?v=5';

async function kmEventsGunzip(buf) {
    var bytes = new Uint8Array(buf);
    if (bytes.length > 2 && bytes[0] === 0x1f && bytes[1] === 0x8b) {
        if (typeof DecompressionStream === 'undefined') {
            throw new Error('DecompressionStream unavailable in this browser');
        }
        var stream = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
        return await new Response(stream).text();
    }
    // Not gzip bytes: either the host already decompressed in transit
    // (JSON text) or this is the bot-check splash — JSON.parse decides.
    return new TextDecoder().decode(buf);
}

function loadKmEventPayouts() {
    if (window.KmEventPayouts && window.KmEventPayouts.length && window.KmEventEntriesByName) {
        kmEventPayoutState.loaded = true;
        populateTpEventSelectors();
        return;
    }
    if (kmEventPayoutState.loading) return;
    kmEventPayoutState.loading = true;
    fetch(KM_EVENTS_DATA_URL)
        .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
        .then(buf => kmEventsGunzip(buf))
        .then(text => {
            var parsed = JSON.parse(text);
            if (!parsed || !Array.isArray(parsed.tp) || !parsed.tp.length) throw new Error('bad events payload');
            window.KmEventPayouts = parsed.tp;
            // The wiki records too: descriptions and prize brackets for the cards.
            window.KmEventEntriesByName = {};
            (parsed.entries || []).forEach(function (en) { if (en && en.n && !window.KmEventEntriesByName[en.n]) window.KmEventEntriesByName[en.n] = en; });
            window.KmEventItems = parsed.items || [];
            kmEventPayoutState.loaded = true;
            kmEventPayoutState.loading = false;
            populateTpEventSelectors();
        })
        .catch(() => {
            kmEventPayoutState.loading = false;
            kmEventPayoutState.failed = true;
            populateTpEventSelectors();
        });
}

// Events tab (Parrot6, 2026-12-16): an "Add a game event" button opens a
// full-screen visual picker (the same overlay look as the noble picker):
// search and event-type chips at the top, then one card per game event
// (the Planned tab's card style): type, the game's description, the
// points per unit spent for the chosen level band, and that band's top
// prize. Add fills the event's payout table exactly as before. Cards lead
// with the event's in-game banner when the client still ships it.
function buildTpEventFillRow() {
    if (document.getElementById('tpEventFillRow')) return;
    var table = document.getElementById('tpEventsList');
    if (!table) return;
    var row = document.createElement('div');
    row.id = 'tpEventFillRow';
    row.className = 'tpEventFillRow';
    row.innerHTML = '<button type="button" id="tpEventBrowseBtn" onclick="openTpEventPicker()">+ Add a game event</button>'
        + '<input type="search" id="tpEventsSearch" class="form-control form-control-sm" placeholder="Search your events…">';
    table.parentNode.insertBefore(row, table);
    document.getElementById('tpEventsSearch').addEventListener('input', function () {
        tpEventsSearchText = this.value.toLowerCase();
        updateEventsDatatable();
    });
    loadKmEventPayouts();
}

var tpEventSearchText = '';
var tpEventFilter = '';   // '' | 'sort:new' | 'ty:<type>' | 'th:<festival>' | 'age:<new|year|undated>'
// Festival / age filters (v1.399). The event data's th (festivals), yr
// ([first, last] year from the event ids) and nv (game-data version it first
// appeared in) come from gen-wiki-events.mjs; see the wiki Events section.
var TP_EVENT_THEMES = [
    ['winter', 'Winterholm (Christmas)'], ['lunar', 'Lunar New Year'], ['valentine', 'Passion Faire'],
    ['stpat', 'Fortune\'s Jubilee'], ['spring', 'Springfirth'], ['midsommer', 'Midsommer'],
    ['fishing', 'Fishing Season'], ['worldcup', 'World Cup'], ['skyfire', 'Skyfire'],
    ['shield', 'Tournament of Shield'], ['tradesman', 'Tradesman\'s Faire'], ['hunt', 'Hunt Festival'],
    ['souls', 'Festival of Souls'], ['harvest', 'Harvest Faire'], ['blackfriday', 'Black Friday']
];
function tpEventLatestNv() {
    var best = '';
    var by = window.KmEventEntriesByName || {};
    Object.keys(by).forEach(function (k) {
        var nv = by[k].nv;
        if (nv && (!best || nv.localeCompare(best, undefined, { numeric: true }) > 0)) best = nv;
    });
    return best;
}
function tpEventLastYear(info) { return info && info.yr && info.yr.length ? info.yr[1] : 0; }
function tpEventPassesFilter(e, info, latest) {
    var f = tpEventFilter, c = f.indexOf(':'), kind = f.slice(0, c), val = f.slice(c + 1);
    if (kind === 'ty') return e.ty === val;
    if (kind === 'th') return ((info && info.th) || []).indexOf(val) >= 0;
    if (kind !== 'age') return true;
    if (val === 'new') return !!latest && !!info && info.nv === latest;
    var y = tpEventLastYear(info);
    if (val === 'undated') return !y;
    return val === '2023' ? (y > 0 && y <= 2023) : String(y) === val;
}
var tpEventBandPick = {};   // event index -> chosen band index (this session)
var TP_EVENT_TYPE_LABELS = {
    'solo': 'Solo', 'solo-leaderboard': 'Solo Leaderboard',
    'alliance': 'Alliance', 'alliance-leaderboard': 'Alliance Leaderboard',
    'battle-pass': 'Battle Pass', 'realm-leaderboard': 'Realm Leaderboard',
    'realm-milestone': 'Realm Milestone'
};
// The wiki record for a game event name (description, scoring actions,
// payout brackets), or null for a custom event / before the data loads.
function tpEventInfo(name) {
    return (window.KmEventEntriesByName && window.KmEventEntriesByName[name]) || null;
}
// The event's in-game banner (assets/EventArt/<sprite>.webp, pulled from the
// web client's asset bundles), or '' when the game no longer ships its art.
function tpEventArtHtml(info, extraClass) {
    if (!info || !info.img) return '';
    return '<img class="tpEvArt' + (extraClass ? ' ' + extraClass : '') + '" src="assets/EventArt/' + encodeURIComponent(info.img) + '.webp"'
        + ' alt="" loading="lazy" decoding="async" onerror="this.remove()">';
}
// The band a tile shows: the one picked this session, else the band the
// saved event was filled from, else the first.
function tpEventBandIdx(i, e) {
    if (tpEventBandPick[i] != null) return tpEventBandPick[i];
    var saved = Events.find(function (x) { return x.Name === e.n; });
    if (saved && saved.Description) {
        var bi = e.bands.findIndex(function (b) { return saved.Description === 'Game event · ' + b.l; });
        if (bi >= 0) return bi;
    }
    return 0;
}
// "Top prize at N pts: Silver ×60,000, …" for a wiki band record.
function tpEventTopPrize(info, label) {
    if (!info || !info.bands) return '';
    var b = info.bands.find(function (x) { return x.l === label; }) || info.bands[0];
    if (!b || !b.r || !b.r.length) return '';
    var top = b.r[b.r.length - 1];
    var items = window.KmEventItems || [];
    var txt = (top[1] || []).slice(0, 4).map(function (rw) {
        return (items[rw[0]] || '?') + (rw[1] > 0 ? ' ×' + Number(rw[1]).toLocaleString('en-US') : '');
    }).join(', ');
    return txt ? 'Top prize at ' + Number(top[0]).toLocaleString('en-US') + ' pts: ' + txt + ((top[1] || []).length > 4 ? ', …' : '') : '';
}

function ensureTpEventPicker() {
    var el = document.getElementById('tpEventPicker');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'tpEventPicker';
    el.style.display = 'none';
    el.innerHTML = '<div class="tpEvHead">'
        + '<div class="nobleViewPopClose" onclick="closeTpEventPicker()">X</div>'
        + '<h3 class="mb-2">Add a Game Event</h3>'
        + '<input type="search" id="tpEventSearch" placeholder="Search events…" autocomplete="off">'
        + '<select id="tpEventFilterSel" class="tpEvFilterSel" aria-label="Filter events"></select>'
        + '</div><div id="tpEventGrid"></div>';
    document.body.appendChild(el);
    document.getElementById('tpEventSearch').addEventListener('input', function () {
        tpEventSearchText = this.value.toLowerCase();
        renderTpEventGrid();
    });
    var grid = document.getElementById('tpEventGrid');
    grid.addEventListener('change', function (e) {
        var sel = e.target.closest('select[data-ev]');
        if (!sel) return;
        tpEventBandPick[parseInt(sel.getAttribute('data-ev'))] = parseInt(sel.value);
        renderTpEventGrid();
    });
    grid.addEventListener('click', function (e) {
        var add = e.target.closest('button[data-add]');
        if (!add) return;
        var i = parseInt(add.getAttribute('data-add'));
        var entry = (window.KmEventPayouts || [])[i];
        if (entry) fillTpEventPayout(i, tpEventBandIdx(i, entry));
    });
    return el;
}
function openTpEventPicker() {
    var el = ensureTpEventPicker();
    var search = document.getElementById('tpEventSearch');
    search.value = '';
    tpEventSearchText = '';
    el.style.display = 'flex';
    populateTpEventSelectors();
}
function closeTpEventPicker() {
    var el = document.getElementById('tpEventPicker');
    if (el) el.style.display = 'none';
}
// Type chips + cards (also called when the event data finishes loading).
function populateTpEventSelectors() {
    var el = document.getElementById('tpEventPicker');
    if (el && el.style.display !== 'none') {
        var data = window.KmEventPayouts || [];
        // One combo box (Parrot6, 2026-12-19): event type, festival and when
        // it ran, each option with its count over the events this list holds.
        var typeN = {}, themeN = {}, yearN = {}, undated = 0, newN = 0, latest = tpEventLatestNv();
        data.forEach(function (e) {
            if (e.ty) typeN[e.ty] = (typeN[e.ty] || 0) + 1;
            var info = tpEventInfo(e.n);
            ((info && info.th) || []).forEach(function (t) { themeN[t] = (themeN[t] || 0) + 1; });
            var y = tpEventLastYear(info);
            if (y) { var yk = y <= 2023 ? '2023' : String(y); yearN[yk] = (yearN[yk] || 0) + 1; } else undated++;
            if (latest && info && info.nv === latest) newN++;
        });
        var opt = function (val, label, n) {
            return '<option value="' + tpEsc(val) + '">' + tpEsc(label) + (n != null ? ' (' + n + ')' : '') + '</option>';
        };
        var html = opt('', 'All events (' + data.length + ')')
            + opt('sort:new', 'All events, newest first')
            + '<optgroup label="Type">' + Object.keys(typeN).sort().map(function (t) {
                return opt('ty:' + t, TP_EVENT_TYPE_LABELS[t] || t, typeN[t]);
            }).join('') + '</optgroup>'
            + '<optgroup label="Festival">' + TP_EVENT_THEMES.filter(function (t) { return themeN[t[0]]; }).map(function (t) {
                return opt('th:' + t[0], t[1], themeN[t[0]]);
            }).join('') + '</optgroup>'
            + '<optgroup label="When it ran">'
            + (newN ? opt('age:new', 'New in the latest update (' + latest + ')', newN) : '')
            + Object.keys(yearN).sort().reverse().map(function (y) {
                return opt('age:' + y, y === '2023' ? 'Last ran 2023 or earlier' : 'Last ran in ' + y, yearN[y]);
            }).join('')
            + (undated ? opt('age:undated', 'Unknown date', undated) : '')
            + '</optgroup>';
        var sel = document.getElementById('tpEventFilterSel');
        sel.innerHTML = html;
        sel.value = tpEventFilter;
        if (sel.value !== tpEventFilter) { tpEventFilter = ''; sel.value = ''; }
        sel.onchange = function () { tpEventFilter = this.value; renderTpEventGrid(); };
        renderTpEventGrid();
    }
    // Saved event cards gain descriptions once the data is in.
    updateEventsDatatable();
}
function renderTpEventGrid() {
    var grid = document.getElementById('tpEventGrid');
    if (!grid) return;
    if (kmEventPayoutState.failed) { grid.innerHTML = '<div class="breederPickEmpty">Event data unavailable. Check your connection and try again.</div>'; return; }
    if (!kmEventPayoutState.loaded) { grid.innerHTML = '<div class="breederPickEmpty">Loading events…</div>'; return; }
    var data = window.KmEventPayouts || [];
    var html = '';
    var latest = tpEventLatestNv();
    var order = data.map(function (e, i) { return i; });
    // Newest first for the "newest first" and "When it ran" choices.
    if (tpEventFilter === 'sort:new' || tpEventFilter.indexOf('age:') === 0) {
        // Newest first: last year seen, events new in the latest data on top;
        // undated events last. Stable for ties (the A–Z order).
        var key = function (i) {
            var info = tpEventInfo(data[i].n);
            return tpEventLastYear(info) * 10 + (latest && info && info.nv === latest ? 5 : 0);
        };
        order.sort(function (a, b) { return key(b) - key(a) || a - b; });
    }
    order.forEach(function (i) {
        var e = data[i];
        var info = tpEventInfo(e.n);
        if (!tpEventPassesFilter(e, info, latest)) return;
        if (tpEventSearchText && (e.n + ' ' + ((info && info.d) || '')).toLowerCase().indexOf(tpEventSearchText) < 0) return;
        var tags = [];
        if (latest && info && info.nv === latest) tags.push('New in ' + latest);
        ((info && info.th) || []).forEach(function (t) {
            var hit = TP_EVENT_THEMES.find(function (x) { return x[0] === t; });
            if (hit) tags.push(hit[1].replace(/ \(.*\)$/, ''));
        });
        if (info && info.yr && info.yr.length) tags.push(info.yr[0] === info.yr[1] ? '' + info.yr[0] : info.yr[0] + '–' + info.yr[1]);
        var added = Events.some(function (x) { return x.Name === e.n; });
        var bi = Math.min(tpEventBandIdx(i, e), e.bands.length - 1);
        var band = e.bands[bi];
        var pay = {};
        Object.keys(band.r || {}).forEach(function (k) { if (band.r[k] > 0) pay[k] = band.r[k]; });
        var prize = tpEventTopPrize(info, band.l);
        html += '<div class="tpPlanCard tpEvCard' + (added ? ' added' : '') + '">'
            + tpEventArtHtml(info)
            + '<div class="tpPlanHead"><span class="tpPlanName">' + tpEsc(e.n) + '</span>'
            + '<span class="tpEvType">' + tpEsc(TP_EVENT_TYPE_LABELS[e.ty] || e.ty || 'Event') + '</span></div>'
            + (tags.length ? '<div class="tpEvTags">' + tags.map(function (t) { return '<span class="tpEvType">' + tpEsc(t) + '</span>'; }).join('') + '</div>' : '')
            + (info && info.d ? '<div class="tpEventDesc">' + tpEsc(info.d) + '</div>' : '')
            + '<div class="tpPlanLine"><span class="tpPlanLbl">Points</span>' + tpAmountsHtml(pay) + '<span class="tpEventPer">per unit spent</span></div>'
            + (prize ? '<div class="tpPlanLine"><span class="tpPlanLbl">Prize</span><span class="tpEventPrize">' + tpEsc(prize) + '</span></div>' : '')
            + '<div class="tpPlanActions">'
            + (e.bands.length > 1
                ? '<select class="tpEvBandSel" data-ev="' + i + '" aria-label="Your level band">' + e.bands.map(function (b, k) {
                    return '<option value="' + k + '"' + (k === bi ? ' selected' : '') + '>' + tpEsc(b.l) + '</option>';
                }).join('') + '</select>'
                : '<span class="tpEventPer">' + tpEsc(band.l) + '</span>')
            + '<button type="button" data-add="' + i + '">' + (added ? 'Update' : 'Add') + '</button>'
            + (added ? '<span class="tpEvAdded">✓ Added</span>' : '')
            + '</div></div>';
    });
    grid.innerHTML = html || '<div class="breederPickEmpty">No events match.</div>';
}

function fillTpEventPayout(idx, bandIdx) {
    var entry = (window.KmEventPayouts || [])[idx];
    var band = entry && entry.bands[bandIdx];
    if (!entry || !band) return;
    var existing = Events.find(e => e.Name === entry.n);
    if (existing) {
        // Rebuild Rewards through the Event constructor so every resource
        // not in the dataset map is zeroed, exactly like a manual save.
        existing.Rewards = new Event(entry.n, band.r, existing.Description).Rewards;
        existing.Description = 'Game event · ' + band.l;
        existing.isActive = true;
    } else {
        Events.push(new Event(entry.n, band.r, 'Game event · ' + band.l));
    }
    saveEventsState();
    updateTradeDatatables();
    closeTpEventPicker();
}

// RESOURCES
// =========================================================================================================

function loadResourcesState() {
    const savedResources = localStorage['Resources'] || '{}';
    const parsedResources = JSON.parse(savedResources);
    // Apply to inputs if exist, or store globally if needed
    Object.keys(parsedResources).forEach(key => {
        const input = $(`#resource_${key.replace(/[^a-zA-Z0-9]/g, '_')}`);
        if (input.length) {
            input.val(parsedResources[key]);
        }
        if (parseInt(parsedResources[key]) < 0) {
            input.addClass('resource-negative');
        } else {
            input.removeClass('resource-negative');
        }
    });
}

function getResource(key) {
    const savedResources = JSON.parse(localStorage['Resources'] || '{}');
    return parseInt(savedResources[key]) || 0;
}

function saveResource(key, value) {
    const savedResources = JSON.parse(localStorage['Resources'] || '{}');
    savedResources[key] = parseInt(value) || 0;
    localStorage['Resources'] = JSON.stringify(savedResources);
}

function populateResources() {
    const tbody = document.getElementById('resourcesBody');
    if (!tbody) return;
    tbody.innerHTML = '';  // Clear

    let colCount = 0;
    let skipColAt = []; // Indices at which to insert a blank column (1-based, in the overall sequence)
    let currentRow = document.createElement('div');
    currentRow.classList.add('row', 'g-1', 'mb-1');
    const resourceKeys = Object.keys(resourceToImage);
    let globalIdx = 1; // 1-based index for all columns including blanks
    resourceKeys.forEach((key, idx) => {
        // Insert blank col if globalIdx is in skipColAt
        if (skipColAt.includes(globalIdx)) {
            const colSkip = document.createElement('div');
            colSkip.classList = 'col-auto ms-1 d-none';
            colSkip.innerHTML = `<div class="d-none"></div>`;
            currentRow.appendChild(colSkip);
            colCount++;
            globalIdx++;
            // If 4 columns in the row, append and start new row
            if (colCount === 4) {
                tbody.appendChild(currentRow);
                currentRow = document.createElement('div');
                currentRow.classList.add('row', 'g-1', 'mb-1');
                colCount = 0;
            }
        }

        const safeId = `resource_${key.replace(/[^a-zA-Z0-9]/g, '_')}`;
        const resources = JSON.parse(localStorage['Resources'] || '{}');
        const val = resources[key] || 0;

        const col = document.createElement('div');
        col.classList = 'col-auto p-0';  // 4 per row
        col.style.background = 'linear-gradient(to right, #ffffff7a, #fff)';
        col.style.border = '1px solid #ccc';
        col.style.borderRadius = '8px';
        col.innerHTML = `
            <div class="d-flex align-items-center ps-1">
                ${GetResourceIconHTML(resourceToImage[key], key)}
                <input type="number" class="form-control form-control-sm p-0 ps-1" id="${safeId}" value="${val}" style="width: 60px;" onchange="saveResource('${key}', this.value); this.classList.toggle('resource-negative', this.value<0)">
            </div>
        `;
        currentRow.appendChild(col);
        colCount++;
        globalIdx++;

        // If 4 columns in the row, append and start new row
        if (colCount === 4) {
            tbody.appendChild(currentRow);
            currentRow = document.createElement('div');
            currentRow.classList.add('row', 'g-1', 'mb-1');
            colCount = 0;
        }
    });
    // If there are leftover columns in the last row, append the row
    if (colCount > 0) {
        tbody.appendChild(currentRow);
    }

    loadResourcesState();  // Load resources
}