function initializeToolsScreen() {
    $(".toolSheet").hide();
    $("#toolSheetOptions").show();

    if (!initializedArmyScreen) {
        initializedArmyScreen = true;

        const fileInput = document.getElementById('fileInput');

        // Picking a file only selects it; "Restore this backup" loads it.
        fileInput.addEventListener('change', (event) => {
          const selectedFile = event.target.files[0];
          setRestoreStatus("");
          document.getElementById('userDataRestoreFile').innerText = selectedFile ? selectedFile.name : "No file chosen";
          document.getElementById('userDataRestoreButton').disabled = !selectedFile;
        });
    }
    // The Tools-sheet Shard input + Known Shards select were removed
    // (superseded by the Alliance Portal, whose shard combo reads the
    // KnownShards list in data.js directly).
    refreshParrotAds();
}

var initializedArmyScreen = false;

function capitalizeFirstLetter(val) {
    return String(val).charAt(0).toUpperCase() + String(val).slice(1);
}
function showTool(id) {
    document.getElementById('toolSheetOptions').style.display = "none";
    $('.toolSheet').hide();
    document.getElementById(id).style.display = "flex";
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
    document.getElementById('userDataPopupKeyInput').value = playerNameInput.value || "km-backup";
    document.getElementById('fileInput').value = "";
    document.getElementById('userDataRestoreFile').innerText = "No file chosen";
    document.getElementById('userDataRestoreButton').disabled = true;
    setRestoreStatus("");
}
function setRestoreStatus(html, kind) {
    var status = document.getElementById('userDataRestoreStatus');
    status.innerHTML = html;
    status.className = "kmPopupStatus" + (kind ? " " + kind : "");
}
function restoreChosenBackup() {
    var file = document.getElementById('fileInput').files[0];
    if (!file) return;
    loadLoadStorageFromFile(file);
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
      var newLocalStorage = null;
      try {
        newLocalStorage = JSON.parse(event.target.result);
      } catch (e) {
        newLocalStorage = null;
      }
      if(newLocalStorage && newLocalStorage.Nobles != undefined){
        for(var key in newLocalStorage){
            localStorage[key] = newLocalStorage[key]; //Only overwrite fields that exist on load in.
        }
        document.getElementById('userDataRestoreButton').disabled = true;
        setRestoreStatus('Backup restored. Reload to see your data. <button type="button" class="kmPopupButton kmPopupInline" onclick="location.reload()">Reload now</button>', "kmPopupOk");
      } else {
        setRestoreStatus("That file isn't a KM backup. Contact Parrot6 on Discord if you think this is wrong.", "kmPopupBad");
      }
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

var keywordColoringDic = {
    Legendary: "purple",
    Exceptional: "blue",
    Impressive: "green",
    Normal: "gray",
    Female: "pink",
    Male: "lightblue",
    Available: "green",
    Attack: "red",
    Mythic: "gold",
    Mythical: "gold"
}

// One-time keyword fixes for saved lists (v1.395): "Mythical" was only
// half-colored by the "Mythic" keyword, and " Male" (leading space, an old
// guard against matching inside Female) never colored at a message start —
// longest-first matching keeps Female whole without it. Idempotent; a
// deleted Mythic does not resurrect as Mythical.
function migrateKeywordColoringDic() {
    if (!keywordColoringDic || typeof keywordColoringDic !== 'object') return false;
    var changed = false;
    if (keywordColoringDic['Mythic'] !== undefined && keywordColoringDic['Mythical'] === undefined) {
        keywordColoringDic['Mythical'] = keywordColoringDic['Mythic'];
        changed = true;
    }
    if (keywordColoringDic[' Male'] !== undefined) {
        if (keywordColoringDic['Male'] === undefined) keywordColoringDic['Male'] = keywordColoringDic[' Male'];
        delete keywordColoringDic[' Male'];
        changed = true;
    }
    if (changed) saveToolsState();
    return changed;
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