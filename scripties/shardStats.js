function initializeShardStatsScreen() {
    if (!ShardStatsScreenInitialized) {
        document.getElementById('loadShardPlayersName').value = document.getElementById('loadShardInput').value;
    }
    populateShardStatsDatatable();
}
var ShardStatsScreenInitialized = false;

var loadedInPlayers;
function loadPlayers() {
    var shardName = document.getElementById('loadShardPlayersName').value;
    if (shardName == "") {
        // Store the current hash to compare later
        const currentHash = window.location.hash;

        // Navigate to the new hash
        window.location.href = BaseUrl('#tools');

        // Listen for the hashchange event
        window.addEventListener('hashchange', function handler() {
            // Remove the event listener to prevent multiple triggers
            window.removeEventListener('hashchange', handler);
            
            // Check if the hash has changed to the expected value
            if (window.location.hash === '#tools') {
                alert('Please update Name/*Shard/Alliance Code first!');
            }
        }, { once: true }); // 'once: true' auto-removes the listener after one trigger
        return;
    }
    let postObj = {
        shardCode: shardName
    }

    $.ajax({
        url: this.ApiUrl("loadPlayers"),
        type: "POST",
        data: postObj,
        success: function (data) {
            loadedInPlayers = JSON.parse(data);
            //console.log(data);
            successfullyLoadPlayers();
        },
        error: function (data) {
            window.alert("Failed to load nobles..");
        }
    });
}

var shardStatsTable;
function populateShardStatsDatatable() {
    if (!$.fn.dataTable.isDataTable("#shardStatsTable")) {
        shardStatsTable = $("#shardStatsTable").dataTable({
            "ordering": true,
            searching: true,
            bAutoWidth: false,
            aoColumns: [
                { sWidth: '150px' },
                { sWidth: '150px' },
                { sWidth: '50px' },
                { sWidth: '50px' },
                { sWidth: '50px' },
                { sWidth: '50px' },
                { sWidth: '50px' },
                { sWidth: '50px' },
                { sWidth: '50px' },
                { sWidth: '100px' },
                { sWidth: '50px' }
            ]
        });
    } else {
        shardStatsTable.fnDraw();
    }
}
function successfullyLoadPlayers() {
    generateRanks("playerBoinks", "boinksRank")
    generateRanks("playerBirths", "birthsRank")
    generateRanks("playerMarriages", "marriagesRank")
    generateRanks("playerSacrifices", "sacrificesRank")
    generateRanks("playerExecutions", "executionsRank")
    generateRanks("playerBattlesWon", "battlesWonRank")
    generateRanks("playerTroopsMaimed", "troopsMaimedRank")

    populatePlayerTable(loadedInPlayers);
    createAllCharts();
}
function populatePlayerTable(data) {
    shardStatsTable?.fnClearTable();

    for (var row in data) {
        addShardPlayerToDatatable(row, data);
    }
}
function addShardPlayerToDatatable(index, source) {
    var row = document.createElement('tr');

    var name = document.createElement('td');
    name.appendChild(document.createTextNode(source[index]["playerName"] ?? -1));
    var alliance = document.createElement('td');
    alliance.style.backgroundColor = "lightsalmon";
    alliance.appendChild(document.createTextNode(source[index]["allianceName"] ?? -1));
    var power = document.createElement('td');
    power.style.backgroundColor = "lightcoral";
    power.appendChild(document.createTextNode(source[index]["playerPower"] ?? -1));
    var boinks = document.createElement('td');
    boinks.style.backgroundColor = "lightgreen";
    boinks.appendChild(document.createTextNode(source[index]["playerBoinks"] ?? -1));
    var births = document.createElement('td');
    births.style.backgroundColor = "lightgreen";
    births.appendChild(document.createTextNode(source[index]["playerBirths"] ?? -1));
    var marriages = document.createElement('td');
    marriages.style.backgroundColor = "green";
    marriages.appendChild(document.createTextNode(source[index]["playerMarriages"] ?? -1));
    var sacrifices = document.createElement('td');
    sacrifices.style.backgroundColor = "lightgray";
    sacrifices.appendChild(document.createTextNode(source[index]["playerSacrifices"] ?? -1));
    var executions = document.createElement('td');
    executions.style.backgroundColor = "lightgray";
    executions.appendChild(document.createTextNode(source[index]["playerExecutions"] ?? -1));
    var battles = document.createElement('td');
    battles.style.backgroundColor = "lightcoral";
    battles.appendChild(document.createTextNode(source[index]["playerBattlesWon"] ?? -1));
    var maimed = document.createElement('td');
    maimed.style.backgroundColor = "lightcoral";
    maimed.appendChild(document.createTextNode(source[index]["playerTroopsMaimed"] ?? -1));

    row.appendChild(name);
    row.appendChild(alliance);
    row.appendChild(power);
    row.appendChild(boinks);
    row.appendChild(births);
    row.appendChild(marriages);
    row.appendChild(sacrifices);
    row.appendChild(executions);
    row.appendChild(battles);
    row.appendChild(maimed);

    var action = document.createElement('td');
    var button = document.createElement("button");
    button.style.width = "70px";
    button.classList = "px-0";
    button.innerHTML = "View";
    button.setAttribute("data-index", index);
    button.onclick = () => {
        var id = button.getAttribute('data-index');
        openShardProfile(id);
    }
    action.appendChild(button);
    row.appendChild(action);

    shardStatsTable.fnAddData(row);
}

