function initializeMapScreen() {
    $("#miningMapImage").attr("href", BaseUrl('assets/Images/KM_Map_July_2024.png'));
    isMobileDevice = window.mobileCheck();
    $('#kmTopNav').hide();
    $('#mapTitle').hide();
    if (!mapIntialized) {
        buildLegend();

        buildMapControls();
        buildMapTools();

        buildStateRegionsFromData();
        buildMinesFromData();
        $('.mapMarker').hide(); //hide mines to begin with so they dont block mouseover events

        $('.stateRegion').on("mouseover", (e) => {
            rectMouseoverBase(e);
            previewStateBox(e, 80);
        });

        $('.stateRegion').on("mouseleave", (e) => {
            rectMouseleaveBase(e)
            hideStateBox(e, 80);
        });

        mapSvg = document.getElementById('miningMapSvg'); // Get the SVG element
        const { top, left, width, height } = mapSvg.getBoundingClientRect();
        console.log(top);
        screenHeight = window.innerHeight; //65 is title bar


        [, , mapOriginalWidth, mapOriginalHeight] = mapSvg.getAttribute("viewBox").split(" ").map(Number);
        mapSvg.setAttribute("viewBox", `${0}
                    ${screenHeight} 
                    ${mapOriginalWidth / (currentMapZoom)} 
                    ${mapOriginalHeight / (currentMapZoom)}`);
        mapSvg.addEventListener("mousemove", (event) => {
            if (pinsEnabled || HoldZoomLocation || zoomDisabled || isMobileDevice) return;
            const { top, left, width, height } = mapSvg.getBoundingClientRect();

            const eventTop = event.clientY - top;
            const eventLeft = event.clientX - left;

            mapSvg.setAttribute("viewBox", `${Math.max(eventLeft / width * mapOriginalWidth - (mapOriginalWidth / 12), 0)}
                    ${Math.max(eventTop / height * mapOriginalHeight - (mapOriginalHeight / 12), 0)} 
                    ${mapOriginalWidth / (currentMapZoom)} 
                    ${mapOriginalHeight / (currentMapZoom)}`);
        });
        mapSvg.addEventListener("click", (event) => {
            if (selectStateEnabled || pinsEnabled || isMobileDevice) return;
            toggleMapFreeze();
            startX = event.pageX;
            startY = event.pageY;
        });
        mapIntialized = true;
    }
    var mapHomeSvg = document.getElementById('MapHome');
    mapHomeSvg.setAttribute('x', MapHome.X);
    mapHomeSvg.setAttribute('y', MapHome.Y);
}

function closeMapScreen() {
    $('#kmTopNav').show();
    $('#mapTitle').show();
    window.location.href = "./#tools"
}
var mapIntialized = false;
var screenHeight;
var mapSvg;
var mapOriginalWidth, mapOriginalHeight;
var MapHome = {
    X: 1000,
    Y: 1000
}
var isMobileDevice = false;
var legendToggled = {
    'Orc': false,
    'Undead': false
};

