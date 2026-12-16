var CurrentTradePayout = 0;
var CurrentTradeCosts = 0;
var CurrentTradeSpeed = 0;
var CurrentTradePayoutOffset = 0;
var CurrentXPBonus = 0;
var CurrentTradeFilter = "Sapphire Gem";
var SelectedTrade = null;
var isTuningActive = false;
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

    createEvents();
    loadEventsState();
    buildTpEventFillRow();

    for (key in AvailableTrades) {
        Trades[key] = new Trade(key, AvailableTrades[key].Cost, AvailableTrades[key].Payout, AvailableTrades[key].Description, AvailableTrades[key].Icon, AvailableTrades[key].PayoutPrimary, 1, AvailableTrades[key].Type ?? "", AvailableTrades[key].Kind ?? "");
    }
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

    // Modern tab adjust on click (for all tables) - now 5 tabs (0-4)
    document.querySelectorAll('.tradeTableTab').forEach((tab, index) => {
        tab.addEventListener('click', () => {
            selectTradeTableTab(index);  // Your existing tab switcher
            const tables = [tradePayoutTable, tradeCostTable, currentTradesTable, eventsTable, null];  // Index 4 for resources (no DataTable)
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
    { key: 'payout', input: 'additionalPayout', names: ['trade payout', 'trading payout'] },
    { key: 'cost', input: 'additionalCostEfficiency', names: ['trade cost efficiency', 'trading costs'] },
    { key: 'speed', input: 'additionalTradingSpeed', names: ['trading speed'] },
    { key: 'xp', input: 'additionalXP', names: ['experience gain (trade)'], research: 'mod.re.nob.activity.trade' }
];
var TRADE_BONUS_SOURCES = [['traits', 'Traits'], ['talents', 'Talents'], ['level', 'Level'], ['gear', 'Gear'], ['research', 'Research']];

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
    TRADE_BONUS_STATS.forEach(function (st) {
        var parts = {};
        ['traits', 'talents', 'level', 'gear'].forEach(function (src) {
            var sum = 0;
            (sources[src] || []).forEach(function (l) {
                if (!l[2]) return;
                if (st.names.indexOf(String(l[0]).trim().toLowerCase()) >= 0) sum += l[1];
            });
            parts[src] = roundTradeBonus(sum);
        });
        parts.research = st.research && research && research[st.research] ? roundTradeBonus(research[st.research] * 100) : 0;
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

    if (refresh) refreshTradeCards();
    saveTradingState();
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

// Calculate multiples of rewards and costs
function updateTradeRewardsWithMultipliers(Rewards, quantity) {
    for (key in Rewards) {
        if (key == "Barter Merit") {
            Rewards["Barter Merit"] = parseInt(Rewards["Barter Merit"]) * quantity;
            continue;
        }
        if (key == "Noble XP") {
            Rewards["Noble XP"] = getTradeRewardsWithMultipliers(Rewards[key], CurrentXPBonus, 0, quantity);
            continue;
        }
        Rewards[key] = getTradeRewardsWithMultipliers(Rewards[key], CurrentTradePayout, -CurrentTradePayoutOffset, quantity);
    }
    return Rewards;
}
function updateTradeCostsWithMultipliers(Cost, quantity) {
    for (var key in Cost) {
        if (key == "Time") continue;
        Cost[key] = getCostWithMultipliers(Cost[key], CurrentTradeCosts, 0, quantity);
    }
    return Cost;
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

var CurrentTrades = [];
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
    copy() {
        // Deep copy the entire instance by serializing and deserializing
        const tradeData = JSON.parse(JSON.stringify({
            Name: this.Name,
            Cost: this.Cost,
            Rewards: this.Rewards,
            Description: this.Description,
            Icon: this.Icon,
            RewardPrimary: this.RewardPrimary,
            Quantity: this.Quantity,
            Type: this.Type,
            Kind: this.Kind
        }));

        // Create new Trade instance with deep-copied properties
        const trade = new Trade(
            tradeData.Name,
            tradeData.Cost,
            tradeData.Rewards,
            tradeData.Description,
            tradeData.Icon,
            tradeData.RewardPrimary,
            tradeData.Quantity,
            tradeData.Type,
            tradeData.Kind
        );

        trade.Cost = updateTradeCostsWithMultipliers(trade.Cost, this.Quantity);
        trade.Rewards = updateTradeRewardsWithMultipliers(trade.Rewards, this.Quantity);
        trade.Cost.Time = getTimeWithMultipliers(trade.Cost.Time, this.Quantity);
        return trade;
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
            CurrentTrades.push(Trades[e.target.dataset.id].copy());
            updateTradeDatatables();
            alert("Added " + Trades[e.target.dataset.id].Quantity + " " + Trades[e.target.dataset.id].Name + " to planned trades!");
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
            row6.innerHTML = `<div class="row g-0"><div class="ms-2 col-12 mt-1">${secondsToHoursMinutes(getTimeWithMultipliers(this.Cost.Time, this.Quantity))} seconds</div></div>`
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

function getTradeRewardsAdditionalFromFinal(startingValue, finalValue) {
    if (isNaN(finalValue)) { return 0; };
    return parseInt(((parseInt(finalValue) * 100) / startingValue) - 100);
}
function getXPAdditionalFromFinal(startingValue, finalValue) {
    if (isNaN(finalValue)) { return 0; };
    return parseInt(((parseInt(finalValue) * 100) / startingValue) - 100);
}
function getCostAdditionalFromFinal(startingValue, finalValue) {
    if (isNaN(finalValue)) { return 0; };
    return parseInt(((-100 * (finalValue / startingValue)) + 100) * (startingValue / finalValue));
}
function getTimeAdditionalWithMultipliers(startingValue, finalValue) {
    if (isNaN(finalValue)) { return 0; };
    return parseInt(((-100 * (finalValue / startingValue)) + 100) * (startingValue / finalValue));
}



//Trade Table Tab
var tradePayoutTable;
var tradeCostTable;
var currentTradesTable;
var eventsTable;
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
    if (!$.fn.DataTable.isDataTable("#currentTradesTable")) {
        currentTradesTable = $("#currentTradesTable").DataTable({
            "ordering": false,
            "searching": false
        });
    }
    if (!$.fn.DataTable.isDataTable("#eventsTable")) {
        eventsTable = $("#eventsTable").DataTable({
            "ordering": false,
            "searching": false
        });
    }

    // Delegate delete click (modern, efficient—attaches once)
    $('#currentTradesTable tbody').off('click', '.delete-trade').on('click', '.delete-trade', function () {
        const tradeKey = $(this).attr('data-trade-key');
        CurrentTrades.splice(parseInt(tradeKey), 1);
        updateTradeDatatables();
    });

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
    createTradeTableHeader('currentTradesHead', ["Trade", "Total Payout", "Total Cost", "Time (sec)", "Event Payout", "Actions"]);
    createTradeTableHeader('eventHead', ["Active", "Name", "Payout Table", "Actions"]);

    populateTradeDatatable();

    updateTradePayoutDatatable(tradePayoutTable, SelectedTrade.Rewards[SelectedTrade.RewardPrimary], 100);
    updateTradeCostDatatable(tradeCostTable, SelectedTrade.Cost, 100);
    updateCurrentTradesDatatable(currentTradesTable);
    updateEventsDatatable(eventsTable);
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
function updateCurrentTradesDatatable(table) {
    table.clear();
    let totalsEventPayouts = {};
    totals = {
        Name: "All Trades Combined",
        Cost: {},
        Rewards: {},
        Quantity: 0
    }
    for (let trade in CurrentTrades) {
        totals.Quantity++;
        const thisTrade = CurrentTrades[trade];
        addTradeToTable(thisTrade);
    }

    if (CurrentTrades[0]) addTradeToTable(totals, false);

    table.draw();  // At end

    function addTradeToTable(thisTrade, isNotTotal = true) {
        var costString = "";
        var costParts = [];
        Object.keys(thisTrade.Cost).forEach(key => {
            if (key != "Time") {
                if (resourceToImage[key]) {
                    costParts.push(GetResourceIconHTML(resourceToImage[key], key) + thisTrade.Cost[key]);
                } else {
                    costParts.push(key + ": " + thisTrade.Cost[key]);
                }
            }
            if (isNotTotal) {
                if (totals.Cost[key]) {
                    totals.Cost[key] = totals.Cost[key] + thisTrade.Cost[key];
                } else {
                    totals.Cost[key] = thisTrade.Cost[key];
                }
            }
        });
        costString = costParts.join(", ");
        const timeString = secondsToHoursMinutes(thisTrade.Cost["Time"]);
        var rewardString = "";
        var rewardParts = [];
        Object.keys(thisTrade.Rewards).forEach(key => {
            if (resourceToImage[key]) {
                rewardParts.push(GetResourceIconHTML(resourceToImage[key], key) + thisTrade.Rewards[key]);
            } else {
                rewardParts.push(key + ": " + thisTrade.Rewards[key]);
            }
            if (isNotTotal) {
                if (totals.Rewards[key]) {
                    totals.Rewards[key] = totals.Rewards[key] + thisTrade.Rewards[key];
                } else {
                    totals.Rewards[key] = thisTrade.Rewards[key];
                }
            }
        });
        rewardString = rewardParts.join(", ");
        var actionsString = "";
        var actionParts = [];
        if (isNotTotal !== false) {
            // Add delete button with trade key as data attribute
            actionParts.push(`<button class="delete-trade deleteBtn" data-trade-key="${totals.Quantity - 1}">X</button>`);
        } else {
            // Add Apply Trades button for totals row
            actionParts.push(`<button class="apply-trades-btn" onclick="applyTradesToResources()">Apply Trades</button>`);
        }
        actionsString = actionParts.join(", ");

        let eventPayouts = computeEventPayouts(thisTrade.Cost);
        let eventString = Object.entries(eventPayouts).map(([name, pts]) => `${name}: ${pts.toLocaleString()}`).join(", ");
        if (isNotTotal) {
            // Accumulate for totals
            Object.entries(eventPayouts).forEach(([name, pts]) => {
                totalsEventPayouts[name] = (totalsEventPayouts[name] || 0) + pts;
            });
        } else {
            // For totals row, use accumulated
            eventString = Object.entries(totalsEventPayouts).map(([name, pts]) => `${name}: ${pts.toLocaleString()}`).join(", ");
        }

        // Add a vertical border between Total Payout and Total Cost columns (columns 1 and 2)
        // DataTables renders <td>, so we inject a style on the 3rd column (costString)
        const rowData = [
            `${isNotTotal ? thisTrade.Quantity + "x" : ""} ${thisTrade.Name}`,
            `<div style='border-right:2px solid #888;padding-right:6px;'>${rewardString}</div>`,
            `<div>${costString}</div>`,
            timeString,
            eventString,
            actionsString
        ];
        table.row.add(rowData);  // Modern add
    }
}

function applyTradesToResources() {
    if (!CurrentTrades.length) return;
    // Calculate totals
    let totalRewards = {};
    let totalCosts = {};
    for (let trade of CurrentTrades) {
        Object.keys(trade.Rewards).forEach(key => {
            totalRewards[key] = (totalRewards[key] || 0) + trade.Rewards[key];
        });
        Object.keys(trade.Cost).forEach(key => {
            if (key !== "Time") {
                totalCosts[key] = (totalCosts[key] || 0) + trade.Cost[key];
            }
        });
    }
    // Apply rewards (add to existing value)
    Object.entries(totalRewards).forEach(([key, value]) => {
        let current = getResource(key) || 0;
        saveResource(key, current + value);
    });
    // Subtract costs (subtract from existing value)
    Object.entries(totalCosts).forEach(([key, value]) => {
        let current = getResource(key) || 0;
        saveResource(key, current - value);
    });
    // loadResourcesState();
    alert("Trades applied to resources!");
}

function secondsToHoursMinutes(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60; // Calculate remaining seconds
    return hours > 0
        ? `${hours}h${minutes}m${remainingSeconds}s`
        : `${minutes}m${remainingSeconds}s`;
}
function totalListOfTrades(listOfTrades) {
    var totalTradeSoFar = { costs: {}, rewards: {} };
    for (var trade in listOfTrades) {
        console.log(trade);
        var thisTrade = listOfTrades[trade];
        Object.keys(thisTrade.Rewards).forEach(key => {
            if (totalTradeSoFar.rewards[key]) {
                totalTradeSoFar.rewards[key] += thisTrade.Rewards[key];
            } else {
                totalTradeSoFar.rewards[key] = thisTrade.Rewards[key];
            }
        });
        Object.keys(thisTrade.Cost).forEach(key => {
            if (totalTradeSoFar.costs[key]) {
                totalTradeSoFar.costs[key] += thisTrade.Cost[key];
            } else {
                totalTradeSoFar.costs[key] = thisTrade.Cost[key];
            }
        });
    }
    return totalTradeSoFar;
}
function calculatePayoutTimesQuantity(trade) {
    var payouts = {};
    console.log(trade.Rewards);
    for (var key in trade.Rewards) {
        console.log(key);
        var thisPayout = trade.Rewards[key];
        payouts[key] = thisPayout * trade.Quantity;
    }
    console.log(payouts);
    return payouts;
}
function calculateCostTimesQuantity(trade) {
    var costs = {};
    for (var key in trade.Cost) {
        var thisCost = parseInt(trade.Cost[key]);
        if (thisCost) {
            costs[key] = thisCost * trade.Quantity;
        } else {
            costs[key] = trade.Cost[key];
        }
    }
    return costs;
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
// Live search over the saved events list (v1.213): filters the rendered
// rows by name/description. Rows keep their true Events[] index in every
// row action, so toggling / editing / deleting from a filtered view
// still hits the right record.
var tpEventsSearchText = '';
function updateEventsDatatable(dataTable) {
    dataTable.clear();  // Modern clear (removes data, keeps table)
    if (Events == null || Events.length === 0) {
        dataTable.row.add(['No events available', '', '', '']).draw();
        return;
    }

    var shown = 0;
    for (var i = 0; i < Events.length; i++) {
        var event = Events[i];
        if (tpEventsSearchText) {
            var haystack = (event.Name + ' ' + (event.Description || '')).toLowerCase();
            if (!haystack.includes(tpEventsSearchText)) continue;
        }
        shown++;
        let rowData = [`<input type="checkbox" ${event.isActive ? 'checked' : ''} onclick="toggleEvent(${i})">`];
        rowData.push(event.Name);

        var rewardParts = [];
        Object.keys(event.Rewards).forEach(key => {
            if (event.Rewards[key] > 0) {
                if (resourceToImage[key]) {
                    rewardParts.push(GetResourceIconHTML(resourceToImage[key], key) + event.Rewards[key]);
                } else {
                    rewardParts.push(key + ": " + event.Rewards[key]);
                }
            }
        });
        var rewardString = rewardParts.join(", ");
        rowData.push(rewardString || "No rewards");
        rowData.push(`<button class="btn btn-sm btn-outline-primary" onclick="editEvent(${i})">Edit</button> <button class="btn btn-sm btn-outline-danger" onclick="deleteEvent(${i})">Delete</button>`);
        dataTable.row.add(rowData);  // Modern: Add single row
    }

    if (tpEventsSearchText && shown === 0) {
        dataTable.row.add(['', 'No events match your search', '', '']);
    }

    // Add new event row
    dataTable.row.add(['', 'Add New Event', '', `<button class="btn btn-sm btn-success" onclick="addNewEvent()">Add</button>`]);

    dataTable.draw();  // Redraw once (renders all)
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
function calcCostTest(costEffBonus, offset) {
    return getCostWithMultipliers(100, costEffBonus, offset);
}
function calcPayoutTest(payoutBonus, offset) {
    return getTradeRewardsWithMultipliers(100, payoutBonus, offset);
}
function testSim(payoutOffset, costOffset) {
    var result = "";
    result += "n" + ", "
    result += "payout" + ", "
    result += "cost" + ", "
    result += "efficiency" + "\n"
    for (var i = 0; i <= 200; i++) {
        console.log(calcPayoutTest(i, payoutOffset), calcCostTest(i, costOffset), (calcPayoutTest(i, payoutOffset) / calcCostTest(i, costOffset)) / (100 / 100))
        result += i + ", "
        result += calcPayoutTest(i, payoutOffset) + ", "
        result += calcCostTest(i, costOffset) + ", "
        result += ((calcPayoutTest(i, payoutOffset) / calcCostTest(i, costOffset)) / (100 / 100)) + "\n"
    }
    console.log(result);
}

function findBaseQuant(result, bonus, offset = 0, quantity = 1) {
    bonus = parseInt(bonus);
    offset = parseInt(offset);
    quantity = parseInt(quantity);
    let m = (bonus + offset) / 100.0;
    let inner = result / quantity;
    if (inner !== Math.floor(inner)) return null;
    let quant = Math.floor(inner / m);
    while (quant > 0) {
        let computed = getTradeRewardsWithMultipliers(quant, bonus, offset, quantity);
        if (computed === result) return quant;
        quant--;
    }
    return null;
}

function findBaseQuantCost(result, bonus, offset = 0, quantity = 1) {
    bonus = parseInt(bonus);
    offset = parseInt(offset);
    quantity = parseInt(quantity);
    result = parseInt(result); let denom = offset + bonus;
    if (denom === 0) return null; // Avoid division by zero

    let m = 100 / denom;

    let inner = result / quantity;
    if (inner !== Math.floor(inner)) return null; // Result must be divisible by quantity

    // Start from an upper bound for quant and decrement until we find a match or reach 0
    let quant = Math.ceil(inner / m) + 1; // Slightly above estimated max to be safe
    while (quant > 0) {
        let computed = getCostWithMultipliers(quant, bonus, offset, quantity);
        if (computed === result) return quant;
        quant--;
    }
    return null;
}
function findQuantTime(time, quantity = 1) {
    time = parseInt(time);
    quantity = parseInt(quantity);
    const speed = Math.max(parseInt(CurrentTradeSpeed), 1);
    const m = 100 / speed;
    if (speed === 0 || quantity === 0) return null; // Avoid invalid cases
    const inner = time / quantity;
    let quant = Math.ceil(inner / m) + 1; // Start with margin
    while (quant > 0) {
        const computed = Math.round(parseFloat((parseInt(quant) * m * quantity)));
        if (computed === time) return quant;
        quant--;
    }
    return null;
}

function findBaseQuantR(result, bonus, offset = 0, quantity = 1) {
    bonus = parseInt(bonus);
    offset = parseInt(offset);
    quantity = parseInt(quantity);
    result = parseInt(result);
    let denom = bonus + offset;
    if (denom === 0) return null; // Avoid division by zero
    let m = denom / 100.0;
    let inner = result / quantity;
    if (inner !== Math.floor(inner)) return null;
    let maxEstimate = Math.ceil(inner / m) + 10; // Margin
    let maxQuant = null;
    let minQuant = null;
    for (let quant = maxEstimate; quant > 0; quant--) {
        let computed = getTradeRewardsWithMultipliers(quant, bonus, offset, quantity);
        if (computed === result) {
            if (maxQuant === null) {
                maxQuant = quant;
            }
            minQuant = quant;
        } else if (minQuant !== null) {
            break;
        }
    }
    if (minQuant === null) return null;
    return [minQuant, maxQuant];
}

function findBaseQuantCostR(result, bonus, offset = 0, quantity = 1) {
    bonus = parseInt(bonus);
    offset = parseInt(offset);
    quantity = parseInt(quantity);
    result = parseInt(result);
    let denom = offset + bonus;
    if (denom === 0) return null; // Avoid division by zero
    let m = 100 / denom;
    let inner = result / quantity;
    if (inner !== Math.floor(inner)) return null; // Result must be divisible by quantity
    // Start from an upper bound for quant and decrement until we find a match or reach 0
    let maxEstimate = Math.ceil(inner / m) + 10; // Margin
    let maxQuant = null;
    let minQuant = null;
    for (let quant = maxEstimate; quant > 0; quant--) {
        let computed = getCostWithMultipliers(quant, bonus, offset, quantity);
        if (computed === result) {
            if (maxQuant === null) {
                maxQuant = quant;
            }
            minQuant = quant;
        } else if (minQuant !== null) {
            break;
        }
    }
    if (minQuant === null) return null;
    return [minQuant, maxQuant];
}

function findQuantTimeR(time, quantity = 1) {
    time = parseInt(time);
    quantity = parseInt(quantity);
    const speed = Math.max(parseInt(CurrentTradeSpeed), 1);
    const m = 100 / speed;
    if (speed === 0 || quantity === 0) return null; // Avoid invalid cases
    const inner = time / quantity;
    let maxEstimate = Math.ceil(inner / m) + 10; // Margin
    let maxQuant = null;
    let minQuant = null;
    for (let quant = maxEstimate; quant > 0; quant--) {
        const computed = getTimeWithMultipliers(quant, quantity);
        if (computed === time) {
            if (maxQuant === null) {
                maxQuant = quant;
            }
            minQuant = quant;
        } else if (minQuant !== null) {
            break;
        }
    }
    if (minQuant === null) return null;
    return [minQuant, maxQuant];
}
function getOriginal(reward, cost1, cost2, time) {
    console.log(findBaseQuant(reward, CurrentTradePayout), findBaseQuantCost(cost1, CurrentTradeCosts), findBaseQuantCost(cost2, CurrentTradeCosts), findQuantTime(time));
}
function getOriginalR(reward, cost1, cost2, time) {
    console.log(findBaseQuantR(reward, CurrentTradePayout), findBaseQuantCostR(cost1, CurrentTradeCosts), findBaseQuantCostR(cost2, CurrentTradeCosts), findQuantTimeR(time));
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
var KM_EVENTS_DATA_URL = 'scripties/wikiData/events.json.gz?v=2';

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
    if (window.KmEventPayouts && window.KmEventPayouts.length) {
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

function buildTpEventFillRow() {
    if (document.getElementById('tpEventFillRow')) return;
    var table = document.getElementById('eventsTable');
    if (!table) return;
    var row = document.createElement('div');
    row.id = 'tpEventFillRow';
    row.className = 'row g-1 mb-2';
    row.innerHTML = '<div class="col-12">Fill payout table from a game event:</div>'
        + '<div class="col-7"><input type="search" id="tpEventSearch" class="form-control form-control-sm" placeholder="Search game events..."></div>'
        + '<div class="col-5"><select id="tpEventType" class="form-select form-select-sm"><option value="">All Types</option></select></div>'
        + '<div class="col-7"><select id="tpEventSelect" class="form-select form-select-sm"><option value="">Loading events…</option></select></div>'
        + '<div class="col-5"><select id="tpEventBandSelect" class="form-select form-select-sm" disabled><option value="">Band…</option></select></div>'
        + '<div class="col-12"><input type="search" id="tpEventsSearch" class="form-control form-control-sm" placeholder="Search your events by name or description..."></div>';
    table.parentNode.insertBefore(row, table);
    document.getElementById('tpEventSelect').addEventListener('change', populateTpBandSelector);
    document.getElementById('tpEventBandSelect').addEventListener('change', fillTpEventPayout);
    document.getElementById('tpEventSearch').addEventListener('input', function () {
        tpEventSearchText = this.value.toLowerCase();
        populateTpEventSelectors();
    });
    document.getElementById('tpEventType').addEventListener('change', function () {
        tpEventTypeFilter = this.value;
        populateTpEventSelectors();
    });
    document.getElementById('tpEventsSearch').addEventListener('input', function () {
        tpEventsSearchText = this.value.toLowerCase();
        updateEventsDatatable(eventsTable);
    });
    loadKmEventPayouts();
}

// Picker search + classification filter (v1.213). The classification is
// the game data's own event `type` (the ev family's type field, carried
// into the dataset by gen-wiki-events.mjs) — only the types actually
// present among the TP-representable events are offered. Filtered-out
// events keep their dataset index as the option value, so band lookup
// and filling are unaffected by filtering.
var tpEventSearchText = '';
var tpEventTypeFilter = '';
var TP_EVENT_TYPE_LABELS = {
    'solo': 'Solo', 'solo-leaderboard': 'Solo Leaderboard',
    'alliance': 'Alliance', 'alliance-leaderboard': 'Alliance Leaderboard',
    'battle-pass': 'Battle Pass', 'realm-leaderboard': 'Realm Leaderboard',
    'realm-milestone': 'Realm Milestone'
};
function populateTpEventSelectors() {
    var sel = document.getElementById('tpEventSelect');
    if (!sel) return;
    if (kmEventPayoutState.failed) {
        sel.innerHTML = '<option value="">Event data unavailable</option>';
        sel.disabled = true;
        return;
    }
    var data = window.KmEventPayouts || [];
    var typeSel = document.getElementById('tpEventType');
    if (typeSel && typeSel.options.length <= 1 && data.length) {
        var types = [...new Set(data.map(e => e.ty).filter(Boolean))].sort();
        typeSel.innerHTML = '<option value="">All Types</option>' + types.map(t =>
            `<option value="${t}">${TP_EVENT_TYPE_LABELS[t] || t}</option>`).join('');
        typeSel.value = tpEventTypeFilter;
    }
    var prev = sel.value;
    sel.innerHTML = '<option value="">Choose an event…</option>' + data.map((e, i) => [e, i])
        .filter(([e]) => (!tpEventTypeFilter || e.ty === tpEventTypeFilter)
            && (!tpEventSearchText || e.n.toLowerCase().includes(tpEventSearchText)))
        .map(([e, i]) => `<option value="${i}">${e.n}</option>`).join('');
    if (prev !== '' && [...sel.options].some(o => o.value === prev)) sel.value = prev;
    sel.disabled = false;
    populateTpBandSelector();
}

function populateTpBandSelector() {
    var eventSel = document.getElementById('tpEventSelect');
    var bandSel = document.getElementById('tpEventBandSelect');
    if (!eventSel || !bandSel) return;
    var data = window.KmEventPayouts || [];
    var entry = data[parseInt(eventSel.value)];
    if (!entry) {
        bandSel.innerHTML = '<option value="">Band…</option>';
        bandSel.disabled = true;
        return;
    }
    bandSel.innerHTML = '<option value="">Choose a level band…</option>' + entry.bands.map((b, i) =>
        `<option value="${i}">${b.l}</option>`).join('');
    bandSel.disabled = false;
    if (entry.bands.length === 1) {
        bandSel.value = '0';
        fillTpEventPayout();
    }
}

function fillTpEventPayout() {
    var eventSel = document.getElementById('tpEventSelect');
    var bandSel = document.getElementById('tpEventBandSelect');
    if (!eventSel || !bandSel || bandSel.value === '') return;
    var entry = (window.KmEventPayouts || [])[parseInt(eventSel.value)];
    var band = entry && entry.bands[parseInt(bandSel.value)];
    if (!entry || !band) return;
    var existing = Events.find(e => e.Name === entry.n);
    if (existing) {
        // Rebuild Rewards through the Event constructor so every resource
        // not in the dataset map is zeroed, exactly like a manual save.
        existing.Rewards = new Event(entry.n, band.r, existing.Description).Rewards;
        existing.isActive = true;
    } else {
        Events.push(new Event(entry.n, band.r, 'Game event · ' + band.l));
    }
    saveEventsState();
    updateTradeDatatables();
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