function initializeToolsScreen() {
    $(".toolSheet").hide();
    $("#toolSheetOptions").show();
    updateBuildingCosts();

    if (!initializedArmyScreen) {
        initializedArmyScreen = true;

        const fileInput = document.getElementById('fileInput');

        fileInput.addEventListener('change', (event) => {
          const selectedFile = event.target.files[0];
          loadLoadStorageFromFile(selectedFile);
        });
    }
    // The Tools-sheet Shard input + Known Shards select were removed
    // (superseded by the Alliance Portal, whose shard combo reads the
    // KnownShards list in data.js directly).
    drawColors();
    drawKeywords();

    refreshParrotAds();
}

var initializedArmyScreen = false;

//TEMPLE COSTS TAB
function updateBuildingCosts() {
    document.getElementById('buildingCostsContainer').innerHTML = "";
    
    var table = document.createElement('table');
    table.style.width = "100%";
    table.style.borderCollapse = "collapse";
    table.style.color = "#ffffff";
    
    // Create table header
    var thead = document.createElement('thead');
    var headerRow = document.createElement('tr');
    headerRow.style.borderBottom = "2px solid #ccc";
    
    var headers = ["Building", "Current Level", "Desired Level"];
    headers.forEach(headerText => {
        var th = document.createElement('th');
        th.innerText = headerText;
        th.style.padding = "0px 0px 0px 4px";
        th.style.textAlign = "left";
        th.style.fontWeight = "bold";
        headerRow.appendChild(th);
    });
    thead.appendChild(headerRow);
    table.appendChild(thead);
    
    // Create table body
    var tbody = document.createElement('tbody');
    
    Object.keys(buildingData).forEach((key) => {
        var building = buildingData[key];
        var row = document.createElement('tr');
        row.style.borderBottom = "1px solid #eee";
        
        // Building name cell
        var nameCell = document.createElement('td');
        nameCell.innerText = key.match(/[A-Z][a-z]+|[0-9]+/g).join(" ");
        nameCell.style.padding = "1px 1px 1px 4px";
        nameCell.style.minWidth = "120px";
        row.appendChild(nameCell);
        
        // Current level cell
        var currentCell = document.createElement('td');
        currentCell.style.padding = "1px 10px 1px 1px";
        var input = document.createElement('input');
        input.type = "number";
        input.id = key + "CurrentLevel";
        input.style.width = "stretch";
        input.min = 0;
        input.max = building.length;
        input.value = 0;
        input.oninput = () => {
            updateBuildingCostsTotal(input);
        }
        currentCell.appendChild(input);
        row.appendChild(currentCell);
        
        // Desired level cell
        var desiredCell = document.createElement('td');
        desiredCell.style.padding = "1px 10px 1px 1px";
        var input2 = document.createElement('input');
        input2.type = "number";
        input2.style.width = "stretch";
        input2.id = key + "DesiredLevel";
        input2.min = 0;
        input2.max = building.length;
        input2.value = 0;
        input2.oninput = () => {
            updateBuildingCostsTotal(input2);
        }
        desiredCell.appendChild(input2);
        row.appendChild(desiredCell);
        
        tbody.appendChild(row);
    });
    
    table.appendChild(tbody);
    document.getElementById('buildingCostsContainer').appendChild(table);
    
    updateBuildingCostsTotal();
}
function updateBuildingCostsTotal(input) {
    if (input != null && input.value < 0) input.value = 0;
    if (input != null && input.value > parseInt(input.max)) input.value = parseInt(input.max);
    var totalSoFar = {};
    Object.keys(buildingData).forEach((key) => {
            var building = buildingData[key];
            var currLevel = parseInt(document.getElementById(key + 'CurrentLevel').value);
            var desLevel = parseInt(document.getElementById(key + 'DesiredLevel').value);
            for (var x = currLevel; x < desLevel; x++) {
                if (building[x] != undefined) {
                    var metalType = capitalizeFirstLetter(building[x].metalType);
                    Object.keys(building[x]).forEach((key) => {
                        var keyString = capitalizeFirstLetter(key);
                        if (key == "keepLevel") return;
                        if (key == "metalType") return;
                        if (key == "count") return;
                        if (key == "common") keyString = "Common " + metalType;
                        if (key == "uncommon") keyString = "Uncommon " + metalType;
                        if (totalSoFar[keyString] == undefined) {
                            totalSoFar[keyString] = 0;
                        }
                        totalSoFar[keyString] += building[x][key];
                    });
                }
            }
    });
    var stringSoFar = "";
    var count = 0;
    Object.keys(totalSoFar).forEach((key) => {
        stringSoFar += GetStringOrResource(key) + totalSoFar[key].toLocaleString('en-US') + "&nbsp;&nbsp;&nbsp;&nbsp;";
        count++;
        if (count % 4 == 0) {
            stringSoFar += "<br>";
        }
    });
    var stockString = "";
    if (typeof resourceStockFor === 'function') {
        var stockParts = [];
        Object.keys(totalSoFar).forEach((key) => {
            var stockKey = resourceStockKeyForBuilding(key);
            var html = resourceStockHtml(stockKey, totalSoFar[key]);
            if (html) stockParts.push(GetStringOrResource(stockKey) + html);
        });
        if (stockParts.length) stockString = "<br>Your Stock: <br>" + stockParts.join("&nbsp;&nbsp;&nbsp;&nbsp;");
    }
    document.getElementById('totalbuildingCostsContainer').innerHTML = totalSoFar == {} ? "No Costs" : "Total Costs: <br>" + stringSoFar + stockString;
}
function capitalizeFirstLetter(val) {
    return String(val).charAt(0).toUpperCase() + String(val).slice(1);
}
function showTool(id) {
    document.getElementById('toolSheetOptions').style.display = "none";
    $('.toolSheet').hide();
    document.getElementById(id).style.display = "flex";
    if (id === 'researchTree' && typeof initializeResearchTree === 'function') initializeResearchTree();
    if (id === 'myResources' && typeof initializeMyResources === 'function') initializeMyResources();
    if (id === 'recordBabies' && typeof initializeRecordedBabies === 'function') initializeRecordedBabies();
}

