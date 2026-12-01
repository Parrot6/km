function initializeNoblesOnlineScreen() {
    // The marketplace sheet was replaced by the Alliance Portal (§8.1);
    // the old shard display element no longer exists.
    var shardDisplay = document.getElementById('currentShardDisplay');
    if (shardDisplay) shardDisplay.innerText = "Shard " + (document.getElementById('loadShardInput').value == "" ? "Not Yet Set..." : document.getElementById('loadShardInput').value)
}
var OnlineNobleMarketplaceEnabled = false;
var OnlineNobles = {};
function loadShard() {
    var shardName = document.getElementById('loadShardInput').value;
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
                setTimeout(() => alert('Please update Name/*Shard/Alliance Code before loading nobles!'), 50);
            }
        }, { once: true }); // 'once: true' auto-removes the listener after one trigger
        return;
    }
    let postObj = {
        shard_code: shardName
    }

    $.ajax({
        url: this.ApiUrl("loadNobles"),
        type: "POST",
        data: postObj,
        success: function (data) {
            data = JSON.parse(data);
            populateOnlineNobles(data);
            saveState();
            window.alert("Nobles Loaded!");
        },
        error: function (data) {
            window.alert("Failed to load nobles..");
        }
    });
}

function loadNobleToCompare(compareID) {
    let postObj = {
        uuid: compareID
    }

    $.ajax({
        url: this.ApiUrl("loadNoble"),
        type: "POST",
        data: postObj,
        success: function (data) {
            try{
                data = JSON.parse(data);
                var thisNoble = JSON.parse(data.noble_json);
            } catch (e) {
                window.alert("Noble no longer exists on the marketplace!");
                return;
            }
            reloadTraits(thisNoble);

            var nameToDisplay = getAvailableOnlineNobleName(thisNoble.Name, data.player_name);
            var tags = thisNoble.OnlineTags ?? {};
            tags["Imported"] = true;
            SelectedSuitor = new Noble(nameToDisplay, thisNoble.Tier, thisNoble.InheretedTraits, thisNoble.InnateTraits, thisNoble.StatSummaryHTML, thisNoble.Role ?? Roles.Captain, thisNoble.Level ?? 1, true, null, tags, thisNoble.ArmyComposition, thisNoble.Gender);
            reloadTraits(SelectedSuitor);
            SetSelectedSuitor(SelectedSuitor);
            window.alert("Noble Loaded!");
        },
        error: function (data) {
            window.alert("Failed to load noble to compare..");
        }
    });
}

function uploadNoble(noble, callback = () => {}, silent = false) {
    var playerName = document.getElementById('playerNameInput').value;
    var shardName = document.getElementById('loadShardInput').value;
    var allianceCode = document.getElementById('allianceCodeInput').value.trim();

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
                setTimeout(() => alert('Please update *Name/*Shard/Alliance Code before creating/uploading this noble!'), 50);
            }
        }, { once: true }); // 'once: true' auto-removes the listener after one trigger
        return false;
    }
    noble.OnlineTags["Online"] = false;
    noble.OnlineTags["Alliance"] = allianceCode;
    let postObj = {
        shard_code: shardName,
        noble_json: JSON.stringify(noble),
        player_name: playerName,
        uuid: noble.UUID,
    }

    $.ajax({
        url: this.ApiUrl("saveNoble"),
        type: "POST",
        data: postObj,
        success: function (data) {
            noble.OnlineTags["Online"] = true;
            saveState();
            refreshNobles();
            if(!silent) window.alert("Noble Uploaded!");
            callback();
        },
        error: function (data) {
            console.log(data)
            window.alert("Failed to upload noble..");
            return false;
        }
    });
}
function loadAllPlayerNobles(){
    var name = document.getElementById('loadAllNoblesFromPlayerName').value;
    if(!name){
        alert('Player name required!')
        return;
    }
    var postObj = {
        player_name: name,
    }
    $.ajax({
        url: this.ApiUrl("loadAllPlayerNobles"),
        type: "POST",
        data: postObj,
        success: function (data) {
            data = JSON.parse(data);
            populateOnlineNobles(data);
            saveState();
            window.alert("Nobles Loaded!");
        },
        error: function (data) {
            console.log(data)
            window.alert("Failed to upload noble..");
            return false;
        }
    });
}
function uploadAllPlayerNobles() {
    var playerName = document.getElementById('playerNameInput').value;
    var shardName = document.getElementById('loadShardInput').value;
    var allianceCode = document.getElementById('allianceCodeInput').value.trim();

    if(!playerName){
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
                setTimeout(() => alert('Please update *Name/*Shard/Alliance Code before creating this noble!'), 50);
            }
        }, { once: true }); // 'once: true' auto-removes the listener after one trigger
        return false;
    }
    if (!shardName) {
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
                setTimeout(() => alert('Please update *Name/*Shard/Alliance Code before creating this noble!'), 50);
            }
        }, { once: true }); // 'once: true' auto-removes the listener after one trigger
        return false;
    }
    
    var myNobles = [];
    for (var item in Nobles) {
        if(Nobles[item].OnlineTags["Imported"] == true) continue;
        Nobles[item].OnlineTags["Online"] = false;
        Nobles[item].OnlineTags["Alliance"] = allianceCode;
        myNobles.push(
            {
                shard_code: shardName,
                noble_json: JSON.stringify(Nobles[item]),
                player_name: playerName,
                uuid: Nobles[item].UUID
            }
        )
    }
    let postObj = {
        data: JSON.stringify(myNobles)
    }
    $.ajax({
        url: this.ApiUrl("saveAllPlayerNobles"),
        type: "POST",
        data: postObj,
        success: function (data) {
            for (var item in Nobles) {
                Nobles[item].OnlineTags["Online"] = true;
            }
            
            window.alert("Nobles Uploaded!");
        },
        error: function (data) {
            console.log(data)
            window.alert("Failed to upload noble..");
            return false;
        }
    });
}

