// ─── Guided tour steps ──────────────────────────────────────────────────────
// Every tour's words live HERE. Edit this file to add, change, reorder or
// remove steps; the engine (scripties/tour.js) never needs to change for
// that. After editing, bump tourSteps.js?v=N in index.html as usual.
//
// A tour:
//     name: {
//         page: "#trading",   // the help parrot on this page starts this tour
//         then: "trading",    // optional: tour to start when this one ends
//         steps: [ ...steps ]
//     }
//
// A step (every field optional except text):
//     {
//         page:   "#trading",               // go to this page first
//         menu:   true,                      // show the side menu for this step
//         click:  '[onclick="selectTradeTableTab(2)"]', // tap this first (open a tab…)
//         target: "#tradeCategorySelect",    // CSS selector to spotlight
//         title:  "Filter trades",
//         placement: "right",                // optional: bubble beside the target, not below
//         text:   "Pick a material to only see its trades."   // <b>, <i>, <br> allowed
//     }
//
// No target = a centred card. A target that isn't on screen (hidden on
// phones, page changed, no data yet) is skipped automatically, so a stale
// selector never breaks the tour; it just loses that one step.
//
// To add a tour for another page: copy a block below, set its "page" to the
// page's #address (see the menu links in index.html), and point each
// step's "target" at an element on that page (an #id is the sturdiest).
var KmTourSteps = {

    // Site-wide welcome tour: offered once on a device's first visit,
    // and from the Site Tour menu item.
    welcome: {
        steps: [
            {
                title: "Welcome to KM Companion",
                text: "Free tools for Kingdom Maker: build and breed nobles, plan armies, trades, gear, research and buildings. " +
                      "This tour shows where everything is. It takes about a minute."
            },
            {
                target: ".hamburger",
                title: "The menu",
                text: "Every tool lives in this menu. Tap it any time to jump to another tool."
            },
            {
                menu: true,
                placement: "right",
                target: '.menu a[href="#icons"]',
                title: "Nobles",
                text: "Build a noble and see its stats in the <b>Noble Builder</b>, keep your roster in <b>Saved Nobles</b>, " +
                      "add a noble from a screenshot, and plan breeding with the <b>Nursery</b> and <b>Multi-Simulator</b>."
            },
            {
                menu: true,
                placement: "right",
                target: '.menu a[href="#army"]',
                title: "Combat",
                text: "Plan <b>Your Armies</b> and estimate their damage, track your <b>Champions</b>, look up any " +
                      "<b>Enemy</b>, and lay out your <b>Base Design</b>."
            },
            {
                menu: true,
                placement: "right",
                target: '.menu a[href="#trading"]',
                title: "Materials",
                text: "The <b>Trading Calculator</b> finds the best trades and event points. Also here: <b>Building Costs</b>, " +
                      "the <b>Blacksmith Planner</b> for gear and banners, <b>Dungeons</b>, the <b>Research Tree Planner</b> and <b>My Resources</b>."
            },
            {
                menu: true,
                placement: "right",
                target: '.menu a[href="#map"]',
                title: "Other",
                text: "The <b>Interactive Map</b>, <b>Record Babies</b> to log your breeding results, the <b>Wiki</b> of game data, and the <b>Colored Text Generator</b> for chat."
            },
            {
                menu: true,
                placement: "right",
                target: '.menu a[href="news/"]',
                title: "News",
                text: "Game news and season updates, on their own page. Tap <b>Back to KM</b> there to return."
            },
            {
                menu: true,
                placement: "right",
                target: ".menu .quickbarOption",
                title: "Pin your favourites",
                text: "Tick the box next to a tool to pin it to the top bar, so it's one tap away."
            },
            {
                target: "#tools",
                title: "Tools and backups",
                text: "The gear opens Tools: back up and restore your data, import from the Screen Parrot app, and get help on Discord."
            },
            {
                target: "#helpWidget",
                title: "Help on every page",
                text: "Lost on a page? Tap the parrot for a short tour of the page you're on. You can hide it from the Tools page."
            }
        ]
    },

    nobleBuilder: {
        page: "#icons",
        steps: [
            {
                target: "#roleTypeSelector",
                title: "Role and rarity",
                text: "Start by picking the noble's role (Captain, Merchant, Explorer…) and its rarity next to it."
            },
            {
                target: ".inheretedBox",
                title: "Inherited and Innate",
                text: "Tap the <b>Inherited</b> or <b>Innate</b> box to choose where the next traits go. The outlined box is the one in use."
            },
            {
                target: "#nextBestTraitHolder",
                title: "Best traits for this role",
                text: "This row ranks the traits that help this role most. Tap a trait once to read it, and tap it twice to add it. Tap twice again to remove it."
            },
            {
                target: "#TraitPoolMythicalParent",
                title: "Every trait, by rarity",
                text: "All traits are listed below by rarity. They work the same way: tap to read, double-tap to add."
            },
            {
                target: "#iconsSheet .mythic-badge",
                title: "Mythical tiers",
                text: "Mythical traits show their tier, like <b>1-1</b>. On a trait you've added, tap the badge to pick the tier your noble has."
            },
            {
                target: '#iconsSheet button[onclick^="toggleTraitRanking"]',
                title: "Rank By Score or Tier",
                text: "Switch the trait lists between sorting by score for this role and sorting by tier."
            },
            {
                target: "#iconsSheet .builderSettingsBtn",
                title: "Builder settings",
                text: "Choose whether class traits and common traits are shown apart or in one list, and open the Trait Efficiency Settings that drive the scores."
            },
            {
                target: "#statsbutton",
                title: "Stats",
                text: "Hover or tap to see the noble's total stats. Double-click to copy them for chat."
            },
            {
                target: '#iconsSheet button[onclick="saveNoble()"]',
                title: "Save your noble",
                text: "Type a name in the box above, then <b>Save Noble</b>. Saving again with the same name updates it. Saved nobles appear in <b>Saved Nobles</b>."
            },
            {
                target: '#iconsSheet .resetIconBtn',
                title: "Start over",
                text: "Clears the builder for a fresh noble. Your saved nobles aren't touched."
            },
            {
                target: ".builderScreenshotLink",
                title: "Skip the typing",
                text: "Add a noble straight from an in-game screenshot instead."
            }
        ]
    },

    savedNobles: {
        page: "#nobles",
        steps: [
            {
                target: "#NobleHolder",
                title: "Your nobles",
                text: "Every noble you save shows here with its stats. Build one in the <b>Noble Builder</b> or add one from a screenshot."
            },
            {
                target: "#nobleSearchInput",
                title: "Search",
                text: "Find a noble quickly."
            },
            {
                target: "#nobleFilterBtn",
                title: "Sort and filter",
                text: "Sort by newest, oldest or name, show only males or females, and show only Combat, Trading, Mining or Exploring nobles."
            },
            {
                target: "#nobleRankBtn",
                title: "Rank",
                text: "Rank your nobles for Combat, Trading, Mining or Exploring, with an optional sub-filter. " +
                      "You can also rank <b>breeding pairs</b> by score, restrict which classes count, and include your alliance's nobles. " +
                      "A pairs ranking is what the <b>Multi-Simulator</b> uses."
            },
            {
                target: "#nobleSettingsBtn",
                title: "Display settings",
                text: "The gear at the end of this bar changes how the noble cards look, like the compact view."
            }
        ]
    },

    nobleScreenshot: {
        page: "#uploadScreenshot",
        steps: [
            {
                target: "#uploadScreenshotSheet .resImportBtn",
                title: "Choose a screenshot",
                text: "Take a screenshot of a noble's traits in game, then pick it here. The traits are read from the picture."
            },
            {
                target: "#screenshotRoleTypeSelector",
                title: "Check the details",
                text: "Check the role, rarity and gender, and give the noble a name."
            },
            {
                target: '#uploadScreenshotSheet button[onclick*="reate"]',
                title: "Create the noble",
                text: "Save it to <b>Saved Nobles</b>, or open it in the Noble Builder to fix anything first."
            }
        ]
    },

    nursery: {
        page: "#nursery",
        steps: [
            {
                target: "#SelectedXXPreview",
                title: "Pick two breeders",
                text: "Tap each slot to choose the two nobles you want to breed, from your saved nobles."
            },
            {
                target: "#makeBabyInput",
                title: "How many babies",
                text: "Set how many babies to simulate. A few thousand gives good odds."
            },
            {
                target: "#makeBabyButton",
                title: "Make babies",
                text: "Simulates the babies using the game's trait odds. The results appear below."
            },
            {
                target: "#nurseryFilterBtn",
                title: "Filter and odds model",
                text: "Only show babies with the inherited traits you're hoping for. " +
                      "Here you also pick the <b>Simulation model</b>: <b>Classic</b> uses the standard trait odds, and <b>Recorded</b> uses the odds from babies players have recorded."
            },
            {
                target: "#showBabySummaryButton",
                title: "Summary",
                text: "See the odds for each trait across all the simulated babies."
            }
        ]
    },

    trading: {
        page: "#trading",
        steps: [
            {
                target: "#tradingPostMerchant",
                title: "Pick your merchant",
                text: "Tap to choose the noble who runs your trading post. Their traits, talents, level and gear are counted."
            },
            {
                target: "#additionalPayout",
                title: "Trade bonuses",
                text: "Copy your totals from the game: tap <b>[i]</b> on a trade in game and enter the payout, cost, speed and XP numbers here."
            },
            {
                target: "#tradeTerrainSelect",
                title: "County",
                text: "Set your county's terrain and whether your alliance holds a Merchants Guild. Both change your bonuses."
            },
            {
                target: ".tpTabsRow",
                title: "Four tabs",
                text: "<b>Trades</b> lists every trade, <b>Planned</b> adds up the trades you plan to run, <b>Events</b> counts points for game events, and <b>Resources</b> tracks what you have."
            },
            {
                click: '.tpTabsRow [onclick="selectTradeTableTab(0)"]',
                target: "#tradeCategorySelect",
                title: "Filter trades",
                text: "Pick a material to see only its trades."
            },
            {
                target: "#TradesHolder .tradeCard, #TradesHolder > div",
                title: "Trade cards",
                text: "Each card shows what the trade costs, what it pays and how long it takes. Use <b>+</b> to add it to your plan, and <b>info</b> for the full numbers."
            },
            {
                click: '.tpTabsRow [onclick="selectTradeTableTab(1)"]',
                target: "#tpPlannedList",
                title: "Planned",
                text: "The trades you added with <b>+</b>, with how many of each. It totals what they cost, what they pay, the event points they earn and the time each merchant needs."
            },
            {
                click: '.tpTabsRow [onclick="selectTradeTableTab(2)"]',
                target: "#tpEventBrowseBtn",
                title: "Add a game event",
                text: "Pick the events running in game, filtered by type, festival or when they ran. Their points are counted in your Planned totals."
            },
            {
                target: "#tpEventsList",
                title: "Your events",
                text: "Switch an event on or off to count it in Planned, edit its points, or add a <b>Custom event</b> of your own."
            },
            {
                click: '.tpTabsRow [onclick="selectTradeTableTab(0)"]',
                target: ".tpTabsRow",
                title: "That's it",
                text: "Back to <b>Trades</b>. Tap the parrot any time to see this again."
            }
        ]
    },

    army: {
        page: "#army",
        steps: [
            {
                target: "#armyTemplateSelect",
                title: "Templates",
                text: "Armies are grouped in templates. Pick one, or choose <b>+ New template…</b> to start."
            },
            {
                target: '#armyTemplateBar button[title="Add an army to this template"]',
                title: "Add an army",
                text: "Add another army to the template. Tap a troop's picture to pick its unit, and a champion's picture to pick a champion."
            },
            {
                target: "#armyTemplateBar .imageExampleBtn",
                title: "Import from the game",
                text: "Fill a template from a screenshot of your armies in game."
            },
            {
                target: ".armyCard .row.px-2.pb-1 > select",
                title: "Commander",
                text: "Pick one of your saved nobles to lead the army. The army uses that noble's level."
            },
            {
                target: ".armyCard .armyBannerTile",
                title: "Banners",
                text: "Tap a banner slot to choose a banner from the visual picker."
            },
            {
                target: ".armyCard .armyTargetEstBtn",
                title: "Damage estimate",
                text: "Estimate the army's damage and health against one of its targets. Your research and gear are counted."
            },
            {
                target: '#armyTemplateBar button[title="View your alliance members\' armies"]',
                title: "Alliance armies",
                text: "Browse your alliance members' armies and copy them."
            }
        ]
    },

    champions: {
        page: "#champions",
        steps: [
            {
                target: "#champInvSearchInput",
                title: "Find a champion",
                text: "Search the catalog of every champion."
            },
            {
                target: "#championsSheet .ciAddBtn",
                title: "Add to your champions",
                text: "Tap <b>Add</b> to put a champion in <b>Your Champions</b>."
            },
            {
                target: "#championsSheet .ciSectionTitle",
                title: "Rank, level and costs",
                text: "Tap a champion in Your Champions to set its <b>rank</b> (0 to 25, from shards) and <b>hero level</b> (0 to 40, from XP), and a target for each. " +
                      "The totals at the top show what you've spent and what your targets will cost."
            }
        ]
    },

    enemies: {
        page: "#enemies",
        steps: [
            {
                target: "#enmSearch",
                title: "Look up an enemy",
                text: "Search by name, or narrow it down by type, faction, class and element below."
            },
            {
                target: "#enemiesSheet .enmCopyBtn",
                title: "Copy for chat",
                text: "Copy an enemy's info to paste in chat."
            }
        ]
    },

    buildingCosts: {
        page: "#buildingCosts",
        steps: [
            {
                target: "#bc-Keep-c",
                title: "Current and target level",
                text: "For each building, set the level you have now and the level you want. Use <b>Max</b> to aim for the top level."
            },
            {
                target: "#bcTab-calc",
                title: "Prerequisites are included",
                text: "A target also pulls in every building it needs first, like the Keep level, so the <b>Calculator</b> total is the real cost. " +
                      "Levels you already have are never charged."
            },
            {
                target: "#bcTab-order",
                title: "Build Order",
                text: "Every upgrade, prerequisites included, laid out one at a time in the order to build them."
            },
            {
                target: "#bc-Keep-detailsBtn",
                title: "Every level",
                text: "See the cost of each level on its own."
            }
        ]
    },

    craftPlanner: {
        page: "#craftPlanner",
        steps: [
            {
                target: "#craftPlannerSheet .craftGroupTab",
                title: "What to craft",
                text: "Choose Army Banners, Battalion gear or Noble gear, then a category below."
            },
            {
                target: "#craftSearch",
                title: "Search",
                text: "Find an item by name."
            },
            {
                target: "#craftPlannerSheet .craftTile",
                title: "Plan an item",
                text: "Tap an item, set its current and target level, and see the materials it takes. Everything you plan adds up."
            }
        ]
    },

    dungeons: {
        page: "#dungeons",
        steps: [
            {
                target: "#dungeonsSheet .dgnKindSelect",
                title: "Find a dungeon",
                text: "Filter by kind and level, or by the reward you want, to see where to get it."
            }
        ]
    },

    researchTree: {
        page: "#researchTree",
        steps: [
            {
                target: "#researchTreeSheet .rtCatCard",
                title: "Pick a research tree",
                text: "Open a tree, then set the level you want for each research. Anything it needs first is added for you."
            },
            {
                target: "#researchTreeSheet .rtTotalsBar",
                title: "Total cost",
                text: "The total cost of everything you've planned. <b>Zero out</b> restarts the total from here without clearing your plan."
            },
            {
                target: "#researchTreeSheet .rtStats",
                title: "Research stats",
                text: "Every bonus your planned research gives. These also feed the army and trading estimates."
            }
        ]
    },

    myResources: {
        page: "#myResources",
        steps: [
            {
                target: '#myResourcesSheet .imageExampleBtn',
                title: "Import from screenshots",
                text: "Fill in your stock from screenshots of your inventory in game."
            },
            {
                target: "#myResourcesSheet .resQtyInput",
                title: "Or type it in",
                text: "Enter how much of each resource you have. When you have any here, the planners (Building Costs, Research and the Blacksmith) use it to show what you're missing."
            }
        ]
    },

    map: {
        page: "#map",
        steps: [
            {
                target: "#worldMapCanvas",
                title: "The world map",
                text: "Drag to move and pinch or scroll to zoom. Tap a county to see its details, like its enemy zone."
            },
            {
                target: "#mapMenuBtn",
                title: "Layers",
                text: "Switch continents, and turn layers on or off: county borders and names, state capitals, parcels, ores, <b>Enemy Zones</b>, the legend and the zoom level."
            },
            {
                target: "#mapSheetClose",
                title: "Close",
                text: "Leave the map and go back to the other tools."
            }
        ]
    },

    recordBabies: {
        page: "#recordBabies",
        steps: [
            {
                target: "#recordBabiesSheet .breederSwapBtn",
                title: "Choose the parents",
                text: "Pick the two nobles that made the baby in game."
            },
            {
                target: "#recordBabyCountNormal",
                title: "Count the traits",
                text: "Enter how many inherited traits of each rarity the baby got, then submit. Your history builds up per couple."
            }
        ]
    },

    coloredText: {
        page: "#coloredText",
        steps: [
            {
                target: "#ctModeRainbow",
                title: "Two styles",
                text: "<b>Rainbow</b> colours every letter. <b>Keywords</b> colours chosen words, like trait names."
            },
            {
                target: "#ctCopyBtn",
                title: "Copy",
                text: "Copy the coloured text and paste it into the game's chat."
            }
        ]
    },

    baseDesign: {
        page: "#base",
        steps: [
            {
                target: "#bdKeepLevel",
                title: "Keep level",
                text: "Set your keep level. It decides how many of each building you can place."
            },
            {
                target: "#baseSheet .bdChip",
                title: "Place buildings",
                text: "Pick a building and place it on the grid below. The counts show how many you have placed out of your limit."
            }
        ]
    },

    multiSim: {
        page: "#multiSim",
        steps: [
            {
                title: "Multi-Simulator",
                text: "Compares the baby odds of up to 50 breeding pairs at once, so you can see which couple is most likely to give the babies you want."
            },
            {
                target: "#multiSimNoRanking",
                title: "Start from a pairs ranking",
                text: "It uses your breeding pairs ranking. In <b>Saved Nobles</b>, open <b>Rank</b> and rank by a breeding pairs score, then come back here."
            },
            {
                target: "#multiSimSheet button",
                title: "Modify Pairs",
                text: "Takes you to Saved Nobles with Rank open at <b>All Breeding Combinations</b>, which decides the pairs compared here."
            }
        ]
    },

    alliancePortal: {
        page: "#noblesOnline",
        steps: [
            {
                target: "#alliancePortalRoot",
                title: "Alliance Portal",
                text: "Join or found your alliance to see your members' nobles and armies. Alliance nobles can then be used in Rank and as Nursery breeders. " +
                      "You need to be signed in (Tools > Account). If it says coming soon, alliances aren't open yet."
            }
        ]
    },

    advanced: {
        page: "#advancedSettings",
        steps: [
            {
                target: "#efficiencyInputsContainer",
                title: "Trait Efficiency Settings",
                text: "How much each stat counts when the site scores traits and ranks nobles, for Exploring, Combat, Trading and Mining. Open a group to change its weights."
            },
            {
                target: "#resetEfficiencySettings",
                title: "Reset",
                text: "Put every weight back to the defaults."
            }
        ]
    },

    wiki: {
        page: "#wiki",
        steps: [
            {
                target: "#wikiSections",
                title: "Game reference",
                text: "Everything from the game's data: champions, units, buildings, equipment, banners, traits, breeding pools, talents, materials, dungeons, enemy armies and quests. Tap a section to open it."
            }
        ]
    },

    tools: {
        page: "#tools",
        steps: [
            {
                target: "#showUserDataButton",
                title: "Back up and restore",
                text: "Save a copy of all your data, or bring it back on another device."
            },
            {
                target: "#screenParrotImportBtn",
                title: "Import from Screen Parrot",
                text: "Bring in the babies, armies, nobles and resources the Screen Parrot app read on this phone."
            },
            {
                target: ".toolsHelpJoin",
                title: "Help and ideas",
                text: "Questions, bugs or ideas? Join the Discord."
            },
            {
                target: "#kmTourShowAgain",
                title: "Tours",
                text: "Replay the site tour here any time. The switch below shows or hides the help parrot."
            }
        ]
    }
};