function uploadPlayerUserData(){
    var playerName = document.getElementById('playerNameInput').value;
    var email = document.getElementById('userDataPopupKeyInput').value;
    var pin = document.getElementById('userDataPopupPinInput').value;

    if(email == ""){
        window.location.href = BaseUrl('#tools');
        alert('You must input a email before uploading or loading.')
        return;
    }
    var noblePack = {};
    for(var noble in Nobles){
        noblePack[noble] = Nobles[noble];
    }

    var postObj = {
        'email' : email,
        'pin': pin,
        'localStorage': JSON.stringify(localStorage['Nobles']),
        'player_name': playerName,
        'created_by': playerName,
    }
    $.ajax({
        url : this.ApiUrl("recordBaby"),
        type : "POST",
        data : postObj,

        processData: false,
        contentType: 'application/json',
        success : function(data) {
            window.alert("Recorded!");
            recordBaby();
        },
        error : function(data) {
            console.log(data)
            window.alert("Failed to record..");
        }
    }); 
}
function loadPlayerUserData(){
    var email = document.getElementById('userDataPopupKeyInput').value;
    var pin = document.getElementById('userDataPopupPinInput').value;

    if(email == ""){
        window.location.href = BaseUrl('#tools');
        alert('You must input a email before uploading or loading.')
        return;
    }

    let postObj = {
        'email' : email,
        'pin': pin
    }
    
    $.ajax({
        url : this.ApiUrl("loadUserData"),
        type : "POST",
        data : postObj,
        success : function(data) {
            console.log(data);
            var result = JSON.parse(data);
            console.log(data, result);
            window.alert("User Data Loaded!");
            hideUserDataPopup();
        },
        error : function(data) {
            console.log(data)
            window.alert("Failed to load user data..");
            // do something
        }
    }); 
}
function showUserDataPopup(){
    $('#userDataPopup').show();
    document.getElementById('userDataPopupKeyInput').value = playerNameInput.value;
    document.getElementById('fileInput').value = "";
}
function hideUserDataPopup(){
    $('#userDataPopup').hide();
}
function saveLocalStorageToFile() {
    // Step 1: Create an <a> element
    const downloadLink = document.createElement('a');

    // Step 2: Get the content to add to the text file
    const content = JSON.stringify(localStorage);

    // Step 3: Create a Blob object of the content
    const blob = new Blob([content], { type: 'text/plain' });

    // Step 4: Create a URL for the Blob object
    const url = URL.createObjectURL(blob);

    var filename = document.getElementById('userDataPopupKeyInput').value;

    // Step 5: Set the download attribute of the <a> element
    downloadLink.setAttribute('download', filename + '.parrot6');

    // Step 6: Append the <a> element to the document
    document.body.appendChild(downloadLink);

    // Step 7: Trigger the file download
    downloadLink.href = url;
    downloadLink.click();
}
function loadLoadStorageFromFile(file){
    const reader = new FileReader();

    reader.onload = (event) => {
      const fileContents = event.target.result;
      const newLocalStorage = JSON.parse(event.target.result)
      if(newLocalStorage.Nobles != undefined){
        for(var key in newLocalStorage){
            localStorage[key] = newLocalStorage[key]; //Only overwrite fields that exist on load in.
        }
        alert('User data loaded in!!');
        hideUserDataPopup();
      } else {
        alert('Invalid File! Contact Parrot6 on Discord if you think this is not right.');
      }
      //localStorage = newLocalStorage;
      console.log(newLocalStorage); // Do something with the file contents
    };
    
    reader.readAsText(file);
}
function testUpload(){
    var textContent = "This is the content of the text file";
   var blob = new Blob([textContent], { type: 'text/plain' });
   var file = new File([blob], 'example.txt', { type: 'text/plain' });
   var formData = new FormData();
   formData.append('file', file);

   var xhr = new XMLHttpRequest();
   xhr.open('POST', this.ApiUrl("uploadUserDataFile"), true);

   xhr.onload = function() {
       if (xhr.status === 200) {
           console.log('File uploaded successfully');
       } else {
           console.error('File upload failed');
       }
   };

   xhr.send(formData);
}

