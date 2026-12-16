// TRAITS MUST BE EXCLUSIVE TO THEIR LIST, IF SECOND LISTING WILL REPLACE FIRST LISTING
const Combat = [
    "Fanatical,+5% Army Damage & -20% Army Health,+10% Army Damage & -10% Army Health,+10% Army Damage & -5% Army Health,+20% Army Damage & -5% Army Health,+30% Army Damage",
    "Inspiring,+5% Army Damage,+5% Army Damage & +5% Army Health,+10% Army Damage & +5% Army Health &+5% Army Healing Speed,+10% Army Damage & +10% Army Health &+10% Army Healing Speed & +10% Army Speed,+11% Army Damage & +10% Army Health &+11% Army Healing Speed & +10% Army Speed",
    "Staunch,+5% Army Damage,+10% Army Damage,+10% Army Damage &+5% Army Healing Speed,+20% Army Damage &+10% Army Healing Speed,+22% Army Damage &+11% Army Healing Speed",
    "Cunning,+5% Army Deploy Cost Efficiency,+5% Army Deploy Cost Eff. & +5% Army Health,+10% Army Deploy Cost Eff. & +10% Army Health &+5% Army Damage,+10% Army Deploy Cost Eff. & +10% Army Health &+10% Army Damage & +5% Army Healing Speed,+10% Army Deploy Cost Eff. & +11% Army Health &+11% Army Damage & +5% Army Healing Speed",
    "Wise,+5% Army Deploy Cost Efficiency,+10% Army Deploy Cost Eff. & +5% Army Health,+10% Army Deploy Cost Eff. & +10% Army Health &+5% Army Damage,+20% Army Deploy Cost Eff. & +10% Army Health &+10% Army Damage & +5% Army Speed,+20% Army Deploy Cost Eff. & +20% Army Health &+10% Army Damage & +10% Army Speed",
    "Martial,+5% Troop Damage,+5% Troop Damage & +5% Machine Unit Damage,+10% Troop Damage & +10% Machine Unit Damage & +5% Army Healing Speed,+15% Troop Damage & +15% Machine Unit Damage & +10% Army Healing Speed,+16% Troop Damage & +16% Machine Unit Damage & +11% Army Healing Speed",
    "Tough,+5% Assault Defense & +5% Army Health,+10% Assault Defense & +5% Army Health,+10% Assault Defense & +10% Army Health,+20% Assault Defense & +20% Army Health,+21% Assault Defense & +22% Army Health",
    "Chivalrous,+5% Charm Success & +5% Kiss Success,+5% Charm Success & +5% Kiss Success &+5% Boink Success,+10% Charm Success & +10% Kiss Success &+10% Boink Success & +5% Army Healing Speed,+10% Charm Success & +10% Kiss Success &+10% Boink Success & +10% Army Healing Speed",
    "Devoted,+5% Propose Success,+10% Propose Success & +5% Charm Success,+10% Propose Success & +5% Charm Success & +5% Army Deploy Cost Efficiency,+20% Propose Success & +10% Charm Success &+5% Army Deploy Cost Eff. & +5% Army Health",
    "Formidable,+5% Troop Health,+5% Troop Health & +5% Troop Damage,+5% Troop Damage & +5% DPS (Arrow) Damage & +10% Tank (Medium) Health,+10% Troop Damage & +10% DPS (Arrow) Damage & +10% Troop Health & +10% Tank (Medium) Health, +11% Troop Damage & +11% DPS (Arrow) Damage & +11% Troop Health & +11% Tank (Medium) Health",
    "Bellicose,,,+12% DPS (Bolt) Damage & +5% Army Speed & +6% Tank (Heavy) Health,+10% Bonus Damage to Structures & +12% DPS (Bolt) Damage & +5% Army Speed & +12% Tank (Heavy) Health,+11% Bonus Damage to Structures & +14% DPS (Bolt) Damage & +5% Army Speed & +14% Tank (Heavy) Health",
    "Ruthless,+5% Troop Damage,+5% Troop Damage & +5% Machine Unit Damage,+10% Troop Damage & +10% Machine Unit Damage & +10% Tank (Light) Health,+10% Troop Damage & +10% Machine Unit Damage & +10% DPS (Boulder) Damage & +10% Tank (Light) Health,+11% Troop Damage & +11% Machine Unit Damage & +11% DPS (Boulder) Damage & +11% Tank (Light) Health"
];
const Interaction = [
    "Affectionate,+5% Kiss Success,+10% Kiss Success,+10% Kiss Success & +5% Boink Success,+20% Kiss Success & +10% Boink Success",
    "Aggressive,+5% Threaten Success,+10% Threaten Success,+10% Threaten Success & -5% Charm Success,+20% Threaten Success & -10% Charm Success",
    "Bashful,+5% Charm Success & -20% Threaten Success,+5% Charm Success & -10% Threaten Success,+10% Charm Success & -10% Threaten Success,+20% Charm Success & -5% Threaten Success",
    "Boorish,+5% Threaten Success & -20% Charm Success,+5% Threaten Success & -10% Charm Success,+10% Threaten Success & -10% Charm Success,+20% Threaten Success & -5% Charm Success",
    "Corrupt,-20% Charm Success & +5% Sabotage Success,-10% Charm Success & +10% Sabotage Success,-5% Charm Success & +10% Sabotage Success &+5% Bribe Success,-5% Charm Success & +20% Sabotage Success &+10% Bribe Success & +5% Load Protection (Gem)",
    "Disingenious,-20% Charm Success & +5% Bribe Success,-10% Charm Success & +5% Bribe Success,-10% Charm Success & +10% Bribe Success,-5% Charm Success & +20% Bribe Success",
    "Foul Mouthed,+5% Threaten Success & -20% Charm Success,+5% Threaten Success & -10% Charm Success,+10% Threaten Success & -10% Charm Success,+20% Threaten Success & -5% Charm Success",
    "Intimidating,+5% Threaten Success & +5% Threaten Defense,+10% Threaten Success & +5% Threaten Defense,+10% Threaten Success & +10% Threaten Defense &+5% Blackmail Success & +5% Blackmail Defense,+10% Threaten Success & +10% Threaten Defense &+10% Blackmail Success & +10% Blackmail Defense",
    "Lawful,+5% Bribe Defense & +5% Blackmail Defense,+10% Bribe Defense & +5% Blackmail Defense,+10% Bribe Defense & +10% Blackmail Defense &+5% Guard-Capture Success,+20% Bribe Defense & +20% Blackmail Defense &+10% Guard-Capture Success & 5% Capture Defense",
    "Protective,+5% Room Guarding Effectiveness,+10% Room Guarding Effectiveness & +5% Guard-Capture Success,+10% Room Guarding Effectiveness & +10% Guard-Capture Success &+10% Guard-Evict Success,+20% Room Guarding Effectiveness & +20% Guard-Capture Success &+20% Guard-Evict Success & 10% Defeat Recovery",
    "Pugilistic,+5% Threaten Success & -20% Charm Success,+10% Threaten Success & -10% Charm Success,+10% Threaten Success & -5% Charm Success,+20% Threaten Success & -5% Charm Success",
    "Shady,-20% Charm Success & +5% Heist Success,-20% Charm Success & +10% Heist Success &+5% Bribe Success,-10% Charm Success & +10% Heist Success &+10% Bribe Success & +5% Blackmail Success,-5% Charm Success & +20% Heist Success &+20% Bribe Success & +10% Blackmail Success",
    "Sincere,+5% Charm Success & +5% Kiss Success,+10% Charm Success & +5% Kiss Success,+10% Charm Success & +10% Kiss Success,+20% Charm Success & +10% Kiss Success &+5% Bribe Success",
    "Suave,+5% Charm Success & +5% Kiss Success,+10% Charm Success & +10% Kiss Success &+5% Propose Success,+10% Charm Success & +10% Kiss Success &+10% Propose Success & +5% Propose Defense,+10% Charm Success & +10% Kiss Success &+10% Propose Success & +10% Propose Defense",
    "Traitorous,+10% Heist Success,+20% Heist Success & +5% Open Gates Success,+20% Heist Success & +10% Open Gates Success &+5% Blackmail Success,+20% Heist Success & +20% Open Gates Success &+10% Blackmail Success & +10% Bribe Success",
    "Underhanded,+5% Sabotage Success,+10% Sabotage Success,+20% Sabotage Success & +5% Steal Identity Success,+20% Sabotage Success & +10% Steal Identity Success",
    "Unfriendly,-20% Charm Success & +5% Charm Defense,-10% Charm Success & +5% Charm Defense,-5% Charm Success & +5% Charm Defense &+5% Threaten Success & 5% Threaten Defense,-5% Charm Success & +5% Charm Defense &+10% Threaten Success & +10% Threaten Defense",
    "Devious,+5% Sabotage Success & +5% Open Gates Success &-20% Charm Success,+10% Sabotage Success & +5% Open Gates Success &-10% Charm Success,+20% Sabotage Success & +10% Open Gates Success &-5% Charm Success,+20% Sabotage Success & +20% Open Gates Success",
    "Alluring,+5% Charm Success,+10% Charm Success,+10% Charm Success & +5% Kiss Success,+10% Charm Success & +10% Kiss Success",
    "Beguiling,+5% Charm Success & +5% Kiss Success,+10% Charm Success & +5% Kiss Success,+10% Charm Success & +10% Kiss Success & +5% Boink Success,+10% Charm Success & +10% Kiss Success & +10% Boink Success",
    "Enticing,+5% Charm Success & +5% Kiss Success &+5% Boink Success,+10% Charm Success & +10% Kiss Success &+5% Boink Success,+20% Charm Success & +10% Kiss Success &+10% Boink Success & 5% Propose Success,+20% Charm Success & +20% Kiss Success &+10% Boink Success & 10% Propose Success",
    "Fertile,+5% Boink Success &Non-stacking Conception Chance bonus,+10% Boink Success &Non-stacking Conception Chance bonus,+10% Boink Success & +5% Charm Success &Non-stacking Conception Chance bonus,+20% Boink Success & +10% Charm Success &Non-stacking Conception Chance bonus",
    "Hardy,+5% Assault Defense & +5% Defeat Recovery,+10% Assault Defense & +5% Defeat Recovery,+10% Assault Defense & +10% Defeat Recovery,+20% Assault Defense & +20% Defeat Recovery",
    "Vigorous,+5% Explore Recovery & +5% Defeat Recovery &+5% Boink Success,+10% Explore Recovery & +10% Defeat Recovery &+5% Boink Success,+20% Explore Recovery & +10% Defeat Recovery &+5% Boink Success,+20% Explore Recovery & +20% Defeat Recovery &+10% Boink Success",
    "Well Endowed,+5% Charm Success & +5% Kiss Success &+20% Boink Success,+10% Charm Success & +10% Kiss Success &+20% Boink Success,+10% Charm Success & +20% Kiss Success &+20% Boink Success,+20% Charm Success & +20% Kiss Success &+20% Boink Success",
    "Bright,+5% Heist Success & +5% Jailbreak Success &Non-stacking bonus to Room Boosting Effectiveness,+10% Heist Success & +5% Jailbreak Success &Non-stacking bonus to Room Boosting Effectiveness,+10% Heist Success & +10% Jailbreak Success &Non-stacking bonus to Room Boosting Effectiveness,+20% Heist Success & +20% Jailbreak Success &Non-stacking bonus to Room Boosting Effectiveness,+21% Heist Success & +21% Jailbreak Success &Non-stacking bonus to Room Boosting Effectiveness",
    "Chivalrous,+5% Charm Success & +5% Kiss Success,+5% Charm Success & +5% Kiss Success &+5% Boink Success,+10% Charm Success & +10% Kiss Success &+10% Boink Success & +5% Army Healing Speed,+10% Charm Success & +10% Kiss Success &+10% Boink Success & +10% Army Healing Speed",
    "Tough,+5% Assault Defense & +5% Army Health,+10% Assault Defense & +5% Army Health,+10% Assault Defense & +10% Army Health,+20% Assault Defense & +20% Army Health",
    "Devoted,+5% Propose Success,+10% Propose Success & +5% Charm Success,+10% Propose Success & +5% Charm Success & +5% Army Deploy Cost Efficiency,+20% Propose Success & +10% Charm Success &+5% Army Deploy Cost Eff. & +5% Army Health",
];
const Trading = [
    "Astute,+5% Trade Payout & +5% Dungeon Payout,+10% Trade Payout & +5% Dungeon Payout,+10% Trade Payout & +10% Dungeon Payout &+5% Trading Speed & +5% Dungeon Speed,+10% Trade Payout & +10% Dungeon Payout &+10% Trading Speed & +10% Dungeon Speed,+12% Trade Payout & +12% Dungeon Payout &+12% Trading Speed & +12% Dungeon Speed",
    "Charismatic,+5% Charm Success,+5% Charm Success & +5% Trading Costs,+10% Charm Success & +5% Trading Costs,+10% Charm Success & +10% Trading Costs",
    "Engaging,+5% Charm Success,+10% Charm Success,+10% Charm Success & +5% Trading Costs,+10% Charm Success & +10% Trading Costs",
    "Engrossing,+5% Charm Success & +5% Trading Costs,+10% Charm Success & +5% Trading Costs,+20% Charm Success & +10% Trading Costs &+5% Steal Identity Success,+20% Charm Success & +10% Trading Costs &+10% Steal Identity Success",
    "Likeable,+5% Charm Success,+5% Charm Success & +5% Trading Costs,+10% Charm Success & +5% Trading Costs &+5% Trade Payout,+20% Charm Success & +10% Trading Costs &+10% Trade Payout & +20% Boink Success,+21% Charm Success & +11% Trading Costs &+11% Trade Payout & +21% Boink Success",
    "Persuasive,+10% Charm Success,+10% Charm Success & +5% Trading Costs,+20% Charm Success & +10% Trading Costs &+5% Trade Payout,+20% Charm Success & +20% Trading Costs &+10% Trade Payout & +10% Bribe Success,+21% Charm Success & +21% Trading Costs &+11% Trade Payout & +11% Bribe Success",
    "Shrewd,+5% Trading Costs & +5% Trade Payout,+10% Trading Costs & +5% Trade Payout,+10% Trading Costs & +10% Trade Payout,+20% Trading Costs & +20% Trade Payout,+21% Trading Costs & +21% Trade Payout",
    "Silver-tongued,+10% Charm Success & +5% Trading Speed,+10% Charm Success & +10% Trading Speed,+20% Charm Success & +10% Trading Speed,+20% Charm Success & +20% Trading Speed",
    "Brilliant,+5% Heist Success & +5% Jailbreak &+5% Trading Costs & Non-stacking Room Boost Effectiveness bonus,+10% Heist Success & +10% Jailbreak &+5% Trading Costs & +5% Trade Payout & Non-stacking Room Boost Effectiveness bonus,+20% Heist Success & +10% Jailbreak &+10% Trading Costs & +10% Trade Payout & Non-stacking Room Boost Effectiveness bonus,+20% Heist Success & +20% Jailbreak &+20% Trading Costs & +20% Trade Payout & Non-stacking Room Boost Effectiveness bonus,+21% Heist Success & +21% Jailbreak &+21% Trading Costs & +21% Trade Payout & Non-stacking Room Boost Effectiveness bonus",
];
const Exploration = [
    "Astute,+5% Trade Payout & +5% Dungeon Payout,+10% Trade Payout & +5% Dungeon Payout,+10% Trade Payout & +10% Dungeon Payout &+5% Trading Speed & +5% Dungeon Speed,+10% Trade Payout & +10% Dungeon Payout &+10% Trading Speed & +10% Dungeon Speed,+12% Trade Payout & +12% Dungeon Payout &+12% Trading Speed & +12% Dungeon Speed",
    "Intrepid,+5% Explore Recovery (Small Dungeon) & +5% Explore Recovery (Med Dungeon),+10% Explore Recovery (Small Dungeon) & +5% Explore Recovery (Med Dungeon) &+5% Explore Recovery (Large Dungeon),+10% Explore Recovery (Small Dungeon) & +10% Explore Recovery (Med Dungeon) &+10% Explore Recovery (Large Dungeon) & +10% Explore Recovery (Massive Dungeon),+20% Explore Recovery (Small Dungeon) & +20% Explore Recovery (Med Dungeon) &+20% Explore Recovery (Large Dungeon) & +20% Explore Recovery (Massive Dungeon) & +20% Travel Speed (Dungeon),+21% Explore Recovery (Small Dungeon) & +21% Explore Recovery (Med Dungeon) &+21% Explore Recovery (Large Dungeon) & +21% Explore Recovery (Massive Dungeon) & +21% Travel Speed (Dungeon)",
    "Observant,+5% Dungeon Payout,+10% Dungeon Payout,+15% Dungeon Payout,+20% Dungeon Payout,+22% Dungeon Payout",
    "Worldly,+5% Bribe Defense & +5% Dungeon Speed (Grass),+5% Bribe Defense & +5% Dungeon Speed (Grass) &+5% Dungeon Speed (Sand),+10% Bribe Defense & +10% Dungeon Speed (Grass) &+10% Dungeon Speed (Sand) & +5% Dungeon Speed (Snow),+20% Bribe Defense & +20% Dungeon Speed",
    "Perceptive,+5% Dungeon Payout & -20% Dungeon Speed &Non-stacking bonus to finding extra rooms via any Delve Talent,+5% Dungeon Payout & -10% Dungeon Speed &Non-stacking bonus to finding extra rooms via any Delve Talent,+10% Dungeon Payout & -5% Dungeon Speed &Non-stacking bonus to finding extra rooms via any Delve Talent,+20% Dungeon Payout &Non-stacking bonus to finding extra rooms via any Delve Talent,+21% Dungeon Payout & 5% Dungeon Speed &Non-stacking bonus to finding extra rooms via any Delve Talent",
    "Thrillseeking,+5% Travel Speed (Dungeon) & +5% Explore Recovery &-20% Dungeon Payout,+10% Travel Speed (Dungeon) & +5% Explore Recovery &-10% Dungeon Payout,+10% Travel Speed (Dungeon) & +10% Explore Recovery &-5% Dungeon Payout,+20% Travel Speed (Dungeon) & +20% Explore Recovery,+21% Travel Speed (Dungeon) & +21% Explore Recovery & 2% Dungeon Payout",
    "Discerning (Grass),+5% Dungeon Payout (Grass) & +5% Dungeon Speed (Grass) &-20% Dungeon Payout (Sand) & -20% Dungeon Speed (Sand),+10% Dungeon Payout (Grass) & +5% Dungeon Speed (Grass) &-10% Dungeon Payout (Sand) & -10% Dungeon Speed (Sand),+10% Dungeon Payout (Grass) & +10% Dungeon Speed (Grass) &-5% Dungeon Payout (Sand) & -5% Dungeon Speed (Sand),+20% Dungeon Payout (Grass) & +20% Dungeon Speed (Grass)",
    "Discerning (Sand),+5% Dungeon Payout (Sand) & +5% Dungeon Speed (Sand) &-20% Dungeon Payout (Snow) & -20% Dungeon Speed (Snow),+10% Dungeon Payout (Sand) & +5% Dungeon Speed (Sand) &-10% Dungeon Payout (Snow) & -10% Dungeon Speed (Snow),+10% Dungeon Payout (Sand) & +10% Dungeon Speed (Sand) &-5% Dungeon Payout (Snow) & -5% Dungeon Speed (Snow),+20% Dungeon Payout (Sand) & +20% Dungeon Speed (Sand)",
    "Discerning (Snow),+5% Dungeon Payout (Snow) & +5% Dungeon Speed (Snow) &-20% Dungeon Payout (Lava) & -20% Dungeon Speed (Lava),+10% Dungeon Payout (Snow) & +5% Dungeon Speed (Snow) &-10% Dungeon Payout (Lava) & -10% Dungeon Speed (Lava),+10% Dungeon Payout (Snow) & +10% Dungeon Speed (Snow) &-5% Dungeon Payout (Lava) & -5% Dungeon Speed (Lava),+20% Dungeon Payout (Snow) & +20% Dungeon Speed (Snow)",
    "Discerning (Lava),+5% Dungeon Payout (Lava) & +5% Dungeon Speed (Lava) &-20% Dungeon Payout (Grass) & -20% Dungeon Speed (Grass),+10% Dungeon Payout (Lava) & +5% Dungeon Speed (Lava) &-10% Dungeon Payout (Grass) & -10% Dungeon Speed (Grass),+10% Dungeon Payout (Lava) & +10% Dungeon Speed (Lava) &-5% Dungeon Payout (Grass) & -5% Dungeon Speed (Grass),+20% Dungeon Payout (Lava) & +20% Dungeon Speed (Lava)",
    "Vigorous,+5% Explore Recovery & +5% Defeat Recovery &+5% Boink Success,+10% Explore Recovery & +10% Defeat Recovery &+5% Boink Success,+20% Explore Recovery & +10% Defeat Recovery &+5% Boink Success,+20% Explore Recovery & +20% Defeat Recovery &+10% Boink Success",
    "Lightfooted,+5% Travel Speed (Dungeon),+5% Travel Speed (Dungeon) &  +5% Dungeon Speed,+10% Travel Speed (Dungeon) & +10% Dungeon Speed,+20% Travel Speed (Dungeon) & +20% Dungeon Speed, +21% Travel Speed (Dungeon) & +21% Dungeon Speed & +5% Explore Recovery & +5% Dungeon Payout",
];
const Mining = [
    "Greedy,+5% Heist Success,+5% Heist Success & +5% Mining Rate (Orc Hoard),+10% Heist Success & +10% Mining Rate (Orc Hoard) & +10% Mining Rate (Undead Hoard),+20% Heist Success & +20% Mining Rate (Orc Hoard) & +20% Mining Rate (Undead Hoard) & +20% Mining Rate (Dragon Hoard)",
    "Exacting,+5% Mining Rate,+5% Mining Rate & +5% Load Protection,+10% Mining Rate & +5% Load Protection,+10% Mining Rate & +10% Load Protection & +10% Mining Rate (Hoards) & +10% Mining Rate (Rich),+11% Mining Rate & +11% Load Protection & +11% Mining Rate (Hoards) & +11% Mining Rate (Rich)",
    "Meticulous (Gem),+5% Mining Rate (Gem),+10% Mining Rate (Gem),+10% Mining Rate (Gem) & +5% Load Protection (Gem),+10% Mining Rate (Gem) & +10% Load Protection (Gem) &+10% Mine Defense (Gem) & +10% Mining Rate (Rich Gem),+11% Mining Rate (Gem) & +11% Load Protection (Gem) &+11% Mine Defense (Gem) & +10% Mining Rate (Special)",
    "Meticulous (Metal),+5% Mining Rate (Metal),+10% Mining Rate (Metal),+10% Mining Rate (Metal) & +5% Load Protection (Metal),+10% Mining Rate (Metal) & +10% Load Protection (Metal) &+10% Mine Defense (Metal) & +10% Mining Rate (Rich Metal),+11% Mining Rate (Metal) & +11% Load Protection (Metal) &+11% Mine Defense (Metal)& +10% Mining Rate (Special)",
    "Meticulous (Mineral),+5% Mining Rate (Mineral),+10% Mining Rate (Mineral),+10% Mining Rate (Mineral) & +5% Load Protection (Mineral),+10% Mining Rate (Mineral) & +10% Load Protection (Mineral) &+10% Mine Defense (Mineral) & +10% Mining Rate (Rich Mineral),+11% Mining Rate (Metal) & +11% Load Protection (Metal) &+11% Mine Defense (Metal)& +10% Mining Rate (Special)",
    "Fixated (Bronze),+5% Mining Rate (Bronze),+10% Mining Rate (Bronze) & +5% Load Protection (Bronze),+15% Mining Rate (Bronze) & +10% Load Protection (Bronze),+20% Mining Rate (Bronze) & +20% Load Protection (Bronze) & +10% Mining Rate (Orc Hoard) & +10% Mining Rate (Rich Metal)",
    "Fixated (Iron),+5% Mining Rate (Iron),+10% Mining Rate (Iron) & +5% Load Protection (Iron),+15% Mining Rate (Iron) & +10% Load Protection (Iron),+20% Mining Rate (Iron) & +20% Load Protection (Iron) & +10% Mining Rate (Undead Hoard) & +10% Mining Rate (Rich Metal)",
    "Fixated (Steel),+5% Mining Rate (Steel),+10% Mining Rate (Steel) & +5% Load Protection (Steel),+15% Mining Rate (Steel) & +10% Load Protection (Steel),+20% Mining Rate (Steel) & +20% Load Protection (Steel) & +10% Mining Rate (Dragon Hoard) & +10% Mining Rate (Rich Metal)",
    "Fixated (Ruby),+5% Mining Rate (Ruby),+10% Mining Rate (Ruby) & +5% Load Protection (Ruby),+15% Mining Rate (Ruby) & +10% Load Protection (Ruby),+20% Mining Rate (Ruby) & +20% Load Protection (Ruby) & +10% Mining Rate (Orc Hoard) & +10% Mining Rate (Rich Gem)",
    "Fixated (Emerald),+5% Mining Rate (Emerald),+10% Mining Rate (Emerald) & +5% Load Protection (Emerald),+15% Mining Rate (Emerald) & +10% Load Protection (Emerald),+20% Mining Rate (Emerald) & +20% Load Protection (Emerald) & +10% Mining Rate (Undead Hoard) & +10% Mining Rate (Rich Gem)",
    "Fixated (Sapphire),+5% Mining Rate (Sapphire),+10% Mining Rate (Sapphire) & +5% Load Protection (Sapphire),+15% Mining Rate (Sapphire) & +10% Load Protection (Sapphire),+20% Mining Rate (Sapphire) & +20% Load Protection (Sapphire) & +10% Mining Rate (Dragon Hoard) & +10% Mining Rate (Rich Gem)",
    "Fixated (Salt),+5% Mining Rate (Salt),+10% Mining Rate (Salt) & +5% Load Protection (Salt),+15% Mining Rate (Salt) & +10% Load Protection (Salt),+20% Mining Rate (Salt) & +20% Load Protection (Salt) & +10% Mining Rate (Orc Hoard) & +10% Mining Rate (Rich Mineral)",
    "Fixated (Sulfur),+5% Mining Rate (Sulfur),+10% Mining Rate (Sulfur) & +5% Load Protection (Sulfur),+15% Mining Rate (Sulfur) & +10% Load Protection (Sulfur),+20% Mining Rate (Sulfur) & +20% Load Protection (Sulfur) & +10% Mining Rate (Undead Hoard) & +10% Mining Rate (Rich Mineral)",
    "Fixated (Mercury),+5% Mining Rate (Mercury),+10% Mining Rate (Mercury) & +5% Load Protection (Mercury),+15% Mining Rate (Mercury) & +10% Load Protection (Mercury),+20% Mining Rate (Mercury) & +20% Load Protection (Mercury) & +10% Mining Rate (Dragon Hoard) & +10% Mining Rate (Rich Mineral)",
    "Excavator (Gem), +5% Mining Rate (Gem), +5% Mining Load Capacity & +10% Mining Rate (Gem), +5% Mining Load Capacity & +10% Mining Rate (Gem) & +5% Mining Rate (Rich Gem), +10% Mining Load Capacity & +10% Mining Rate (Gem) & +10% Mining Rate (Hoards) & +10% Mining Rate (Rich Gem), +11% Mining Load Capacity & +11% Mining Rate (Gem) & +13% Mining Rate (Hoards) & +11% Mining Rate (Rich Gem) & +5% Mine Reset Chance",
    "Excavator (Metal), +5% Mining Rate (Metal), +5% Mining Load Capacity & +10% Mining Rate (Metal), +5% Mining Load Capacity & +10% Mining Rate (Metal) & +5% Mining Rate (Rich Metal), +10% Mining Load Capacity & +10% Mining Rate (Metal) & +10% Mining Rate (Hoards) & +10% Mining Rate (Rich Metal), +11% Mining Load Capacity & +11% Mining Rate (Metal) & +13% Mining Rate (Hoards) & +11% Mining Rate (Rich Metal) & +5% Mine Reset Chance",
    "Excavator (Mineral), +5% Mining Rate (Mineral), +5% Mining Load Capacity & +10% Mining Rate (Mineral), +5% Mining Load Capacity & +10% Mining Rate (Mineral) & +5% Mining Rate (Rich Mineral), +10% Mining Load Capacity & +10% Mining Rate (Mineral) & +10% Mining Rate (Hoards) & +10% Mining Rate (Rich Mineral), +11% Mining Load Capacity & +11% Mining Rate (Mineral) & +13% Mining Rate (Hoards) & +11% Mining Rate (Rich Mineral) & +5% Mine Reset Chance",
];
const Other = [
    "Inbred,-10% Charm Success & -10% Defeat Recovery &+10% Army Deploy Cost Efficiency & +10% Army Damage",
    "Bastard,-20% Army Speed & -20% Army Damage &+20% Trade Payout & +20% Dungeon Payout",
    "Careless,-5% Dungeon Speed & -5% Mining Rate &-5% Load Protection & -5% Travel Speed",
    "Cowardly,-5% Threaten Success & -5% Dungeon Speed &-5% Assault Success",
    "Foolish,-10% Bribe Defense & -5% Blackmail Defense &-10% Army Deploy Cost Efficiency",
    "Melancholic,+5% Charm Defense & -5% Charm Success &-5% Boink Success",
    "Nervous,-5% Threaten Success & -5% Travel Speed &-5% Dungeon Speed & -10% Army Deploy Cost Efficiency",
    "Pacifistic,-5% Threaten Success & -10% Assault Success &-10% Army Damage & -10% Army Health",
    "Impressionable,-5% Steal Identity Defense & -5% Bribe Defense",
    "Irrational,-5% Charm Success & -5% Threaten Defense &-5% Army Deploy Cost Efficiency",
    "Naive,-5% Charm Defense & -5% Bribe Defense &-5% Kiss Defense & -5% Boink Defense",
    "Scattered,-5% Bribe Defense & -5% Army Damage &-5% Army Health",
    "Squeamish,-5% Defeat Recovery & -5% Army Healing Speed &-5% Assault Defense",
    "Dense,-5% Trade Payout & -5% Blackmail Success &-5% Bribe Success",
    "Feeble,-10% Threaten Success & -5% Assault Success &-5% Army Speed",
    "Glass Jawed,-5% Assault Defense & -5% Army Health &-5% Defeat Recovery",
    "Hemophilic,-5% Assault Defense & -5% Defeat Recovery",
    "Repulsive,-10% Charm Success & -5% Kiss Success",
    "Sickly,-5% Defeat Recovery & -5% Army Healing Speed",
    "Unsightly,-5% Charm Success & -5% Kiss Success &-5% Boink Success",
    "Acrophobic,-90% Dungeon Speed & -90% Mining Rate &-90% Mine Defense & -90% City Defense",
    "Agoraphobic,-90% Trading Speed & -90% Trading Payout &-90% Trading Costs & -90% Charm Success",
    "Algophobic,-90% Assault Success & -90% Defeat Recovery &-90% Army Deploy Cost Efficiency & -90% Army Speed",
    "Gamophobic,-90% Propose Success & -90% Charm Success &-90% Kiss Success & -90% Boink Success",
    "Genophobic,-90% Kiss Success & -90% Kiss Success &-90% Charm Success",
    "Koinoniphobic,-90% Room Guarding Effectiveness & -90% Travel Speed (Dungeon) &Non-stacking penalty to Room Boosting/Room Helping",
    "Nyctophobic,-90% Travel Speed (Dungeon) & -90% Explore Recovery &-90% Dungeon Speed",
    "Sociophobic,-90% Charm Success & -90% Evict Success &-90% Blackmail Success & -90% Army Deploy Cost Efficiency",
    "Claustrophobic,-90% Charm Success & -90% Evict Success &-90% Blackmail Success & -90% Army Deploy Cost Efficiency",
    "Unreliable,Non-stacking penalty to Room Boosting and Room Helping Effectiveness"
];
const Special = [
    "Small Dungeon Cooldown,Small Dungeon Cooldown. Unable to explore dungeons for a moderate duration.",
    "Med. Dungeon Cooldown,Medium Dungeon Cooldown. Unable to explore dungeons for a long duration.",
    "Large Dungeon Cooldown,Large Dungeon Cooldown. Unable to explore dungeons for a very long duration.",
    "Married,This Noble is married to another Noble. Boinking with this Noble's spouse will create normal newborn Nobles with no Inbred or Bastard traits.",
    "Heartbreak,The spouse of this noble died and cannot perform romantic actions for several days.",
    "Frail,This noble is old and frail and has diminished capacities. Sacrificing them has no cost and will grant a small morale boost.",
    "Prisoner,This noble has become a prisoner and must be freed in order to return to the owner's family Keep.",
    "Ransomed,Ransom has been set for this noble. When the ransom is paid they will be set free.",
    "Condemned,This noble has been condemned to death & and will be scheduled for Execution in a matter of days where they will be executed and taken out of the game.",
    "Drink Me Drink,Consume this potion to make a noble tiny. Decreases the chance of capture and increases the odds of a successful Heist and Sabotage.",
    "Eat Me Cookie,Consume this cookie to make your noble big and tall. Increases their success rate when performing aggressive actions.",
    "Head Shrinking Powder,Use this powder against another noble. It's hard to take someone with such a small head seriously. They fail at all romantic actions until the effect wears off."
];
const Ultras = [
    `Fanatical,
    +22% Army Damage,
    +23% Army Damage,
    +25% Army Damage,
    +27% Army Damage,
    +28% Army Damage,
    +30% Army Damage,
    +32% Army Damage,
    +34% Army Damage,
    +35% Army Damage`,
    `Inspiring,
    +11% Army Damage & +11% Army Health &+10% Army Healing Speed & +10% Army Speed,
    +12% Army Damage & +12% Army Health &+10% Army Healing Speed & +10% Army Speed,
    +13% Army Damage & +13% Army Health &+10% Army Healing Speed & +10% Army Speed,
    +14% Army Damage & +14% Army Health &+10% Army Healing Speed & +10% Army Speed,
    +15% Army Damage & +15% Army Health &+10% Army Healing Speed & +10% Army Speed,
    +16% Army Damage & +16% Army Health &+10% Army Healing Speed & +10% Army Speed,
    +17% Army Damage & +17% Army Health &+10% Army Healing Speed & +10% Army Speed,
    +18% Army Damage & +18% Army Health &+10% Army Healing Speed & +10% Army Speed,
    +20% Army Damage & +20% Army Health &+10% Army Healing Speed & +10% Army Speed,
    +22% Army Damage & +22% Army Health &+10% Army Healing Speed & +10% Army Speed,
    +23% Army Damage & +23% Army Health &+10% Army Healing Speed & +10% Army Speed,
    +24% Army Damage & +24% Army Health &+10% Army Healing Speed & +10% Army Speed,
    +26% Army Damage & +26% Army Health &+10% Army Healing Speed & +10% Army Speed,
    +27% Army Damage & +27% Army Health &+10% Army Healing Speed & +10% Army Speed,
    +28% Army Damage & +28% Army Health &+10% Army Healing Speed & +10% Army Speed`,
    `Wise,
    +20% Army Deploy Cost Eff. & +12% Army Health &+10% Army Damage & +5% Army Speed,
    +20% Army Deploy Cost Eff. & +14% Army Health &+10% Army Damage & +7% Army Speed,
    +20% Army Deploy Cost Eff. & +16% Army Health &+10% Army Damage & +8% Army Speed,
    +20% Army Deploy Cost Eff. & +18% Army Health &+10% Army Damage & +9% Army Speed,
    +20% Army Deploy Cost Eff. & +19% Army Health &+10% Army Damage & +10% Army Speed,
    +20% Army Deploy Cost Eff. & +20% Army Health &+10% Army Damage & +10% Army Speed,
    +20% Army Deploy Cost Eff. & +22% Army Health &+10% Army Damage & +10% Army Speed,
    +20% Army Deploy Cost Eff. & +24% Army Health &+10% Army Damage & +10% Army Speed,
    +20% Army Deploy Cost Eff. & +25% Army Health &+10% Army Damage & +10% Army Speed,
    +20% Army Deploy Cost Eff. & +27% Army Health &+10% Army Damage & +10% Army Speed,
    +20% Army Deploy Cost Eff. & +28% Army Health &+10% Army Damage & +10% Army Speed,
    +20% Army Deploy Cost Eff. & +30% Army Health &+10% Army Damage & +10% Army Speed,
    +20% Army Deploy Cost Eff. & +31% Army Health &+10% Army Damage & +10% Army Speed,
    +20% Army Deploy Cost Eff. & +33% Army Health &+10% Army Damage & +10% Army Speed,
    +20% Army Deploy Cost Eff. & +35% Army Health &+10% Army Damage & +10% Army Speed`,
    `Staunch,
    +21% Army Damage &+11% Army Healing Speed,
    +22% Army Damage &+12% Army Healing Speed,
    +23% Army Damage &+13% Army Healing Speed,
    +24% Army Damage &+14% Army Healing Speed,
    +25% Army Damage &+15% Army Healing Speed,
    +26% Army Damage &+16% Army Healing Speed,
    +28% Army Damage &+18% Army Healing Speed,
    +28% Army Damage &+19% Army Healing Speed,
    +30% Army Damage &+20% Army Healing Speed`,
    `Cunning,
    +11% Army Deploy Cost Eff. & +11% Army Health &+11% Army Damage & +6% Army Healing Speed,
    +10% Army Deploy Cost Eff. & +12% Army Health &+12% Army Damage & +7% Army Healing Speed,
    +10% Army Deploy Cost Eff. & +13% Army Health &+13% Army Damage & +8% Army Healing Speed,
    +10% Army Deploy Cost Eff. & +14% Army Health &+14% Army Damage & +9% Army Healing Speed,
    +10% Army Deploy Cost Eff. & +15% Army Health &+15% Army Damage & +10% Army Healing Speed,
    +10% Army Deploy Cost Eff. & +16% Army Health &+16% Army Damage & +11% Army Healing Speed,
    +10% Army Deploy Cost Eff. & +18% Army Health &+18% Army Damage & +12% Army Healing Speed,
    +10% Army Deploy Cost Eff. & +19% Army Health &+19% Army Damage & +13% Army Healing Speed,
    +10% Army Deploy Cost Eff. & +20% Army Health &+20% Army Damage & +15% Army Healing Speed`,
    `Tough,
    +21% Assault Defense & +22% Army Health,
    +22% Assault Defense & +24% Army Health,
    +22% Assault Defense & +26% Army Health,
    +23% Assault Defense & +28% Army Health,
    +25% Assault Defense & +30% Army Health,
    +26% Assault Defense & +32% Army Health,
    +28% Assault Defense & +34% Army Health,
    +29% Assault Defense & +37% Army Health,
    +30% Assault Defense & +40% Army Health`,
    `Martial,
    +16% Troop Damage & +16% Machine Unit Damage & +11% Army Healing Speed,
    +17% Troop Damage & +17% Machine Unit Damage & +12% Army Healing Speed,
    +18% Troop Damage & +18% Machine Unit Damage & +13% Army Healing Speed,
    +19% Troop Damage & +19% Machine Unit Damage & +14% Army Healing Speed,
    +20% Troop Damage & +20% Machine Unit Damage & +15% Army Healing Speed,
    +21% Troop Damage & +21% Machine Unit Damage & +16% Army Healing Speed,
    +22% Troop Damage & +22% Machine Unit Damage & +17% Army Healing Speed,
    +23% Troop Damage & +23% Machine Unit Damage & +18% Army Healing Speed,
    +25% Troop Damage & +25% Machine Unit Damage & +20% Army Healing Speed`,
    `Formidable,
    +11% Troop Damage & +11% DPS (Arrow) Damage & +11% Troop Health & +11% Tank (Medium) Health,
    +12% Troop Damage & +12% DPS (Arrow) Damage & +12% Troop Health & +12% Tank (Medium) Health,
    +13% Troop Damage & +13% DPS (Arrow) Damage & +13% Troop Health & +13% Tank (Medium) Health,
    +14% Troop Damage & +14% DPS (Arrow) Damage & +14% Troop Health & +14% Tank (Medium) Health,
    +15% Troop Damage & +15% DPS (Arrow) Damage & +15% Troop Health & +15% Tank (Medium) Health,
    +16% Troop Damage & +16% DPS (Arrow) Damage & +16% Troop Health & +16% Tank (Medium) Health,
    +17% Troop Damage & +17% DPS (Arrow) Damage & +17% Troop Health & +17% Tank (Medium) Health,
    +18% Troop Damage & +18% DPS (Arrow) Damage & +18% Troop Health & +18% Tank (Medium) Health,
    +20% Troop Damage & +20% DPS (Arrow) Damage & +20% Troop Health & +20% Tank (Medium) Health`,
    `Bellicose,
    +11% Bonus Damage to Structures & +14% DPS (Bolt) Damage & +5% Army Speed & +14% Tank (Heavy) Health,
    +12% Bonus Damage to Structures & +15% DPS (Bolt) Damage & +5% Army Speed & +15% Tank (Heavy) Health,
    +13% Bonus Damage to Structures & +16% DPS (Bolt) Damage & +5% Army Speed & +16% Tank (Heavy) Health,
    +14% Bonus Damage to Structures & +18% DPS (Bolt) Damage & +7% Army Speed & +18% Tank (Heavy) Health,
    +15% Bonus Damage to Structures & +19% DPS (Bolt) Damage & +7% Army Speed & +19% Tank (Heavy) Health,
    +16% Bonus Damage to Structures & +20% DPS (Bolt) Damage & +7% Army Speed & +20% Tank (Heavy) Health,
    +17% Bonus Damage to Structures & +22% DPS (Bolt) Damage & +10% Army Speed & +2% Tank (Heavy) Health,
    +18% Bonus Damage to Structures & +23% DPS (Bolt) Damage & +10% Army Speed & +23% Tank (Heavy) Health,
    +20% Bonus Damage to Structures & +25% DPS (Bolt) Damage & +12% Army Speed & +25% Tank (Heavy) Health`,
    `Ruthless,
    +11% Troop Damage & +11% Machine Unit Damage & +11% DPS (Boulder) Damage & +11% Tank (Light) Health,
    +12% Troop Damage & +12% Machine Unit Damage & +12% DPS (Boulder) Damage & +12% Tank (Light) Health,
    +13% Troop Damage & +13% Machine Unit Damage & +13% DPS (Boulder) Damage & +13% Tank (Light) Health,
    +14% Troop Damage & +14% Machine Unit Damage & +14% DPS (Boulder) Damage & +14% Tank (Light) Health,
    +15% Troop Damage & +15% Machine Unit Damage & +15% DPS (Boulder) Damage & +15% Tank (Light) Health,
    +16% Troop Damage & +16% Machine Unit Damage & +16% DPS (Boulder) Damage & +16% Tank (Light) Health,
    +17% Troop Damage & +17% Machine Unit Damage & +17% DPS (Boulder) Damage & +17% Tank (Light) Health,
    +18% Troop Damage & +18% Machine Unit Damage & +18% DPS (Boulder) Damage & +18% Tank (Light) Health,
    +20% Troop Damage & +20% Machine Unit Damage & +20% DPS (Boulder) Damage & +20% Tank (Light) Health`,
    `Brilliant,
    +21% Heist Success & +21% Jailbreak &+21% Trading Costs & +21% Trade Payout & Non-stacking Room Boost Effectiveness bonus,
    +22% Heist Success & +22% Jailbreak &+22% Trading Costs & +22% Trade Payout & Non-stacking Room Boost Effectiveness bonus,
    +23% Heist Success & +23% Jailbreak &+23% Trading Costs & +23% Trade Payout & Non-stacking Room Boost Effectiveness bonus,
    +24% Heist Success & +24% Jailbreak &+24% Trading Costs & +24% Trade Payout & Non-stacking Room Boost Effectiveness bonus,
    +25% Heist Success & +25% Jailbreak &+25% Trading Costs & +25% Trade Payout & Non-stacking Room Boost Effectiveness bonus,
    +26% Heist Success & +26% Jailbreak &+26% Trading Costs & +26% Trade Payout & Non-stacking Room Boost Effectiveness bonus,
    +28% Heist Success & +28% Jailbreak &+28% Trading Costs & +28% Trade Payout & Non-stacking Room Boost Effectiveness bonus,
    +29% Heist Success & +29% Jailbreak &+29% Trading Costs & +29% Trade Payout & Non-stacking Room Boost Effectiveness bonus,
    +30% Heist Success & +30% Jailbreak &+30% Trading Costs & +30% Trade Payout & Non-stacking Room Boost Effectiveness bonus,
    +32% Heist Success & +32% Jailbreak &+32% Trading Costs & +32% Trade Payout & Non-stacking Room Boost Effectiveness bonus,
    +33% Heist Success & +33% Jailbreak &+33% Trading Costs & +33% Trade Payout & Non-stacking Room Boost Effectiveness bonus,
    +34% Heist Success & +34% Jailbreak &+34% Trading Costs & +34% Trade Payout & Non-stacking Room Boost Effectiveness bonus,
    +36% Heist Success & +36% Jailbreak &+36% Trading Costs & +36% Trade Payout & Non-stacking Room Boost Effectiveness bonus,
    +37% Heist Success & +37% Jailbreak &+37% Trading Costs & +37% Trade Payout & Non-stacking Room Boost Effectiveness bonus,
    +38% Heist Success & +38% Jailbreak &+38% Trading Costs & +38% Trade Payout & Non-stacking Room Boost Effectiveness bonus`,
    `Shrewd,
    +21% Trading Costs & +21% Trade Payout,
    +22% Trading Costs & +22% Trade Payout,
    +23% Trading Costs & +23% Trade Payout,
    +24% Trading Costs & +24% Trade Payout,
    +25% Trading Costs & +25% Trade Payout,
    +26% Trading Costs & +26% Trade Payout,
    +27% Trading Costs & +27% Trade Payout,
    +28% Trading Costs & +28% Trade Payout,
    +30% Trading Costs & +30% Trade Payout`,
    `Persuasive,
    +21% Charm Success & +21% Trading Costs &+11% Trade Payout & +11% Bribe Success,
    +22% Charm Success & +22% Trading Costs &+12% Trade Payout & +12% Bribe Success,
    +23% Charm Success & +23% Trading Costs &+13% Trade Payout & +13% Bribe Success,
    +24% Charm Success & +24% Trading Costs &+14% Trade Payout & +14% Bribe Success,
    +25% Charm Success & +25% Trading Costs &+15% Trade Payout & +15% Bribe Success,
    +26% Charm Success & +26% Trading Costs &+16% Trade Payout & +16% Bribe Success,
    +27% Charm Success & +27% Trading Costs &+17% Trade Payout & +17% Bribe Success,
    +28% Charm Success & +28% Trading Costs &+18% Trade Payout & +18% Bribe Success,
    +30% Charm Success & +30% Trading Costs &+20% Trade Payout & +20% Bribe Success`,
    `Bright,
    +21% Heist Success & +21% Jailbreak & Non-stacking Room Boost Effectiveness bonus,
    +22% Heist Success & +22% Jailbreak & Non-stacking Room Boost Effectiveness bonus,
    +23% Heist Success & +23% Jailbreak & Non-stacking Room Boost Effectiveness bonus,
    +24% Heist Success & +24% Jailbreak & Non-stacking Room Boost Effectiveness bonus,
    +25% Heist Success & +25% Jailbreak & Non-stacking Room Boost Effectiveness bonus,
    +26% Heist Success & +26% Jailbreak & Non-stacking Room Boost Effectiveness bonus,
    +28% Heist Success & +28% Jailbreak & Non-stacking Room Boost Effectiveness bonus,
    +29% Heist Success & +29% Jailbreak & Non-stacking Room Boost Effectiveness bonus,
    +30% Heist Success & +30% Jailbreak & Non-stacking Room Boost Effectiveness bonus`,
    `Observant,
    +22% Dungeon Payout,
    +24% Dungeon Payout,
    +26% Dungeon Payout,
    +29% Dungeon Payout,
    +31% Dungeon Payout,
    +33% Dungeon Payout,
    +36% Dungeon Payout,
    +38% Dungeon Payout,
    +40% Dungeon Payout`,
    `Perceptive,
    +21% Dungeon Payout & 5% Dungeon Speed &Non-stacking bonus to finding extra rooms via any Delve Talent,
    +23% Dungeon Payout & 7% Dungeon Speed &Non-stacking bonus to finding extra rooms via any Delve Talent,
    +24% Dungeon Payout & 9% Dungeon Speed &Non-stacking bonus to finding extra rooms via any Delve Talent,
    +25% Dungeon Payout & 11% Dungeon Speed &Non-stacking bonus to finding extra rooms via any Delve Talent,
    +26% Dungeon Payout & 13% Dungeon Speed &Non-stacking bonus to finding extra rooms via any Delve Talent,
    +27% Dungeon Payout & 15% Dungeon Speed &Non-stacking bonus to finding extra rooms via any Delve Talent,
    +28% Dungeon Payout & 17% Dungeon Speed &Non-stacking bonus to finding extra rooms via any Delve Talent,
    +29% Dungeon Payout & 19% Dungeon Speed &Non-stacking bonus to finding extra rooms via any Delve Talent,
    +30% Dungeon Payout & 20% Dungeon Speed &Non-stacking bonus to finding extra rooms via any Delve Talent`,
    `Intrepid,
    +21% Explore Recovery (Small Dungeon) & +21% Explore Recovery (Med Dungeon) &+21% Explore Recovery (Large Dungeon) & +21% Explore Recovery (Massive Dungeon) & +21% Travel Speed (Dungeon),
    +22% Explore Recovery (Small Dungeon) & +22% Explore Recovery (Med Dungeon) &+22% Explore Recovery (Large Dungeon) & +22% Travel Speed (Dungeon),
    +23% Explore Recovery (Small Dungeon) & +23% Explore Recovery (Med Dungeon) &+23% Explore Recovery (Large Dungeon) & +23% Travel Speed (Dungeon),
    +24% Explore Recovery (Small Dungeon) & +24% Explore Recovery (Med Dungeon) &+24% Explore Recovery (Large Dungeon) & +24% Travel Speed (Dungeon),
    +25% Explore Recovery (Small Dungeon) & +25% Explore Recovery (Med Dungeon) &+25% Explore Recovery (Large Dungeon) & +25% Travel Speed (Dungeon),
    +26% Explore Recovery (Small Dungeon) & +26% Explore Recovery (Med Dungeon) &+26% Explore Recovery (Large Dungeon) & +26% Travel Speed (Dungeon),
    +27% Explore Recovery (Small Dungeon) & +27% Explore Recovery (Med Dungeon) &+27% Explore Recovery (Large Dungeon) & +27% Travel Speed (Dungeon),
    +28% Explore Recovery (Small Dungeon) & +28% Explore Recovery (Med Dungeon) &+28% Explore Recovery (Large Dungeon) & +28% Travel Speed (Dungeon),
    +30% Explore Recovery (Small Dungeon) & +30% Explore Recovery (Med Dungeon) &+30% Explore Recovery (Large Dungeon) & +30% Travel Speed (Dungeon)`,
    `Thrillseeking,
    +21% Travel Speed (Dungeon) & +21% Explore Recovery & 2% Dungeon Payout,
    +22% Travel Speed (Dungeon) & +22% Explore Recovery & 4% Dungeon Payout,
    +23% Travel Speed (Dungeon) & +23% Explore Recovery & 6% Dungeon Payout,
    +24% Travel Speed (Dungeon) & +24% Explore Recovery & 8% Dungeon Payout,
    +25% Travel Speed (Dungeon) & +25% Explore Recovery & 10% Dungeon Payout,
    +26% Travel Speed (Dungeon) & +26% Explore Recovery & 12% Dungeon Payout,
    +27% Travel Speed (Dungeon) & +27% Explore Recovery & 14% Dungeon Payout,
    +28% Travel Speed (Dungeon) & +28% Explore Recovery & 16% Dungeon Payout,
    +30% Travel Speed (Dungeon) & +30% Explore Recovery & 20% Dungeon Payout`,
    `Lightfooted,
    +21% Travel Speed (Dungeon) & +21% Dungeon Speed & +5% Explore Recovery & +5% Dungeon Payout,
    +22% Travel Speed (Dungeon) & +22% Dungeon Speed & +6% Explore Recovery & +6% Dungeon Payout,
    +23% Travel Speed (Dungeon) & +23% Dungeon Speed & +7% Explore Recovery & +7% Dungeon Payout,
    +24% Travel Speed (Dungeon) & +24% Dungeon Speed & +8% Explore Recovery & +8% Dungeon Payout,
    +25% Travel Speed (Dungeon) & +25% Dungeon Speed & +9% Explore Recovery & +9% Dungeon Payout,
    +26% Travel Speed (Dungeon) & +26% Dungeon Speed & +10% Explore Recovery & +10% Dungeon Payout,
    +27% Travel Speed (Dungeon) & +27% Dungeon Speed & +11% Explore Recovery & +11% Dungeon Payout,
    +28% Travel Speed (Dungeon) & +28% Dungeon Speed & +13% Explore Recovery & +13% Dungeon Payout,
    +30% Travel Speed (Dungeon) & +30% Dungeon Speed & +15% Explore Recovery & +15% Dungeon Payout`,
    `Meticulous (Metal),
    +11% Mining Rate (Metal) & +11% Load Protection (Metal) &+11% Mine Defense (Metal)& +10% Mining Rate (Special),
    +12% Mining Rate (Metal) & +12% Load Protection (Metal) &+12% Mine Defense (Metal)& +10% Mining Rate (Special),
    +13% Mining Rate (Metal) & +13% Load Protection (Metal) &+13% Mine Defense (Metal)& +10% Mining Rate (Special),
    +14% Mining Rate (Metal) & +14% Load Protection (Metal) &+14% Mine Defense (Metal)& +10% Mining Rate (Special),
    +15% Mining Rate (Metal) & +15% Load Protection (Metal) &+15% Mine Defense (Metal)& +10% Mining Rate (Special),
    +16% Mining Rate (Metal) & +16% Load Protection (Metal) &+16% Mine Defense (Metal)& +10% Mining Rate (Special),
    +18% Mining Rate (Metal) & +18% Load Protection (Metal) &+18% Mine Defense (Metal)& +10% Mining Rate (Special),
    +19% Mining Rate (Metal) & +19% Load Protection (Metal) &+19% Mine Defense (Metal)& +10% Mining Rate (Special),
    +20% Mining Rate (Metal) & +20% Load Protection (Metal) &+20% Mine Defense (Metal)& +10% Mining Rate (Special)`,
    `Meticulous (Mineral),
    +11% Mining Rate (Mineral) & +11% Load Protection (Mineral) &+11% Mine Defense (Mineral)& +10% Mining Rate (Special),
    +12% Mining Rate (Mineral) & +12% Load Protection (Mineral) &+12% Mine Defense (Mineral)& +10% Mining Rate (Special),
    +13% Mining Rate (Mineral) & +13% Load Protection (Mineral) &+13% Mine Defense (Mineral)& +10% Mining Rate (Special),
    +14% Mining Rate (Mineral) & +14% Load Protection (Mineral) &+14% Mine Defense (Mineral)& +10% Mining Rate (Special),
    +15% Mining Rate (Mineral) & +15% Load Protection (Mineral) &+15% Mine Defense (Mineral)& +10% Mining Rate (Special),
    +16% Mining Rate (Mineral) & +16% Load Protection (Mineral) &+16% Mine Defense (Mineral)& +10% Mining Rate (Special),
    +18% Mining Rate (Mineral) & +18% Load Protection (Mineral) &+18% Mine Defense (Mineral)& +10% Mining Rate (Special),
    +19% Mining Rate (Mineral) & +19% Load Protection (Mineral) &+19% Mine Defense (Mineral)& +10% Mining Rate (Special),
    +20% Mining Rate (Mineral) & +20% Load Protection (Mineral) &+20% Mine Defense (Mineral)& +10% Mining Rate (Special)`,
    `Meticulous (Gem),
    +11% Mining Rate (Gem) & +11% Load Protection (Gem) &+11% Mine Defense (Gem)& +10% Mining Rate (Special),
    +12% Mining Rate (Gem) & +12% Load Protection (Gem) &+12% Mine Defense (Gem)& +10% Mining Rate (Special),
    +13% Mining Rate (Gem) & +13% Load Protection (Gem) &+13% Mine Defense (Gem)& +10% Mining Rate (Special),
    +14% Mining Rate (Gem) & +14% Load Protection (Gem) &+14% Mine Defense (Gem)& +10% Mining Rate (Special),
    +15% Mining Rate (Gem) & +15% Load Protection (Gem) &+15% Mine Defense (Gem)& +10% Mining Rate (Special),
    +16% Mining Rate (Gem) & +16% Load Protection (Gem) &+16% Mine Defense (Gem)& +10% Mining Rate (Special),
    +18% Mining Rate (Gem) & +18% Load Protection (Gem) &+18% Mine Defense (Gem)& +10% Mining Rate (Special),
    +19% Mining Rate (Gem) & +19% Load Protection (Gem) &+19% Mine Defense (Gem)& +10% Mining Rate (Special),
    +20% Mining Rate (Gem) & +20% Load Protection (Gem) &+20% Mine Defense (Gem)& +10% Mining Rate (Special)`,
    `Exacting,
    +11% Mining Rate & +11% Load Protection & +11% Mining Rate (Hoards) & +11% Mining Rate (Rich),
    +12% Mining Rate & +12% Load Protection & +12% Mining Rate (Hoards) & +12% Mining Rate (Rich),
    +13% Mining Rate & +13% Load Protection & +13% Mining Rate (Hoards) & +13% Mining Rate (Rich),
    +14% Mining Rate & +14% Load Protection & +14% Mining Rate (Hoards) & +14% Mining Rate (Rich),
    +15% Mining Rate & +15% Load Protection & +15% Mining Rate (Hoards) & +15% Mining Rate (Rich),
    +16% Mining Rate & +16% Load Protection & +16% Mining Rate (Hoards) & +16% Mining Rate (Rich),
    +17% Mining Rate & +17% Load Protection & +17% Mining Rate (Hoards) & +17% Mining Rate (Rich),
    +18% Mining Rate & +18% Load Protection & +18% Mining Rate (Hoards) & +18% Mining Rate (Rich),
    +20% Mining Rate & +20% Load Protection & +20% Mining Rate (Hoards) & +20% Mining Rate (Rich)`,
    `Excavator (Gem),
    +11% Mining Load Capacity & +11% Mining Rate (Gem) & +13% Mining Rate (Hoards) & +11% Mining Rate (Rich Gem) & +5% Mine Reset Chance,
    +12% Mining Load Capacity & +12% Mining Rate (Gem) & +16% Mining Rate (Hoards) & +12% Mining Rate (Rich Gem) & +5% Mine Reset Chance,
    +13% Mining Load Capacity & +13% Mining Rate (Gem) & +19% Mining Rate (Hoards) & +13% Mining Rate (Rich Gem) & +5% Mine Reset Chance,
    +14% Mining Load Capacity & +14% Mining Rate (Gem) & +22% Mining Rate (Hoards) & +14% Mining Rate (Rich Gem) & +5% Mine Reset Chance,
    +15% Mining Load Capacity & +15% Mining Rate (Gem) & +25% Mining Rate (Hoards) & +15% Mining Rate (Rich Gem) & +5% Mine Reset Chance,
    +16% Mining Load Capacity & +16% Mining Rate (Gem) & +28% Mining Rate (Hoards) & +16% Mining Rate (Rich Gem) & +5% Mine Reset Chance,
    +18% Mining Load Capacity & +18% Mining Rate (Gem) & +32% Mining Rate (Hoards) & +18% Mining Rate (Rich Gem) & +5% Mine Reset Chance,
    +19% Mining Load Capacity & +19% Mining Rate (Gem) & +36% Mining Rate (Hoards) & +19% Mining Rate (Rich Gem) & +5% Mine Reset Chance,
    +20% Mining Load Capacity & +20% Mining Rate (Gem) & +40% Mining Rate (Hoards) & +20% Mining Rate (Rich Gem) & +5% Mine Reset Chance`,
    `Excavator (Metal),
    +11% Mining Load Capacity & +11% Mining Rate (Metal) & +13% Mining Rate (Hoards) & +11% Mining Rate (Rich Metal) & +5% Mine Reset Chance,
    +12% Mining Load Capacity & +12% Mining Rate (Metal) & +16% Mining Rate (Hoards) & +12% Mining Rate (Rich Metal) & +5% Mine Reset Chance,
    +13% Mining Load Capacity & +13% Mining Rate (Metal) & +19% Mining Rate (Hoards) & +13% Mining Rate (Rich Metal) & +5% Mine Reset Chance,
    +14% Mining Load Capacity & +14% Mining Rate (Metal) & +22% Mining Rate (Hoards) & +14% Mining Rate (Rich Metal) & +5% Mine Reset Chance,
    +15% Mining Load Capacity & +15% Mining Rate (Metal) & +25% Mining Rate (Hoards) & +15% Mining Rate (Rich Metal) & +5% Mine Reset Chance,
    +16% Mining Load Capacity & +16% Mining Rate (Metal) & +28% Mining Rate (Hoards) & +16% Mining Rate (Rich Metal) & +5% Mine Reset Chance,
    +18% Mining Load Capacity & +18% Mining Rate (Metal) & +32% Mining Rate (Hoards) & +18% Mining Rate (Rich Metal) & +5% Mine Reset Chance,
    +19% Mining Load Capacity & +19% Mining Rate (Metal) & +36% Mining Rate (Hoards) & +19% Mining Rate (Rich Metal) & +5% Mine Reset Chance,
    +20% Mining Load Capacity & +20% Mining Rate (Metal) & +40% Mining Rate (Hoards) & +20% Mining Rate (Rich Metal) & +5% Mine Reset Chance`,
    `Excavator (Mineral),
    +11% Mining Load Capacity & +11% Mining Rate (Mineral) & +13% Mining Rate (Hoards) & +11% Mining Rate (Rich Mineral) & +5% Mine Reset Chance,
    +12% Mining Load Capacity & +12% Mining Rate (Mineral) & +16% Mining Rate (Hoards) & +12% Mining Rate (Rich Mineral) & +5% Mine Reset Chance,
    +13% Mining Load Capacity & +13% Mining Rate (Mineral) & +19% Mining Rate (Hoards) & +13% Mining Rate (Rich Mineral) & +5% Mine Reset Chance,
    +14% Mining Load Capacity & +14% Mining Rate (Mineral) & +22% Mining Rate (Hoards) & +14% Mining Rate (Rich Mineral) & +5% Mine Reset Chance,
    +15% Mining Load Capacity & +15% Mining Rate (Mineral) & +25% Mining Rate (Hoards) & +15% Mining Rate (Rich Mineral) & +5% Mine Reset Chance,
    +16% Mining Load Capacity & +16% Mining Rate (Mineral) & +28% Mining Rate (Hoards) & +16% Mining Rate (Rich Mineral) & +5% Mine Reset Chance,
    +18% Mining Load Capacity & +18% Mining Rate (Mineral) & +32% Mining Rate (Hoards) & +18% Mining Rate (Rich Mineral) & +5% Mine Reset Chance,
    +19% Mining Load Capacity & +19% Mining Rate (Mineral) & +36% Mining Rate (Hoards) & +19% Mining Rate (Rich Mineral) & +5% Mine Reset Chance,
    +20% Mining Load Capacity & +20% Mining Rate (Mineral) & +40% Mining Rate (Hoards) & +20% Mining Rate (Rich Mineral) & +5% Mine Reset Chance`,
    `Astute,
    +12% Trade Payout & +12% Dungeon Payout &+12% Trading Speed & +12% Dungeon Speed,
    +14% Trade Payout & +14% Dungeon Payout &+14% Trading Speed & +14% Dungeon Speed,
    +16% Trade Payout & +16% Dungeon Payout &+16% Trading Speed & +16% Dungeon Speed,
    +18% Trade Payout & +18% Dungeon Payout &+18% Trading Speed & +18% Dungeon Speed,
    +20% Trade Payout & +20% Dungeon Payout &+20% Trading Speed & +20% Dungeon Speed,
    +22% Trade Payout & +22% Dungeon Payout &+22% Trading Speed & +22% Dungeon Speed,
    +24% Trade Payout & +24% Dungeon Payout &+24% Trading Speed & +24% Dungeon Speed,
    +27% Trade Payout & +27% Dungeon Payout &+27% Trading Speed & +27% Dungeon Speed,
    +30% Trade Payout & +30% Dungeon Payout &+30% Trading Speed & +30% Dungeon Speed`,
    `Likeable,
    +21% Charm Success & +11% Trading Costs &+11% Trade Payout & +21% Boink Success,
    +22% Charm Success & +12% Trading Costs &+12% Trade Payout & +22% Boink Success,
    +23% Charm Success & +13% Trading Costs &+13% Trade Payout & +23% Boink Success,
    +24% Charm Success & +14% Trading Costs &+14% Trade Payout & +24% Boink Success,
    +25% Charm Success & +15% Trading Costs &+15% Trade Payout & +25% Boink Success,
    +26% Charm Success & +16% Trading Costs &+16% Trade Payout & +26% Boink Success,
    +28% Charm Success & +18% Trading Costs &+18% Trade Payout & +28% Boink Success,
    +28% Charm Success & +19% Trading Costs &+19% Trade Payout & +28% Boink Success,
    +30% Charm Success & +20% Trading Costs &+20% Trade Payout & +30% Boink Success`
]

// Run on the Wiki Traits Page Console
function scrapeWiki() {
    var csv_data = [];
    // Get each row data
    var rows = document.getElementsByTagName('tr');
    for (var i = 0; i < rows.length; i++) {

        // Get each column data
        var cols = rows[i].querySelectorAll('td,th');

        // Stores each csv row data
        var csvrow = [];
        for (var j = 0; j < cols.length; j++) {

            // Get the text data of each cell of
            // a row and push it to csvrow
            csvrow.push(cols[j].innerText.trim().replaceAll(',', ' &').replaceAll('\n', ''));
        }

        // Combine each column value with comma
        csv_data.push(csvrow.join(","));
    }
}

function printStatesList() {
    var csv = "";
    $('.stateRegion').each((key, element) => {
        var row = "";
        console.log(element);
        row += element.dataset.id + ", ";
        row += element.classList.toString().split(' ').join(", ");
        csv += row + "\n";
    });
    console.log(csv);
}

var names = ["Aaran", "Aaren", "Aarez", "Aarman", "Aaron", "Aaron-James", "Aarron", "Aaryan", "Aaryn", "Aayan", "Aazaan", "Abaan", "Abbas", "Abdallah", "Abdalroof", "Abdihakim", "Abdirahman", "Abdisalam", "Abdul", "Abdul-Aziz", "Abdulbasir", "Abdulkadir", "Abdulkarem", "Abdulkhader", "Abdullah", "Abdul-Majeed", "Abdulmalik", "Abdul-Rehman", "Abdur", "Abdurraheem", "Abdur-Rahman", "Abdur-Rehmaan", "Abel", "Abhinav", "Abhisumant", "Abid", "Abir", "Abraham", "Abu", "Abubakar", "Ace", "Adain", "Adam", "Adam-James", "Addison", "Addisson", "Adegbola", "Adegbolahan", "Aden", "Adenn", "Adie", "Adil", "Aditya", "Adnan", "Adrian", "Adrien", "Aedan", "Aedin", "Aedyn", "Aeron", "Afonso", "Ahmad", "Ahmed", "Ahmed-Aziz", "Ahoua", "Ahtasham", "Aiadan", "Aidan", "Aiden", "Aiden-Jack", "Aiden-Vee", "Aidian", "Aidy", "Ailin", "Aiman", "Ainsley", "Ainslie", "Airen", "Airidas", "Airlie", "AJ", "Ajay", "A-Jay", "Ajayraj", "Akan", "Akram", "Al", "Ala", "Alan", "Alanas", "Alasdair", "Alastair", "Alber", "Albert", "Albie", "Aldred", "Alec", "Aled", "Aleem", "Aleksandar", "Aleksander", "Aleksandr", "Aleksandrs", "Alekzander", "Alessandro", "Alessio", "Alex", "Alexander", "Alexei", "Alexx", "Alexzander", "Alf", "Alfee", "Alfie", "Alfred", "Alfy", "Alhaji", "Al-Hassan", "Ali", "Aliekber", "Alieu", "Alihaider", "Alisdair", "Alishan", "Alistair", "Alistar", "Alister", "Aliyaan", "Allan", "Allan-Laiton", "Allen", "Allesandro", "Allister", "Ally", "Alphonse", "Altyiab", "Alum", "Alvern", "Alvin", "Alyas", "Amaan", "Aman", "Amani", "Ambanimoh", "Ameer", "Amgad", "Ami", "Amin", "Amir", "Ammaar", "Ammar", "Ammer", "Amolpreet", "Amos", "Amrinder", "Amrit", "Amro", "Anay", "Andrea", "Andreas", "Andrei", "Andrejs", "Andrew", "Andy", "Anees", "Anesu", "Angel", "Angelo", "Angus", "Anir", "Anis", "Anish", "Anmolpreet", "Annan", "Anndra", "Anselm", "Anthony", "Anthony-John", "Antoine", "Anton", "Antoni", "Antonio", "Antony", "Antonyo", "Anubhav", "Aodhan", "Aon", "Aonghus", "Apisai", "Arafat", "Aran", "Arandeep", "Arann", "Aray", "Arayan", "Archibald", "Archie", "Arda", "Ardal", "Ardeshir", "Areeb", "Areez", "Aref", "Arfin", "Argyle", "Argyll", "Ari", "Aria", "Arian", "Arihant", "Aristomenis", "Aristotelis", "Arjuna", "Arlo", "Armaan", "Arman", "Armen", "Arnab", "Arnav", "Arnold", "Aron", "Aronas", "Arran", "Arrham", "Arron", "Arryn", "Arsalan", "Artem", "Arthur", "Artur", "Arturo", "Arun", "Arunas", "Arved", "Arya", "Aryan", "Aryankhan", "Aryian", "Aryn", "Asa", "Asfhan", "Ash", "Ashlee-jay", "Ashley", "Ashton", "Ashton-Lloyd", "Ashtyn", "Ashwin", "Asif", "Asim", "Aslam", "Asrar", "Ata", "Atal", "Atapattu", "Ateeq", "Athol", "Athon", "Athos-Carlos", "Atli", "Atom", "Attila", "Aulay", "Aun", "Austen", "Austin", "Avani", "Averon", "Avi", "Avinash", "Avraham", "Awais", "Awwal", "Axel", "Ayaan", "Ayan", "Aydan", "Ayden", "Aydin", "Aydon", "Ayman", "Ayomide", "Ayren", "Ayrton", "Aytug", "Ayub", "Ayyub", "Azaan", "Azedine", "Azeem", "Azim", "Aziz", "Azlan", "Azzam", "Azzedine", "Babatunmise", "Babur", "Bader", "Badr", "Badsha", "Bailee", "Bailey", "Bailie", "Bailley", "Baillie", "Baley", "Balian", "Banan", "Barath", "Barkley", "Barney", "Baron", "Barrie", "Barry", "Bartlomiej", "Bartosz", "Basher", "Basile", "Baxter", "Baye", "Bayley", "Beau", "Beinn", "Bekim", "Believe", "Ben", "Bendeguz", "Benedict", "Benjamin", "Benjamyn", "Benji", "Benn", "Bennett", "Benny", "Benoit", "Bentley", "Berkay", "Bernard", "Bertie", "Bevin", "Bezalel", "Bhaaldeen", "Bharath", "Bilal", "Bill", "Billy", "Binod", "Bjorn", "Blaike", "Blaine", "Blair", "Blaire", "Blake", "Blazej", "Blazey", "Blessing", "Blue", "Blyth", "Bo", "Boab", "Bob", "Bobby", "Bobby-Lee", "Bodhan", "Boedyn", "Bogdan", "Bohbi", "Bony", "Bowen", "Bowie", "Boyd", "Bracken", "Brad", "Bradan", "Braden", "Bradley", "Bradlie", "Bradly", "Brady", "Bradyn", "Braeden", "Braiden", "Brajan", "Brandan", "Branden", "Brandon", "Brandonlee", "Brandon-Lee", "Brandyn", "Brannan", "Brayden", "Braydon", "Braydyn", "Breandan", "Brehme", "Brendan", "Brendon", "Brendyn", "Breogan", "Bret", "Brett", "Briaddon", "Brian", "Brodi", "Brodie", "Brody", "Brogan", "Broghan", "Brooke", "Brooklin", "Brooklyn", "Bruce", "Bruin", "Bruno", "Brunon", "Bryan", "Bryce", "Bryden", "Brydon", "Brydon-Craig", "Bryn", "Brynmor", "Bryson", "Buddy", "Bully", "Burak", "Burhan", "Butali", "Butchi", "Byron", "Cabhan", "Cadan", "Cade", "Caden", "Cadon", "Cadyn", "Caedan", "Caedyn", "Cael", "Caelan", "Caelen", "Caethan", "Cahl", "Cahlum", "Cai", "Caidan", "Caiden", "Caiden-Paul", "Caidyn", "Caie", "Cailaen", "Cailean", "Caileb-John", "Cailin", "Cain", "Caine", "Cairn", "Cal", "Calan", "Calder", "Cale", "Calean", "Caleb", "Calen", "Caley", "Calib", "Calin", "Callahan", "Callan", "Callan-Adam", "Calley", "Callie", "Callin", "Callum", "Callun", "Callyn", "Calum", "Calum-James", "Calvin", "Cambell", "Camerin", "Cameron", "Campbel", "Campbell", "Camron", "Caolain", "Caolan", "Carl", "Carlo", "Carlos", "Carrich", "Carrick", "Carson", "Carter", "Carwyn", "Casey", "Casper", "Cassy", "Cathal", "Cator", "Cavan", "Cayden", "Cayden-Robert", "Cayden-Tiamo", "Ceejay", "Ceilan", "Ceiran", "Ceirin", "Ceiron", "Cejay", "Celik", "Cephas", "Cesar", "Cesare", "Chad", "Chaitanya", "Chang-Ha", "Charles", "Charley", "Charlie", "Charly", "Chase", "Che", "Chester", "Chevy", "Chi", "Chibudom", "Chidera", "Chimsom", "Chin", "Chintu", "Chiqal", "Chiron", "Chris", "Chris-Daniel", "Chrismedi", "Christian", "Christie", "Christoph", "Christopher", "Christopher-Lee", "Christy", "Chu", "Chukwuemeka", "Cian", "Ciann", "Ciar", "Ciaran", "Ciarian", "Cieran", "Cillian", "Cillin", "Cinar", "CJ", "C-Jay", "Clark", "Clarke", "Clayton", "Clement", "Clifford", "Clyde", "Cobain", "Coban", "Coben", "Cobi", "Cobie", "Coby", "Codey", "Codi", "Codie", "Cody", "Cody-Lee", "Coel", "Cohan", "Cohen", "Colby", "Cole", "Colin", "Coll", "Colm", "Colt", "Colton", "Colum", "Colvin", "Comghan", "Conal", "Conall", "Conan", "Conar", "Conghaile", "Conlan", "Conley", "Conli", "Conlin", "Conlly", "Conlon", "Conlyn", "Connal", "Connall", "Connan", "Connar", "Connel", "Connell", "Conner", "Connolly", "Connor", "Connor-David", "Conor", "Conrad", "Cooper", "Copeland", "Coray", "Corben", "Corbin", "Corey", "Corey-James", "Corey-Jay", "Cori", "Corie", "Corin", "Cormac", "Cormack", "Cormak", "Corran", "Corrie", "Cory", "Cosmo", "Coupar", "Craig", "Craig-James", "Crawford", "Creag", "Crispin", "Cristian", "Crombie", "Cruiz", "Cruz", "Cuillin", "Cullen", "Cullin", "Curtis", "Cyrus", "Daanyaal", "Daegan", "Daegyu", "Dafydd", "Dagon", "Dailey", "Daimhin", "Daithi", "Dakota", "Daksh", "Dale", "Dalong", "Dalton", "Damian", "Damien", "Damon", "Dan", "Danar", "Dane", "Danial", "Daniel", "Daniele", "Daniel-James", "Daniels", "Daniil", "Danish", "Daniyal", "Danniel", "Danny", "Dante", "Danyal", "Danyil", "Danys", "Daood", "Dara", "Darach", "Daragh", "Darcy", "D'arcy", "Dareh", "Daren", "Darien", "Darius", "Darl", "Darn", "Darrach", "Darragh", "Darrel", "Darrell", "Darren", "Darrie", "Darrius", "Darroch", "Darryl", "Darryn", "Darwyn", "Daryl", "Daryn", "Daud", "Daumantas", "Davi", "David", "David-Jay", "David-Lee", "Davie", "Davis", "Davy", "Dawid", "Dawson", "Dawud", "Dayem", "Daymian", "Deacon", "Deagan", "Dean", "Deano", "Decklan", "Declain", "Declan", "Declyan", "Declyn", "Dedeniseoluwa", "Deecan", "Deegan", "Deelan", "Deklain-Jaimes", "Del", "Demetrius", "Denis", "Deniss", "Dennan", "Dennin", "Dennis", "Denny", "Dennys", "Denon", "Denton", "Denver", "Denzel", "Deon", "Derek", "Derick", "Derin", "Dermot", "Derren", "Derrie", "Derrin", "Derron", "Derry", "Derryn", "Deryn", "Deshawn", "Desmond", "Dev", "Devan", "Devin", "Devlin", "Devlyn", "Devon", "Devrin", "Devyn", "Dex", "Dexter", "Dhani", "Dharam", "Dhavid", "Dhyia", "Diarmaid", "Diarmid", "Diarmuid", "Didier", "Diego", "Diesel", "Diesil", "Digby", "Dilan", "Dilano", "Dillan", "Dillon", "Dilraj", "Dimitri", "Dinaras", "Dion", "Dissanayake", "Dmitri", "Doire", "Dolan", "Domanic", "Domenico", "Domhnall", "Dominic", "Dominick", "Dominik", "Donald", "Donnacha", "Donnie", "Dorian", "Dougal", "Douglas", "Dougray", "Drakeo", "Dre", "Dregan", "Drew", "Dugald", "Duncan", "Duriel", "Dustin", "Dylan", "Dylan-Jack", "Dylan-James", "Dylan-John", "Dylan-Patrick", "Dylin", "Dyllan", "Dyllan-James", "Dyllon", "Eadie", "Eagann", "Eamon", "Eamonn", "Eason", "Eassan", "Easton", "Ebow", "Ed", "Eddie", "Eden", "Ediomi", "Edison", "Eduardo", "Eduards", "Edward", "Edwin", "Edwyn", "Eesa", "Efan", "Efe", "Ege", "Ehsan", "Ehsen", "Eiddon", "Eidhan", "Eihli", "Eimantas", "Eisa", "Eli", "Elias", "Elijah", "Eliot", "Elisau", "Eljay", "Eljon", "Elliot", "Elliott", "Ellis", "Ellisandro", "Elshan", "Elvin", "Elyan", "Emanuel", "Emerson", "Emil", "Emile", "Emir", "Emlyn", "Emmanuel", "Emmet", "Eng", "Eniola", "Enis", "Ennis", "Enrico", "Enrique", "Enzo", "Eoghain", "Eoghan", "Eoin", "Eonan", "Erdehan", "Eren", "Erencem", "Eric", "Ericlee", "Erik", "Eriz", "Ernie-Jacks", "Eroni", "Eryk", "Eshan", "Essa", "Esteban", "Ethan", "Etienne", "Etinosa", "Euan", "Eugene", "Evan", "Evann", "Ewan", "Ewen", "Ewing", "Exodi", "Ezekiel", "Ezra", "Fabian", "Fahad", "Faheem", "Faisal", "Faizaan", "Famara", "Fares", "Farhaan", "Farhan", "Farren", "Farzad", "Fauzaan", "Favour", "Fawaz", "Fawkes", "Faysal", "Fearghus", "Feden", "Felix", "Fergal", "Fergie", "Fergus", "Ferre", "Fezaan", "Fiachra", "Fikret", "Filip", "Filippo", "Finan", "Findlay", "Findlay-James", "Findlie", "Finlay", "Finley", "Finn", "Finnan", "Finnean", "Finnen", "Finnlay", "Finnley", "Fintan", "Fionn", "Firaaz", "Fletcher", "Flint", "Florin", "Flyn", "Flynn", "Fodeba", "Folarinwa", "Forbes", "Forgan", "Forrest", "Fox", "Francesco", "Francis", "Francisco", "Franciszek", "Franco", "Frank", "Frankie", "Franklin", "Franko", "Fraser", "Frazer", "Fred", "Freddie", "Frederick", "Fruin", "Fyfe", "Fyn", "Fynlay", "Fynn", "Gabriel", "Gallagher", "Gareth", "Garren", "Garrett", "Garry", "Gary", "Gavin", "Gavin-Lee", "Gene", "Geoff", "Geoffrey", "Geomer", "Geordan", "Geordie", "George", "Georgia", "Georgy", "Gerard", "Ghyll", "Giacomo", "Gian", "Giancarlo", "Gianluca", "Gianmarco", "Gideon", "Gil", "Gio", "Girijan", "Girius", "Gjan", "Glascott", "Glen", "Glenn", "Gordon", "Grady", "Graeme", "Graham", "Grahame", "Grant", "Grayson", "Greg", "Gregor", "Gregory", "Greig", "Griffin", "Griffyn", "Grzegorz", "Guang", "Guerin", "Guillaume", "Gurardass", "Gurdeep", "Gursees", "Gurthar", "Gurveer", "Gurwinder", "Gus", "Gustav", "Guthrie", "Guy", "Gytis", "Habeeb", "Hadji", "Hadyn", "Hagun", "Haiden", "Haider", "Hamad", "Hamid", "Hamish", "Hamza", "Hamzah", "Han", "Hansen", "Hao", "Hareem", "Hari", "Harikrishna", "Haris", "Harish", "Harjeevan", "Harjyot", "Harlee", "Harleigh", "Harley", "Harman", "Harnek", "Harold", "Haroon", "Harper", "Harri", "Harrington", "Harris", "Harrison", "Harry", "Harvey", "Harvie", "Harvinder", "Hasan", "Haseeb", "Hashem", "Hashim", "Hassan", "Hassanali", "Hately", "Havila", "Hayden", "Haydn", "Haydon", "Haydyn", "Hcen", "Hector", "Heddle", "Heidar", "Heini", "Hendri", "Henri", "Henry", "Herbert", "Heyden", "Hiro", "Hirvaansh", "Hishaam", "Hogan", "Honey", "Hong", "Hope", "Hopkin", "Hosea", "Howard", "Howie", "Hristomir", "Hubert", "Hugh", "Hugo", "Humza", "Hunter", "Husnain", "Hussain", "Hussan", "Hussnain", "Hussnan", "Hyden", "I", "Iagan", "Iain", "Ian", "Ibraheem", "Ibrahim", "Idahosa", "Idrees", "Idris", "Iestyn", "Ieuan", "Igor", "Ihtisham", "Ijay", "Ikechukwu", "Ikemsinachukwu", "Ilyaas", "Ilyas", "Iman", "Immanuel", "Inan", "Indy", "Ines", "Innes", "Ioannis", "Ireayomide", "Ireoluwa", "Irvin", "Irvine", "Isa", "Isaa", "Isaac", "Isaiah", "Isak", "Isher", "Ishwar", "Isimeli", "Isira", "Ismaeel", "Ismail", "Israel", "Issiaka", "Ivan", "Ivar", "Izaak", "J", "Jaay", "Jac", "Jace", "Jack", "Jacki", "Jackie", "Jack-James", "Jackson", "Jacky", "Jacob", "Jacques", "Jad", "Jaden", "Jadon", "Jadyn", "Jae", "Jagat", "Jago", "Jaheim", "Jahid", "Jahy", "Jai", "Jaida", "Jaiden", "Jaidyn", "Jaii", "Jaime", "Jai-Rajaram", "Jaise", "Jak", "Jake", "Jakey", "Jakob", "Jaksyn", "Jakub", "Jamaal", "Jamal", "Jameel", "Jameil", "James", "James-Paul", "Jamey", "Jamie", "Jan", "Jaosha", "Jardine", "Jared", "Jarell", "Jarl", "Jarno", "Jarred", "Jarvi", "Jasey-Jay", "Jasim", "Jaskaran", "Jason", "Jasper", "Jaxon", "Jaxson", "Jay", "Jaydan", "Jayden", "Jayden-James", "Jayden-Lee", "Jayden-Paul", "Jayden-Thomas", "Jaydn", "Jaydon", "Jaydyn", "Jayhan", "Jay-Jay", "Jayke", "Jaymie", "Jayse", "Jayson", "Jaz", "Jazeb", "Jazib", "Jazz", "Jean", "Jean-Lewis", "Jean-Pierre", "Jebadiah", "Jed", "Jedd", "Jedidiah", "Jeemie", "Jeevan", "Jeffrey", "Jensen", "Jenson", "Jensyn", "Jeremy", "Jerome", "Jeronimo", "Jerrick", "Jerry", "Jesse", "Jesuseun", "Jeswin", "Jevan", "Jeyun", "Jez", "Jia", "Jian", "Jiao", "Jimmy", "Jincheng", "JJ", "Joaquin", "Joash", "Jock", "Jody", "Joe", "Joeddy", "Joel", "Joey", "Joey-Jack", "Johann", "Johannes", "Johansson", "John", "Johnathan", "Johndean", "Johnjay", "John-Michael", "Johnnie", "Johnny", "Johnpaul", "John-Paul", "John-Scott", "Johnson", "Jole", "Jomuel", "Jon", "Jonah", "Jonatan", "Jonathan", "Jonathon", "Jonny", "Jonothan", "Jon-Paul", "Jonson", "Joojo", "Jordan", "Jordi", "Jordon", "Jordy", "Jordyn", "Jorge", "Joris", "Jorryn", "Josan", "Josef", "Joseph", "Josese", "Josh", "Joshiah", "Joshua", "Josiah", "Joss", "Jostelle", "Joynul", "Juan", "Jubin", "Judah", "Jude", "Jules", "Julian", "Julien", "Jun", "Junior", "Jura", "Justan", "Justin", "Justinas", "Kaan", "Kabeer", "Kabir", "Kacey", "Kacper", "Kade", "Kaden", "Kadin", "Kadyn", "Kaeden", "Kael", "Kaelan", "Kaelin", "Kaelum", "Kai", "Kaid", "Kaidan", "Kaiden", "Kaidinn", "Kaidyn", "Kaileb", "Kailin", "Kain", "Kaine", "Kainin", "Kainui", "Kairn", "Kaison", "Kaiwen", "Kajally", "Kajetan", "Kalani", "Kale", "Kaleb", "Kaleem", "Kal-el", "Kalen", "Kalin", "Kallan", "Kallin", "Kalum", "Kalvin", "Kalvyn", "Kameron", "Kames", "Kamil", "Kamran", "Kamron", "Kane", "Karam", "Karamvir", "Karandeep", "Kareem", "Karim", "Karimas", "Karl", "Karol", "Karson", "Karsyn", "Karthikeya", "Kasey", "Kash", "Kashif", "Kasim", "Kasper", "Kasra", "Kavin", "Kayam", "Kaydan", "Kayden", "Kaydin", "Kaydn", "Kaydyn", "Kaydyne", "Kayleb", "Kaylem", "Kaylum", "Kayne", "Kaywan", "Kealan", "Kealon", "Kean", "Keane", "Kearney", "Keatin", "Keaton", "Keavan", "Keayn", "Kedrick", "Keegan", "Keelan", "Keelin", "Keeman", "Keenan", "Keenan-Lee", "Keeton", "Kehinde", "Keigan", "Keilan", "Keir", "Keiran", "Keiren", "Keiron", "Keiryn", "Keison", "Keith", "Keivlin", "Kelam", "Kelan", "Kellan", "Kellen", "Kelso", "Kelum", "Kelvan", "Kelvin", "Ken", "Kenan", "Kendall", "Kendyn", "Kenlin", "Kenneth", "Kensey", "Kenton", "Kenyon", "Kenzeigh", "Kenzi", "Kenzie", "Kenzo", "Kenzy", "Keo", "Ker", "Kern", "Kerr", "Kevan", "Kevin", "Kevyn", "Kez", "Khai", "Khalan", "Khaleel", "Khaya", "Khevien", "Khizar", "Khizer", "Kia", "Kian", "Kian-James", "Kiaran", "Kiarash", "Kie", "Kiefer", "Kiegan", "Kienan", "Kier", "Kieran", "Kieran-Scott", "Kieren", "Kierin", "Kiern", "Kieron", "Kieryn", "Kile", "Killian", "Kimi", "Kingston", "Kinneil", "Kinnon", "Kinsey", "Kiran", "Kirk", "Kirwin", "Kit", "Kiya", "Kiyonari", "Kjae", "Klein", "Klevis", "Kobe", "Kobi", "Koby", "Koddi", "Koden", "Kodi", "Kodie", "Kody", "Kofi", "Kogan", "Kohen", "Kole", "Konan", "Konar", "Konnor", "Konrad", "Koray", "Korben", "Korbyn", "Korey", "Kori", "Korrin", "Kory", "Koushik", "Kris", "Krish", "Krishan", "Kriss", "Kristian", "Kristin", "Kristofer", "Kristoffer", "Kristopher", "Kruz", "Krzysiek", "Krzysztof", "Ksawery", "Ksawier", "Kuba", "Kurt", "Kurtis", "Kurtis-Jae", "Kyaan", "Kyan", "Kyde", "Kyden", "Kye", "Kyel", "Kyhran", "Kyie", "Kylan", "Kylar", "Kyle", "Kyle-Derek", "Kylian", "Kym", "Kynan", "Kyral", "Kyran", "Kyren", "Kyrillos", "Kyro", "Kyron", "Kyrran", "Lachlainn", "Lachlan", "Lachlann", "Lael", "Lagan", "Laird", "Laison", "Lakshya", "Lance", "Lancelot", "Landon", "Lang", "Lasse", "Latif", "Lauchlan", "Lauchlin", "Laughlan", "Lauren", "Laurence", "Laurie", "Lawlyn", "Lawrence", "Lawrie", "Lawson", "Layne", "Layton", "Lee", "Leigh", "Leigham", "Leighton", "Leilan", "Leiten", "Leithen", "Leland", "Lenin", "Lennan", "Lennen", "Lennex", "Lennon", "Lennox", "Lenny", "Leno", "Lenon", "Lenyn", "Leo", "Leon", "Leonard", "Leonardas", "Leonardo", "Lepeng", "Leroy", "Leven", "Levi", "Levon", "Levy", "Lewie", "Lewin", "Lewis", "Lex", "Leydon", "Leyland", "Leylann", "Leyton", "Liall", "Liam", "Liam-Stephen", "Limo", "Lincoln", "Lincoln-John", "Lincon", "Linden", "Linton", "Lionel", "Lisandro", "Litrell", "Liyonela-Elam", "LLeyton", "Lliam", "Lloyd", "Lloyde", "Loche", "Lochlan", "Lochlann", "Lochlan-Oliver", "Lock", "Lockey", "Logan", "Logann", "Logan-Rhys", "Loghan", "Lokesh", "Loki", "Lomond", "Lorcan", "Lorenz", "Lorenzo", "Lorne", "Loudon", "Loui", "Louie", "Louis", "Loukas", "Lovell", "Luc", "Luca", "Lucais", "Lucas", "Lucca", "Lucian", "Luciano", "Lucien", "Lucus", "Luic", "Luis", "Luk", "Luka", "Lukas", "Lukasz", "Luke", "Lukmaan", "Luqman", "Lyall", "Lyle", "Lyndsay", "Lysander", "Maanav", "Maaz", "Mac", "Macallum", "Macaulay", "Macauley", "Macaully", "Machlan", "Maciej", "Mack", "Mackenzie", "Mackenzy", "Mackie", "Macsen", "Macy", "Madaki", "Maddison", "Maddox", "Madison", "Madison-Jake", "Madox", "Mael", "Magnus", "Mahan", "Mahdi", "Mahmoud", "Maias", "Maison", "Maisum", "Maitlind", "Majid", "Makensie", "Makenzie", "Makin", "Maksim", "Maksymilian", "Malachai", "Malachi", "Malachy", "Malakai", "Malakhy", "Malcolm", "Malik", "Malikye", "Malo", "Ma'moon", "Manas", "Maneet", "Manmohan", "Manolo", "Manson", "Mantej", "Manuel", "Manus", "Marc", "Marc-Anthony", "Marcel", "Marcello", "Marcin", "Marco", "Marcos", "Marcous", "Marcquis", "Marcus", "Mario", "Marios", "Marius", "Mark", "Marko", "Markus", "Marley", "Marlin", "Marlon", "Maros", "Marshall", "Martin", "Marty", "Martyn", "Marvellous", "Marvin", "Marwan", "Maryk", "Marzuq", "Mashhood", "Mason", "Mason-Jay", "Masood", "Masson", "Matas", "Matej", "Mateusz", "Mathew", "Mathias", "Mathu", "Mathuyan", "Mati", "Matt", "Matteo", "Matthew", "Matthew-William", "Matthias", "Max", "Maxim", "Maximilian", "Maximillian", "Maximus", "Maxwell", "Maxx", "Mayeul", "Mayson", "Mazin", "Mcbride", "McCaulley", "McKade", "McKauley", "McKay", "McKenzie", "McLay", "Meftah", "Mehmet", "Mehraz", "Meko", "Melville", "Meshach", "Meyzhward", "Micah", "Michael", "Michael-Alexander", "Michael-James", "Michal", "Michat", "Micheal", "Michee", "Mickey", "Miguel", "Mika", "Mikael", "Mikee", "Mikey", "Mikhail", "Mikolaj", "Miles", "Millar", "Miller", "Milo", "Milos", "Milosz", "Mir", "Mirza", "Mitch", "Mitchel", "Mitchell", "Moad", "Moayd", "Mobeen", "Modoulamin", "Modu", "Mohamad", "Mohamed", "Mohammad", "Mohammad-Bilal", "Mohammed", "Mohanad", "Mohd", "Momin", "Momooreoluwa", "Montague", "Montgomery", "Monty", "Moore", "Moosa", "Moray", "Morgan", "Morgyn", "Morris", "Morton", "Moshy", "Motade", "Moyes", "Msughter", "Mueez", "Muhamadjavad", "Muhammad", "Muhammed", "Muhsin", "Muir", "Munachi", "Muneeb", "Mungo", "Munir", "Munmair", "Munro", "Murdo", "Murray", "Murrough", "Murry", "Musa", "Musse", "Mustafa", "Mustapha", "Muzammil", "Muzzammil", "Mykie", "Myles", "Mylo", "Nabeel", "Nadeem", "Nader", "Nagib", "Naif", "Nairn", "Narvic", "Nash", "Nasser", "Nassir", "Natan", "Nate", "Nathan", "Nathanael", "Nathanial", "Nathaniel", "Nathan-Rae", "Nawfal", "Nayan", "Neco", "Neil", "Nelson", "Neo", "Neshawn", "Nevan", "Nevin", "Ngonidzashe", "Nial", "Niall", "Nicholas", "Nick", "Nickhill", "Nicki", "Nickson", "Nicky", "Nico", "Nicodemus", "Nicol", "Nicolae", "Nicolas", "Nidhish", "Nihaal", "Nihal", "Nikash", "Nikhil", "Niki", "Nikita", "Nikodem", "Nikolai", "Nikos", "Nilav", "Niraj", "Niro", "Niven", "Noah", "Noel", "Nolan", "Noor", "Norman", "Norrie", "Nuada", "Nyah", "Oakley", "Oban", "Obieluem", "Obosa", "Odhran", "Odin", "Odynn", "Ogheneochuko", "Ogheneruno", "Ohran", "Oilibhear", "Oisin", "Ojima-Ojo", "Okeoghene", "Olaf", "Ola-Oluwa", "Olaoluwapolorimi", "Ole", "Olie", "Oliver", "Olivier", "Oliwier", "Ollie", "Olurotimi", "Oluwadamilare", "Oluwadamiloju", "Oluwafemi", "Oluwafikunayomi", "Oluwalayomi", "Oluwatobiloba", "Oluwatoni", "Omar", "Omri", "Oran", "Orin", "Orlando", "Orley", "Orran", "Orrick", "Orrin", "Orson", "Oryn", "Oscar", "Osesenagha", "Oskar", "Ossian", "Oswald", "Otto", "Owain", "Owais", "Owen", "Owyn", "Oz", "Ozzy", "Pablo", "Pacey", "Padraig", "Paolo", "Pardeepraj", "Parkash", "Parker", "Pascoe", "Pasquale", "Patrick", "Patrick-John", "Patrikas", "Patryk", "Paul", "Pavit", "Pawel", "Pawlo", "Pearce", "Pearse", "Pearsen", "Pedram", "Pedro", "Peirce", "Peiyan", "Pele", "Peni", "Peregrine", "Peter", "Phani", "Philip", "Philippos", "Phinehas", "Phoenix", "Phoevos", "Pierce", "Pierre-Antoine", "Pieter", "Pietro", "Piotr", "Porter", "Prabhjoit", "Prabodhan", "Praise", "Pranav", "Pravin", "Precious", "Prentice", "Presley", "Preston", "Preston-Jay", "Prinay", "Prince", "Prithvi", "Promise", "Puneetpaul", "Pushkar", "Qasim", "Qirui", "Quinlan", "Quinn", "Radmiras", "Raees", "Raegan", "Rafael", "Rafal", "Rafferty", "Rafi", "Raheem", "Rahil", "Rahim", "Rahman", "Raith", "Raithin", "Raja", "Rajab-Ali", "Rajan", "Ralfs", "Ralph", "Ramanas", "Ramit", "Ramone", "Ramsay", "Ramsey", "Rana", "Ranolph", "Raphael", "Rasmus", "Rasul", "Raul", "Raunaq", "Ravin", "Ray", "Rayaan", "Rayan", "Rayane", "Rayden", "Rayhan", "Raymond", "Rayne", "Rayyan", "Raza", "Reace", "Reagan", "Reean", "Reece", "Reed", "Reegan", "Rees", "Reese", "Reeve", "Regan", "Regean", "Reggie", "Rehaan", "Rehan", "Reice", "Reid", "Reigan", "Reilly", "Reily", "Reis", "Reiss", "Remigiusz", "Remo", "Remy", "Ren", "Renars", "Reng", "Rennie", "Reno", "Reo", "Reuben", "Rexford", "Reynold", "Rhein", "Rheo", "Rhett", "Rheyden", "Rhian", "Rhoan", "Rholmark", "Rhoridh", "Rhuairidh", "Rhuan", "Rhuaridh", "Rhudi", "Rhy", "Rhyan", "Rhyley", "Rhyon", "Rhys", "Rhys-Bernard", "Rhyse", "Riach", "Rian", "Ricards", "Riccardo", "Ricco", "Rice", "Richard", "Richey", "Richie", "Ricky", "Rico", "Ridley", "Ridwan", "Rihab", "Rihan", "Rihards", "Rihonn", "Rikki", "Riley", "Rio", "Rioden", "Rishi", "Ritchie", "Rivan", "Riyadh", "Riyaj", "Roan", "Roark", "Roary", "Rob", "Robbi", "Robbie", "Robbie-lee", "Robby", "Robert", "Robert-Gordon", "Robertjohn", "Robi", "Robin", "Rocco", "Roddy", "Roderick", "Rodrigo", "Roen", "Rogan", "Roger", "Rohaan", "Rohan", "Rohin", "Rohit", "Rokas", "Roman", "Ronald", "Ronan", "Ronan-Benedict", "Ronin", "Ronnie", "Rooke", "Roray", "Rori", "Rorie", "Rory", "Roshan", "Ross", "Ross-Andrew", "Rossi", "Rowan", "Rowen", "Roy", "Ruadhan", "Ruaidhri", "Ruairi", "Ruairidh", "Ruan", "Ruaraidh", "Ruari", "Ruaridh", "Ruben", "Rubhan", "Rubin", "Rubyn", "Rudi", "Rudy", "Rufus", "Rui", "Ruo", "Rupert", "Ruslan", "Russel", "Russell", "Ryaan", "Ryan", "Ryan-Lee", "Ryden", "Ryder", "Ryese", "Ryhs", "Rylan", "Rylay", "Rylee", "Ryleigh", "Ryley", "Rylie", "Ryo", "Ryszard", "Saad", "Sabeen", "Sachkirat", "Saffi", "Saghun", "Sahaib", "Sahbian", "Sahil", "Saif", "Saifaddine", "Saim", "Sajid", "Sajjad", "Salahudin", "Salman", "Salter", "Salvador", "Sam", "Saman", "Samar", "Samarjit", "Samatar", "Sambrid", "Sameer", "Sami", "Samir", "Sami-Ullah", "Samual", "Samuel", "Samuela", "Samy", "Sanaullah", "Sandro", "Sandy", "Sanfur", "Sanjay", "Santiago", "Santino", "Satveer", "Saul", "Saunders", "Savin", "Sayad", "Sayeed", "Sayf", "Scot", "Scott", "Scott-Alexander", "Seaan", "Seamas", "Seamus", "Sean", "Seane", "Sean-James", "Sean-Paul", "Sean-Ray", "Seb", "Sebastian", "Sebastien", "Selasi", "Seonaidh", "Sephiroth", "Sergei", "Sergio", "Seth", "Sethu", "Seumas", "Shaarvin", "Shadow", "Shae", "Shahmir", "Shai", "Shane", "Shannon", "Sharland", "Sharoz", "Shaughn", "Shaun", "Shaunpaul", "Shaun-Paul", "Shaun-Thomas", "Shaurya", "Shaw", "Shawn", "Shawnpaul", "Shay", "Shayaan", "Shayan", "Shaye", "Shayne", "Shazil", "Shea", "Sheafan", "Sheigh", "Shenuk", "Sher", "Shergo", "Sheriff", "Sherwyn", "Shiloh", "Shiraz", "Shreeram", "Shreyas", "Shyam", "Siddhant", "Siddharth", "Sidharth", "Sidney", "Siergiej", "Silas", "Simon", "Sinai", "Skye", "Sofian", "Sohaib", "Sohail", "Soham", "Sohan", "Sol", "Solomon", "Sonneey", "Sonni", "Sonny", "Sorley", "Soul", "Spencer", "Spondon", "Stanislaw", "Stanley", "Stefan", "Stefano", "Stefin", "Stephen", "Stephenjunior", "Steve", "Steven", "Steven-lee", "Stevie", "Stewart", "Stewarty", "Strachan", "Struan", "Stuart", "Su", "Subhaan", "Sudais", "Suheyb", "Suilven", "Sukhi", "Sukhpal", "Sukhvir", "Sulayman", "Sullivan", "Sultan", "Sung", "Sunny", "Suraj", "Surien", "Sweyn", "Syed", "Sylvain", "Symon", "Szymon", "Tadd", "Taddy", "Tadhg", "Taegan", "Taegen", "Tai", "Tait", "Taiwo", "Talha", "Taliesin", "Talon", "Talorcan", "Tamar", "Tamiem", "Tammam", "Tanay", "Tane", "Tanner", "Tanvir", "Tanzeel", "Taonga", "Tarik", "Tariq-Jay", "Tate", "Taylan", "Taylar", "Tayler", "Taylor", "Taylor-Jay", "Taylor-Lee", "Tayo", "Tayyab", "Tayye", "Tayyib", "Teagan", "Tee", "Teejay", "Tee-jay", "Tegan", "Teighen", "Teiyib", "Te-Jay", "Temba", "Teo", "Teodor", "Teos", "Terry", "Teydren", "Theo", "Theodore", "Thiago", "Thierry", "Thom", "Thomas", "Thomas-Jay", "Thomson", "Thorben", "Thorfinn", "Thrinei", "Thumbiko", "Tiago", "Tian", "Tiarnan", "Tibet", "Tieran", "Tiernan", "Timothy", "Timucin", "Tiree", "Tisloh", "Titi", "Titus", "Tiylar", "TJ", "Tjay", "T-Jay", "Tobey", "Tobi", "Tobias", "Tobie", "Toby", "Todd", "Tokinaga", "Toluwalase", "Tom", "Tomas", "Tomasz", "Tommi-Lee", "Tommy", "Tomson", "Tony", "Torin", "Torquil", "Torran", "Torrin", "Torsten", "Trafford", "Trai", "Travis", "Tre", "Trent", "Trey", "Tristain", "Tristan", "Troy", "Tubagus", "Turki", "Turner", "Ty", "Ty-Alexander", "Tye", "Tyelor", "Tylar", "Tyler", "Tyler-James", "Tyler-Jay", "Tyllor", "Tylor", "Tymom", "Tymon", "Tymoteusz", "Tyra", "Tyree", "Tyrnan", "Tyrone", "Tyson", "Ubaid", "Ubayd", "Uchenna", "Uilleam", "Umair", "Umar", "Umer", "Umut", "Urban", "Uri", "Usman", "Uzair", "Uzayr", "Valen", "Valentin", "Valentino", "Valery", "Valo", "Vasyl", "Vedantsinh", "Veeran", "Victor", "Victory", "Vinay", "Vince", "Vincent", "Vincenzo", "Vinh", "Vinnie", "Vithujan", "Vladimir", "Vladislav", "Vrishin", "Vuyolwethu", "Wabuya", "Wai", "Walid", "Wallace", "Walter", "Waqaas", "Warkhas", "Warren", "Warrick", "Wasif", "Wayde", "Wayne", "Wei", "Wen", "Wesley", "Wesley-Scott", "Wiktor", "Wilkie", "Will", "William", "William-John", "Willum", "Wilson", "Windsor", "Wojciech", "Woyenbrakemi", "Wyatt", "Wylie", "Wynn", "Xabier", "Xander", "Xavier", "Xiao", "Xida", "Xin", "Xue", "Yadgor", "Yago", "Yahya", "Yakup", "Yang", "Yanick", "Yann", "Yannick", "Yaseen", "Yasin", "Yasir", "Yassin", "Yoji", "Yong", "Yoolgeun", "Yorgos", "Youcef", "Yousif", "Youssef", "Yu", "Yuanyu", "Yuri", "Yusef", "Yusuf", "Yves", "Zaaine", "Zaak", "Zac", "Zach", "Zachariah", "Zacharias", "Zacharie", "Zacharius", "Zachariya", "Zachary", "Zachary-Marc", "Zachery", "Zack", "Zackary", "Zaid", "Zain", "Zaine", "Zaineddine", "Zainedin", "Zak", "Zakaria", "Zakariya", "Zakary", "Zaki", "Zakir", "Zakk", "Zamaar", "Zander", "Zane", "Zarran", "Zayd", "Zayn", "Zayne", "Ze", "Zechariah", "Zeek", "Zeeshan", "Zeid", "Zein", "Zen", "Zendel", "Zenith", "Zennon", "Zeph", "Zerah", "Zhen", "Zhi", "Zhong", "Zhuo", "Zi", "Zidane", "Zijie", "Zinedine", "Zion", "Zishan", "Ziya", "Ziyaan", "Zohaib", "Zohair", "Zoubaeir", "Zubair", "Zubayr", "Zuriel"];
var nameSuffixes = ["ley", "ia", "io", "ari", "", "e", "a", "uck", "ick", "lyn"];

var newStates = `
1394.680054,345.07547,Wipham,cicle0
1556.434204,319.9137268,Odstone,cicle0
1746.944702,327.1028137,Heahdale,cicle0
1743.350098,474.4787903,Shropade,cicle0
1696.621094,582.3148804,Aftopton,cicle0
1524.083374,647.0165405,Primbed,cicle0
1358.734741,607.4766235,Warcube,cicle0
1304.81665,474.4787903,Prydrift,cicle0
1534.866943,485.2623901,Godwich,cicle0

1991.373169,391.8044434,Unendlor,cicle0
2088.425537,283.9683533,Orclandia,cicle0
2260.963379,262.4011536,Wifoscor,cicle0
2411.933838,301.94104,Undorcor,cicle0
2455.068359,427.7498169,Fairbed,cicle0
2433.500977,575.1257935,Primham,cicle0
2286.125,629.0438232,Ealdwolf,cicle0
2106.398193,632.6383667,Newica,cicle0
1966.211304,528.3968506,Wervaros,cicle0
2228.612549,452.9115601,Toland,cicle0

2688.713135,323.5082703,Frostos,cicle0
2846.872803,323.5082703,Oldwich,cicle0
3005.032471,366.6427002,Afscape,cicle0
3066.139404,496.0460205,Odinham,cicle0
3033.788574,603.8820801,Magmabed,cicle0
2897.196289,675.7728271,Wartoria,cicle0
2735.442139,711.7182007,Twifolk,cicle0
2616.82251,603.8820801,Coldhill,cicle0
2624.011475,463.6951904,Snowvar,cicle0
2846.872803,506.8296204,Bitteros,cicle0

3274.622559,298.3465271,Tetonia,cicle0
3425.593018,255.2120819,Ealfall,cicle0
3569.374512,316.3191833,Wifsnow,cicle0
3641.265381,442.1279602,Lytscape,cicle0
3659.238037,589.5039673,Woodley,cicle0
3526.240234,664.9891968,Bibedos,cicle0
3386.053223,654.2056274,Yorkcube,cicle0
3281.811768,578.7203369,Davicor,cicle0
3249.460938,438.5334167,Forefold,cicle0
3447.1604,478.0733337,Unwich,cicle0

3842.559326,445.7225037,Samsnow,cicle0
3900.071777,305.5355835,Leofas,cicle0
4086.987793,291.1574402,Oldenham,cicle0
4277.498047,309.130127,Thorhead,cicle0
4396.117676,431.3443604,Geospell,cicle0
4410.496094,567.9367065,Henley,cicle0
4248.741699,621.8547974,Diapeak,cicle0
4061.825928,654.2056274,Devonlor,cicle0
3903.666504,593.0985107,Tovardor,cicle0
4119.338379,463.6951904,Oferton,cicle0

801.581604,859.0941772,Coldtop,cicle0
959.7412109,823.1488037,Forehill,cicle0
1128.684448,812.3652344,Afend,cicle0
1222.142334,934.5794678,Odinton,cicle0
1236.520508,1107.117188,Becorade,cicle0
1074.766357,1225.736938,Davihead,cicle0
877.0668335,1225.736938,Soulend,cicle0
729.6908569,1139.468018,Warlash,cicle0
693.7454834,988.4974976,Tolsnow,cicle0
974.1193237,999.2810669,Beicales,cicle0

1480.948975,812.3652344,Oradedor,cicle0
1660.675781,754.8526001,Pryton,cicle0
1840.402588,740.4744873,Primfolk,cicle0
1962.616821,848.3105469,Godham,cicle0
1948.238647,995.6865845,Insnow,cicle0
1833.213501,1096.333618,Tegurry,cicle0
1653.486694,1078.36084,Godhill,cicle0
1502.516235,1053.199097,Tolosham,cicle0
1448.598145,938.1739502,Angland,cicle0
1689.432007,923.7958374,Ashford,cicle0

2196.261719,905.8231201,Snowton,cicle0
2350.82666,833.9324341,Friggvar,cicle0
2523.364502,837.5269775,Forenath,cicle0
2638.389648,952.552124,Eastgate,cicle0
2688.713135,1096.333618,Purhica,cicle0
2562.904297,1186.197021,Geotonia,cicle0
2415.52832,1240.11499,Scottsgate,cicle0
2260.963379,1179.007935,Feoros,cicle0
2145.938232,1071.171875,Tobedkar,cicle0
2422.717529,1042.415527,Tolstone,cicle0

2882.818115,869.8778076,Diaend,cicle0
3030.194092,805.1761475,Lostgate,cicle0
3191.948242,776.4198608,Diahead,cicle0
3350.10791,866.2832642,Odinland,cicle0
3371.675049,1013.659241,Widcor,cicle0
3289.000732,1143.0625,Bemaria,cicle0
3130.841064,1189.791504,Primdor,cicle0
2954.70874,1125.089844,Bibedvar,cicle0
2872.034424,1002.87561,Unkar,cicle0
3123.6521,974.1193237,Frostgate,cicle0

3623.29248,930.9849243,Oferstan,cicle0
3720.344971,844.7160034,Whiteos,cicle0
3889.28833,833.9324341,Bicoros,cicle0
4025.880615,909.4176636,Conles,cicle0
4108.555176,1063.982788,Biton,cicle0
4036.664307,1186.197021,Amonica,cicle0
3889.28833,1243.709595,Orington,cicle0
3713.156006,1186.197021,Warshire,cicle0
3587.347168,1085.549927,High Wycombe,cicle0
3860.531982,1038.821045,Tolwich,cicle0

4248.741699,862.6887207,Amonton,cicle0
4363.76709,758.4471436,Idundor,cicle0
4500.359375,715.3127441,Wifcoros,cicle0
4669.302734,783.6088867,Bifolkos,cicle0
4723.220703,956.1466675,Toldor,cicle0
4705.248047,1132.278931,Diastein,cicle0
4572.25,1218.547852,Bigurry,cicle0
4367.361816,1161.035278,Bikarham,cicle0
4273.903809,1010.064697,Lahwolf,cicle0
4482.386719,941.7684937,Newash,cicle0

1247.304077,1308.411255,Afosdor,cicle0
1520.488892,1250.898682,Oxdale,cicle0
1606.75769,1409.058228,Lyldor,cicle0
1498.921631,1592.379639,Samspell,cicle0
1232.925903,1560.028809,Foresia,cicle0
1107.117188,1441.409058,Samica,cicle0
1362.329224,1427.030884,Fairland,cicle0

1833.213501,1405.463745,Ortoples,cicle0
1962.616821,1290.438477,Geoland,cicle0
2131.560059,1369.518311,Oxlorcor,cicle0
2225.018066,1531.272461,Tosia,cicle0
2199.856201,1736.161011,Fairfall,cicle0
2002.156738,1800.862671,Oldwall,cicle0
1826.024414,1718.188354,Ladfold,cicle0
1743.350098,1563.623291,Wifosend,cicle0
1991.373169,1556.434204,Bedorica,cicle0

2584.47168,1387.490967,Beicaton,cicle0
2728.253174,1322.789307,Widnath,cicle0
2915.168945,1387.490967,Ordorbed,cicle0
2987.05957,1542.05603,Lytstein,cicle0
2972.681641,1703.810181,Ortopeau,cicle0
2814.521973,1822.429932,Orlash,cicle0
2631.200684,1772.106445,Fyrndor,cicle0
2487.419189,1689.432007,Samgurry,cicle0
2465.851807,1524.083374,Leofade,cicle0
2739.036621,1578.001465,Lytosvar,cicle0

3328.540527,1344.356567,Toadetop,cicle0
3508.267334,1286.843994,Marlston,cicle0
3695.18335,1344.356567,Conham,cicle0
3820.992188,1466.570801,Angdale,cicle0
3838.964844,1664.270264,Bedoreau,cicle0
3677.210693,1790.079102,Geobedos,cicle0
3472.322021,1739.755615,Oxloros,cicle0
3296.189697,1657.081177,Wildorn,cicle0
3217.110107,1466.570801,Tolaki,cicle0
3540.618164,1524.083374,Afcorade,cicle0

4144.500488,1401.869141,Belonos,cicle0
4309.849121,1362.329224,Hertkar,cicle0
4503.954102,1409.058228,Tedale,cicle0
4597.412109,1524.083374,Oferham,cicle0
4633.357422,1675.053955,Aficatop,cicle0
4500.359375,1772.106445,Aftonham,cicle0
4331.416016,1793.673584,Forevar,cicle0
4148.094727,1725.377441,Oxleston,cicle0
4079.798584,1549.245117,Lytoskar,cicle0
4367.361816,1581.595947,Tolesbed,cicle0

821.9376220703125, 1909.519287109375, Unvarton, cicle0
1043.75048828125, 1904.697265625, Totondor, cicle0
1198.0550537109375, 2030.0697021484375, Prifall, cicle0
1159.4788818359375, 2271.170654296875, Prifold, cicle0
990.708251953125, 2439.941162109375, Warosdor, cicle0
706.2091674804688, 2377.255126953125, Drygro, cicle0
518.1504516601562, 2174.730224609375, Unshain, cicle0
609.768798828125, 2010.7816162109375, Harbay, cicle0
841.2257080078125, 2140.97607421875, Lytoseau, cicle0

1497.0201416015625, 2010.7816162109375, Orcorend, cicle0
1685.078857421875, 1943.2734375, Thrupp, cicle0
1877.9595947265625, 1986.6715087890625, Werhill, cicle0
2075.662353515625, 2078.289794921875, Rockridge, cicle0
2104.594482421875, 2280.814697265625, Windfold, cicle0
1935.8238525390625, 2430.297119140625, Hertos, cicle0
1709.18896484375, 2473.6953125, Slough, cicle0
1482.5540771484375, 2406.187255859375, Heahend, cicle0
1386.11376953125, 2198.84033203125, Afoslor, cicle0
1757.4091796875, 2194.018310546875, Oxtonsia, cicle0

2475.621582,1950.27832,Minshire,cicle0
2646.270752,1969.781128,Aridbosk,cicle0
2768.16333,2081.922119,Wiltgro,cicle0
2807.168945,2252.571533,Ladnath,cicle0
2753.536133,2428.096436,Ladgurry,cicle0
2558.508301,2476.853516,Tolcor,cicle0
2368.356201,2418.344971,Reading,cicle0
2339.102051,2233.068604,Shutree,cicle0
2343.977783,2047.792236,Maidenhead,cicle0
2558.508301,2198.938721,Galloways,cicle0
3016.82373,2003.910889,Belopica,cicle0
3133.840332,1877.142822,Orlestop,cicle0
3294.738281,1911.272705,Lahdor,cicle0
3455.636475,1999.035278,Widshain,cicle0
3445.88501,2194.062988,Hull,cicle0
3260.608643,2398.842285,Lastrad,cicle0
3055.829346,2418.344971,Tetoria,cicle0
3021.699463,2194.062988,Warostop,cicle0
3236.22998,2150.181885,Lahkaros,cicle0
3660.415527,2067.294922,Prifolk,cicle0
3840.816406,2028.289429,Margate,cicle0
3991.962891,1930.775513,Tehamica,cicle0
1261.573242,2623.124268,Prilor,cicle0
1100.675293,2706.01123,Cornfarm,cicle0
944.6530762,2837.655029,Bikareau,cicle0
915.3988647,3076.563965,Chacica,cicle0
1042.166992,3252.089111,Tolfall,cicle0
1251.821899,3281.343262,Chacbed,cicle0
1432.222656,3130.196533,Unosham,cicle0
1505.358032,2920.541748,Wilfold,cicle0
1456.601074,2730.389648,Hewland,cicle0
1207.940674,2940.044434,Osirkar,cicle0
1880.786621,2715.762451,Aridhill,cicle0
2070.938721,2710.886719,Windridge,cicle0
2270.842285,2720.638184,Tolnath,cicle0
2334.226318,2896.16333,Feorcor,cicle0
2285.469482,3120.445313,Becorkar,cicle0
2109.944336,3193.580811,Deados,cicle0
1914.916504,3203.332031,Pryflats,cicle0
1754.018555,3096.066895,Lytsteen,cicle0
1754.018555,2871.784668,Tosiador,cicle0
2046.560303,2944.920166,Twitopos,cicle0
2656.022217,2749.892334,Agenlaki,cicle0
2836.423096,2701.135498,Belorvar,cicle0
3036.326416,2754.768066,Rustfall,cicle0
3114.337646,2944.920166,Rustland,cicle0
3109.461914,3139.947998,Osirdust,cicle0
2948.563965,3252.089111,Lytdust,cicle0
2763.287598,3222.834961,Widade,cicle0
2578.01123,3139.947998,Chacker,cicle0
2548.756836,2930.293213,Warcoros,cicle0
2831.547363,2988.801514,Cornkar,cicle0
3338.619629,2784.022217,Drywich,cicle0
3445.88501,2608.497314,Drybud,cicle0
3626.285645,2559.740234,Beadedor,cicle0
3826.189209,2584.118652,Oldbedos,cicle0
3962.70874,2754.768066,Testeen,cicle0
3972.460205,2949.795898,Oricabed,cicle0
3821.313477,3110.693848,Aftopcor,cicle0
3597.031494,3100.942383,Dianath,cicle0
3431.257813,2988.801514,Bistanos,cicle0
3679.918457,2813.276367,Oldicaos,cicle0
383.9480591,3510.500977,Henwick,cicle0
608.2300415,3437.365479,Priflats,cicle0
827.6363525,3461.743896,Tedune,cicle0
988.5343018,3622.641846,Oldshire,cicle0
964.1558228,3851.799561,Werbedos,cicle0
783.755127,4012.69751,Aflashos,cicle0
564.3488159,4037.076172,Minfall,cicle0
408.3265381,3905.432373,Gadorend,cicle0
291.309845,3759.161377,Lands End,cicle0
632.6085205,3744.534424,Cornvar,cicle0
1320.081665,3598.263428,Inplain,cicle0
1490.730957,3451.992676,Gadoros,cicle0
1710.137329,3456.868164,Heahtop,cicle0
1836.905396,3622.641846,Wilton,cicle0
1836.905396,3885.929443,Toeauos,cicle0
1715.012939,4071.205811,Geohamos,cicle0
1500.482422,4129.714355,Prywald,cicle0
1320.081665,4017.573242,Widshire,cicle0
1246.946167,3812.793945,Godshire,cicle0
1544.363647,3788.415527,Oferbone,cicle0
2231.83667,3471.495361,Becanyon,cicle0
2495.124268,3427.614014,Mindale,cicle0
2738.90918,3525.12793,Orloupe,cicle0
2729.157715,3793.29126,Agenmesa,cicle0
2558.508301,3949.313477,Wiftop,cicle0
2256.215332,3915.183594,Unloupe,cicle0
2100.192871,3705.528809,Davithar,cicle0
2451.243164,3695.777344,Unstein,cicle0
3270.359863,3369.105713,Medsiaos,cicle0
3455.636475,3334.97583,Wipdune,cicle0
3660.415527,3461.743896,Bifolk,cicle0
3709.172607,3700.653076,Geosiaos,cicle0
3655.539795,3910.307861,Shunath,cicle0
3445.88501,4032.200439,Unend,cicle0
3236.22998,3954.189209,Unflats,cicle0
3104.586182,3759.161377,Warvar,cicle0
3143.591797,3534.879395,Afnathos,cicle0
3416.630859,3656.771729,Prilaki,cicle0
3957.833008,3515.376709,Sambone,cicle0
4074.849609,3330.100098,Tekaros,cicle0
4294.255859,3286.218994,Fulspell,cicle0
4484.408203,3442.241211,Wilplain,cicle0
4552.667969,3676.274658,Diador,cicle0
4538.041016,3920.059326,Lytfolk,cicle0
4347.888672,4002.946289,Prigully,cicle0
4128.482422,3934.686523,Basthead,cicle0
3987.087158,3759.161377,Leofthar,cicle0
4260.125977,3647.020508,Werfrus,cicle0
873.9555054,4339.369141,Osirsia,cicle0
1093.361816,4207.725586,Ladkar,cicle0
1305.454468,4329.618164,Bibedton,cicle0
1422.471191,4524.645996,Conshire,cicle0
1322.519409,4792.809082,Wericaos,cicle0
1076.296753,4856.193359,Underlor,cicle0
793.5064087,4861.068848,Purhthar,cicle0
769.1279297,4573.402832,Shuhole,cicle0
1090.923828,4558.775879,Ealfold,cicle0
1749.142822,4422.256348,Bigully,cicle0
1910.040771,4251.606934,Werend,cicle0
2100.192871,4178.471191,Falakade,cicle0
2329.350586,4222.352539,Shufold,cicle0
2387.858887,4446.634766,Wilgully,cicle0
2363.480469,4729.425293,Westbay,cicle0
2183.079834,4895.19873,Minfold,cicle0
1924.667847,4875.695801,Werdust,cicle0
1744.26709,4705.046387,Orstone,cicle0
2085.565918,4514.894531,Newton,cicle0
2836.423096,4295.488281,Afoswich,cicle0
3031.450928,4212.601074,Deadlash,cicle0
3226.47876,4305.239746,Beoshead,cicle0
3362.998291,4490.516113,Aftonia,cicle0
3372.749512,4753.803711,Sethtop,cicle0
3192.348877,4895.19873,Angshain,cicle0
2948.563965,4890.323242,Lytica,cicle0
2743.784912,4768.430664,Unbay,cicle0
2714.530518,4510.018555,Fulfolk,cicle0
3055.829346,4539.272949,Amontop,cicle0
3718.924072,4275.985352,Pridune,cicle0
3923.703125,4197.974121,Fairdust,cicle0
4143.109375,4271.109863,Warham,cicle0
4318.634766,4466.137695,Bastvar,cicle0
4343.013184,4700.170898,Aficakar,cicle0
4177.239258,4875.695801,Bekarlor,cicle0
3952.957275,4909.825684,Lyticaos,cicle0
3738.426758,4797.68457,Unadedor,cicle0
3640.912842,4510.018555,Warplain,cicle0
3996.838623,4544.148438,Acatles,cicle0
`;

var stateClasses =
`Wipham,State,,
Odstone,State,,
Heahdale,State,,
Shropade,State,,
Aftopton,State,,
Primbed,State,,
Warcube,State,,
Prydrift,State,,
Godwich,State,,
Unendlor,State, T3CountyCap,  21to30, IronMine,Orc
Orclandia,State, 21to30,  Undead,  Orc, IronMine,
Wifoscor,State, 21to30,  Undead,  Orc, EmeraldMine,
Undorcor,State, T3CountyCap,  21to30,  Undead, EmeraldMine,
Fairbed,State, 21to30,  Undead,  Orc, IronMine,
Primham,State, 21to30, T3CountyCap, SulfurMine,Orc
Ealdwolf,State, 21to30, SulfurMine,Orc
Newica,State, T3CountyCap,  21to30, SulfurMine,Orc
Wervaros,State, 21to30, SulfurMine,Orc
Toland,State, T3StateCap,  21to30, IronMine,Orc
Frostos,State, T3CountyCap,  21to30,  Undead, EmeraldMine,
Oldwich,State, 21to30,  Undead, EmeraldMine,
Afscape,State, T3CountyCap,  21to30,  Undead, EmeraldMine,
Odinham,State, 21to30,  Undead, IronMine,
Magmabed,State, T3CountyCap,  21to30,  Undead, SulfurMine,
Wartoria,State, 21to30,  Undead, SulfurMine,
Twifolk,State, T3CountyCap,  21to30, SulfurMine,Orc
Coldhill,State, 21to30,  Undead,  Orc, SulfurMine,
Snowvar,State, 21to30,  Undead,  Orc, IronMine,
Bitteros,State, T3StateCap,  21to30,  Undead,  Orc, IronMine,
Tetonia,State, 21to30,  Undead, EmeraldMine,
Ealfall,State, 21to30,  Undead, EmeraldMine,
Wifsnow,State, 21to30,  Undead, EmeraldMine,
Lytscape,State, 21to30,  Undead, IronMine,
Woodley,State, 21to30,  Undead, SulfurMine,
Bibedos,State, 21to30,  Undead, SulfurMine,
Yorkcube,State, 21to30,  Undead, SulfurMine,
Davicor,State, 21to30,  Undead, SulfurMine,
Forefold,State, 21to30,  Undead, IronMine,
Unwich,State, 21to30,  Undead, MysteriousMine,
Samsnow,State, 31to39,  Undead, SteelMine,
Leofas,State, 31to39,  Undead, SapphireMine,
Oldenham,State, 31to39,  Undead, SapphireMine,
Thorhead,State, 31to39,  Undead, SapphireMine,
Geospell,State, 31to39,  Undead, SapphireMine,
Henley,State, 31to39,  Undead, SapphireMine,
Diapeak,State, 31to39,  Undead, SteelMine,
Devonlor,State, 31to39,  Undead, SteelMine,
Tovardor,State, 31to39,  Undead, SteelMine,
Oferton,State, 31to39,  Undead, MysteriousMine,
Coldtop,State,,
Forehill,State,,
Afend,State,,
Odinton,State,,
Becorade,State,,
Davihead,State,,
Soulend,State,,
Warlash,State,,
Tolsnow,State,,
Beicales,State,,
Oradedor,State, 10to19, SteelMine,Orc
Pryton,State, 10to19, SteelMine,Orc
Primfolk,State, 10to19, MercuryMine,Orc
Godham,State, 10to19, MercuryMine,Orc
Insnow,State, 10to19, MercuryMine,Orc
Tegurry,State, 10to19, MercuryMine,Orc
Godhill,State, 10to19, SteelMine,Orc
Tolosham,State, 10to19, SteelMine,Orc
Angland,State, 10to19, SteelMine,Orc
Ashford,State, 10to19, MysteriousMine,Orc
Snowton,State, 21to30,  Undead,  Orc, IronMine,
Friggvar,State, T3CountyCap,  21to30, SulfurMine,Orc
Forenath,State, 21to30,  Undead,  Orc, EmeraldMine,
Eastgate,State, 21to30,  Undead,  Orc, EmeraldMine,
Purhica,State, T3CountyCap,  21to30,  Undead, EmeraldMine,
Geotonia,State, 21to30,  Undead,  Orc, SulfurMine,
Scottsgate,State, T3CountyCap,  21to30,  Undead, IronMine,
Feoros,State, 21to30,  Undead,  Orc, IronMine,
Tobedkar,State, T3CountyCap,  21to30, IronMine,Orc
Tolstone,State, T3StateCap,  21to30, SulfurMine,Orc
Diaend,State, T2CountyCap,  10to19,  Undead, SteelMine,
Lostgate,State, T2CountyCap,  10to19,  Undead, SteelMine,
Diahead,State, T2CountyCap,  10to19,  Undead, SteelMine,
Odinland,State, T2CountyCap,  10to19,  Undead, SteelMine,
Widcor,State, T2CountyCap,  10to19,  Undead, MercuryMine,
Bemaria,State, T2CountyCap,  10to19,  Undead, MercuryMine,
Primdor,State, T2CountyCap,  10to19,  Undead, SteelMine,
Bibedvar,State, T2CountyCap,  10to19,  Undead, SteelMine,
Unkar,State, T2CountyCap,  10to19,  Undead, SteelMine,
Frostgate,State, T2StateCap,  10to19,  Undead, MercuryMine,
Oferstan,State, 10to19,  Undead, SteelMine,
Whiteos,State, 10to19,  Undead, SteelMine,
Bicoros,State, 10to19,  Undead, SteelMine,
Conles,State, 10to19,  Undead, SteelMine,
Biton,State, 10to19,  Undead, MercuryMine,
Amonica,State, 10to19,  Undead, MercuryMine,
Orington,State, 10to19,  Undead, MercuryMine,
Warshire,State, 10to19,  Undead, MercuryMine,
High Wycombe,State, 10to19,  Undead, SteelMine,
Tolwich,State, 10to19,  Undead, MysteriousMine,
Amonton,State, 31to39,  Undead, MercuryMine,
Idundor,State, 31to39,  Undead, MercuryMine,
Wifcoros,State, 31to39,  Undead, SapphireMine,
Bifolkos,State, 31to39,  Undead, SapphireMine,
Toldor,State, 31to39,  Undead, SapphireMine,
Diastein,State, 31to39,  Undead, SapphireMine,
Bigurry,State, 31to39,  Undead, SapphireMine,
Bikarham,State, 31to39,  Undead, MercuryMine,
Lahwolf,State, 31to39,  Undead, MercuryMine,
Newash,State, 31to39,  Undead, MysteriousMine,
Afosdor, 21to30, Orc, State,, SteelMine,
Oxdale, 21to30, Orc, State,, SteelMine,
Lyldor, 21to30, Orc,State,, SteelMine,
Samspell, 21to30, Orc,State,, SapphireMine,
Foresia, 21to30, Orc, State,, SapphireMine,
Samica, 21to30, Orc,State,, SapphireMine,
Fairland, 21to30, Orc,State,, MysteriousMine,
Ortoples,State, 31to39, SteelMine,Orc
Geoland,State, T4CountyCap,  31to39, MercuryMine,Orc
Oxlorcor,State, 31to39, MercuryMine,Orc
Tosia,State, 31to39, MercuryMine,Orc
Fairfall,State, 31to39, MercuryMine,Orc
Oldwall,State, T4CountyCap,  31to39, SteelMine,Orc
Ladfold,State, 31to39, SapphireMine,Orc
Wifosend,State, T4CountyCap,  31to39, SteelMine,Orc
Bedorica,State, T4StateCap,  31to39, MysteriousMine,Orc
Beicaton,State, 21to30,  Undead,  Orc, IronMine,
Widnath,State, T3CountyCap,  21to30,  Undead, SulfurMine,
Ordorbed,State, 21to30,  Undead,  Orc, EmeraldMine,
Lytstein,State, T3CountyCap,  21to30,  Undead, EmeraldMine,
Ortopeau,State, 21to30,  Undead,  Orc, SulfurMine,
Orlash,State, T3CountyCap,  21to30, IronMine,Orc
Fyrndor,State, 21to30,  Undead,  Orc, IronMine,
Samgurry,State, 21to30,  Undead,  Orc, IronMine,
Leofade,State, T3CountyCap,  21to30, IronMine,Orc
Lytosvar,State, T3StateCap,  21to30, SulfurMine,Orc
Toadetop,State, 31to39,  Undead, SteelMine,
Marlston,State, T4CountyCap,  31to39,  Undead, MercuryMine,
Conham,State, 31to39,  Undead, MercuryMine,
Angdale,State, T4CountyCap,  31to39,  Undead, MercuryMine,
Bedoreau,State, 31to39,  Undead, MercuryMine,
Geobedos,State, T4CountyCap,  31to39,  Undead, MercuryMine,
Oxloros,State, 31to39,  Undead, SteelMine,
Wildorn,State, 31to39,  Undead, SteelMine,
Tolaki,State, 31to39,  Undead, SteelMine,
Afcorade,State, T4StateCap,  31to39,  Undead, MysteriousMine,
Belonos,State, 21to30,  Undead, MercuryMine,
Hertkar,State, 21to30,  Undead, MercuryMine,
Tedale,State, 21to30,  Undead, SapphireMine,
Oferham,State, 21to30,  Undead, SapphireMine,
Aficatop,State, 21to30,  Undead, SapphireMine,
Aftonham,State, 21to30,  Undead, SapphireMine,
Forevar,State, 21to30,  Undead, SapphireMine,
Oxleston,State, 21to30,  Undead, SapphireMine,
Lytoskar,State, 21to30,  Undead, MercuryMine,
Tolesbed,State, 21to30,  Undead, MysteriousMine,
Unvarton,State, 31to39, SapphireMine,Orc
Totondor,State, 31to39, SapphireMine,Orc
Prifall,State, 31to39, SapphireMine,Orc
Prifold,State, 31to39, SteelMine,Orc
Warosdor,State, 31to39, SapphireMine,Orc
Drygro,State, 31to39, SapphireMine,Orc
Unshain,State, 31to39, SapphireMine,Orc
Harbay,State, 31to39, SapphireMine,Orc
Lytoseau,State, 31to39, MysteriousMine,Orc
Orcorend,State, 10to19, SapphireMine,Orc
Thrupp,State, 10to19, SapphireMine,Orc
Werhill,State, 10to19, SteelMine,Orc
Rockridge,State, 10to19, SteelMine,Orc
Windfold,State, 10to19, SteelMine,Orc
Hertos,State, 10to19, SteelMine,Orc
Slough,State, 10to19, SteelMine,Orc
Heahend,State, 10to19, SteelMine,Orc
Afoslor,State, 10to19, SteelMine,Orc
Oxtonsia,State, 10to19, MysteriousMine,Orc
Minshire,State, T2CountyCap,  10to19, MercuryMine,Orc
Aridbosk,State, T2CountyCap,  10to19, MercuryMine,Orc
Wiltgro,State, T2CountyCap,  10to19, MercuryMine,Orc
Ladnath,State, T2CountyCap,  10to19, MercuryMine,Orc
Ladgurry,State, T2CountyCap,  10to19, SteelMine,Orc
Tolcor,State, T2CountyCap,  10to19, SteelMine,Orc
Reading,State, T2CountyCap,  10to19, SteelMine,Orc
Shutree,State, T2CountyCap,  10to19, SteelMine,Orc
Maidenhead,State, T2CountyCap,  10to19, SteelMine,Orc
Galloways,State, T2StateCap,  10to19, MercuryMine,Orc
Belopica,State, T3CountyCap,  21to30,  Undead, IronMine,
Orlestop,State, 21to30,  Undead,  Orc, SulfurMine,
Lahdor,State, 21to30,  Undead,  Orc, EmeraldMine,
Widshain,State, T3CountyCap,  21to30,  Undead, EmeraldMine,
Hull,State, T3CountyCap,  21to30,  Undead, EmeraldMine,
Lastrad,State, 21to30,  Undead,  Orc, SulfurMine,
Tetoria,State, T3CountyCap,  21to30,  Undead, IronMine,
Warostop,State, 21to30,  Undead,  Orc, IronMine,
Lahkaros,State, T3StateCap,  21to30,  Undead, SulfurMine,
Prifolk,State, 21to30,  Undead,  Orc, EmeraldMine,
Margate,State, 21to30,  Undead,  Orc, SapphireMine,
Tehamica,State, 21to30,  Undead,  Orc, SapphireMine,
Prilor,State, 21to30, SulfurMine,Orc
Cornfarm,State, 21to30, SulfurMine,Orc
Bikareau,State, 21to30, IronMine,Orc
Chacica,State, 21to30, IronMine,Orc
Tolfall,State, 21to30, EmeraldMine,Orc
Chacbed,State, 21to30, EmeraldMine,Orc
Unosham,State, 21to30, EmeraldMine,Orc
Wilfold,State, 21to30, IronMine,Orc
Hewland,State, 21to30, SulfurMine,Orc
Osirkar,State, 21to30, MysteriousMine,Orc
Aridhill,State, 21to30, SulfurMine,Orc
Windridge,State, T3CountyCap,  21to30, SulfurMine,Orc
Tolnath,State, 21to30, SulfurMine,Orc
Feorcor,State, 21to30, IronMine,Orc
Becorkar,State, T3CountyCap,  21to30, EmeraldMine,Orc
Deados,State, 21to30, EmeraldMine,Orc
Pryflats,State, T3CountyCap,  21to30, EmeraldMine,Orc
Lytsteen,State, 21to30, EmeraldMine,Orc
Tosiador,State, T3CountyCap,  21to30, IronMine,Orc
Twitopos,State, T3StateCap,  21to30, IronMine,Orc
Agenlaki,State, T3CountyCap,  21to30,  Undead, SulfurMine,
Belorvar,State, 21to30,  Undead, SulfurMine,
Rustfall,State, 21to30,  Undead, SulfurMine,
Rustland,State, T3CountyCap,  21to30,  Undead, IronMine,
Osirdust,State, 21to30,  Undead, EmeraldMine,
Lytdust,State, T3CountyCap,  21to30,  Undead, EmeraldMine,
Widade,State, 21to30,  Undead, EmeraldMine,
Chacker,State, T3CountyCap,  21to30,  Undead, EmeraldMine,
Warcoros,State, 21to30,  Undead, IronMine,
Cornkar,State, T3StateCap,  21to30,  Undead, IronMine,
Drywich,State, 21to30,  Undead, IronMine,
Drybud,State, 21to30,  Undead, SulfurMine,
Beadedor,State, 21to30,  Undead, SulfurMine,
Oldbedos,State, 21to30,  Undead, SulfurMine,
Testeen,State, 21to30,  Undead, IronMine,
Oricabed,State, 21to30,  Undead, EmeraldMine,
Aftopcor,State, 21to30,  Undead, EmeraldMine,
Dianath,State, 21to30,  Undead, EmeraldMine,
Bistanos,State, 21to30,  Undead, EmeraldMine,
Oldicaos,State, 21to30,  Undead, MysteriousMine,
Henwick,State, 1to9,Orc
Priflats,State, 1to9,Orc
Tedune,State, 1to9,Orc
Oldshire,State, 1to9,Orc
Werbedos,State, 1to9,Orc
Aflashos,State, 1to9,Orc
Minfall,State, 1to9,Orc
Gadorend,State, 1to9,Orc
Lands End,State, 1to9,Orc
Cornvar,State, 1to9,Orc
Inplain,State, 10to19,Orc
Gadoros,State, 10to19,Orc
Heahtop,State, 10to19, RubyMine,Orc
Wilton,State, 10to19, BronzeMine,Orc
Toeauos,State, 10to19, BronzeMine,Orc
Geohamos,State, 10to19, RubyMine,Orc
Prywald,State, 10to19, RubyMine,Orc
Widshire,State, 10to19, RubyMine,Orc
Godshire,State, 10to19, RubyMine,Orc
Oferbone,State, 10to19, RubyMine,Orc
Becanyon,State, 10to19,  Undead,  Orc, BronzeMine,
Mindale,State, 10to19,  Undead,  Orc, BronzeMine,
Orloupe,State, 10to19,  Undead,  Orc, SaltMine,
Agenmesa,State, 10to19,  Undead,  Orc, SaltMine,
Wiftop,State, 10to19,  Undead,  Orc, SaltMine,
Unloupe,State, 10to19,  Undead,  Orc, BronzeMine,
Davithar,State, 10to19,  Undead,  Orc, BronzeMine,
Unstein,State, 10to19,  Undead,  Orc, BronzeMine,
Medsiaos,State, 10to19,  Undead, SaltMine,
Wipdune,State, 10to19,  Undead, BronzeMine,
Bifolk,State, 10to19,  Undead,  Undead, BronzeMine,
Geosiaos,State, 10to19,  Undead, BronzeMine,
Shunath,State, 10to19,  Undead, BronzeMine,
Unend,State,  10to19,  Undead, BronzeMine,
Unflats,State, 10to19,  Undead, BronzeMine,
Warvar,State, 10to19,  Undead, SaltMine,
Afnathos,State, 10to19,  Undead, SaltMine,
Prilaki,State, 10to19,  Undead, BronzeMine,
Sambone,State, 1to9, RubyMine,Orc
Tekaros,State, 1to9, RubyMine,Orc
Fulspell,State, 1to9,Orc
Wilplain,State, 1to9,Orc
Diador,State, 1to9,Orc
Lytfolk,State, 1to9,Orc
Prigully,State, 1to9,Orc
Basthead,State, 1to9, RubyMine,Orc
Leofthar,State, 1to9, RubyMine,Orc
Werfrus,State, 1to9, RubyMine,Orc
Osirsia,State, 1to9,Orc
Ladkar,State, 1to9,Orc
Bibedton,State, 1to9, RubyMine,Orc
Conshire,State, 1to9, SaltMine,Orc
Wericaos,State, 1to9,Orc
Underlor,State, 1to9,Orc
Purhthar,State, 1to9,Orc
Shuhole,State, 1to9,Orc
Ealfold,State, 1to9,Orc
Bigully,State, 1to9, RubyMine,Orc
Werend,State, 1to9, RubyMine,Orc
Falakade,State, 1to9, BronzeMine,Orc
Shufold,State, 1to9, BronzeMine,Orc
Wilgully,State, 1to9, SaltMine,Orc
Westbay,State, 1to9, SaltMine,Orc
Minfold,State, 1to9, SaltMine,Orc
Werdust,State, 1to9, SaltMine,Orc
Orstone,State, 1to9, SaltMine,Orc
Newton,State, 1to9, BronzeMine,Orc
Afoswich,State, 1to9, SaltMine,Orc
Deadlash,State, 1to9, BronzeMine,Orc
Beoshead,State, 1to9, BronzeMine,Orc
Aftonia,State, 1to9,Orc
Sethtop,State, 1to9, SaltMine,Orc
Angshain,State, 1to9, SaltMine,Orc
Lytica,State, 1to9,  1to9, SaltMine,Orc
Unbay,State, 1to9, SaltMine,Orc
Fulfolk,State, 1to9, SaltMine,Orc
Amontop,State, 1to9, BronzeMine,Orc
Pridune,State, 1to9, BronzeMine,Orc
Fairdust,State, 1to9, RubyMine,Orc
Warham,State, 1to9, RubyMine,Orc
Bastvar,State, 1to9,Orc
Aficakar,State, 1to9,Orc
Bekarlor,State, 1to9,Orc
Lyticaos,State, 1to9,Orc
Unadedor,State, 1to9, SaltMine,Orc
Warplain,State, 1to9, RubyMine,Orc
Acatles,State, 1to9, RubyMine,Orc`;

var mapLegendItems =
    `SteelMine,MapLegendItem,T3Mine,,
MercuryMine,MapLegendItem,T3Mine,,
SapphireMine,MapLegendItem,T3Mine,,
IronMine,MapLegendItem,T2Mine,,
SulfurMine,MapLegendItem,T2Mine,,
EmeraldMine,MapLegendItem,T2Mine,,
BronzeMine,MapLegendItem,T1Mine,,
SaltMine,MapLegendItem,T1Mine,,
RubyMine,MapLegendItem,T1Mine,,
MysteriousMine,MapLegendItem,T2Mine,,
Orc,MapLegendItem,,,
Undead,MapLegendItem,,,
Capitols,MapLegendItem,,,`;
//GoldMine,MapLegendItem,,,

var markerToImage = {
    'GoldMine': 'Icons/Goldmine.webp',
    'MysteriousMine': 'Icons/Mysteriousore.webp',
    'SteelMine': 'Icons/Steelmine.webp',
    'MercuryMine': 'Icons/Mercurymine.webp',
    'SapphireMine': 'Icons/Sapphiremine.webp',
    'IronMine': 'Icons/Ironmine.webp',
    'SulfurMine': 'Icons/Sulfurmine.webp',
    'EmeraldMine': 'Icons/Emeraldmine.webp',
    'RubyMine': 'Icons/Rubymine.webp',
    'SulfurMine': 'Icons/Sulfurmine.webp',
    'BronzeMine': 'Icons/Bronzemine.webp',
    'SaltMine': 'Icons/Saltmine.webp',
    'Orc': 'Icons/orc.webp',
    'Undead': 'Icons/undead.webp',
    'Capitols': 'Icons/t2capitol.png',
}
var resourceToImage = {
    'Enforcer Merit': 'ResourceIcons/icon_lg_merits_enforcer.webp',
    'Guardian Merit': 'ResourceIcons/icon_lg_merits_guardian.webp',
    'Harbinger Merit': 'ResourceIcons/icon_lg_merits_harbinger.webp',
    'Barter Merit': 'ResourceIcons/icon_lg_merits_magnate.webp',
    'Delve Merit': 'ResourceIcons/icon_lg_merits_trailblazer.webp',
    'Automation Merit': 'ResourceIcons/icon_lg_merits_haulier.webp',
    'Noble XP': 'ResourceIcons/xp_128x128.webp',
    'Silver': 'ResourceIcons/silver_128x128.webp',
    'Stone': 'ResourceIcons/stone_128x128.webp',

    'Common Ruby': 'ResourceIcons/ruby_refined_128x128_t1.webp',
    'Uncommon Ruby': 'ResourceIcons/ruby_refined_128x128_t2.webp',
    'Rare Ruby': 'ResourceIcons/ruby_refined_128x128_t3.webp',
    'Ruby Ore': 'ResourceIcons/ruby_unrefined_128x128.webp',
    'Common Bronze': 'ResourceIcons/bronze_refined_128x128_t1.webp',
    'Uncommon Bronze': 'ResourceIcons/bronze_refined_128x128_t2.webp',
    'Rare Bronze': 'ResourceIcons/bronze_refined_128x128_t3.webp',
    'Bronze Ore': 'ResourceIcons/bronze_unrefined_128x128.webp',
    'Common Salt': 'ResourceIcons/salt_refined_128x128_t1.webp',
    'Uncommon Salt': 'ResourceIcons/salt_refined_128x128_t2.webp',
    'Rare Salt': 'ResourceIcons/salt_refined_128x128_t3.webp',
    'Salt Ore': 'ResourceIcons/salt_unrefined_128x128.webp',

    'Common Emerald': 'ResourceIcons/emerald_refined_128x128_t1.webp',
    'Uncommon Emerald': 'ResourceIcons/emerald_refined_128x128_t2.webp',
    'Rare Emerald': 'ResourceIcons/emerald_refined_128x128_t3.webp',
    'Emerald Ore': 'ResourceIcons/emerald_unrefined_128x128.webp',
    'Common Iron': 'ResourceIcons/iron_refined_128x128_t1.webp',
    'Uncommon Iron': 'ResourceIcons/iron_refined_128x128_t2.webp',
    'Rare Iron': 'ResourceIcons/iron_refined_128x128_t3.webp',
    'Iron Ore': 'ResourceIcons/iron_unrefined_128x128.webp',
    'Common Sulphur': 'ResourceIcons/sulfur_refined_128x128_t1.webp',
    'Uncommon Sulphur': 'ResourceIcons/sulfur_refined_128x128_t2.webp',
    'Rare Sulphur': 'ResourceIcons/sulfur_refined_128x128_t3.webp',
    'Sulphur Ore': 'ResourceIcons/sulfur_unrefined_128x128.webp',

    'Common Sapphire': 'ResourceIcons/sapphire_refined_128x128_t1.webp',
    'Uncommon Sapphire': 'ResourceIcons/sapphire_refined_128x128_t2.webp',
    'Rare Sapphire': 'ResourceIcons/sapphire_refined_128x128_t3.webp',
    'Sapphire Ore': 'ResourceIcons/sapphire_unrefined_128x128.webp',
    'Common Steel': 'ResourceIcons/steel_refined_128x128_t1.webp',
    'Uncommon Steel': 'ResourceIcons/steel_refined_128x128_t2.webp',
    'Rare Steel': 'ResourceIcons/steel_refined_128x128_t3.webp',
    'Steel Ore': 'ResourceIcons/steel_unrefined_128x128.webp',
    'Common Mercury': 'ResourceIcons/mercury_refined_128x128_t1.webp',
    'Uncommon Mercury': 'ResourceIcons/mercury_refined_128x128_t2.webp',
    'Rare Mercury': 'ResourceIcons/mercury_refined_128x128_t3.webp',
    'Mercury Ore': 'ResourceIcons/mercury_unrefined_128x128.webp',
    'Mysterious Ore (Low-Grade, Impure)': 'ResourceIcons/steel_unrefined_128x128.webp',
    'Mysterious Ore (Mid-Grade, Impure)': 'ResourceIcons/steel_unrefined_128x128.webp',
    'Mysterious Ore (High-Grade, Impure)': 'ResourceIcons/steel_unrefined_128x128.webp',
    'Mysterious Ore (Low-Grade, Pure)': 'ResourceIcons/steel_unrefined_128x128.webp',
    'Mysterious Ore (Mid-Grade, Pure)': 'ResourceIcons/steel_unrefined_128x128.webp',
    'Mysterious Ore (High-Grade, Pure)': 'ResourceIcons/steel_unrefined_128x128.webp',
}
var mapZoneInfoToLoad =
{
    Wipham: '36-39',
    Odstone: '36-39',
    Godwich: '36-39',
    Wifoscor: '36-39',
    Undorcor: '36-39',
    Frostos: '36-39',
    Oldwich: '36-39',
    Tetonia: '36-39',
    Ealfall: '36-39',
    Unwich: '36-39',
    Oldenham: '36-39',
    Thorhead: '36-39',
    Oferton: '36-39'
}
var KnownShards = [
    "a169",
    "a170",
    "a171",
    "a172",
    "a173",
    "a175",
    "a179",
    "a180",
    "b070",
    "c029",
    "c030",
    "c031",
    "c032",
    "c033",
    "c034",
    "d012",
    "d013",
    "d014",
    "e001",
    "e002",
    "e003",
    "e004",
    "Chaos",
    "f001",
    "f002",
    "f003"
]
var mapPinsToLoad = `3719.624268,4883.336914,Salt Mine,SaltMine,Unadedor
3419.558105,4839.778809,Salt Mine,SaltMine,Sethtop
3206.607666,4970.453125,Salt Mine,SaltMine,Angshain
2945.259766,4970.453125,Salt Mine,SaltMine,Lytica
2683.911621,4825.259766,Salt Mine,SaltMine,Unbay
2650.033203,4496.154785,Salt Mine,SaltMine,Fulfolk
2804.906006,4234.806641,Salt Mine,SaltMine,Afoswich
3042.055176,3770.187744,Salt Mine,SaltMine,Warvar
3109.812256,3533.038574,Salt Mine,SaltMine,Afnathos
3216.287354,3344.287354,Salt Mine,SaltMine,Medsiaos
2804.906006,3552.397705,Salt Mine,SaltMine,Orloupe
2785.546875,3794.386719,Salt Mine,SaltMine,Agenmesa
2620.994385,3963.779053,Salt Mine,SaltMine,Wiftop
2412.884033,4500.994629,Salt Mine,SaltMine,Wilgully
2403.204346,4781.70166,Salt Mine,SaltMine,Westbay
2214.453125,4941.414063,Salt Mine,SaltMine,Minfold
1904.707153,4941.414063,Salt Mine,SaltMine,Werdust
1691.756958,4733.303711,Salt Mine,SaltMine,Orstone
1483.646484,4544.552246,Salt Mine,SaltMine,Conshire
3114.651855,4525.193359,Bronze Mine,BronzeMine,Amontop
3230.806641,4249.325684,Bronze Mine,BronzeMine,Beoshead
3013.016602,4142.850586,Bronze Mine,BronzeMine,Deadlash
3192.088379,3968.618652,Bronze Mine,BronzeMine,Unflats
3467.955811,4104.132324,Bronze Mine,BronzeMine,Unend
3705.10498,4239.646484,Bronze Mine,BronzeMine,Pridune
3671.226563,3929.900391,Bronze Mine,BronzeMine,Shunath
3656.707275,3702.430908,Bronze Mine,BronzeMine,Geosiaos
3361.480713,3610.475098,Bronze Mine,BronzeMine,Prilaki
3690.585693,3416.884033,Bronze Mine,BronzeMine,Bifolk
3467.955811,3353.966797,Bronze Mine,BronzeMine,Wipdune
2524.198975,3416.884033,Bronze Mine,BronzeMine,Mindale
2408.044189,3649.193359,Bronze Mine,BronzeMine,Unstein
2248.331543,3963.779053,Bronze Mine,BronzeMine,Unloupe
2379.005615,4147.69043,Bronze Mine,BronzeMine,Shufold
2098.29834,4128.331543,Bronze Mine,BronzeMine,Falakade
2035.381226,4496.154785,Bronze Mine,BronzeMine,Newton
1870.828735,3881.502686,Bronze Mine,BronzeMine,Toeauos
2088.618896,3668.55249,Bronze Mine,BronzeMine,Davithar
2190.25415,3431.40332,Bronze Mine,BronzeMine,Becanyon
1793.392334,3634.674072,Bronze Mine,BronzeMine,Wilton
3651.867432,4505.833984,Ruby Mine,RubyMine,Warplain
3966.453125,4559.071777,Ruby Mine,RubyMine,Acatles
4116.486328,4292.883789,Ruby Mine,RubyMine,Warham
3922.89502,4205.768066,Ruby Mine,RubyMine,Fairdust
4126.165527,3929.900391,Ruby Mine,RubyMine,Basthead
4005.171143,3765.3479,Ruby Mine,RubyMine,Leofthar
4242.320313,3620.154541,Ruby Mine,RubyMine,Werfrus
3922.89502,3513.679443,Ruby Mine,RubyMine,Sambone
4068.088379,3286.209961,Ruby Mine,RubyMine,Tekaros
1914.386719,4259.005371,Ruby Mine,RubyMine,Werend
1730.475098,4380,Ruby Mine,RubyMine,Bigully
1744.994507,4079.933594,Ruby Mine,RubyMine,Geohamos
1512.685059,4123.491699,Ruby Mine,RubyMine,Prywald
1309.414429,4292.883789,Ruby Mine,RubyMine,Bibedton
1319.093994,4050.89502,Ruby Mine,RubyMine,Widshire
1217.458618,3794.386719,Ruby Mine,RubyMine,Godshire
1512.685059,3741.14917,Ruby Mine,RubyMine,Oferbone
1696.59668,3450.762451,Ruby Mine,RubyMine,Heahtop
3966.453125,2981.303711,Emerald Mine,EmeraldMine,Oricabed
3811.580078,3087.779053,Emerald Mine,EmeraldMine,Aftopcor
3613.14917,3097.458496,Emerald Mine,EmeraldMine,Dianath
3438.916992,3000.662842,Emerald Mine,EmeraldMine,Bistanos
3124.331543,3155.535889,Emerald Mine,EmeraldMine,Osirdust
2950.099365,3247.491699,Emerald Mine,EmeraldMine,Lytdust
2756.508301,3232.972412,Emerald Mine,EmeraldMine,Widade
2577.436523,3136.176758,Emerald Mine,EmeraldMine,Chacker
2306.408936,3141.016602,Emerald Mine,EmeraldMine,Becorkar
2088.618896,3174.89502,Emerald Mine,EmeraldMine,Deados
1928.906128,3199.09375,Emerald Mine,EmeraldMine,Pryflats
1735.314941,3136.176758,Emerald Mine,EmeraldMine,Lytsteen
1425.569092,3150.696045,Emerald Mine,EmeraldMine,Unosham
1256.176758,3276.530273,Emerald Mine,EmeraldMine,Chacbed
1052.906128,3242.651855,Emerald Mine,EmeraldMine,Tolfall
3453.436523,2182.740234,Emerald Mine,EmeraldMine,Hull
3671.226563,2090.784424,Emerald Mine,EmeraldMine,Prifolk
3438.916992,2013.348022,Emerald Mine,EmeraldMine,Widshain
3308.243164,1921.392212,Emerald Mine,EmeraldMine,Lahdor
2993.657471,1539.049683,Emerald Mine,EmeraldMine,Lytstein
2935.580078,1384.176758,Emerald Mine,EmeraldMine,Ordorbed
2708.110596,1093.790039,Emerald Mine,EmeraldMine,Purhica
2650.033203,938.9171143,Emerald Mine,EmeraldMine,Eastgate
2524.198975,837.2817383,Emerald Mine,EmeraldMine,Forenath
2272.530273,266.1878357,Emerald Mine,EmeraldMine,Wifoscor
2427.40332,304.9060669,Emerald Mine,EmeraldMine,Undorcor
2679.071777,324.2651978,Emerald Mine,EmeraldMine,Frostos
2843.624268,333.9447327,Emerald Mine,EmeraldMine,Oldwich
3022.696045,372.6629639,Emerald Mine,EmeraldMine,Afscape
3293.723633,309.7458496,Emerald Mine,EmeraldMine,Tetonia
3438.916992,251.6685028,Emerald Mine,EmeraldMine,Ealfall
3579.270752,324.2651978,Emerald Mine,EmeraldMine,Wifsnow
3980.972412,2753.834229,Iron Mine,IronMine,Testeen
3337.281738,2778.033203,Iron Mine,IronMine,Drywich
3138.85083,2937.74585,Iron Mine,IronMine,Rustland
2843.624268,2995.823242,Iron Mine,IronMine,Cornkar
2553.237549,2923.226563,Iron Mine,IronMine,Warcoros
2340.287354,2918.386719,Iron Mine,IronMine,Feorcor
2074.099365,2942.585693,Iron Mine,IronMine,Twitopos
1769.193359,2889.3479,Iron Mine,IronMine,Tosiador
1517.524902,2937.74585,Iron Mine,IronMine,Wilfold
946.4309692,3044.220947,Iron Mine,IronMine,Chacica
931.9116211,2826.430908,Iron Mine,IronMine,Bikareau
3032.375732,2415.049561,Iron Mine,IronMine,Tetoria
3042.055176,2197.259521,Iron Mine,IronMine,Warostop
3017.856445,2008.508301,Iron Mine,IronMine,Belopica
2824.265137,1829.436401,Iron Mine,IronMine,Orlash
2640.353516,1776.198853,Iron Mine,IronMine,Fyrndor
2490.320557,1703.602173,Iron Mine,IronMine,Samgurry
2480.640869,1529.370117,Iron Mine,IronMine,Leofade
2572.59668,1384.176758,Iron Mine,IronMine,Beicaton
2417.723877,1258.342529,Iron Mine,IronMine,Scottsgate
2277.370117,1195.425415,Iron Mine,IronMine,Feoros
2161.215576,1069.591187,Iron Mine,IronMine,Tobedkar
2199.933594,929.2375488,Iron Mine,IronMine,Snowton
2083.779053,314.5856323,Iron Mine,IronMine,Orclandia
2001.502808,396.8618774,Iron Mine,IronMine,Unendlor
2243.491699,464.6187744,Iron Mine,IronMine,Toland
2456.441895,440.4198914,Iron Mine,IronMine,Fairbed
2630.674072,483.9779053,Iron Mine,IronMine,Snowvar
2858.143555,513.0165405,Iron Mine,IronMine,Bitteros
3061.414307,498.4972229,Iron Mine,IronMine,Odinham
3235.646484,469.4585571,Iron Mine,IronMine,Forefold
3637.348145,459.7789917,Iron Mine,IronMine,Lytscape
3826.099365,2579.602051,Sulfur Mine,SulfurMine,Oldbedos
3627.668457,2555.40332,Sulfur Mine,SulfurMine,Beadedor
3443.756836,2598.961182,Sulfur Mine,SulfurMine,Drybud
3269.524902,2415.049561,Sulfur Mine,SulfurMine,Lastrad
3037.215576,2768.353516,Sulfur Mine,SulfurMine,Rustfall
2824.265137,2700.59668,Sulfur Mine,SulfurMine,Belorvar
2664.55249,2734.475098,Sulfur Mine,SulfurMine,Agenlaki
2287.049805,2734.475098,Sulfur Mine,SulfurMine,Tolnath
2069.259766,2719.955811,Sulfur Mine,SulfurMine,Windridge
1861.14917,2710.276123,Sulfur Mine,SulfurMine,Aridhill
1444.928223,2724.79541,Sulfur Mine,SulfurMine,Hewland
1285.215454,2657.038574,Sulfur Mine,SulfurMine,Prilor
1110.983398,2681.237549,Sulfur Mine,SulfurMine,Cornfarm
3211.44751,2148.861816,Sulfur Mine,SulfurMine,Lahkaros
3138.85083,1902.033081,Sulfur Mine,SulfurMine,Orlestop
2969.458496,1718.12146,Sulfur Mine,SulfurMine,Ortopeau
2756.508301,1563.248535,Sulfur Mine,SulfurMine,Lytosvar
2732.309326,1326.099365,Sulfur Mine,SulfurMine,Widnath
2577.436523,1180.906006,Sulfur Mine,SulfurMine,Geotonia
2412.884033,1050.232056,Sulfur Mine,SulfurMine,Tolstone
2349.966797,856.6408691,Sulfur Mine,SulfurMine,Friggvar
1977.303833,546.8950195,Sulfur Mine,SulfurMine,Wervaros
2098.29834,634.0110474,Sulfur Mine,SulfurMine,Newica
2287.049805,643.6906128,Sulfur Mine,SulfurMine,Ealdwolf
2437.082764,595.2927856,Sulfur Mine,SulfurMine,Primham
2601.635254,634.0110474,Sulfur Mine,SulfurMine,Coldhill
2741.989014,706.6077271,Sulfur Mine,SulfurMine,Twifolk
2906.541504,696.9281616,Sulfur Mine,SulfurMine,Wartoria
3046.89502,624.3314819,Sulfur Mine,SulfurMine,Magmabed
3259.845215,604.9723511,Sulfur Mine,SulfurMine,Davicor
3371.160156,667.8894653,Sulfur Mine,SulfurMine,Yorkcube
3535.712646,677.5690308,Sulfur Mine,SulfurMine,Bibedos
3666.386719,609.8121338,Sulfur Mine,SulfurMine,Woodley
2761.348145,2434.408691,Steel Mine,SteelMine,Ladgurry
2577.436523,2473.126953,Steel Mine,SteelMine,Tolcor
2379.005615,2405.370117,Steel Mine,SteelMine,Reading
2340.287354,2240.817627,Steel Mine,SteelMine,Shutree
2349.966797,2047.22644,Steel Mine,SteelMine,Maidenhead
1899.867432,1989.14917,Steel Mine,SteelMine,Werhill
2078.939209,2090.784424,Steel Mine,SteelMine,Rockridge
2093.458496,2255.336914,Steel Mine,SteelMine,Windfold
1957.944702,2424.729248,Steel Mine,SteelMine,Hertos
1696.59668,2487.646484,Steel Mine,SteelMine,Slough
1488.486206,2390.85083,Steel Mine,SteelMine,Heahend
1396.530396,2202.099365,Steel Mine,SteelMine,Afoslor
1173.900635,2284.375732,Steel Mine,SteelMine,Prifold
2025.70166,1814.917114,Steel Mine,SteelMine,Oldwall
1764.353638,1563.248535,Steel Mine,SteelMine,Wifosend
1827.270752,1398.696167,Steel Mine,SteelMine,Ortoples
1653.038696,1364.817627,Steel Mine,SteelMine,Lyldor
1536.884033,1258.342529,Steel Mine,SteelMine,Oxdale
1251.337036,1306.740356,Steel Mine,SteelMine,Afosdor
1648.198853,1084.110474,Steel Mine,SteelMine,Godhill
1507.845337,1059.911621,Steel Mine,SteelMine,Tolosham
1454.607788,938.9171143,Steel Mine,SteelMine,Angland
1493.325928,817.9226074,Steel Mine,SteelMine,Oradedor
1667.557983,750.1657104,Steel Mine,SteelMine,Pryton
3472.795654,1742.320435,Steel Mine,SteelMine,Oxloros
3322.762451,1669.723755,Steel Mine,SteelMine,Wildorn
3235.646484,1471.292847,Steel Mine,SteelMine,Tolaki
3342.121582,1340.618774,Steel Mine,SteelMine,Toadetop
3129.171143,1190.585571,Steel Mine,SteelMine,Primdor
2983.977783,1122.828735,Steel Mine,SteelMine,Bibedvar
2887.182373,992.1546631,Steel Mine,SteelMine,Unkar
2906.541504,851.8010864,Steel Mine,SteelMine,Diaend
3042.055176,817.9226074,Steel Mine,SteelMine,Lostgate
3182.408936,774.364624,Steel Mine,SteelMine,Diahead
3371.160156,851.8010864,Steel Mine,SteelMine,Odinland
3598.629883,1084.110474,Steel Mine,SteelMine,High Wycombe
3632.508301,929.2375488,Steel Mine,SteelMine,Oferstan
3729.303955,851.8010864,Steel Mine,SteelMine,Whiteos
3889.016602,837.2817383,Steel Mine,SteelMine,Bicoros
4024.530273,914.7182007,Steel Mine,SteelMine,Conles
4077.767822,672.729248,Steel Mine,SteelMine,Devonlor
4256.839844,638.8508301,Steel Mine,SteelMine,Diapeak
3913.215332,600.1325684,Steel Mine,SteelMine,Tovardor
3845.458496,454.939209,Steel Mine,SteelMine,Samsnow
985.1491699,2434.408691,Sapphire Mine,SapphireMine,Warosdor
718.9613647,2371.491699,Sapphire Mine,SapphireMine,Drygro
520.5303955,2177.900635,Sapphire Mine,SapphireMine,Unshain
593.1271362,2013.348022,Sapphire Mine,SapphireMine,Harbay
825.4365234,1906.872925,Sapphire Mine,SapphireMine,Unvarton
1028.707153,1902.033081,Sapphire Mine,SapphireMine,Totondor
1193.259644,2032.707153,Sapphire Mine,SapphireMine,Prifall
1503.005493,1984.309326,Sapphire Mine,SapphireMine,Orcorend
1691.756958,1940.751343,Sapphire Mine,SapphireMine,Thrupp
1822.430908,1727.801025,Sapphire Mine,SapphireMine,Ladfold
1512.685059,1601.966797,Sapphire Mine,SapphireMine,Samspell
1246.497314,1558.408813,Sapphire Mine,SapphireMine,Foresia
1086.784546,1451.933716,Sapphire Mine,SapphireMine,Samica
3840.618652,2018.187866,Sapphire Mine,SapphireMine,Margate
4005.171143,1921.392212,Sapphire Mine,SapphireMine,Tehamica
4179.40332,1737.480591,Sapphire Mine,SapphireMine,Oxleston
4334.276367,1795.557983,Sapphire Mine,SapphireMine,Forevar
4542.386719,1781.038696,Sapphire Mine,SapphireMine,Aftonham
4644.021973,1684.243042,Sapphire Mine,SapphireMine,Aficatop
4610.143555,1539.049683,Sapphire Mine,SapphireMine,Oferham
4508.508301,1413.215454,Sapphire Mine,SapphireMine,Tedale
4585.944824,1234.143677,Sapphire Mine,SapphireMine,Bigurry
4726.29834,1142.187866,Sapphire Mine,SapphireMine,Diastein
4735.978027,963.1160278,Sapphire Mine,SapphireMine,Toldor
4687.580078,769.5248413,Sapphire Mine,SapphireMine,Bifolkos
4508.508301,711.4475098,Sapphire Mine,SapphireMine,Wifcoros
4435.911621,575.9337158,Sapphire Mine,SapphireMine,Henley
4387.513672,435.5801086,Sapphire Mine,SapphireMine,Geospell
4281.038574,304.9060669,Sapphire Mine,SapphireMine,Thorhead
4082.607666,280.7071838,Sapphire Mine,SapphireMine,Oldenham
3898.696045,309.7458496,Sapphire Mine,SapphireMine,Leofas
2795.226563,2240.817627,Mercury Mine,MercuryMine,Ladnath
2582.276123,2202.099365,Mercury Mine,MercuryMine,Galloways
2775.867432,2081.10498,Mercury Mine,MercuryMine,Wiltgro
2654.873047,1969.790039,Mercury Mine,MercuryMine,Aridbosk
2475.801025,1940.751343,Mercury Mine,MercuryMine,Minshire
2219.292725,1761.679565,Mercury Mine,MercuryMine,Fairfall
2228.972412,1534.209961,Mercury Mine,MercuryMine,Tosia
2137.016602,1374.497192,Mercury Mine,MercuryMine,Oxlorcor
1967.624268,1297.060791,Mercury Mine,MercuryMine,Geoland
1832.110474,1079.270752,Mercury Mine,MercuryMine,Tegurry
1953.10498,977.6353149,Mercury Mine,MercuryMine,Insnow
1972.464111,832.4419556,Mercury Mine,MercuryMine,Godham
1865.989014,730.8066406,Mercury Mine,MercuryMine,Primfolk
3119.491699,972.7955322,Mercury Mine,MercuryMine,Frostgate
3380.839844,1021.193359,Mercury Mine,MercuryMine,Widcor
3303.40332,1137.348022,Mercury Mine,MercuryMine,Bemaria
3506.674072,1287.381226,Mercury Mine,MercuryMine,Marlston
3705.10498,1340.618774,Mercury Mine,MercuryMine,Conham
3830.939209,1471.292847,Mercury Mine,MercuryMine,Angdale
3845.458496,1640.685059,Mercury Mine,MercuryMine,Bedoreau
3700.265137,1776.198853,Mercury Mine,MercuryMine,Geobedos
4077.767822,1558.408813,Mercury Mine,MercuryMine,Lytoskar
4145.524902,1408.37561,Mercury Mine,MercuryMine,Belonos
4324.59668,1369.657471,Mercury Mine,MercuryMine,Hertkar
3729.303955,1190.585571,Mercury Mine,MercuryMine,Warshire
3903.535889,1248.662964,Mercury Mine,MercuryMine,Orington
4039.049805,1185.74585,Mercury Mine,MercuryMine,Amonica
4106.806641,1069.591187,Mercury Mine,MercuryMine,Biton
4387.513672,1161.546997,Mercury Mine,MercuryMine,Bikarham
4281.038574,1011.513794,Mercury Mine,MercuryMine,Lahwolf
4261.679688,871.1602173,Mercury Mine,MercuryMine,Amonton
4363.314941,759.8452759,Mercury Mine,MercuryMine,Idundor
1212.618774,2942.585693,Mysterious Mine,MysteriousMine,Osirkar
3685.74585,2816.751221,Mysterious Mine,MysteriousMine,Oldicaos
1749.834229,2192.419922,Mysterious Mine,MysteriousMine,Oxtonsia
859.3149414,2148.861816,Mysterious Mine,MysteriousMine,Lytoseau
2016.022095,1543.889526,Mysterious Mine,MysteriousMine,Bedorica
1377.171265,1418.055176,Mysterious Mine,MysteriousMine,Fairland
1701.436523,943.756897,Mysterious Mine,MysteriousMine,Ashford
3540.55249,1524.530396,Mysterious Mine,MysteriousMine,Afcorade
4382.673828,1568.088379,Mysterious Mine,MysteriousMine,Tolesbed
4508.508301,943.756897,Mysterious Mine,MysteriousMine,Newash
3855.138184,1035.712646,Mysterious Mine,MysteriousMine,Tolwich
4121.326172,479.1381226,Mysterious Mine,MysteriousMine,Oferton
3463.115967,474.2983398,Mysterious Mine,MysteriousMine,Unwich`

function mapPinsToLoadGenerateClosestState(){
    var markerRows = mapPinsToLoad.split(/\r?\n/);
    for (var index in markerRows) {
        var columns = markerRows[index].split(',').filter(x => x != "");
        if (columns.length < 3) continue;

        var heightWidth = 80;
        var x = columns[0].trim();
        var y = columns[1].trim();

        var closestStateName = findClosestState(x, y);
        markerRows[index] += ", " + closestStateName;
    }
    console.log(markerRows.join("\n"));
}
function findClosestState(x, y){
    const stateRows = newStates.split(/\r?\n/);
    var closestStateName;
    var closestStateDistance = 10000000;
    for (var stateIndex in stateRows) {
        var stateColumns = stateRows[stateIndex].split(',').filter(x => x != "");
        if (stateColumns.length < 3) continue;

        var xdiff = stateColumns[0].trim() - x;
        var ydiff = stateColumns[1].trim() - y;
        var linearDiff = Math.sqrt(Math.pow(xdiff, 2) + Math.pow(ydiff, 2));
        if(linearDiff < closestStateDistance){
            closestStateName = stateColumns[2];
            closestStateDistance = linearDiff;
        }
    }
    return closestStateName;
}
function scrapeUnitNamesFromWiki() {
    var all = $(".mw-headline").map(function () {
        return this.innerText;
    }).get();

    console.log(all.join());
}
var unitNames =
    `
Militia Swordsmen,
Swordsmen,
Veteran Swordsmen,
Royal Swordsmen,
Militia Archers,
Archers,
Veteran Archers,
Royal Archers,
Militia Cavalry,
Cavalry,
Veteran Cavalry,
Royal Cavalry,
Axemen,
Veteran Axemen,
Royal Axemen,
Crossbowmen,
Veteran Crossbowmen,
Royal Crossbowmen,
Catapults,
Heavy Catapults,
Giant Catapults,
Rockbreakers,
Heavy Rockbreakers,
Giant Rockbreakers,
Trebuchets,
Heavy Trebuchets,
Giant Trebuchets,
`
function scrapeWikiMilitaryUnits() {
    var csv_data = [];
    // Get each row data
    var rows = document.getElementsByTagName('tr');
    for (var i = 0; i < rows.length; i++) {

        // Get each column data
        var cols = rows[i].querySelectorAll('td,th');

        // Stores each csv row data
        var csvrow = [];
        for (var j = 0; j < cols.length; j++) {
            if (cols[j].getElementsByTagName('img').length > 0) {
                var src = cols[j].getElementsByTagName('img')[0].src;
                csvrow.push(src);
            }
            else {
                // Get the text data of each cell of
                // a row and push it to csvrow
                csvrow.push(cols[j].innerText.trim().replaceAll('\n', ''));
            }
        }

        // Combine each column value with comma
        csv_data.push(csvrow.join("&&"));
    }
}
function scrapeWikiMilitaryPics() {
    var csv_data = [];
    // Get each row data
    var rows = document.getElementsByTagName('tr');
    for (var i = 0; i < rows.length; i++) {

        // Get each column data
        var cols = rows[i].querySelectorAll('th > img');

        // Stores each csv row data
        var csvrow = [];
        for (var j = 0; j < cols.length; j++) {

            // Get the text data of each cell of
            // a row and push it to csvrow
            csvrow.push(cols[j].src);
        }

        // Combine each column value with comma
        csv_data.push(csvrow.join("&"));
    }

    console.log(csv_data);
}
var wikiMiltaryUnitsScrape = [
    "https://static.wikia.nocookie.net/kingdommaker/images/5/52/Unknown.jpg/revision/latest/scale-to-width-down/64?cb=20221215234639&&Type&&Damage&&Health&&Range&&Fire Element",
    "Ember Maul&&Small&&Medium&&Low&&0&&Yes",
    "https://static.wikia.nocookie.net/kingdommaker/images/e/ee/Icon_orc_tanklight_lrg.jpg/revision/latest/scale-to-width-down/64?cb=20231103234622&&Type&&Damage&&Health&&Range&&Fire Element",
    "Bonewrecker&&Large&&Medium&&Medium&&0&&Yes",
    "https://static.wikia.nocookie.net/kingdommaker/images/2/2c/Icon_boss_orc_light.jpg/revision/latest/scale-to-width-down/64?cb=20231104024800&&Type&&Damage&&Health&&Range&&Fire Element",
    "Enforcer&&Boss&&High&&High&&0&&Yes",
    "https://static.wikia.nocookie.net/kingdommaker/images/5/52/Unknown.jpg/revision/latest/scale-to-width-down/64?cb=20221215234639&&Type&&Damage&&Health&&Range&&Fire Element",
    "Magmamancer&&Small&&Medium&&Medium&&0&&Yes",
    "https://static.wikia.nocookie.net/kingdommaker/images/5/52/Unknown.jpg/revision/latest/scale-to-width-down/64?cb=20221215234639&&Type&&Damage&&Health&&Range&&Fire Element",
    "Volcanus&&Large&&High&&Medium&&0&&Yes",
    "https://static.wikia.nocookie.net/kingdommaker/images/5/52/Unknown.jpg/revision/latest/scale-to-width-down/64?cb=20221215234639&&Type&&Damage&&Health&&Range&&Fire Element",
    "Slagrider&&Small&&Medium&&Medium&&0&&Yes",
    "https://static.wikia.nocookie.net/kingdommaker/images/5/52/Icon_orc_tankmed_lrg.jpg/revision/latest/scale-to-width-down/64?cb=20231103234644&&Type&&Damage&&Health&&Range&&Fire Element",
    "Igneous Brute&&Large&&Medium&&High&&0&&Yes",
    "https://static.wikia.nocookie.net/kingdommaker/images/8/84/Icon_boss_orc_med.jpg/revision/latest/scale-to-width-down/64?cb=20231104024817&&Type&&Damage&&Health&&Range&&Fire Element",
    "Enforcer&&Boss&&High&&High&&0&&Yes",
    "https://static.wikia.nocookie.net/kingdommaker/images/e/ef/Icon_orc_dpsarrow_sm.jpg/revision/latest/scale-to-width-down/64?cb=20231103234411&&Type&&Damage&&Health&&Range&&Fire Element",
    "Flame Flinger&&Small&&Low&&Low&&0&&Yes",
    "https://static.wikia.nocookie.net/kingdommaker/images/4/41/Icon_orc_dpsarrow_lrg.jpg/revision/latest/scale-to-width-down/64?cb=20231103234352&&Type&&Damage&&Health&&Range&&Fire Element",
    "Firestorm&&Large&&Medium&&Medium&&0&&Yes",
    "https://static.wikia.nocookie.net/kingdommaker/images/5/52/Unknown.jpg/revision/latest/scale-to-width-down/64?cb=20221215234639&&Type&&Damage&&Health&&Range&&Fire Element",
    "Blazerker&&Small&&High&&Medium&&0&&Yes",
    "https://static.wikia.nocookie.net/kingdommaker/images/d/d6/Icon_orc_tankheavy_lrg.jpg/revision/latest/scale-to-width-down/64?cb=20231103234457&&Type&&Damage&&Health&&Range&&Fire Element",
    "Molten Fiend&&Large&&High&&High&&0&&Yes",
    "https://static.wikia.nocookie.net/kingdommaker/images/f/fb/Icon_boss_orc_heavy.jpg/revision/latest/scale-to-width-down/64?cb=20231104024743&&Type&&Damage&&Health&&Range&&Fire Element",
    "Enforcer&&Boss&&Very High&&Very High&&0&&Yes",
    "https://static.wikia.nocookie.net/kingdommaker/images/5/52/Unknown.jpg/revision/latest/scale-to-width-down/64?cb=20221215234639&&Type&&Damage&&Health&&Range&&Fire Element",
    "Doom Watch&&Small&&High&&Low&&0&&Yes",
    "https://static.wikia.nocookie.net/kingdommaker/images/f/f8/Icon_orc_dpsbolt_lrg.jpg/revision/latest/scale-to-width-down/64?cb=20231103234431&&Type&&Damage&&Health&&Range&&Fire Element",
    "Lava Lord&&Large&&High&&Medium&&0&&Yes",
    "https://static.wikia.nocookie.net/kingdommaker/images/9/94/Icon_und_tanklight_sm.jpg/revision/latest/scale-to-width-down/64?cb=20231103234928&&Type&&Damage&&Health&&Range&&Frost Element",
    "Frostfallen&&Small&&Medium&&Low&&0&&Yes",
    "https://static.wikia.nocookie.net/kingdommaker/images/0/06/Icon_und_tanklight_lrg.jpg/revision/latest/scale-to-width-down/64?cb=20231103234908&&Type&&Damage&&Health&&Range&&Frost Element",
    "Grave Warden&&Large&&Medium&&Medium&&0&&Yes",
    "https://static.wikia.nocookie.net/kingdommaker/images/c/c4/Icon_boss_und_light.jpg/revision/latest/scale-to-width-down/64?cb=20231104024853&&Type&&Damage&&Health&&Range&&Frost Element",
    "Councilor&&Boss&&High&&High&&0&&Yes",
    "https://static.wikia.nocookie.net/kingdommaker/images/5/5b/Icon_und_dpsboulder_sm.jpg/revision/latest/scale-to-width-down/64?cb=20231103234826&&Type&&Damage&&Health&&Range&&Frost Element",
    "Doom Slinger&&Small&&Medium&&Medium&&0&&Yes",
    "https://static.wikia.nocookie.net/kingdommaker/images/7/79/Icon_und_dpsboulder_lrg.jpg/revision/latest/scale-to-width-down/64?cb=20231103234811&&Type&&Damage&&Health&&Range&&Frost Element",
    "Abominable Fiend&&Large&&High&&Medium&&0&&Yes",
    "https://static.wikia.nocookie.net/kingdommaker/images/0/08/Icon_und_tankmed_sm.jpg/revision/latest/scale-to-width-down/64?cb=20231103234956&&Type&&Damage&&Health&&Range&&Frost Element",
    "Shatter Spine&&Small&&Medium&&Medium&&0&&Yes",
    "https://static.wikia.nocookie.net/kingdommaker/images/9/9e/Icon_und_tankmed_lrg.jpg/revision/latest/scale-to-width-down/64?cb=20231103234941&&Type&&Damage&&Health&&Range&&Frost Element",
    "Shambling Fiend&&Large&&Medium&&High&&0&&Yes",
    "https://static.wikia.nocookie.net/kingdommaker/images/d/d4/Icon_boss_und_med.jpg/revision/latest/scale-to-width-down/64?cb=20231104024912&&Type&&Damage&&Health&&Range&&Frost Element",
    "Councilor&&Boss&&High&&High&&0&&Yes",
    "https://static.wikia.nocookie.net/kingdommaker/images/1/1e/Icon_und_dpsarrow_sm.jpg/revision/latest/scale-to-width-down/64?cb=20231103234715&&Type&&Damage&&Health&&Range&&Frost Element",
    "Wraith&&Small&&Low&&Low&&0&&Yes",
    "https://static.wikia.nocookie.net/kingdommaker/images/b/bc/Icon_und_dpsarrow_lrg.jpg/revision/latest/scale-to-width-down/64?cb=20231103234700&&Type&&Damage&&Health&&Range&&Frost Element",
    "Ice Banshee&&Large&&Medium&&Medium&&0&&Yes",
    "https://static.wikia.nocookie.net/kingdommaker/images/e/ec/Icon_und_tankheavy_sm.jpg/revision/latest/scale-to-width-down/64?cb=20231103234855&&Type&&Damage&&Health&&Range&&Frost Element",
    "Death Knight&&Small&&High&&Medium&&0&&Yes",
    "https://static.wikia.nocookie.net/kingdommaker/images/1/1c/Icon_und_tankheavy_lrg.jpg/revision/latest/scale-to-width-down/64?cb=20231103234840&&Type&&Damage&&Health&&Range&&Frost Element",
    "Frozen Horror&&Large&&High&&High&&0&&Yes",
    "https://static.wikia.nocookie.net/kingdommaker/images/6/60/Icon_boss_und_heavy.jpg/revision/latest/scale-to-width-down/64?cb=20231104024834&&Type&&Damage&&Health&&Range&&Frost Element",
    "Councilor&&Boss&&Very High&&Very High&&0&&Yes",
    "https://static.wikia.nocookie.net/kingdommaker/images/1/1e/Icon_und_dpsbolt_sm.jpg/revision/latest/scale-to-width-down/64?cb=20231103234751&&Type&&Damage&&Health&&Range&&Frost Element",
    "Fright Fang&&Small&&High&&Low&&0&&Yes",
    "https://static.wikia.nocookie.net/kingdommaker/images/d/d0/Icon_und_dpsbolt_lrg.jpg/revision/latest/scale-to-width-down/64?cb=20231103234732&&Type&&Damage&&Health&&Range&&Frost Element",
    "Lich&&Large&&High&&Medium&&0&&Yes"
];
var wikiMilitaryUnits =
    `"&Power&Damage&Health&Range&Speed&Weight&Carry",
    "Tier 1&480&12&1,500&0&22&1&4",
    "&Power&Damage&Health&Range&Speed&Weight&Carry",
    "Tier 2&1,444&23&2,600&0&22&1&6",
    "&Power&Damage&Health&Range&Speed&Weight&Carry",
    "Tier 3&4,320&40&4,500&0&22&1&7",
    "&Power&Damage&Health&Range&Speed&Weight&Carry",
    "Tier 4&12,967&67&7,800&0&22&1&9",
    "&Power&Damage&Health&Range&Speed&Weight&Carry",
    "Tier 1&278&28&314&150&21&1&4",
    "&Power&Damage&Health&Range&Speed&Weight&Carry",
    "Tier 2&835&50&545&150&21&1&6",
    "&Power&Damage&Health&Range&Speed&Weight&Carry",
    "Tier 3&2,503&87&942&150&21&1&7",
    "&Power&Damage&Health&Range&Speed&Weight&Carry",
    "Tier 4&7,509&147&1,600&150&21&1&9",
    "&Power&Damage&Health&Range&Speed&Weight&Carry",
    "Tier 1&1,228&28&5,000&0&23&3&13",
    "&Power&Damage&Health&Range&Speed&Weight&Carry",
    "Tier 2&3,669&52&8,600&0&23&3&18",
    "&Power&Damage&Health&Range&Speed&Weight&Carry",
    "Tier 3&11,048&91&14,900&0&23&3&22",
    "&Power&Damage&Health&Range&Speed&Weight&Carry",
    "Tier 4&33,124&150&25,800&0&23&3&27",
    "&Power&Damage&Health&Range&Speed&Weight&Carry",
    "Tier 2&1,421&25&2,300&0&22&1&6",
    "&Power&Damage&Health&Range&Speed&Weight&Carry",
    "Tier 3&4,277&45&4,100&0&22&1&7",
    "&Power&Damage&Health&Range&Speed&Weight&Carry",
    "Tier 4&12,823&74&7,000&0&22&1&9",
    "&Power&Damage&Health&Range&Speed&Weight&Carry",
    "Tier 2&1,303&50&607&150&21&1&6",
    "&Power&Damage&Health&Range&Speed&Weight&Carry",
    "Tier 3&3,925&86&1,100&150&21&1&7",
    "&Power&Damage&Health&Range&Speed&Weight&Carry",
    "Tier 4&11,760&144&1,800&150&21&1&9",
    "&Power&Damage&Health&Range&Speed&Weight&Carry",
    "Tier 2&30,189&816&4,700&180&20&25&0",
    "&Power&Damage&Health&Range&Speed&Weight&Carry",
    "Tier 3&100.7k&1,500&8,200&180&20&25&0",
    "&Power&Damage&Health&Range&Speed&Weight&Carry",
    "Tier 4&336.2k&2,500&14,200&180&20&25&0",
    "&Power&Damage&Health&Range&Speed&Weight&Carry",
    "Tier 2&955&132&6,100&0&20&25&203",
    "&Power&Damage&Health&Range&Speed&Weight&Carry",
    "Tier 3&2,475&198&10,600&0&20&25&244",
    "&Power&Damage&Health&Range&Speed&Weight&Carry",
    "Tier 4&7,150&331&18,300&0&20&25&285",
    "&Power&Damage&Health&Range&Speed&Weight&Carry",
    "Tier 2&190.2k&3,800&22,200&270&10&50&0",
    "&Power&Damage&Health&Range&Speed&Weight&Carry",
    "Tier 3&757.4k&6,800&38,500&324&10&50&0",
    "&Power&Damage&Health&Range&Speed&Weight&Carry",
    "Tier 4&2.263mil&11,700&66,600&324&10&50&0"`;

var EnemyTroops =
    `",Type,Damage,Health,Range,Fire Element",
    "Ember Maul,Small,Medium,Low,0,Yes",
    ",Type,Damage,Health,Range,Fire Element",
    "Bonewrecker,Large,Medium,Medium,0,Yes",
    ",Type,Damage,Health,Range,Fire Element",
    "Enforcer,Boss,High,High,0,Yes",
    ",Type,Damage,Health,Range,Fire Element",
    "Magmamancer,Small,Medium,Medium,0,Yes",
    ",Type,Damage,Health,Range,Fire Element",
    "Volcanus,Large,High,Medium,0,Yes",
    ",Type,Damage,Health,Range,Fire Element",
    "Slagrider,Small,Medium,Medium,0,Yes",
    ",Type,Damage,Health,Range,Fire Element",
    "Igneous Brute,Large,Medium,High,0,Yes",
    ",Type,Damage,Health,Range,Fire Element",
    "Enforcer,Boss,High,High,0,Yes",
    ",Type,Damage,Health,Range,Fire Element",
    "Flame Flinger,Small,Low,Low,0,Yes",
    ",Type,Damage,Health,Range,Fire Element",
    "Firestorm,Large,Medium,Medium,0,Yes",
    ",Type,Damage,Health,Range,Fire Element",
    "Blazerker,Small,High,Medium,0,Yes",
    ",Type,Damage,Health,Range,Fire Element",
    "Molten Fiend,Large,High,High,0,Yes",
    ",Type,Damage,Health,Range,Fire Element",
    "Enforcer,Boss,Very High,Very High,0,Yes",
    ",Type,Damage,Health,Range,Fire Element",
    "Doom Watch,Small,High,Low,0,Yes",
    ",Type,Damage,Health,Range,Fire Element",
    "Lava Lord,Large,High,Medium,0,Yes",
    ",Type,Damage,Health,Range,Frost Element",
    "Frostfallen,Small,Medium,Low,0,Yes",
    ",Type,Damage,Health,Range,Frost Element",
    "Grave Warden,Large,Medium,Medium,0,Yes",
    ",Type,Damage,Health,Range,Frost Element",
    "Councilor,Boss,High,High,0,Yes",
    ",Type,Damage,Health,Range,Frost Element",
    "Doom Slinger,Small,Medium,Medium,0,Yes",
    ",Type,Damage,Health,Range,Frost Element",
    "Abominable Fiend,Large,High,Medium,0,Yes",
    ",Type,Damage,Health,Range,Frost Element",
    "Shatter Spine,Small,Medium,Medium,0,Yes",
    ",Type,Damage,Health,Range,Frost Element",
    "Shambling Fiend,Large,Medium,High,0,Yes",
    ",Type,Damage,Health,Range,Frost Element",
    "Councilor,Boss,High,High,0,Yes",
    ",Type,Damage,Health,Range,Frost Element",
    "Wraith,Small,Low,Low,0,Yes",
    ",Type,Damage,Health,Range,Frost Element",
    "Ice Banshee,Large,Medium,Medium,0,Yes",
    ",Type,Damage,Health,Range,Frost Element",
    "Death Knight,Small,High,Medium,0,Yes",
    ",Type,Damage,Health,Range,Frost Element",
    "Frozen Horror,Large,High,High,0,Yes",
    ",Type,Damage,Health,Range,Frost Element",
    "Councilor,Boss,Very High,Very High,0,Yes",
    ",Type,Damage,Health,Range,Frost Element",
    "Fright Fang,Small,High,Low,0,Yes",
    ",Type,Damage,Health,Range,Frost Element",
    "Lich,Large,High,Medium,0,Yes"`;

var Champions = {
    "Arga": {
        "Name": "Arga",
        "Rarity": "Uncommon",
        "Class": "Officer",
        "Troop": "all",
        "Passive1": "Tank Fire Defender",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases Defense against Fire Damage for Tanks (unlocks at rank 5)",
        "Active1": "Crippling Maneuver",
        "ActiveTrigger": "Time/FullCharge",
        "ActiveDesc": "Cripple nearby enemies, forcing them to attack this battalion and lowering their attack damage. <br><br>Charge: <b>7s</b> <br>Trigger: Max Charge <br>Cast On: Target <br>Radius: <b>200</b> <br>Enemy Attack: <b><color=#EA3A37>-30%</color></b> for <b>9s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_35-o_agra_1x.png?v=5",
        "Role": "tank",
        "Race": "hum",
        "Slots": ["slot.army.hum.tank.trp"],
        "Level": 1
    },
    "Erik": {
        "Name": "Erik",
        "Rarity": "Uncommon",
        "Class": "Officer",
        "Troop": "all",
        "Passive1": "Tank Lightning Defender",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases Defense against Lightning Damage for Tanks (unlocks at rank 5)",
        "Active1": "Sweeping Strike",
        "ActiveTrigger": "Attacking/NextAtt",
        "ActiveDesc": "Perform a Sweeping Strike with your weapon which deals damage to all nearby enemies. <br><br>Charge: <b>7s</b> <br>Trigger: Next Attack <br>Cast On: Target <br>Radius: <b>100</b> <br>Damage: <b><color=#009245>260%</color></b> <br>Enemy Attack: <b><color=#EA3A37>-30%</color></b> for <b>9s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_6-o_erik_1x.png?v=5",
        "Role": "tank",
        "Race": "hum",
        "Slots": ["slot.army.hum.tank.trp"],
        "Level": 1
    },
    "Erinna": {
        "Name": "Erinna",
        "Rarity": "Uncommon",
        "Class": "Officer",
        "Troop": "all",
        "Passive1": "Tank Lightning Defender",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases Defense against Lightning Damage for Tanks (unlocks at rank 5)",
        "Active1": "Brilliant Strategy",
        "ActiveTrigger": "Defending/Dmgrecieved",
        "ActiveDesc": "Strategically engage the opponent, increasing your defenses and forcing nearby enemies to attack this battalion. <br><br>Charge: <b>7s</b> <br>Trigger: Next Attack <br>Cast On: Self <br>Radius: <b>200</b> <br>Battalion Defense: <b><color=#009245>150%</color></b> for <b>9s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_34-o_erinna_1x.png?v=5",
        "Role": "tank",
        "Race": "hum",
        "Slots": ["slot.army.hum.tank.trp"],
        "Level": 1
    },
    "Gerard": {
        "Name": "Gerard",
        "Rarity": "Uncommon",
        "Class": "Officer",
        "Troop": "all",
        "Passive1": "Tank Frost Defender",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases Defense against Frost Damage for Tanks (unlocks at rank 5)",
        "Active1": "Taunt",
        "ActiveTrigger": "Time/NextAtt",
        "ActiveDesc": "Provoke nearby enemies, increasing your defenses and forcing them to target this battalion. <br><br>Charge: <b>7s</b> <br>Trigger: Next Attack <br>Cast On: Self <br>Radius: <b>200</b> <br>Battalion Defense: <b><color=#009245>150%</color></b> for <b>9s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_11-o_gerard_1x.png?v=5",
        "Role": "tank",
        "Race": "hum",
        "Slots": ["slot.army.hum.tank.trp"],
        "Level": 1
    },
    "Halina": {
        "Name": "Halina",
        "Rarity": "Uncommon",
        "Class": "Miner",
        "Troop": "all",
        "Passive1": "Metal Mining Overman",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases Metal Mining Rate for all Units in the Army (unlocks at rank 5)",
        "Active1": "",
        "ActiveTrigger": "",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_3-m_halina_1x.png?v=5",
        "Role": "miner",
        "Race": "hum",
        "Slots": ["slot.army.hum.mnr"],
        "Level": 1
    },
    "Hawthorn": {
        "Name": "Hawthorn",
        "Rarity": "Uncommon",
        "Class": "Officer",
        "Troop": "all",
        "Passive1": "Frost Slayer",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases DPS Damage against Frost Units (unlocks at rank 5)",
        "Active1": "Disengage Maneuver",
        "ActiveTrigger": "Time/FullCharge",
        "ActiveDesc": "Quickly disengage the battlefield, increasing the movement speed of allies and damaging nearby enemies. <br><br>Charge: <b>7s</b> <br>Trigger: Max Charge <br>Cast On: Self <br>Radius: <b>170</b> <br>Damage: <b><color=#009245>100%</color></b> <br>Ally Speed: <b><color=#009245>38%</color></b> for <b>9s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_33-o_hawthorn_1x.png?v=5",
        "Role": "dps",
        "Race": "hum",
        "Slots": ["slot.army.hum.dps.trp"],
        "Level": 1
    },
    "Julia": {
        "Name": "Julia",
        "Rarity": "Uncommon",
        "Class": "Officer",
        "Troop": "all",
        "Passive1": "Frost Slayer",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases DPS Damage against Frost Units (unlocks at rank 5)",
        "Active1": "Focus Fire",
        "ActiveTrigger": "Attacking/NextAtt",
        "ActiveDesc": "Focus all your attacks on the enemy target and command nearby allies to assist your assault. <br><br>Charge: <b>5s</b> <br>Trigger: Next Attack <br>Cast On: Self <br>Radius: <b>200</b> <br>Damage: <b><color=#009245>400%</color></b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_15-o_julia_1x.png?v=5",
        "Role": "dps",
        "Race": "hum",
        "Slots": ["slot.army.hum.dps.trp"],
        "Level": 1
    },
    "Lance": {
        "Name": "Lance",
        "Rarity": "Uncommon",
        "Class": "Engineer",
        "Troop": "all",
        "Passive1": "Human Defender",
        "Passive2": "Trebuchet Bombardier",
        "Passive3": "",
        "Passive1Info": "Increases Defense against Human Units (unlocks at rank 5)",
        "Passive2Info": "Increases Splash for Trebuchets (unlocks at rank 10)",
        "Active1": "Suppressing Barrage",
        "ActiveTrigger": "Attacking/NextAtt",
        "ActiveDesc": "Launch a suppressing barrage which deals damage in an area around the enemy and reduces their attack damage. <br><br>Charge: <b>7s</b> <br>Trigger: Next Attack <br>Cast On: Target <br>Radius: <b>100</b> <br>Damage: <b><color=#009245>260%</color></b> <br>Enemy Attack: <b><color=#EA3A37>-30%</color></b> for <b>9s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_4-e_lance_1x.png?v=5",
        "Role": "engineer",
        "Race": "hum",
        "Slots": ["slot.army.hum.tank.mac.old"],
        "Level": 1
    },
    "Liona": {
        "Name": "Liona",
        "Rarity": "Uncommon",
        "Class": "Officer",
        "Troop": "all",
        "Passive1": "Battalion Skirmisher",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases Speed for all Units (unlocks at rank 5)",
        "Active1": "Sound the Charge",
        "ActiveTrigger": "Time/Movement",
        "ActiveDesc": "Charge forward into battle with your battalion, increasing both speed and defenses in the process. <br><br>Charge: <b>5s</b> <br>Trigger: Moving <br>Cast On: Self <br>Battalion Speed: <b><color=#009245>135%</color></b> for <b>3s</b> <br>Battalion Defense: <b><color=#009245>43%</color></b> for <b>3s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_14-o_liona_1x.png?v=5",
        "Role": "tank",
        "Race": "hum",
        "Slots": ["slot.army.hum.tank.trp"],
        "Level": 1
    },
    "Matilda": {
        "Name": "Matilda",
        "Rarity": "Uncommon",
        "Class": "Engineer",
        "Troop": "all",
        "Passive1": "Battalion Bombardier",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases Splash radius for all Units (unlocks at rank 5)",
        "Active1": "Shattering Barrage",
        "ActiveTrigger": "Time/NextAtt",
        "ActiveDesc": "Launch a shattering barrage which deals damage in an area around the enemy and reduces their defenses. <br><br>Charge: <b>7s</b> <br>Trigger: Next Attack <br>Cast On: Target <br>Radius: <b>100</b> <br>Damage: <b><color=#009245>260%</color></b> <br>Enemy Defense: <b><color=#EA3A37>-43%</color></b> for <b>9s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_2-e_matilda_1x.png?v=5",
        "Role": "engineer",
        "Race": "hum",
        "Slots": ["slot.army.hum.dps.mac.old"],
        "Level": 1
    },
    "Rowan": {
        "Name": "Rowan",
        "Rarity": "Uncommon",
        "Class": "Officer",
        "Troop": "all",
        "Passive1": "Fire Slayer",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases DPS Damage against Fire Units (unlocks at rank 5)",
        "Active1": "War Shout",
        "ActiveTrigger": "Time/NextAtt",
        "ActiveDesc": "Unleash a powerful war shout to invigorate nearby allies increasing attack damage. <br><br>Charge: <b>8s</b> <br>Trigger: Next Attack <br>Cast On: Self <br>Radius: <b>200</b> <br>Ally Attack: <b><color=#009245>40%</color></b> for <b>8s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_18-o_rowan_1x.png?v=5",
        "Role": "dps",
        "Race": "hum",
        "Slots": ["slot.army.hum.dps.trp"],
        "Level": 1
    },
    "Skorvald Icemaw": {
        "Name": "Skorvald Icemaw",
        "Rarity": "Mythical",
        "Class": "Officer",
        "Troop": "Axemen",
        "Passive1": "Fiery Defender",
        "Passive2": "Axemen Bolt Defender",
        "Passive3": "Axemen Master",
        "Passive1Info": "Increases Defense against Fire Damage for all Units in the Army (unlocks at rank 5)",
        "Passive2Info": "Increases Defense against Bolt Damage for Axemen in the Army (unlocks at rank 10)",
        "Passive3Info": "Increases Health for all Axemen in the Army (unlocks at rank 15)",
        "Active1": "Freezing Blow",
        "ActiveTrigger": "Next Attack / Charge 4s",
        "ActiveDesc": "Skorvald throws a devastating strike, deals damage to nearby enemy battalions. Apply Chill to enemies hit by the strike, slowing their movement speed.  <br><br><i>Deal bonus damage if the target is already chilled.</i> <br><br>Charge: <b>4s</b> <br>Trigger: Next Attack <br>Cast On: Target <br>Radius: <b>200</b> <br>Effects: <b><color=#02C9DF>Chilled</color></b> <br>Damage: <b><color=#009245>420%</color></b> (<b><color=#02C9DF>600%</color></b>) <br>Enemy Speed: <b><color=#EA3A37>-60%</color></b> for <b>8s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "Skorvald Icemaw is a frost-bound fighter who rose again on a battlefield buried in endless snow. Axemen under his command grant additional health. His Freezing Blow is a powerful strike that sweeps through nearby enemies, applying Chill and slowing them down.",
        "Url": "assets/ChampionPortraits/championportrait_77-o_skorvald_1x.png?v=5",
        "Role": "tank",
        "Race": "und",
        "Slots": ["slot.army.hum.axe"],
        "Level": 1
    },
    "Tariq": {
        "Name": "Tariq",
        "Rarity": "Uncommon",
        "Class": "Engineer",
        "Troop": "all",
        "Passive1": "Tank Frost Defender",
        "Passive2": "Trebuchet Bombardier",
        "Passive3": "",
        "Passive1Info": "Increases Defense against Frost Damage for Tanks (unlocks at rank 5)",
        "Passive2Info": "Increases Splash for Trebuchets (unlocks at rank 10)",
        "Active1": "Break Morale",
        "ActiveTrigger": "Attacking/FullCharge",
        "ActiveDesc": "A defensive tactic to break the opponents morale, reducing their attack damage for a duration. <br><br>Charge: <b>7s</b> <br>Trigger: Next Attack <br>Cast On: Target <br>Radius: <b>300</b> <br>Enemy Attack: <b><color=#EA3A37>-40%</color></b> for <b>9s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_3-e_tariq_1x.png?v=5",
        "Role": "engineer",
        "Race": "hum",
        "Slots": ["slot.army.hum.tank.mac.old"],
        "Level": 1
    },
    "Thomas": {
        "Name": "Thomas",
        "Rarity": "Uncommon",
        "Class": "Miner",
        "Troop": "all",
        "Passive1": "Gem Mining Overman",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases Gem Rate for all Units in the Army (unlocks at rank 5)",
        "Active1": "",
        "ActiveTrigger": "",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_4-m_atlan_1x.png?v=5",
        "Role": "miner",
        "Race": "hum",
        "Slots": ["slot.army.hum.mnr"],
        "Level": 1
    },
    "Valentina": {
        "Name": "Valentina",
        "Rarity": "Uncommon",
        "Class": "Officer",
        "Troop": "all",
        "Passive1": "Tank Lightning Defender",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases Defense against Lightning Damage for Tanks (unlocks at rank 5)",
        "Active1": "Rending Strike",
        "ActiveTrigger": "Attacking/NextAtt",
        "ActiveDesc": "Rend the enemy causing them to bleed and take damage over time while reducing their attack damage. <br><br>Charge: <b>7s</b> <br>Trigger: Next Attack <br>Cast On: Target <br>Damage: <b><color=#009245>600%</color></b> over <b>5s</b> <br>Enemy Attack: <b><color=#EA3A37>-30%</color></b> for <b>5s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_13-o_valentina_1x.png?v=5",
        "Role": "tank",
        "Race": "hum",
        "Slots": ["slot.army.hum.tank.trp"],
        "Level": 1
    },
    "Henry": {
        "Name": "Henry",
        "Rarity": "Rare",
        "Class": "Officer",
        "Troop": "all/Cavalery",
        "Passive1": "Human Defender",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases Defense against Human Units (unlocks at rank 5)",
        "Active1": "Wounding Blow",
        "ActiveTrigger": "Attacking/NextAtt",
        "ActiveDesc": "Leave the enemy wounded and frail, dealing damage and reducing their attack damage. <br><br>Charge: <b>7s</b> (Attacking) <br>Trigger: Next Attack <br>Cast On: Target <br>Damage: <b><color=#009245>400%</color></b> <br>Enemy Attack: <b><color=#EA3A37>-30%</color></b> for <b>9s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_24-o_henry_1x.png?v=5",
        "Role": "tank",
        "Race": "hum",
        "Slots": ["slot.army.hum.tank.trp"],
        "Level": 1
    },
    "Michael": {
        "Name": "Michael",
        "Rarity": "Rare",
        "Class": "Miner",
        "Troop": "all",
        "Passive1": "Gem Mining Overman",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases Gem Rate for all Units in the Army (unlocks at rank 5)",
        "Active1": "",
        "ActiveTrigger": "",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_6-m_michael_1x.png?v=5",
        "Role": "miner",
        "Race": "hum",
        "Slots": ["slot.army.hum.mnr"],
        "Level": 1
    },
    "Aubrey": {
        "Name": "Aubrey",
        "Rarity": "Rare",
        "Class": "Officer",
        "Troop": "all/Cavalery",
        "Passive1": "Tank Fire Defender",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases Defense against Fire Damage for Tanks (unlocks at rank 5)",
        "Active1": "Shattering Blow",
        "ActiveTrigger": "Attacking/NextAtt",
        "ActiveDesc": "A blow powerful enough to shatter the strongest armor, leaving their defenses weakened. <br><br>Charge: <b>7s</b> <br>Trigger: Next Attack <br>Cast On: Target <br>Damage: <b><color=#009245>400%</color></b> <br>Enemy Defense: <b><color=#EA3A37>-67%</color></b> for <b>9s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_16-o_aubrey_1x.png?v=5",
        "Role": "tank",
        "Race": "hum",
        "Slots": ["slot.army.hum.tank.trp"],
        "Level": 1
    },
    "Cassian": {
        "Name": "Cassian",
        "Rarity": "Rare",
        "Class": "Officer",
        "Troop": "all/Xbow",
        "Passive1": "Lightning Slayer",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases DPS Damage against Lightning Units (unlocks at rank 5)",
        "Active1": "Alpha Barrage",
        "ActiveTrigger": "Time/NextAtt",
        "ActiveDesc": "A powerful barrage which deals damage to the enemy and lowers their defenses. <br><br>Charge: <b>7s</b> (Attacking) <br>Trigger: Next Attack <br>Cast On: Target <br>Damage: <b><color=#009245>400%</color></b> <br>Enemy Defense: <b><color=#EA3A37>-67%</color></b> for <b>9s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_19-o_cassian_1x.png?v=5",
        "Role": "dps",
        "Race": "hum",
        "Slots": ["slot.army.hum.dps.trp"],
        "Level": 1
    },
    "Dirk": {
        "Name": "Dirk",
        "Rarity": "Rare",
        "Class": "Officer",
        "Troop": "all/Cavalery",
        "Passive1": "Tank Frost Defender",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases Defense against Frost Damage for Tanks (unlocks at rank 5)",
        "Active1": "Hold the Line",
        "ActiveTrigger": "Defending/Dmgrecieved",
        "ActiveDesc": "Hold the enemy in place by increasing the defenses of nearby allies. <br><br>Charge: <b>7s</b> <br>Trigger: Max Charge <br>Cast On: Self <br>Radius: <b>200</b> <br>Ally Defense: <b><color=#009245>43%</color></b> for <b>9s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_17-o_dirk_1x.png?v=5",
        "Role": "tank",
        "Race": "hum",
        "Slots": ["slot.army.hum.tank.trp"],
        "Level": 1
    },
    "Godfrey": {
        "Name": "Godfrey",
        "Rarity": "Rare",
        "Class": "Officer",
        "Troop": "all/Sword",
        "Passive1": "Human Defender",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases Defense against Human Units (unlocks at rank 5)",
        "Active1": "Feat of Strength",
        "ActiveTrigger": "Defending/FullCharge",
        "ActiveDesc": "Stand your ground, unbridled strength improves this battalions defenses. <br><br>Charge: <b>7s</b> <br>Trigger: Max Charge <br>Cast On: Self <br>Battalion Defense: <b><color=#009245>150%</color></b> for <b>9s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_12-o_godfry_1x.png?v=5",
        "Role": "tank",
        "Race": "hum",
        "Slots": ["slot.army.hum.tank.trp"],
        "Level": 1
    },
    "Gorza": {
        "Name": "Gorza",
        "Rarity": "Rare",
        "Class": "Officer",
        "Troop": "all/Axe",
        "Passive1": "Tank Fire Defender",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases Defense against Fire Damage for Tanks (unlocks at rank 5)",
        "Active1": "Brutal Sweep",
        "ActiveTrigger": "Attacking/NextAtt",
        "ActiveDesc": "Brutally cleave all enemies in a cone in front of you, dealing damage in a wide area. <br><br>Charge: <b>7s</b> <br>Trigger: Next Attack <br>Cast On: Self <br>Radius: <b>170</b> <br>Damage: <b><color=#009245>100%</color></b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_41-o_gorza_1x.png?v=5",
        "Role": "tank",
        "Race": "orc",
        "Slots": ["slot.army.hum.tank.trp"],
        "Level": 1
    },
    "Hilda": {
        "Name": "Hilda",
        "Rarity": "Rare",
        "Class": "Officer",
        "Troop": "all/Axe",
        "Passive1": "Fire Slayer",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases DPS Damage against Fire Units (unlocks at rank 5)",
        "Active1": "Bold Combatant",
        "ActiveTrigger": "Time/NextAtt",
        "ActiveDesc": "Boldly prepare the battalion for combat, greatly increasing attack damage for a duration. <br><br>Charge: <b>7s</b> <br>Trigger: Next Attack <br>Cast On: Self <br>Battalion Attack: <b><color=#009245>80%</color></b> for <b>9s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_8-o_hilda_1x.png?v=5",
        "Role": "dps",
        "Race": "hum",
        "Slots": ["slot.army.hum.dps.trp"],
        "Level": 1
    },
    "Jehzra": {
        "Name": "Jehzra",
        "Rarity": "Rare",
        "Class": "Officer",
        "Troop": "all/Cavalery",
        "Passive1": "Tank Lightning Defender",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases Defense against Lightning Damage for Tanks (unlocks at rank 5)",
        "Active1": "Flanking Maneuver",
        "ActiveTrigger": "Attacking/NextAtt",
        "ActiveDesc": "Flank the enemy's position while increasing defenses and dealing damage to nearby foes. <br><br>Charge: <b>7s</b> <br>Trigger: Next Attack <br>Cast On: Self <br>Radius: <b>170</b> <br>Damage: <b><color=#009245>100%</color></b> <br>Battalion Defense: <b><color=#009245>150%</color></b> for <b>9s</b> <br>Battalion Speed: <b><color=#009245>75%</color></b> for <b>9s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_39-o_jehzra_1x.png?v=5",
        "Role": "tank",
        "Race": "hum",
        "Slots": ["slot.army.hum.tank.trp"],
        "Level": 1
    },
    "Krugar": {
        "Name": "Krugar",
        "Rarity": "Rare",
        "Class": "Officer",
        "Troop": "all",
        "Passive1": "Tank Fire Defender",
        "Passive2": "Battalion Skirmisher",
        "Passive3": "",
        "Passive1Info": "Increases Defense against Fire Damage for Tanks (unlocks at rank 5)",
        "Passive2Info": "Increases Speed for all Units (unlocks at rank 10)",
        "Active1": "Fury of the Scorned",
        "ActiveTrigger": "Time/FullCharge",
        "ActiveDesc": "Unleash the fury, increasing the speed of this battalion and damaging nearby enemies. <br><br>Charge: <b>7s</b> <br>Trigger: Max Charge <br>Cast On: Self <br>Radius: <b>100</b> <br>Damage: <b><color=#009245>260%</color></b> <br>Battalion Speed: <b><color=#009245>80%</color></b> for <b>5s</b>",
        "Special": "extraDMGvs.redtusk",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_26-o_krugar_1x.png?v=5",
        "Role": "tank",
        "Race": "hum",
        "Slots": ["slot.army.hum.trp"],
        "Level": 1
    },
    "Marian": {
        "Name": "Marian",
        "Rarity": "Rare",
        "Class": "Engineer",
        "Troop": "all/Cata",
        "Passive1": "Battalion Marksman",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases Range for all Units (unlocks at rank 5)",
        "Active1": "Inspire",
        "ActiveTrigger": "Time/FullCharge",
        "ActiveDesc": "Inspire those in an area around you, increasing nearby allies attack damage for a duration. <br><br>Charge: <b>7s</b> <br>Trigger: Max Charge <br>Cast On: Self <br>Radius: <b>200</b> <br>Ally Attack: <b><color=#009245>60%</color></b> for <b>9s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_5-e_marian_1x.png?v=5",
        "Role": "engineer",
        "Race": "hum",
        "Slots": ["slot.army.hum.dps.mac.old"],
        "Level": 1
    },
    "Muriel": {
        "Name": "Muriel",
        "Rarity": "Rare",
        "Class": "Officer",
        "Troop": "all/Axe",
        "Passive1": "Frost Slayer",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases DPS Damage against Frost Units (unlocks at rank 5)",
        "Active1": "Counter Strike",
        "ActiveTrigger": "Defending/Dmgrecieved",
        "ActiveDesc": "Counter attack the enemy, dealing damage and increasing the attack damage of your battalion. <br><br>Charge: <b>7s</b> <br>Trigger: Next Attack <br>Cast On: Self <br>Damage: <b><color=#009245>400%</color></b> <br>Battalion Attack: <b><color=#009245>45%</color></b> for <b>9s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_7-o_muriel_1x.png?v=5",
        "Role": "dps",
        "Race": "hum",
        "Slots": ["slot.army.hum.dps.trp"],
        "Level": 1
    },
    "Osbert": {
        "Name": "Osbert",
        "Rarity": "Rare",
        "Class": "Engineer",
        "Troop": "all/Cata",
        "Passive1": "Lightning Slayer",
        "Passive2": "Trebuchet Skirmisher",
        "Passive3": "",
        "Passive1Info": "Increases DPS Damage against Lightning Units (unlocks at rank 5)",
        "Passive2Info": "Increases Move Speed for all Trebuchets in the Army (unlocks at rank 10)",
        "Active1": "Stone Rain",
        "ActiveTrigger": "Attacking/NextAtt",
        "ActiveDesc": "Rain down stones on your target, dealing damage in a large cone behind them.  <br><br>Charge: <b>7s</b> <br>Trigger: Next Attack <br>Cast On: Target <br>Radius: <b>150</b> <br>Arc: <b>40</b> <br>Damage: <b><color=#009245>260%</color></b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_6-e_osbert_1x.png?v=5",
        "Role": "engineer",
        "Race": "hum",
        "Slots": ["slot.army.hum.dps.mac.old"],
        "Level": 1
    },
    "Roger": {
        "Name": "Roger",
        "Rarity": "Rare",
        "Class": "Miner",
        "Troop": "all",
        "Passive1": "Metal Mining Overman",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases Metal Mining Rate for all Units in the Army (unlocks at rank 5)",
        "Active1": "",
        "ActiveTrigger": "",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_5-m_roger_1x.png?v=5",
        "Role": "miner",
        "Race": "hum",
        "Slots": ["slot.army.hum.mnr"],
        "Level": 1
    },
    "Sarah": {
        "Name": "Sarah",
        "Rarity": "Rare",
        "Class": "Officer",
        "Troop": "all/Swords",
        "Passive1": "Fire Slayer",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases DPS Damage against Fire Units (unlocks at rank 5)",
        "Active1": "Whirlwind Strike",
        "ActiveTrigger": "Attacking/NextAtt",
        "ActiveDesc": "Unleash a whirling strike, dealing damage to all nearby enemies in a large area. <br><br>Charge: <b>7s</b> <br>Trigger: Next Attack <br>Cast On: Self <br>Radius: <b>170</b> <br>Damage: <b><color=#009245>100%</color></b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_10-o_sarah_1x.png?v=5",
        "Role": "dps",
        "Race": "hum",
        "Slots": ["slot.army.hum.dps.trp"],
        "Level": 1
    },
    "Sigurd": {
        "Name": "Sigurd",
        "Rarity": "Rare",
        "Class": "Officer",
        "Troop": "all/Archer",
        "Passive1": "Battalion Marksman",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases Range for all Units (unlocks at rank 5)",
        "Active1": "Ambush",
        "ActiveTrigger": "Time/NextAtt",
        "ActiveDesc": "Ambush the target, dealing damage and leaving nearby enemies with reduced defenses. <br><br>Charge: <b>7s</b> <br>Trigger: Next Attack <br>Cast On: Target <br>Radius: <b>150</b> <br>Damage: <b><color=#009245>400%</color></b> <br>Enemy Defense: <b><color=#EA3A37>-43%</color></b> for <b>9s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_5-o_sigurd_1x.png?v=5",
        "Role": "dps",
        "Race": "hum",
        "Slots": ["slot.army.hum.dps.trp"],
        "Level": 1
    },
    "Ulric": {
        "Name": "Ulric",
        "Rarity": "Rare",
        "Class": "Officer",
        "Troop": "all/Axe",
        "Passive1": "Tank Frost Defender",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases Defense against Frost Damage for Tanks (unlocks at rank 5)",
        "Active1": "Sprint",
        "ActiveTrigger": "Time/Movement",
        "ActiveDesc": "Sprint ahead with nearby allies, increasing movement speed and attack damage. <br><br>Charge: <b>7s</b> <br>Trigger: Moving <br>Cast On: Self <br>Radius: <b>200</b> <br>Ally Speed: <b><color=#009245>75%</color></b> for <b>9s</b> <br>Ally Attack: <b><color=#009245>45%</color></b> for <b>9s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_9-o_ulric_1x.png?v=5",
        "Role": "tank",
        "Race": "hum",
        "Slots": ["slot.army.hum.tank.trp"],
        "Level": 1
    },
    "Unger": {
        "Name": "Unger",
        "Rarity": "Rare",
        "Class": "Officer",
        "Troop": "all/Swords",
        "Passive1": "Tank Frost Defender",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases Defense against Frost Damage for Tanks (unlocks at rank 5)",
        "Active1": "Hamstring Strike",
        "ActiveTrigger": "Attacking/NextAtt",
        "ActiveDesc": "Hamstring the enemy with a targeted strike, dealing damage and lowering their attack damage. <br><br>Charge: <b>7s</b> <br>Trigger: Next Attack <br>Cast On: Target <br>Damage: <b><color=#009245>400%</color></b> <br>Enemy Attack: <b><color=#EA3A37>-30%</color></b> for <b>9s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_37-o_unger_1x.png?v=5",
        "Role": "tank",
        "Race": "hum",
        "Slots": ["slot.army.hum.tank.trp"],
        "Level": 1
    },
    "Walter": {
        "Name": "Walter",
        "Rarity": "Rare",
        "Class": "Miner",
        "Troop": "all",
        "Passive1": "Mineral Mining Overman",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases Mineral Rate for all Units in the Army (unlocks at rank 5)",
        "Active1": "",
        "ActiveTrigger": "",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_1-m_walter_1x.png?v=5",
        "Role": "miner",
        "Race": "hum",
        "Slots": ["slot.army.hum.mnr"],
        "Level": 1
    },
    "Zeke": {
        "Name": "Zeke",
        "Rarity": "Rare",
        "Class": "Officer",
        "Troop": "all/Archer",
        "Passive1": "Battalion Marksman",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases Range for all Units (unlocks at rank 5)",
        "Active1": "Morfrans' Curse",
        "ActiveTrigger": "Time/NextAtt",
        "ActiveDesc": "Curse all enemies in an area around your target, dealing damage and reducing their movement speed and defenses. <br><br>Charge: <b>7s</b> <br>Trigger: Next Attack <br>Cast On: Target <br>Radius: <b>100</b> <br>Damage: <b><color=#009245>175%</color></b> <br>Enemy Speed: <b><color=#EA3A37>-40%</color></b> for <b>9s</b> <br>Enemy Defense: <b><color=#EA3A37>-67%</color></b> for <b>9s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_40-o_zeke_1x.png?v=5",
        "Role": "dps",
        "Race": "orc",
        "Slots": ["slot.army.hum.dps.trp"],
        "Level": 1
    },
    "Aurela Razorwind": {
        "Name": "Aurela Razorwind",
        "Rarity": "Epic",
        "Class": "Officer",
        "Troop": "all",
        "Passive1": "Tank Fire Defender",
        "Passive2": "Tank Bolt Defender",
        "Passive3": "",
        "Passive1Info": "Increases Defense against Fire Damage for Tanks (unlocks at rank 5)",
        "Passive2Info": "Increases Defense against Bolt Damage for Tanks (unlocks at rank 10)",
        "Active1": "Thousand Blade Strike",
        "ActiveTrigger": "",
        "ActiveDesc": "Swiftly dart around the battlefield, striking all nearby enemies and increasing your defenses. <br><br>Charge: <b>6s</b> (Attacking) <br>Trigger: Next Attack <br>Cast On: Self <br>Radius: <b>150</b> <br>Damage: <b><color=#009245>498%</color></b> over <b>6s</b> <br>Battalion Defense: <b><color=#009245>233%</color></b> for <b>6s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_49-o_aurela_1x.png?v=5",
        "Role": "tank",
        "Race": "hum",
        "Slots": ["slot.army.hum.tank"],
        "Level": 1
    },
    "Grummok the Berserker": {
        "Name": "Grummok the Berserker",
        "Rarity": "Epic",
        "Class": "Officer",
        "Troop": "all",
        "Passive1": "Tank Fire Defender",
        "Passive2": "Tank Bolt Defender",
        "Passive3": "",
        "Passive1Info": "Increases Defense against Fire Damage for Tanks (unlocks at rank 5)",
        "Passive2Info": "Increases Defense against Bolt Damage for Tanks (unlocks at rank 10)",
        "Active1": "Berserker's Burst",
        "ActiveTrigger": "",
        "ActiveDesc": "The berserker generates a burst of speed for allies while dealing damage to nearby enemies. <br><br>Charge: <b>6s</b> <br>Trigger: Max Charge <br>Cast On: Self <br>Radius: <b>200</b> <br>Damage: <b><color=#009245>330%</color></b> <br>Ally Speed: <b><color=#009245>50%</color></b> for <b>10s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_45-o_grummok_1x.png?v=5",
        "Role": "tank",
        "Race": "orc",
        "Slots": ["slot.army.hum.tank"],
        "Level": 1
    },
    "Vul'koth": {
        "Name": "Vul'koth",
        "Rarity": "Epic",
        "Class": "Officer",
        "Troop": "all",
        "Passive1": "Fire DPS Specialist",
        "Passive2": "Medium Tank Slayer",
        "Passive3": "",
        "Passive1Info": "Increases Damage for Fire DPS Units (unlocks at rank 5)",
        "Passive2Info": "Increases DPS Damage against Medium Tanks (unlocks at rank 10)",
        "Active1": "Strangling Eruption",
        "ActiveTrigger": "",
        "ActiveDesc": "Strangle enemies around your target with volcanic eruptions, reducing movement speed and defenses. <br><br>Charge: <b>6s</b> <br>Trigger: Max Charge <br>Cast On: Target <br>Radius: <b>200</b> <br>Enemy Speed: <b><color=#EA3A37>-40%</color></b> for <b>10s</b> <br>Enemy Defense: <b><color=#EA3A37>-150%</color></b> for <b>10s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_48-o_orcmage_1x.png?v=5",
        "Role": "dps",
        "Race": "orc",
        "Slots": ["slot.army.hum.dps"],
        "Level": 1
    },
    "Edor Murkmist": {
        "Name": "Edor Murkmist",
        "Rarity": "Epic",
        "Class": "Miner",
        "Troop": "DPS",
        "Passive1": "Battalion Bombardier",
        "Passive2": "Heavy Tank Slayer",
        "Passive3": "",
        "Passive1Info": "Increases Splash radius for all Units (unlocks at rank 5)",
        "Passive2Info": "Increases DPS Damage against Heavy Tanks (unlocks at rank 10)",
        "Active1": "Noxious Barrage",
        "ActiveTrigger": "Next Attack / Charge 6s",
        "ActiveDesc": "Lob a barrel of caustic chemicals at the enemy target, dealing damage over time to all nearby enemies. <br><br>Charge: <b>6s</b> <br>Trigger: Next Attack <br>Cast On: Target <br>Radius: <b>120</b> <br>Damage: <b><color=#009245>800%</color></b> over <b>8s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "An engineer of forgotten origin. His kind has not been seen on Ardendale for many years. Edor increases the damage of DPS Units in his battalion slot. As a Battalion Bombardier he will increase the splash radius size of Units in his battalion slot. His ability Noxious Barrage sends a barrage of noxious chemicals that deal damage over time to enemies.",
        "Url": "assets/ChampionPortraits/championportrait_9-e_edor_1x.png?v=5",
        "Role": "dps",
        "Race": "hum",
        "Slots": ["slot.army.hum.dps"],
        "Level": 1
    },
    "Xenyth the Fallen": {
        "Name": "Xenyth the Fallen",
        "Rarity": "Epic",
        "Class": "Officer",
        "Troop": "all",
        "Passive1": "Tank Frost Defender",
        "Passive2": "Tank Boulder Defender",
        "Passive3": "",
        "Passive1Info": "Increases Defense against Frost Damage for Tanks (unlocks at rank 5)",
        "Passive2Info": "Increases Defense against Boulder Damage for Tanks (unlocks at rank 10)",
        "Active1": "Frozen Radiance",
        "ActiveTrigger": "",
        "ActiveDesc": "Bitter cold radiance deals damage to all nearby enemies and lowers their defenses. <br><br>Charge: <b>6s</b> (Attacking) <br>Trigger: Next Attack <br>Cast On: Self <br>Radius: <b>100</b> <br>Damage: <b><color=#009245>330%</color></b> <br>Enemy Defense: <b><color=#EA3A37>-67%</color></b> for <b>10s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_46-o_xenyth_1x.png?v=5",
        "Role": "tank",
        "Race": "und",
        "Slots": ["slot.army.hum.tank"],
        "Level": 1
    },
    "Mortimer the Tinkerer": {
        "Name": "Mortimer the Tinkerer",
        "Rarity": "Epic",
        "Class": "Officer",
        "Troop": "all",
        "Passive1": "Lightning DPS Specialist",
        "Passive2": "Light Tank Slayer",
        "Passive3": "",
        "Passive1Info": "Increases Damage for Lightning DPS Units (unlocks at rank 5)",
        "Passive2Info": "Increases DPS Damage against Light Tanks (unlocks at rank 10)",
        "Active1": "The Big One",
        "ActiveTrigger": "",
        "ActiveDesc": "Launch an extra heavy payload at the enemy, dealing damage and increasing his battalion's attack damage. <br><br>Charge: <b>4s</b> (Attacking) <br>Trigger: Next Attack <br>Cast On: Target <br>Damage: <b><color=#009245>500%</color></b> <br>Battalion Attack: <b><color=#009245>100%</color></b> for <b>10s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_11-e_mortimer_1x.png?v=5",
        "Role": "dps",
        "Race": "orc",
        "Slots": ["slot.army.hum.dps"],
        "Level": 1
    },
    "Eldyth Nightfall": {
        "Name": "Eldyth Nightfall",
        "Rarity": "Epic",
        "Class": "Officer",
        "Troop": "all",
        "Passive1": "Structure Demolisher",
        "Passive2": "Trebuchet Skirmisher",
        "Passive3": "",
        "Passive1Info": "Increases Damage against Buildings (unlocks at rank 5)",
        "Passive2Info": "Increases Move Speed for all Trebuchets in the Army (unlocks at rank 10)",
        "Active1": "Chill of the Grave",
        "ActiveTrigger": "",
        "ActiveDesc": "Let loose wailing souls to stun and slow nearby enemies. <br><br>Charge: <b>13s</b> <br>Trigger: Max Charge <br>Cast On: Self <br>Radius: <b>400</b> <br>Enemy Speed: <b><color=#EA3A37>-60%</color></b> for <b>10s</b> <br>Stun Duration: <b>2s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_10-e_eldyth_1x.png?v=5",
        "Role": "engineer",
        "Race": "und",
        "Slots": ["slot.army.hum.trb"],
        "Level": 1
    },
    "Alkaz the Red": {
        "Name": "Alkaz the Red",
        "Rarity": "Epic",
        "Class": "Officer",
        "Troop": "Archer",
        "Passive1": "Lightning DPS Specialist",
        "Passive2": "Light Tank Slayer",
        "Passive3": "",
        "Passive1Info": "Increases Damage for Lightning DPS Units (unlocks at rank 5)",
        "Passive2Info": "Increases DPS Damage against Light Tanks (unlocks at rank 10)",
        "Active1": "Dragon Word: Kill",
        "ActiveTrigger": "Attacking/NextAtt",
        "ActiveDesc": "Utter the words of death, dealing damage to the enemy and greatly reducing their defenses. <br><br>Charge: <b>6s</b> (Attacking) <br>Trigger: Next Attack <br>Cast On: Target <br>Damage: <b><color=#009245>500%</color></b> <br>Enemy Defense: <b><color=#EA3A37>-150%</color></b> for <b>10s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_42-o_alkazthered_1x.png?v=5",
        "Role": "dps",
        "Race": "hum",
        "Slots": ["slot.army.hum.dps"],
        "Level": 1
    },
    "Alyssia": {
        "Name": "Alyssia",
        "Rarity": "Epic",
        "Class": "Officer",
        "Troop": "Cavalery",
        "Passive1": "Tank Lightning Defender",
        "Passive2": "Tank Arrow Defender",
        "Passive3": "",
        "Passive1Info": "Increases Defense against Lightning Damage for Tanks (unlocks at rank 5)",
        "Passive2Info": "Increases Defense against Arrow Damage for Tanks (unlocks at rank 10)",
        "Active1": "Unbreakable",
        "ActiveTrigger": "Defending/Dmgrecieved",
        "ActiveDesc": "Bend but do not break, force nearby enemies to attack this battalion while increasing the defenses of nearby allies. <br><br>Charge: <b>6s</b> <br>Trigger: Max Charge <br>Cast On: Self <br>Radius: <b>200</b> <br>Ally Defense: <b><color=#009245>67%</color></b> for <b>10s</b> <br>Ally Attack: <b><color=#009245>50%</color></b> for <b>10s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_38-o_alyssia_1x.png?v=5",
        "Role": "tank",
        "Race": "hum",
        "Slots": ["slot.army.hum.tank"],
        "Level": 1
    },
    "Baldric": {
        "Name": "Baldric",
        "Rarity": "Epic",
        "Class": "Officer",
        "Troop": "Axe",
        "Passive1": "Physical Defender",
        "Passive2": "Tank Bolt Defender",
        "Passive3": "",
        "Passive1Info": "Increases Defense against Normal Damage (unlocks at rank 5)",
        "Passive2Info": "Increases Defense against Bolt Damage for Tanks (unlocks at rank 10)",
        "Active1": "Relics of War",
        "ActiveTrigger": "Time/NextAtt",
        "ActiveDesc": "Deploy relics of war that increase defenses of this battalion while also increasing the damage of nearby allies. <br><br>Charge: <b>6s</b> <br>Trigger: Next Attack <br>Cast On: Self <br>Radius: <b>200</b> <br>Battalion Defense: <b><color=#009245>233%</color></b> for <b>10s</b> <br>Ally Attack: <b><color=#009245>50%</color></b> for <b>10s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_20-o_baldric_1x.png?v=5",
        "Role": "tank",
        "Race": "hum",
        "Slots": ["slot.army.hum.tank"],
        "Level": 1
    },
    "Basilea": {
        "Name": "Basilea",
        "Rarity": "Epic",
        "Class": "Officer",
        "Troop": "Sword",
        "Passive1": "Physical Defender",
        "Passive2": "Tank Arrow Defender",
        "Passive3": "",
        "Passive1Info": "Increases Defense against Normal Damage (unlocks at rank 5)",
        "Passive2Info": "Increases Defense against Arrow Damage for Tanks (unlocks at rank 10)",
        "Active1": "Tactical Mastermind",
        "ActiveTrigger": "Attacking/FullCharge",
        "ActiveDesc": "Taunt nearby enemies, forcing them to attack this battalion while increasing damage and defenses. <br><br>Charge: <b>6s</b> <br>Trigger: Next Attack <br>Cast On: Self <br>Radius: <b>200</b> <br>Battalion Defense: <b><color=#009245>233%</color></b> for <b>10s</b> <br>Battalion Attack: <b><color=#009245>100%</color></b> for <b>10s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_21-o_ingrid_1x.png?v=5",
        "Role": "tank",
        "Race": "hum",
        "Slots": ["slot.army.hum.tank"],
        "Level": 1
    },
    "Isadora": {
        "Name": "Isadora",
        "Rarity": "Epic",
        "Class": "Engineer",
        "Troop": "Cata",
        "Passive1": "Fire DPS Specialist",
        "Passive2": "Battalion Marksman",
        "Passive3": "",
        "Passive1Info": "Increases Damage for Fire DPS Units (unlocks at rank 5)",
        "Passive2Info": "Increases Range for all Units (unlocks at rank 10)",
        "Active1": "Commanding Presence",
        "ActiveTrigger": "Time/FullCharge",
        "ActiveDesc": "A commanding presence on the battlefield increases nearby allies attack damage and defenses. <br><br>Charge: <b>6s</b> <br>Trigger: Max Charge <br>Cast On: Self <br>Radius: <b>200</b> <br>Ally Defense: <b><color=#009245>67%</color></b> for <b>10s</b> <br>Battalion Attack: <b><color=#009245>50%</color></b> for <b>10s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_7-e_isadora_1x.png?v=5",
        "Role": "dps",
        "Race": "hum",
        "Slots": ["slot.army.hum.dps"],
        "Level": 1
    },
    "Jae": {
        "Name": "Jae",
        "Rarity": "Epic",
        "Class": "Engineer",
        "Troop": "Trebuchet",
        "Passive1": "Structure Demolisher",
        "Passive2": "Trebuchet Skirmisher",
        "Passive3": "",
        "Passive1Info": "Increases Damage against Buildings (unlocks at rank 5)",
        "Passive2Info": "Increases Move Speed for all Trebuchets in the Army (unlocks at rank 10)",
        "Active1": "Massive Barrage",
        "ActiveTrigger": "Attacking/NextAtt",
        "ActiveDesc": "Launch a massive boulder at the current enemy target and deal damage in a large cone behind them. <br><br>Charge: <b>6s</b> (Attacking) <br>Trigger: Next Attack <br>Cast On: Target <br>Radius: <b>200</b> <br>Arc: <b>40</b> <br>Damage: <b><color=#009245>500%</color></b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_8-e_jae_1x.png?v=5",
        "Role": "engineer",
        "Race": "hum",
        "Slots": ["slot.army.hum.trb"],
        "Level": 1
    },
    "Kaori": {
        "Name": "Kaori",
        "Rarity": "Epic",
        "Class": "Officer",
        "Troop": "Xbow",
        "Passive1": "Battalion Marksman",
        "Passive2": "Medium Tank Slayer",
        "Passive3": "",
        "Passive1Info": "Increases Range for all Units (unlocks at rank 5)",
        "Passive2Info": "Increases DPS Damage against Medium Tanks (unlocks at rank 10)",
        "Active1": "Advance and Fire",
        "ActiveTrigger": "Attacking/FullCharge",
        "ActiveDesc": "Fire a powerful attack on the enemy, nearby allies can advance forward with increased speed. <br><br>Charge: <b>6s</b> (Attacking) <br>Trigger: Max Charge <br>Cast On: Self <br>Radius: <b>200</b> <br>Damage: <b><color=#009245>500%</color></b> <br>Ally Speed: <b><color=#009245>50%</color></b> for <b>10s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_36-o_kaori_1x.png?v=5",
        "Role": "dps",
        "Race": "hum",
        "Slots": ["slot.army.hum.dps"],
        "Level": 1
    },
    "Khamsin": {
        "Name": "Khamsin",
        "Rarity": "Epic",
        "Class": "Officer",
        "Troop": "Archer",
        "Passive1": "Frost DPS Specialist",
        "Passive2": "Heavy Tank Slayer",
        "Passive3": "",
        "Passive1Info": "Increases Damage for Frost DPS Units (unlocks at rank 5)",
        "Passive2Info": "Increases DPS Damage against Heavy Tanks (unlocks at rank 10)",
        "Active1": "Covering Fire",
        "ActiveTrigger": "Attacking/NextAtt",
        "ActiveDesc": "Covering fire that deals damage to the enemy while increasing the speed and damage of nearby allies. <br><br>Charge: <b>6s</b> (Attacking) <br>Trigger: Next Attack <br>Cast On: Self <br>Radius: <b>200</b> <br>Damage: <b><color=#009245>500%</color></b> <br>Ally Attack: <b><color=#009245>50%</color></b> for <b>10s</b> <br>Ally Speed: <b><color=#009245>50%</color></b> for <b>10s</b>",
        "Special": "extraDMGvs.redtusk",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_27-o_khamsin_1x.png?v=5",
        "Role": "dps",
        "Race": "hum",
        "Slots": ["slot.army.hum.dps"],
        "Level": 1
    },
    "Patrick": {
        "Name": "Patrick",
        "Rarity": "Epic",
        "Class": "Miner",
        "Troop": "all",
        "Passive1": "Treasure Hoard Overman",
        "Passive2": "Rockbreaker Cargo Overman",
        "Passive3": "",
        "Passive1Info": "Increases Treasure Hoard Mining Rate for all Units in the Army (unlocks at rank 5)",
        "Passive2Info": "Increases Mining Capacity for all Rockbreakers (unlocks at rank 10)",
        "Active1": "",
        "ActiveTrigger": "",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_8-m_ellac_1x.png?v=5",
        "Role": "miner",
        "Race": "hum",
        "Slots": ["slot.army.hum.mnr"],
        "Level": 1
    },
    "Robert": {
        "Name": "Robert",
        "Rarity": "Epic",
        "Class": "Officer",
        "Troop": "Sword",
        "Passive1": "Tank Lightning Defender",
        "Passive2": "Battalion Skirmisher",
        "Passive3": "",
        "Passive1Info": "Increases Defense against Lightning Damage for Tanks (unlocks at rank 5)",
        "Passive2Info": "Increases Speed for all Units (unlocks at rank 10)",
        "Active1": "Awesome Strike",
        "ActiveTrigger": "Attacking/NextAtt",
        "ActiveDesc": "Shock and awe, an awesome strike that deals damage and stuns the enemy target. <br><br>Charge: <b>6s</b> <br>Trigger: Next Attack <br>Cast On: Target <br>Damage: <b><color=#009245>500%</color></b> <br>Stun Duration: <b>2s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_23-o_robert_1x.png?v=5",
        "Role": "tank",
        "Race": "hum",
        "Slots": ["slot.army.hum.tank"],
        "Level": 1
    },
    "Rory": {
        "Name": "Rory",
        "Rarity": "Epic",
        "Class": "Miner",
        "Troop": "all",
        "Passive1": "Treasure Hoard Overman",
        "Passive2": "Rockbreaker Cargo Overman",
        "Passive3": "",
        "Passive1Info": "Increases Treasure Hoard Mining Rate for all Units in the Army (unlocks at rank 5)",
        "Passive2Info": "Increases Mining Capacity for all Rockbreakers (unlocks at rank 10)",
        "Active1": "",
        "ActiveTrigger": "",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_7-m_rory_1x.png?v=5",
        "Role": "miner",
        "Race": "hum",
        "Slots": ["slot.army.hum.mnr"],
        "Level": 1
    },
    "Terric": {
        "Name": "Terric",
        "Rarity": "Epic",
        "Class": "Officer",
        "Troop": "Cavalery",
        "Passive1": "Physical Defender",
        "Passive2": "Battalion Skirmisher",
        "Passive3": "",
        "Passive1Info": "Increases Defense against Normal Damage (unlocks at rank 5)",
        "Passive2Info": "Increases Speed for all Units (unlocks at rank 10)",
        "Active1": "Terrifying Presence",
        "ActiveTrigger": "Time/Dmgrecieved",
        "ActiveDesc": "Your presence will strike fear into nearby enemies, reducing their movement speed and attack damage. <br><br>Charge: <b>6s</b> <br>Trigger: Damage Taken <br>Cast On: Self <br>Radius: <b>200</b> <br>Enemy Attack: <b><color=#EA3A37>-40%</color></b> for <b>10s</b> <br>Enemy Speed: <b><color=#EA3A37>-40%</color></b> for <b>10s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_22-o_terric_1x.png?v=5",
        "Role": "tank",
        "Race": "hum",
        "Slots": ["slot.army.hum.tank"],
        "Level": 1
    },
    "Dreadthane Ragnar": {
        "Name": "Dreadthane Ragnar",
        "Rarity": "Epic",
        "Class": "Officer",
        "Troop": "Axemen",
        "Passive1": "Tank Frost Defender",
        "Passive2": "Tank Boulder Defender",
        "Passive3": "",
        "Passive1Info": "Increases Defense against Frost Damage for Tanks (unlocks at rank 5)",
        "Passive2Info": "Increases Defense against Boulder Damage for Tanks (unlocks at rank 10)",
        "Active1": "Horrifying Strike",
        "ActiveTrigger": "",
        "ActiveDesc": "A horrifying strike that deals damage to your target, leaving them scared and defenseless. <br><br>Charge: <b>6s</b> <br>Trigger: Next Attack <br>Cast On: Target <br>Damage: <b><color=#009245>500%</color></b> <br>Enemy Defense: <b><color=#EA3A37>-150%</color></b> for <b>10s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_44-o_dreadthane_1x.png?v=5",
        "Role": "tank",
        "Race": "und",
        "Slots": ["slot.army.hum.tank"],
        "Level": 1
    },
    "Agnes": {
        "Name": "Agnes",
        "Rarity": "Common",
        "Class": "Officer",
        "Troop": "all",
        "Passive1": "Battalion Bombardier",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases Splash radius for all Units (unlocks at rank 5)",
        "Active1": "Battle Cry",
        "ActiveTrigger": "",
        "ActiveDesc": "A battle cry to increase the damage of your battalion, nearby allies will also be empowered. <br><br><i>Doubled attack damage increase for this battalion.</i> <br><br>Charge: <b>7s</b> <br>Trigger: Max Charge <br>Cast On: Self <br>Radius: <b>200</b> <br>Ally Attack: <b><color=#009245>45%</color></b> for <b>9s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_1-o_agnes_1x.png?v=5",
        "Role": "dps",
        "Race": "hum",
        "Slots": ["slot.army.hum.dps.trp"],
        "Level": 1
    },
    "Darvash": {
        "Name": "Darvash",
        "Rarity": "Common",
        "Class": "Officer",
        "Troop": "all",
        "Passive1": "Lightning Slayer",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases DPS Damage against Lightning Units (unlocks at rank 5)",
        "Active1": "Scattered Assault",
        "ActiveTrigger": "",
        "ActiveDesc": "A scattered assault, attacking in a large area and dealing damage to all nearby enemies. <br><br>Charge: <b>7s</b> (Attacking) <br>Trigger: Max Charge <br>Cast On: Target <br>Radius: <b>170</b> <br>Damage: <b><color=#009245>100%</color></b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_29-o_darvash_1x.png?v=5",
        "Role": "dps",
        "Race": "hum",
        "Slots": ["slot.army.hum.dps.trp"],
        "Level": 1
    },
    "Mei Lin": {
        "Name": "Mei Lin",
        "Rarity": "Common",
        "Class": "Officer",
        "Troop": "all",
        "Passive1": "Lightning Slayer",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases DPS Damage against Lightning Units (unlocks at rank 5)",
        "Active1": "Sunder Armor",
        "ActiveTrigger": "",
        "ActiveDesc": "Sunder the armor of the enemy with a damaging blow, lowering their defenses for a duration. <br><br>Charge: <b>7s</b> <br>Trigger: Next Attack <br>Cast On: Target <br>Damage: <b><color=#009245>400%</color></b> <br>Enemy Defense: <b><color=#EA3A37>-67%</color></b> for <b>9s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_4-o_meilin_1x.png?v=5",
        "Role": "dps",
        "Race": "hum",
        "Slots": ["slot.army.hum.dps.trp"],
        "Level": 1
    },
    "Nigel": {
        "Name": "Nigel",
        "Rarity": "Common",
        "Class": "Engineer",
        "Troop": "all",
        "Passive1": "Fire Slayer",
        "Passive2": "Trebuchet Skirmisher",
        "Passive3": "",
        "Passive1Info": "Increases DPS Damage against Fire Units (unlocks at rank 5)",
        "Passive2Info": "Increases Move Speed for all Trebuchets in the Army (unlocks at rank 10)",
        "Active1": "Enemy Spotted",
        "ActiveTrigger": "",
        "ActiveDesc": "Single out your enemy for a powerful attack and command nearby allies to attack them. <br><br>Charge: <b>5s</b> <br>Trigger: Next Attack <br>Cast On: Self <br>Radius: <b>200</b> <br>Damage: <b><color=#009245>400%</color></b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_1-e_nigel_1x.png?v=5",
        "Role": "engineer",
        "Race": "hum",
        "Slots": ["slot.army.hum.dps.mac.old"],
        "Level": 1
    },
    "Ralph": {
        "Name": "Ralph",
        "Rarity": "Common",
        "Class": "Miner",
        "Troop": "all",
        "Passive1": "Mineral Mining Overman",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases Mineral Rate for all Units in the Army (unlocks at rank 5)",
        "Active1": "",
        "ActiveTrigger": "",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_2-m_ralph_1x.png?v=5",
        "Role": "miner",
        "Race": "hum",
        "Slots": ["slot.army.hum.mnr"],
        "Level": 1
    },
    "Razeen": {
        "Name": "Razeen",
        "Rarity": "Common",
        "Class": "Officer",
        "Troop": "all",
        "Passive1": "Frost Slayer",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases DPS Damage against Frost Units (unlocks at rank 5)",
        "Active1": "Bolster Weapons",
        "ActiveTrigger": "",
        "ActiveDesc": "Ready your weapons, damaging the enemy and increasing the attack damage of your battalion. <br><br>Charge: <b>7s</b> <br>Trigger: Next Attack <br>Cast On: Self <br>Damage: <b><color=#009245>400%</color></b> <br>Battalion Attack: <b><color=#009245>45%</color></b> for <b>9s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_3-o_razeen_1x.png?v=5",
        "Role": "dps",
        "Race": "hum",
        "Slots": ["slot.army.hum.dps.trp"],
        "Level": 1
    },
    "Sorelle": {
        "Name": "Sorelle",
        "Rarity": "Common",
        "Class": "Officer",
        "Troop": "all",
        "Passive1": "Tank Fire Defender",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases Defense against Fire Damage for Tanks (unlocks at rank 5)",
        "Active1": "Defensive Strike",
        "ActiveTrigger": "",
        "ActiveDesc": "Take a defensive stance, dealing damage to the target and increasing your defenses. <br><br>Charge: <b>8s</b> <br>Trigger: Next Attack <br>Cast On: Self <br>Damage: <b><color=#009245>300%</color></b> <br>Battalion Defense: <b><color=#009245>43%</color></b> for <b>8s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_28-o_sorelle_1x.png?v=5",
        "Role": "tank",
        "Race": "hum",
        "Slots": ["slot.army.hum.tank.trp"],
        "Level": 1
    },
    "Soren": {
        "Name": "Soren",
        "Rarity": "Common",
        "Class": "Officer",
        "Troop": "all",
        "Passive1": "Fire Slayer",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases DPS Damage against Fire Units (unlocks at rank 5)",
        "Active1": "War Cry",
        "ActiveTrigger": "",
        "ActiveDesc": "Increase the attack of all nearby allies as you unleash a powerful war cry charging into battle. <br><br>Charge: <b>7s</b> <br>Trigger: Next Attack <br>Cast On: Self <br>Radius: <b>200</b> <br>Ally Attack: <b><color=#009245>45%</color></b> for <b>9s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_30-o_soren_1x.png?v=5",
        "Role": "dps",
        "Race": "hum",
        "Slots": ["slot.army.hum.dps.trp"],
        "Level": 1
    },
    "Varessa": {
        "Name": "Varessa",
        "Rarity": "Common",
        "Class": "Officer",
        "Troop": "all",
        "Passive1": "Fire Slayer",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases DPS Damage against Fire Units (unlocks at rank 5)",
        "Active1": "Warrior's Call",
        "ActiveTrigger": "",
        "ActiveDesc": "A warrior's call to arms which greatly increases the damage of their battalion for a duration. <br><br>Charge: <b>7s</b> <br>Trigger: Next Attack <br>Cast On: Self <br>Battalion Attack: <b><color=#009245>80%</color></b> for <b>9s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_32-o_varessa_1x.png?v=5",
        "Role": "dps",
        "Race": "hum",
        "Slots": ["slot.army.hum.dps.trp"],
        "Level": 1
    },
    "Wallace": {
        "Name": "Wallace",
        "Rarity": "Common",
        "Class": "Officer",
        "Troop": "all",
        "Passive1": "Tank Fire Defender",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases Defense against Fire Damage for Tanks (unlocks at rank 5)",
        "Active1": "Disarm",
        "ActiveTrigger": "",
        "ActiveDesc": "Disarm the enemy, significantly reducing their attack damage for a duration. <br><br>Charge: <b>7s</b> <br>Trigger: Next Attack <br>Cast On: Target <br>Damage: <b><color=#009245>400%</color></b> <br>Enemy Attack: <b><color=#EA3A37>-30%</color></b> for <b>9s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_25-o_wallace_1x.png?v=5",
        "Role": "tank",
        "Race": "hum",
        "Slots": ["slot.army.hum.tank.trp"],
        "Level": 1
    },
    "William": {
        "Name": "William",
        "Rarity": "Common",
        "Class": "Officer",
        "Troop": "all",
        "Passive1": "Tank Fire Defender",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases Defense against Fire Damage for Tanks (unlocks at rank 5)",
        "Active1": "Challenging Shout",
        "ActiveTrigger": "",
        "ActiveDesc": "Challenge nearby enemies, increasing your defenses and forcing them to target this battalion. <br><br>Charge: <b>8s</b> <br>Trigger: Next Attack <br>Cast On: Self <br>Radius: <b>160</b> <br>Battalion Defense: <b><color=#009245>100%</color></b> for <b>8s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_2-o_william_1x.png?v=5",
        "Role": "tank",
        "Race": "hum",
        "Slots": ["slot.army.hum.tank.trp"],
        "Level": 1
    },
    "Winowen": {
        "Name": "Winowen",
        "Rarity": "Common",
        "Class": "Officer",
        "Troop": "all",
        "Passive1": "Fire Slayer",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases DPS Damage against Fire Units (unlocks at rank 5)",
        "Active1": "Heavy Strike",
        "ActiveTrigger": "",
        "ActiveDesc": "Deliver a heavy 2-handed strike down on the enemy, dealing damage. <br><br>Charge: <b>8s</b> <br>Trigger: Next Attack <br>Cast On: Target <br>Damage: <b><color=#009245>300%</color></b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "Url": "assets/ChampionPortraits/championportrait_31-o_winowen_1x.png?v=5",
        "Role": "dps",
        "Race": "hum",
        "Slots": ["slot.army.hum.dps.trp"],
        "Level": 1
    },
    "Alarion Razorwind": {
        "Name": "Alarion Razorwind",
        "Rarity": "Epic",
        "Class": "Officer",
        "Troop": "Medium Tank",
        "Passive1": "Inspiring Guardian (Night Thrall)",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases defense vs Night Thrall Undead for all battalions in their Army (unlocks at rank 5)",
        "Active1": "Lightning Blade",
        "ActiveTrigger": "Next Attack / Charge 7s (Attacking)",
        "ActiveDesc": "Alarion damages nearby enemies and also applies the <b><i>Charged</i></b> status effect. This also forces nearby enemies to target his battalion. <br><br>Charge: <b>7s</b> (Attacking) <br>Trigger: Next Attack <br>Cast On: Target <br>Radius: <b>150</b> <br>Effects: <b><color=#A165F2>Charged</color></b> <br>Damage: <b><color=#009245>200%</color></b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "Alarion, brother of Aurela, has dedicated his sword to the destruction of the Undead. Capable of leading the mighty Spark Golem Titan into battle, he wields his Lightning Blade ability which Taunts nearby enemy battalions and applies the Charged status effect.",
        "Url": "assets/ChampionPortraits/championportrait_53-o_alarion_1x.png?v=5",
        "Role": "titan",
        "Race": "titan",
        "Slots": ["slot.army.titan.elf1.tank.medium"],
        "Level": 1
    },
    "Aldric Vane": {
        "Name": "Aldric Vane",
        "Rarity": "Mythical",
        "Class": "Engineer",
        "Troop": "Trebuchets",
        "Passive1": "Structure Demolisher",
        "Passive2": "Trebuchet Specialist",
        "Passive3": "Trebuchet Tactician",
        "Passive1Info": "Increases Damage against Buildings for all Units in the Army (unlocks at rank 5)",
        "Passive2Info": "Increases Damage for all Trebuchets in the Army (unlocks at rank 10)",
        "Passive3Info": "Increases Setup Speed for all Trebuchets in the Army (unlocks at rank 15)",
        "Active1": "Coordinated Bombardment",
        "ActiveTrigger": "Max Charge / Charge 5s (Attacking)",
        "ActiveDesc": "Strikes his target and nearby enemies, dealing damage, reducing defense, and directing allies to focus that target. <br><br><i>Less effective against non-building units.</i> <br><br>Charge: <b>5s</b> (Attacking) <br>Trigger: Max Charge <br>Cast On: Target <br>Radius: <b>100</b> <br>Effects: <b><color=#E85E0D>Burning</color></b> <br>Damage: <b><color=#009245>3600%</color></b> (<b><color=#009245>450%</color></b>) <br>Enemy Defense: <b><color=#EA3A37>-100%</color></b> (<b><color=#EA3A37>-33%</color></b>) for <b>15s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "Aldric Vane, the Siegewright, has never met a wall he could not solve. Trebuchets under his command strike with mathematical precision. His Calculated Bombardment exposes a building’s weak point and shatters its defense.",
        "Url": "assets/ChampionPortraits/championportrait_76-e_aldric_1x.png?v=5",
        "Role": "engineer",
        "Race": "hum",
        "Slots": ["slot.army.hum.trb"],
        "Level": 1
    },
    "Ascended Dra'Ghul": {
        "Name": "Ascended Dra'Ghul",
        "Rarity": "Epic",
        "Class": "Officer",
        "Troop": "Ranged, Bolts",
        "Passive1": "Inspiring Slayer (Blood Dune Pact)",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases damage vs Blood Dune Pact Elves for ALL battalions in the army (unlocks at rank 5)",
        "Active1": "Ashen Reckoning",
        "ActiveTrigger": "Max Charge / Charge 7s",
        "ActiveDesc": "Ascended Dra'Ghul reaches out to nearby <b><i>Burning</i></b> enemies increasing their torment forextra damage. <br><br>Charge: <b>7s</b> <br>Trigger: Max Charge <br>Cast On: Target <br>Radius: <b>150</b> <br>Damage: <b><color=#009245>400%</color></b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "Ascended Dra'Ghul commands Orc DPS Titans and Bolt Units. He unleashes Ashen Reckoning, dealing up to 400% extra damage to nearby Burning enemies.",
        "Url": "assets/ChampionPortraits/championportrait_9-t_dra'ghul_1x.png?v=5",
        "Role": "titan",
        "Race": "titan",
        "Slots": ["slot.army.titan.orc1.rng.bolt"],
        "Level": 1
    },
    "Ascended Rexler": {
        "Name": "Ascended Rexler",
        "Rarity": "Epic",
        "Class": "Officer",
        "Troop": "Light Tank",
        "Passive1": "Inspiring Guardian (Doomfang)",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases defense vs Doomfang Orcs for all battalions in their Army (unlocks at rank 5)",
        "Active1": "Chilling Whirlwind",
        "ActiveTrigger": "Next Attack / Charge 5s",
        "ActiveDesc": "Rexler deals damage to his current target and nearby enemy battalions and applies the <b><i>Chill</i></b> status effect. <br><br>Charge: <b>5s</b> <br>Trigger: Next Attack <br>Cast On: Self <br>Radius: <b>100</b> <br>Effects: <b><color=#02C9DF>Chilled</color></b> <br>Damage: <b><color=#009245>200%</color></b> <br>Enemy Speed: <b><color=#EA3A37>-50%</color></b> for <b>7s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "Ascended Rexler directs Nightstalker Titans in battle, wreaking havoc wherever he goes. On his command, units in his battalion unleash a Chilling Whirlwind, damaging nearby targets and applying the Chill status effect.",
        "Url": "assets/ChampionPortraits/championportrait_51-o_rexlert4_1x.png?v=5",
        "Role": "titan",
        "Race": "titan",
        "Slots": ["slot.army.titan.und1.tank.light"],
        "Level": 1
    },
    "Ascended Valdora": {
        "Name": "Ascended Valdora",
        "Rarity": "Epic",
        "Class": "Officer",
        "Troop": "Ranged, Boulders",
        "Passive1": "Inspiring Slayer (Doomfang)",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases damage vs Doomfang Orcs for all battalions in their Army (unlocks at rank 5)",
        "Active1": "Chilling Barrage",
        "ActiveTrigger": "Next Attack / Charge 8s",
        "ActiveDesc": "Valdora deals damage to her current target and nearby enemy battalions and applies the <b><i>Chill</i></b> status effect. <br><br>Charge: <b>8s</b> <br>Trigger: Next Attack <br>Cast On: Target <br>Radius: <b>100</b> <br>Effects: <b><color=#02C9DF>Chilled</color></b> <br>Damage: <b><color=#009245>200%</color></b> <br>Enemy Speed: <b><color=#EA3A37>-50%</color></b> for <b>7s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "Valdora Ragefrost leads Frost Giants into battle with a combination of icy fury and steely nerves only she can possess. On her command units in her battalion will unleash a Chilling Barrage damaging battalions near her target and applies the Chill status effect.",
        "Url": "assets/ChampionPortraits/championportrait_50-o_valdorat4_1x.png?v=5",
        "Role": "titan",
        "Race": "titan",
        "Slots": ["slot.army.titan.und1.rng.bldr"],
        "Level": 1
    },
    "Ascended Zar'Ghul": {
        "Name": "Ascended Zar'Ghul",
        "Rarity": "Epic",
        "Class": "Officer",
        "Troop": "Heavy Tank",
        "Passive1": "Inspiring Guardian (Blood Dune Pact)",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases defense vs Blood Dune Pact Elves for ALL battalions in the army (unlocks at rank 5)",
        "Active1": "Scorching Mandate",
        "ActiveTrigger": "Damage Taken / Charge 7s",
        "ActiveDesc": "Ascended Zar'Ghul engulfs nearby enemy battalions in flames, dealing damage over time. <br><br>Charge: <b>7s</b> <br>Trigger: Damage Taken <br>Cast On: Self <br>Radius: <b>160</b> <br>Effects: <b><color=#E85E0D>Burning</color></b> <br>Damage: <b><color=#009245>660%</color></b> over <b>10s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "Ascended Zar'Ghul leads Orc Titan Tanks with ruthless precision. When engaged in combat, he commands his Heavy Tanks to unleash Scorching Mandate, creating a fiery zone that applies the Burning status effect to all enemies caught within its radius.",
        "Url": "assets/ChampionPortraits/championportrait_58-o_zar'ghult4_1x.png?v=5",
        "Role": "titan",
        "Race": "titan",
        "Slots": ["slot.army.titan.orc1.tank.heavy"],
        "Level": 1
    },
    "Boreas Frostguard": {
        "Name": "Boreas Frostguard",
        "Rarity": "Mythical",
        "Class": "Officer",
        "Troop": "Axemen",
        "Passive1": "Fiery Defender",
        "Passive2": "Axemen Bolt Defender",
        "Passive3": "Axemen Master",
        "Passive1Info": "Increases Defense against Fire Damage for all Units in the Army (unlocks at rank 5)",
        "Passive2Info": "Increases Defense against Bolt Damage for Axemen in the Army (unlocks at rank 10)",
        "Passive3Info": "Increases Health for all Axemen in the Army (unlocks at rank 15)",
        "Active1": "Arctic Field",
        "ActiveTrigger": "Max Charge / Charge 5s",
        "ActiveDesc": "Turns surrounding area into an arctic field for a duration, slowing nearby enemies while increasing friendly battalions' defense. <br><br><i>Axemen also get bonus damage.</i> <br><br>Charge: <b>5s</b> <br>Trigger: Max Charge <br>Cast On: Self <br>Radius: <b>260</b> <br>Effects: <b><color=#02C9DF>Chilled</color></b> <br>Ally Defense: <b><color=#009245>100%</color></b> for <b>10s</b> <br>Ally Attack: <b><color=#009245>60%</color></b> for <b>10s</b> <br>Enemy Speed: <b><color=#EA3A37>-60%</color></b> for <b>10s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "Boreas Frostguard is an undead warlord whose presence freezes the battlefield. Axemen under his command are fortified with defensive bonuses. His Arctic Field slows enemy battalions while fortifying allied forces with the relentless cold of the grave.",
        "Url": "assets/ChampionPortraits/championportrait_69-o_commanderboreas_1x.png?v=5",
        "Role": "tank",
        "Race": "und",
        "Slots": ["slot.army.hum.axe"],
        "Level": 1
    },
    "Caldus": {
        "Name": "Caldus",
        "Rarity": "Mythical",
        "Class": "Miner",
        "Troop": "Mining",
        "Passive1": "Motherlode",
        "Passive2": "Rockbreaker Cargo Overman",
        "Passive3": "Special Mining Overman",
        "Passive1Info": "<i>Stack with other <b>mine reset chance</b> sources and grant additional resets when above 100%.</i><br><br>Increase chance to immediately reset mine capacity and continue mining (unlocks at rank 5)",
        "Passive2Info": "Increases Mining Capacity for all Rockbreakers in the Army (unlocks at rank 10)",
        "Passive3Info": "Increases Mining Rate at Rich Mines and Treasure Hoards for all Unit in the Army (unlocks at rank 15)",
        "Active1": "",
        "ActiveTrigger": "",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "Caldus is a mythical Overman that leaves no stone unturned in his search for ore. He increases the Mining Rate and Mining Capacity of your units, especially Rockbreakers. His Motherlode ability gives him a chance to find hidden reserves in depleted mines.",
        "Url": "assets/ChampionPortraits/championportrait_9-m_caldus_1x.png?v=5",
        "Role": "miner",
        "Race": "hum",
        "Slots": ["slot.army.hum.mnr"],
        "Level": 1
    },
    "Captain Winowen": {
        "Name": "Captain Winowen",
        "Rarity": "Rare",
        "Class": "Officer",
        "Troop": "Garrison",
        "Passive1": "Garrison Bombardier",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases Splash radius for all units in this Champion's garrison. (unlocks at rank 5)",
        "Active1": "Call to Arms",
        "ActiveTrigger": "Max Charge / Charge 8s",
        "ActiveDesc": "Rally the garrison to arms, increasing the attack damage of all nearby garrison units. <br><br>Charge: <b>8s</b> <br>Trigger: Max Charge <br>Cast On: Self <br>Radius: <b>160</b> <br>Ally Attack: <b><color=#009245>45%</color></b> for <b>9s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "Winowen, the Untouchable, has traded open fields for high walls, and her acrobatic polearm work has only sharpened. She increases the attack and splash radius of Units in her Garrison.",
        "Url": "assets/ChampionPortraits/championportrait_80-g_captainwinowen_1x.png?v=5",
        "Role": "garrison",
        "Race": "hum",
        "Slots": [],
        "Level": 1
    },
    "Commander Kaori": {
        "Name": "Commander Kaori",
        "Rarity": "Mythical",
        "Class": "Officer",
        "Troop": "Crossbowmen",
        "Passive1": "Fire DPS Specialist",
        "Passive2": "Crossbowmen Specialist",
        "Passive3": "Medium Tank Slayer",
        "Passive1Info": "Increases Damage for Fire DPS Units (unlocks at rank 5)",
        "Passive2Info": "Increases Damage for Crossbowmen (unlocks at rank 10)",
        "Passive3Info": "Increases Damage against Medium Tanks for all Units in the Army (unlocks at rank 15)",
        "Active1": "Sweeping Fusillade",
        "ActiveTrigger": "Next Attack / Charge 5s",
        "ActiveDesc": "Damage nearby enemies in a cone and apply burning, reducing their attack damage and defenses. <br><br><i>If the target is already burning, deal bonus damage instead.</i> <br><br>Charge: <b>5s</b> <br>Trigger: Next Attack <br>Cast On: Target <br>Radius: <b>150</b> <br>Arc: <b>60</b> <br>Effects: <b><color=#E85E0D>Burning</color></b> <br>Damage: <b><color=#009245>550%</color></b> <br>Enemy Defense: <b><color=#EA3A37>-100%</color></b> for <b>10s</b> <br>Enemy Attack: <b><color=#EA3A37>-50%</color></b> for <b>10s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "Commander Kaori, the Stormbow, is a famed mercenary commander whose mastery of fear tactics is unmatched. She trains Crossbowmen in her army to devastating effect. Her Sweeping Fusillade applies Fear to her enemies, then ruthlessly executes them with overwhelming firepower.",
        "Url": "assets/ChampionPortraits/championportrait_67-o_commanderkaori_1x.png?v=5",
        "Role": "dps",
        "Race": "hum",
        "Slots": ["slot.army.hum.xbw"],
        "Level": 1
    },
    "Commander Khor'ash": {
        "Name": "Commander Khor'ash",
        "Rarity": "Mythical",
        "Class": "Engineer",
        "Troop": "Trebuchets",
        "Passive1": "Structure Demolisher",
        "Passive2": "Trebuchet Specialist",
        "Passive3": "Trebuchet Tactician",
        "Passive1Info": "Increases Damage against Buildings for all Units in the Army (unlocks at rank 5)",
        "Passive2Info": "Increases Damage for all Trebuchets in the Army (unlocks at rank 10)",
        "Passive3Info": "Increases Setup Speed for all Trebuchets in the Army (unlocks at rank 15)",
        "Active1": "Pyroclastic Flow",
        "ActiveTrigger": "Max Charge / Charge 1s (Attacking)",
        "ActiveDesc": "Blast enemies near the current target, dealing damage over time and increasing the structure damage of nearby allies. <br><br><i>Deals significantly increased damage to walls.</i> <br><br>Charge: <b>1s</b> (Attacking) <br>Trigger: Max Charge <br>Cast On: Target <br>Radius: <b>80</b> <br>Effects: <b><color=#E85E0D>Burning</color></b> <br>Damage: <b><color=#009245>8250%</color></b> over <b>15s</b> <br>Ally Attack: <b><color=#009245>36%</color></b> for <b>15s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "Commander Khor'ash Scorchbringer is a ruthless orc who wields molten fury in battle. Trebuchets under his command excel at demolishing enemy fortifications. His Pyroclastic Flow unleashes a surge of lava that damages enemies and empowers allied Trebuchets.",
        "Url": "assets/ChampionPortraits/championportrait_68-e_khorash_1x.png?v=5",
        "Role": "engineer",
        "Race": "orc",
        "Slots": ["slot.army.hum.trb"],
        "Level": 1
    },
    "Commander Terric": {
        "Name": "Commander Terric",
        "Rarity": "Mythical",
        "Class": "Officer",
        "Troop": "Cavalry",
        "Passive1": "Cavalry Arrow Defender",
        "Passive2": "Sentinel Skirmisher",
        "Passive3": "Cavalry Master",
        "Passive1Info": "Increases Defense against Arrow Damage for Cavalry in the Army (unlocks at rank 5)",
        "Passive2Info": "Increases Move Speed for all Cavalry and Crossbowmen in the Army (unlocks at rank 10)",
        "Passive3Info": "Increases Health for Cavalry (unlocks at rank 15)",
        "Active1": "Intimidating Cry",
        "ActiveTrigger": "Damage Taken / Charge 5s",
        "ActiveDesc": "Strike fear into the hearts of nearby enemies, lowering their damage and defenses. <br><br>Charge: <b>5s</b> <br>Trigger: Damage Taken <br>Cast On: Self <br>Radius: <b>200</b> <br>Effects: <b><color=#E85E0D>Burning</color></b> <br>Enemy Defense: <b><color=#EA3A37>-100%</color></b> for <b>10s</b> <br>Enemy Attack: <b><color=#EA3A37>-50%</color></b> for <b>10s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "Known throughout the land as the \"Crimson Terror,\" Commander Terric's forces are merciless in combat. With his brutal tactics, Cavalry units under his command strike with devastating power. His Intimidating Cry causes Fear, reducing enemy damage and defense.",
        "Url": "assets/ChampionPortraits/championportrait_66-o_commanderterric_1x.png?v=5",
        "Role": "tank",
        "Race": "hum",
        "Slots": ["slot.army.hum.cav"],
        "Level": 1
    },
    "Cyrex Soulbane": {
        "Name": "Cyrex Soulbane",
        "Rarity": "Mythical",
        "Class": "Officer",
        "Troop": "Catapults",
        "Passive1": "Frost DPS Specialist",
        "Passive2": "Catapult Specialist",
        "Passive3": "Heavy Tank Slayer",
        "Passive1Info": "Increases Damage for Frost DPS Units (unlocks at rank 5)",
        "Passive2Info": "Increases Damage for all Catapults in the Army (unlocks at rank 10)",
        "Passive3Info": "Increases Damage against Heavy Tanks for all Units in the Army (unlocks at rank 15)",
        "Active1": "Soul Feast",
        "ActiveTrigger": "Next Attack / Charge 5s",
        "ActiveDesc": "Cyrex calls forth a glacial area at the enemy target, chilling and dealing damage over time to all nearby enemy battalions. <br><br><i>If affected enemies are already chilled, also freeze and stun them.</i> <br><br>Charge: <b>5s</b> <br>Trigger: Next Attack <br>Cast On: Target <br>Radius: <b>150</b> <br>Effects: <b><color=#02C9DF>Chilled</color></b> <br>Damage: <b><color=#009245>450%</color></b> over <b>9s</b> <br>Enemy Speed: <b><color=#EA3A37>-60%</color></b> for <b>9s</b> <br>Stun Duration: <b>3s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "Cyrex Soulbane is an undead mage who devours the souls of her enemies. Catapults under her command rain freezing death from afar. Her Soul Feast chills enemies and deals damage over time, freezing those who cannot escape the cold.",
        "Url": "assets/ChampionPortraits/championportrait_70-o_cyrex_1x.png?v=5",
        "Role": "dps",
        "Race": "und",
        "Slots": ["slot.army.hum.cat"],
        "Level": 1
    },
    "Dra'Ghul": {
        "Name": "Dra'Ghul",
        "Rarity": "Epic",
        "Class": "Officer",
        "Troop": "Ranged, Bolts",
        "Passive1": "Inspiring Slayer (Blood Dune Pact)",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases damage vs Blood Dune Pact Elves for ALL battalions in the army (unlocks at rank 5)",
        "Active1": "Flamespitter",
        "ActiveTrigger": "Max Charge / Charge 7s",
        "ActiveDesc": "Dra'Ghul spits flames at his target. If the target is already <b><i>Burning</i></b> he does extra damage. <br><br>Charge: <b>7s</b> <br>Trigger: Max Charge <br>Cast On: Target <br>Damage: <b><color=#009245>800%</color></b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "Dra'Ghul commands Orc DPS Titans and Bolt Units. He unleashes Flamespitter, dealing up to 400% extra damage to nearby Burning enemies.",
        "Url": "assets/ChampionPortraits/championportrait_10-t_dra'ghul_1x.png?v=5",
        "Role": "titan",
        "Race": "titan",
        "Slots": ["slot.army.titan.orc1.rng.bolt"],
        "Level": 1
    },
    "Draven Stormhoof": {
        "Name": "Draven Stormhoof",
        "Rarity": "Epic",
        "Class": "Officer",
        "Troop": "Tank",
        "Passive1": "Tank Lightning Defender",
        "Passive2": "Tank Arrow Defender",
        "Passive3": "",
        "Passive1Info": "Increases Defense against Lightning Damage for Tanks (unlocks at rank 5)",
        "Passive2Info": "Increases Defense against Arrow Damage for Tanks (unlocks at rank 10)",
        "Active1": "Indomitable Will",
        "ActiveTrigger": "Damage Taken / Charge 6s",
        "ActiveDesc": "Your indomitable will increases the defenses for all nearby allied Tank Units. <br><br>Charge: <b>6s</b> <br>Trigger: Damage Taken <br>Cast On: Self <br>Radius: <b>200</b> <br>Ally Defense: <b><color=#009245>100%</color></b> for <b>10s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "A steadfast elven commander, Draven Stormhoof grants his Tank battalion increased health and defense against Lightning damage. His ability, Indomitable Will, rallies nearby allied tank battalions, significantly boosting their defense against DPS units.",
        "Url": "assets/ChampionPortraits/championportrait_63-o_dravenstormhoof_1x.png?v=5",
        "Role": "tank",
        "Race": "elf",
        "Slots": ["slot.army.hum.tank"],
        "Level": 1
    },
    "Faldir": {
        "Name": "Faldir",
        "Rarity": "Epic",
        "Class": "Officer",
        "Troop": "Ranged, Arrows",
        "Passive1": "Inspiring Slayer (Night Thrall)",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases damage vs Night Thrall Undead for all battalions in their Army (unlocks at rank 5)",
        "Active1": "Phenomenal Cosmic Power",
        "ActiveTrigger": "Next Attack / Charge 12s (Attacking)",
        "ActiveDesc": "Faldir greatly increases his battalions damage for a duration. <br><br>Charge: <b>12s</b> (Attacking) <br>Trigger: Next Attack <br>Cast On: Self <br>Self Attack: <b><color=#009245>200%</color></b> for <b>10s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "Faldir the Djinn is an elven spirit capable of leading Dunerider Titans in combat. His ability Phenomenal Cosmic Power channels the might of the Elves which applies a massive damage increase to his Battalion.",
        "Url": "assets/ChampionPortraits/championportrait_54-o_faldir_1x.png?v=5",
        "Role": "titan",
        "Race": "titan",
        "Slots": ["slot.army.titan.elf1.rng.arrow"],
        "Level": 1
    },
    "Farah Silverstar": {
        "Name": "Farah Silverstar",
        "Rarity": "Epic",
        "Class": "Officer",
        "Troop": "Tank",
        "Passive1": "Tank Frost Defender",
        "Passive2": "Tank Boulder Defender",
        "Passive3": "",
        "Passive1Info": "Increases Defense against Frost Damage for Tanks (unlocks at rank 5)",
        "Passive2Info": "Increases Defense against Boulder Damage for Tanks (unlocks at rank 10)",
        "Active1": "Shimmering Grasp",
        "ActiveTrigger": "Max Charge / Charge 6s",
        "ActiveDesc": "The shimmering cold grasps nearby enemies dealing damage over time and slowing their movements. <br><br>Charge: <b>6s</b> <br>Trigger: Max Charge <br>Cast On: Self <br>Radius: <b>150</b> <br>Damage: <b><color=#009245>498%</color></b> over <b>6s</b> <br>Enemy Speed: <b><color=#EA3A37>-60%</color></b> for <b>6s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "Raised by humans but trained by elves, Farah belongs to neither. Armed with the sacred sword Grimward, her Shimmering Grasp ability deals damage and reduces the speed of nearby enemy Units. As a Frozen Defender she mitigates damage from Frost Units.",
        "Url": "assets/ChampionPortraits/championportrait_47-o_farah_1x.png?v=5",
        "Role": "tank",
        "Race": "hum",
        "Slots": ["slot.army.hum.tank"],
        "Level": 1
    },
    "Gatekeeper William": {
        "Name": "Gatekeeper William",
        "Rarity": "Rare",
        "Class": "Officer",
        "Troop": "Garrison",
        "Passive1": "DPS Defender",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases Defense against all DPS for garrisoned units. (unlocks at rank 5)",
        "Active1": "Weakening Blow",
        "ActiveTrigger": "Next Attack / Charge 7s",
        "ActiveDesc": "Strike the target and nearby enemies, dealing damage and lowering their attack damage. <br><br>Charge: <b>7s</b> <br>Trigger: Next Attack <br>Cast On: Target <br>Radius: <b>120</b> <br>Damage: <b><color=#009245>260%</color></b> <br>Enemy Attack: <b><color=#EA3A37>-30%</color></b> for <b>9s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "Years of hard campaigning have turned young William from a clever tactician into a seasoned garrison officer. His battle plans grant a health and damage boost to all Units in his Garrison.",
        "Url": "assets/ChampionPortraits/championportrait_81-g_gatekeeperwilliam_1x.png?v=5",
        "Role": "garrison",
        "Race": "hum",
        "Slots": [],
        "Level": 1
    },
    "Kael Stormblade": {
        "Name": "Kael Stormblade",
        "Rarity": "Mythical",
        "Class": "Officer",
        "Troop": "Swordsmen",
        "Passive1": "Frozen Defender",
        "Passive2": "Swordsmen Boulder Defender",
        "Passive3": "Swordsman Master",
        "Passive1Info": "Increases Defense against Frost Damage for all Units in the Army (unlocks at rank 5)",
        "Passive2Info": "Increases Defense against Boulder Damage for Swordsmen in the Army (unlocks at rank 10)",
        "Passive3Info": "Increases Health for all Swordsmen in the Army (unlocks at rank 15)",
        "Active1": "Thunder Surge",
        "ActiveTrigger": "Next Attack / Charge 5s",
        "ActiveDesc": "Cleaves in a large cone, deals damage to nearby enemy battalions and reduce their defense, forcing them to attack this battalion while increasing defense. <br><br>Charge: <b>5s</b> <br>Trigger: Next Attack <br>Cast On: Self <br>Radius: <b>200</b> <br>Arc: <b>120</b> <br>Effects: <b><color=#A165F2>Charged</color></b> <br>Damage: <b><color=#009245>400%</color></b> <br>Battalion Defense: <b><color=#009245>400%</color></b> for <b>10s</b> <br>Enemy Defense: <b><color=#EA3A37>-100%</color></b> for <b>10s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "Kael Stormblade is a blademaster who dedicates his life to the art of swordsmanship. Swordsmen under his command are granted additional health and defense. His Thunder Surge unleashes a sweeping cleave of lightning, which taunts nearby enemies and applies Charged status effect.",
        "Url": "assets/ChampionPortraits/championportrait_71-o_kael_1x.png?v=5",
        "Role": "tank",
        "Race": "elf",
        "Slots": ["slot.army.hum.swd"],
        "Level": 1
    },
    "Kalathar Duskweaver": {
        "Name": "Kalathar Duskweaver",
        "Rarity": "Epic",
        "Class": "Engineer",
        "Troop": "Trebuchets",
        "Passive1": "Battalion Bombardier",
        "Passive2": "Trebuchet Tactician",
        "Passive3": "",
        "Passive1Info": "Increases Splash radius for all Units (unlocks at rank 5)",
        "Passive2Info": "Increases Setup Speed for all Trebuchets in the Army (unlocks at rank 10)",
        "Active1": "Magnetic Storm",
        "ActiveTrigger": "Max Charge / Charge 6s (Attacking)",
        "ActiveDesc": "Generate a storm at the currently targeted wall or gate, dealing damage over time. <br><br>Charge: <b>6s</b> (Attacking) <br>Trigger: Max Charge <br>Cast On: Target <br>Radius: <b>40</b> <br>Damage: <b><color=#009245>4000%</color></b> over <b>4s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "Kalathar Duskweaver harnesses dark magic to grant Trebuchets in his army increased setup speed bonuses in battle. His ability, Magnetic Storm, unleashes a deadly area effect that deals damage over time to enemies.",
        "Url": "assets/ChampionPortraits/championportrait_61-e_kalatharduskweaver_1x.png?v=5",
        "Role": "engineer",
        "Race": "elf",
        "Slots": ["slot.army.hum.trb"],
        "Level": 1
    },
    "Khaz'thul Voidcaller": {
        "Name": "Khaz'thul Voidcaller",
        "Rarity": "Epic",
        "Class": "Officer",
        "Troop": "Medium Tank",
        "Passive1": "Inspiring Guardian (Night Thrall)",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases defense vs Night Thrall Undead for all battalions in their Army (unlocks at rank 5)",
        "Active1": "Lightning Rod",
        "ActiveTrigger": "Next Attack / Charge 14s (Attacking)",
        "ActiveDesc": "Khaz'thul damages nearby enemies and also applies the <b><i>Charged</i></b> status effect. This also forces nearby enemies to target his battalion. <br><br>Charge: <b>14s</b> (Attacking) <br>Trigger: Next Attack <br>Cast On: Target <br>Radius: <b>150</b> <br>Effects: <b><color=#A165F2>Charged</color></b> <br>Damage: <b><color=#009245>200%</color></b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "Khaz'thul controls Elven Spark Golem Titans in battle, channeling their crackling might upon his foes. Summoning elemental forces, he casts the magical incantation Lightning Rod, which taunts nearby enemy battalions and applies the Charged status effect.",
        "Url": "assets/ChampionPortraits/championportrait_52-o_khazthul_1x.png?v=5",
        "Role": "titan",
        "Race": "titan",
        "Slots": ["slot.army.titan.elf1.tank.medium"],
        "Level": 1
    },
    "Lysandra Sparkweave": {
        "Name": "Lysandra Sparkweave",
        "Rarity": "Mythical",
        "Class": "Officer",
        "Troop": "Archers",
        "Passive1": "Lightning DPS Specialist",
        "Passive2": "Archer Specialist",
        "Passive3": "Light Tank Slayer",
        "Passive1Info": "Increases Damage for Lightning DPS Units (unlocks at rank 5)",
        "Passive2Info": "Increases Damage for all Archers in the Army (unlocks at rank 10)",
        "Passive3Info": "Increases Damage against Light Tanks for all Units in the Army (unlocks at rank 15)",
        "Active1": "Stormhail Volley",
        "ActiveTrigger": "Next Attack / Charge 5s (Attacking)",
        "ActiveDesc": "Shoot a hail of energy arrows that deals damage to target and nearby enemies, reducing their defense. <br><br><i>If affected enemies are already charged, amplifies effect with <color=#9E07AB><b>overcharged</b></color>.</i> <br><br>Charge: <b>5s</b> (Attacking) <br>Trigger: Next Attack <br>Cast On: Target <br>Radius: <b>150</b> <br>Effects: <b><color=#A165F2>Charged</color></b> <br>Damage: <b><color=#009245>250%</color></b> <br>Enemy Defense: <b><color=#EA3A37>-120%</color></b> (<b><color=#9E07AB>-163%</color></b>) for <b>9s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "Lysandra Sparkweave is an elite archer whose aim is as relentless as the desert wind. With her lead, Archers in the army earns extra attack damage. Her Stormhail Volley floods the battlefield with crackling volleys, applying Charged status effect to enemies and obliterating them.",
        "Url": "assets/ChampionPortraits/championportrait_72-o_lysandra_1x.png?v=5",
        "Role": "dps",
        "Race": "elf",
        "Slots": ["slot.army.hum.arc"],
        "Level": 1
    },
    "Maelith Silkborn": {
        "Name": "Maelith Silkborn",
        "Rarity": "Epic",
        "Class": "Officer",
        "Troop": "DPS",
        "Passive1": "Combat Defender",
        "Passive2": "Battalion Marksman",
        "Passive3": "",
        "Passive1Info": "Increases Defense against All Damage (unlocks at rank 5)",
        "Passive2Info": "Increases Range for all Units (unlocks at rank 10)",
        "Active1": "Blinding Flare",
        "ActiveTrigger": "Next Attack / Charge 1s",
        "ActiveDesc": "Blind the enemy target, reducing their attack damage and dealing damage to DPS Units behind them. If the target is a Tank Unit it will be stunned. <br><br>Charge: <b>1s</b> <br>Trigger: Next Attack <br>Cast On: Target <br>Radius: <b>200</b> <br>Arc: <b>60</b> <br>Damage: <b><color=#009245>400%</color></b> over <b>10s</b> <br>Enemy Attack: <b><color=#EA3A37>-40%</color></b> for <b>10s</b> <br>Stun Duration: <b>2s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "Ranged combat specialist, Maelith Silkborn, utilizes advanced equipment to give DPS Units under her command increased health and defense. Her ability, Blinding Flare, will incapacitate and damage nearby enemies for a short duration.",
        "Url": "assets/ChampionPortraits/championportrait_60-o_maelithsilkborn_1x.png?v=5",
        "Role": "dps",
        "Race": "hum",
        "Slots": ["slot.army.hum.dps"],
        "Level": 1
    },
    "Narzak": {
        "Name": "Narzak",
        "Rarity": "Epic",
        "Class": "Officer",
        "Troop": "Garrison",
        "Passive1": "DPS Defender",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases Defense against all DPS for garrisoned units. (unlocks at rank 5)",
        "Active1": "Battle Roar",
        "ActiveTrigger": "Max Charge / Charge 6s",
        "ActiveDesc": "Taunts nearby enemies, forcing them to target this garrison while increasing defense of nearby allies. <br><br><i>Champion's own garrison get increased effect and bonus defense against DPS units.</i> <br><br>Charge: <b>6s</b> <br>Trigger: Max Charge <br>Cast On: Self <br>Radius: <b>200</b> <br>Battalion Defense: <b><color=#009245>233%</color></b> for <b>10s</b> <br>Ally Defense: <b><color=#009245>67%</color></b> for <b>10s</b> <br>Battalion Defense vs Dps: <b><color=#009245>100%</color></b> for <b>10s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "Narzak holds the line for his clan and boosts his Garrison units. His ability Battle Roar forces nearby enemies to target him while improving his defense, and Retaliate lets him strike back at anyone who hits him.",
        "Url": "assets/ChampionPortraits/championportrait_78-g_narzak_1x.png?v=5",
        "Role": "garrison",
        "Race": "orc",
        "Slots": [],
        "Level": 1
    },
    "Nexarra": {
        "Name": "Nexarra",
        "Rarity": "Epic",
        "Class": "Officer",
        "Troop": "DPS",
        "Passive1": "Frost DPS Specialist",
        "Passive2": "Heavy Tank Slayer",
        "Passive3": "Dragon Slayer",
        "Passive1Info": "Increases Damage for Frost DPS Units (unlocks at rank 5)",
        "Passive2Info": "Increases DPS Damage against Heavy Tanks (unlocks at rank 10)",
        "Passive3Info": "Increases Damage against Dragons (unlocks at rank 15)",
        "Active1": "Runic Shackles",
        "ActiveTrigger": "Max Charge / Charge 6s",
        "ActiveDesc": "Shackle the enemy target, reducing attack damage. If the target is also a dragon, it will be stunned. <br><br>Charge: <b>6s</b> <br>Trigger: Max Charge <br>Cast On: Target <br>Enemy Attack: <b><color=#EA3A37>-60%</color></b> for <b>10s</b> <br>Stun Duration: <b>4s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "Nexarra Dragonbane hails from the same mysterious origin as Edor. A Dragon hunting specialist, units under her command will deal bonus damage to Dragon enemies. Her ability Runic Shackles will lower the damage of her target, and if her target is a Dragon, they will be stunned – unable to attack or move.",
        "Url": "assets/ChampionPortraits/championportrait_50-o_nexarrat4_1x.png?v=5",
        "Role": "dps",
        "Race": "hum",
        "Slots": ["slot.army.hum.dps"],
        "Level": 1
    },
    "Orn Giantsbane": {
        "Name": "Orn Giantsbane",
        "Rarity": "Mythical",
        "Class": "Officer",
        "Troop": "Tank",
        "Passive1": "Fiery Defender",
        "Passive2": "Frozen Defender",
        "Passive3": "Lightning Defender",
        "Passive1Info": "Increases Defense against Fire Damage for all Units in the Army (unlocks at rank 5)",
        "Passive2Info": "Increases Defense against Frost Damage for all Units in the Army (unlocks at rank 10)",
        "Passive3Info": "Increases Defense against Lightning Damage for all Units in the Army (unlocks at rank 15)",
        "Active1": "Titan's Blood",
        "ActiveTrigger": "Damage Taken / Charge 7s",
        "ActiveDesc": "Orn unleashes the power of titans, increasing damage and defense for all nearby allied battalions. <br><br><i>Titans receive increased <color=#009200>effect</color>.</i> <br><br>Charge: <b>7s</b> <br>Trigger: Damage Taken <br>Cast On: Self <br>Radius: <b>170</b> <br>Ally Defense: <b><color=#009245>67%</color></b> (<b><color=#009200>92%</color></b>) for <b>9s</b> <br>Ally Attack: <b><color=#009245>50%</color></b> (<b><color=#009200>60%</color></b>) for <b>9s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "Orn Giantsbane carries the blood of titans in human form. He bolsters the Health of Tanks under his command, granting army-wide elemental resistance. His Titan's Blood surges when he takes damage, boosting the damage and defense of nearby allies, especially Titans.",
        "Url": "assets/ChampionPortraits/championportrait_73-o_orn_1x.png?v=5",
        "Role": "titan",
        "Race": "hum",
        "Slots": ["slot.army.titan.tank"],
        "Level": 1
    },
    "Rexler": {
        "Name": "Rexler",
        "Rarity": "Epic",
        "Class": "Officer",
        "Troop": "Light Tank",
        "Passive1": "Inspiring Guardian (Doomfang)",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases defense vs Doomfang Orcs for all battalions in their Army (unlocks at rank 5)",
        "Active1": "Chilling Dervish",
        "ActiveTrigger": "Next Attack / Charge 6s",
        "ActiveDesc": "Rexler deals damage to his current target and nearby enemy battalions and applies the <b><i>Chill</i></b> status effect. <br><br>Charge: <b>6s</b> <br>Trigger: Next Attack <br>Cast On: Self <br>Radius: <b>100</b> <br>Effects: <b><color=#02C9DF>Chilled</color></b> <br>Damage: <b><color=#009245>200%</color></b> <br>Enemy Speed: <b><color=#EA3A37>-50%</color></b> for <b>7s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "Rexler directs Nightstalker Titans in battle, wreaking havoc wherever he goes. On his command, units in his battalion unleash a Chilling Dervish, damaging nearby targets and applying the Chill status effect.",
        "Url": "assets/ChampionPortraits/championportrait_51-o_rexlert3_1x.png?v=5",
        "Role": "titan",
        "Race": "titan",
        "Slots": ["slot.army.titan.und1.tank.light"],
        "Level": 1
    },
    "Rose": {
        "Name": "Rose",
        "Rarity": "Epic",
        "Class": "Officer",
        "Troop": "DPS",
        "Passive1": "Fire DPS Specialist",
        "Passive2": "Troop Skirmisher",
        "Passive3": "",
        "Passive1Info": "Increases Damage for Fire DPS Units (unlocks at rank 5)",
        "Passive2Info": "Increases Move Speed for all Tanks, DPS and Catapults in the Army (unlocks at rank 10)",
        "Active1": "Full Bloom",
        "ActiveTrigger": "Max Charge / Charge 3s",
        "ActiveDesc": "Unlock nearby troops full potential, increase the damage of nearby DPS Units and the defenses of nearby Tank Units. <br><br>Charge: <b>3s</b> <br>Trigger: Max Charge <br>Cast On: Self <br>Radius: <b>400</b> <br>Ally Defense: <b><color=#009245>67%</color></b> for <b>20s</b> <br>Ally Attack: <b><color=#009245>50%</color></b> for <b>20s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "An experienced battlefield commander, Rose coordinates allied forces in combat. Her ability, Full Bloom, inspires nearby allied battalions, boosting ranged unit damage and strengthening tank unit defenses.",
        "Url": "assets/ChampionPortraits/championportrait_62-o_rose_1x.png?v=5",
        "Role": "dps",
        "Race": "hum",
        "Slots": ["slot.army.hum.dps"],
        "Level": 1
    },
    "Scarlett": {
        "Name": "Scarlett",
        "Rarity": "Epic",
        "Class": "Officer",
        "Troop": "Tank Troops",
        "Passive1": "Tank Fire Defender",
        "Passive2": "Tank Master",
        "Passive3": "",
        "Passive1Info": "Increases Defense against Fire Damage for Tanks (unlocks at rank 5)",
        "Passive2Info": "Increases Health for all Tanks in the Army (unlocks at rank 10)",
        "Active1": "Taunt",
        "ActiveTrigger": "Next Attack / Charge 6s",
        "ActiveDesc": "Taunt nearby enemies, forcing them to attack this battalion while increasing defenses for a duration. <br><br>Charge: <b>6s</b> <br>Trigger: Next Attack <br>Cast On: Self <br>Radius: <b>200</b> <br>Battalion Defense: <b><color=#009245>233%</color></b> for <b>10s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "A master of blades, Scarlett grants Tank Units in her army enhanced defensive bonuses in battle. Her ability, Taunt, compels nearby enemies to focus their attacks on her battalion while further bolstering its defenses. As a Fiery Defender she will reduce the damage Fire Units do to her battalion.",
        "Url": "assets/ChampionPortraits/championportrait_57-o_maiden_1x.png?v=5",
        "Role": "tank",
        "Race": "hum",
        "Slots": ["slot.army.hum.tank.trp"],
        "Level": 1
    },
    "Soryn Wildmark": {
        "Name": "Soryn Wildmark",
        "Rarity": "Epic",
        "Class": "Officer",
        "Troop": "DPS",
        "Passive1": "Frost DPS Specialist",
        "Passive2": "Fire Slayer",
        "Passive3": "",
        "Passive1Info": "Increases Damage for Frost DPS Units (unlocks at rank 5)",
        "Passive2Info": "Increases Damage against Fire Units for all Units in the Army (unlocks at rank 10)",
        "Active1": "Rallying Barrage",
        "ActiveTrigger": "Next Attack / Charge 6s",
        "ActiveDesc": "Rally nearby allies to increase attack damage and deal damage to enemies around your current target. <br><br>Charge: <b>6s</b> <br>Trigger: Next Attack <br>Cast On: Self <br>Radius: <b>140</b> <br>Damage: <b><color=#009245>330%</color></b> <br>Ally Attack: <b><color=#009245>50%</color></b> for <b>10s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "An expert in ranged warfare, DPS Units in her command have more damage in battle. Her ability, Rallying Barrage, deals area damage to enemies while boosting nearby allied battalions' damage. As a Frost Slayer she deals additional damage to Frost Units.",
        "Url": "assets/ChampionPortraits/championportrait_64-o_sorynwildmark_1x.png?v=5",
        "Role": "dps",
        "Race": "hum",
        "Slots": ["slot.army.hum.dps"],
        "Level": 1
    },
    "Thorne Dawnstrider": {
        "Name": "Thorne Dawnstrider",
        "Rarity": "Epic",
        "Class": "Officer",
        "Troop": "Ranged, Arrows",
        "Passive1": "Inspiring Slayer (Night Thrall)",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases damage vs Night Thrall Undead for all battalions in their Army (unlocks at rank 5)",
        "Active1": "Charged Barrage",
        "ActiveTrigger": "Next Attack / Charge 10s (Attacking)",
        "ActiveDesc": "Thorne deals damage to his current target and applies the <b><i>Charged</i></b> status effect. <br><br>Charge: <b>10s</b> (Attacking) <br>Trigger: Next Attack <br>Cast On: Target <br>Effects: <b><color=#A165F2>Charged</color></b> <br>Damage: <b><color=#009245>200%</color></b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "Riding the mighty Dunerider Titan, Thorne is armed with arrows charged with Elven magic. His ability Charged Barrage deals lightning damage to his battalion’s target and applies the Charged status effect.",
        "Url": "assets/ChampionPortraits/championportrait_55-o_thorne_1x.png?v=5",
        "Role": "titan",
        "Race": "titan",
        "Slots": ["slot.army.titan.elf1.rng.arrow"],
        "Level": 1
    },
    "Thorvald Ironbolt": {
        "Name": "Thorvald Ironbolt",
        "Rarity": "Epic",
        "Class": "Officer",
        "Troop": "DPS",
        "Passive1": "Lightning DPS Specialist",
        "Passive2": "Light Tank Slayer",
        "Passive3": "",
        "Passive1Info": "Increases Damage for Lightning DPS Units (unlocks at rank 5)",
        "Passive2Info": "Increases DPS Damage against Light Tanks (unlocks at rank 10)",
        "Active1": "Stolen Fury",
        "ActiveTrigger": "Next Attack / Charge 6s",
        "ActiveDesc": "Turn the enemy's fury against them, granting increased attack damage to all nearby allies for a duration. <br><br>Charge: <b>6s</b> <br>Trigger: Next Attack <br>Cast On: Self <br>Radius: <b>200</b> <br>Ally Attack: <b><color=#009245>50%</color></b> for <b>10s</b> <br>Ally Speed: <b><color=#009245>50%</color></b> for <b>10s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "After his brother Ragnar cursed their people into Graveborn, Thorvald remains one of the last living Frostraiders in Ardendale. Thorvald channels the raw magic of the icy north to increase the damage of nearby allies with his ability Stolen Fury.",
        "Url": "assets/ChampionPortraits/championportrait_43-o_thorvald_1x.png?v=5",
        "Role": "dps",
        "Race": "hum",
        "Slots": ["slot.army.hum.dps"],
        "Level": 1
    },
    "Thrax Mortalis": {
        "Name": "Thrax Mortalis",
        "Rarity": "Epic",
        "Class": "Officer",
        "Troop": "DPS",
        "Passive1": "Frost DPS Specialist",
        "Passive2": "Heavy Tank Slayer",
        "Passive3": "",
        "Passive1Info": "Increases Damage for Frost DPS Units (unlocks at rank 5)",
        "Passive2Info": "Increases Damage against Heavy Tanks for all Units in the Army (unlocks at rank 10)",
        "Active1": "Howling Blast",
        "ActiveTrigger": "Max Charge / Charge 6s (Attacking)",
        "ActiveDesc": "Howling winds blast enemies in a cone in front of you dealing damage. <br><br><i>Deals increased damage to Fire Units.</i> <br><br>Charge: <b>6s</b> (Attacking) <br>Trigger: Max Charge <br>Cast On: Self <br>Radius: <b>270</b> <br>Arc: <b>60</b> <br>Effects: <b><color=#02C9DF>Chilled</color></b> <br>Damage: <b><color=#009245>330%</color></b> <br>Enemy Attack: <b><color=#EA3A37>-40%</color></b> for <b>10s</b> <br>Enemy Speed: <b><color=#EA3A37>-60%</color></b> for <b>10s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "An undead engineer, Thrax Mortalis grants DPS Units in his battalion more damage and effectiveness against Heavy Tanks. His ability, Howling Blast, unleashes a freezing assault that damages enemies in its path while weakening their attacks and applying Chill status effect.",
        "Url": "assets/ChampionPortraits/championportrait_65-e_thraxmortalis_1x.png?v=5",
        "Role": "dps",
        "Race": "und",
        "Slots": ["slot.army.hum.dps"],
        "Level": 1
    },
    "Thyra Frostbane": {
        "Name": "Thyra Frostbane",
        "Rarity": "Epic",
        "Class": "Officer",
        "Troop": "Tank",
        "Passive1": "Tank Frost Defender",
        "Passive2": "Tank Boulder Defender",
        "Passive3": "",
        "Passive1Info": "Increases Defense against Frost Damage for Tanks (unlocks at rank 5)",
        "Passive2Info": "Increases Defense against Boulder Damage for Tanks (unlocks at rank 10)",
        "Active1": "Raging Strike",
        "ActiveTrigger": "Next Attack / Charge 6s (Attacking)",
        "ActiveDesc": "Channel your rage to increase the attack damage of your battalion and strike the enemy with a powerful blow. <br><br>Charge: <b>6s</b> (Attacking) <br>Trigger: Next Attack <br>Cast On: Self <br>Damage: <b><color=#009245>500%</color></b> <br>Battalion Attack: <b><color=#009245>50%</color></b> for <b>10s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "Often called the \"Raging Valkyrie\" by other Frostraiders, Thyra is a terror to behold on the battlefield. Her ability Raging Strike will deal damage and increase the damage output of Units in her battalion. As a Frozen Defender she mitigates damage from Frost Units.",
        "Url": "assets/ChampionPortraits/championportrait_56-o_thyra_1x.png?v=5",
        "Role": "tank",
        "Race": "hum",
        "Slots": ["slot.army.hum.tank"],
        "Level": 1
    },
    "Uzkhal Direhide": {
        "Name": "Uzkhal Direhide",
        "Rarity": "Mythical",
        "Class": "Officer",
        "Troop": "Cavalry",
        "Passive1": "Lightning Defender",
        "Passive2": "Cavalry Arrow Defender",
        "Passive3": "Cavalry Master",
        "Passive1Info": "Increases Defense against Lightning Damage for all Units in the Army (unlocks at rank 5)",
        "Passive2Info": "Increases Defense against Arrow Damage for Cavalry in the Army (unlocks at rank 10)",
        "Passive3Info": "Increases Health for Cavalry (unlocks at rank 15)",
        "Active1": "Searing Stampede",
        "ActiveTrigger": "Max Charge / Charge 6s",
        "ActiveDesc": "Empowers nearby friendly battalions with increased movement speed, while dealing damage over time and setting enemies ablaze with <b></i>Burning</i></b>. <br><br><i>Deals reduced damage to Buildings.</i> <br><br>Charge: <b>6s</b> <br>Trigger: Max Charge <br>Cast On: Self <br>Radius: <b>160</b> <br>Damage: <b><color=#009245>600%</color></b> over <b>10s</b> <br>Ally Speed: <b><color=#009245>75%</color></b> for <b>10s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "Uzkhal Direhide leads his warband from atop a snarling warwolf, his thick hide turning aside blade and arrow alike. His Cavalries gain bonus health and defense. His Searing Stampede grants his battalion increased speed and applies Burning to surrounding enemies.",
        "Url": "assets/ChampionPortraits/championportrait_74-o_uzkhal_1x.png?v=5",
        "Role": "tank",
        "Race": "orc",
        "Slots": ["slot.army.hum.cav"],
        "Level": 1
    },
    "Valdora": {
        "Name": "Valdora",
        "Rarity": "Epic",
        "Class": "Officer",
        "Troop": "Ranged, Boulders",
        "Passive1": "Inspiring Slayer (Doomfang)",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases damage vs Doomfang Orcs for all battalions in their Army (unlocks at rank 5)",
        "Active1": "Chilling Volley",
        "ActiveTrigger": "Next Attack / Charge 8s",
        "ActiveDesc": "Valdora deals damage to her current target and nearby enemy battalions and applies the <b><i>Chill</i></b> status effect. <br><br>Charge: <b>8s</b> <br>Trigger: Next Attack <br>Cast On: Target <br>Radius: <b>100</b> <br>Effects: <b><color=#02C9DF>Chilled</color></b> <br>Damage: <b><color=#009245>200%</color></b> <br>Enemy Speed: <b><color=#EA3A37>-50%</color></b> for <b>7s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "Valdora Ragefrost commands the Graveborn's Frost Giants into battle with steady nerves only the undead can possess. On her command units in her battalion will unleash a Chilling Volley damaging battalions near her target and applies the Chill status effect.",
        "Url": "assets/ChampionPortraits/championportrait_50-o_valdorat3_1x.png?v=5",
        "Role": "titan",
        "Race": "titan",
        "Slots": ["slot.army.titan.und1.rng.bldr"],
        "Level": 1
    },
    "Vanessira Moongrave": {
        "Name": "Vanessira Moongrave",
        "Rarity": "Epic",
        "Class": "Officer",
        "Troop": "DPS",
        "Passive1": "Fire DPS Specialist",
        "Passive2": "Medium Tank Slayer",
        "Passive3": "",
        "Passive1Info": "Increases Damage for Fire DPS Units (unlocks at rank 5)",
        "Passive2Info": "Increases Damage against Medium Tanks for all Units in the Army (unlocks at rank 10)",
        "Active1": "Electromagnetic Flux",
        "ActiveTrigger": "Next Attack / Charge 6s (Attacking)",
        "ActiveDesc": "Magnetize the enemy dealing damage and lowering their defenses, this also attracts nearby allies to attack. <br><br>Charge: <b>6s</b> (Attacking) <br>Trigger: Next Attack <br>Cast On: Self <br>Radius: <b>100</b> <br>Damage: <b><color=#009245>500%</color></b> <br>Enemy Defense: <b><color=#EA3A37>-67%</color></b> for <b>10s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "Vanessira Moongrave leads an elite battalion of DPS Units trained to ambush enemy targets on command. Electromagnetic Flux redirects incoming attacks to a single target while also reducing their defenses.",
        "Url": "assets/ChampionPortraits/championportrait_59-o_vanessiramoongrave_1x.png?v=5",
        "Role": "dps",
        "Race": "elf",
        "Slots": ["slot.army.hum.dps"],
        "Level": 1
    },
    "Wystan": {
        "Name": "Wystan",
        "Rarity": "Rare",
        "Class": "Officer",
        "Troop": "all",
        "Passive1": "Tank Slayer",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases Damage against Tanks for garrisoned units (unlocks at rank 5)",
        "Active1": "Binding Strike",
        "ActiveTrigger": "Next Attack / Charge 9s",
        "ActiveDesc": "A tactical strike that deals damage and stuns the target. <br><br>Charge: <b>9s</b> <br>Trigger: Next Attack <br>Cast On: Target <br>Damage: <b><color=#009245>200%</color></b> <br>Stun Duration: <b>2s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "A cunning jailer, Wystan grants Units under his command more damage and health. His ability Binding Strike hits with a trick attack that deals bonus damage and stuns his target.",
        "Url": "assets/ChampionPortraits/championportrait_77-g_wystan_1x.png?v=5",
        "Role": "garrison",
        "Race": "hum",
        "Slots": [],
        "Level": 1
    },
    "Ysolde": {
        "Name": "Ysolde",
        "Rarity": "Mythical",
        "Class": "Officer",
        "Troop": "Garrison",
        "Passive1": "Heavy Tank Slayer",
        "Passive2": "Garrison Marksman",
        "Passive3": "",
        "Passive1Info": "Increases Damage against Heavy Tanks for garrisoned units (unlocks at rank 5)",
        "Passive2Info": "Increases Range for all units in this Champion's garrison. (unlocks at rank 15)",
        "Active1": "Winter's Call",
        "ActiveTrigger": "Max Charge / Charge 6s",
        "ActiveDesc": "Empowers nearby garrison units, increase their damage. Provides extra bonus against Fire units. <br><br>Charge: <b>6s</b> <br>Trigger: Max Charge <br>Cast On: Self <br>Radius: <b>220</b> <br>Ally Attack: <b><color=#009245>50%</color></b> for <b>9s</b> <br>Ally Damage vs Fire: <b><color=#009245>100%</color></b> for <b>9s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "Ysolde, a banshee archer, enhances her Garrison units. Her ability Winter's Call empowers nearby Garrisons to deal more damage, and Frostbolt chills the enemies she hits.",
        "Url": "assets/ChampionPortraits/championportrait_79-g_ysolde_1x.png?v=5",
        "Role": "garrison",
        "Race": "und",
        "Slots": [],
        "Level": 1
    },
    "Zar'Ghul": {
        "Name": "Zar'Ghul",
        "Rarity": "Epic",
        "Class": "Officer",
        "Troop": "Heavy Tank",
        "Passive1": "Inspiring Guardian (Blood Dune Pact)",
        "Passive2": "",
        "Passive3": "",
        "Passive1Info": "Increases defense vs Blood Dune Pact Elves for ALL battalions in the army (unlocks at rank 5)",
        "Active1": "Burning Shield",
        "ActiveTrigger": "Damage Taken / Charge 9s",
        "ActiveDesc": "Zar'Ghul increases the defense of all friendly units. <br><br>Charge: <b>9s</b> <br>Trigger: Damage Taken <br>Cast On: Self <br>Radius: <b>160</b> <br>Ally Defense: <b><color=#009245>43%</color></b> for <b>9s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "Zar'Ghul leads Orc Titan Tank forces with ruthless precision. When engaged in combat, he commands his Heavy Tanks to unleash Burning Wrath, creating a fiery zone that applies the Burning status effect to all enemies caught within its radius.",
        "Url": "assets/ChampionPortraits/championportrait_58-o_zar'ghult3_1x.png?v=5",
        "Role": "titan",
        "Race": "titan",
        "Slots": ["slot.army.titan.orc1.tank.heavy"],
        "Level": 1
    },
    "Zulra Dreadquiver": {
        "Name": "Zulra Dreadquiver",
        "Rarity": "Mythical",
        "Class": "Officer",
        "Troop": "Crossbowmen",
        "Passive1": "Fire DPS Specialist",
        "Passive2": "Crossbowmen Specialist",
        "Passive3": "Medium Tank Slayer",
        "Passive1Info": "Increases Damage for Fire DPS Units (unlocks at rank 5)",
        "Passive2Info": "Increases Damage for Crossbowmen (unlocks at rank 10)",
        "Passive3Info": "Increases Damage against Medium Tanks for all Units in the Army (unlocks at rank 15)",
        "Active1": "Terror Flame",
        "ActiveTrigger": "Next Attack / Charge 4s",
        "ActiveDesc": "Shoots a spread of flaming bolts at the target and nearby enemies, applying <b><i>Burning</i></b> and dealing damage over time to them. <br><br><i>If affected enemies are already burned, it also reduces their damage.</i> <br><br>Charge: <b>4s</b> <br>Trigger: Next Attack <br>Cast On: Target <br>Radius: <b>150</b> <br>Effects: <b><color=#E85E0D>Burning</color></b> <br>Damage: <b><color=#009245>600%</color></b> over <b>10s</b> <br>Enemy Attack: <b><color=#EA3A37>-50%</color></b> for <b>10s</b>",
        "Special": "",
        "Rating": "",
        "Reason": "",
        "About": "Zulra Dreadquiver commands the backline with ruthless precision, her incendiary bolts lighting up the battlefield. Crossbowmen in her army gain bonus damage. Her Terror Flame shoots at target enemies, applying Burning to break their resolve.",
        "Url": "assets/ChampionPortraits/championportrait_75-o_zulra_1x.png?v=5",
        "Role": "dps",
        "Race": "orc",
        "Slots": ["slot.army.hum.xbw"],
        "Level": 1
    }
}

var wikiBanners = [
    "Horn Banner,Common",
    "Beak Banner,Common",
    "Hammerhead Banner,Common",
    "Fang Banner,Common",
    "Skull Banner,Common",
    "Fist Banner,Common",
    "Mud Banner,Common",
    "Sand Banner,Uncommon",
    "Ice Banner,Uncommon",
    "Obsidian Banner,Uncommon",
    "Noble Lion,Uncommon",
    "Regal Gryphon,Uncommon",
    "Iron Hammer,Uncommon",
    "Growling Wolf,Uncommon",
    "Shrieking Hawk,Uncommon",
    "Thundering Boar,Uncommon",
    "Mud Fist Banner,Rare",
    "Sand Fist Banner,Rare",
    "Ice Fist Banner,Rare",
    "Obsidian Fist Banner,Rare",
    "Mud Skull Banner,Rare",
    "Sand Skull Banner,Rare",
    "Ice Skull Banner,Rare",
    "Obsidian Skull Banner,Rare",
    "Obsidian Lion Banner,Epic",
    "Ice Lion Banner,Epic",
    "Mud Lion Banner,Epic",
    "Sand Lion Banner,Epic",
    "Obsidian Gryphon Banner,Epic",
    "Ice Gryphon Banner,Epic",
    "Mud Gryphon Banner,Epic",
    "Sand Gryphon Banner,Epic",
    "Obsidian Hammer Banner,Epic",
    "Ice Hammer Banner,Epic",
    "Mud Hammer Banner,Epic",
    "Sand Hammer Banner,Epic",
    "Obsidian Wolf Banner,Epic",
    "Ice Wolf Banner,Epic",
    "Mud Wolf Banner,Epic",
    "Sand Wolf Banner,Epic",
    "Obsidian Hawk Banner,Epic",
    "Ice Hawk Banner,Epic",
    "Mud Hawk Banner,Epic",
    "Sand Hawk Banner,Epic",
    "Obsidian Boar Banner,Epic",
    "Ice Boar Banner,Epic",
    "Mud Boar Banner,Epic",
    "Sand Boar Banner,Epic"
];
var Banners = {
    "Fist Banner": {
        "Type": "Fist Banner",
        "Tier": "Common",
        "Id": "aeq.ban.hum.t01",
        "Group": "Army",
        "Desc": "This banner increases the damage of all units in your army versus humans."
    },
    "Skull Banner": {
        "Type": "Skull Banner",
        "Tier": "Common",
        "Id": "aeq.ban.orc.t01",
        "Group": "Army",
        "Desc": "This banner increases the damage of all units in your army versus orcs."
    },
    "Horn Banner": {
        "Type": "Horn Banner",
        "Tier": "Common",
        "Id": "aeq.ban.t01.cre",
        "Group": "Army",
        "Desc": "This banner increases the speed of all units in your army."
    },
    "Mud Banner": {
        "Type": "Mud Banner",
        "Tier": "Common",
        "Id": "aeq.ban.t01.gras",
        "Group": "Army",
        "Desc": "This banner increases the speed of all units in your army in grass and arid biomes"
    },
    "Fang Banner": {
        "Type": "Fang Banner",
        "Tier": "Common",
        "Id": "aeq.ban.t01.inf",
        "Group": "Army",
        "Desc": "This banner increases the damage of all units in your army."
    },
    "Hammerhead Banner": {
        "Type": "Hammerhead Banner",
        "Tier": "Common",
        "Id": "aeq.ban.t01.mac",
        "Group": "Army",
        "Desc": "This banner increases the damage of all units in your army versus walls, gates and keeps."
    },
    "Beak Banner": {
        "Type": "Beak Banner",
        "Tier": "Common",
        "Id": "aeq.ban.t01.mnt",
        "Group": "Army",
        "Desc": "This banner increases the health of all units in your army."
    },
    "Noble Lion": {
        "Type": "Noble Lion",
        "Tier": "Uncommon",
        "Id": "aeq.ban.hum.t02.inf",
        "Group": "Army",
        "Desc": "This banner increases the damage of all units in your army versus humans. It also increases the damage of all units in your army."
    },
    "Iron Hammer": {
        "Type": "Iron Hammer",
        "Tier": "Uncommon",
        "Id": "aeq.ban.hum.t02.mac",
        "Group": "Army",
        "Desc": "This banner increases the damage of all units in your army versus humans. It also increases the health of all units in your army."
    },
    "Regal Gryphon": {
        "Type": "Regal Gryphon",
        "Tier": "Uncommon",
        "Id": "aeq.ban.hum.t02.mnt",
        "Group": "Army",
        "Desc": "This banner increases the damage of all units in your army versus humans. It also increases the speed of all units in your army."
    },
    "Thundering Boar": {
        "Type": "Thundering Boar",
        "Tier": "Uncommon",
        "Id": "aeq.ban.orc.t02.cre",
        "Group": "Army",
        "Desc": "This banner increases the damage of all units in your army versus orcs. It also increases the health of all units in your army."
    },
    "Growling Wolf": {
        "Type": "Growling Wolf",
        "Tier": "Uncommon",
        "Id": "aeq.ban.orc.t02.inf",
        "Group": "Army",
        "Desc": "This banner increases the damage of all units in your army versus orcs. It also increases the damage of all units in your army."
    },
    "Shrieking Hawk": {
        "Type": "Shrieking Hawk",
        "Tier": "Uncommon",
        "Id": "aeq.ban.orc.t02.mnt",
        "Group": "Army",
        "Desc": "This banner increases the damage of all units in your army versus orcs. It also increases the speed of all units in your army."
    },
    "Obsidian Banner": {
        "Type": "Obsidian Banner",
        "Tier": "Uncommon",
        "Id": "aeq.ban.t02.lava",
        "Group": "Army",
        "Desc": "This banner increases the damage of all units in your army. It also increases the speed of your units in volcanic biomes."
    },
    "Sand Banner": {
        "Type": "Sand Banner",
        "Tier": "Uncommon",
        "Id": "aeq.ban.t02.sand",
        "Group": "Army",
        "Desc": "This banner increases the damage of all units in your army. It also increases the speed of your units in coastal biomes."
    },
    "Ice Banner": {
        "Type": "Ice Banner",
        "Tier": "Uncommon",
        "Id": "aeq.ban.t02.snow",
        "Group": "Army",
        "Desc": "This banner increases the damage of all units in your army. It also increases the speed of your units in tundra and frigid biomes."
    },
    "Noble Fist Banner": {
        "Type": "Noble Fist Banner",
        "Tier": "Rare",
        "Id": "aeq.ban.hum.t03.gras",
        "Group": "Army",
        "Desc": "This banner increases the damage of all units in your army versus humans. It also increases the damage of all units in your army versus light tanks and grants units in your army bonus defense versus boulder damage."
    },
    "Regent's War Banner": {
        "Type": "Regent's War Banner",
        "Tier": "Rare",
        "Id": "aeq.ban.hum.t03.kvk.gen1s2",
        "Group": "Army",
        "Desc": "Increases damage, health, and combat speed by 13% to 30%. Upgrade to Epic at Lvl 12."
    },
    "Warlord's Conquest Banner": {
        "Type": "Warlord's Conquest Banner",
        "Tier": "Rare",
        "Id": "aeq.ban.hum.t03.kvk.gen2s4",
        "Group": "Army",
        "Desc": "Increases damage, health, and combat speed of all units between 19% and 34%. Increases PVP Offense and PVP Defense. Upgrade to Epic at Lvl 12."
    },
    "Hammer Fist Banner": {
        "Type": "Hammer Fist Banner",
        "Tier": "Rare",
        "Id": "aeq.ban.hum.t03.lava",
        "Group": "Army",
        "Desc": "This banner increases the health of all units in your army. It also increases the damage of all units in your army versus humans and increases the damage of all units in your army versus walls, gates and keeps."
    },
    "Regal Fist Banner": {
        "Type": "Regal Fist Banner",
        "Tier": "Rare",
        "Id": "aeq.ban.hum.t03.sand",
        "Group": "Army",
        "Desc": "This banner increases the damage of all units in your army versus humans. It also increases the damage of all units in your army versus medium tanks and grants units in your army bonus defense versus arrow damage."
    },
    "Iron Fist Banner": {
        "Type": "Iron Fist Banner",
        "Tier": "Rare",
        "Id": "aeq.ban.hum.t03.snow",
        "Group": "Army",
        "Desc": "This banner increases the damage of all units in your army versus humans. It also increases the damage of all units in your army versus heavy tanks and grants units in your army bonus defense versus bolt damage."
    },
    "Mud Skull Banner": {
        "Type": "Mud Skull Banner",
        "Tier": "Rare",
        "Id": "aeq.ban.orc.t03.gras",
        "Group": "Army",
        "Desc": "This banner increases the damage of all units in your army versus orcs. It also increases the damage of all units in your army versus light tanks and grants units in your army bonus defense versus boulder damage."
    },
    "Obsidian Skull Banner": {
        "Type": "Obsidian Skull Banner",
        "Tier": "Rare",
        "Id": "aeq.ban.orc.t03.lava",
        "Group": "Army",
        "Desc": "This banner increases the health of all units in your army. It also increases the damage of all units in your army versus orcs and increases the damage of all units in your army versus walls, gates and keeps."
    },
    "Sand Skull Banner": {
        "Type": "Sand Skull Banner",
        "Tier": "Rare",
        "Id": "aeq.ban.orc.t03.sand",
        "Group": "Army",
        "Desc": "This banner increases the damage of all units in your army versus orcs. It also increases the damage of all units in your army versus medium tanks and grants units in your army bonus defense versus arrow damage."
    },
    "Ice Skull Banner": {
        "Type": "Ice Skull Banner",
        "Tier": "Rare",
        "Id": "aeq.ban.orc.t03.snow",
        "Group": "Army",
        "Desc": "This banner increases the damage of all units in your army versus orcs. It also increases the damage of all units in your army versus heavy tanks and grants units in your army bonus defense versus bolt damage."
    },
    "Manslayer's Banner": {
        "Type": "Manslayer's Banner",
        "Tier": "Rare",
        "Id": "aeq.ban.orc.t03.xbwm.gras",
        "Group": "Army",
        "Desc": "This banner increases the damage of all units in your army versus humans. It also increases the damage of Crossbowmen in your army, and increases your armies defense against boulder damage."
    },
    "Rare Blood Dune Banner": {
        "Type": "Rare Blood Dune Banner",
        "Tier": "Rare",
        "Id": "aeq.ban.titan.orc1.sf3.a",
        "Group": "Army",
        "Desc": "This rare banner increases damage vs Blood Dune Elves for all units in your army."
    },
    "Mud Chalice Banner": {
        "Type": "Mud Chalice Banner",
        "Tier": "Rare",
        "Id": "aeq.ban.und.t03.rps.lb.gras",
        "Group": "Army",
        "Desc": "This banner increases the damage of all units in your army versus the undead."
    },
    "Emberflame Banner": {
        "Type": "Emberflame Banner",
        "Tier": "Epic",
        "Id": "aeq.ban.hum.t04.fire",
        "Group": "Army",
        "Desc": "This banner increases the speed of all units in your army. It also increases the damage of all units in your army versus heavy tanks, and grant bonus defense against Bolt and Fire damage."
    },
    "Mud Lion Banner": {
        "Type": "Mud Lion Banner",
        "Tier": "Epic",
        "Id": "aeq.ban.hum.t04.inf.gras",
        "Group": "Army",
        "Desc": "This banner increases the speed of all units in your army in grassy and arid biomes. It also increases the damage of all units in your army versus light tanks, and increases defense to boulder damage. It also increases the damage of all units in your army versus humans."
    },
    "Obsidian Lion Banner": {
        "Type": "Obsidian Lion Banner",
        "Tier": "Epic",
        "Id": "aeq.ban.hum.t04.inf.lava",
        "Group": "Army",
        "Desc": "This banner increases the speed of all units in your army in volcanic biomes. It also increases the damage of all units in your army versus light tanks, and increases defense to boulder damage. It also increases the damage of all units in your army versus humans."
    },
    "Sand Lion Banner": {
        "Type": "Sand Lion Banner",
        "Tier": "Epic",
        "Id": "aeq.ban.hum.t04.inf.sand",
        "Group": "Army",
        "Desc": "This banner increases the speed of all units in your army in coastal biomes. It also increases the damage of all units in your army versus light tanks, and increases defense to boulder damage. It also increases the damage of all units in your army versus humans."
    },
    "Ice Lion Banner": {
        "Type": "Ice Lion Banner",
        "Tier": "Epic",
        "Id": "aeq.ban.hum.t04.inf.snow",
        "Group": "Army",
        "Desc": "This banner increases the speed of all units in your army in tundra and frigid biomes. It also increases the damage of all units in your army versus light tanks, and increases defense to boulder damage. It also increases the damage of all units in your army versus humans."
    },
    "Monarch's War Banner": {
        "Type": "Monarch's War Banner",
        "Tier": "Epic",
        "Id": "aeq.ban.hum.t04.kvk.gen1s2",
        "Group": "Army",
        "Desc": "This banner increases the damage, health, and combat speed of all your units by 30-46%."
    },
    "Overlord's Conquest Banner": {
        "Type": "Overlord's Conquest Banner",
        "Tier": "Epic",
        "Id": "aeq.ban.hum.t04.kvk.gen2s4",
        "Group": "Army",
        "Desc": "Increases damage, health, and combat speed of all units between 34% and 54%. Increases PVP Offense and PVP Defense."
    },
    "Mud Hammer Banner": {
        "Type": "Mud Hammer Banner",
        "Tier": "Epic",
        "Id": "aeq.ban.hum.t04.mac.gras",
        "Group": "Army",
        "Desc": "This banner increases the speed of all units in your army in grassy and arid biomes. It also increases the damage of all units in your army versus heavy tanks, and increases defense to bolt damage. It also increases the damage of all units in your army versus humans."
    },
    "Obsidian Hammer Banner": {
        "Type": "Obsidian Hammer Banner",
        "Tier": "Epic",
        "Id": "aeq.ban.hum.t04.mac.lava",
        "Group": "Army",
        "Desc": "This banner increases the speed of all units in your army in volcanic biomes. It also increases the damage of all units in your army versus heavy tanks, and increases defense to bolt damage. It also increases the damage of all units in your army versus humans."
    },
    "Sand Hammer Banner": {
        "Type": "Sand Hammer Banner",
        "Tier": "Epic",
        "Id": "aeq.ban.hum.t04.mac.sand",
        "Group": "Army",
        "Desc": "This banner increases the speed of all units in your army in coastal biomes. It also increases the damage of all units in your army versus heavy tanks, and increases defense to bolt damage. It also increases the damage of all units in your army versus humans."
    },
    "Ice Hammer Banner": {
        "Type": "Ice Hammer Banner",
        "Tier": "Epic",
        "Id": "aeq.ban.hum.t04.mac.snow",
        "Group": "Army",
        "Desc": "This banner increases the speed of all units in your army in tundra and frigid biomes. It also increases the damage of all units in your army versus heavy tanks, and increases defense to bolt damage. It also increases the damage of all units in your army versus humans."
    },
    "Mud Gryphon Banner": {
        "Type": "Mud Gryphon Banner",
        "Tier": "Epic",
        "Id": "aeq.ban.hum.t04.mnt.gras",
        "Group": "Army",
        "Desc": "This banner increases the speed of all units in your army in grassy and arid biomes. It also increases the damage of all units in your army versus medium tanks, and increases defense to arrow damage. It also increases the damage of all units in your army versus humans."
    },
    "Obsidian Gryphon Banner": {
        "Type": "Obsidian Gryphon Banner",
        "Tier": "Epic",
        "Id": "aeq.ban.hum.t04.mnt.lava",
        "Group": "Army",
        "Desc": "This banner increases the speed of all units in your army in volcanic biomes. It also increases the damage of all units in your army versus medium tanks, and increases defense to arrow damage. It also increases the damage of all units in your army versus humans."
    },
    "Sand Gryphon Banner": {
        "Type": "Sand Gryphon Banner",
        "Tier": "Epic",
        "Id": "aeq.ban.hum.t04.mnt.sand",
        "Group": "Army",
        "Desc": "This banner increases the speed of all units in your army in coastal biomes. It also increases the damage of all units in your army versus medium tanks, and increases defense to arrow damage. It also increases the damage of all units in your army versus humans."
    },
    "Ice Gryphon Banner": {
        "Type": "Ice Gryphon Banner",
        "Tier": "Epic",
        "Id": "aeq.ban.hum.t04.mnt.snow",
        "Group": "Army",
        "Desc": "This banner increases the speed of all units in your army in tundra and frigid biomes. It also increases the damage of all units in your army versus medium tanks, and increases defense to arrow damage. It also increases the damage of all units in your army versus humans."
    },
    "Steel Fist Banner": {
        "Type": "Steel Fist Banner",
        "Tier": "Epic",
        "Id": "aeq.ban.hum.t04.struct",
        "Group": "Army",
        "Desc": "This banner increases the health and speed of all units in your army. It also increases the damage of all units in your army versus humans and increases the damage of all units in your army versus walls, gates and keeps."
    },
    "Mud Boar Banner": {
        "Type": "Mud Boar Banner",
        "Tier": "Epic",
        "Id": "aeq.ban.orc.t04.cre.gras",
        "Group": "Army",
        "Desc": "This banner increases the speed of all units in your army in grassy and arid biomes. It also increases the damage of all units in your army versus heavy tanks, and increases defense to bolt damage. It also increases the damage of all units in your army versus orcs."
    },
    "Obsidian Boar Banner": {
        "Type": "Obsidian Boar Banner",
        "Tier": "Epic",
        "Id": "aeq.ban.orc.t04.cre.lava",
        "Group": "Army",
        "Desc": "This banner increases the speed of all units in your army in volcanic biomes. It also increases the damage of all units in your army versus heavy tanks, and increases defense to bolt damage. It also increases the damage of all units in your army versus orcs."
    },
    "Sand Boar Banner": {
        "Type": "Sand Boar Banner",
        "Tier": "Epic",
        "Id": "aeq.ban.orc.t04.cre.sand",
        "Group": "Army",
        "Desc": "This banner increases the speed of all units in your army in coastal biomes. It also increases the damage of all units in your army versus heavy tanks, and increases defense to bolt damage. It also increases the damage of all units in your army versus orcs."
    },
    "Ice Boar Banner": {
        "Type": "Ice Boar Banner",
        "Tier": "Epic",
        "Id": "aeq.ban.orc.t04.cre.snow",
        "Group": "Army",
        "Desc": "This banner increases the speed of all units in your army in tundra and frigid biomes. It also increases the damage of all units in your army versus heavy tanks, and increases defense to bolt damage. It also increases the damage of all units in your army versus orcs."
    },
    "Mud Wolf Banner": {
        "Type": "Mud Wolf Banner",
        "Tier": "Epic",
        "Id": "aeq.ban.orc.t04.inf.gras",
        "Group": "Army",
        "Desc": "This banner increases the speed of all units in your army in grassy and arid biomes. It also increases the damage of all units in your army versus light tanks, and increases defense to boulder damage. It also increases the damage of all units in your army versus orcs."
    },
    "Obsidian Wolf Banner": {
        "Type": "Obsidian Wolf Banner",
        "Tier": "Epic",
        "Id": "aeq.ban.orc.t04.inf.lava",
        "Group": "Army",
        "Desc": "This banner increases the speed of all units in your army in volcanic biomes. It also increases the damage of all units in your army versus light tanks, and increases defense to boulder damage. It also increases the damage of all units in your army versus orcs."
    },
    "Sand Wolf Banner": {
        "Type": "Sand Wolf Banner",
        "Tier": "Epic",
        "Id": "aeq.ban.orc.t04.inf.sand",
        "Group": "Army",
        "Desc": "This banner increases the speed of all units in your army in coastal biomes. It also increases the damage of all units in your army versus light tanks, and increases defense to boulder damage. It also increases the damage of all units in your army versus orcs."
    },
    "Ice Wolf Banner": {
        "Type": "Ice Wolf Banner",
        "Tier": "Epic",
        "Id": "aeq.ban.orc.t04.inf.snow",
        "Group": "Army",
        "Desc": "This banner increases the speed of all units in your army in tundra and frigid biomes. It also increases the damage of all units in your army versus light tanks, and increases defense to boulder damage. It also increases the damage of all units in your army versus orcs."
    },
    "Mud Hawk Banner": {
        "Type": "Mud Hawk Banner",
        "Tier": "Epic",
        "Id": "aeq.ban.orc.t04.mnt.gras",
        "Group": "Army",
        "Desc": "This banner increases the speed of all units in your army in grassy and arid biomes. It also increases the damage of all units in your army versus medium tanks, and increases defense to arrow damage. It also increases the damage of all units in your army versus orcs."
    },
    "Obsidian Hawk Banner": {
        "Type": "Obsidian Hawk Banner",
        "Tier": "Epic",
        "Id": "aeq.ban.orc.t04.mnt.lava",
        "Group": "Army",
        "Desc": "This banner increases the speed of all units in your army in volcanic biomes. It also increases the damage of all units in your army versus medium tanks, and increases defense to arrow damage. It also increases the damage of all units in your army versus orcs."
    },
    "Sand Hawk Banner": {
        "Type": "Sand Hawk Banner",
        "Tier": "Epic",
        "Id": "aeq.ban.orc.t04.mnt.sand",
        "Group": "Army",
        "Desc": "This banner increases the speed of all units in your army in coastal biomes. It also increases the damage of all units in your army versus medium tanks, and increases defense to arrow damage. It also increases the damage of all units in your army versus orcs."
    },
    "Ice Hawk Banner": {
        "Type": "Ice Hawk Banner",
        "Tier": "Epic",
        "Id": "aeq.ban.orc.t04.mnt.snow",
        "Group": "Army",
        "Desc": "This banner increases the speed of all units in your army in tundra and frigid biomes. It also increases the damage of all units in your army versus medium tanks, and increases defense to arrow damage. It also increases the damage of all units in your army versus orcs."
    },
    "Night Thrall Banner": {
        "Type": "Night Thrall Banner",
        "Tier": "Epic",
        "Id": "aeq.ban.titan.elf1.sf2",
        "Group": "Army",
        "Desc": "This banner increases damage vs Night Thrall Undead for all units in your army."
    },
    "Epic Blood Dune Banner": {
        "Type": "Epic Blood Dune Banner",
        "Tier": "Epic",
        "Id": "aeq.ban.titan.orc1.sf3.b",
        "Group": "Army",
        "Desc": "This epic banner increases damage vs Blood Dune Elves for all units in your army."
    },
    "Doomfang Banner": {
        "Type": "Doomfang Banner",
        "Tier": "Epic",
        "Id": "aeq.ban.titan.und1",
        "Group": "Army",
        "Desc": "This banner increases damage vs Doomfang Orcs for all units in your army."
    },
    "Winterstorm Banner": {
        "Type": "Winterstorm Banner",
        "Tier": "Epic",
        "Id": "aeq.ban.und.t04.bp31",
        "Group": "Army",
        "Desc": "This banner increases the damage of all units in your army versus Frost units, and defense against boulder damage. It also increases the damage of Lightning units and speed of all units in your army."
    },
    "Mud Ghost Banner": {
        "Type": "Mud Ghost Banner",
        "Tier": "Epic",
        "Id": "aeq.ban.und.t04.rps.lb.gras",
        "Group": "Army",
        "Desc": "This banner increases the damage of all units in your army versus the undead."
    },
    "Winterguard Banner": {
        "Type": "Winterguard Banner",
        "Tier": "Epic",
        "Id": "aeq.ban.und.t04.xmas25",
        "Group": "Army",
        "Desc": "This banner increases the defense of all units in your army against DPS units, and damage to Light Tanks. It also increases the health of Lightning units and speed of all units in your army."
    },
    "Collier's Gem Banner": {
        "Type": "Collier's Gem Banner",
        "Tier": "Uncommon",
        "Id": "aeq.ban.min.t02.gem",
        "Group": "Mining",
        "Desc": "This banner increases the rate at which you mine gem ores. Upgrade: Prospector's Banner"
    },
    "Collier's Metal Banner": {
        "Type": "Collier's Metal Banner",
        "Tier": "Uncommon",
        "Id": "aeq.ban.min.t02.met",
        "Group": "Mining",
        "Desc": "This banner increases the rate at which you mine metal ores. Upgrade: Prospector's Banner"
    },
    "Collier's Mineral Banner": {
        "Type": "Collier's Mineral Banner",
        "Tier": "Uncommon",
        "Id": "aeq.ban.min.t02.min",
        "Group": "Mining",
        "Desc": "This banner increases the rate at which you mine mineral ores. Upgrade: Prospector's Banner"
    },
    "Collier's Treasure Banner": {
        "Type": "Collier's Treasure Banner",
        "Tier": "Uncommon",
        "Id": "aeq.ban.min.t02.spe",
        "Group": "Mining",
        "Desc": "This banner increases the rate at which you mine treasure hoards. Upgrade: Prospector's Banner"
    },
    "Prospector's Gem Banner": {
        "Type": "Prospector's Gem Banner",
        "Tier": "Rare",
        "Id": "aeq.ban.min.t03.gem",
        "Group": "Mining",
        "Desc": "This banner increases the rate at which you mine gem ores. Upgrade: Surveyor's Banner"
    },
    "Prospector's Metal Banner": {
        "Type": "Prospector's Metal Banner",
        "Tier": "Rare",
        "Id": "aeq.ban.min.t03.met",
        "Group": "Mining",
        "Desc": "This banner increases the rate at which you mine metal ores. Upgrade: Prospector's Banner"
    },
    "Prospector's Mineral Banner": {
        "Type": "Prospector's Mineral Banner",
        "Tier": "Rare",
        "Id": "aeq.ban.min.t03.min",
        "Group": "Mining",
        "Desc": "This banner increases the rate at which you mine mineral ores. Upgrade: Surveyor's Banner"
    },
    "Prospector's Treasure Banner": {
        "Type": "Prospector's Treasure Banner",
        "Tier": "Rare",
        "Id": "aeq.ban.min.t03.spe",
        "Group": "Mining",
        "Desc": "This banner increases the rate at which you mine treasure hoards. Upgrade: Surveyor's Banner"
    },
    "Surveyor's Gem Banner": {
        "Type": "Surveyor's Gem Banner",
        "Tier": "Epic",
        "Id": "aeq.ban.min.t04.gem",
        "Group": "Mining",
        "Desc": "This banner increases the rate at which you mine gem ores."
    },
    "Surveyor's Metal Banner": {
        "Type": "Surveyor's Metal Banner",
        "Tier": "Epic",
        "Id": "aeq.ban.min.t04.met",
        "Group": "Mining",
        "Desc": "This banner increases the rate at which you mine metal ores."
    },
    "Surveyor's Mineral Banner": {
        "Type": "Surveyor's Mineral Banner",
        "Tier": "Epic",
        "Id": "aeq.ban.min.t04.min",
        "Group": "Mining",
        "Desc": "This banner increases the rate at which you mine mineral ores."
    },
    "Surveyor's Treasure Banner": {
        "Type": "Surveyor's Treasure Banner",
        "Tier": "Epic",
        "Id": "aeq.ban.min.t04.spe",
        "Group": "Mining",
        "Desc": "This banner increases the rate at which you mine treasure hoards."
    }
};
function scrapeWikiBanners() {
    var csv_data = [];
    var catagories = ['effects', 'Common', 'Uncommon', 'Rare', 'Epic'];
    // Get each row data
    var tables = document.getElementsByTagName('table');
    for (var i = 1; i < tables.length; i++) { //skip first table
        var rows = tables[i].querySelectorAll('tr');
        // Get each column data
        for (var x = 0; x < rows.length; x++) {
            var cols = rows[x].querySelectorAll('td,th');

            // Stores each csv row data
            var csvrow = [];
            for (var j = 0; j < 1; j++) {
                if (cols[0].innerText == "Name") continue;
                // Get the text data of each cell of
                // a row and push it to csvrow
                csvrow.push(cols[j].innerText.trim().replaceAll(',', ' &').replaceAll('\n', ''));
                csvrow.push(catagories[i]);
            }

            // Combine each column value with comma
            if (csvrow.length > 0) csv_data.push(csvrow.join(","));
        }
    }
}

//Talent Tiers
// KNIGHT
var KnightTalentDescriptions = {
    "Fundamental Guardian": {
        icon: "defend"
    },
    "Combat Focus (Heavy)": {
    },
    "Martial Focus (Threaten)": {
        icon: "threaten",
    },
    "Logistics (Combat)": {
    },
}
var PaladinTalentDescriptions = {
    "Improved Guardian": {
        icon: "defend",
        Stats: {
            1: "Tank (H) Defence Boost vs PvE"
        }
    },
    "Combat Focus (Bolt)": {
        Stats: {
            1: "Health mod for Heavy Units"
        }
    },
    "Martial Focus (Assault)": {
        icon: "assault",
        Stats: {
            1: "Threaten Success mod"
        }
    },
    "Battalion Support (Guardian)": {
        icon: "defend",
        Stats: {
            1: "Army Deploy Cost mod"
        }
    },
    "Honor and Valor": {
        Stats: {
            1: "Army Deploy Cost mod"
        }
    },
}
var SentinelTalentDescriptions = {
    "Refined Guardian": {
        icon: "defend",
        Stats: {
            1: "Tank (H) Defence Boost vs PvE"
        }
    },
    "Combat Specialization (Bolt)": {
        Stats: {
            1: "Health mod for Heavy Units"
        }
    },
    "Combat Specialization (Heavy)": {
        Stats: {
            1: "Threaten Success mod"
        }
    },
    "Catch and Release": {
        Stats: {
            1: "Army Deploy Cost mod"
        }
    },
    "Esteemed": {
        Stats: {
            1: "Army Deploy Cost mod"
        }
    },
    "Watchful Eye": {
        Stats: {
            1: "Army Deploy Cost mod"
        }
    },
}
// CAPTAIN
var CaptainTalentDescriptions = {
    "Fundamental Enforcer": {
        icon: "tactics",
        Stats: {
            1: {
                cost: {
                    Silver: 181
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            2: {
                cost: {
                    Silver: 420,
                    "Enforcer Merit": 12
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            3: {
                cost: {
                    Silver: 2800,
                    "Enforcer Merit": 55
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            4: {
                cost: {
                    Silver: 5500,
                    "Enforcer Merit": 150,
                    "Common Ruby": 234,
                    "Uncommon Ruby": 5
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
        }
    },
    "Combat Focus (Medium)": {
        Stats: {
            1: {
                cost: {
                    Silver: 203,
                    "Enforcer Merit": 3
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            2: {
                cost: {
                    Silver: 560,
                    "Enforcer Merit": 14
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            3: {
                cost: {
                    Silver: 3100,
                    "Enforcer Merit": 62,
                    "Common Ruby": 116
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            4: {
                cost: {
                    Silver: 6300,
                    "Enforcer Merit": 100,
                    "Common Ruby": 334,
                    "Uncommon Ruby": 7
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
        }
    },
    "Martial Focus (Threaten)": {
        icon: "threaten",
        Stats: {
            1: {
                cost: {
                    Silver: 226,
                    "Enforcer Merit": 5
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            2: {
                cost: {
                    Silver: 630,
                    "Enforcer Merit": 15
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            3: {
                cost: {
                    Silver: 3400,
                    "Enforcer Merit": 68,
                    "Common Ruby": 175
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            4: {
                cost: {
                    Silver: 6800,
                    "Enforcer Merit": 111,
                    "Common Ruby": 368,
                    "Uncommon Ruby": 10
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
        }
    },
    "Logistics (Combat)": {
        Stats: {
            1: {
                cost: {
                    Silver: 248,
                    "Enforcer Merit": 6
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            2: {
                cost: {
                    Silver: 840,
                    "Enforcer Merit": 17
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            3: {
                cost: {
                    Silver: 3700,
                    "Enforcer Merit": 77,
                    "Common Ruby": 204
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            4: {
                cost: {
                    Silver: 7600,
                    "Enforcer Merit": 122,
                    "Common Ruby": 401,
                    "Uncommon Ruby": 15
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
        }
    },
}
var MarshallTalentDescriptions = {
    "Improved Enforcer": {
        icon: "tactics",
        Stats: {
            1: "Tank (H) Defence Boost vs PvE"
        }
    },
    "Combat Focus (Arrow)": {
        Stats: {
            1: "Health mod for Heavy Units"
        }
    },
    "Martial Focus (Assault)": {
        icon: "assault",
        Stats: {
            1: "Threaten Success mod"
        }
    },
    "Battalion Support (Enforcer)": {
        icon: "tactics",
        Stats: {
            1: "Army Deploy Cost mod"
        }
    },
    "Warrant Officer": {
        Stats: {
            1: "Threaten Success mod"
        }
    },
}
var JusticarTalentDescriptions = {
    "Refined Enforcer": {
        icon: "tactics",
        Stats: {
            1: "Tank (H) Defence Boost vs PvE"
        }
    },
    "Combat Specialization (Arrow)": {
        Stats: {
            1: "Health mod for Heavy Units"
        }
    },
    "Combat Specialization (Medium)": {
        Stats: {
            1: "Threaten Success mod"
        }
    },
    "Ratcatcher": {
        Stats: {
            1: "Army Deploy Cost mod"
        }
    },
    "Stalwart": {
        Stats: {
            1: "Threaten Success mod"
        }
    },
    "Watchful Eye": {
        Stats: {
            1: "Army Deploy Cost mod"
        }
    },
}
// SUBJUGATOR
var SubjugatorTalentDescriptions = {
    "Fundamental Harbinger": {
        icon: "execute",
        Stats: {
            1: "Tank (H) Defence Boost vs PvE"
        }
    },
    "Combat Focus (Light)": {
        Stats: {
            1: "Health mod for Heavy Units"
        }
    },
    "Martial Focus (Threaten)": {
        icon: "threaten",
        Stats: {
            1: "Threaten Success mod"
        }
    },
    "Logistics (Combat)": {
        Stats: {
            1: "Army Deploy Cost mod"
        }
    },
}
var ConquererTalentDescriptions = {
    "Improved Harbinger": {
        icon: "execute",
        Stats: {
            1: "Tank (H) Defence Boost vs PvE"
        }
    },
    "Combat Focus (Boulder)": {
        Stats: {
            1: "Health mod for Heavy Units"
        }
    },
    "Martial Focus (Assault)": {
        icon: "assault",
        Stats: {
            1: "Threaten Success mod"
        }
    },
    "Battalion Support (Harbinger)": {
        icon: "Battalion-Support-Punish",
        Stats: {
            1: "Army Deploy Cost mod"
        }
    },
    "Crime and Punishment": {
        icon: "crimepunishment",
        Stats: {
            1: "Army Deploy Cost mod"
        }
    },
}
var VanquisherTalentDescriptions = {
    "Refined Harbinger": {
        icon: "execute",
        Stats: {
            1: "Tank (H) Defence Boost vs PvE"
        }
    },
    "Combat Specialization (Boulder)": {
        Stats: {
            1: "Health mod for Heavy Units"
        }
    },
    "Combat Specialization (Light)": {
        Stats: {
            1: "Health mod for Heavy Units"
        }
    },
    "Intimidation": {
        Stats: {
            1: "Threaten Success mod"
        }
    },
    "Menacing Presence": {
        Stats: {
            1: "Army Deploy Cost mod"
        }
    },
    "Watchful Eye": {
        Stats: {
            1: "Army Deploy Cost mod"
        }
    },
}
// EXPLORER
var ExplorerTalentDescriptions = {
    "Delve": {
        Stats: {
            1: "Tank (H) Defence Boost vs PvE"
        }
    },
    "Proficient (Exploration)": {
        icon: "explore",
        Stats: {
            1: "Health mod for Heavy Units"
        }
    },
    "Terrestrial": {
        icon: "track",
        Stats: {
            1: "Threaten Success mod"
        }
    },
    "Jailbreak": {
        Stats: {
            1: "Army Deploy Cost mod"
        }
    },
    "Sabotage": {
        icon: "sabotageroom",
        Stats: {
            1: "Army Deploy Cost mod"
        }
    },
}
var RangerTalentDescriptions = {
    "Improved Delve": {
        icon: "delve",
        Stats: {
            1: "Tank (H) Defence Boost vs PvE"
        }
    },
    "Adv. Proficient (Exploration)": {
        icon: "explore",
        Stats: {
            1: "Health mod for Heavy Units"
        }
    },
    "Adv. Terrestrial": {
        icon: "track",
        Stats: {
            1: "Threaten Success mod"
        }
    },
    "Home Econ": {
        icon: "roomboosting",
        Stats: {
            1: "Army Deploy Cost mod"
        }
    },
    "Adv. Jailbreak": {
        icon: "jailbreak",
        Stats: {
            1: "Army Deploy Cost mod"
        }
    },
    "Adv. Sabotage": {
        icon: "sabotageroom",
        Stats: {
            1: "Army Deploy Cost mod"
        }
    },
}
// MERCHANT
var MerchantTalentDescriptions = {
    "Barter": {
        Stats: {
            1: "Tank (H) Defence Boost vs PvE"
        }
    },
    "Proficient (Trading)": {
        icon: "trade",
        Stats: {
            1: "Health mod for Heavy Units"
        }
    },
    "Agrarian": {
        icon: "market",
        Stats: {
            1: "Threaten Success mod"
        }
    },
    "Bribe": {
        Stats: {
            1: "Army Deploy Cost mod"
        }
    },
    "Charm": {
        Stats: {
            1: "Army Deploy Cost mod"
        }
    },
}
var AgentTalentDescriptions = {
    "Improved Barter": {
        icon: "barter",
        Stats: {
            1: "Tank (H) Defence Boost vs PvE"
        }
    },
    "Adv. Proficient (Trading)": {
        icon: "trade",
        Stats: {
            1: "Health mod for Heavy Units"
        }
    },
    "Adv. Agrarian": {
        icon: "market",
        Stats: {
            1: "Threaten Success mod"
        }
    },
    "Market Savvy": {
        icon: "market",
        Stats: {
            1: "Army Deploy Cost mod"
        }
    },
    "Adv. Bribe": {
        icon: "bribe",
        Stats: {
            1: "Army Deploy Cost mod"
        }
    },
    "Adv. Charm": {
        icon: "charm",
        Stats: {
            1: "Army Deploy Cost mod"
        }
    },
}
// COLLIER
var CollierTalentDescriptions = {
    "Automation": {
        Stats: {
            1: "Tank (H) Defence Boost vs PvE"
        }
    },
    "Logistics (Mining)": {
        icon: "engage5",
        Stats: {
            1: "Health mod for Heavy Units"
        }
    },
    "Proficient (Mining)": {
        icon: "mine",
        Stats: {
            1: "Threaten Success mod"
        }
    },
    "Geology (Basic)": {
        icon: "prospect",
        Stats: {
            1: "Army Deploy Cost mod"
        }
    },
    "Extortion": {
        icon: "blackmail",
        Stats: {
            1: "Army Deploy Cost mod"
        }
    },
}
var ProspectorTalentDescriptions = {
    "Improved Automation": {
        icon: "automation",
        Stats: {
            1: "Tank (H) Defence Boost vs PvE"
        }
    },
    "Adv. Logistics (Mining)": {
        icon: "engage5",
        Stats: {
            1: "Health mod for Heavy Units"
        }
    },
    "Adv. Proficient (Mining)": {
        icon: "mine",
        Stats: {
            1: "Threaten Success mod"
        }
    },
    "Geology (Advanced)": {
        icon: "prospect",
        Stats: {
            1: "Army Deploy Cost mod"
        }
    },
    "Geology (Intermediate)": {
        icon: "prospect",
        Stats: {
            1: "Army Deploy Cost mod"
        }
    },
    "Adv. Extortion": {
        icon: "blackmail",
        Stats: {
            1: "Army Deploy Cost mod"
        }
    },
}
var ExcavatorTalentDescriptions = {
    "Refined Automation": {
        icon: "automation",
        Stats: {
            1: "Tank (H) Defence Boost vs PvE"
        }
    },
    "Refined Logistics (Mining)": {
        icon: "engage5",
        Stats: {
            1: "Health mod for Heavy Units"
        }
    },
    "Refined Proficient (Mining)": {
        icon: "mine",
        Stats: {
            1: "Threaten Success mod"
        }
    },
    "Refined Geology (Advanced)": {
        icon: "prospect",
        Stats: {
            1: "Army Deploy Cost mod"
        }
    },
    "Refined Geology (Intermediate)": {
        icon: "prospect",
        Stats: {
            1: "Army Deploy Cost mod"
        }
    },
    "Refined Extortion": {
        icon: "blackmail",
        Stats: {
            1: "Army Deploy Cost mod"
        }
    },
}

// Combat Talent Costs
var TalentTiers1 = {
    "1": {
        tiers: {
            1: {
                cost: {
                    Silver: 181
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            2: {
                cost: {
                    Silver: 420,
                    "Merit": 12
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            3: {
                cost: {
                    Silver: 2800,
                    "Merit": 55
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            4: {
                cost: {
                    Silver: 5500,
                    "Merit": 83,
                    "Common Ruby": 234,
                    "Uncommon Ruby": 5
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
        }
    },
    "2": {
        tiers: {
            1: {
                cost: {
                    Silver: 226,
                    "Merit": 5
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            2: {
                cost: {
                    Silver: 560,
                    "Merit": 14
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            3: {
                cost: {
                    Silver: 3100,
                    "Merit": 62,
                    "Common Ruby": 116
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            4: {
                cost: {
                    Silver: 6300,
                    "Merit": 100,
                    "Common Ruby": 334,
                    "Uncommon Ruby": 7
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
        }
    },
    "3": {
        tiers: {
            1: {
                cost: {
                    Silver: 203,
                    "Merit": 3
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            2: {
                cost: {
                    Silver: 630,
                    "Merit": 15
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            3: {
                cost: {
                    Silver: 3400,
                    "Merit": 68,
                    "Common Ruby": 175
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            4: {
                cost: {
                    Silver: 6800,
                    "Merit": 111,
                    "Common Ruby": 368,
                    "Uncommon Ruby": 10
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
        }
    },
    "4": {
        tiers: {
            1: {
                cost: {
                    Silver: 248,
                    "Merit": 6
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            2: {
                cost: {
                    Silver: 840,
                    "Merit": 17
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            3: {
                cost: {
                    Silver: 3700,
                    "Merit": 77,
                    "Common Ruby": 204
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            4: {
                cost: {
                    Silver: 7600,
                    "Merit": 122,
                    "Common Ruby": 401,
                    "Uncommon Ruby": 15
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
        }
    },
}
var PromoteCosts1 = {
    1: {
        Silver: 310,
        "Merit": 3,
    },
    2: {
        Silver: 1100,
        "Merit": 10,
    },
    3: {
        "Merit": 46,
        "Common Ruby": 87,
    },
    4: {
        "Merit": 139,
        "Common Ruby": 334,
        "Uncommon Ruby": 12
    },
}
var TalentTiers2 = {
    "1": {
        tiers: {
            1: {
                cost: {
                    Silver: 5200,
                    "Merit": 152,
                    "Common Ruby": 406,
                    "Uncommon Ruby": 7
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            2: {
                cost: {
                    Silver: 11000,
                    "Merit": 188,
                    "Common Emerald": 41,
                    "Uncommon Emerald": 4
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            3: {
                cost: {
                    Silver: 34200,
                    "Merit": 1100,
                    "Common Emerald": 181,
                    "Uncommon Emerald": 18
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            4: {
                cost: {
                    Silver: 51200,
                    "Merit": 842,
                    "Common Emerald": 146,
                    "Uncommon Emerald": 17
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
        }
    },
    "2": {
        tiers: {
            1: {
                cost: {
                    Silver: 6400,
                    "Merit": 227,
                    "Common Ruby": 609,
                    "Uncommon Ruby": 9
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            2: {
                cost: {
                    Silver: 12500,
                    "Merit": 282,
                    "Common Emerald": 77,
                    "Uncommon Emerald": 7
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            3: {
                cost: {
                    Silver: 45600,
                    "Merit": 1300,
                    "Common Emerald": 321,
                    "Uncommon Emerald": 22
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            4: {
                cost: {
                    Silver: 58100,
                    "Merit": 1100,
                    "Common Emerald": 229,
                    "Uncommon Emerald": 25
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
        }
    },
    "3": {
        tiers: {
            1: {
                cost: {
                    Silver: 7600,
                    "Merit": 273,
                    "Common Ruby": 731,
                    "Uncommon Ruby": 16
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            2: {
                cost: {
                    Silver: 16400,
                    "Merit": 339,
                    "Common Emerald": 92,
                    "Uncommon Emerald": 10
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            3: {
                cost: {
                    Silver: 62700,
                    "Merit": 1500,
                    "Common Emerald": 362,
                    "Uncommon Emerald": 28
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            4: {
                cost: {
                    Silver: 68300,
                    "Merit": 1200,
                    "Common Emerald": 312,
                    "Uncommon Emerald": 31
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
        }
    },
    "4": {
        tiers: {
            1: {
                cost: {
                    Silver: 8800,
                    "Merit": 303,
                    "Common Ruby": 812,
                    "Uncommon Ruby": 20
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            2: {
                cost: {
                    Silver: 18000,
                    "Merit": 376,
                    "Common Emerald": 107,
                    "Uncommon Emerald": 12
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            3: {
                cost: {
                    Silver: 68400,
                    "Merit": 1600,
                    "Common Emerald": 402,
                    "Uncommon Emerald": 35
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            4: {
                cost: {
                    Silver: 78500,
                    "Merit": 1400,
                    "Common Emerald": 396,
                    "Uncommon Emerald": 37
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
        }
    },
    "5": {
        tiers: {
            1: {
                cost: {
                    Silver: 12000,
                    "Merit": 334,
                    "Common Ruby": 893,
                    "Uncommon Ruby": 23
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            2: {
                cost: {
                    Silver: 20300,
                    "Merit": 414,
                    "Common Emerald": 118,
                    "Uncommon Emerald": 13
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            3: {
                cost: {
                    Silver: 74100,
                    "Merit": 1800,
                    "Common Emerald": 442,
                    "Uncommon Emerald": 44
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            4: {
                cost: {
                    Silver: 85400,
                    "Merit": 1600,
                    "Common Emerald": 479,
                    "Uncommon Emerald": 46
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
        }
    },
}
var PromoteCosts2 = {
    1: {
        "Common Ruby": 609,
        "Uncommon Ruby": 13,
        "Merit": 227,
    },
    2: {
        "Common Emerald": 77,
        "Uncommon Emerald": 8,
        "Merit": 282,
    },
    3: {
        "Common Emerald": 301,
        "Uncommon Emerald": 52,
        "Merit": 1300,
    },
    4: {
        "Common Emerald": 521,
        "Uncommon Emerald": 52,
        "Merit": 1500,
    },
}
var TalentTiers3 = {
    "1": {
        tiers: {
            1: {
                cost: {
                    Silver: 18200,
                    "Merit": 1800,
                    "Common Emerald": 321,
                    "Uncommon Emerald": 37
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            2: {
                cost: {
                    Silver: 36800,
                    "Merit": 1700,
                    "Common Sapphire": 231
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            3: {
                cost: {
                    Silver: 108500,
                    "Merit": 2500,
                    "Common Sapphire": 1200,
                    "Uncommon Sapphire": 117
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            4: {
                cost: {
                    Silver: 185000,
                    "Merit": 10200,
                    "Common Sapphire": 4900,
                    "Uncommon Sapphire": 383
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
        }
    },
    "2": {
        tiers: {
            1: {
                cost: {
                    Silver: 43700,
                    "Merit": 2100,
                    "Common Emerald": 569,
                    "Uncommon Emerald": 46
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            2: {
                cost: {
                    Silver: 88400,
                    "Merit": 2300,
                    "Common Sapphire": 463,
                    "Uncommon Sapphire": 42
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            3: {
                cost: {
                    Silver: 162700,
                    "Merit": 3500,
                    "Common Sapphire": 1600,
                    "Uncommon Sapphire": 167
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            4: {
                cost: {
                    Silver: 208100,
                    "Merit": 11400,
                    "Common Sapphire": 5200,
                    "Uncommon Sapphire": 532
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
        }
    },
    "3": {
        tiers: {
            1: {
                cost: {
                    Silver: 54600,
                    "Merit": 2300,
                    "Common Emerald": 641,
                    "Uncommon Emerald": 55
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            2: {
                cost: {
                    Silver: 110500,
                    "Merit": 2600,
                    "Common Sapphire": 602,
                    "Uncommon Sapphire": 68
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            3: {
                cost: {
                    Silver: 203400,
                    "Merit": 4600,
                    "Common Sapphire": 1900,
                    "Uncommon Sapphire": 200
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            4: {
                cost: {
                    Silver: 239000,
                    "Merit": 11700,
                    "Common Sapphire": 5800,
                    "Uncommon Sapphire": 681
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
        }
    },
    "4": {
        tiers: {
            1: {
                cost: {
                    Silver: 65500,
                    "Merit": 2500,
                    "Common Emerald": 733,
                    "Uncommon Emerald": 69
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            2: {
                cost: {
                    Silver: 132600,
                    "Merit": 2800,
                    "Common Sapphire": 741,
                    "Uncommon Sapphire": 95
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            3: {
                cost: {
                    Silver: 244100,
                    "Merit": 5700,
                    "Common Sapphire": 2200,
                    "Uncommon Sapphire": 250
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            4: {
                cost: {
                    Silver: 269800,
                    "Merit": 12900,
                    "Common Sapphire": 6400,
                    "Uncommon Sapphire": 809
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
        }
    },
    "5": {
        tiers: {
            1: {
                cost: {
                    Silver: 72800,
                    "Merit": 2700,
                    "Common Emerald": 778,
                    "Uncommon Emerald": 83
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            2: {
                cost: {
                    Silver: 147300,
                    "Merit": 3300,
                    "Common Sapphire": 880,
                    "Uncommon Sapphire": 110
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            3: {
                cost: {
                    Silver: 271200,
                    "Merit": 6400,
                    "Common Sapphire": 2600,
                    "Uncommon Sapphire": 317
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            4: {
                cost: {
                    Silver: 300600,
                    "Merit": 14900,
                    "Common Sapphire": 7300,
                    "Uncommon Sapphire": 872
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
        }
    },
    "6": {
        tiers: {
            1: {
                cost: {
                    Silver: 109100,
                    "Merit": 2800,
                    "Common Emerald": 870,
                    "Uncommon Emerald": 101
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            2: {
                cost: {
                    Silver: 220900,
                    "Merit": 3600,
                    "Common Sapphire": 1000,
                    "Uncommon Sapphire": 131
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            3: {
                cost: {
                    Silver: 366100,
                    "Merit": 7400,
                    "Common Sapphire": 2900,
                    "Uncommon Sapphire": 367
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
            4: {
                cost: {
                    Silver: 339200,
                    "Merit": 17200,
                    "Common Sapphire": 7900,
                    "Uncommon Sapphire": 979
                },
                stats: {
                    "Fill Fill Filler": "5%"
                }
            },
        }
    },
}
var PromoteCosts3 = {
    1: {
        "Common Emerald": 687,
        "Uncommon Emerald": 69,
        "Merit": 2500,
    },
    2: {
        "Common Sapphire": 694,
        "Uncommon Sapphire": 79,
        "Merit": 2900,
    },
    3: {
        "Common Sapphire": 2200,
        "Uncommon Sapphire": 250,
        "Merit": 5300,
    },
}

// Non-Combat Talent Costs
var NonCombatTalentTiers1 = {
    "1": {
        tiers: {
            1: {
                cost: {
                    Silver: 100
                },
                stats: {
                    "N/A":"-"
                }
            },
            2: {
                cost: {
                    Silver: 200,
                    "Merit": 7
                },
                stats: {
                    "N/A":"-"
                }
            },
            3: {
                cost: {
                    Silver: 1000,
                    "Merit": 31
                },
                stats: {
                    "N/A":"-"
                }
            },
            4: {
                cost: {
                    Silver: 3100,
                    "Merit": 44,
                    "Common Ruby": 134,
                    "Uncommon Ruby": 2
                },
                stats: {
                    "N/A":"-"
                }
            },
        }
    },
    "2": {
        tiers: {
            1: {
                cost: {
                    Silver: 100,
                    "Merit": 2
                },
                stats: {
                    "N/A":"-"
                }
            },
            2: {
                cost: {
                    Silver: 300,
                    "Merit": 9
                },
                stats: {
                    "N/A":"-"
                }
            },
            3: {
                cost: {
                    Silver: 1300,
                    "Merit": 40,
                    "Common Ruby": 58
                },
                stats: {
                    "N/A":"-"
                }
            },
            4: {
                cost: {
                    Silver: 4200,
                    "Merit": 56,
                    "Common Ruby": 200,
                    "Uncommon Ruby": 5
                },
                stats: {
                    "N/A":"-"
                }
            },
        }
    },
    "3": {
        tiers: {
            1: {
                cost: {
                    Silver: 200,
                    "Merit": 3
                },
                stats: {
                    "N/A":"-"
                }
            },
            2: {
                cost: {
                    Silver: 500,
                    "Merit": 11
                },
                stats: {
                    "N/A":"-"
                }
            },
            3: {
                cost: {
                    Silver: 1800,
                    "Merit": 49,
                    "Common Ruby": 87
                },
                stats: {
                    "N/A":"-"
                }
            },
            4: {
                cost: {
                    Silver: 5200,
                    "Merit": 78,
                    "Common Ruby": 267,
                    "Uncommon Ruby": 7
                },
                stats: {
                    "N/A":"-"
                }
            },
        }
    },
    "4": {
        tiers: {
            1: {
                cost: {
                    Silver: 200,
                    "Merit": 4
                },
                stats: {
                    "N/A":"-"
                }
            },
            2: {
                cost: {
                    Silver: 700,
                    "Merit": 14
                },
                stats: {
                    "N/A":"-"
                }
            },
            3: {
                cost: {
                    Silver: 2300,
                    "Merit": 62,
                    "Common Ruby": 145
                },
                stats: {
                    "N/A":"-"
                }
            },
            4: {
                cost: {
                    Silver: 6300,
                    "Merit": 105,
                    "Common Ruby": 334,
                    "Uncommon Ruby": 10
                },
                stats: {
                    "N/A":"-"
                }
            },
        }
    },
    "5": {
        tiers: {
            1: {
                cost: {
                    Silver: 200,
                    "Merit": 6
                },
                stats: {
                    "N/A":"-"
                }
            },
            2: {
                cost: {
                    Silver: 800,
                    "Merit": 17
                },
                stats: {
                    "N/A":"-"
                }
            },
            3: {
                cost: {
                    Silver: 2600,
                    "Merit": 80,
                    "Common Ruby": 204
                },
                stats: {
                    "N/A":"-"
                }
            },
            4: {
                cost: {
                    Silver: 7300,
                    "Merit": 133,
                    "Common Ruby": 401,
                    "Uncommon Ruby": 12
                },
                stats: {
                    "N/A":"-"
                }
            },
        }
    },
}
var NonCombatPromoteCosts1 = {
    1: {
        Silver: 300,
        "Merit": 3,
    },
    2: {
        Silver: 1100,
        "Merit": 10,
    },
    3: {
        "Merit": 46,
        "Common Ruby": 87,
        Silver: 3900
    },
    4: {
        "Merit": 139,
        "Common Ruby": 334,
        "Uncommon Ruby": 12
    },
}
var NonCombatTalentTiers2 = {
    "1": {
        tiers: {
            1: {
                cost: {
                    Silver: 2000,
                    "Merit": 167,
                    "Common Ruby": 284,
                    "Uncommon Ruby": 7
                },
                stats: {
                    "N/A":"-"
                }
            },
            2: {
                cost: {
                    Silver: 3900,
                    "Merit": 169,
                    "Common Emerald": 26
                },
                stats: {
                    "N/A":"-"
                }
            },
            3: {
                cost: {
                    Silver: 22800,
                    "Merit": 607,
                    "Common Emerald": 161,
                    "Uncommon Emerald": 14
                },
                stats: {
                    "N/A":"-"
                }
            },
            4: {
                cost: {
                    Silver: 41000,
                    "Merit": 996,
                    "Common Emerald": 271,
                    "Uncommon Emerald": 19
                },
                stats: {
                    "N/A":"-"
                }
            },
        }
    },
    "2": {
        tiers: {
            1: {
                cost: {
                    Silver: 4800,
                    "Merit": 190,
                    "Common Ruby": 487,
                    "Uncommon Ruby": 9
                },
                stats: {
                    "N/A":"-"
                }
            },
            2: {
                cost: {
                    Silver: 9400,
                    "Merit": 226,
                    "Common Emerald": 51,
                    "Uncommon Emerald": 4
                },
                stats: {
                    "N/A":"-"
                }
            },
            3: {
                cost: {
                    Silver: 34200,
                    "Merit": 868,
                    "Common Emerald": 221,
                    "Uncommon Emerald": 20
                },
                stats: {
                    "N/A":"-"
                }
            },
            4: {
                cost: {
                    Silver: 46100,
                    "Merit": 1100,
                    "Common Emerald": 292,
                    "Uncommon Emerald": 26
                },
                stats: {
                    "N/A":"-"
                }
            },
        }
    },
    "3": {
        tiers: {
            1: {
                cost: {
                    Silver: 6000,
                    "Merit": 205,
                    "Common Ruby": 568,
                    "Uncommon Ruby": 11
                },
                stats: {
                    "N/A":"-"
                }
            },
            2: {
                cost: {
                    Silver: 11700,
                    "Merit": 254,
                    "Common Emerald": 67,
                    "Uncommon Emerald": 7
                },
                stats: {
                    "N/A":"-"
                }
            },
            3: {
                cost: {
                    Silver: 42800,
                    "Merit": 1100,
                    "Common Emerald": 261,
                    "Uncommon Emerald": 24
                },
                stats: {
                    "N/A":"-"
                }
            },
            4: {
                cost: {
                    Silver: 52900,
                    "Merit": 1100,
                    "Common Emerald": 323,
                    "Uncommon Emerald": 33
                },
                stats: {
                    "N/A":"-"
                }
            },
        }
    },
    "4": {
        tiers: {
            1: {
                cost: {
                    Silver: 7200,
                    "Merit": 227,
                    "Common Ruby": 650,
                    "Uncommon Ruby": 13
                },
                stats: {
                    "N/A":"-"
                }
            },
            2: {
                cost: {
                    Silver: 14100,
                    "Merit": 273,
                    "Common Emerald": 82,
                    "Uncommon Emerald": 10
                },
                stats: {
                    "N/A":"-"
                }
            },
            3: {
                cost: {
                    Silver: 51300,
                    "Merit": 1400,
                    "Common Emerald": 301,
                    "Uncommon Emerald": 30
                },
                stats: {
                    "N/A":"-"
                }
            },
            4: {
                cost: {
                    Silver: 59800,
                    "Merit": 1300,
                    "Common Emerald": 354,
                    "Uncommon Emerald": 39
                },
                stats: {
                    "N/A":"-"
                }
            },
        }
    },
    "5": {
        tiers: {
            1: {
                cost: {
                    Silver: 8000,
                    "Merit": 243,
                    "Common Ruby": 690,
                    "Uncommon Ruby": 16
                },
                stats: {
                    "N/A":"-"
                }
            },
            2: {
                cost: {
                    Silver: 15700,
                    "Merit": 320,
                    "Common Emerald": 97,
                    "Uncommon Emerald": 11
                },
                stats: {
                    "N/A":"-"
                }
            },
            3: {
                cost: {
                    Silver: 57000,
                    "Merit": 1600,
                    "Common Emerald": 362,
                    "Uncommon Emerald": 38
                },
                stats: {
                    "N/A":"-"
                }
            },
            4: {
                cost: {
                    Silver: 66600,
                    "Merit": 1500,
                    "Common Emerald": 406,
                    "Uncommon Emerald": 42
                },
                stats: {
                    "N/A":"-"
                }
            },
        }
    },
    "6": {
        tiers: {
            1: {
                cost: {
                    Silver: 12000,
                    "Merit": 258,
                    "Common Ruby": 771,
                    "Uncommon Ruby": 19
                },
                stats: {
                    "N/A":"-"
                }
            },
            2: {
                cost: {
                    Silver: 23500,
                    "Merit": 358,
                    "Common Emerald": 113,
                    "Uncommon Emerald": 13
                },
                stats: {
                    "N/A":"-"
                }
            },
            3: {
                cost: {
                    Silver: 77000,
                    "Merit": 1800,
                    "Common Emerald": 402,
                    "Uncommon Emerald": 44
                },
                stats: {
                    "N/A":"-"
                }
            },
            4: {
                cost: {
                    Silver: 75100,
                    "Merit": 1700,
                    "Common Emerald": 437,
                    "Uncommon Emerald": 48
                },
                stats: {
                    "N/A":"-"
                }
            },
        }
    },
}
var NonCombatPromoteCosts2 = {
    1: {
        "Common Ruby": 609,
        "Uncommon Ruby": 13,
        "Merit": 227,
    },
    2: {
        "Common Emerald": 77,
        "Uncommon Emerald": 8,
        "Merit": 282,
    },
    3: {
        "Common Emerald": 301,
        "Uncommon Emerald": 30,
        "Merit": 1300,
    },
    4: {
        "Common Emerald": 365,
        "Uncommon Emerald": 36,
        "Merit": 1050,
    },
}

// Allegedy the Non-Combat Talent Tiers 3 costs are the same as the Combat Talent Tiers 3 costs
var NonCombatTalentTiers3 = {
    "1": {
        tiers: {
            1: {
                cost: {
                    Silver: 18200,
                    "Merit": 1800,
                    "Common Emerald": 321,
                    "Uncommon Emerald": 37
                },
                stats: {
                    "N/A":"-"
                }
            },
            2: {
                cost: {
                    Silver: 36800,
                    "Merit": 1700,
                    "Common Sapphire": 231
                },
                stats: {
                    "N/A":"-"
                }
            },
            3: {
                cost: {
                    Silver: 108500,
                    "Merit": 2500,
                    "Common Sapphire": 1200,
                    "Uncommon Sapphire": 117
                },
                stats: {
                    "N/A":"-"
                }
            },
            4: {
                cost: {
                    Silver: 185000,
                    "Merit": 10200,
                    "Common Sapphire": 4900,
                    "Uncommon Sapphire": 383
                },
                stats: {
                    "N/A":"-"
                }
            },
        }
    },
    "2": {
        tiers: {
            1: {
                cost: {
                    Silver: 43700,
                    "Merit": 2100,
                    "Common Emerald": 549,
                    "Uncommon Emerald": 46
                },
                stats: {
                    "N/A":"-"
                }
            },
            2: {
                cost: {
                    Silver: 88400,
                    "Merit": 2300,
                    "Common Sapphire": 463,
                    "Uncommon Sapphire": 42
                },
                stats: {
                    "N/A":"-"
                }
            },
            3: {
                cost: {
                    Silver: 162700,
                    "Merit": 2500,
                    "Common Sapphire": 1200,
                    "Uncommon Sapphire": 117
                },
                stats: {
                    "N/A":"-"
                }
            },
            4: {
                cost: {
                    Silver: 208100,
                    "Merit": 10200,
                    "Common Sapphire": 4900,
                    "Uncommon Sapphire": 384
                },
                stats: {
                    "N/A":"-"
                }
            },
        }
    },
    "3": {
        tiers: {
            1: {
                cost: {
                    Silver: 54600,
                    "Merit": 2300,
                    "Common Emerald": 641,
                    "Uncommon Emerald": 55
                },
                stats: {
                    "N/A":"-"
                }
            },
            2: {
                cost: {
                    Silver: 110500,
                    "Merit": 2600,
                    "Common Sapphire": 602,
                    "Uncommon Sapphire": 68
                },
                stats: {
                    "N/A":"-"
                }
            },
            3: {
                cost: {
                    Silver: 203400,
                    "Merit": 4600,
                    "Common Sapphire": 1900,
                    "Uncommon Sapphire": 200
                },
                stats: {
                    "N/A":"-"
                }
            },
            4: {
                cost: {
                    Silver: 239000,
                    "Merit": 11700,
                    "Common Sapphire": 5800,
                    "Uncommon Sapphire": 681
                },
                stats: {
                    "N/A":"-"
                }
            },
        }
    },
    "4": {
        tiers: {
            1: {
                cost: {
                    Silver: 65500,
                    "Merit": 2500,
                    "Common Emerald": 733,
                    "Uncommon Emerald": 69
                },
                stats: {
                    "N/A":"-"
                }
            },
            2: {
                cost: {
                    Silver: 132600,
                    "Merit": 2800,
                    "Common Sapphire": 741,
                    "Uncommon Sapphire": 95
                },
                stats: {
                    "N/A":"-"
                }
            },
            3: {
                cost: {
                    Silver: 244100,
                    "Merit": 5700,
                    "Common Sapphire": 2200,
                    "Uncommon Sapphire": 250
                },
                stats: {
                    "N/A":"-"
                }
            },
            4: {
                cost: {
                    Silver: 269800,
                    "Merit": 12900,
                    "Common Sapphire": 6400,
                    "Uncommon Sapphire": 809
                },
                stats: {
                    "N/A":"-"
                }
            },
        }
    },
    "5": {
        tiers: {
            1: {
                cost: {
                    Silver: 72800,
                    "Merit": 2700,
                    "Common Emerald": 778,
                    "Uncommon Emerald": 83
                },
                stats: {
                    "N/A":"-"
                }
            },
            2: {
                cost: {
                    Silver: 147300,
                    "Merit": 3300,
                    "Common Sapphire": 880,
                    "Uncommon Sapphire": 110
                },
                stats: {
                    "N/A":"-"
                }
            },
            3: {
                cost: {
                    Silver: 271200,
                    "Merit": 6400,
                    "Common Sapphire": 2600,
                    "Uncommon Sapphire": 317
                },
                stats: {
                    "N/A":"-"
                }
            },
            4: {
                cost: {
                    Silver: 300600,
                    "Merit": 14900,
                    "Common Sapphire": 7300,
                    "Uncommon Sapphire": 872
                },
                stats: {
                    "N/A":"-"
                }
            },
        }
    },
    "6": {
        tiers: {
            1: {
                cost: {
                    Silver: 109100,
                    "Merit": 2800,
                    "Common Emerald": 870,
                    "Uncommon Emerald": 101
                },
                stats: {
                    "N/A":"-"
                }
            },
            2: {
                cost: {
                    Silver: 220900,
                    "Merit": 3600,
                    "Common Sapphire": 1000,
                    "Uncommon Sapphire": 131
                },
                stats: {
                    "N/A":"-"
                }
            },
            3: {
                cost: {
                    Silver: 366100,
                    "Merit": 7400,
                    "Common Sapphire": 2900,
                    "Uncommon Sapphire": 367
                },
                stats: {
                    "N/A":"-"
                }
            },
            4: {
                cost: {
                    Silver: 339200,
                    "Merit": 17200,
                    "Common Sapphire": 7900,
                    "Uncommon Sapphire": 979
                },
                stats: {
                    "N/A":"-"
                }
            },
        }
    },
}
var NonCombatPromoteCosts3 = {
    1: {
        "Common Emerald": 481,
        "Uncommon Emerald": 48,
        "Merit": 1750,
    },
    2: {
        "Common Sapphire": 486,
        "Uncommon Sapphire": 55,
        "Merit": 2030,
    },
    3: {
        "Common Sapphire": 1540,
        "Uncommon Sapphire": 175,
        "Merit": 3710,
    },
}

var TalentTiers = {
    Knight: {
        "Knight": TalentTiers1,
        "Paladin": TalentTiers2,
        "Sentinel": TalentTiers3,
    },
    Captain: {
        "Captain": TalentTiers1,
        "Marshall": TalentTiers2,
        "Justicar": TalentTiers3,
    },
    Subjugator: {
        "Subjugator": TalentTiers1,
        "Conquerer": TalentTiers2,
        "Vanquisher": TalentTiers3,
    },
    Explorer: {
        "Explorer": NonCombatTalentTiers1,
        "Ranger": NonCombatTalentTiers2,
    },
    Merchant: {
        "Merchant": NonCombatTalentTiers1,
        "Agent": NonCombatTalentTiers2,
    },
    Collier: {
        "Collier": NonCombatTalentTiers1,
        "Prospector": NonCombatTalentTiers2,
        "Excavator": TalentTiers3,
    },
}
var TalentPromoteCosts = {
    Captain: PromoteCosts1,
    Marshall: PromoteCosts2,
    Justicar: PromoteCosts3,
    Knight: PromoteCosts1,
    Paladin: PromoteCosts2,
    Sentinel: PromoteCosts3,
    Subjugator: PromoteCosts1,
    Conquerer: PromoteCosts2,
    Vanquisher: PromoteCosts3,
    Explorer: NonCombatPromoteCosts1,
    Ranger: NonCombatPromoteCosts2,
    Merchant: NonCombatPromoteCosts1,
    Agent: NonCombatPromoteCosts2,
    Collier: NonCombatPromoteCosts1,
    Prospector: NonCombatPromoteCosts2,
    Excavator: PromoteCosts3,
}
var TalentDesciptions = {
    Captain: CaptainTalentDescriptions,
    Marshall: MarshallTalentDescriptions,
    Justicar: JusticarTalentDescriptions,
    Knight: KnightTalentDescriptions,
    Paladin: PaladinTalentDescriptions,
    Sentinel: SentinelTalentDescriptions,
    Subjugator: SubjugatorTalentDescriptions,
    Conquerer: ConquererTalentDescriptions,
    Vanquisher: VanquisherTalentDescriptions,
    Explorer: ExplorerTalentDescriptions,
    Ranger: RangerTalentDescriptions,
    Merchant: MerchantTalentDescriptions,
    Agent: AgentTalentDescriptions,
    Collier: CollierTalentDescriptions,
    Prospector: ProspectorTalentDescriptions,
    Excavator: ExcavatorTalentDescriptions,
}

var MeritType = {
    Captain: "Enforcer Merit",
    Marshall: "Enforcer Merit",
    Justicar: "Enforcer Merit",
    Knight: "Guardian Merit",
    Paladin: "Guardian Merit",
    Sentinel: "Guardian Merit",
    Subjugator: "Harbinger Merit",
    Conquerer: "Harbinger Merit",
    Vanquisher: "Harbinger Merit",
    Explorer: "Delve Merit",
    Ranger: "Delve Merit",
    Merchant: "Barter Merit",
    Agent: "Barter Merit",
    Collier: "Automation Merit",
    Prospector: "Automation Merit",
    Excavator: "Automation Merit",
}

const XPcosts = {
    "1": 0,
    "2": 71,
    "3": 83,
    "4": 96,
    "5": 111,
    "6": 128,
    "7": 146,
    "8": 166,
    "9": 189,
    "10": 214,
    "11": 282,
    "12": 371,
    "13": 486,
    "14": 636,
    "15": 831,
    "16": 1100,
    "17": 1400,
    "18": 1800,
    "19": 2400,
    "20": 3100,
    "21": 4100,
    "22": 5300,
    "23": 6900,
    "24": 8900,
    "25": 11600,
    "26": 15100,
    "27": 19700,
    "28": 25600,
    "29": 33200,
    "30": 43200,
    "31": 44700,
    "32": 46300,
    "33": 47900,
    "34": 49600,
    "35": 51300,
    "36": 53100,
    "37": 55000,
    "38": 56900,
    "39": 58900,
    "40": 61000,
    "41": 0,
    "42": 33600,
    "43": 35300,
    "44": 37100,
    "45": 38900,
    "46": 40900,
    "47": 42900,
    "48": 45100,
    "49": 47400,
    "50": 49700,
    "51": 54700,
    "52": 60200,
    "53": 66200,
    "54": 72800,
    "55": 80100,
    "56": 88100,
    "57": 97000,
    "58": 106700,
    "59": 117300,
    "60": 129100,
    "61": 136800,
    "62": 145000,
    "63": 153700,
    "64": 163000,
    "65": 172700,
    "66": 183100,
    "67": 194100,
    "68": 205700,
    "69": 218100,
    "70": 231200,
    "71": 239300,
    "72": 247600,
    "73": 256300,
    "74": 265300,
    "75": 274600,
    "76": 284200,
    "77": 294200,
    "78": 304500,
    "79": 315100,
    "80": 326100,
    "81": 0,
    "82": 186700,
    "83": 199800,
    "84": 213800,
    "85": 228700,
    "86": 244800,
    "87": 261900,
    "88": 280200,
    "89": 299800,
    "90": 320800,
    "91": 349700,
    "92": 381200,
    "93": 415500,
    "94": 452900,
    "95": 493700,
    "96": 538100,
    "97": 586600,
    "98": 639300,
    "99": 696900,
    "100": 759600,
    "101": 797600,
    "102": 837500,
    "103": 879400,
    "104": 923300,
    "105": 969500,
    "106": 1018000,
    "107": 1070000,
    "108": 1120000,
    "109": 1180000,
    "110": 1240000,
    "111": 1270000,
    "112": 1310000,
    "113": 1350000,
    "114": 1390000,
    "115": 1430000,
    "116": 1480000,
    "117": 1520000,
    "118": 1570000,
    "119": 1610000,
    "120": 1660000
  }

  
// Base Design building definitions moved to scripties/baseDesignData.js
// (generated from game data) and scripties/baseDesignController.js.