//<rect class="SapphireMine State" data-id="Wiphan" x="231" y="185" width="68" opacity="0" height="86" fill="url(#RadialGradient0)"></rect>
function buildStateRegionsFromData() {
    var svgns = "http://www.w3.org/2000/svg";
    var svgHolder = document.getElementById('miningMapSvg');
    var stateFinalClasses = {};
    const stateClassesRows = stateClasses.split(/\r?\n/);
    for (index in stateClassesRows) {
        var columns = stateClassesRows[index].split(',').filter(x => x != "");
        stateFinalClasses[columns[0]] = columns.slice(1).join(" ") + (mapZoneInfoToLoad[columns[0]] != undefined ? " " + mapZoneInfoToLoad[columns[0]] : "");
    }
    console.log(stateFinalClasses);
    const csvRows = newStates.split(/\r?\n/);
    for (index in csvRows) {
        var columns = csvRows[index].split(',');

        if (columns.length < 3) continue;
        var xLoc = columns[0].trim();
        var yLoc = columns[1].trim();
        var name = columns[2].trim();
        var shape = columns[3].trim();

        //Faction
        if (stateFinalClasses[name].indexOf('Orc') > 0 && stateFinalClasses[name].indexOf('Undead') > 0) {
            var circle = document.createElementNS(svgns, 'circle');
            circle.setAttributeNS(null, 'data-id', name);
            circle.setAttributeNS(null, 'cx', xLoc);
            circle.setAttributeNS(null, 'cy', yLoc);
            circle.setAttributeNS(null, 'opacity', 100);
            if (stateFinalClasses[name].includes("1to9")) {
                circle.setAttributeNS(null, 'fill', "url(#RadialGradientOrcUndead1)");
            }
            if (stateFinalClasses[name].includes("10to19")) {
                circle.setAttributeNS(null, 'fill', "url(#RadialGradientOrcUndead2)");
            }
            if (stateFinalClasses[name].includes("21to30")) {
                circle.setAttributeNS(null, 'fill', "url(#RadialGradientOrcUndead3)");
            }
            if (stateFinalClasses[name].includes("31to39")) {
                circle.setAttributeNS(null, 'fill', "url(#RadialGradientOrcUndead4)");
            }
            circle.setAttributeNS(null, 'class', 'mapMarker Undead Orc');
            circle.setAttributeNS(null, 'r', 120);
            svgHolder.appendChild(circle);
        } else if (stateFinalClasses[name].indexOf('Orc') > 0) {
            var circle = document.createElementNS(svgns, 'circle');
            circle.setAttributeNS(null, 'data-id', name);
            circle.setAttributeNS(null, 'cx', xLoc);
            circle.setAttributeNS(null, 'cy', yLoc);
            circle.setAttributeNS(null, 'opacity', 100);
            if (stateFinalClasses[name].includes("1to9")) {
                circle.setAttributeNS(null, 'fill', "url(#RadialGradientOrc1)");
            }
            if (stateFinalClasses[name].includes("10to19")) {
                circle.setAttributeNS(null, 'fill', "url(#RadialGradientOrc2)");
            }
            if (stateFinalClasses[name].includes("21to30")) {
                circle.setAttributeNS(null, 'fill', "url(#RadialGradientOrc3)");
            }
            if (stateFinalClasses[name].includes("31to39")) {
                circle.setAttributeNS(null, 'fill', "url(#RadialGradientOrc4)");
            }
            circle.setAttributeNS(null, 'class', 'mapMarker Orc');
            circle.setAttributeNS(null, 'r', 120);
            svgHolder.appendChild(circle);
        } else if (stateFinalClasses[name].indexOf('Undead') > 0) {
            var circle = document.createElementNS(svgns, 'circle');
            circle.setAttributeNS(null, 'data-id', name);
            circle.setAttributeNS(null, 'cx', xLoc);
            circle.setAttributeNS(null, 'cy', yLoc);
            circle.setAttributeNS(null, 'opacity', 100);
            if (stateFinalClasses[name].includes("1to9")) {
                circle.setAttributeNS(null, 'fill', "url(#RadialGradientUndead1)");
            }
            if (stateFinalClasses[name].includes("10to19")) {
                circle.setAttributeNS(null, 'fill', "url(#RadialGradientUndead2)");
            }
            if (stateFinalClasses[name].includes("21to30")) {
                circle.setAttributeNS(null, 'fill', "url(#RadialGradientUndead3)");
            }
            if (stateFinalClasses[name].includes("31to39")) {
                circle.setAttributeNS(null, 'fill', "url(#RadialGradientUndead4)");
            }
            circle.setAttributeNS(null, 'class', 'mapMarker Undead');
            circle.setAttributeNS(null, 'r', 120);
            svgHolder.appendChild(circle);
        }
        //Capitols
        var capHeight = 150;
        var countyHeight = 120;
        if (stateFinalClasses[name].indexOf('T4StateCap') > 0){
            var heightWidth = capHeight;
            var iconUrl = 'Icons/t4capitol.png'; //e.g. Markers/Gold.png
    
            var img = document.createElementNS(svgns, 'image');
            img.setAttributeNS(null, 'class', "mapMarker Capitols");
            img.setAttributeNS(null, 'x', xLoc - (heightWidth / 2));
            img.setAttributeNS(null, 'y', yLoc - (heightWidth / 2));
            img.setAttributeNS(null, 'height', heightWidth);
            img.setAttributeNS(null, 'width', heightWidth);
            img.setAttributeNS(null, "href", BaseUrl('assets/' + iconUrl));
            //img.setAttributeNS(null, "data-id", type);
            svgHolder.appendChild(img);
        }
        if (stateFinalClasses[name].indexOf('T4CountyCap') > 0){
            var heightWidth = countyHeight;
            var iconUrl = 'Icons/t4county.png'; //e.g. Markers/Gold.png
    
            var img = document.createElementNS(svgns, 'image');
            img.setAttributeNS(null, 'class', "mapMarker Capitols");
            img.setAttributeNS(null, 'x', xLoc - (heightWidth / 2));
            img.setAttributeNS(null, 'y', yLoc - (heightWidth / 2));
            img.setAttributeNS(null, 'height', heightWidth);
            img.setAttributeNS(null, 'width', heightWidth);
            img.setAttributeNS(null, "href", BaseUrl('assets/' + iconUrl));
            //img.setAttributeNS(null, "data-id", type);
            svgHolder.appendChild(img);
        }
        if (stateFinalClasses[name].indexOf('T3StateCap') > 0){
            var heightWidth = capHeight;
            var iconUrl = 'Icons/t3capitol.png'; //e.g. Markers/Gold.png
    
            var img = document.createElementNS(svgns, 'image');
            img.setAttributeNS(null, 'class', "mapMarker Capitols");
            img.setAttributeNS(null, 'x', xLoc - (heightWidth / 2));
            img.setAttributeNS(null, 'y', yLoc - (heightWidth / 2));
            img.setAttributeNS(null, 'height', heightWidth);
            img.setAttributeNS(null, 'width', heightWidth);
            img.setAttributeNS(null, "href", BaseUrl('assets/' + iconUrl));
            //img.setAttributeNS(null, "data-id", type);
            svgHolder.appendChild(img);
        }
        if (stateFinalClasses[name].indexOf('T3CountyCap') > 0){
            var heightWidth = countyHeight;
            var iconUrl = 'Icons/t3county.png'; //e.g. Markers/Gold.png
    
            var img = document.createElementNS(svgns, 'image');
            img.setAttributeNS(null, 'class', "mapMarker Capitols");
            img.setAttributeNS(null, 'x', xLoc - (heightWidth / 2));
            img.setAttributeNS(null, 'y', yLoc - (heightWidth / 2));
            img.setAttributeNS(null, 'height', heightWidth);
            img.setAttributeNS(null, 'width', heightWidth);
            img.setAttributeNS(null, "href", BaseUrl('assets/' + iconUrl));
            //img.setAttributeNS(null, "data-id", type);
            svgHolder.appendChild(img);
        }
        if (stateFinalClasses[name].indexOf('T2StateCap') > 0){
            var heightWidth = capHeight;
            var iconUrl = 'Icons/t2capitol.png'; //e.g. Markers/Gold.png
    
            var img = document.createElementNS(svgns, 'image');
            img.setAttributeNS(null, 'class', "mapMarker Capitols");
            img.setAttributeNS(null, 'x', xLoc - (heightWidth / 2));
            img.setAttributeNS(null, 'y', yLoc - (heightWidth / 2));
            img.setAttributeNS(null, 'height', heightWidth);
            img.setAttributeNS(null, 'width', heightWidth);
            img.setAttributeNS(null, "href", BaseUrl('assets/' + iconUrl));
            //img.setAttributeNS(null, "data-id", type);
            svgHolder.appendChild(img);
        }
        if (stateFinalClasses[name].indexOf('T2CountyCap') > 0){
            var heightWidth = countyHeight;
            var iconUrl = 'Icons/t2county.png'; //e.g. Markers/Gold.png
    
            var img = document.createElementNS(svgns, 'image');
            img.setAttributeNS(null, 'class', "mapMarker Capitols");
            img.setAttributeNS(null, 'x', xLoc - (heightWidth / 2));
            img.setAttributeNS(null, 'y', yLoc - (heightWidth / 2));
            img.setAttributeNS(null, 'height', heightWidth);
            img.setAttributeNS(null, 'width', heightWidth);
            img.setAttributeNS(null, "href", BaseUrl('assets/' + iconUrl));
            //img.setAttributeNS(null, "data-id", type);
            svgHolder.appendChild(img);
        }

        var circle = document.createElementNS(svgns, 'circle');
        circle.setAttributeNS(null, 'data-id', name);
        circle.setAttributeNS(null, 'cx', xLoc);
        circle.setAttributeNS(null, 'cy', yLoc);
        circle.setAttributeNS(null, 'opacity', 0);
        circle.setAttributeNS(null, 'fill', "url(#RadialGradient0)");
        circle.setAttributeNS(null, 'class', 'stateRegion ' + (stateFinalClasses[name] ?? ""));
        circle.setAttributeNS(null, 'r', 120);
        //circle.setAttributeNS(null, 'style', 'fill: black; stroke: blue; stroke-width: 1px;');
        svgHolder.appendChild(circle);
    }
}

