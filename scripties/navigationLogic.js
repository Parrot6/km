var TabRouter = Backbone.Router.extend({
    routes: {//List of URL routes with the corresponding function name which will get called when user will visit a page having URL containing this route
        "icons": "icons",    // localhost:8080/#list
        "": "icons",
        "list": "list",  // localhost:8080/#search/saurav
        "nobles": "nobles",
        "nobles/:compareID": "nobles",  // localhost:8080/#search/kiwis/p7
        "uploadScreenshot": "uploadScreenshot",
        "trading": "trading",
        "alliance": "alliance",
        "tools": "tools",
        "nursery": "nursery",
        "multiSim": "multiSim",
        "recordBabies": "recordBabies",
        "researchTree": "researchTree",
        "buildingCosts": "buildingCosts",
        "craftPlanner": "craftPlanner",
        "dungeons": "dungeons",
        "enemies": "enemies",
        "army": "army",
        "champions": "champions",
        "base": "base",
        "map": "map",
        "tools/:tool": "tools",
        "noblesOnline": "noblesOnline",
        "wiki": "wiki",
        "uploadProfile": "uploadProfile",
        "shardStats": "shardStats",
        "contactMe": "contactMe",
        "advancedSettings": "advancedSettings",
        "resourcePlanner": "resourcePlanner",
        "myResources": "myResources",
        "coloredText": "coloredText"
    },
    icons: function () {
        resetButtons();
        document.getElementById('icons').classList.add("active");
        document.getElementById('iconsSheet').style.display = "block";
        document.getElementById('iconsSheet').classList.add("active");
    },
    list: function () {
        resetButtons();
        document.getElementById('list').classList.add("active");
        document.getElementById('listSheet').style.display = "block";
        document.getElementById('listSheet').classList.add("active");
    },
    nobles: function (compareID) {
        resetButtons();
        initializeNoblesScreen();
        document.getElementById('nobles').classList.add("active");
        document.getElementById('noblesSheet').style.display = "block";
        document.getElementById('noblesSheet').classList.add("active");
        if(compareID){
            loadNobleToCompare(compareID);
        } else {
        }
    },
    uploadScreenshot: function () {
        resetButtons();
        initializeUploadScreenshot();
        document.getElementById('uploadScreenshot').classList.add("active");
        document.getElementById('uploadScreenshotSheet').style.display = "block";
        document.getElementById('uploadScreenshotSheet').classList.add("active");
    },
    uploadProfile: function () {
        resetButtons();
        initializeUploadProfile();
        document.getElementById('uploadProfile').classList.add("active");
        document.getElementById('uploadProfileSheet').style.display = "block";
        document.getElementById('uploadProfileSheet').classList.add("active");
    },
    shardStats: function () {
        resetButtons();
        initializeShardStatsScreen();
        document.getElementById('shardStats').classList.add("active");
        document.getElementById('shardStatsSheet').style.display = "block";
        document.getElementById('shardStatsSheet').classList.add("active");
    },
    trading: function () {
        resetButtons();
        initializeTradingScreen();
        document.getElementById('trading').classList.add("active");
        document.getElementById('tradingSheet').style.display = "block";
        document.getElementById('tradingSheet').classList.add("active");
    },
    alliance: function () {
        resetButtons();
        initializeAllianceScreen();
        document.getElementById('alliance').classList.add("active");
        document.getElementById('allianceSheet').style.display = "block";
        document.getElementById('allianceSheet').classList.add("active");
    },
    base: function () {
        resetButtons();
        initializeBaseScreen();

        document.getElementById('base').classList.add("active");
        document.getElementById('baseSheet').style.display = "block";
        document.getElementById('baseSheet').classList.add("active");
    },
    army: function () {
        resetButtons();
        initializeArmyScreen();

        document.getElementById('army').classList.add("active");
        document.getElementById('armySheet').style.display = "block";
        document.getElementById('armySheet').classList.add("active");
    },
    champions: function () {
        resetButtons();
        initializeChampionInventoryScreen();

        document.getElementById('champions').classList.add("active");
        document.getElementById('championsSheet').style.display = "block";
        document.getElementById('championsSheet').classList.add("active");
    },
    map: function () {
        resetButtons();
        initializeMapScreen();
        document.getElementById('map').classList.add("active");
        document.getElementById('mapSheet').style.display = "block";
        document.getElementById('mapSheet').classList.add("active");
    },
    recordBabies: function(){
        resetButtons();
        if (typeof initializeRecordedBabies === 'function') initializeRecordedBabies();

        document.getElementById('recordBabies').classList.add("active");
        document.getElementById('recordBabiesSheet').style.display = "block";
        document.getElementById('recordBabiesSheet').classList.add("active");
    },
    researchTree: function(){
        resetButtons();
        document.getElementById('researchTree').classList.add("active");
        document.getElementById('researchTreeSheet').style.display = "block";
        document.getElementById('researchTreeSheet').classList.add("active");
        if (typeof initializeResearchTree === 'function') initializeResearchTree();
    },
    buildingCosts: function(){
        resetButtons();
        document.getElementById('buildingCosts').classList.add("active");
        document.getElementById('buildingCostsSheet').style.display = "block";
        document.getElementById('buildingCostsSheet').classList.add("active");
        if (typeof initializeBuildingCosts === 'function') initializeBuildingCosts();
    },
    craftPlanner: function(){
        resetButtons();
        var btn = document.getElementById('craftPlanner');
        if (btn) btn.classList.add("active");
        document.getElementById('craftPlannerSheet').style.display = "block";
        document.getElementById('craftPlannerSheet').classList.add("active");
        if (typeof initializeCraftPlanner === 'function') initializeCraftPlanner();
    },
    dungeons: function(){
        resetButtons();
        var btn = document.getElementById('dungeons');
        if (btn) btn.classList.add("active");
        document.getElementById('dungeonsSheet').style.display = "block";
        document.getElementById('dungeonsSheet').classList.add("active");
        if (typeof initializeDungeons === 'function') initializeDungeons();
    },
    enemies: function(){
        resetButtons();
        var btn = document.getElementById('enemies');
        if (btn) btn.classList.add("active");
        document.getElementById('enemiesSheet').style.display = "block";
        document.getElementById('enemiesSheet').classList.add("active");
        if (typeof initializeEnemies === 'function') initializeEnemies();
    },
    tools: function (tool) {
        // Record Babies was promoted to a standalone sheet (v1.328);
        // old #tools/recordBabies links land on its own route instead.
        // The Research Tree Planner and Building Cost Calculator followed
        // (v1.352): same redirect for their old #tools/<id> links.
        if(tool === 'myResources') { document.location.href = BaseUrl('#myResources'); return; }
        if(tool === 'textDecoration') { document.location.href = BaseUrl('#coloredText'); return; }
        if(tool === 'recordBabies' || tool === 'researchTree' || tool === 'buildingCosts') {
            document.location.href = BaseUrl('#' + tool);
            return;
        }
        resetButtons();
        initializeToolsScreen();

        document.getElementById('tools').classList.add("active");
        document.getElementById('toolsSheet').style.display = "block";
        document.getElementById('toolsSheet').classList.add("active");
        try{
            if(tool != null) showTool(tool);
        } catch (Exception){
            document.location.href = BaseUrl('#tools')
        }
    },
    nursery: function(){
        resetButtons();
        initializeNurseryScreen();
        
        document.getElementById('nursery').classList.add("active");
        document.getElementById('nurserySheet').style.display = "block";
        document.getElementById('nurserySheet').classList.add("active");
    },
    multiSim: function(){
        resetButtons();
        initializeMultiSimScreen();

        document.getElementById('multiSim').classList.add("active");
        document.getElementById('multiSimSheet').style.display = "block";
        document.getElementById('multiSimSheet').classList.add("active");
    },
    noblesOnline: function(){
        resetButtons();
        initializeNoblesOnlineScreen();
        if (typeof initializeAlliancePortalScreen === 'function') initializeAlliancePortalScreen();

        document.getElementById('noblesOnline').classList.add("active");
        document.getElementById('noblesOnlineSheet').style.display = "block";
        document.getElementById('noblesOnlineSheet').classList.add("active");

    },
    wiki: function(){
        // LIVE WIKI RULE (Matthew, 2026-12-03): on live /km the wiki route
        // is closed — send the user to the home sheet instead of opening it.
        // KmWikiPublic is set by the inline gate in index.html and is false
        // only when the app is served from /km (kmtest keeps the full wiki).
        if (window.KmWikiPublic === false) {
            document.location.href = BaseUrl('#icons');
            return;
        }
        resetButtons();
        if (typeof initializeWikiScreen === 'function') initializeWikiScreen();
        document.getElementById('wiki').classList.add("active");
        document.getElementById('wikiSheet').style.display = "block";
        document.getElementById('wikiSheet').classList.add("active");
    },
    advancedSettings: function(){
        resetButtons();
        // Build the Trait Efficiency sections on EVERY open of this sheet.
        // They used to be built only once at startup (mainControllerEngage
        // -> initializeNoblesScreen), so a session whose startup build ran
        // with older code kept showing the old unwrapped sections forever,
        // no matter how many deploys landed afterwards. Rebuilding here is
        // idempotent: values come from NobleFilterEfficiencies, which the
        // input listeners keep current.
        if (typeof initializeEfficiencySettings === 'function') initializeEfficiencySettings();
        document.getElementById('advancedSettings').classList.add("active");
        document.getElementById('advancedSettingsSheet').style.display = "block";
        document.getElementById('advancedSettingsSheet').classList.add("active");
    },
    myResources: function(){
        resetButtons();
        if (typeof initializeMyResources === 'function') initializeMyResources();
        document.getElementById('myResources').classList.add("active");
        document.getElementById('myResourcesSheet').style.display = "block";
        document.getElementById('myResourcesSheet').classList.add("active");
    },
    coloredText: function(){
        resetButtons();
        if (typeof initializeColoredText === 'function') initializeColoredText();
        document.getElementById('coloredText').classList.add("active");
        document.getElementById('coloredTextSheet').style.display = "block";
        document.getElementById('coloredTextSheet').classList.add("active");
    },
    resourcePlanner: function(){
        resetButtons();
        initializeResourcePlannerScreen();
        document.getElementById('resourcePlanner').classList.add("active");
        document.getElementById('resourcePlannerSheet').style.display = "block";
        document.getElementById('resourcePlannerSheet').classList.add("active");
    },
    contactMe: function(){
        resetButtons();
        initializeContactMe();
        
        document.getElementById('other').classList.add("active");
        document.getElementById('contactMeSheet').style.display = "block";
        document.getElementById('contactMeSheet').classList.add("active");
    }
});
var quickbarLinks = {"#icons":true, "#nobles":true, "#tools":true, "#contactMe": true};
function resetButtons() {
    toggleMenu(true);
    $('#kmTopNav').show();
    var items = document.getElementsByClassName("sheetNavigationButton");
    Array.prototype.forEach.call(items, function (el) {
        var thisLink = el.firstElementChild?.getAttribute('href');
        if(quickbarLinks[thisLink]){
            el.classList.add('quickbarVisible');
        } else {
            el.classList.remove('quickbarVisible');
        }
        el.classList.remove('active');
    });
    var sheets = document.getElementsByClassName("sheet");
    Array.prototype.forEach.call(sheets, function (el) {
        el.classList.remove('active');
        el.style.display = "none";
    });
}

