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

function initializeTradingScreen() {
    var noblePreview = document.getElementById('tradingPostNoblePreview');

    noblePreview.innerHTML = '';

    var merchantExists = false;
    for (noble in Nobles) {
        noble = Nobles[noble]
        if (noble.Role === Roles.Merchant) {
            merchantExists = true;
            let merchHolder = document.createElement('div');
            merchHolder.classList = "col-12 col-md-6 merchTrader px-1";
            if (SelectedNoble === null) {
                SelectedNoble = noble;
            }
            if (SelectedNoble === noble) {
                merchHolder.classList.add('merchSelected');
            }

            let thisNoble = noble.copy();
            thisNoble.DrawNoble(merchHolder, true);
            merchHolder.onclick = (e) => {
                // Remove 'selected' class from all other merchHolders
                document.querySelectorAll('.merchTrader.merchSelected').forEach(el => el.classList.remove('merchSelected'));
                // Add 'selected' class to the clicked element
                merchHolder.classList.add('merchSelected');
                $("#showAllMerchants").show()
                document.querySelectorAll('.merchTrader:not(.merchSelected)').forEach(el => el.classList.add('d-none'));
                SelectedNoble = thisNoble;
                resetLayout();
                updateTotalPayoutsDisplay();
                updatePayout();
                updateTradeDatatables();
            };
            noblePreview.appendChild(merchHolder);
        }
    }
    if (!merchantExists) {
        alert("You have no merchant nobles yet, go create one first!")
    }

    createEvents();
    loadEventsState();
    buildTpEventFillRow();

    for (key in AvailableTrades) {
        Trades[key] = new Trade(key, AvailableTrades[key].Cost, AvailableTrades[key].Payout, AvailableTrades[key].Description, AvailableTrades[key].Icon, AvailableTrades[key].PayoutPrimary, 1, AvailableTrades[key].Type ?? "");
    }
    resetLayout();
    updateTotalPayoutsDisplay();
    updatePayout();
    Trades['Common Emerald Trade Down'].selectThisTrade();
    updateTradeDatatables();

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



    document.querySelectorAll('.merchTrader:not(.merchSelected)').forEach(el => el.classList.add('d-none'));
    var button = document.getElementById("showAllMerchants");
    button.onclick = () => {
        $("#showAllMerchants").hide();
        document.querySelectorAll('.merchTrader:not(.merchSelected)').forEach(el => el.classList.remove('d-none'));
    };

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

function updateTotalPayoutsDisplay() {
    const nobleName = SelectedNoble?.Name ?? "default";   // or any fallback key you want
    const data = NoblePayouts[nobleName] ?? {};           // fallback to empty object

    document.getElementById('additionalCostEfficiency').value = data.cost ?? "0";
    document.getElementById('additionalPayout').value = data.payout ?? "0";
    document.getElementById('additionalTradingSpeed').value = data.speed ?? "0";
    document.getElementById('additionalXP').value = data.xp ?? "0";
}

function loadTradingState() {
    document.getElementById('additionalPayout').value = localStorage['CurrentTradePayout'] ?? CurrentTradePayout;
    document.getElementById('additionalCostEfficiency').value = localStorage['CurrentTradeCosts'] ?? CurrentTradeCosts;
    document.getElementById('additionalXP').value = localStorage['CurrentXPBonus'] ?? CurrentXPBonus;
    document.getElementById('additionalTradingSpeed').value = localStorage['CurrentTradeSpeed'] ?? CurrentTradeSpeed;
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
var NoblePayouts = {
    "nameofsomemerch": {
        payout: 100,
        cost: 100,
        speed: 100,
    }
}
function updatePayout(refresh = true) {
    if (!SelectedNoble) return;
    var thisNoblesStats = NoblePayouts[SelectedNoble.Name];
    if (!thisNoblesStats) {
        NoblePayouts[SelectedNoble.Name] = {
            payout: SelectedNoble.GetStatTotal("Trade Payout"),
            cost: SelectedNoble.GetStatTotal("Trading Costs"),
            speed: SelectedNoble.GetStatTotal("Trading Speed"),
            xp: 0
        }
        thisNoblesStats = NoblePayouts[SelectedNoble.Name];
        updateTotalPayoutsDisplay();
    } else {
        thisNoblesStats.cost = document.getElementById('additionalCostEfficiency').value;
        thisNoblesStats.payout = document.getElementById('additionalPayout').value;
        thisNoblesStats.speed = document.getElementById('additionalTradingSpeed').value;
        thisNoblesStats.xp = document.getElementById('additionalXP').value;
    }
    CurrentTradePayout = parseInt(thisNoblesStats.payout) + 100;
    CurrentTradeCosts = parseInt(thisNoblesStats.cost) + 100;
    CurrentTradeSpeed = parseInt(thisNoblesStats.speed) + 100;
    CurrentXPBonus = parseInt(thisNoblesStats.xp) + 100;

    if (refresh) refreshTradeCards();
    saveTradingState();
    if (isTuningActive) showOptimizeInputs(true);
}

function drawTradeCards(parent) {
    parent.innerHTML = '';
    const temp = document.createElement('div');
    for (key in Trades) {
        if (CurrentTradeFilter != null && CurrentTradeFilter != "") {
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
            stringSoFar += col12this(GetStringOrResource(key) + key + ": " + getTradeRewardsWithMultipliers(Rewards[key], 100, 0, Quantity));
            continue;
        }
        if (key == "Noble XP") {
            stringSoFar += col12this(GetStringOrResource(key) + key + ": " + getTradeRewardsWithMultipliers(Rewards[key], CurrentXPBonus, 0, Quantity));
            continue;
        }
        stringSoFar += col12this(GetStringOrResource(key) + key + ": " + getTradeRewardsWithMultipliers(Rewards[key], CurrentTradePayout, -CurrentTradePayoutOffset, Quantity));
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
        var content = GetStringOrResource(key) + key + ": " + required;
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
    return Math.ceil(parseFloat((parseInt(quant) * (parseInt(bonus) + parseInt(offset)) / 100))) * quantity;
}
function getCostWithMultipliers(quant, bonus, offset = 0, quantity = 1) {
    return Math.ceil(parseFloat(parseInt(quant) * (100 / (parseInt(offset) + parseInt(bonus))))) * quantity;
}
function getTimeWithMultipliers(quant, quantity = 1) {
    return Math.round(parseFloat((parseInt(quant) * (100 / Math.max(parseInt(CurrentTradeSpeed), 1)) * quantity)));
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
    constructor(name, cost, rewards, description, icon, payoutPrimary, quantity = 1, type = "") {
        this.Name = name;
        this.Cost = cost;
        this.Rewards = rewards;
        this.Description = description;
        this.Icon = icon;
        this.RewardPrimary = payoutPrimary;
        this.Quantity = quantity;
        this.Type = type;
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
            Type: this.Type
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
            tradeData.Type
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
    createTradeTableHeader('eventHead', ["Active", "Name", "Payout Table", "Edit"]);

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
function updateEventsDatatable(dataTable) {
    dataTable.clear();  // Modern clear (removes data, keeps table)
    if (Events == null || Events.length === 0) {
        dataTable.row.add(['No events available', '', '', '']).draw();
        return;
    }

    for (var i = 0; i < Events.length; i++) {
        var event = Events[i];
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
        rowData.push(`<button class="btn btn-sm btn-outline-primary" onclick="editEvent(${i})">Edit</button>`);
        dataTable.row.add(rowData);  // Modern: Add single row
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
function GetResourceIconHTML(path, resourceTooltip) {
    return '<img class="resourceIcon" title="' + resourceTooltip + '" src="' + BaseUrl('assets/' + path) + '"> ';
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
    "- Mysterious Ore": "Impure Pure Purification"
};
var AvailableTrades = {
    'Common Emerald Trade Down': {
        Description: "Trade Down Common Emerald into Common Ruby",
        Cost: {
            "Common Emerald": 15,
            Time: 600,
        },
        Icon: "https://i.imgur.com/e54BK8u.png",
        Payout: {
            'Noble XP': 453,
            'Common Ruby': 23,
            'Barter Merit': 4,
        },
        PayoutPrimary: 'Common Ruby'
    },
    'Uncommon Emerald Trade Down': {
        Description: "Trade Down Uncommon Emerald into Uncommon Ruby",
        Cost: {
            "Uncommon Emerald": 10,
            Time: 900,
        },
        Icon: "https://i.imgur.com/Fsj6f5k.png",
        Payout: {
            'Noble XP': 6000,
            'Uncommon Ruby': 15,
            'Barter Merit': 53,
        },
        PayoutPrimary: 'Uncommon Ruby'
    },
    'Common Sapphire Trade Down': {
        Description: "Trade Down Common Sapphire into Common Emerald",
        Cost: {
            "Common Sapphire": 30,
            Time: 600,
        },
        Icon: "https://i.imgur.com/qbJojl9.png",
        Payout: {
            'Noble XP': 2100,
            'Common Emerald': 40,
            'Barter Merit': 11,
        },
        PayoutPrimary: 'Common Emerald'
    },
    'Uncommon Sapphire Trade Down': {
        Description: "Trade Down Uncommon Sapphire into Uncommon Emerald",
        Cost: {
            "Uncommon Sapphire": 10,
            Time: 900,
        },
        Icon: "https://i.imgur.com/uHo98IQ.png",
        Payout: {
            'Noble XP': 8000,
            'Uncommon Emerald': 14,
            'Barter Merit': 70,
        },
        PayoutPrimary: 'Uncommon Emerald'
    },
    'Large Low-Grade Purification': {
        Description: "Trade impure low-grade Mysterious Ore for pure low-grade Myserious Ore.",
        Cost: {
            "Mysterious Ore (Low-Grade, Impure)": 1000,
            Time: 3600,
        },
        Icon: "https://i.imgur.com/kny8asn.png",
        Payout: {
            'Noble XP': 4000,
            'Mysterious Ore (Low-Grade, Pure)': 500,
            'Barter Merit': 40,
        },
        PayoutPrimary: 'Mysterious Ore (Low-Grade, Pure)',
        Type: "Wandering"
    },
    'Large Mid-Grade Purification': {
        Description: "Trade impure mid-grade Mysterious Ore for pure mid-grade Myserious Ore.",
        Cost: {
            "Mysterious Ore (Mid-Grade, Impure)": 1000,
            Time: 3600,
        },
        Icon: "https://i.imgur.com/kny8asn.png",
        Payout: {
            'Noble XP': 4000,
            'Mysterious Ore (Mid-Grade, Pure)': 500,
            'Barter Merit': 40,
        },
        PayoutPrimary: 'Mysterious Ore (Mid-Grade, Pure)',
        Type: "Wandering"
    },
    'Large High-Grade Purification': {
        Description: "Trade impure high-grade Mysterious Ore for pure high-grade Myserious Ore.",
        Cost: {
            "Mysterious Ore (High-Grade, Impure)": 1000,
            Time: 3600,
        },
        Icon: "https://i.imgur.com/kny8asn.png",
        Payout: {
            'Noble XP': 4000,
            'Mysterious Ore (High-Grade, Pure)': 500,
            'Barter Merit': 40,
        },
        PayoutPrimary: 'Mysterious Ore (High-Grade, Pure)',
        Type: "Wandering"
    },
    'Large Impure Mid-Grade Trade': {
        Description: "Trade impure low-grade Mysterious Ore for impure mid-grade Mysterious Ore.",
        Cost: {
            "Mysterious Ore (Low-Grade, Impure)": 1000,
            Time: 3600,
        },
        Icon: "https://i.imgur.com/8Dxcejn.png",
        Payout: {
            'Noble XP': 4000,
            'Mysterious Ore (Mid-Grade, Impure)': 500,
            'Barter Merit': 40,
        },
        PayoutPrimary: 'Mysterious Ore (Mid-Grade, Impure)',
        Type: "Wandering"
    },
    'Large Pure Mid-Grade Trade': {
        Description: "Trade pure low-grade Mysterious Ore for pure mid-grade Mysterious Ore.",
        Cost: {
            "Mysterious Ore (Low-Grade, Pure)": 1000,
            Time: 3600,
        },
        Icon: "https://i.imgur.com/kny8asn.png",
        Payout: {
            'Noble XP': 4000,
            'Mysterious Ore (Mid-Grade, Pure)': 500,
            'Barter Merit': 40,
        },
        PayoutPrimary: 'Mysterious Ore (Mid-Grade, Pure)',
        Type: "Wandering"
    },
    'Large Impure High-Grade Trade': {
        Description: "Trade impure mid-grade Mysterious Ore for impure high-grade Mysterious Ore.",
        Cost: {
            "Mysterious Ore (Mid-Grade, Impure)": 1000,
            Time: 3600,
        },
        Icon: "https://i.imgur.com/8Dxcejn.png",
        Payout: {
            'Noble XP': 4000,
            'Mysterious Ore (High-Grade, Impure)': 500,
            'Barter Merit': 40,
        },
        PayoutPrimary: 'Mysterious Ore (High-Grade, Impure)',
        Type: "Wandering"
    },
    'Large Pure High-Grade Trade': {
        Description: "Trade pure mid-grade Mysterious Ore for pure high-grade Mysterious Ore.",
        Cost: {
            "Mysterious Ore (Mid-Grade, Pure)": 1000,
            Time: 3600,
        },
        Icon: "https://i.imgur.com/kny8asn.png",
        Payout: {
            'Noble XP': 4000,
            'Mysterious Ore (High-Grade, Pure)': 500,
            'Barter Merit': 40,
        },
        PayoutPrimary: 'Mysterious Ore (High-Grade, Pure)',
        Type: "Wandering"
    },
    'Large Rare Sapphire Trade': {
        Description: "Convert Uncommon Sapphire to Rare Sapphire",
        Cost: {
            "Uncommon Sapphire": 897,
            "Barter Merit": 11950,
            Time: 3601,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Rare Sapphire"]),
        Payout: {
            'Rare Sapphire': 29,
        },
        PayoutPrimary: 'Rare Sapphire',
        Type: "Wandering"
    },
    'Medium Rare Sapphire Trade': {
        Description: "Convert Uncommon Sapphire to Rare Sapphire",
        Cost: {
            "Uncommon Sapphire": 600,
            "Barter Merit": 8075,
            Time: 1800,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Rare Sapphire"]),
        Payout: {
            'Rare Sapphire': 18,
        },
        PayoutPrimary: 'Rare Sapphire',
        Type: "Wandering"
    },
    'Small Rare Sapphire Trade': {
        Description: "Convert Uncommon Sapphire to Rare Sapphire",
        Cost: {
            "Uncommon Sapphire": 400,
            "Barter Merit": 5168,
            Time: 900,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Rare Sapphire"]),
        Payout: {
            'Rare Sapphire': 11,
        },
        PayoutPrimary: 'Rare Sapphire',
        Type: "Wandering"
    },
    'Large Rare Emerald Trade': {
        Description: "Convert Uncommon Emerald to Rare Emerald",
        Cost: {
            "Uncommon Emerald": 2249,
            "Barter Merit": 22607,
            Time: 3601,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Rare Emerald"]),
        Payout: {
            'Rare Emerald': 39,
        },
        PayoutPrimary: 'Rare Emerald',
        Type: "Wandering"
    },
    'Medium Rare Emerald Trade': {
        Description: "Convert Uncommon Emerald to Rare Emerald",
        Cost: {
            "Uncommon Emerald": 1500,
            "Barter Merit": 14855,
            Time: 1800,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Rare Emerald"]),
        Payout: {
            'Rare Emerald': 20,
        },
        PayoutPrimary: 'Rare Emerald',
        Type: "Wandering"
    },
    'Small Rare Emerald Trade': {
        Description: "Convert Uncommon Emerald to Rare Emerald",
        Cost: {
            "Uncommon Emerald": 1000,
            "Barter Merit": 10010,
            Time: 900,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Rare Emerald"]),
        Payout: {
            'Rare Emerald': 11,
        },
        PayoutPrimary: 'Rare Emerald',
        Type: "Wandering"
    },
    'Large Rare Ruby Trade': {
        Description: "Convert Uncommon Ruby to Rare Ruby",
        Cost: {
            "Uncommon Ruby": 2955,
            "Barter Merit": 19700,
            Time: 3601,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Rare Ruby"]),
        Payout: {
            'Rare Ruby': 29,
        },
        PayoutPrimary: 'Rare Ruby',
        Type: "Wandering"
    },
    'Medium Rare Ruby Trade': {
        Description: "Convert Uncommon Ruby to Rare Ruby",
        Cost: {
            "Uncommon Ruby": 1979,
            "Barter Merit": 13240,
            Time: 1800,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Rare Ruby"]),
        Payout: {
            'Rare Ruby': 18,
        },
        PayoutPrimary: 'Rare Ruby',
        Type: "Wandering"
    },
    'Small Rare Ruby Trade': {
        Description: "Convert Uncommon Ruby to Rare Ruby",
        Cost: {
            "Uncommon Ruby": 1312,
            "Barter Merit": 8720,
            Time: 900,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Rare Ruby"]),
        Payout: {
            'Rare Ruby': 11,
        },
        PayoutPrimary: 'Rare Ruby',
        Type: "Wandering"
    },
    'Large Rare Steel Trade': {
        Description: "Convert Uncommon Steel to Rare Steel",
        Cost: {
            "Uncommon Steel": 767,
            "Barter Merit": 11950,
            Time: 3601,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Rare Steel"]),
        Payout: {
            'Rare Steel': 28,
        },
        PayoutPrimary: 'Rare Steel',
        Type: "Wandering"
    },
    'Medium Rare Steel Trade': {
        Description: "Convert Uncommon Steel to Rare Steel",
        Cost: {
            "Uncommon Steel": 470,
            "Barter Merit": 8075,
            Time: 1800,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Rare Steel"]),
        Payout: {
            'Rare Steel': 17,
        },
        PayoutPrimary: 'Rare Steel',
        Type: "Wandering"
    },
    'Small Rare Steel Trade': {
        Description: "Convert Uncommon Steel to Rare Steel",
        Cost: {
            "Uncommon Steel": 285,
            "Barter Merit": 5165,
            Time: 900,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Rare Steel"]),
        Payout: {
            'Rare Steel': 10,
        },
        PayoutPrimary: 'Rare Steel',
        Type: "Wandering"
    },
    'Large Rare Iron Trade': {
        Description: "Convert Uncommon Iron to Rare Iron",
        Cost: {
            "Uncommon Iron": 9690,
            "Barter Merit": 22608,
            Time: 3601,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Rare Iron"]),
        Payout: {
            'Rare Iron': 38,
        },
        PayoutPrimary: 'Rare Iron',
        Type: "Wandering"
    },
    'Medium Rare Iron Trade': {
        Description: "Convert Uncommon Iron to Rare Iron",
        Cost: {
            "Uncommon Iron": 5165,
            "Barter Merit": 14855,
            Time: 1800,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Rare Iron"]),
        Payout: {
            'Rare Iron': 19,
        },
        PayoutPrimary: 'Rare Iron',
        Type: "Wandering"
    },
    'Small Rare Iron Trade': {
        Description: "Convert Uncommon Iron to Rare Iron",
        Cost: {
            "Uncommon Iron": 2614,
            "Barter Merit": 10010,
            Time: 900,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Rare Iron"]),
        Payout: {
            'Rare Iron': 10,
        },
        PayoutPrimary: 'Rare Iron',
        Type: "Wandering"
    },
    'Large Rare Bronze Trade': {
        Description: "Convert Uncommon Bronze to Rare Bronze",
        Cost: {
            "Uncommon Bronze": 1722,
            "Barter Merit": 19700,
            Time: 3601,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Rare Bronze"]),
        Payout: {
            'Rare Bronze': 28,
        },
        PayoutPrimary: 'Rare Bronze',
        Type: "Wandering"
    },
    'Medium Rare Bronze Trade': {
        Description: "Convert Uncommon Bronze to Rare Bronze",
        Cost: {
            "Uncommon Bronze": 1057,
            "Barter Merit": 13240,
            Time: 1800,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Rare Bronze"]),
        Payout: {
            'Rare Bronze': 17,
        },
        PayoutPrimary: 'Rare Bronze',
        Type: "Wandering"
    },
    'Small Rare Bronze Trade': {
        Description: "Convert Uncommon Bronze to Rare Bronze",
        Cost: {
            "Uncommon Bronze": 650,
            "Barter Merit": 8720,
            Time: 900,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Rare Bronze"]),
        Payout: {
            'Rare Bronze': 10,
        },
        PayoutPrimary: 'Rare Bronze',
        Type: "Wandering"
    },
    'Large Rare Mercury Trade': {
        Description: "Convert Uncommon Mercury to Rare Mercury",
        Cost: {
            "Uncommon Mercury": 767,
            "Barter Merit": 11950,
            Time: 3601,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Rare Mercury"]),
        Payout: {
            'Rare Mercury': 29,
        },
        PayoutPrimary: 'Rare Mercury',
        Type: "Wandering"
    },
    'Medium Rare Mercury Trade': {
        Description: "Convert Uncommon Mercury to Rare Mercury",
        Cost: {
            "Uncommon Mercury": 470,
            "Barter Merit": 8075,
            Time: 1800,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Rare Mercury"]),
        Payout: {
            'Rare Mercury': 18,
        },
        PayoutPrimary: 'Rare Mercury',
        Type: "Wandering"
    },
    'Small Rare Mercury Trade': {
        Description: "Convert Uncommon Mercury to Rare Mercury",
        Cost: {
            "Uncommon Mercury": 287,
            "Barter Merit": 5165,
            Time: 900,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Rare Mercury"]),
        Payout: {
            'Rare Mercury': 11,
        },
        PayoutPrimary: 'Rare Mercury',
        Type: "Wandering"
    },
    'Large Rare Sulphur Trade': {
        Description: "Convert Uncommon Sulphur to Rare Sulphur",
        Cost: {
            "Uncommon Sulphur": 9690,
            "Barter Merit": 22608,
            Time: 3601,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Rare Sulphur"]),
        Payout: {
            'Rare Sulphur': 39,
        },
        PayoutPrimary: 'Rare Sulphur',
        Type: "Wandering"
    },
    'Medium Rare Sulphur Trade': {
        Description: "Convert Uncommon Sulphur to Rare Sulphur",
        Cost: {
            "Uncommon Sulphur": 5165,
            "Barter Merit": 14855,
            Time: 1800,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Rare Sulphur"]),
        Payout: {
            'Rare Sulphur': 20,
        },
        PayoutPrimary: 'Rare Sulphur',
        Type: "Wandering"
    },
    'Small Rare Sulphur Trade': {
        Description: "Convert Uncommon Sulphur to Rare Sulphur",
        Cost: {
            "Uncommon Sulphur": 2615,
            "Barter Merit": 10010,
            Time: 900,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Rare Sulphur"]),
        Payout: {
            'Rare Sulphur': 11,
        },
        PayoutPrimary: 'Rare Sulphur',
        Type: "Wandering"
    },
    'Large Rare Salt Trade': {
        Description: "Convert Uncommon Salt to Rare Salt",
        Cost: {
            "Uncommon Salt": 1722,
            "Barter Merit": 19700,
            Time: 3601,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Rare Salt"]),
        Payout: {
            'Rare Salt': 29,
        },
        PayoutPrimary: 'Rare Salt',
        Type: "Wandering"
    },
    'Medium Rare Salt Trade': {
        Description: "Convert Uncommon Salt to Rare Salt",
        Cost: {
            "Uncommon Salt": 1058,
            "Barter Merit": 13240,
            Time: 1800,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Rare Salt"]),
        Payout: {
            'Rare Salt': 18,
        },
        PayoutPrimary: 'Rare Salt',
        Type: "Wandering"
    },
    'Small Rare Salt Trade': {
        Description: "Convert Uncommon Salt to Rare Salt",
        Cost: {
            "Uncommon Salt": 650,
            "Barter Merit": 8720,
            Time: 900,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Rare Salt"]),
        Payout: {
            'Rare Salt': 11,
        },
        PayoutPrimary: 'Rare Salt',
        Type: "Wandering"
    },
    'Large Uncommon Bronze Trade': {
        Description: "Convert Uncommon Bronze to Uncommon Bronze",
        Cost: {
            "Common Bronze": 1755,
            "Barter Merit": 1000,
            Time: 3601,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Common Bronze"]),
        Payout: {
            'Uncommon Bronze': 44,
        },
        PayoutPrimary: 'Uncommon Bronze',
        Type: "Wandering"
    },
    'Medium Uncommon Bronze Trade': {
        Description: "Convert Uncommon Bronze to Uncommon Bronze",
        Cost: {
            "Common Bronze": 765,
            "Barter Merit": 500,
            Time: 1800,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Common Bronze"]),
        Payout: {
            'Uncommon Bronze': 19,
        },
        PayoutPrimary: 'Uncommon Bronze',
        Type: "Wandering"
    },
    'Small Uncommon Bronze Trade': {
        Description: "Convert Uncommon Bronze to Uncommon Bronze",
        Cost: {
            "Common Bronze": 433,
            "Barter Merit": 311,
            Time: 900,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Common Bronze"]),
        Payout: {
            'Uncommon Bronze': 10,
        },
        PayoutPrimary: 'Uncommon Bronze',
        Type: "Wandering"
    },
    'Large Uncommon Iron Trade': {
        Description: "Convert Uncommon Iron to Uncommon Iron",
        Cost: {
            "Common Iron": 14858,
            "Barter Merit": 1450,
            Time: 3601,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Common Iron"]),
        Payout: {
            'Uncommon Iron': 100,
        },
        PayoutPrimary: 'Uncommon Iron',
        Type: "Wandering"
    },
    'Medium Uncommon Iron Trade': {
        Description: "Convert Uncommon Iron to Uncommon Iron",
        Cost: {
            "Common Iron": 4845,
            "Barter Merit": 725,
            Time: 1800,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Common Iron"]),
        Payout: {
            'Uncommon Iron': 32,
        },
        PayoutPrimary: 'Uncommon Iron',
        Type: "Wandering"
    },
    'Small Uncommon Iron Trade': {
        Description: "Convert Uncommon Iron to Uncommon Iron",
        Cost: {
            "Common Iron": 1550,
            "Barter Merit": 364,
            Time: 900,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Common Iron"]),
        Payout: {
            'Uncommon Iron': 10,
        },
        PayoutPrimary: 'Uncommon Iron',
        Type: "Wandering"
    },
    'Large Uncommon Steel Trade': {
        Description: "Convert Uncommon Steel to Uncommon Steel",
        Cost: {
            "Common Steel": 1010,
            "Barter Merit": 1500,
            Time: 3601,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Common Steel"]),
        Payout: {
            'Uncommon Steel': 56,
        },
        PayoutPrimary: 'Uncommon Steel',
        Type: "Wandering"
    },
    'Medium Uncommon Steel Trade': {
        Description: "Convert Uncommon Steel to Uncommon Steel",
        Cost: {
            "Common Steel": 435,
            "Barter Merit": 750,
            Time: 1800,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Common Steel"]),
        Payout: {
            'Uncommon Steel': 24,
        },
        PayoutPrimary: 'Uncommon Steel',
        Type: "Wandering"
    },
    'Small Uncommon Steel Trade': {
        Description: "Convert Uncommon Steel to Uncommon Steel",
        Cost: {
            "Common Steel": 190,
            "Barter Merit": 375,
            Time: 900,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Common Steel"]),
        Payout: {
            'Uncommon Steel': 10,
        },
        PayoutPrimary: 'Uncommon Steel',
        Type: "Wandering"
    },
    'Large Uncommon Sapphire Trade': {
        Description: "Convert Uncommon Sapphire to Uncommon Sapphire",
        Cost: {
            "Common Sapphire": 2250,
            "Barter Merit": 1500,
            Time: 3601,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Common Sapphire"]),
        Payout: {
            'Uncommon Sapphire': 105,
        },
        PayoutPrimary: 'Uncommon Sapphire',
        Type: "Wandering"
    },
    'Medium Uncommon Sapphire Trade': {
        Description: "Convert Uncommon Sapphire to Uncommon Sapphire",
        Cost: {
            "Common Sapphire": 1125,
            "Barter Merit": 750,
            Time: 1800,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Common Sapphire"]),
        Payout: {
            'Uncommon Sapphire': 53,
        },
        PayoutPrimary: 'Uncommon Sapphire',
        Type: "Wandering"
    },
    'Small Uncommon Sapphire Trade': {
        Description: "Convert Uncommon Sapphire to Uncommon Sapphire",
        Cost: {
            "Common Sapphire": 190,
            "Barter Merit": 375,
            Time: 900,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Common Sapphire"]),
        Payout: {
            'Uncommon Sapphire': 10,
        },
        PayoutPrimary: 'Uncommon Sapphire',
        Type: "Wandering"
    },
    'Large Uncommon Emerald Trade': {
        Description: "Convert Uncommon Emerald to Uncommon Emerald",
        Cost: {
            "Common Emerald": 2900,
            "Barter Merit": 1450,
            Time: 3601,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Common Emerald"]),
        Payout: {
            'Uncommon Emerald': 136,
        },
        PayoutPrimary: 'Uncommon Emerald',
        Type: "Wandering"
    },
    'Medium Uncommon Emerald Trade': {
        Description: "Convert Uncommon Emerald to Uncommon Emerald",
        Cost: {
            "Common Emerald": 1450,
            "Barter Merit": 725,
            Time: 1800,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Common Emerald"]),
        Payout: {
            'Uncommon Emerald': 68,
        },
        PayoutPrimary: 'Uncommon Emerald',
        Type: "Wandering"
    },
    'Small Uncommon Emerald Trade': {
        Description: "Convert Uncommon Emerald to Uncommon Emerald",
        Cost: {
            "Common Emerald": 725,
            "Barter Merit": 363,
            Time: 900,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Common Emerald"]),
        Payout: {
            'Uncommon Emerald': 34,
        },
        PayoutPrimary: 'Uncommon Emerald',
        Type: "Wandering"
    },
    'Large Uncommon Ruby Trade': {
        Description: "Convert Uncommon Ruby to Uncommon Ruby",
        Cost: {
            "Common Ruby": 3000,
            "Barter Merit": 1000,
            Time: 3601,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Common Ruby"]),
        Payout: {
            'Uncommon Ruby': 140,
        },
        PayoutPrimary: 'Uncommon Ruby',
        Type: "Wandering"
    },
    'Medium Uncommon Ruby Trade': {
        Description: "Convert Uncommon Ruby to Uncommon Ruby",
        Cost: {
            "Common Ruby": 1500,
            "Barter Merit": 500,
            Time: 1800,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Common Ruby"]),
        Payout: {
            'Uncommon Ruby': 80,
        },
        PayoutPrimary: 'Uncommon Ruby',
        Type: "Wandering"
    },
    'Small Uncommon Ruby Trade': {
        Description: "Convert Uncommon Ruby to Uncommon Ruby",
        Cost: {
            "Common Ruby": 938,
            "Barter Merit": 312,
            Time: 900,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Common Ruby"]),
        Payout: {
            'Uncommon Ruby': 44,
        },
        PayoutPrimary: 'Uncommon Ruby',
        Type: "Wandering"
    },
    'Large Uncommon Mercury Trade': {
        Description: "Convert Uncommon Mercury to Uncommon Mercury",
        Cost: {
            "Common Mercury": 1010,
            "Barter Merit": 1500,
            Time: 3601,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Common Mercury"]),
        Payout: {
            'Uncommon Mercury': 57,
        },
        PayoutPrimary: 'Uncommon Mercury',
        Type: "Wandering"
    },
    'Medium Uncommon Mercury Trade': {
        Description: "Convert Uncommon Mercury to Uncommon Mercury",
        Cost: {
            "Common Mercury": 435,
            "Barter Merit": 750,
            Time: 1800,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Common Mercury"]),
        Payout: {
            'Uncommon Mercury': 25,
        },
        PayoutPrimary: 'Uncommon Mercury',
        Type: "Wandering"
    },
    'Small Uncommon Mercury Trade': {
        Description: "Convert Uncommon Mercury to Uncommon Mercury",
        Cost: {
            "Common Mercury": 190,
            "Barter Merit": 375,
            Time: 900,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Common Mercury"]),
        Payout: {
            'Uncommon Mercury': 11,
        },
        PayoutPrimary: 'Uncommon Mercury',
        Type: "Wandering"
    },
    'Large Uncommon Sulphur Trade': {
        Description: "Convert Uncommon Sulphur to Uncommon Sulphur",
        Cost: {
            "Common Sulphur": 14858,
            "Barter Merit": 1450,
            Time: 3601,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Common Sulphur"]),
        Payout: {
            'Uncommon Sulphur': 101,
        },
        PayoutPrimary: 'Uncommon Sulphur',
        Type: "Wandering"
    },
    'Medium Uncommon Sulphur Trade': {
        Description: "Convert Uncommon Sulphur to Uncommon Sulphur",
        Cost: {
            "Common Sulphur": 4845,
            "Barter Merit": 725,
            Time: 1800,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Common Sulphur"]),
        Payout: {
            'Uncommon Sulphur': 33,
        },
        PayoutPrimary: 'Uncommon Sulphur',
        Type: "Wandering"
    },
    'Small Uncommon Sulphur Trade': {
        Description: "Convert Uncommon Sulphur to Uncommon Sulphur",
        Cost: {
            "Common Sulphur": 1550,
            "Barter Merit": 363,
            Time: 900,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Common Sulphur"]),
        Payout: {
            'Uncommon Sulphur': 11,
        },
        PayoutPrimary: 'Uncommon Sulphur',
        Type: "Wandering"
    },
    'Large Uncommon Salt Trade': {
        Description: "Convert Uncommon Salt to Uncommon Salt",
        Cost: {
            "Common Salt": 1755,
            "Barter Merit": 1000,
            Time: 3601,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Common Salt"]),
        Payout: {
            'Uncommon Salt': 45,
        },
        PayoutPrimary: 'Uncommon Salt',
        Type: "Wandering"
    },
    'Medium Uncommon Salt Trade': {
        Description: "Convert Uncommon Salt to Uncommon Salt",
        Cost: {
            "Common Salt": 765,
            "Barter Merit": 500,
            Time: 1800,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Common Salt"]),
        Payout: {
            'Uncommon Salt': 20,
        },
        PayoutPrimary: 'Uncommon Salt',
        Type: "Wandering"
    },
    'Small Uncommon Salt Trade': {
        Description: "Convert Uncommon Salt to Uncommon Salt",
        Cost: {
            "Common Salt": 435,
            "Barter Merit": 312,
            Time: 900,
        },
        Icon: BaseUrl('assets/' + resourceToImage["Common Salt"]),
        Payout: {
            'Uncommon Salt': 11,
        },
        PayoutPrimary: 'Uncommon Salt',
        Type: "Wandering"
    }
}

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
var KM_EVENTS_DATA_URL = 'scripties/wikiData/events.json.gz?v=1';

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
        + '<div class="col-7"><select id="tpEventSelect" class="form-select form-select-sm"><option value="">Loading events…</option></select></div>'
        + '<div class="col-5"><select id="tpEventBandSelect" class="form-select form-select-sm" disabled><option value="">Band…</option></select></div>';
    table.parentNode.insertBefore(row, table);
    document.getElementById('tpEventSelect').addEventListener('change', populateTpBandSelector);
    document.getElementById('tpEventBandSelect').addEventListener('change', fillTpEventPayout);
    loadKmEventPayouts();
}

function populateTpEventSelectors() {
    var sel = document.getElementById('tpEventSelect');
    if (!sel) return;
    if (kmEventPayoutState.failed) {
        sel.innerHTML = '<option value="">Event data unavailable</option>';
        sel.disabled = true;
        return;
    }
    var data = window.KmEventPayouts || [];
    sel.innerHTML = '<option value="">Choose an event…</option>' + data.map((e, i) =>
        `<option value="${i}">${e.n}</option>`).join('');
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