function delistNoble(thisNoble, silent = false) {
    let postObj = {
        uuid: thisNoble.UUID
    }

    $.ajax({
        url: this.ApiUrl("delistNoble"),
        type: "POST",
        data: postObj,
        success: function (data) {
            thisNoble.OnlineTags["Online"] = false;
            saveState();
            refreshNobles();
            if(!silent) window.alert("Noble Delisted Successfully!");
            return true;
        },
        error: function (data) {
            window.alert("Error or Noble is not listed already...");
        }
    });
}

function populateOnlineNobles(data) {
    OnlineNobles = {};
    var onlineNobleHolder = document.getElementById('onlineNoblesHolder');
    onlineNobleHolder.innerHTML = "";
    var importAllNobles = document.createElement('button');
    importAllNobles.classList = "row ms-auto me-auto mt-1";
    importAllNobles.innerText = "Import All These Nobles (Will overwrite your existing nobles if identical name)";
    importAllNobles.onclick = () => {
        importAllOnlineNobles();
    }
    onlineNobleHolder.appendChild(importAllNobles);

    for (var index in data) {
        var row = document.createElement('div');
        row.classList = "row onlineNobleContainer";
        var colLeft = document.createElement('div');
        colLeft.classList = "col-12 col-sm-10 gx-0 mb-0 pt-0";
        colLeft.style.zIndex = "1";

        var colRight = document.createElement('div');
        colRight.classList = "col-12 col-sm-2 g-0 pt-0 pt-sm-2";

        var buttonRow = document.createElement('div');
        buttonRow.classList = "row g-0 me-sm-1 pe-2 pe-sm-0";
        var button1 = document.createElement('div');
        button1.classList = "verticalButton mb-0 mb-sm-3 col-auto"
        button1.innerText = "Import Noble";
        buttonRow.appendChild(button1);
        row.appendChild(colLeft);
        row.appendChild(colRight);
        if (data[index].noble_json == null) continue;
        var thisNoble = JSON.parse(data[index].noble_json);
        reloadTraits(thisNoble);

        var spacer = document.createElement('div');
        spacer.classList = "col d-sm-none"
        buttonRow.appendChild(spacer);

        var nameToDisplay = getAvailableOnlineNobleName(thisNoble.Name, data[index].player_name);
        button1.setAttribute("data-id", nameToDisplay);
        var tags = thisNoble.OnlineTags ?? {};
        tags["Imported"] = true;
        OnlineNobles[nameToDisplay] = new Noble(nameToDisplay, thisNoble.Tier, thisNoble.InheretedTraits, thisNoble.InnateTraits, thisNoble.StatSummaryHTML, thisNoble.Role ?? Roles.Captain, thisNoble.Level ?? 1, true, null, tags, thisNoble.ArmyComposition, thisNoble.Gender);
        OnlineNobles[nameToDisplay].DrawNoble(colLeft, true);
        button1.onclick = (button1) => { importOnlineNoble(button1); };

        var tags = OnlineNobles[nameToDisplay].OnlineTags;
        for (key in tags) {
            if (tags[key] == true && key != "Imported") {
                var tag = document.createElement('div');
                tag.classList = "nobleOnlineTag mt-0 mt-sm-2" + " " + key + "CategoryOnlineTag"
                tag.innerText = key;
                buttonRow.appendChild(tag);
            }
            if (key == "Alliance" && tags[key] != false) {
                var tag = document.createElement('div');
                tag.classList = "nobleOnlineTag mt-0 mt-sm-2" + " " + key + "CategoryOnlineTag"
                tag.innerText = tags[key];
                buttonRow.appendChild(tag);
            }
        }
        colRight.appendChild(buttonRow);
        onlineNobleHolder.appendChild(row);
    }
}

function getAvailableOnlineNobleName(name, playername) {
    name = name.replaceAll(playername, "").trim();
    if (OnlineNobles[name + " [" + playername + "]"] == null) {
        return name + " [" + playername + "]";
    } else {
        var i = 1;
        while (OnlineNobles[name + "(" + i + ") [" + playername + "]"] != null) {
            i++;
        }
        return name + "(" + i + ") [" + playername + "]";
    }
}

function toggleMarketplaceOptions() {
    var playerName = document.getElementById('playerNameInput').value;
    if (OnlineNobleMarketplaceEnabled && playerName == "") {
        OnlineNobleMarketplaceEnabled = false;
        window.location.href = BaseUrl("#noblesOnline");
        alert("Player name required for marketplace!")
    }
    
    OnlineNobleMarketplaceEnabled = !OnlineNobleMarketplaceEnabled;

    if (playerName != "") {
        saveState();
    }
    refreshNobles();
    if (OnlineNobleMarketplaceEnabled) {
        window.location.href = "#nobles"
    }
}

function toggleOffMarketplace() {
    OnlineNobleMarketplaceEnabled = false;
    refreshNobles();
}

function importOnlineNoble(button) {
    var index = $(button.target).attr("data-id")
    Nobles[index] = OnlineNobles[index];
    saveState();
    alert(index + " imported!");
}

function importAllOnlineNobles() {
    for (var index in OnlineNobles) {
        Nobles[index] = OnlineNobles[index];
    }
    saveState();
    alert("All nobles imported!");
}

function deleteAllImportedNobles(){
    for (var index in Nobles) {
        console.log(Nobles[index].OnlineTags["Imported"]);
        if(Nobles[index].OnlineTags["Imported"] == true){
            delete Nobles[index];
        }
    }
    saveState();
}