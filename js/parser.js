// Translate the parsing logic from sort.py to JS
window.initESOParserWorker = function () {
    const QUALITY_MAP = {
        "1": "Normal", "2": "Fine", "3": "Superior", "4": "Epic", "5": "Legendary", "6": "Mythic"
    };

    const ALIAS_MAP = {
        // --- Classic Renames & Overrides ---
        "advancing yokeda": "berserking warrior",
        "defending yokeda": "defending warrior",
        "infallible aether": "infallible mage",
        "vicious ophidian": "vicious serpent",
        "mending": "healing mage",
        "healing mage": "mending",
        "acuity": "mechanical acuity",
        "false gods": "false god's devotion", // Left your original fallback

        // --- Pattern 1: Item drops 1st word, but it's NOT in GEAR_WORDS ---
        // Ex: "Aspect of Mazzatun" drops as "Mazzatun Sword" -> cleans to "mazzatun"
        "mazzatun": "aspect of mazzatun",
        "potentates": "blessing of the potentates",
        "imperium": "brands of imperium",
        "swift": "buffer of the swift",
        "undertaker": "call of the undertaker",
        "doylemish": "curse of doylemish",
        "nahviintaas": "eye of nahviintaas",
        "mara": "eyes of mara",
        "mephala": "hand of mephala",
        "julianos": "law of julianos",
        "karth": "legacy of karth",
        "pariah": "mark of the pariah",
        "lost legion": "might of the lost legion",
        "diagna": "order of diagna",
        "ehlnofey": "pearls of ehlnofey",
        "nirn": "pillar of nirn",
        "hist": "robes of the hist",
        "withered hand": "robes of the withered hand",
        "transmutation": "robes of transmutation",
        "red mountain": "shadow of the red mountain",
        "lich": "shroud of the lich",
        "sun": "silks of the sun",
        "null arca": "slivers of the null arca",
        "lamae": "song of lamae",
        "automaton": "strength of the automaton",
        "weald": "symmetry of the weald",
        "lokkestiiz": "tooth of lokkestiiz",
        "tonal constancy": "torc of tonal constancy",
        "last ayleid king": "torc of the last ayleid king",
        "earthforge": "treasures of the earthforge",
        "darloc brae": "vesture of darloc brae",
        "depths": "whorl of the depths",
        "vanus": "wisdom of vanus",
        "rebellion": "relics of the rebellion",
        "morihaus": "hide of morihaus",
        "syrabane": "syrabane's grip",
        "syrabane's ward": "syrabane's ward",

        // --- Pattern 2: Item drops 2nd word, but it's NOT in GEAR_WORDS ---
        // Ex: "Bahsei's Mania" drops as "Bahsei's Staff" -> cleans to "bahsei"
        "aerie": "aerie's cry",
        "almalexia": "almalexia's mercy",
        "bahraha": "bahraha's curse",
        "bahsei": "bahsei's mania",
        "bone pirate": "bone pirate's tatters",
        "dead-water": "dead-water's guile",
        "draugr": "draugr's heritage",
        "drozakar": "dro'zakar's claws",
        "fiord": "fiord's legacy",
        "fledgling": "fledgling's nest",
        "footman": "footman's fortune",
        "hunding": "hunding's rage",
        "jailer": "jailer's tenacity",
        "kazpian": "kazpian's cruel signet",
        "kinras": "kinras's wrath",
        "kyne": "kyne's wind",
        "kynmarcher": "kynmarcher's cruelty",
        "lamia": "lamia's song",
        "night mother": "night mother's embrace",
        "pelinal": "pelinal's wrath",
        "queen": "queen's elegance",
        "ranger": "ranger's gait",
        "sload": "sload's semblance",
        "senche": "senche's bite",
        "sithis": "sithis' touch",
        "spider cultist": "spider cultist cowl",
        "spriggan": "spriggan's thorns",
        "syvarra": "syvarra's scales",
        "tzogvin": "tzogvin's warband",
        "ulfnor": "ulfnor's favor",
        "viper": "viper's sting",
        "witch-knight": "witch-knight's defiance",
        "wyrd tree": "wyrd tree's blessing",
        "yandir": "yandir's might",
        "ysgramor": "ysgramor's birthright",
        "zen": "z'en's redress",

        // --- Pattern 3: Inversions and Oddities ---
        "cyrodiils light": "light of cyrodiil",
        "tide-born": "tide-born wildstalker",
        "werewolf hide": "hide of the werewolf",
        "shalk": "shalk exoskeleton"
    };

    const GEAR_WORDS = [
        // 1. Long Prefixes/Suffixes (Must be stripped first)
        "Aegis of the", "Claw of", "Roar of", "Mantle of", "Vestment of", "Grace of", "Bite of the", "Way of",
        // 2. Notorious Set Suffixes dropped by item names
        "Ward", "Profit", "Strike", "Torment", "Masterpiece", "Echoes", "Elemental", "Aegis", "Claw", "Reaper", "Rive", "Devotion",
        // 3. Weapons
        "Inferno Staff", "Ice Staff", "Frost Staff", "Lightning Staff", "Restoration Staff", "Healing Staff", "Destruction Staff",
        "Battle Axe", "Greatsword", "Sword", "Shield", "Dagger", "Mace", "Maul", "Axe", "Bow", "Staff",
        // 4. Armor & Monster Pieces
        "Pauldrons", "Pauldron", "Arm Cops", "Guards", "Bracers", "Gauntlets", "Gloves",
        "Sabatons", "Boots", "Shoes", "Greaves", "Breeches",
        "Cuirass", "Breastplate", "Jack", "Jerkin", "Robe", "Shirt",
        "Helmet", "Helm", "Visage", "Guise", "Mask", "Hood", "Crest", "Faceguard", "Hat", "Head",
        "Girdle", "Belt", "Sash", "Epaulets", "Shoulders",
        // 5. Jewelry
        "Necklace", "Amulet", "Choker", "Ring", "Band", "Loop",
        // 6. General Fluff
        "of the", "of", "the", "Arms", "Armor", "Vestments", "Vestment", "Garb", "Regalia", "Perfected", "Arm", "Genius", "Set", "(set)"
    ];

    function cleanString(s) {
        let sLower = s.toLowerCase();

        // 1. Strip all the fluff words out first so we can expose the true root word at the end of the string
        for (const gw of GEAR_WORDS) {
            let gwLower = gw.toLowerCase();

            sLower = sLower.split(` ${gwLower} `).join(" ");

            if (sLower.startsWith(`${gwLower} `)) {
                sLower = sLower.substring(gwLower.length + 1);
            }
            if (sLower.endsWith(` ${gwLower}`)) {
                sLower = sLower.substring(0, sLower.length - gwLower.length - 1);
            }
        }

        // 2. Now that suffixes like "Visage" are gone, strip out dangling possessives (e.g., "slimecraw's" -> "slimecraw")
        if (sLower.endsWith("'s")) {
            sLower = sLower.substring(0, sLower.length - 2);
        }

        // 3. Finally, strip all remaining interior apostrophes (e.g., "nerien'eth" -> "nerieneth")
        // This solves interior punctuation breaking regex word boundaries later on.
        sLower = sLower.replace(/'/g, "");

        return sLower.trim();
    }

    const TRAIT_MAP = {
        "0": "None", "1": "Powered", "2": "Charged", "3": "Precise", "4": "Infused", "5": "Defending", "6": "Training", "7": "Sharpened", "8": "Decisive", "9": "Intricate", "10": "Ornate",
        "11": "Sturdy", "12": "Impenetrable", "13": "Reinforced", "14": "Well-Fitted", "15": "Training", "16": "Infused", "17": "Exploration", "18": "Divines", "19": "Ornate", "20": "Intricate",
        "21": "Healthy", "22": "Arcane", "23": "Robust", "24": "Ornate", "25": "Nirnhoned", "26": "Nirnhoned", "27": "Swift", "28": "Harmony", "29": "Triune", "30": "Bloodthirsty", "31": "Protective", "32": "Infused", "33": "Intricate"
    };

    function decodeItemLink(link) {
        if (!link) return { level: 'Unknown', trait: 'Unknown', weight: 'Unknown' };
        let parts = link.split(':');
        // A valid ESO item link always has at least 22 components
        if (parts.length < 22) return { level: 'Unknown', trait: 'Unknown', weight: 'Unknown' };

        // Index 3: SubType, Index 4: InternalLevel
        let subType = parseInt(parts[3], 10);
        let internalLevel = parseInt(parts[4], 10);

        let levelStr = "Unknown";
        if (internalLevel === 50) {
            // It's a CP item. Derive CP from SubType based on ESO known values.
            // 308-317 & 363-370 are typically CP 160.
            if ((subType >= 308 && subType <= 317) || subType >= 360) {
                levelStr = "CP 160";
            } else if (subType >= 290 && subType <= 299) {
                levelStr = "CP 140";
            } else if (subType >= 272 && subType <= 281) {
                levelStr = "CP 130";
            } else if (subType >= 250 && subType <= 263) {
                levelStr = "CP 120";
            } else if (subType >= 229 && subType <= 245) {
                levelStr = "CP 110";
            } else if (subType >= 125 && subType <= 174) {
                // VR1-10 range is CP10-100, assuming roughly CP 10-100 
                levelStr = "CP 10-100";
            } else {
                levelStr = "CP 160"; // fallback
            }
        } else {
            levelStr = `Level ${internalLevel}`;
        }

        // The trait and weight aren't guaranteed to be perfectly isolated in these indices for dropped gear, 
        // as ESO's generic item links often omit unique enchant/trait data for the base object.
        // We will output "Base Item Link" if we cannot guarantee it.
        // For standard items, we won't output Trait/Weight as strictly unless requested.

        return {
            level: levelStr,
            trait: "Check in-game",
            weight: "Check in-game"
        };
    }

    function getOwnedItems(fileContent, accountFilter, serverFilter) {
        const ownedItems = [];
        let charMap = {};

        const normalizedFilter = accountFilter ? accountFilter.trim().toLowerCase() : "";
        if (!normalizedFilter) return { items: [], charMap: {} };
        const srvFilter = serverFilter ? serverFilter.trim().toLowerCase() : "eu";

        const lines = fileContent.split(/\r?\n/);
        
        // Stack to track dynamic structure descent
        let stack = [];
        let currentFrame = { key: "root", items: [], primitives: {}, skip: false };
        stack.push(currentFrame);
        
        // Massive data blocks not relevant to items
        const skipKeys = ["ignoredcharequipment", "collecthousedata", "companionidtoname", "companionnametoid", "housechestspace", "houseidtoname", "guildidtoname", "fontlist"];
        let skipDepth = 0;
        
        const DEBUG_LOCATIONS = false;

        for (let i = 0; i < lines.length; i++) {
            let line = lines[i].trim();
            if (!line) continue;

            let isBlockStart = line === "{" || line.endsWith("{");
            let isBlockEnd = line === "}" || line === "},";
            
            if (isBlockStart) {
                if (skipDepth > 0) {
                    skipDepth++;
                    continue;
                }
                
                let blockKey = "unknown";
                if (line === "{") {
                    if (i > 0) {
                        let prevLine = lines[i-1].trim();
                        let prevKeyMatch = prevLine.match(/^\["?([^\]"]+)"?\]\s*=$/);
                        if (prevKeyMatch) blockKey = prevKeyMatch[1];
                        else {
                            let varMatch = prevLine.match(/^([a-zA-Z0-9_]+)\s*=$/);
                            if (varMatch) blockKey = varMatch[1];
                        }
                    }
                } else { // line like ["something"] = {
                    let keyMatch = line.match(/^\["?([^\]"]+)"?\]\s*=\s*\{$/);
                    if (keyMatch) blockKey = keyMatch[1];
                    else {
                        let varMatch = line.match(/^([a-zA-Z0-9_]+)\s*=\s*\{$/);
                        if (varMatch) blockKey = varMatch[1];
                    }
                }
                
                let blockKeyLower = blockKey.toLowerCase();
                if (skipKeys.includes(blockKeyLower)) {
                    skipDepth = 1;
                    continue;
                }
                
                let newFrame = {
                    key: blockKey,
                    parent: currentFrame,
                    primitives: {},
                    itemLocations: [],
                    itemQuantity: 0
                };
                stack.push(newFrame);
                currentFrame = newFrame;
                continue;

            } else if (isBlockEnd) {
                if (skipDepth > 0) {
                    skipDepth--;
                    continue;
                }
                
                let poppedFrame = stack.pop();
                currentFrame = stack[stack.length - 1] || stack[0];
                
                if (poppedFrame.key === "CharIdToName") {
                    for (let [k, v] of Object.entries(poppedFrame.primitives)) {
                        charMap[k] = v.replace(/^"|"$/g, '');
                    }
                    if (DEBUG_LOCATIONS) console.log("[Worker] Parsed CharIdToName keys:", Object.keys(charMap).length, charMap);
                }
                else if (poppedFrame.primitives["filterType"]) {
                    let fType = parseInt(poppedFrame.primitives["filterType"], 10);
                    // 1 = Weapons, 2 = Armor, 25 = Jewelry
                    if ([1, 2, 25].includes(fType)) {
                        
                        let underAccount = false;
                        let underServer = false;
                        
                        for (let frame of stack) {
                            let fk = frame.key.toLowerCase();
                            if (fk.includes(normalizedFilter)) underAccount = true;
                            if (fk === srvFilter || fk === "$accountwide" || fk === `"$accountwide"`) underServer = true;
                        }
                        
                        // Treat as valid if correct account + (correct server OR accountwide)
                        if (underAccount && underServer) {
                            let itemName = poppedFrame.primitives["itemName"] ? poppedFrame.primitives["itemName"].replace(/^"|"$/g, '') : "Unknown";
                            let itemQualityVal = poppedFrame.primitives["itemQuality"];
                            let itemQuality = "Unknown";
                            if (itemQualityVal) {
                                itemQuality = QUALITY_MAP[itemQualityVal] || `Rank ${itemQualityVal}`;
                            }
                            
                            let itemLink = poppedFrame.key; 
                            if (itemLink.startsWith('"') && itemLink.endsWith('"')) {
                                itemLink = itemLink.substring(1, itemLink.length - 1);
                            }
                            if (!itemLink.includes(":item:")) {
                                if (poppedFrame.primitives["itemLink"]) {
                                    itemLink = poppedFrame.primitives["itemLink"].replace(/^"|"$/g, '');
                                }
                            }
                            
                            // Quality Filter Optimization
                            if (!["1", "2", "3"].includes(itemQualityVal)) {
                                let linkDetails = decodeItemLink(itemLink);
                                let qty = Math.max(1, poppedFrame.itemQuantity);
                                
                                let resolvedLocs = [];
                                for (let loc of poppedFrame.itemLocations) {
                                    if (charMap[loc]) resolvedLocs.push(charMap[loc]);
                                    else if (loc === "Bank") resolvedLocs.push("Bank");
                                    else if (loc === "CraftBag") resolvedLocs.push("Craft Bag");
                                    else resolvedLocs.push("Housing / Storage");
                                }
                                
                                let locString = resolvedLocs.length > 0 ? Array.from(new Set(resolvedLocs)).join(", ") : "Housing / Storage";
                                
                                for (let qi = 0; qi < qty; qi++) {
                                    ownedItems.push({
                                        name: itemName,
                                        quality: itemQuality,
                                        location: locString,
                                        linkDetails: linkDetails
                                    });
                                }
                            }
                        }
                    }
                }
                else if (currentFrame && currentFrame.key === "locations") {
                    // Frame's key was the location ID (e.g. 4680)
                    currentFrame.itemLocations.push(poppedFrame.key);
                    if (currentFrame.parent) {
                        currentFrame.parent.itemQuantity += poppedFrame.itemQuantity;
                    }
                }
                else if (poppedFrame.key === "bagSlot") {
                    let totalQty = 0;
                    for (let [k, v] of Object.entries(poppedFrame.primitives)) {
                        totalQty += parseInt(v, 10) || 0;
                    }
                    if (currentFrame) {
                        currentFrame.itemQuantity += totalQty;
                    }
                }
                else if (poppedFrame.key === "locations") {
                    if (currentFrame) {
                        // Pass up compiled locations list to Item Frame
                        currentFrame.itemLocations = currentFrame.itemLocations.concat(poppedFrame.itemLocations);
                    }
                }
                continue;
            }
            
            if (skipDepth > 0) continue;
            
            // Check for primitive mappings: ["key"] = "value",
            let eqIndex = line.indexOf('=');
            if (eqIndex !== -1) {
                let left = line.substring(0, eqIndex).trim();
                let right = line.substring(eqIndex + 1).trim();
                
                if (right !== "" && right !== "{") {
                    let pKey = left.replace(/^\["?|"?\]$/g, '');
                    if (right.endsWith(",")) right = right.substring(0, right.length - 1);
                    
                    currentFrame.primitives[pKey] = right;
                    
                    if (pKey === "$LastCharacterName") {
                        let charName = right.replace(/^"|"$/g, '');
                        if (currentFrame.key.match(/^\d+$/)) {
                            charMap[currentFrame.key] = charName;
                        }
                    }
                }
            }
        }

        return { items: ownedItems, charMap };
    }

    function parseEsoLuaData(luaContent, blacklistArray, accountFilter, serverFilter, esoSetsData) {
        const result = getOwnedItems(luaContent, accountFilter, serverFilter);
        const matchedSets = {};

        if (result === null) {
            throw new Error("AccountNotFound");
        }

        const items = result.items;
        const charMap = result.charMap;

        if (items.length === 0) {
            return { matchedSets, charMap };
        }

        // Map roots
        const setRootsMap = {};
        const sourceData = esoSetsData || (typeof ESO_SETS !== 'undefined' ? ESO_SETS : []);
        for (const s of sourceData) {
            const root = cleanString(s);
            if (root) {
                setRootsMap[root] = s;
            }
        }

        // Sort roots by length descending
        const sortedRoots = Object.keys(setRootsMap).sort((a, b) => b.length - a.length);

        // Pre-build regexes
        const compiledRoots = [];
        for (const root of sortedRoots) {
            const escapedRoot = root.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            // Safe cross-browser lookahead to ensure we match full words (simulates \b but supports apostrophes)
            // Javascript doesn't universally support lookbehind (?<!), so we use a leading non-word boundary or start of string
            const regex = new RegExp(`(?:^|[^a-zA-Z])${escapedRoot}(?![a-zA-Z])`, 'i');
            compiledRoots.push({ root, regex });
        }

        const arenaKeywords = ["the master's", "maelstrom", "vateshran", "asylum", "blackrose", "dragonstar"];

        for (const itemObj of items) {
            const itemName = itemObj.name;
            const itemQuality = itemObj.quality;

            // Check blacklist
            let isBlacklisted = false;
            if (blacklistArray && blacklistArray.length > 0) {
                for (const bw of blacklistArray) {
                    const escapedBw = bw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                    const bwRegex = new RegExp(`\\b${escapedBw}\\b`, 'i');
                    if (bwRegex.test(itemName)) {
                        isBlacklisted = true;
                        break;
                    }
                }
            }

            if (isBlacklisted) continue;

            const lowerName = itemName.toLowerCase();
            let isArena = false;
            for (const ak of arenaKeywords) {
                if (lowerName.includes(ak)) {
                    isArena = true;
                    break;
                }
            }

            if (isArena) {
                if (!matchedSets["Arena Weapons"]) {
                    matchedSets["Arena Weapons"] = [];
                }
                matchedSets["Arena Weapons"].push(itemObj);
                continue;
            }

            let itemRoot = cleanString(itemName);

            // Check if this item is secretly a differently named set (like Advancing Yokeda)
            if (ALIAS_MAP[itemRoot]) {
                itemRoot = cleanString(ALIAS_MAP[itemRoot]);
            }

            for (const { root, regex } of compiledRoots) {
                // reset regex index to safely test reused regex
                regex.lastIndex = 0;
                if (regex.test(itemRoot)) {
                    const actualSetName = setRootsMap[root];

                    if (!matchedSets[actualSetName]) {
                        matchedSets[actualSetName] = [];
                    }
                    matchedSets[actualSetName].push(itemObj);
                    break;
                }
            }
        }

        return { matchedSets, charMap };
    }

    // Web Worker Listener
    self.onmessage = function (e) {
        const { action, payload } = e.data;

        if (action === "PARSE_LUA") {
            try {
                const { luaContent, blacklist, accountFilter, serverFilter, esoSets } = payload;
                const parsedData = parseEsoLuaData(luaContent, blacklist, accountFilter, serverFilter, esoSets);
                self.postMessage({ status: 'SUCCESS', data: parsedData });
            } catch (err) {
                self.postMessage({ status: 'ERROR', message: err.message });
            }
        }
    };
};
