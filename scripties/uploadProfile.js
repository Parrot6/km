function initializeUploadProfile(){
    if(!UploadProfileInitialized){
        let imgElement = document.getElementById('profileImageSrc');
        let inputElement = document.getElementById('profileFileInput');
        inputElement.addEventListener('change', (e) => {
            imgElement.src = URL.createObjectURL(e.target.files[0]);
        }, false);
        imgElement.onload = function () {
            var img = cv.imread('profileImageSrc')
            var dst = new cv.Mat();
            try{
                var threshed = cv.threshold(img, dst, 177, 200, cv.THRESH_BINARY);
                //cv.imshow('profileImageSrc', dst);

                let canvas = document.createElement("canvas");
                let context = canvas.getContext("2d");
                let [w, h] = [dst.cols, dst.rows];
                canvas.width = w;
                canvas.height = h;
                cv.imshow(canvas, dst)
                //context.drawImage(dst, 0, 0, w, h);
                let base64ImageData = canvas.toDataURL();
                //var thisFrame = document.createElement('img');
                imgElement.src = base64ImageData;
            } catch (ex){
                console.log(ex);
            }
            //parseProfileImage('profileImageSrc');
        };

        UploadProfileInitialized = true;

        let videoElement = document.getElementById('profileVideoSrc');
        let videoInputElement = document.getElementById('profileVideoInput');
        videoInputElement.addEventListener('change', (e) => {
            console.log("videoInputElement change", e.target.files[0])
            videoElement.src = URL.createObjectURL(e.target.files[0]);
        }, false);
        console.log("init")
        
    }

    document.getElementById('uploadProfileShard').value = localStorage.getItem('loadShardInput') || '';
    outputConsole = document.getElementById('parseOutputConsole');
    populatePlayerDatatable();
}
var outputConsole;
var worker = null;
let UploadProfileInitialized = false;
var uploadPlayersShardName;
async function parseAllFrame(){
    console.log("Starting parse all frames");
    printToUserConsole("Starting parse all frames");
    uploadPlayersShardName = document.getElementById('uploadProfileShard').value;
    worker = await Tesseract.createWorker('eng');
    var trArray = $(".outputFrame").toArray();
    PlayerProfiles = {};
    PlayerResultArray = [];
    for(elem of trArray) {
        var result = await parseProfileImage(elem.id);
        printToUserConsole("Parsing Frame: " + elem.id);
    }
    printToUserConsole("Parse all frames finished");
    worker.terminate();
}
function printToUserConsole(text){
    outputConsole.innerText += text + "\n";
    outputConsole.scrollTop = outputConsole.scrollHeight;
}
async function parseProfileImage(docID){
    return await findProfileText(document.getElementById(docID));
} 
var resultFrames = null;
var framesCount = 0;
async function parseVideo(){
    console.log("in parse video")
    printToUserConsole("Beginning Process...");

    framesCount = 0;
   /*  var stop = false;
    while(!stop){ */
    var stop = await extractFramesFromVideo();
    /* } */
    await parseAllFrame();
    populateAllPlayerTableFromLocal();
    printToUserConsole("Process Complete!");

    //parseValidFrames();
}

function parseValidFrames(){
    var blockToCheck = cv.imread('frameBottomCorner');
    $('.outputFrame').each((index, elem) => {
        let maskImageOriginal = cv.imread(elem.id);
        let rect = new cv.Rect(maskImageOriginal.cols - 50, maskImageOriginal.rows - 15, 15, 15);
        let sourceImage = maskImageOriginal.roi(rect);

        let dst = new cv.Mat();
        let maskOverMaskImage = new cv.Mat(); //Don't block and pixels on mask
        cv.matchTemplate(sourceImage, blockToCheck, dst, cv.TM_CCOEFF_NORMED, maskOverMaskImage);
        let result = cv.minMaxLoc(dst, maskOverMaskImage);
        let maxPoint = result.maxLoc;
        let color = new cv.Scalar(255, 0, 0, 255);
        let point = new cv.Point(maxPoint.x + blockToCheck.cols, maxPoint.y + blockToCheck.rows);
        cv.rectangle(sourceImage, maxPoint, point, color, 2);
        if(result.maxVal < .95) {
            $("#" + elem.id).remove();
        }
        cv.imshow('testOutputCanvas', sourceImage);
    });
}
async function isFullProfileFrame(image){
    const ret = await worker.recognize(image, lang='eng', config='--psm 7');
    var text = ret.data.text;
    var chunks = text.split(/\s+/);
    if(chunks.indexOf("Troops") > 0){
        console.log("IS FULL FRAME");
        return true;
    } else {
        console.log("!! IS NOT FULL FRAME");
        return false;
    }
}