jQuery(document).ready(function () {
    // When the document is ready we instantiate the router
    var userList = new TabRouter();
    // And tell Backbone to start routing
    Backbone.history.start();
});

// "Click To Clear Cache": actually clear the app's caches, then reload.
// Until v1.343 this only re-fetched the page, so a bad copy in the
// service worker's cache-first asset store could never be cleared.
// Only caches are touched — localStorage (nobles, settings, records) is
// left alone. The worker itself stays registered and refills on reload.
async function userHardReload() {
    console.log("attempting hard reload");
    try {
        if ('caches' in window) {
            const keys = await caches.keys();
            await Promise.all(keys
                .filter((k) => /^km-(optimizer-v|assets)/.test(k))
                .map((k) => caches.delete(k)));
        }
    } catch (e) { /* reload anyway */ }
    try {
        const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
        if (reg && reg.update) await reg.update().catch(() => {});
    } catch (e) { /* noop */ }
    window.location.reload();
}

const menu = document.querySelector(".menu");
const menuItems = document.querySelectorAll(".menuItem");
const hamburger= document.querySelector(".hamburger");
const closeIcon= document.querySelector(".closeIcon");
const menuIcon = document.querySelector(".menuIcon");

function toggleMenu(override = false) {
    $('.quickbarOption').each((index, el) => {
        if(quickbarLinks[el.getAttribute('data-href')]){
            el.checked = true;
        } else {
            el.checked = false;
        }
    })
  if (menu.classList.contains("showMenu") || override == true) {
    menu.classList.remove("showMenu");
    closeIcon.style.display = "none";
    menuIcon.style.display = "block";
  } else {
    menu.classList.add("showMenu");
    closeIcon.style.display = "block";
    menuIcon.style.display = "none";
  }
}

