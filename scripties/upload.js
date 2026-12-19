// RapidAPI key for the Imgur proxy (Matthew's KM-Companion app key),
// exposed as a global on purpose: the Alliance Portal reads the key
// from THIS loaded copy (allianceImgurKey in alliancePortalController.js).
// It must never be scraped by fetching scripties/upload.js at runtime —
// the host pins stale bytes at the untagged URL, which served the
// pre-v1.144 foreign key on live long after the file was fixed.
var KmImgurApiKey = 'dab758ab3fmshb7a86edd8d4fc76p14fef6jsn7c4929de69fe';

function prepare() {
    canvasElement.toBlob((blob) => {
        const file = new File([blob], "mycanvas.png");
        const dT = new DataTransfer();
        dT.items.add(file);
        document.getElementById("Image1").files = dT.files;
    });
}
// extra.onImage(link): called with the Imgur link instead of the default
// post (scripties/discordShare.js posts it itself).
async function upload(canvas, targetWebhook, optionalMessage, optionalTitle, extra) {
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
        if (!(extra && typeof extra.onError === 'function')) alert("That picture is too big to share. Try sharing less at once.");
        return false;
    }

    var apiUrl = 'https://imgur-apiv3.p.rapidapi.com/3/image';
    var apiKey = KmImgurApiKey;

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
            if (extra && typeof extra.onImage === 'function') extra.onImage(imgurlink);
            else sendArmyConfigurationImageToDiscord(imgurlink, targetWebhook, optionalMessage, optionalTitle);
        },
        error: function () {
            if (extra && typeof extra.onError === 'function') { extra.onError(); return; }
            alert("Failed | ä¸ä¼ å¤±è´¥");
        }
    }
    $.ajax(settings).done(function (response) {
        console.log("Done | æå");
    });
}