
function PaintingUrl(imageName) {
    return 'https://parrot6.com/shop/paintings/' + imageName + ".jpg";
}

const AvailableSizes = {
    'All': "All",
    '12" Trays': "12t",
    '10" Trays': "10t",
    '24x24" Canvas': "24x24",
    '18x24" Canvas': "18x24",
    '16x20" Canvas': "16x20",
    '14x14" Canvas': "14x14",
    '12x36" Canvas': "12x36",
    '12x24" Canvas': "12x24",
    '12x16" Canvas': "12x16",
    '12x12" Canvas': "12x12",
    '10x20" Canvas': "10x20",
    "UV Blacklight": "uv",
    '16" Round': "16Round",
    'Other': "Other"
}

function flipJson(json) {
    var newJson = {};
    for(var key in json){
        newJson[json[key]] = key;
    }
    return newJson;
}

var adHtml = `
<div id="parrot6ad">
<h6 class="text-center w-100 mx-0 mb-0"><a id="parrot6adTitle" style="color: white" target="_blank"
        href="https://parrot6.com/shop/#product/58">Sale Of The Day</a></h6>
<img id="parrot6adImage" class="w-100">
<h6 class="text-center w-100 mx-0 mb-0"><a id="parrot6adCatagories" style="color: white" target="_blank"
    href="https://parrot6.com/shop/#product/58">Sale Of The Day</a></h6>
</div>`

