function prepare() {
    canvasElement.toBlob((blob) => {
        const file = new File([blob], "mycanvas.png");
        const dT = new DataTransfer();
        dT.items.add(file);
        document.getElementById("Image1").files = dT.files;
    });
}
async function upload(canvas, targetWebhook, optionalMessage, optionalTitle) {
    console.log("upload to imgur");
    var result = await new Promise(resolve => canvas.toBlob(blob => {
        const file = new File([blob], "mycanvas.png");
        const dT = new DataTransfer();
        dT.items.add(file);
        document.getElementById("Image1").files = dT.files;
        resolve(blob);
    }));
    var ImageInput = document.getElementById('Image1');

    var file = document.getElementById("Image1").files[0];
    // Reject big files
    if (file.size > $(ImageInput).data("max-size") * 1024) {
        console.log("Please select a smaller file");
        return false;
    }

    // Replace ctrlq with your own API key
    var apiUrl = 'https://imgur-apiv3.p.rapidapi.com/3/image';
    var apiKey = 'dab758ab3fmshb7a86edd8d4fc76p14fef6jsn7c4929de69fe';

    var formData = new FormData();
    formData.append("image", file);

    var settings = {
        "async": true,
        "crossDomain": true,
        "url": apiUrl,
        "method": "POST",
        "datatype": "json",
        "headers": {
            "Authorization": "Client-ID d977a7cc9464eca",
            "x-rapidapi-key": apiKey,
            "x-rapidapi-host": "imgur-apiv3.p.rapidapi.com"
        },
        "processData": false,
        "contentType": false,
        "data": formData,
        beforeSend: function (xhr) {
            console.log("Uploading | ä¸ä¼ ä¸­");
        },
        success: function (res) {
            console.log("success");
            var imgurlink = res.data.link;
            sendArmyConfigurationImageToDiscord(imgurlink, targetWebhook, optionalMessage, optionalTitle);
        },
        error: function () {
            alert("Failed | ä¸ä¼ å¤±è´¥");
        }
    }
    $.ajax(settings).done(function (response) {
        console.log("Done | æå");
    });
}