var PlayerProfiles = {};
/*
Page segmentation modes:
  0    Orientation and script detection (OSD) only.
  1    Automatic page segmentation with OSD.
  2    Automatic page segmentation, but no OSD, or OCR. (not implemented)
  3    Fully automatic page segmentation, but no OSD. (Default)
  4    Assume a single column of text of variable sizes.
  5    Assume a single uniform block of vertically aligned text.
  6    Assume a single uniform block of text.
  7    Treat the image as a single text line.
  8    Treat the image as a single word.
  9    Treat the image as a single word in a circle.
 10    Treat the image as a single character.
 11    Sparse text. Find as much text as possible in no particular order.
 12    Sparse text with OSD.
 13    Raw line. Treat the image as a single text line,
*/
async function findProfileText(image) {
    if(!worker) worker = await Tesseract.createWorker('eng', 1, {logger: function(m){console.log(m);}});
    await worker.setParameters({
        tessedit_pageseg_mode: Tesseract.PSM.SINGLE_BLOCK,
        tessedit_char_whitelist: ',.abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 '
      });
    const ret = await worker.recognize(image);
    var text = ret.data.text;
    var lines = ret.data.text.split("\n");
    var chunks = text.split(/\s+/);
    //console.log(image, chunks, lines);
    var imageID = image.id;

    var allianceLine = null;
    var troopsMaimedLine = null;
    var playerNameLine = null;
    var executionsLine = null;
    lines.forEach(function (element, index) {
        if(element.indexOf("of") != -1){
            playerNameLine = index;
        }
        if(element.indexOf("Alliance") != -1){
            allianceLine = index;
        }
        if(element.indexOf("Troops") != -1){
            troopsMaimedLine = index;
        }
        if(element.indexOf("Executions") != -1){
            executionsLine = index;
        }
    });

    var thisPlayer = new PlayerProfile();

    //Troops Maimed
    if(troopsMaimedLine != null){
        var maimedChunks = lines[troopsMaimedLine].split(" ")
        thisPlayer.playerTroopsMaimed = stripInt(maimedChunks[maimedChunks.length - 1]);
    }


    //Player Name
    if(playerNameLine != null){
        thisPlayer.playerName = lines[playerNameLine].substring(lines[playerNameLine].indexOf(' ')+1);
    }

    //Alliance Name
    if(allianceLine != null){
        var allianceChunks = lines[allianceLine].split("Alliance")
        thisPlayer.allianceName = allianceChunks[allianceChunks.length - 1].trim();
    }

    //Executions
    if(executionsLine != null){
        var executionsChunks = lines[executionsLine].split(" ")
        thisPlayer.playerExecutions = stripInt(executionsChunks[executionsChunks.length - 1].trim());
    }

    //Player Power
    var powerChunks = lines[playerNameLine + 1].trim().split(" ")
    var playerPower = powerChunks[0];
    playerPower = playerPower.replaceAll("m", "");
    if(playerPower.indexOf(".") < 0){
        playerPower = playerPower.substring(0, playerPower.length - 2) + "." + playerPower.substring(playerPower.length - 2)
    }
    thisPlayer.playerPower = parseFloat(playerPower);

    thisIndex = chunks.indexOf("Boinks");
    if(thisIndex != -1){
        thisPlayer.playerBoinks = stripInt(chunks[thisIndex + 1]);
    }
    thisIndex = chunks.indexOf("Births");
    if(thisIndex != -1){
        thisPlayer.playerBirths = stripInt(chunks[thisIndex + 1]);
    }
    thisIndex = chunks.indexOf("Marriages");
    if(thisIndex != -1){
        thisPlayer.playerMarriages = stripInt(chunks[thisIndex + 1]);
    }
    thisIndex = chunks.indexOf("Sacrifices");
    if(thisIndex != -1){
        thisPlayer.playerSacrifices = stripInt(chunks[thisIndex + 1]);
    }
    thisIndex = chunks.indexOf("Battles");
    if(thisIndex != -1){
        thisPlayer.playerBattlesWon = stripInt(chunks[thisIndex + 2]);
    }

    thisPlayer.shardCode = uploadPlayersShardName;
    thisPlayer.imageID = imageID;

    if(PlayerProfiles[thisPlayer.playerName] == undefined){
        PlayerResultArray.push(thisPlayer);
    }

    PlayerProfiles[thisPlayer.playerName] = true;
    return true;
}
function stripInt(string){
    return parseInt(string.replaceAll(",","").replaceAll(".",""));
}
const FPS = 15;
var PlayerResultArray = [];
class PlayerProfile {
    allianceName = null;
    playerName = null;
    playerPower = null;
    playerBoinks = null;
    playerBirths = null;
    playerMarriages = null;
    playerSacrifices = null;
    playerExecutions = null;
    playerBattlesWon = null;
    playerTroopsMaimed = null;
    shardCode = "c018";