var parrotAdLastUpdate = null;
function refreshParrotAds(){  
    var days = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday', 'Sunday'];
    var lastUpdate =  parrotAdLastUpdate == null ? null : days[parrotAdLastUpdate.getDay()];
    var current = days[new Date().getDay()];
    if(lastUpdate !== current){
        parrotAdLastUpdate = new Date(new Date().toLocaleString())
        let postObj = {
        }
        
        $.ajax({
            url : 'https://parrot6.com/Paintings/forSale',
            type : "POST",
            data : postObj,
            success : function(data) {
                adPaintings = data;
                updateParrotAd(data);
            },
            error : function(data) {
                console.log(data)
                window.alert("Failed to load painting ad..");
                // do something
            }
        }); 
    }
}
var adPaintings = null;
function updateParrotAd(data = null) {
    if(!data){
        data = adPaintings;
    }
    var result = JSON.parse(data);
    var obj_keys = Object.keys(result);
    var ran_key = obj_keys[Math.floor(Math.random() * obj_keys.length)];
    var adTitle = document.getElementById('parrot6adTitle');
    var adImage = document.getElementById('parrot6adImage');
    var adHolder = document.getElementById('parrot6ad');
    var catagoryHolder = document.getElementById('parrot6adCatagories');
    var catagoriesArray = JSON.parse(result[ran_key].availableSizes);
    var formatted = [];
    var dic = flipJson(AvailableSizes);
    for (var index in catagoriesArray) {

        formatted.push(dic[catagoriesArray[index]]);
    }
    var catString = formatted.join(", ");
    adTitle.style.whiteSpace = "pre";
    adTitle.style.textDecoration = "none";
    adTitle.innerHTML = "Parrot6 Art  &#9829;  " + result[ran_key].title + "  &#9829;";
    catagoryHolder.innerHTML = "&#9829;  " + catString + "  &#9829;";
    if (result[ran_key].description != null) {
        //adTitle.innerHTML += " | " + result[ran_key].description;
    }
    //adTitle.href = result[ran_key].shop_url;
    adImage.src = PaintingUrl(JSON.parse(result[ran_key].images)[0]);
    adImage.style.cursor = "pointer";
    adImage.onclick = () => {
        window.open('https://parrot6.com/shop/#product/' + result[ran_key].sku);
    };
    adTitle.onclick = () => {
        window.open('https://parrot6.com/shop/#product/' + result[ran_key].sku);
    };
}