hamburger.addEventListener("click", toggleMenu);

function toggleQuickbarItem(input){
    var link = input.getAttribute('data-href');
    if(input.checked){
        if(quickbarLinks[link]){
            //already there
        } else {
            quickbarLinks[link] = true;
        }
    } else {
        delete quickbarLinks[link];
    }
    refreshQuickBar();
    localStorage['quickbarLinks'] = JSON.stringify(quickbarLinks);
}
function refreshQuickBar(){
    var items = document.getElementsByClassName("sheetNavigationButton");
    Array.prototype.forEach.call(items, function (el) {
        var thisLink = el.firstElementChild?.getAttribute('href');
        if(quickbarLinks[thisLink]){
            el.classList.add('quickbarVisible');
        } else {
            el.classList.remove('quickbarVisible');
        }
        el.classList.remove('active');
    });
}
// Menu layout (trial, 2026-12-18): the detailed menu (icon, name, description,
// quickbar checkbox) is the default. Tools > Settings > "Compact menu"
// brings back the old small pill buttons; the choice is kept on this
// browser only.
var COMPACT_MENU_KEY = 'kmCompactMenu';
function isCompactMenu() {
    try { return localStorage.getItem(COMPACT_MENU_KEY) === '1'; } catch (e) { return false; }
}
function applyCompactMenu(on) {
    if (menu) menu.classList.toggle('compactMenu', !!on);
    var box = document.getElementById('compactMenuToggle');
    if (box) box.checked = !!on;
}
function setCompactMenu(on) {
    try {
        if (on) localStorage.setItem(COMPACT_MENU_KEY, '1');
        else localStorage.removeItem(COMPACT_MENU_KEY);
    } catch (e) { /* private mode: still apply for this visit */ }
    applyCompactMenu(on);
}
applyCompactMenu(isCompactMenu());