    constructor(){

    }
}

async function extractFramesFromVideo(videoUrl, fps = FPS) {
    $('.outputFrame').remove();
    return new Promise(async (resolve) => {
        
      let outputFrames = document.getElementById('outputFrames');
      let video = document.getElementById('profileVideoSrc');
      var blockToCheckWidth = Math.ceil((40*(video.videoWidth/1080)));
      var blockToCheckHeight = Math.ceil(130*(video.videoHeight/2400));
      document.getElementById('frameBottomCorner').style.width = blockToCheckWidth + "px";
      let seekResolve;

      video.addEventListener("seeked", async function () {
        if (seekResolve) seekResolve();
      });

      // workaround chromium metadata bug (https://stackoverflow.com/q/38062864/993683)
      while (
        (video.duration === Infinity || isNaN(video.duration)) &&
        video.readyState < 2
      ) {
        await new Promise((r) => setTimeout(r, 1000));
        video.currentTime = 10000000 * Math.random();
      }
      let duration = video.duration;
      let stopAtTime = parseInt(document.getElementById('stopAtTime').value) > 0 ? parseInt(document.getElementById('stopAtTime').value) : duration;
      let macroPredictive = document.getElementById('macroCheckbox').checked;
      let currentTime = parseInt(document.getElementById('startAtTime').value) > video.currentTime ? parseInt(document.getElementById('startAtTime').value): video.currentTime;
      
      let interval = 1 / fps;
      var firstFoundTime = null;
      var secondFoundTime = null;
      let color = new cv.Scalar(255, 0, 0, 255);
      var blockToCheck = cv.imread('frameBottomCorner'); //check if bottom of profile
      try{
        
      let canvas = document.createElement("canvas");
      let context = canvas.getContext("2d", { willReadFrequently: true });
      var canvasTotalOffset = 960*(video.videoHeight/2400)
      var canvasTopOffset = -690*(video.videoHeight/2400)
      let [w, h] = [video.videoWidth, (video.videoHeight - canvasTotalOffset)]; //remove 690 from top (with offset on drawImage) and 270 from bottom (with height)
      canvas.width = w;
      canvas.height = h;

      while (currentTime < duration && currentTime < stopAtTime) {
        
            video.currentTime = currentTime;
            await new Promise((r) => (seekResolve = r));
    /*         var dst = new cv.Mat();
            cv.threshold(img, dst, 177, 200, cv.THRESH_BINARY); */
            context.drawImage(video, 0, canvasTopOffset, w, video.videoHeight); //Remove 690 pix from top
            var img = cv.imread(canvas);
    
            //check if bottom of profile
            let rect = new cv.Rect(img.cols/2, img.rows - (2 * blockToCheckHeight), blockToCheckWidth, (2 * blockToCheckHeight));
            let sourceImage = img.roi(rect);
            var dst = new cv.Mat();
            let maskOverMaskImage = new cv.Mat(); //Don't block and pixels on mask
            cv.matchTemplate(sourceImage, blockToCheck, dst, cv.TM_CCOEFF_NORMED, maskOverMaskImage);
            let result = cv.minMaxLoc(dst, maskOverMaskImage);
            let maxPoint = result.maxLoc;
            let point = new cv.Point(maxPoint.x + blockToCheck.cols, maxPoint.y + blockToCheck.rows);
            cv.rectangle(sourceImage, maxPoint, point, color, 2);
            cv.imshow('testOutputCanvas', sourceImage);
            if(result.maxVal > .95) {
                var dst = new cv.Mat();
                //cv.adaptiveThreshold(img, dst, 200, cv.ADAPTIVE_THRESH_MEAN_C, cv.THRESH_BINARY, 3, 7);
                cv.threshold(img, dst, 180, 255, cv.THRESH_BINARY);
                cv.imshow(canvas, dst);
                let base64ImageData = canvas.toDataURL();
                var thisFrame = document.createElement('img');
                thisFrame.src = base64ImageData;
                thisFrame.classList = "outputFrame px-0";
                thisFrame.style.width = "100px";
                thisFrame.id = "outputFrame" + framesCount;
                thisFrame.setAttribute('data-id', framesCount);
                
                thisFrame.src = canvas.toDataURL();
        
                outputFrames.appendChild(thisFrame);
                
                framesCount++;
                //frames.push(base64ImageData);
                if(!firstFoundTime){
                    firstFoundTime = currentTime;
                    currentTime += 1;
                } else if(!secondFoundTime) {
                    secondFoundTime = currentTime;
                    currentTime += secondFoundTime - firstFoundTime - (5*(1/FPS));;
                } else if(macroPredictive) {
                    currentTime += secondFoundTime - firstFoundTime - (5*(1/FPS));
                } else {
                    currentTime += 1;
                }
                dst.delete();
                continue;
            }
            img.delete();
            dst.delete();
            sourceImage.delete();
            maskOverMaskImage.delete();
    
      
            currentTime += interval;
        
        
        }
    
        } catch {
            delete canvas;
            delete context;
            video.removeEventListener("seeked", async function () {
                if (seekResolve) seekResolve();
              });
            resolve(false);
            printToUserConsole("process error at " + currentTime + "s of " + stopAtTime + "s");
            console.log("process error at " + currentTime + "s of " + stopAtTime + "s")
        }
      console.log("end of extract");
      console.log("End of video extraction...");
      video.removeEventListener("seeked", async function () {
        if (seekResolve) seekResolve();
      });
      resolve(true);
    });
  }