function openShardProfile(id) {
    var thisPlayer = loadedInPlayers[id];
    document.getElementById('shardPlayerName').innerText = thisPlayer.playerName;
    document.getElementById('shardPlayerAlliance').innerText = "Alliance: " + thisPlayer.allianceName;
    $(".playerStatRow").each((index, element) => {
        element.style.backgroundColor = "unset";
        element.style.fontWeight = "unset";
        element.style.color = "white";
    })
    document.getElementById('boinkCount').innerText = thisPlayer.playerBoinks;
    document.getElementById('birthsCount').innerText = thisPlayer.playerBirths;
    document.getElementById('marriagesCount').innerText = thisPlayer.playerMarriages;
    document.getElementById('sacrificesCount').innerText = thisPlayer.playerSacrifices;
    document.getElementById('executionsCount').innerText = thisPlayer.playerExecutions;
    document.getElementById('battlesWonCount').innerText = thisPlayer.playerBattlesWon;
    document.getElementById('troopsMaimedCount').innerText = thisPlayer.playerTroopsMaimed;
    setPlayerRank('boinkRank', thisPlayer.boinksRank);
    setPlayerRank('birthsRank', thisPlayer.birthsRank);
    setPlayerRank('marriagesRank', thisPlayer.marriagesRank);
    setPlayerRank('sacrificesRank', thisPlayer.sacrificesRank);
    setPlayerRank('executionsRank', thisPlayer.executionsRank);
    setPlayerRank('battlesWonRank', thisPlayer.battlesWonRank);
    setPlayerRank('troopsMaimedRank', thisPlayer.troopsMaimedRank);
    $('#viewShardPlayer').show();
}
function setPlayerRank(elementName, rank) {
    document.getElementById(elementName).innerText = "#" + rank;
    var parent = document.getElementById(elementName).parentNode;
    if (rank == 1) {
        parent.style.backgroundColor = "gold";
    } else if (rank == 2) {
        parent.style.backgroundColor = "silver";
    } else if (rank == 3) {
        parent.style.backgroundColor = "saddlebrown";
    }
    if (rank <= 3) {
        parent.style.fontWeight = "700";
        parent.style.color = "black";
    }
}

function generateRanks(property, outputProperty) {
    loadedInPlayers.sort((a, b) => {
        return parseInt(b[property]) - parseInt(a[property]);
    })

    var rank = 1;
    for (var i = 0; i < loadedInPlayers.length; i++) {
        // increase rank only if current score less than previous
        if (i > 0 && parseInt(loadedInPlayers[i][property]) < parseInt(loadedInPlayers[i - 1][property])) {
            rank++;
        }
        loadedInPlayers[i][outputProperty] = rank;
    }
}

var Charts = {
    Power: "playerPower",
    Boinks: "playerBoinks",
    Births: "playerBirths",
    Marriages: "playerMarriages",
    Sacrifices: "playerSacrifices",
    Executions: "playerExecutions",
    "Battles Won": "playerBattlesWon",
    "Troops Maimed": "playerTroopsMaimed"
}
function updateChart(chardId = "myChart", chartOf = null) {
    var count = parseInt(document.getElementById('chartCount').value);
    var value = Charts[chartOf];
    var copiedPlayers = loadedInPlayers.slice(0);
    copiedPlayers.sort((a, b) => {
        return parseInt(b[value]) - parseInt(a[value]);
    })
    var xValues = [];
    var yValues = [];
    var barColors = [];
    for (var i = 0; i < count; i++) {
        if (!copiedPlayers[i]) break;
        xValues.push(copiedPlayers[i].playerName);
        yValues.push(copiedPlayers[i][value]);
        do {
            var color = Math.floor((Math.random()*1000000)+1);
        } while (barColors.indexOf(color) >= 0);
        barColors.push("#" + ("000000" + color.toString(16)).slice(-6));
    }
    //const xValues = ["Italy", "France", "Spain", "USA", "Argentina"];
    //const yValues = [55, 49, 44, 24, 15];
/*     if (chart) {
        chart.destroy();
    } */
    var chart = new Chart(chardId ?? "myChart", {
        type: "horizontalBar", //bar for vertical
        data: {
            labels: xValues,
            datasets: [{
                backgroundColor: barColors,
                data: yValues,
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            legend: {
                 display: false 
                },
            title: {
                display: true,
                text: "Top " + count + " " + chartOf + " Ranking"
            }
        }
    });
}

function createAllCharts(){
    var holder = document.getElementById('chartHolder');
    holder.innerHTML = "";
    Chart.defaults.global.defaultColor = 'rgba(0, 0, 0, 1)';
    Chart.defaults.global.defaultFontColor = 'rgba(255, 255, 255, 1)';
    Chart.defaults.global.defaultFontSize = 16;
    Chart.defaults.global.datasets.horizontalBar.barPercentage = 1.1;
    Chart.defaults.global.elements.rectangle.borderWidth = 1;
    Chart.defaults.global.elements.rectangle.borderColor = 'rgba(255, 255, 255, 1)';
    Chart.defaults.global.defaultFontStyle = "bold";
    var select = Object.keys(Charts);
    for(var i = 0; i < select.length; i++){
        var chart = document.createElement('canvas');
        chart.classList = "";
        chart.style.maxWidth = "800px";
        chart.style.border = "1px solid white"
        chart.style.borderRadius = "16px"
        chart.style.margin = "4px auto"
        chart.style.background = "var(--ActionBackground)";
        var id = "chartId" + i;
        chart.id = id;
        holder.appendChild(chart);
        updateChart(id, select[i]);
    }
}