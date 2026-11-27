var selectedSticker;
var isDrawing = false;

const sizeElement = document.querySelector("#sizeRange");
let size = sizeElement.value;
sizeElement.oninput = (e) => {
  size = e.target.value;
};

const colorElement = document.getElementsByName("colorRadio");
let color;
colorElement.forEach((c) => {
  if (c.checked) color = c.value;
});
colorElement.forEach((c) => {
  c.onclick = () => {
    selectSticker("assets/brush.png");
    color = c.value;
  };
});

function startUp(){
    selectedSticker = document.getElementById("target").src;
    canvasElement = document.getElementById("testPic");
    context = canvasElement.getContext("2d");
    initializeDrawPreviewTitan();
    canvasElement.onmousedown = (e) => {
        var rect = canvasElement.getBoundingClientRect();
        if(selectedSticker == "assets/brush.png"){
            isDrawing = true;
            context.beginPath();
            context.lineWidth = size;
            context.strokeStyle = color;
            context.lineJoin = "round";
            context.lineCap = "round";
            context.moveTo(e.clientX-rect.left, e.clientY-rect.top);
        } else {
            var sticker = new Image();
            sticker.onload = function() {
                console.log(this);
                context.drawImage(this, e.clientX-rect.left-27, e.clientY-rect.top-27, 50, 50);
                // At this point, the image is fully loaded
                // So do your thing!
            };
            sticker.src = selectedSticker;
        }
        }; 
          
          canvasElement.onmousemove = (e) => {
            if (isDrawing) {      
              var rect = canvasElement.getBoundingClientRect();
              context.lineTo(e.clientX-rect.left, e.clientY-rect.top);
              context.stroke();
            }
          };
          
          canvasElement.onmouseup = function () {
            isDrawing = false;
            context.closePath();
          };
}

function selectSticker(string){
    selectedSticker = string;
    document.getElementById('selectionStickerView').src = selectedSticker;
}
function initializeDrawPreviewTitan(){
    var img2 = new Image(); // Create new img element
    img2.onload = function() {
        console.log(this);
        context.drawImage(this, 0, 0);
        // At this point, the image is fully loaded
        // So do your thing!
    };
    img2.src = "assets/"+clanCurrentRaid.CurrentTitan.Name + ".png"; // Set source path
}


var canvasElement;
function drawOnImage(image = null) {
  canvasElement = document.getElementById("canvas");
  
  const context = canvasElement.getContext("2d");
  
  // if an image is present,
  // the image passed as parameter is drawn in the canvas
  if (image) {
    const imageWidth = image.width;
    const imageHeight = image.height;
    
    // rescaling the canvas element
    canvasElement.width = imageWidth;
    canvasElement.height = imageHeight;
    
    context.drawImage(image, 0, 0, imageWidth, imageHeight);
  }
  
  const clearElement = document.getElementById("clear");
  clearElement.onclick = () => {
    context.clearRect(0, 0, canvasElement.width, canvasElement.height);
  };
  
  let isDrawing;
  canvasElement.onmousedown = (e) => {
    isDrawing = true;
    context.beginPath();
    context.lineWidth = size;
    context.strokeStyle = color;
    context.lineJoin = "round";
    context.lineCap = "round";
    context.moveTo(e.clientX, e.clientY);
  };
  
  canvasElement.onmousemove = (e) => {
    if (isDrawing) {      
      context.lineTo(e.clientX, e.clientY);
      context.stroke();
    }
  };
  
  canvasElement.onmouseup = function () {
    isDrawing = false;
    context.closePath();
  };
}