function uploadPlayers(){
  var moddedArray = PlayerResultArray.slice(0);
  moddedArray.forEach(function(v){ delete v.imageID });
  let postObj = {
    data: JSON.stringify(moddedArray)
  }
  console.log(postObj);
  $.ajax({
      url: this.ApiUrl("savePlayers"),
      type: "POST",
      data: postObj,
      success: function (data) {
          window.alert("Players Uploaded!");
          return true;
      },
      error: function (data) {
          console.log(data)
          window.alert("Failed to upload players..");
          return false;
      }
  });
}

function uploadPlayer(player){
    /*
    if (shardName == "") {
        window.location.href = BaseUrl('#tools');
        alert('You must input a shard ID before uploading or loading')
        return false;
    }*/
  
    let postObj = player;
  
    $.ajax({
        url: this.ApiUrl("savePlayer"),
        type: "POST",
        data: postObj,
        success: function (data) {
            window.alert("Players Uploaded!");
            callback();
            return true;
        },
        error: function (data) {
            console.log(data)
            window.alert("Failed to upload players..");
            return false;
        }
    });
  }


  var playerTable;
  function populatePlayerDatatable() {
      if (!$.fn.dataTable.isDataTable("#playerTable")) {
          playerTable = $("#playerTable").dataTable({
              "ordering": false,
              searching: false,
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
          playerTable.fnDraw();
      }
  }

function populatePlayerTableFromLocal(){
    playerTable?.fnClearTable();

    for(var row in PlayerResultArray){
        var missingVal = false;
        for(var key in PlayerResultArray[row]){
            var val = PlayerResultArray[row][key];
            if(Number.isNaN(val) || val === ""){
                missingVal = true;
                break;
            }
        }
        if(missingVal){
            addPlayerToDatatable(row, PlayerResultArray);
        }
    }
}
function populateAllPlayerTableFromLocal(){
    playerTable?.fnClearTable();

    for(var row in PlayerResultArray){
            addPlayerToDatatable(row, PlayerResultArray);
    }
}
function addPlayerToDatatable(index, source){
    var row = document.createElement('tr');

    var name = document.createElement('td');
    name.appendChild(CreateDatatableInput(index, "playerName", source));
    var alliance = document.createElement('td');
    alliance.style.backgroundColor = "lightsalmon";
    alliance.appendChild(CreateDatatableInput(index, "allianceName", source));
    var power = document.createElement('td');
    power.style.backgroundColor = "lightcoral";
    power.appendChild(CreateDatatableInput(index, "playerPower", source));
    var boinks = document.createElement('td');
    boinks.style.backgroundColor = "lightgreen";
    boinks.appendChild(CreateDatatableInput(index, "playerBoinks", source));
    var births = document.createElement('td');
    births.style.backgroundColor = "lightgreen";
    births.appendChild(CreateDatatableInput(index, "playerBirths", source));
    var marriages = document.createElement('td');
    marriages.style.backgroundColor = "green";
    marriages.appendChild(CreateDatatableInput(index, "playerMarriages", source));
    var sacrifices = document.createElement('td');
    sacrifices.style.backgroundColor = "lightgray";
    sacrifices.appendChild(CreateDatatableInput(index, "playerSacrifices", source));
    var executions = document.createElement('td');
    executions.style.backgroundColor = "lightgray";
    executions.appendChild(CreateDatatableInput(index, "playerExecutions", source));
    var battles = document.createElement('td');
    battles.style.backgroundColor = "lightcoral";
    battles.appendChild(CreateDatatableInput(index, "playerBattlesWon", source));
    var maimed = document.createElement('td');
    maimed.style.backgroundColor = "lightcoral";
    maimed.appendChild(CreateDatatableInput(index, "playerTroopsMaimed", source));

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
    if(source[index].imageID){
        var image = document.createElement('td');
        var thisImage = document.getElementById(source[index].imageID);
        var newImg = document.createElement('img');
        newImg.style.width = "40px";
        newImg.src = thisImage.src;
        newImg.onclick = () => {
            document.getElementById('dataTablePic').src = newImg.src;
            document.getElementById('dataTablePic').style.display = "block";
        }
        image.appendChild(newImg);
        row.appendChild(image);
    } else {
        var image = document.createElement('td');
        image.src = null;
        row.appendChild(image);
    }

    playerTable.fnAddData(row);
}
function CreateDatatableInput(rowId, propertyName, sourceJson){
    var input = document.createElement('input');
    input.value = sourceJson[rowId][propertyName];
    if(!input.value || input.value == "NaN"){
        input.style.backgroundColor = "Red";
    }
    input.classList = "w-100";
    input.setAttribute('data-playerId', rowId);
    input.setAttribute('data-property', propertyName);
    input.setAttribute('autocomplete', "off");
    input.onchange = () => {
        var id = input.getAttribute('data-playerId');
        var prop = input.getAttribute('data-property');
        var value = input.value;
        if(!input.value || input.value == "NaN"){
            input.style.backgroundColor = "Red";
        } else {
            input.style.backgroundColor = "rgb(210, 255, 210)";
        }
        sourceJson[id][prop] = value;
    }
    input.onfocus = () => {
        var id = input.getAttribute('data-playerId');
        var thisImage = document.getElementById(sourceJson[id].imageID);
        document.getElementById('dataTablePic').src = thisImage.src;
        document.getElementById('dataTablePic').style.display = "block";
    }
    return input;
}