function manualRefresh(){

}
var colors = [
    "#FF0000",
    "#FFA500",
    "#FFFF00",
    "#00FF00",
    "#0000FF",
    "#4B0082",
    "#9400D3"
];
function TextDecorator(inputString, colorStringArray = null) {
    const mc = 512;
    
    if(colorStringArray != null){
        colors = colorStringArray;
    }

    const gabLength = 24;

    const string = inputString;
    let length = string.length;
    let divider = 1;
    if (length%2 !== 0) length++;

    while (mc < (length / divider) * gabLength + divider) {
        divider++;
    }

    const components = Array.from(string)
        .reduce((acc, char, index) => {
            if (index % divider === 0) {
                acc.push([char]);
            } else {
                acc[acc.length - 1].push(char);
            }
            return acc;
        }, [])
        .map(chunk => chunk.join(''));

    let final = "";
    let colorCounter = 0;

    components.forEach((component) => {
        final += `<color=${colors[colorCounter % colors.length]}>${component}</color>`;
        colorCounter++;
    });

    return final;
}

function generateRainbowText(){
    var input = document.getElementById('rainbowTextInput').value;
    var output = TextDecorator(input);
    document.getElementById('rainbowTextOutput').value = output;
    $('#rainbowTextOutput').height(0);
    $('#rainbowTextOutput').height($('#rainbowTextOutput')[0].scrollHeight);
}
function copyRainbowText(){
    var text = document.getElementById('rainbowTextOutput').value;
    copyTextToClipboard(text);
}
var keywordColoringDic = {
    Legendary: "purple",
    Exceptional: "blue",
    Impressive: "green",
    Normal: "gray",
    Female: "pink",
    " Male": "lightblue",
    Available: "green",
    Attack: "red",
    Mythic: "gold"
}
function drawKeywords(){
    var holder = document.getElementById('keywordList');
    holder.innerHTML = "";
    for(var key in keywordColoringDic){
        var span = document.createElement('span');
        span.classList = "col-auto"
        span.style.color = keywordColoringDic[key];
        span.innerText = key;
        holder.appendChild(span);
    }
}
function drawColors(){
    var holder = document.getElementById('colorList');
    holder.innerHTML = "";
    for(var color in colors){
        var thisColor = document.createElement('input');
        thisColor.classList = "rainbowColor col p-0"
        thisColor.type = "color";
        thisColor.value = colors[color];
        thisColor.oninput = () => {updateColors();};
        holder.appendChild(thisColor);
    }
}
function updateColors(){
    var newList = [];
    $('.rainbowColor').each((input, item) => {
        newList.push(item.value)
    });
    colors = newList;
    console.log(colors);
}
function generateKeywordColoredText(){
    var value = document.getElementById('keywordColoringInput').value;
    for(var key in keywordColoringDic){
        var regEx = new RegExp(key, "ig");
        var newString = value.replaceAll(regEx, `<color=${keywordColoringDic[key]}>${key}</color>`);
        if(newString.length < 512){
            value = newString;
        }
    }
    document.getElementById('keywordColoringOutput').value = value;
    $('#keywordColoringOutput').height(0);
    $('#keywordColoringOutput').height($('#keywordColoringOutput')[0].scrollHeight);
}
function copyKeywordColoredText(){
    var text = document.getElementById('keywordColoringOutput').value;
    copyTextToClipboard(text);
}
function addKeyword(){
    var key = document.getElementById('addKeywordKey').value;
    var color = document.getElementById('addKeywordColor').value;
    if(color == ""){
        if(keywordColoringDic[key] != undefined) delete(keywordColoringDic[key]);
    } else {
        keywordColoringDic[key] = color;
    }
    saveToolsState();
    drawKeywords();
    document.getElementById('addKeywordKey').value = "";
    document.getElementById('addKeywordColor').value = "";
}

//save tools tab states - load in from loadState()
function saveToolsState(){
    localStorage['keywordColoringDic'] = JSON.stringify(keywordColoringDic);
}

function showErrorLog(){
    document.getElementById('errorLogHolder').style.display = "block";
}

async function sendErrorLogToDiscord() {
    var WebhookUrl = "https://discord.com/api/webhooks/YOUR_WEBHOOK_ID/YOUR_WEBHOOK_TOKEN"
    var message = "From: " +document.getElementById('playerNameInput').value + "\n" + "<@142545223396884480>\n" + document.getElementById('errorLog').value;
    var params = {
        content: message
    }
    const request = new XMLHttpRequest();
    request.open("POST", WebhookUrl);
    // replace the url in the "open" method with yours
    request.setRequestHeader('Content-type', 'application/json');
    request.onreadystatechange = function () {
        if (request.readyState === 4) {
            if (request.status === 200 || request.status === 204 ) {
                alert("Shared Succesfully!");
            } else {
                alert("Share to discord failed.\n")
            }
        }
    }
    request.send(JSON.stringify(params));
}