function rebaseMap() {
    mapSvg.setAttribute("viewBox", `0 ${0} ${mapOriginalWidth} ${mapOriginalHeight}`);
}
function buildMinesFromData() {
    var svgns = "http://www.w3.org/2000/svg";
    var svgHolder = document.getElementById('miningMapSvg');
    var stateFinalClasses = {};
    const markerRows = mapPinsToLoad.split(/\r?\n/);
    for (index in markerRows) {
        var columns = markerRows[index].split(',').filter(x => x != "");
        if (columns.length < 3) continue;

        var heightWidth = 80;
        var x = columns[0].trim();
        var y = columns[1].trim();
        var type = columns[3].trim(); //e.g. Gold
        var iconUrl = markerToImage[type]; //e.g. Markers/Gold.png
        var classes = columns.slice(3).join(" ");

        var img = document.createElementNS(svgns, 'image');
        img.setAttributeNS(null, 'class', classes + " mapMarker oreLocation");
        img.setAttributeNS(null, 'x', x - (heightWidth / 2));
        img.setAttributeNS(null, 'y', y - (heightWidth / 2));
        img.setAttributeNS(null, 'height', heightWidth);
        img.setAttributeNS(null, 'width', heightWidth);
        img.setAttributeNS(null, "href", BaseUrl('assets/' + iconUrl));
        img.setAttributeNS(null, "data-id", type);
        svgHolder.appendChild(img);
    }

    $('.mapMarker').on("mouseover", (e) => {
        previewStateBox(e, 20, true);
    });

    $('.mapMarker').on("mouseleave", (e) => {
        hideStateBox(e, 20);
    });
}
var mapLegendHidden = true;
function buildLegend() {
    var legendHolder = document.getElementById('floatingMapLegend');
    legendHolder.innerHTML = "";
    if (!mapLegendHidden) {
        const mapLegendRows = mapLegendItems.split(/\r?\n/);
        for (index in mapLegendRows) {
            var columns = mapLegendRows[index].split(',').filter(x => x != "");
            var name = columns[0];
            var classes = columns.slice(1).join(" ");
            var iconUrl = markerToImage[name]; //e.g. Markers/Gold.png

            var legendItem = document.createElement('img');
            if (legendToggled[name]) {
                classes += " selected";
            }
            legendItem.classList = "legendIcon " + classes;
            legendItem.src = BaseUrl('assets/' + iconUrl);
            legendItem.setAttribute("data-id", name);
            legendHolder.appendChild(legendItem);
        }
    }
    var close = document.createElement('button');
    close.classList = "legendIcon legendIconClose" + (mapLegendHidden == true ? " selected" : "")
    close.innerText = (mapLegendHidden == true ? "Show Legend" : "X")
    close.onclick = () => { mapLegendHidden = !mapLegendHidden; buildLegend(); }
    legendHolder.appendChild(close)

    $('.MapLegendItem').on("mouseenter", (e) => {
        rectMouseoverBase(e);
        hideStateBox(e);

        $("." + e.target.dataset.id + ".mapMarker").attr("opacity", "100");
        $("." + e.target.dataset.id + ".stateRegion").attr("opacity", "100");
        $("." + e.target.dataset.id + ".mapMarker").show();
    });
    $('.MapLegendItem').on("click", (e) => {
        if (legendToggled[e.target.dataset.id] == undefined || legendToggled[e.target.dataset.id] == false) {
            legendToggled[e.target.dataset.id] = true;
            e.target.classList.add('selected');
            if(isFaction[e.target.dataset.id]){
                toggleShowFactions();
                return;
            }
            $("." + e.target.dataset.id + ".mapMarker").attr("opacity", "100");
            $("." + e.target.dataset.id + ".mapMarker").show(); //Show the mines
            $("." + e.target.dataset.id + ".mapMarker").addClass("legendToggled");
            $("." + e.target.dataset.id + ".stateRegion").attr("opacity", "0");
            
        }
        else if (legendToggled[e.target.dataset.id] == true) {
            legendToggled[e.target.dataset.id] = false;
            e.target.classList.remove('selected');
            if(isFaction[e.target.dataset.id]){
                toggleShowFactions();
                return;
            }
            $("." + e.target.dataset.id + ".stateRegion").attr("opacity", "0");
            $("." + e.target.dataset.id + ".mapMarker").attr("opacity", "0");
            $("." + e.target.dataset.id + ".mapMarker").hide(); //Hide the mines so the invisible images don't block the state underneath
            $("." + e.target.dataset.id + ".mapMarker").removeClass("legendToggled");
        }
    });
    $('.MapLegendItem').on("mouseleave", (e) => {
        rectMouseleaveBase(e);
        $("." + e.target.dataset.id + ".stateRegion").attr("opacity", "0");
        if(isFaction[e.target.dataset.id]){
            toggleShowFactions();
            return;
        }
        if (legendToggled[e.target.dataset.id] == undefined || legendToggled[e.target.dataset.id] == false) {
            $("." + e.target.dataset.id + ".mapMarker").hide();
            $("." + e.target.dataset.id + ".mapMarker").attr("opacity", "0");
        }
        
    });
}
var isFaction = {
    'Orc': true,
    'Undead': true
}
function toggleShowFactions(){
        if(legendToggled['Orc'] == false && legendToggled['Undead'] == false){
            $("." + 'Orc' + ".stateRegion").attr("opacity", "0");
            $("." + 'Orc' + ".mapMarker").attr("opacity", "0");
            $("." + 'Orc' + ".mapMarker").hide(); //Hide the mines so the invisible images don't block the state underneath
            $("." + 'Orc' + ".mapMarker").removeClass("legendToggled");
            $("." + 'Undead' + ".stateRegion").attr("opacity", "0");
            $("." + 'Undead' + ".mapMarker").attr("opacity", "0");
            $("." + 'Undead' + ".mapMarker").hide(); //Hide the mines so the invisible images don't block the state underneath
            $("." + 'Undead' + ".mapMarker").removeClass("legendToggled");
        }
        else if(legendToggled['Orc'] == false && legendToggled['Undead'] == true) {
            $("." + 'Orc' + ".stateRegion").attr("opacity", "0");
            $("." + 'Orc' + ".mapMarker").attr("opacity", "0");
            $("." + 'Orc' + ".mapMarker").hide(); //Hide the mines so the invisible images don't block the state underneath
            $("." + 'Orc' + ".mapMarker").removeClass("legendToggled");
            $("." + 'Undead' + ".mapMarker").attr("opacity", "100");
            $("." + 'Undead' + ".mapMarker").show(); //Show the mines
            $("." + 'Undead' + ".mapMarker").addClass("legendToggled");
            $("." + 'Undead' + ".stateRegion").attr("opacity", "0");
        } else if(legendToggled['Orc'] == true && legendToggled['Undead'] == false) {
            $("." + 'Undead' + ".stateRegion").attr("opacity", "0");
            $("." + 'Undead' + ".mapMarker").attr("opacity", "0");
            $("." + 'Undead' + ".mapMarker").hide(); //Hide the mines so the invisible images don't block the state underneath
            $("." + 'Undead' + ".mapMarker").removeClass("legendToggled");
            $("." + 'Orc' + ".mapMarker").attr("opacity", "100");
            $("." + 'Orc' + ".mapMarker").show(); //Show the mines
            $("." + 'Orc' + ".mapMarker").addClass("legendToggled");
            $("." + 'Orc' + ".stateRegion").attr("opacity", "0");
        } else if(legendToggled['Orc'] == true && legendToggled['Undead'] == true){
            $("." + 'Orc' + ".mapMarker").attr("opacity", "100");
            $("." + 'Orc' + ".mapMarker").show(); //Show the mines
            $("." + 'Orc' + ".mapMarker").addClass("legendToggled");
            $("." + 'Orc' + ".stateRegion").attr("opacity", "0");
            $("." + 'Undead' + ".mapMarker").attr("opacity", "100");
            $("." + 'Undead' + ".mapMarker").show(); //Show the mines
            $("." + 'Undead' + ".mapMarker").addClass("legendToggled");
            $("." + 'Undead' + ".stateRegion").attr("opacity", "0");
        }
}
function buildMapControls() {
    var holder = document.getElementById('floatingMapControls');
    holder.innerHTML = "";

    var legendItem = document.createElement('div');
    legendItem.id = "mapZoomToggle";
    legendItem.classList = "row g-0 floatingMapControl";
    legendItem.innerText = "Disable Zoom"
    legendItem.onclick = () => { toggleMapZoom() }

    holder.appendChild(legendItem);

    var zoomIn = document.createElement('div');
    zoomIn.id = "mapZoomIn";
    zoomIn.classList = "row mx-auto mt-1 g-0 floatingMapControl  justify-content-center zoomButton";
    zoomIn.innerText = "Zoom\nIn"
    zoomIn.onclick = () => { increaseMapZoom() }

    holder.appendChild(zoomIn);

    var value = document.createElement('div');
    value.id = "mapZoomLevelLabel";
    value.classList = "row g-0 justify-content-center floatingMapControlLabel";
    value.innerText = currentMapZoom + "x";
    value.style.color = "green";
    holder.appendChild(value);

    var zoomOut = document.createElement('div');
    zoomOut.id = "mapZoomOut";
    zoomOut.classList = "row mx-auto g-0 floatingMapControl justify-content-center zoomButton";
    zoomOut.innerText = "Zoom\nOut"
    zoomOut.style.color = "gray";
    zoomOut.onclick = () => { decreaseMapZoom() }

    holder.appendChild(zoomOut);


    var home = document.createElement('div');
    home.id = "mapHome";
    home.classList = "row mx-auto mt-2 floatingMapControl justify-content-center mapHomeButton";
    home.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" fill="currentColor" class="bi bi-house" viewBox="0 0 16 16" id="IconChangeColor">
    <path fill-rule="evenodd" d="M2 13.5V7h1v6.5a.5.5 0 0 0 .5.5h9a.5.5 0 0 0 .5-.5V7h1v6.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 2 13.5zm11-11V6l-2-2V2.5a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 .5.5z" id="mainIconPathAttribute"></path>
    <path fill-rule="evenodd" d="M7.293 1.5a1 1 0 0 1 1.414 0l6.647 6.646a.5.5 0 0 1-.708.708L8 2.207 1.354 8.854a.5.5 0 1 1-.708-.708L7.293 1.5z" id="mainIconPathAttribute"/> 
</svg>`;
    home.style.color = "white";
    home.onclick = () => { mapGoHome() }
    holder.appendChild(home);

    if (!isMobileDevice) {

    }
    var freeze = document.createElement('div');
    freeze.id = "mapFreeze";
    freeze.classList = "row mx-auto mt-2 floatingMapControl justify-content-center freezeButton selected";
    freeze.innerText = "Following\nCursor";
    freeze.style.color = "white";
    if (!isMobileDevice) {
        freeze.onclick = () => { toggleMapFreeze() }

    }

    holder.appendChild(freeze);
    //X-PAD
    var xpadHolder = document.getElementById('floatingMapXpad');
    var xpad = document.createElement('div');
    xpad.classList = "row g-0";
    var tl = document.createElement('div');
    var tm = document.createElement('img');
    var tr = document.createElement('div');
    tl.classList = "col-4";
    tm.classList = "col-4 floatingMapXpadButton";
    tm.style.marginBottom = "-10px";
    tm.onclick = (e) => { e.preventDefault(); moveMap("up"); };
    tm.src = "assets/Images/up-arrow.png"
    tr.classList = "col-4";
    xpad.appendChild(tl);
    xpad.appendChild(tm);
    xpad.appendChild(tr);

    var ml = document.createElement('img');
    var mm = document.createElement('div');
    var mr = document.createElement('img');
    ml.classList = "col-4 floatingMapXpadButton";
    ml.src = "assets/Images/left-arrow.png"
    ml.onclick = (e) => { e.preventDefault(); moveMap("left"); };

    ml.style.marginLeft = "10px";
    mm.classList = "col-4 xpadCenter";
    mr.classList = "col-4 floatingMapXpadButton";
    mr.style.marginLeft = "-20px";
    mr.src = "assets/Images/right-arrow.png"
    mr.onclick = (e) => { e.preventDefault(); moveMap("right"); };

    xpad.appendChild(ml);
    xpad.appendChild(mm);
    xpad.appendChild(mr);

    var bl = document.createElement('div');
    var bm = document.createElement('img');
    var br = document.createElement('div');
    bl.classList = "col-4";
    bm.classList = "col-4 floatingMapXpadButton";
    bm.style.marginTop = "-10px";
    bm.src = "assets/Images/down-arrow.png"
    bm.onclick = (e) => { e.preventDefault(); moveMap("down"); };

    br.classList = "col-4";
    xpad.appendChild(bl);
    xpad.appendChild(bm);
    xpad.appendChild(br);

    xpadHolder.appendChild(xpad);

    if (isMobileDevice) {
        toggleMapFreeze(true);
        $(xpadHolder).show();
    }
}
function mapGoHome(toggleZoom = true) {
    if (toggleZoom) toggleMapZoom(false);
    const { top, left, width, height } = mapSvg.getBoundingClientRect();

    const eventTop = event.clientY - top;
    const eventLeft = event.clientX - left;

    mapSvg.setAttribute("viewBox", `${Math.max(MapHome.X - (mapOriginalWidth / (2 * currentMapZoom)), 0)}
                    ${Math.max(MapHome.Y - (mapOriginalHeight / (2 * currentMapZoom)) + ((((top + 30) / window.innerHeight) * mapOriginalHeight) * (2 / currentMapZoom)), 0)} 
                    ${mapOriginalWidth / (currentMapZoom)} 
                    ${mapOriginalHeight / (currentMapZoom)}`);
}
function moveMap(direction = "down") {
    console.log(direction);
    var viewbox = mapSvg.getAttribute("viewBox");
    var XYWidthHeight = viewbox.split(/\s+|,/);
    console.log(XYWidthHeight);
    var moveAmount = zoomDisabled ? 1000 : 1000 / currentMapZoom;
    switch (direction) {
        case "up":
            mapSvg.setAttribute("viewBox", `${XYWidthHeight[0]}
                            ${Math.max(0, XYWidthHeight[1] - moveAmount)}
                                    ${XYWidthHeight[2]} 
                    ${XYWidthHeight[3]}`);
            break;
        case "left":
            mapSvg.setAttribute("viewBox", `${Math.max(0, XYWidthHeight[0] - moveAmount)}
            ${XYWidthHeight[1]}
                    ${XYWidthHeight[2]} 
    ${XYWidthHeight[3]}`);
            break;
        case "right":
            mapSvg.setAttribute("viewBox", `${Math.round(XYWidthHeight[0]) + moveAmount}
            ${XYWidthHeight[1]}
                    ${XYWidthHeight[2]} 
    ${XYWidthHeight[3]}`);
            break;
        case "down":
            console.log(XYWidthHeight[1], moveAmount)
            mapSvg.setAttribute("viewBox", `${XYWidthHeight[0]}
            ${Math.round(XYWidthHeight[1]) + moveAmount}
                    ${XYWidthHeight[2]} 
    ${XYWidthHeight[3]}`);
            break;
        default:
            break;
    }
}
function buildMapTools() {
    var holder = document.getElementById('floatingMapTools');
    holder.innerHTML = "";

    var legendItem = document.createElement('div');
    legendItem.id = "mapToolsToggle";
    legendItem.classList = "row g-0 floatingMapControl mapToolsButton";
    legendItem.innerText = "Hide Tools"
    legendItem.onclick = (e) => { e.preventDefault(); toggleMapTools() }
    holder.appendChild(legendItem);

    var tools = document.getElementById('mapTools');
    var button = document.getElementById('mapToolsToggle');
    button.innerText = "Show Tools";
    button.classList.add('selected');
    tools.style.display = "none";
}

var zoomDisabled = false;
function toggleMapZoom(overide = null) {
    zoomDisabled = overide ?? !zoomDisabled;
    if (pinsEnabled && !zoomDisabled) {
        enablePins(false);
    }
    var button = document.getElementById('mapZoomToggle');
    if (zoomDisabled) {
        button.innerText = "Zoom Disabled";
        button.classList.remove('selected');
        rebaseMap();
    } else {
        button.innerText = "Zoom Active";
        button.classList.add('selected');
        mapGoHome(false);
    }
}

var HoldZoomLocation = false;
function toggleMapFreeze(override = null) {
    HoldZoomLocation = override ?? !HoldZoomLocation;
    var button = document.getElementById('mapFreeze');
    var xpad = document.getElementById('floatingMapXpad');
    if (HoldZoomLocation) {
        $('#floatingMapXpad').show();
        button.classList.remove("selected");
        button.innerText = "Map\nLocked";
    } else {
        $('#floatingMapXpad').hide();
        button.classList.add("selected");
        button.innerText = "Following\nCursor";
    }
}

var toolsHidden = true;
function toggleMapTools() {
    toolsHidden = !toolsHidden;
    var tools = document.getElementById('mapTools');
    var button = document.getElementById('mapToolsToggle');
    if (toolsHidden) {
        button.innerText = "Show Tools";
        button.classList.add('selected');
        tools.style.display = "none";
        rebaseMap();
        if (pinsEnabled) {
            enablePins();
        }
        if (selectStateEnabled) {
            selectStates();
        }
    } else {
        button.innerText = "Hide Tools";
        tools.style.display = "flex";
        button.classList.remove('selected');
    }
}

function rectMouseoverBase(e) {
    e.target.setAttributeNS(null, "opacity", "100")
    //e.target.setAttributeNS(null, "rx", "15")
}
function rectMouseleaveBase(e) {
    if (!e.target.classList.contains('legendToggled')) e.target.setAttributeNS(null, "opacity", "0")
}

var currentMapZoom = 2;
function increaseMapZoom() {
    console.log(currentMapZoom);
    currentMapZoom = Math.min(10, currentMapZoom + 1);
    var label = document.getElementById('mapZoomLevelLabel');
    label.innerText = currentMapZoom + "x";
    var button = document.getElementById('mapZoomIn');
    if (currentMapZoom == 10) {
        button.style.color = "gray";
    } else {
        button.style.color = "white";
    }
    var buttonOut = document.getElementById('mapZoomOut');
    if (currentMapZoom == 2) {
        buttonOut.style.color = "gray";
    } else {
        buttonOut.style.color = "white";
    }
    toggleMapFreeze(true);
    mapGoHome();
}
function decreaseMapZoom() {
    currentMapZoom = Math.max(2, currentMapZoom - 1);
    var label = document.getElementById('mapZoomLevelLabel');
    label.innerText = currentMapZoom + "x";
    var buttonOut = document.getElementById('mapZoomOut');
    if (currentMapZoom == 2) {
        buttonOut.style.color = "gray";
    } else {
        buttonOut.style.color = "white";
    }
    var button = document.getElementById('mapZoomIn');
    if (currentMapZoom == 10) {
        button.style.color = "gray";
    } else {
        button.style.color = "white";
    }
    toggleMapFreeze(true);
    mapGoHome();
}

//MAP
function previewStateBox(e, archorSize = 60, hideIfInvisible = false) {
    if (hideIfInvisible && e.target.getAttributeNS(null, "opacity") == "0") return;
    var zoomFactor = zoomDisabled ? 1 : currentMapZoom;
    const stateheight = archorSize * (zoomFactor) / 2;
    const stateWidth = archorSize * (zoomFactor) / 2;
    document.getElementById('statePreviewBox').style.left = Math.min($(e.target).offset().left + stateheight, $(window).width() - 215);
    if ($(e.target).offset().top + 160 > window.outerHeight - 300) {
        document.getElementById('statePreviewBox').style.top = $(e.target).offset().top - 120;
    } else {
        document.getElementById('statePreviewBox').style.top = $(e.target).offset().top + stateheight;
    }
    var classes = e.target.classList.toString().split(" ");
    document.getElementById('statePreviewName').innerText = e.target.dataset?.id ?? "Unnamed";
    document.getElementById('statePreviewBox').style.display = "flex";
    var imageHolder = document.getElementById('statePreviewResourceImage');
    imageHolder.innerHTML = "";
    var innerTextSoFar = [];
    var imageWidths = "66px";

    document.getElementById('statePreviewNameIcon').innerHTML = "";
    if (classes.includes("T4StateCap")) {
        var img = document.createElement('img');
        img.style.width = imageWidths;
        img.src = BaseUrl("assets/Icons/" + "t4capitol" + ".png");
        imageHolder.appendChild(img);
        innerTextSoFar.push("T4 State Capitol");
    }
    if (classes.includes("T4CountyCap")) {
        var img = document.createElement('img');
        img.style.width = imageWidths;
        img.src = BaseUrl("assets/Icons/" + "t4county" + ".png");
        imageHolder.appendChild(img);
        innerTextSoFar.push("T4 County Capitol");
    }
    if (classes.includes("T3StateCap")) {
        var img = document.createElement('img');
        img.style.width = imageWidths;
        img.src = BaseUrl("assets/Icons/" + "t3capitol" + ".png");
        imageHolder.appendChild(img);
        innerTextSoFar.push("T3 State Capitol");
    }
    if (classes.includes("T3CountyCap")) {
        var img = document.createElement('img');
        img.style.width = imageWidths;
        img.src = BaseUrl("assets/Icons/" + "t3county" + ".png");
        imageHolder.appendChild(img);
        innerTextSoFar.push("T3 County Capitol");
    }
    if (classes.includes("T2StateCap")) {
        var img = document.createElement('img');
        img.style.width = imageWidths;
        img.src = BaseUrl("assets/Icons/" + "t2capitol" + ".png");
        imageHolder.appendChild(img);
        innerTextSoFar.push("T2 State Capitol");
    }
    if (classes.includes("T2CountyCap")) {
        var img = document.createElement('img');
        img.style.width = imageWidths;
        img.src = BaseUrl("assets/Icons/" + "t2county" + ".png");
        imageHolder.appendChild(img);
        innerTextSoFar.push("T2 County Capitol");
    }

    if (classes.includes("1to9")) {
        innerTextSoFar.push("Level 1 to 9 Enemies");
    }
    if (classes.includes("10to19")) {
        innerTextSoFar.push("Level 10 to 19 Enemies");
    }
    if (classes.includes("21to30")) {
        innerTextSoFar.push("Level 21 to 30 Enemies");
    }
    if (classes.includes("31to39")) {
        innerTextSoFar.push("Level 31 to 39 Enemies");
    }
    if (classes.includes("Orc")) {
        var img = document.createElement('img');
        img.style.width = imageWidths;
        img.src = BaseUrl("assets/Icons/" + "orc" + ".webp");
        imageHolder.appendChild(img);
    }
    if (classes.includes("Undead")) {
        var img = document.createElement('img');
        img.style.width = imageWidths;
        img.src = BaseUrl("assets/Icons/" + "undead" + ".webp");
        imageHolder.appendChild(img);
    }
    if (classes.includes("GoldMine")) {
        var img = document.createElement('img');
        img.style.width = imageWidths;
        img.src = BaseUrl("assets/Markers/Gold.png");
        document.getElementById('statePreviewNameIcon').appendChild(img);
    }
    if (classes.includes("SteelMine")) {
        var img = document.createElement('img');
        img.style.width = imageWidths;
        img.src = BaseUrl("assets/Icons/" + "Steelmine" + ".webp");
        imageHolder.appendChild(img);
        innerTextSoFar.push("Steel Mine");
    }
    if (classes.includes("MercuryMine")) {
        var img = document.createElement('img');
        img.style.width = imageWidths;
        img.src = BaseUrl("assets/Icons/" + "Mercurymine" + ".webp");
        imageHolder.appendChild(img);
        innerTextSoFar.push("Mercury Mine");
    }
    if (classes.includes("SapphireMine")) {
        var img = document.createElement('img');
        img.style.width = imageWidths;
        img.src = BaseUrl("assets/Icons/" + "Sapphiremine" + ".webp");
        imageHolder.appendChild(img);
        innerTextSoFar.push("Sapphire Mine");
    }
    if (classes.includes("IronMine")) {
        var img = document.createElement('img');
        img.style.width = imageWidths;
        img.src = BaseUrl("assets/Icons/" + "Ironmine" + ".webp");
        imageHolder.appendChild(img);
        innerTextSoFar.push("Iron Mine");
    }
    if (classes.includes("EmeraldMine")) {
        var img = document.createElement('img');
        img.style.width = imageWidths;
        img.src = BaseUrl("assets/Icons/" + "Emeraldmine" + ".webp");
        imageHolder.appendChild(img);
        innerTextSoFar.push("Emerald Mine");
    }
    if (classes.includes("RubyMine")) {
        var img = document.createElement('img');
        img.style.width = imageWidths;
        img.src = BaseUrl("assets/Icons/" + "Rubymine" + ".webp");
        imageHolder.appendChild(img);
        innerTextSoFar.push("Ruby Mine");
    }
    if (classes.includes("SulfurMine")) {
        var img = document.createElement('img');
        img.style.width = imageWidths;
        img.src = BaseUrl("assets/Icons/" + "Sulfurmine" + ".webp");
        imageHolder.appendChild(img);
        innerTextSoFar.push("Sulfur Mine");
    }
    if (classes.includes("BronzeMine")) {
        var img = document.createElement('img');
        img.style.width = imageWidths;
        img.src = BaseUrl("assets/Icons/" + "Bronzemine" + ".webp");
        imageHolder.appendChild(img);
        innerTextSoFar.push("Bronze Mine");
    }
    if (classes.includes("SaltMine")) {
        var img = document.createElement('img');
        img.style.width = imageWidths;
        img.src = BaseUrl("assets/Icons/" + "Saltmine" + ".webp");
        imageHolder.appendChild(img);
        innerTextSoFar.push("Salt Mine");
    }
    if (classes.includes("MysteriousMine")) {
        var img = document.createElement('img');
        img.style.width = imageWidths;
        img.src = BaseUrl("assets/Icons/" + "Mysteriousore" + ".webp");
        imageHolder.appendChild(img);
        innerTextSoFar.push("Mysterious Mine");
    }

    document.getElementById('statePreviewTextContaier').innerText = innerTextSoFar.join("\n");
}
function hideStateBox(e) {
    document.getElementById('statePreviewBox').style.display = "none";
    document.getElementById('statePreviewBox').blur();
}
function getOffset(el) {
    const rect = el.getBoundingClientRect();
    return {
        left: rect.left + window.scrollX,
        top: rect.top + window.scrollY
    };
}
var pinsEnabled = false;
function enablePins(overrideState = null) {
    if (overrideState != null) {
        pinsEnabled = !overrideState;
    }
    if (overrideState != false) {
        selectStates(false);
    }
    if (pinsEnabled) {
        $('#enablePinsButton').removeClass('selected');
        $('.pinToolbox').css("display", "none");
        $('.pinToolboxButton').css("display", "none");
        document.getElementById('miningMapSvg').removeEventListener("click", addPinToMap);
        pinsEnabled = false;
    } else {
        toggleMapZoom(!pinsEnabled);
        $('#enablePinsButton').addClass('selected');
        $('.pinToolbox').css("display", "flex");
        $('.pinToolboxButton').css("display", "block");
        document.getElementById('miningMapSvg').addEventListener("click", addPinToMap);
        pinsEnabled = true;
    }
}
function printPins() {
    var csv = "";
    $('.svgPins').each((key, element) => {
        var row = "";
        row += element.cx.animVal.value + ", ";
        row += element.cy.animVal.value + ", ";
        row += findClosestState(element.cx.animVal.value, element.cy.animVal.value) + ", "
        row += element.classList.toString().split(' ').slice(1).join(", ") + ", ";
        row += element.dataset.id;
        csv += row + "\n";
    });
    console.log(csv);
    copyTextToClipboard(csv.toString());
}

function printStates() {
    var csv = "";
    var states = [];
    $('.SelectedState').each((key, element) => {
        console.log(element.getAttributeNS(null, 'fill') == "url(#RadialGradient0)");
        switch (element.getAttributeNS(null, 'fill')) {
            case "url(#RadialGradient0)":
                states.push(element.dataset.id + " - White");
                break;
            case "url(#RadialGradient1)":
                states.push(element.dataset.id + " - Blue");
                break;
            case "url(#RadialGradient2)":
                states.push(element.dataset.id + " - Green");
                break;
            case "url(#RadialGradient3)":
                states.push(element.dataset.id + " - Orange");
                break;
            case "url(#RadialGradient4)":
                states.push(element.dataset.id + " - Pink");
                break;
            case "url(#RadialGradient5)":
                states.push(element.dataset.id + " - Red");
                break;
            default:
                states.push(element.dataset.id + " N/A");
        }
    });
    csv = states.join(", ");
    console.log(csv);
    copyTextToClipboard(csv.toString());
}
function addPinToMap(event) {
    var svgHolder = document.getElementById('miningMapSvg');
    var imageBg = document.getElementById('miningMapImage');
    var offsets = getOffset(imageBg)
    var width = "5000", height = "5256";
    var windowWidth = $(window).width() - offsets.left - offsets.left;
    var svgLocX = (width / (windowWidth)) * (event.clientX - offsets.left);
    var svgLocY = (width / (windowWidth)) * (event.clientY - offsets.top);
    if (svgLocX < 0 || svgLocX > width || svgLocY < 0 || svgLocY > height) {
        return;
    }
    var pinTitle = document.getElementById('pinTitle').value;
    //console.log(event.clientX, event.clientY, svgLocX, svgLocY)
    var svgns = "http://www.w3.org/2000/svg";

    var circle = document.createElementNS(svgns, 'circle');
    circle.setAttributeNS(null, 'id', "Pin" + ++addedPinCount);
    circle.setAttributeNS(null, 'data-id', pinTitle);
    circle.setAttributeNS(null, 'cx', svgLocX);
    circle.setAttributeNS(null, 'cy', svgLocY);
    switch (selectedPin) {
        case 0:
            circle.setAttributeNS(null, 'class', 'svgPins cicle0');
            circle.setAttributeNS(null, 'r', 20);
            circle.setAttributeNS(null, 'style', 'fill: black; stroke: blue; stroke-width: 1px;');
            break;
        case 1:
            circle.setAttributeNS(null, 'class', 'svgPins cicle1');
            circle.setAttributeNS(null, 'r', 20);
            circle.setAttributeNS(null, 'style', 'fill: transparent; stroke: red; stroke-width: 5px;');
            break;
        case 2:
            circle.setAttributeNS(null, 'class', 'svgPins cicle2');
            circle.setAttributeNS(null, 'r', 3);
            circle.setAttributeNS(null, 'style', 'fill: transparent; stroke: red; stroke-width: 5px;');
            break;
        case 3:
            var mapHome = document.getElementById('MapHome')
            mapHome.setAttribute('x', svgLocX - 50);
            mapHome.setAttribute('y', svgLocY - 50);
            MapHome.X = svgLocX - 50;
            MapHome.Y = svgLocY - 50;
            saveState();
            break;
    }

    svgHolder.appendChild(circle);
}
var selectedPin = 0;
var addedPinCount = 0;
function selectPin(num) {
    selectedPin = num;
    $('.pinOption').removeClass('selected');
    $('.pinOption').eq(num).addClass('selected');
}
var selectedColor = 0;
function selectStateColor(color) {
    selectedColor = color;
    $('.selectOption').removeClass('selected');
    $('.selectOption').eq(color).addClass('selected');
}
var selectStateEnabled = false;
function selectStates(overrideState = null) {
    if (overrideState != null) {
        selectStateEnabled = !overrideState;
    }
    if (overrideState != false) {
        enablePins(false);
    }
    if (selectStateEnabled) {
        $('#selectStatesButton').removeClass('selected');
        $('.selectToolboxButton').css("display", "none");
        $('.selectStatesToolbox').css("display", "none");

        $(".stateRegion").on("click", selectThisState).off("click");
        selectStateEnabled = false;
    } else {
        $('#selectStatesButton').addClass('selected');
        $('.selectToolboxButton').css("display", "block");
        $('.selectStatesToolbox').css("display", "block");
        $(".stateRegion").on("click", selectThisState).on("click");
        selectStateEnabled = true;
    }
}
function resetStatesSelection() {
    $('.State').removeClass("SelectedState");
}
function selectThisState(event) {
    var thisState = $(event.target);
    console.log(thisState);
    if (thisState.hasClass('SelectedState')) {
        thisState.removeClass("SelectedState");
        event.target.setAttributeNS(null, "fill", 'url(#RadialGradient0)');
    } else {
        thisState.addClass("SelectedState");
        event.target.setAttributeNS(null, "fill", 'url(#RadialGradient' + selectedColor + ")");
    }
}
function removeLastPin() {
    try {
        document.getElementById("Pin" + addedPinCount).remove();
        addedPinCount--;
    } catch {
        alert('No pins left!');
    }
}
function htmlToElement(html) {
    var template = document.createElement('template');
    html = html.trim(); // Never return a text node of whitespace as the result
    template.innerHTML = html;
    return template.content.firstChild;
}
function printMap() {
    var targ = $('#mapSheet')[0];
    const screenshotTarget = document.body;

    html2canvas(targ, {
        useCORS: true, //By passing this option in function Cross origin images will be rendered properly in the downloaded version of the PDF
        onrendered: function (canvas) {
            //your functions here
        }
    }).then((canvas) => {
        upload(canvas);
    });
}