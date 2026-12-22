{
// ---------- Données fixes ----------
const GENS = [
  { n: 1, num: "I", games: "MH · MH G · Freedom", flag: "rathalos" },
  { n: 2, num: "II", games: "Dos · Freedom 2 · Freedom Unite", flag: "tigrex" },
  { n: 3, num: "III", games: "Tri · Portable 3rd · 3 Ultimate", flag: "lagiacrus" },
  { n: 4, num: "IV", games: "MH4 · 4 Ultimate", flag: "gore-magala" },
  { n: 5, num: "V", games: "Generations · Generations Ultimate", flag: "valstrax" },
  { n: 6, num: "VI", games: "World · Iceborne", flag: "nergigante" },
  { n: 7, num: "VII", games: "Rise · Sunbreak", flag: "magnamalo" },
  { n: 8, num: "VIII", games: "Wilds", flag: "arkveld" },
];

// Classes du wiki : identifiant (anglais), couleur de colonne, monstre emblème, nom français.
// Noms français : Mogapédia (« Type de Monstre ») et les textes officiels du jeu.
const CLASSES = [
  ["Neopteron", "#86a62b", "seltas-queen", "Neopteron"],
  ["Temnoceran", "#7a5c99", "nerscylla", "Temnoceran"],
  ["Bird Wyvern", "#d0852a", "yian-kut-ku", "Wyverne rapace"],
  ["Flying Wyvern", "#c63b2a", "rathalos", "Wyverne volante"],
  ["Piscine Wyvern", "#2f80b8", "plesioth", "Wyverne aquatique"],
  ["Fanged Wyvern", "#23958a", "zinogre", "Wyverne à crocs"],
  ["Brute Wyvern", "#875636", "deviljho", "Wyverne de terre"],
  ["Snake Wyvern", "#6a8936", "najarala", "Wyverne reptile"],
  ["Amphibian", "#3d9459", "tetsucabra", "Amphibien"],
  ["Leviathan", "#2c5aa0", "lagiacrus", "Léviathan"],
  ["Fanged Beast", "#b16a35", "rajang", "Bête à crocs"],
  ["Carapaceon", "#b24a5c", "shogun-ceanataur", "Carapaceon"],
  ["Cephalopod", "#8559be", "xu-wu", "Céphalopode"],
  ["Relict", "#5a6847", "leshen", "Relique"],
  ["Elder Dragon", "#a98a24", "kushala-daora", "Dragon ancien"],
  ["Autre", "#5f587a", "gore-magala", "Autre", "Other"],
  ["???", "#4a4f55", "omega-planetes", "???"],
  ["Herbivore", "#74944f", "aptonoth", "Herbivore"],
  ["Wingdrake", "#5a88a8", "mernos", "Wingdrake"],
  ["Fish", "#36889c", "gajau", "Poisson"],
].map(([name, col, emb, fr, en]) => ({ name, col, emb, label: { en: en || name, fr } }));
const CLASS_NAMES = new Set(CLASSES.map((c) => c.name)); // une classe absente (Lynian) n'a pas de colonne
// Colonnes du mode « Par élément » : éléments et afflictions infligés par le monstre (data.js : el),
// d'après l'infobox du wiki Fandom, jeux principaux seulement (tools/fetch_elements.py).
// Un monstre est dans chaque colonne qui le concerne. « Other » : un pouvoir propre au monstre, choisi à la
// main (virus de la frénésie, vent du Kushala Daora, effluve, feu infernal…) ; « None » : rien de tout cela.
const ELEMENTS = [
  ["Fire", "#c8402a", "rathalos", "Feu"],
  ["Water", "#2a86c8", "mizutsune", "Eau"],
  ["Thunder", "#c9961c", "zinogre", "Foudre"],
  ["Ice", "#4fa6c8", "velkhana", "Glace"],
  ["Dragon", "#6a2f7e", "deviljho", "Dragon"],
  ["Poison", "#8e52b8", "pukei-pukei", "Poison"],
  ["Paralysis", "#9c9a26", "khezu", "Paralysie"],
  ["Sleep", "#4a5aa8", "nightshade-paolumu", "Sommeil"],
  ["Blast", "#d97424", "brachydios", "Explosion"],
  ["Bleeding", "#9e2a3a", "odogaron", "Saignement"],
  ["Other", "#3f7a6e", "gore-magala", "Autre"],
  ["None", "#62676c", "diablos", "Sans élément", "No element"],
].map(([name, col, emb, fr, en]) => ({ name, col, emb, label: { en: en || name, fr } }));
const COLDEFS = [...CLASSES, ...ELEMENTS]; // toutes les colonnes possibles, pour retrouver un nom
// Classes regroupées dans la colonne « Autre ».
const CLASS_GROUP = { "Demi Elder": "Autre", "Construct": "Autre" };
// Reporte les choix faits avant le regroupement sur la colonne « Autre ».
// Anciennes catégories renommées : « Best weapon » a été fusionnée dans « Favorite weapon ».
const PICK_RENAME = { "x|bestweapon": "x|weapon", "x|bestweapon-m": "x|weapon-m" };

function migratePicks(picks) {
  const out = {};
  for (const [k, v] of Object.entries(picks)) {
    const m = /^(c\d+\||k\|)(.+)$/.exec(k);
    const nk = PICK_RENAME[k] || (m && CLASS_GROUP[m[2]] ? m[1] + CLASS_GROUP[m[2]] : k);
    if (!(nk in out) || nk === k) out[nk] = v;
  }
  return out;
}

// Modes de la grille : chacun choisit les types de monstres affichés (kinds), s'il ajoute les
// petits monstres (small) et ce que sont les colonnes (by : classes, ou « element »).
// Le sélecteur liste ce tableau. Types possibles : base, sub, rare, variant, deviant, crossover.
// Dans tous les modes, un monstre apparaît dans chaque génération où il est présent.
// « Sans doublon » n'est pas un mode : c'est un interrupteur (state.unique) valable pour tous.
const MODES = {
  standard: { kinds: ["base", "sub", "rare", "variant", "deviant"], small: false,
    name: { en: "By class", fr: "Par classe" },
    txt: { en: "Base species, subspecies, rare species, deviants and variants, sorted by monster class.",
           fr: "Espèces de base, sous-espèces, espèces rares, déviants et formes boostées, rangés par type de monstre." } },
  element: { kinds: ["base", "sub", "rare", "variant", "deviant"], small: false, by: "element",
    name: { en: "By element", fr: "Par élément" },
    txt: { en: "Columns are elements and ailments instead of monster classes: a monster sits in every column it inflicts (source: Monster Hunter Wiki on Fandom, main games only). \u201cOther\u201d holds powers of their own, like Gore Magala's virus or Kushala Daora's wind.",
           fr: "Les colonnes sont les éléments et les afflictions au lieu des types de monstres : un monstre est dans chaque colonne qu'il inflige (source : wiki Monster Hunter de Fandom, jeux principaux seulement). « Autre » regroupe les pouvoirs propres à certains monstres, comme le virus du Gore Magala ou le vent du Kushala Daora." } },
};
const DEFAULT_MODE = "element"; // mode sur lequel on arrive à la première visite

// Armes : identifiant, abréviation, nom anglais, nom français (Kiranico, Rise).
const WEAPONS = [
  ["gs", "GS", "Great Sword", "Grande épée"], ["ls", "LS", "Long Sword", "Épée longue"],
  ["sns", "SnS", "Sword and Shield", "Épée et bouclier"], ["db", "DB", "Dual Blades", "Lames doubles"],
  ["hm", "H", "Hammer", "Marteau"], ["hh", "HH", "Hunting Horn", "Corne de chasse"],
  ["lc", "L", "Lance", "Lance"], ["gl", "GL", "Gunlance", "Lancecanon"],
  ["sa", "SA", "Switch Axe", "Morpho-hache"], ["cb", "CB", "Charge Blade", "Volto-hache"],
  ["ig", "IG", "Insect Glaive", "Insectoglaive"], ["bow", "", "Bow", "Arc"],
  ["lbg", "LBG", "Light Bowgun", "Fusarbalète léger"], ["hbg", "HBG", "Heavy Bowgun", "Fusarbalète lourd"],
].map(([id, abbr, en, fr]) => ({ id, abbr, name: { en, fr }, img: `weapons/${id}.webp` })); // icônes blanches des armes (wiki Fandom)

const CATS = [
  // Ordre des cases : rôle du monstre dans les jeux, formes et silhouettes, ce que tu vis en chasse,
  // équipement, puis ton avis.
  { id: "raptor", t: { en: "Early-game leader", fr: "Leader de début de jeu" }, names: ["Velocidrome", "Gendrome", "Iodrome", "Giadrome", "Great Jaggi", "Great Baggi", "Great Wroggi", "Great Maccao", "Great Jagras", "Great Girros", "Great Izuchi"] },
  { id: "flagship", t: { en: "Flagship monster", fr: "Monstre de jaquette" }, names: ["Rathalos", "Kushala Daora", "Tigrex", "Nargacuga", "Lagiacrus", "Zinogre", "Brachydios", "Gore Magala", "Seregios", "Glavenus", "Valstrax", "Nergigante", "Velkhana", "Magnamalo", "Malzeno", "Arkveld"] },
  // Boss finaux de chaque jeu, d'après la liste de monsterhunterwiki.org donnée par l'utilisateur :
  // boss de l'histoire hors ligne, puis boss final en ligne ou d'après-jeu. Rangés par jeu ; le nombre
  // est la génération (ligne de la grille) dont on prend l'icône. Retirés à la demande de l'utilisateur :
  // Zorah Magdaros, Fatalis (Iceborne), Thunder Serpent Narwa, Arkveld et Gogmazios (Wilds). Dans MH4U, « Apex Seregios » est
  // un état de Seregios, qui n'est pas un monstre à part dans les données : on propose Seregios.
  { id: "final", t: { en: "Final boss", fr: "Boss final" }, groups: [
      [{ en: "MH", fr: "MH" }, ["Monoblos", "Lao-Shan Lung"], 1],
      [{ en: "MH G", fr: "MH G" }, ["Lao-Shan Lung", "Fatalis"], 1],
      [{ en: "Dos", fr: "Dos" }, ["Lunastra", "Crimson Fatalis"], 2],
      [{ en: "Freedom 2", fr: "Freedom 2" }, ["Tigrex", "Akantor"], 2],
      [{ en: "Freedom Unite", fr: "Freedom Unite" }, ["Akantor", "Ukanlos"], 2],
      [{ en: "Tri", fr: "Tri" }, ["Ceadeus", "Alatreon"], 3],
      [{ en: "Portable 3rd", fr: "Portable 3rd" }, ["Zinogre", "Amatsu"], 3],
      [{ en: "3 Ultimate", fr: "3 Ultimate" }, ["Ivory Lagiacrus", "Dire Miralis"], 3],
      [{ en: "MH4", fr: "MH4" }, ["Shagaru Magala", "Dalamadur"], 4],
      [{ en: "4 Ultimate", fr: "4 Ultimate" }, ["Seregios", "Rusted Kushala Daora", "Gogmazios"], 4],
      [{ en: "Generations", fr: "Generations" }, ["Glavenus", "Nakarkos"], 5],
      [{ en: "Generations Ultimate", fr: "Generations Ultimate" }, ["Valstrax", "Ahtal-Ka"], 5],
      [{ en: "World", fr: "World" }, ["Xeno'jiiva"], 6],
      [{ en: "Iceborne", fr: "Iceborne" }, ["Shara Ishvalda"], 6],
      [{ en: "Rise", fr: "Rise" }, ["Magnamalo", "Narwa the Allmother"], 7],
      [{ en: "Sunbreak", fr: "Sunbreak" }, ["Gaismagorm", "Primordial Malzeno"], 7],
      [{ en: "Wilds", fr: "Wilds" }, ["Zoh Shia"], 8],
    ] },
  { id: "calamity", t: { en: "Calamity", fr: "Calamité" }, names: ["Fatalis", "Crimson Fatalis", "Old Fatalis", "Alatreon", "Dire Miralis", "Safi'jiiva"] },
  { id: "colossal", t: { en: "Colossal monster", fr: "Monstre colossal" }, names: ["Lao-Shan Lung", "Ashen Lao-Shan Lung", "Yama Tsukami", "Shen Gaoren", "Jhen Mohran", "Hallowed Jhen Mohran", "Ceadeus", "Goldbeard Ceadeus", "Dah'ren Mohran", "Dalamadur", "Shah Dalamadur", "Gogmazios", "Zorah Magdaros", "Kulve Taroth", "Safi'jiiva", "Dire Miralis", "Fatalis", "Crimson Fatalis", "Old Fatalis", "Zoh Shia"] },
  { id: "squad", t: { en: "Best team", fr: "Meilleure équipe" }, groups: [
      [{ en: "Dos trio", fr: "Trio de Dos" }, ["Kushala Daora", "Teostra", "Chameleos"]],
      [{ en: "Fated Four (Generations)", fr: "Fated Four (Generations)" }, ["Astalos", "Gammoth", "Glavenus", "Mizutsune"]],
      [{ en: "Three Lords (Sunbreak)", fr: "Three Lords (Sunbreak)" }, ["Garangolm", "Lunagaron", "Malzeno"]],
      [{ en: "Wilds apexes", fr: "Apex de Wilds" }, ["Rey Dau", "Uth Duna", "Nu Udra", "Jin Dahaad"]],
    ] },
  { id: "sub", t: { en: "Subspecies", fr: "Sous-espèce" }, kind: "sub" },
  { id: "rare", t: { en: "Rare species", fr: "Espèce rare" }, kind: "rare" },
  { id: "boost", t: { en: "Variant", fr: "Forme boostée" }, kind: "variant" },
  { id: "deviant", t: { en: "Deviant", fr: "Déviant" }, kind: "deviant" },
  // Wyvernes de terre à silhouette de T-rex (sans Duramboros, Banbaro, Quematrice ni Rompopolo).
  { id: "trex", t: { en: "T-Rex like", fr: "T-Rex like" }, names: ["Anjanath", "Fulgur Anjanath", "Deviljho", "Savage Deviljho", "Glavenus", "Acidic Glavenus", "Hellblade Glavenus", "Brachydios", "Raging Brachydios", "Barroth", "Jade Barroth", "Uragaan", "Steel Uragaan", "Crystalbeard Uragaan", "Radobaan"] },
  { id: "pretty", t: { en: "Best design", fr: "Le plus beau design" }, all: true },
  { id: "scary", t: { en: "Most terrifying", fr: "Le plus terrifiant" }, all: true },
  { id: "fight", t: { en: "Favorite fight", fr: "Combat préféré" }, all: true },
  { id: "music", t: { en: "Best theme music", fr: "Meilleur thème musical" }, all: true },
  { id: "ecology", t: { en: "Favorite ecology", fr: "Écologie préférée" }, all: true },
  // L'arme que l'on joue : une seule case, avec les 14 types d'armes.
  { id: "mainweapon", t: { en: "Main weapon", fr: "Arme principale" }, weapons: true },
  // Deux cases côte à côte : le type d'arme (x|weapon) et le monstre dont elle vient (x|weapon-m).
  { id: "weapon", t: { en: "Favorite weapon", fr: "Arme préférée" }, pair: true },
  { id: "armor", t: { en: "Favorite armor set", fr: "Set d'armure préféré" }, all: true },
  { id: "gear", t: { en: "Favorite gear overall", fr: "Équipement préféré" }, all: true },
  { id: "overrated", t: { en: "Overrated", fr: "Surcoté" }, all: true },
  { id: "underrated", t: { en: "Underrated", fr: "Sous-estimé" }, all: true },
  { id: "overhated", t: { en: "Overhated", fr: "Trop détesté" }, all: true },
  { id: "mood", t: { en: "Same vibe as me", fr: "Même vibe que moi" }, all: true },
  { id: "monstie", t: { en: "My Monstie", fr: "Mon Monstie" }, all: true },
  { id: "live", t: { en: "If I had to live as a monster, it would be this one", fr: "Si je devais vivre en tant que monstre, ce serait lui" }, all: true },
];

// ---------- Textes de l'interface ----------
const LINKS_EN = 'Monster icons and classes: <a href="https://monsterhunterwiki.org/">The Monster Hunter Wiki</a> (CC BY-SA) and the <a href="https://monsterhunter.fandom.com/">Monster Hunter Wiki on Fandom</a>. French names: <a href="https://kiranico.com/">Kiranico</a> and <a href="https://mogapedia.fandom.com/fr/">Mogapédia</a>. Monster Hunter and its monsters belong to CAPCOM.';
const LINKS_FR = 'Icônes et classes des monstres : <a href="https://monsterhunterwiki.org/">The Monster Hunter Wiki</a> (CC BY-SA) et le <a href="https://monsterhunter.fandom.com/">Monster Hunter Wiki de Fandom</a>. Noms français : <a href="https://kiranico.com/">Kiranico</a> et <a href="https://mogapedia.fandom.com/fr/">Mogapédia</a>. Monster Hunter et ses monstres sont la propriété de CAPCOM.';
const I18N = {
  en: {
    docTitle: "Monster Hunter Favorites", h1: ["", "Monster Hunter", " Favorites"],
    lead: "Click a cell to pick your favorite monster for that generation and class. The trophies hold your favorite of each row and column.",
    mode: "MODE:", icons: "Icons", iconGame: "Per game", iconRecent: "Latest", iconEra: "Original",
    image: "Create image", copyPicks: "Copy my picks",
    unique: "No duplicates", uniqueInfo: "No duplicates: each monster can only be picked once in the grid (favorites don't count).",
    shotCta: "Create the image of my favorites", shotCtaLead: "Your grid and everything you voted for, in one image to save or share.",
    imgBest: "All-time favorite", imgLegend: "Design vote: never fought, or generation not played",
    imgStats: (f, c, k, n, mode) => `${f} / ${c} cells · ${k} / ${n} categories · Mode: ${mode}`,
    imgFoot: "Monster Hunter Favorites · inspired by the Ultimate Favorite Pokémon Picker", import: "Import", clearAll: "Clear all",
    langBtn: "Français", langAria: "Passer le site en français",
    gridLabel: "Favorites grid", loading: "Loading monsters…", loadError: "Couldn't load the monster list. Reload the page.",
    catsTitle: "Categories", catsLead: "Your favorites by theme, across every generation.",
    footer1: LINKS_EN,
    footer2: 'Unofficial fan site, inspired by the <a href="https://cajunavenger.github.io/">Ultimate Favorite Pokémon Picker</a>. Your picks stay in this browser.',
    search: "Search a monster",
    count: (f, c, k, n) => `<b>${f}</b> / ${c} cells · <b>${k}</b> / ${n} categories`,
    corner: "Your favorites", fav: "Favorite", slotWeapon: "Weapon", slotMonster: "Monster", like: "I like this monster", hate: "I hate this monster",
    hint: "Psst! Love a monster that didn't find a spot anywhere else? Don't worry, it gets its own cozy little place right here!",
    gen: (g) => `Generation ${g}`, noMonster: "no monster", choose: "pick",
    favGen: (g) => `Favorite of generation ${g}`, favCls: (c) => `Favorite · ${c}`, favAll: "Your all-time favorite",
    dupTip: " (picked more than once)", dupInfo: (names) => ` Picked more than once, outlined in red: ${names}.`,
    empty: "No monster here in this mode.", remove: "Remove",
    emptyRow: "Pick monsters in this row first: its favorite is chosen among them.",
    emptyCol: "Pick monsters in this column first: its favorite is chosen among them.",
    emptyAll: "Choose favorites in the Favorite row or column first: your all-time favorite is chosen among them.", close: "Close", cancel: "Cancel",
    usedAt: (g) => `already in ${g}`, usedTip: (where) => `already picked in ${where}`,
    copyTitle: "Copy my picks", copyText: "Keep this text to get your picks back later, or send it to someone.",
    copyArea: "Your picks as text", copy: "Copy", copied: "Copied.", copyBlocked: "Copy blocked: the text is selected, press Ctrl+C.",
    importTitle: "Import picks", importText: "Paste a text copied with “Copy my picks”. It will replace your current picks.",
    importArea: "Text to import", importBtn: "Import", importError: "This text doesn't look like an export from this page.",
    resetTitle: "Clear everything?", resetText: "All your grid and category picks will be cleared.", resetBtn: "Clear all",
    shotTitle: "Your image", shotWait: "Preparing the image…",
    shotFail: "The image couldn't be created here. Take a screenshot of the page instead.",
    shotAlt: "Image of your favorites", shotHint: "Right-click the image and choose “Save image as…”, or copy it.",
    download: "Download", copyImg: "Copy image", saved: "Image saved.", dlCancel: "Download cancelled.",
    dlFail: "Download isn't possible here: right-click the image to save it.",
    imgCopied: "Image copied.", imgCopyBlocked: "Copy blocked: right-click the image.",
    imgTitle: ["My ", "Monster Hunter", " favorites"], fileName: "monster-hunter-favorites.png",
    exportCols: ["Cell", "Pick", "Design vote"],
    dzBtn: "Brush: mark monsters you've never fought",
    dzText: "Never fought a monster, or want to vote for the design only? Click the brush, then click that monster or a generation number: those picks become votes for the design.",
    dzTextOn: "Click the monsters you've never fought, or a generation number if you never played it. Click the brush again when you're done.",
    notPlayed: "Not played", ghMark: (g, on) => (on ? `Generation ${g}: not played (click to undo)` : `Generation ${g}: mark as not played`),
    dzTip: " · never fought, design vote", yes: "yes",
  },
  fr: {
    docTitle: "Favoris Monster Hunter", h1: ["Favoris ", "Monster Hunter", ""],
    lead: "Clique une case pour choisir ton monstre préféré de cette génération et de cette classe. Les trophées gardent ton préféré de chaque ligne et de chaque colonne.",
    mode: "MODE :", icons: "Icônes", iconGame: "Du jeu", iconRecent: "Récentes", iconEra: "D'origine",
    image: "Créer l'image", copyPicks: "Copier mes choix",
    unique: "Sans doublon", uniqueInfo: "Sans doublon : chaque monstre ne peut être choisi qu'une fois dans la grille (les préférés ne comptent pas).",
    shotCta: "Créer l'image de mes favoris", shotCtaLead: "Ta grille et tout ce que tu as voté, dans une seule image à enregistrer ou partager.",
    imgBest: "Préféré absolu", imgLegend: "Vote au design : jamais affronté, ou génération pas jouée",
    imgStats: (f, c, k, n, mode) => `${f} / ${c} cases · ${k} / ${n} catégories · Mode : ${mode}`,
    imgFoot: "Favoris Monster Hunter · inspiré de l'Ultimate Favorite Pokémon Picker", import: "Importer", clearAll: "Tout effacer",
    langBtn: "English", langAria: "Switch the site to English",
    gridLabel: "Grille des favoris", loading: "Chargement des monstres…", loadError: "Impossible de charger la liste des monstres. Recharge la page.",
    catsTitle: "Catégories", catsLead: "Tes favoris par thème, toutes générations confondues.",
    footer1: LINKS_FR,
    footer2: 'Site de fan non officiel, inspiré de l\'<a href="https://cajunavenger.github.io/">Ultimate Favorite Pokémon Picker</a>. Tes choix restent dans ce navigateur.',
    search: "Chercher un monstre",
    count: (f, c, k, n) => `<b>${f}</b> / ${c} cases · <b>${k}</b> / ${n} catégories`,
    corner: "Tes favoris", fav: "Préféré", slotWeapon: "Arme", slotMonster: "Monstre", like: "J'aime ce monstre", hate: "Je déteste ce monstre",
    hint: "Psst ! Tu adores un monstre qui n'a pas trouvé sa place ailleurs ? Pas de panique, il a sa petite place rien que pour lui ici !",
    gen: (g) => `Génération ${g}`, noMonster: "aucun monstre", choose: "choisir",
    favGen: (g) => `Préféré de la génération ${g}`, favCls: (c) => `Préféré · ${c}`, favAll: "Ton préféré absolu",
    dupTip: " (choisi plusieurs fois)",
    dupInfo: (names, n) => ` Choisi${n > 1 ? "s" : ""} plusieurs fois, entouré${n > 1 ? "s" : ""} en rouge : ${names}.`,
    empty: "Aucun monstre ici dans ce mode.", remove: "Retirer",
    emptyRow: "Choisis d'abord des monstres dans cette ligne : son préféré se choisit parmi eux.",
    emptyCol: "Choisis d'abord des monstres dans cette colonne : son préféré se choisit parmi eux.",
    emptyAll: "Choisis d'abord des préférés dans la ligne ou la colonne « Préféré » : ton préféré absolu se choisit parmi eux.", close: "Fermer", cancel: "Annuler",
    usedAt: (g) => `déjà en ${g}`, usedTip: (where) => `déjà choisi en ${where}`,
    copyTitle: "Copier mes choix", copyText: "Garde ce texte pour retrouver tes choix plus tard, ou envoie-le à quelqu'un.",
    copyArea: "Texte de tes choix", copy: "Copier", copied: "Copié.", copyBlocked: "Copie bloquée : le texte est sélectionné, fais Ctrl+C.",
    importTitle: "Importer des choix", importText: "Colle ici un texte copié avec « Copier mes choix ». Il remplacera tes choix actuels.",
    importArea: "Texte à importer", importBtn: "Importer", importError: "Ce texte ne ressemble pas à un export de cette page.",
    resetTitle: "Tout effacer ?", resetText: "Tous tes choix de la grille et des catégories seront effacés.", resetBtn: "Tout effacer",
    shotTitle: "Ton image", shotWait: "Préparation de l'image…",
    shotFail: "L'image n'a pas pu être créée ici. Fais plutôt une capture d'écran de la page.",
    shotAlt: "Image de tes favoris", shotHint: "Fais un clic droit sur l'image puis « Enregistrer l'image sous… », ou copie-la.",
    download: "Télécharger", copyImg: "Copier l'image", saved: "Image enregistrée.", dlCancel: "Téléchargement annulé.",
    dlFail: "Téléchargement impossible ici : fais un clic droit sur l'image pour l'enregistrer.",
    imgCopied: "Image copiée.", imgCopyBlocked: "Copie bloquée : fais un clic droit sur l'image.",
    imgTitle: ["Mes favoris ", "Monster Hunter", ""], fileName: "favoris-monster-hunter.png",
    exportCols: ["Case", "Choix", "Vote au design"],
    dzBtn: "Pinceau : marquer les monstres jamais affrontés",
    dzText: "Tu n'as jamais affronté un monstre ou tu veux voter uniquement au design ? Clique sur le pinceau, puis sur ce monstre ou sur le numéro d'une génération : ces choix deviennent des votes au design.",
    dzTextOn: "Clique sur les monstres que tu n'as jamais affrontés, ou sur le numéro d'une génération si tu n'y as jamais joué. Reclique sur le pinceau quand tu as fini.",
    notPlayed: "Pas jouée", ghMark: (g, on) => (on ? `Génération ${g} : pas jouée (clique pour annuler)` : `Génération ${g} : marquer comme pas jouée`),
    dzTip: " · jamais affronté, vote au design", yes: "oui",
  },
};
const T = () => I18N[state.lang];
const L = (o) => o[state.lang] ?? o.en;                       // texte {en, fr}
const nameOf = (m) => (state.lang === "fr" && m.fr) || m.name; // nom du monstre dans la langue choisie
const clsLabel = (id) => { const c = COLDEFS.find((x) => x.name === id); return c ? L(c.label) : id; };
const wName = (w) => L(w.name);
// Pastille d'arme : abréviation et nom, ou le nom seul quand il n'y a pas d'abréviation (Arc).
// Icône de l'arme, avec son nom en dessous dans la fenêtre de choix (withName).
const wpnHTML = (w, size, withName) => `<span class="wpn"><img src="${esc(w.img)}" alt="${esc(wName(w))}" width="${size}" height="${size}">${withName ? `<span class="nm">${esc(wName(w))}</span>` : ""}</span>`;

const KEY = "mhfav-v1";
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// Colonnes « J'aime ce monstre » et « Je déteste ce monstre » : une case par génération (clés l1…, h1…),
// pour n'importe quel monstre de la ligne.
const HEART_D = "M12 21s-7.5-4.6-9.6-9.1C.9 8.6 2.8 4.5 6.6 4.5c2.2 0 3.7 1.2 5.4 3.1 1.7-1.9 3.2-3.1 5.4-3.1 3.8 0 5.7 4.1 4.2 7.4C19.5 16.4 12 21 12 21Z";
const CRACK_D = "M12.6 6.9 10.4 11l2.9 2-2.1 4.4";
const SPECIAL = [
  { id: "like", key: "l", col: "#c94f78",
    svg: `<svg class="spi" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="${HEART_D}"/></svg>` },
  { id: "hate", key: "h", col: "#4d3d5c",
    svg: `<svg class="spi" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="${HEART_D}"/><path d="${CRACK_D}" fill="none" stroke="#241a2b" stroke-width="2" stroke-linejoin="round"/></svg>` },
];
// « Jamais affronté » : un monstre marqué au pinceau devient un vote au design (comme le Shiny Charm).
const BRUSH_D = "M20.7 3.3a1 1 0 0 0-1.4 0L11 11.6l1.4 1.4 8.3-8.3a1 1 0 0 0 0-1.4ZM9.6 13c-1.9 0-3.3 1.4-3.3 3.3 0 1-.6 1.9-1.6 2.4 1 .9 2.3 1.3 3.6 1.3 2.6 0 4.6-2 4.6-4.6 0-.6-.1-1.1-.4-1.6L9.6 13Z";
const BRUSH = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="${BRUSH_D}"/></svg>`;
const isSpecialKey = (k) => /^[lh]\d+$/.test(k);
const isGridKey = (k) => k[0] === "c" || isSpecialKey(k);  // cases de la grille, hors trophées
const genOfKey = (k) => +(k[0] === "c" ? k.slice(1).split("|")[0] : k.slice(1));
const CUP = '<svg class="cup" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6 3h12v2h3v3a4 4 0 0 1-4 4h-.3A5 5 0 0 1 13 14.9V18h3v3H8v-3h3v-3.1A5 5 0 0 1 7.3 12H7a4 4 0 0 1-4-4V5h3V3Zm0 4H5v1a2 2 0 0 0 1 1.7V7Zm12 0v2.7A2 2 0 0 0 19 8V7h-1Z"/></svg>';

// ---------- État ----------
let M = [], byId = {}, byName = {};
let state = { v: 3, lang: "en", mode: DEFAULT_MODE, unique: false, icons: "game", picks: {}, unfought: [], unplayed: [] };
let marking = false; // pinceau actif : un clic sur un choix le marque au lieu d'ouvrir la fenêtre
const isUnfought = (m) => state.unfought.includes(m.id);
const cleanIds = (a) => (Array.isArray(a) ? [...new Set(a.filter((id) => typeof id === "string"))] : []);
const DZ = `<span class="dz" aria-hidden="true">${BRUSH}</span>`;
const dzBadge = (m) => (isUnfought(m) ? DZ : "");
// Générations pas jouées : chaque choix venant de leur ligne devient aussi un vote au design.
const cleanGens = (a) => (Array.isArray(a) ? [...new Set(a.map(Number).filter((n) => n >= 1 && n <= GENS.length))] : []);
const isUnplayed = (n) => state.unplayed.includes(n);
const isDz = (p) => !!(p && p.m && (isUnfought(p.m) || (p.row && isUnplayed(p.row))));
// Avant la v2, « Récentes » était le réglage par défaut : on passe alors à « Du jeu ».
const iconsOf = (s) => (s.v >= 2 && ["game", "recent", "era"].includes(s.icons)) ? s.icons : (s.icons === "era" ? "era" : "game");
// Un mode enregistré qui n'existe plus revient au mode par défaut.
const modeOf = (s) => (MODES[s.mode] ? String(s.mode) : s.mode === "unique" ? "standard" : DEFAULT_MODE);
// L'ancien mode « Sans doublon » devient l'interrupteur, avec le mode Standard.
const uniqueOf = (s) => s.mode === "unique" || s.unique === true;
const langOf = (s) => (s.lang === "fr" ? "fr" : "en");
let cellIdx = {}, cols = [];
let downloads = null;
// Hors de claude.ai (pas de window.claude), un lien <a download> suffit pour enregistrer l'image.
const linkDownload = !window.claude;

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.picks) return s;
  } catch (e) { /* stockage indisponible */ }
  return null;
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* rien */ }
}
window.claude?.hot?.snapshot?.(() => state);

// ---------- Monstres ----------
const okKind = (m) => { const md = MODES[state.mode]; return (md.small || m.size === "L") && md.kinds.includes(m.kind); };
const rowsOf = (m) => [...new Set([m.gen, ...m.in])];

// Chaque monstre suivi de ses formes (Rathalos, Rathalos azur…), dans l'ordre de la langue choisie.
function sortMonsters() {
  const KORD = { base: 0, sub: 1, rare: 2, variant: 3, deviant: 4, crossover: 5 };
  const fam = (m) => nameOf(m.base && byId[m.base] ? byId[m.base] : m);
  M.sort((a, b) => fam(a).localeCompare(fam(b), state.lang) || KORD[a.kind] - KORD[b.kind] || nameOf(a).localeCompare(nameOf(b), state.lang));
}

// ---------- Icônes ----------
// Une planche d'icônes par jeu (data.js : window.ATLAS) ; une icône = [génération, case].
let ATLAS = { cell: 72, cols: 12, files: {} };

// « Du jeu » : sur une ligne, l'icône du jeu de cette ligne ; ailleurs la plus récente.
// Tête de colonne (row = COL_TOP) : jamais l'icône de Rise (planche 7), à la demande de l'utilisateur.
// On prend la plus récente des autres jeux (ou la plus ancienne en mode « Original »).
const COL_TOP = "top", NO_TOP_GAME = 7;
function topRef(m) {
  const refs = Object.values(m.ic).filter((r) => r[0] !== NO_TOP_GAME).sort((a, b) => a[0] - b[0]);
  if (!refs.length) return state.icons === "era" ? m.first || m.latest : m.latest;
  return state.icons === "era" ? refs[0] : refs[refs.length - 1];
}
function iconRef(m, row) {
  if (!m.ic) return null;
  if (row === COL_TOP) return topRef(m);
  if (state.icons === "game" && row && m.ic[row]) return m.ic[row];
  if (state.icons === "era") return m.first || m.latest;
  return m.latest;
}
// Icône prête à afficher : {ref, tint} ou null (pas d'icône sur le wiki).
function iconOf(m, row) {
  const r = iconRef(m, row);
  if (r) return { ref: r, tint: "" };
  if (m.iconFrom && byId[m.iconFrom]) {
    const r2 = iconRef(byId[m.iconFrom], row);
    if (r2) return { ref: r2, tint: m.tint || "" };
  }
  return null;
}
function spriteStyle(ref, size) {
  const { cols, files } = ATLAS, i = ref[1];
  return `width:${size}px;height:${size}px;background:url('${files[ref[0]]}') -${(i % cols) * size}px -${Math.floor(i / cols) * size}px / ${cols * size}px auto no-repeat`;
}
// cls "emb" : emblème décoratif d'une case vide ; "flag" : décor d'en-tête de ligne.
function imgHTML(m, row, size, cls = "") {
  const ic = iconOf(m, row);
  if (!ic) return cls ? "" : `<span class="noicon">${esc(nameOf(m))}</span>`;
  const a11y = cls ? 'aria-hidden="true"' : `role="img" aria-label="${esc(nameOf(m))}"`;
  return `<span class="ico ${ic.tint} ${cls}" ${a11y} style="${spriteStyle(ic.ref, size)}"></span>`;
}

function buildIndex() {
  cellIdx = {};
  const byEl = MODES[state.mode].by === "element";
  for (const m of M) {
    if (!okKind(m)) continue;
    const where = byEl ? ((m.el || []).length ? m.el : ["None"]) : CLASS_NAMES.has(m.cls) ? [m.cls] : [];
    for (const c of where) for (const r of rowsOf(m)) (cellIdx[r + "|" + c] ||= []).push(m);
  }
  cols = (byEl ? ELEMENTS : CLASSES).filter((c) => GENS.some((g) => cellIdx[g.n + "|" + c.name]));
}
// Case de la grille du mode affiché : les cases d'un autre mode restent enregistrées mais à part.
const isLiveGridKey = (k) => isSpecialKey(k) || (k[0] === "c" && !!cellIdx[k.slice(1)]);

// Choix enregistré -> {m, row} ou {w}
function pickOf(key) {
  const v = state.picks[key];
  if (!v) return null;
  if (v.startsWith("w:")) { const w = WEAPONS.find((x) => x.id === v.slice(2)); return w ? { w } : null; }
  const [id, row] = v.split("@");
  return byId[id] ? { m: byId[id], row: +row || null } : null;
}
const pickName = (p) => (p ? (p.m ? nameOf(p.m) : wName(p.w)) : "");

// Mode « Sans doublon » : cases de la grille (hors trophées) où un monstre est déjà choisi.
const isUnique = () => !!state.unique;
function cellsWith(id, exceptKey) {
  return Object.keys(state.picks).filter((k) => isLiveGridKey(k) && k !== exceptKey && state.picks[k].split("@")[0] === id);
}
const cellLabel = (k) => {
  const g = T().gen(GENS[genOfKey(k) - 1].num);
  return isSpecialKey(k) ? `${g} · ${T()[k[0] === "l" ? "like" : "hate"]}` : `${g} · ${clsLabel(k.slice(1).split("|")[1])}`;
};

// ---------- Icônes des boutons de mode ----------
// « Par classe » : trois monstres sur la couleur de leur classe ; « Par élément » : feu, eau, foudre.
const EL_GLYPH = {
  Fire: "M12 2c.6 3.4 4.8 5.6 4.8 11a4.8 4.8 0 0 1-9.6 0c0-2.6 1.4-4 2.2-5.8.4 1.4 1 2.4 2 3 .6-2.8.6-5.4.6-8.2Z",
  Water: "M12 2.5C9 7 6.5 10.2 6.5 14a5.5 5.5 0 0 0 11 0c0-3.8-2.5-7-5.5-11.5Z",
  Thunder: "M13.5 2 5 13.5h5.5L9.5 22 19 10h-5.6l1.6-8Z",
};
const MODE_CLASS_ICONS = [["Flying Wyvern", "rathalos"], ["Fanged Wyvern", "zinogre"], ["Elder Dragon", "velkhana"]];
function modeTiles(md) {
  if (md.by === "element") {
    return Object.entries(EL_GLYPH).map(([n, d]) => `<i class="mt" style="--c:${ELEMENTS.find((e) => e.name === n).col}"><svg viewBox="0 0 24 24"><path fill="currentColor" d="${d}"/></svg></i>`).join("");
  }
  return MODE_CLASS_ICONS.map(([cn, mid]) => {
    const m = byId[mid], r = m && iconRef(m, COL_TOP);
    return `<i class="mt" style="--c:${CLASSES.find((c) => c.name === cn).col}">${r ? `<span class="ico" style="${spriteStyle(r, 38)}"></span>` : ""}</i>`;
  }).join("");
}

// ---------- Textes fixes de la page ----------
function renderStatic() {
  const t = T();
  document.documentElement.lang = state.lang;
  document.title = t.docTitle;
  $("h1").innerHTML = `${esc(t.h1[0])}<b>${esc(t.h1[1])}</b>${esc(t.h1[2])}`;
  for (const el of document.querySelectorAll("[data-t]")) el.textContent = t[el.dataset.t];
  for (const el of document.querySelectorAll("[data-t-html]")) el.innerHTML = t[el.dataset.tHtml]; // textes de ce fichier
  $("grid").setAttribute("aria-label", t.gridLabel);
  $("q").placeholder = t.search;
  $("q").setAttribute("aria-label", t.search);
  for (const seg of $("lang").querySelectorAll("[data-l]")) seg.classList.toggle("on", seg.dataset.l === state.lang);
  $("lang").setAttribute("aria-label", t.langAria);
  $("hintText").textContent = t.hint;
  // Boutons de mode : chacun montre trois petites têtes de colonne, comme dans la grille.
  $("modes").innerHTML = Object.entries(MODES).map(([id, md]) =>
    `<button type="button" role="radio" data-mode="${id}" aria-checked="${id === state.mode}"><span class="sw" aria-hidden="true">${modeTiles(md)}</span>${esc(L(md.name))}</button>`).join("");
}

// ---------- Grille ----------
function renderGrid() {
  const t = T(), g = $("grid");
  g.style.gridTemplateColumns = `var(--head) repeat(${SPECIAL.length + cols.length + 1}, var(--cell))`;
  let h = `<div class="corner">${esc(t.corner)}</div>`;
  for (const c of cols) {
    const e = byId[c.emb];
    h += `<div class="ch" style="--col:${c.col}">${e ? imgHTML(e, COL_TOP, 44) : ""}<span>${esc(L(c.label))}</span></div>`;
  }
  for (const s of SPECIAL) h += `<div class="ch sp" id="col-${s.id}" style="--col:${s.col}">${s.svg}<span>${esc(t[s.id])}</span></div>`;
  h += `<div class="ch trh">${CUP}<span>${esc(t.fav)}</span></div>`;

  for (const gen of GENS) {
    const f = byId[gen.flag];
    const fr = f && f.ic && (f.ic[gen.n] || f.latest); // le monstre de jaquette, dans l'icône de son jeu
    const np = isUnplayed(gen.n);
    const ghIn = `${fr ? `<span class="ico flag" aria-hidden="true" style="${spriteStyle(fr, 70)}"></span>` : ""}<span class="num">${gen.num}</span><span class="gm">${esc(gen.games)}${np ? `<span class="np">${esc(t.notPlayed)}</span>` : ""}</span>${np ? DZ : ""}`;
    h += marking
      ? `<button type="button" class="gh${np ? " unp" : ""}" data-gen="${gen.n}" aria-pressed="${np}" title="${esc(t.ghMark(gen.num, np))}">${ghIn}</button>`
      : `<div class="gh${np ? " unp" : ""}">${ghIn}</div>`;
    const any = cols.some((c) => cellIdx[gen.n + "|" + c.name]);
    for (const c of cols) h += cellHTML(`c${gen.n}|${c.name}`, c.col, byId[c.emb] ? imgHTML(byId[c.emb], gen.n, 56, "emb") : "", cellIdx[gen.n + "|" + c.name], `${t.gen(gen.num)} · ${L(c.label)}`, gen.n);
    for (const s of SPECIAL) h += cellHTML(s.key + gen.n, s.col, `<span class="emb spe" aria-hidden="true">${s.svg}</span>`, any, `${t.gen(gen.num)} · ${t[s.id]}`, gen.n);
    h += cellHTML(`g${gen.n}`, null, "", true, t.favGen(gen.num), gen.n, true);
  }
  h += `<div class="gh trg">${CUP}<span>${esc(t.fav)}</span></div>`;
  for (const c of cols) h += cellHTML(`k|${c.name}`, c.col, byId[c.emb] ? imgHTML(byId[c.emb], COL_TOP, 56, "emb") : "", true, t.favCls(L(c.label)), 0, true);
  for (const s of SPECIAL) h += `<div class="c off" aria-hidden="true"></div>`;
  h += cellHTML("all", null, "", true, t.favAll, 0, true);
  g.innerHTML = h;
  requestAnimationFrame(placeHint);
}

// Cale la bulle pour que la pointe de la flèche tombe au milieu de la colonne « J'aime ce monstre ».
function placeHint() {
  const col = $("col-like"), hint = $("hint");
  if (!col || !hint) return;
  const a = hint.querySelector(".arrow").getBoundingClientRect(), c = col.getBoundingClientRect();
  const cur = parseFloat(hint.style.marginLeft) || 0;
  const tip = a.left + a.width * (62 / 92); // pointe de la flèche : x = 62 dans le viewBox de 92
  hint.style.marginLeft = Math.max(0, cur + c.left + c.width / 2 - tip) + "px";
  hint.classList.add("placed");
}

// col : couleur de la colonne ; emb : décor d'une case vide.
function cellHTML(key, col, emb, cand, label, row, trophy) {
  const t = T();
  const style = col ? `--tint:color-mix(in srgb,${col} ${trophy ? 22 : 34}%,#15191c)` : "";
  if (!cand) return `<div class="c off" style="${style}" role="gridcell" aria-label="${esc(label)} : ${esc(t.noMonster)}"></div>`;
  const p = pickOf(key);
  const inner = p && p.m ? imgHTML(p.m, p.row || row || p.m.gen, 68) : emb;
  const name = p && p.m ? nameOf(p.m) : "";
  const dup = isUnique() && isGridKey(key) && p && p.m && cellsWith(p.m.id, key).length > 0;
  const dz = isDz(p);
  const tip = label + (name ? " : " + name : "") + (dz ? t.dzTip : "") + (dup ? t.dupTip : "");
  return `<button type="button" class="c${trophy ? " tr" : ""}${p ? " on" : ""}${dup ? " dup" : ""}" style="${style}" data-k="${esc(key)}" title="${esc(tip)}" aria-label="${esc(name ? tip : label + " : " + t.choose)}">${inner}${dz ? DZ : ""}</button>`;
}

// ---------- Catégories ----------
function renderCats() {
  const t = T();
  $("cats").innerHTML = CATS.map((cat) => {
    if (cat.pair) return pairHTML(cat);
    const p = pickOf("x|" + cat.id), title = L(cat.t);
    let inner = '<span class="ph" aria-hidden="true">+</span>';
    if (p && p.m) inner = imgHTML(p.m, p.m.gen, 84);
    if (p && p.w) inner = wpnHTML(p.w, 64);
    const nm = pickName(p), dz = isDz(p);
    return `<div class="cat"><h3>${esc(title)}</h3><button type="button" class="box${p ? " on" : ""}" data-k="x|${cat.id}" aria-label="${esc(title + " : " + (nm ? nm + (dz ? t.dzTip : "") : t.choose))}">${inner}${dz ? DZ : ""}</button><div class="pickname">${esc(nm)}</div></div>`;
  }).join("");
}

// Catégorie à deux cases (Meilleure arme) : l'arme à gauche, le monstre à droite.
function pairHTML(cat) {
  const t = T(), title = L(cat.t);
  const pw = pickOf("x|" + cat.id), pm = pickOf("x|" + cat.id + "-m");
  const dz = isDz(pm);
  const ph = (label) => `<span class="ph" aria-hidden="true">+</span><span class="phl">${esc(label)}</span>`;
  const bw = `<button type="button" class="box${pw ? " on" : ""}" data-k="x|${cat.id}" aria-label="${esc(title + " · " + t.slotWeapon + " : " + (pw ? pickName(pw) : t.choose))}">${pw && pw.w ? wpnHTML(pw.w, 64) : ph(t.slotWeapon)}</button>`;
  const bm = `<button type="button" class="box${pm ? " on" : ""}" data-k="x|${cat.id}-m" aria-label="${esc(title + " · " + t.slotMonster + " : " + (pm ? pickName(pm) + (dz ? t.dzTip : "") : t.choose))}">${pm && pm.m ? imgHTML(pm.m, pm.m.gen, 84) : ph(t.slotMonster)}${dz ? DZ : ""}</button>`;
  const nm = [pickName(pw), pickName(pm)].filter(Boolean).join(" · ");
  return `<div class="cat pair"><h3>${esc(title)}</h3><div class="pairbox">${bw}${bm}</div><div class="pickname">${esc(nm)}</div></div>`;
}

function renderCount() {
  const cells = Object.keys(cellIdx).length + SPECIAL.length * GENS.length;
  const filled = Object.keys(state.picks).filter((k) => (k[0] === "c" && cellIdx[k.slice(1)]) || isSpecialKey(k)).length;
  const cats = CATS.filter((c) => state.picks["x|" + c.id] || (c.pair && state.picks["x|" + c.id + "-m"])).length;
  $("count").innerHTML = T().count(filled, cells, cats, CATS.length);
}

// Barre du pinceau : texte selon l'état, nombre de votes au design parmi les monstres choisis.
function renderDz() {
  const t = T();
  $("dzbtn").setAttribute("aria-pressed", String(marking));
  $("dzbtn").setAttribute("aria-label", t.dzBtn);
  $("dzText").textContent = marking ? t.dzTextOn : t.dzText;
  document.body.classList.toggle("marking", marking);
}

function render() {
  renderStatic();
  if (!M.length) return; // pas de données : on garde le message d'erreur
  buildIndex();
  renderGrid();
  renderCats();
  renderCount();
  renderDz();
  for (const b of $("modes").querySelectorAll("[data-mode]")) b.setAttribute("aria-checked", String(b.dataset.mode === state.mode));
  $("iconset").value = state.icons;
  $("uniq")?.setAttribute("aria-checked", String(isUnique()));
  // Pas de texte explicatif sous les modes (retiré à la demande de l'utilisateur) : la ligne ne sert
  // qu'à l'interrupteur « Sans doublon », pour signaler les doublons faits avant de l'activer.
  let info = "";
  if (isUnique()) { // doublons faits avant d'activer l'interrupteur : on les signale sans rien effacer
    info = T().uniqueInfo;
    const ids = Object.keys(state.picks).filter(isLiveGridKey).map((k) => state.picks[k].split("@")[0]);
    const dups = [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))].filter((id) => byId[id]).map((id) => nameOf(byId[id]));
    if (dups.length) info += T().dupInfo(dups.join(", "), dups.length);
  }
  $("modeinfo").textContent = info;
  $("modeinfo").hidden = !info;
}

// ---------- Fenêtre de choix ----------
let curKey = null, opener = null;

function byGen(list) {
  return GENS.map((g) => [T().gen(g.num), list.filter((m) => m.gen === g.n).map((m) => ({ m, row: g.n }))])
    .filter(([, l]) => l.length);
}
const named = (names) => names.map((n) => byName[n]).filter(Boolean);
const allLarge = () => M.filter((m) => m.size === "L" || MODES[state.mode].small);

function specFor(key) {
  const t = T();
  if (key.startsWith("x|")) {
    const id = key.slice(2), slotM = id.endsWith("-m");
    const cat = CATS.find((c) => c.id === (slotM ? id.slice(0, -2) : id)), title = L(cat.t);
    if (cat.pair) return slotM ? { title: `${title} · ${t.slotMonster}`, groups: byGen(allLarge()) } : { title: `${title} · ${t.slotWeapon}`, weapons: true };
    if (cat.weapons) return { title, weapons: true };
    if (cat.groups) return { title, groups: cat.groups.map(([h, n, g]) => [L(h), named(n).map((m) => ({ m, row: g || m.gen }))]) };
    if (cat.names) return { title, groups: [["", named(cat.names).map((m) => ({ m, row: m.gen }))]] };
    const list = cat.kind ? M.filter((m) => m.kind === cat.kind && m.size === "L") : allLarge();
    return { title, groups: byGen(list) };
  }
  // Choix déjà faits dont la clé vérifie pred, dans l'ordre de la grille, sans doublon (même monstre, même ligne).
  const colRank = (k) => { const i = cols.findIndex((c) => k.endsWith("|" + c.name)); return i < 0 ? 99 : i; };
  const liveCol = (k) => cols.some((c) => k === "k|" + c.name);
  const picked = (pred) => {
    const seen = new Set();
    return Object.keys(state.picks).filter(pred)
      .sort((a, b) => genOfKey(a) - genOfKey(b) || colRank(a) - colRank(b))
      .map((k) => pickOf(k)).filter((p) => p && p.m)
      .map((p) => ({ m: p.m, row: p.row || p.m.gen }))
      .filter((it) => !seen.has(it.m.id + "@" + it.row) && seen.add(it.m.id + "@" + it.row));
  };
  if (isSpecialKey(key)) { // J'aime / Je déteste : tous les monstres de la ligne, rangés par classe
    const n = genOfKey(key), groups = [];
    for (const c of cols) groups.push([L(c.label), (cellIdx[n + "|" + c.name] || []).map((m) => ({ m, row: n }))]);
    return { title: cellLabel(key), groups };
  }
  if (key[0] === "c") {
    const [gen, cls] = key.slice(1).split("|");
    const g = GENS[+gen - 1];
    return { title: `${t.gen(g.num)} · ${clsLabel(cls)}`, groups: [["", (cellIdx[gen + "|" + cls] || []).map((m) => ({ m, row: +gen }))]] };
  }
  // Trophées : comme sur le site Pokémon, on choisit seulement parmi ce qui a déjà été voté.
  if (key[0] === "g") { // ligne : cases de la génération et « J'aime » (pas « Je déteste »)
    const n = +key.slice(1), g = GENS[n - 1];
    return { title: t.favGen(g.num), groups: [["", picked((k) => (k.startsWith(`c${n}|`) && isLiveGridKey(k)) || k === `l${n}`)]], empty: t.emptyRow };
  }
  if (key.startsWith("k|")) { // colonne : cases de la classe
    const cls = key.slice(2);
    return { title: t.favCls(clsLabel(cls)), groups: [["", picked((k) => k[0] === "c" && k.endsWith("|" + cls) && isLiveGridKey(k))]], empty: t.emptyCol };
  }
  // préféré absolu : parmi les trophées de la ligne et de la colonne « Préféré »
  return { title: t.favAll, groups: [["", picked((k) => k[0] === "g" || liveCol(k))]], empty: t.emptyAll };
}

// Texte de recherche : noms anglais et français, pour trouver un monstre dans les deux langues.
const searchText = (m) => esc(`${m.name} ${m.fr || ""}`.toLowerCase());

function openPicker(key, el) {
  const t = T();
  curKey = key; opener = el;
  const spec = specFor(key);
  $("dt").textContent = spec.title;
  const cur = state.picks[key] || "";
  let h = "", n = 0;
  if (spec.weapons) {
    h = `<div class="opts">${WEAPONS.map((w) => `<button type="button" class="tile${cur === "w:" + w.id ? " sel" : ""}" data-v="w:${w.id}" data-n="${esc((w.name.en + " " + w.name.fr).toLowerCase())}" title="${esc(wName(w))}">${wpnHTML(w, 52, true)}</button>`).join("")}</div>`;
    n = WEAPONS.length;
  } else {
    for (const [title, items] of spec.groups) {
      if (!items.length) continue;
      n += items.length;
      h += `<section>${title ? `<h4>${esc(title)}</h4>` : ""}<div class="opts">` + items.map(({ m, row }) => {
        const v = m.id + (key[0] === "x" ? "" : "@" + row);
        const nm = nameOf(m);
        const used = isUnique() && isGridKey(key) ? cellsWith(m.id, key) : [];
        if (used.length) {
          const g = GENS[genOfKey(used[0]) - 1].num;
          return `<button type="button" class="tile used" disabled data-v="${esc(v)}" data-n="${searchText(m)}" title="${esc(nm + " : " + t.usedTip(cellLabel(used[0])))}">${imgHTML(m, row, 68)}<span class="nm">${esc(nm)}</span><span class="at">${esc(t.usedAt(g))}</span></button>`;
        }
        return `<button type="button" class="tile${cur === v ? " sel" : ""}" data-v="${esc(v)}" data-n="${searchText(m)}" title="${esc(nm + (isUnfought(m) ? t.dzTip : ""))}">${imgHTML(m, row, 68)}<span class="nm">${esc(nm)}</span>${dzBadge(m)}</button>`;
      }).join("") + `</div></section>`;
    }
  }
  $("db").innerHTML = h || `<p class="empty">${esc(spec.empty || t.empty)}</p>`;
  $("q").value = "";
  $("q").hidden = n < 16;
  $("df").innerHTML = (cur ? `<button type="button" class="btn" data-act="clear">${esc(t.remove)}</button>` : "") + `<button type="button" class="btn" data-act="close">${esc(t.close)}</button>`;
  showOv();
  ($("q").hidden ? $("db").querySelector(".tile") || $("df").querySelector("button") : $("q")).focus();
}

function showOv() { $("ov").classList.add("show"); $("ov").setAttribute("aria-hidden", "false"); }
function closeOv() {
  $("ov").classList.remove("show"); $("ov").setAttribute("aria-hidden", "true");
  curKey = null;
  if (opener && document.contains(opener)) opener.focus();
}
function setPick(key, v) {
  if (v) state.picks[key] = v; else delete state.picks[key];
  save();
  render();
  opener = document.querySelector(`[data-k="${CSS.escape(key)}"]`);
}

// Dialogue simple (export, import, image, confirmation).
function dialog(title, body, buttons) {
  curKey = null;
  $("dt").textContent = title;
  $("q").hidden = true;
  $("db").innerHTML = body;
  $("df").innerHTML = buttons.map(([act, label, main]) => `<button type="button" class="btn${main ? " main" : ""}" data-act="${act}">${esc(label)}</button>`).join("");
  showOv();
  ($("df").querySelector(".main") || $("df").querySelector("button")).focus();
}

// ---------- Export / import ----------
function exportCode() {
  return JSON.stringify({ v: 3, mode: state.mode, unique: state.unique, icons: state.icons, picks: state.picks, unfought: state.unfought, unplayed: state.unplayed });
}
function importCode(txt) {
  const d = JSON.parse(txt);
  if (!d || typeof d.picks !== "object") throw new Error("format");
  const picks = {};
  for (const [k, v] of Object.entries(d.picks)) {
    if (typeof k !== "string" || typeof v !== "string") continue;
    const id = v.split("@")[0];
    if (byId[id] || (v.startsWith("w:") && WEAPONS.some((w) => "w:" + w.id === v))) picks[k] = v;
  }
  state = { v: 3, lang: state.lang, mode: MODES[d.mode] ? String(d.mode) : d.mode === "unique" ? "standard" : state.mode, unique: uniqueOf(d), icons: iconsOf(d), picks: migratePicks(picks), unfought: cleanIds(d.unfought).filter((id) => byId[id]), unplayed: cleanGens(d.unplayed) };
  save();
  render();
}

// ---------- Image ----------
const imgCache = {};
// Essaie d'abord en CORS pour que le canvas reste exportable, sinon en chargement simple.
// Images du canevas. Sur claude.ai, les fichiers de l'artifact ne permettent pas la lecture par script :
// une planche chargée telle quelle « verrouille » le canevas et l'export PNG échoue. On prend donc d'abord
// sa copie en data: URI, livrée par un fichier .js (atlas/<jeu>.js, weapons/all.js : tools/inline_images.py).
const scriptCache = {};
function loadScript(src) {
  return scriptCache[src] ||= new Promise((res) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = () => res(true);
    s.onerror = () => res(false);
    document.head.appendChild(s);
  });
}
async function dataUriOf(src) {
  const key = src.replace(/^.*?(?=(atlas|weapons)\/)/, ""); // « atlas/MHF.webp »
  const js = key.startsWith("weapons/") ? "weapons/all.js" : key.replace(/\.webp$/, ".js");
  if (!window.MH_IMG?.[key]) await loadScript(js);
  return window.MH_IMG?.[key] || null;
}
function loadImg(src) {
  const once = (url, cors) => new Promise((res) => {
    const i = new Image();
    if (cors) i.crossOrigin = "anonymous";
    i.onload = () => res(i);
    i.onerror = () => res(null);
    i.src = url;
  });
  return imgCache[src] ||= dataUriOf(src)
    .then((d) => (d ? once(d, false) : null))
    .then((i) => i || once(src, true))
    .then((i) => i || once(src, false));
}
function mix(hex, pct) {
  const a = parseInt(hex.slice(1), 16), b = 0x15191c, p = pct / 100;
  const ch = (s) => Math.round(((a >> s) & 255) * p + ((b >> s) & 255) * (1 - p));
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}
function wrap(ctx, text, maxW) {
  const words = text.split(" "), lines = [];
  let line = "";
  for (const w of words) {
    const t = line ? line + " " + w : w;
    if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
  }
  if (line) lines.push(line);
  return lines;
}
const TINT_FILTER = { crimson: "sepia(1) saturate(6) hue-rotate(-40deg) brightness(.85)", white: "grayscale(1) brightness(2.2) contrast(.85)" };

// Badge « vote au design » : rond jaune et pinceau, centré en (cx, cy), de rayon r.
function drawBrushBadge(ctx, cx, cy, r) {
  ctx.save();
  ctx.fillStyle = "#ffe9a8";
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  const s = r * 1.3 / 24;
  ctx.translate(cx - 12 * s, cy - 12 * s); ctx.scale(s, s);
  ctx.fillStyle = "#3a2610"; ctx.fill(new Path2D(BRUSH_D));
  ctx.restore();
}

// Cœur (J'aime) ou cœur brisé (Je déteste), dessiné à la taille s.
function drawHeart(ctx, x, y, s, broken, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 24, s / 24);
  ctx.fillStyle = color;
  ctx.fill(new Path2D(HEART_D));
  if (broken) { ctx.strokeStyle = "#241a2b"; ctx.lineWidth = 2; ctx.lineJoin = "round"; ctx.stroke(new Path2D(CRACK_D)); }
  ctx.restore();
}

async function drawIcon(ctx, m, row, x, y, s) {
  const ic = iconOf(m, row);
  if (!ic) {
    ctx.fillStyle = "#3a1212"; ctx.fillRect(x, y, s, s);
    ctx.fillStyle = "#f3d6c8"; ctx.font = "700 12px Cinzel, serif"; ctx.textAlign = "center";
    wrap(ctx, nameOf(m), s - 6).forEach((l, i, a) => ctx.fillText(l, x + s / 2, y + s / 2 + (i - (a.length - 1) / 2) * 14 + 4));
    return;
  }
  const img = await loadImg(ATLAS.files[ic.ref[0]]);
  if (!img) return;
  ctx.save();
  if (ic.tint) ctx.filter = TINT_FILTER[ic.tint];
  const { cell, cols } = ATLAS, i = ic.ref[1];
  ctx.drawImage(img, (i % cols) * cell, Math.floor(i / cols) * cell, cell, cell, x, y, s, s);
  ctx.restore();
}

// Rectangle arrondi (rectangle simple si le navigateur ne sait pas l'arrondir).
function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
}
// Icône d'arme centrée dans un carré de côté s.
async function drawWeapon(ctx, w, x, y, s) {
  const img = await loadImg(w.img);
  if (!img) return;
  const k = s / Math.max(img.naturalWidth, img.naturalHeight), iw = img.naturalWidth * k, ih = img.naturalHeight * k;
  ctx.drawImage(img, x + (s - iw) / 2, y + (s - ih) / 2, iw, ih);
}

// Image à partager : en-tête (titre, compteurs, préféré absolu), grille, puis seulement les catégories votées.
async function makeImage() {
  const t = T();
  await document.fonts.ready;
  const C = 72, G = 2, HEAD = 150, HH = 88, P = 32, TOP = 156;
  const gcols = [...cols.map((c) => ({ c })), ...SPECIAL.map((s) => ({ s }))]; // colonnes, sans les trophées
  const nc = gcols.length + 1;
  const gridW = HEAD + nc * (C + G), gridH = HH + (GENS.length + 1) * (C + G);
  const W = Math.max(gridW + P * 2, 980);
  const ox = P + Math.round((W - P * 2 - gridW) / 2), oy = TOP;

  // catégories votées (une catégorie à deux cases compte si l'une des deux est remplie)
  const voted = CATS.map((cat) => ({ cat, picks: cat.pair ? [pickOf("x|" + cat.id), pickOf("x|" + cat.id + "-m")] : [pickOf("x|" + cat.id)] }))
    .filter((v) => v.picks.some(Boolean));
  const CW = 170, CH = 238, CG = 14;
  const per = Math.max(2, Math.floor((W - P * 2 + CG) / (CW + CG)));
  const slots = [];
  let si = 0;
  for (const v of voted) {
    if (v.cat.pair && si % per === per - 1) si++; // une carte double n'est pas coupée en fin de ligne
    slots.push(si);
    si += v.cat.pair ? 2 : 1;
  }
  const catRows = Math.ceil(si / per);
  const catsX = P + Math.round((W - P * 2 - (per * (CW + CG) - CG)) / 2);
  const anyDz = Object.keys(state.picks).some((k) => isDz(pickOf(k))) || state.unplayed.length > 0;
  const legendH = anyDz ? 40 : 0;
  const catsTop = oy + gridH + legendH + 44;
  const catsH = voted.length ? 64 + catRows * (CH + CG) : 0;
  const H = catsTop + catsH + 64;

  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d");
  ctx.fillStyle = "#15191c"; ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W * 0.82, 0, 10, W * 0.82, 0, 520);
  glow.addColorStop(0, "rgba(120,40,26,.55)"); glow.addColorStop(1, "rgba(120,40,26,0)");
  ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);

  // en-tête : titre et compteurs à gauche
  ctx.textBaseline = "alphabetic"; ctx.textAlign = "left";
  ctx.font = "900 44px Cinzel, serif";
  let tx = P;
  t.imgTitle.forEach((part, i) => {
    ctx.fillStyle = i === 1 ? "#e0482f" : "#ece6da";
    ctx.fillText(part, tx, 72);
    tx += ctx.measureText(part).width;
  });
  const cells = Object.keys(cellIdx).length + SPECIAL.length * GENS.length;
  const filled = Object.keys(state.picks).filter((k) => (k[0] === "c" && cellIdx[k.slice(1)]) || isSpecialKey(k)).length;
  ctx.fillStyle = "#a9a397"; ctx.font = "500 18px 'Barlow Semi Condensed', sans-serif";
  ctx.fillText(t.imgStats(filled, cells, voted.length, CATS.length, L(MODES[state.mode].name)), P, 108);

  // en-tête : préféré absolu à droite
  const best = pickOf("all");
  if (best && best.m) {
    const S = 112, bx = W - P - S, by = 20;
    rrect(ctx, bx - 4, by - 4, S + 8, S + 8, 14); ctx.fillStyle = "#2a2516"; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = "#d9b75a"; ctx.stroke();
    await drawIcon(ctx, best.m, best.row || best.m.gen, bx + 4, by + 4, S - 8);
    if (isDz(best)) drawBrushBadge(ctx, bx + S - 12, by + 12, 12);
    ctx.textAlign = "right";
    ctx.fillStyle = "#d9b75a"; ctx.font = "700 15px 'Barlow Semi Condensed', sans-serif";
    if ("letterSpacing" in ctx) ctx.letterSpacing = "2px";
    ctx.fillText(t.imgBest.toUpperCase(), bx - 22, by + 44);
    if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
    ctx.fillStyle = "#ece6da"; ctx.font = "700 30px Cinzel, serif";
    ctx.fillText(nameOf(best.m), bx - 22, by + 82);
    ctx.textAlign = "left";
  }

  // grille
  rrect(ctx, ox - 6, oy - 6, gridW + 10, gridH + 10, 12); ctx.fillStyle = "#0b0d0f"; ctx.fill();
  ctx.fillStyle = "#1f2529"; ctx.fillRect(ox, oy, HEAD - G, HH);
  ctx.fillStyle = "#ece6da"; ctx.font = "700 18px Cinzel, serif"; ctx.textAlign = "center";
  wrap(ctx, t.corner, HEAD - 20).forEach((l, j, a) => ctx.fillText(l, ox + HEAD / 2, oy + HH / 2 + 6 + (j - (a.length - 1) / 2) * 22));
  ctx.font = "700 13px 'Barlow Semi Condensed', sans-serif";
  for (let i = 0; i < nc; i++) {
    const x = ox + HEAD + i * (C + G), gc = gcols[i];
    ctx.fillStyle = gc ? (gc.s || gc.c).col : "#5a4a1c"; ctx.fillRect(x, oy, C, HH);
    if (gc && gc.c && byId[gc.c.emb]) await drawIcon(ctx, byId[gc.c.emb], COL_TOP, x + 14, oy + 4, 44);
    if (gc && gc.s) drawHeart(ctx, x + 21, oy + 6, 30, gc.s.id === "hate", "#fff");
    ctx.fillStyle = "#fff";
    const label = gc ? (gc.s ? t[gc.s.id] : L(gc.c.label)) : t.fav;
    wrap(ctx, label, C - 6).forEach((l, j, a) => ctx.fillText(l, x + C / 2, oy + HH - 8 - (a.length - 1 - j) * 14));
  }
  const rowsDef = [...GENS.map((g) => ({ g })), { trophy: true }];
  for (let r = 0; r < rowsDef.length; r++) {
    const y = oy + HH + G + r * (C + G), rd = rowsDef[r];
    ctx.fillStyle = rd.trophy ? "#2a2516" : "#101315"; ctx.fillRect(ox, y, HEAD - G, C);
    ctx.textAlign = "left";
    if (rd.g) {
      ctx.fillStyle = "#ece6da"; ctx.font = "900 26px Cinzel, serif"; ctx.fillText(rd.g.num, ox + 10, y + 34);
      if (isUnplayed(rd.g.n)) drawBrushBadge(ctx, ox + HEAD - 18, y + 14, 10);
      ctx.fillStyle = "#a9a397"; ctx.font = "500 12px 'Barlow Semi Condensed', sans-serif";
      wrap(ctx, rd.g.games, HEAD - 20).slice(0, 2).forEach((l, j) => ctx.fillText(l, ox + 10, y + 52 + j * 13));
    } else {
      ctx.fillStyle = "#d9b75a"; ctx.font = "700 16px 'Barlow Semi Condensed', sans-serif"; ctx.fillText(t.fav, ox + 10, y + C / 2 + 6);
    }
    for (let i = 0; i < nc; i++) {
      const x = ox + HEAD + i * (C + G), gc = gcols[i], c = gc && gc.c, s = gc && gc.s;
      let key, has;
      if (rd.g) {
        key = s ? s.key + rd.g.n : c ? `c${rd.g.n}|${c.name}` : `g${rd.g.n}`;
        has = c ? !!cellIdx[rd.g.n + "|" + c.name] : true;
      } else { key = s ? "" : c ? `k|${c.name}` : "all"; has = !s; }
      ctx.fillStyle = !has ? "#181c1f" : gc ? mix((s || c).col, rd.trophy ? 22 : 34) : "#2a2516";
      ctx.fillRect(x, y, C, C);
      const p = pickOf(key);
      if (p && p.m) {
        await drawIcon(ctx, p.m, p.row || (rd.g && rd.g.n) || p.m.gen, x + 2, y + 2, C - 4);
        if (isDz(p)) drawBrushBadge(ctx, x + C - 14, y + 14, 11);
      }
    }
  }

  // légende du pinceau, seulement s'il a servi
  if (anyDz) {
    const ly = oy + gridH + 30;
    drawBrushBadge(ctx, ox + 10, ly - 5, 10);
    ctx.textAlign = "left"; ctx.fillStyle = "#a9a397"; ctx.font = "500 15px 'Barlow Semi Condensed', sans-serif";
    ctx.fillText(t.imgLegend, ox + 28, ly);
  }

  // catégories votées, en cartes
  if (voted.length) {
    ctx.textAlign = "left"; ctx.fillStyle = "#ece6da"; ctx.font = "900 30px Cinzel, serif";
    ctx.fillText(t.catsTitle, catsX, catsTop + 30);
    const S = 104; // case de l'icône
    const drawPick = async (p, x, y) => {
      rrect(ctx, x, y, S, S, 10); ctx.fillStyle = "#12161a"; ctx.fill();
      if (p && p.m) {
        await drawIcon(ctx, p.m, p.row || p.m.gen, x + 4, y + 4, S - 8);
        if (isDz(p)) drawBrushBadge(ctx, x + S - 12, y + 12, 12);
      }
      if (p && p.w) await drawWeapon(ctx, p.w, x + 16, y + 16, S - 32);
    };
    for (let i = 0; i < voted.length; i++) {
      const { cat, picks } = voted[i];
      const x = catsX + (slots[i] % per) * (CW + CG), y = catsTop + 64 + Math.floor(slots[i] / per) * (CH + CG);
      const cw = cat.pair ? CW * 2 + CG : CW;
      rrect(ctx, x, y, cw, CH, 14); ctx.fillStyle = "#1c2226"; ctx.fill();
      ctx.lineWidth = 1; ctx.strokeStyle = "#2c343a"; ctx.stroke();
      // titre de la catégorie
      ctx.textAlign = "center"; ctx.fillStyle = "#d9b75a"; ctx.font = "700 14px 'Barlow Semi Condensed', sans-serif";
      const tl = wrap(ctx, L(cat.t), cw - 20).slice(0, 3);
      tl.forEach((l, j) => ctx.fillText(l, x + cw / 2, y + 26 + j * 17 + (3 - tl.length) * 8.5));
      // icône(s)
      const iy = y + 76;
      if (cat.pair) {
        await drawPick(picks[0], x + cw / 2 - S - 8, iy);
        await drawPick(picks[1], x + cw / 2 + 8, iy);
      } else await drawPick(picks[0], x + (cw - S) / 2, iy);
      // nom du choix
      ctx.fillStyle = "#ece6da"; ctx.font = "600 16px 'Barlow Semi Condensed', sans-serif";
      const nm = picks.map(pickName).filter(Boolean).join(" · ");
      wrap(ctx, nm, cw - 16).slice(0, 2).forEach((l, j) => ctx.fillText(l, x + cw / 2, iy + S + 24 + j * 18));
    }
  }

  // pied
  ctx.textAlign = "center"; ctx.fillStyle = "#6f6a61"; ctx.font = "500 14px 'Barlow Semi Condensed', sans-serif";
  ctx.fillText(t.imgFoot, W / 2, H - 26);
  return new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error("toBlob"))), "image/png"));
}

let shotBlob = null, shotUrl = "";
async function showShot() {
  const t = T();
  dialog(t.shotTitle, `<p class="msg">${esc(t.shotWait)}</p>`, [["close", t.close]]);
  try {
    shotBlob = await makeImage();
  } catch (e) {
    $("db").innerHTML = `<p class="msg">${esc(t.shotFail)}</p>`;
    return;
  }
  if (shotUrl) URL.revokeObjectURL(shotUrl);
  shotUrl = URL.createObjectURL(shotBlob);
  const canDl = !!downloads || linkDownload;
  $("db").innerHTML = `<img class="shot" src="${shotUrl}" alt="${esc(t.shotAlt)}"><p class="msg" id="shotmsg">${canDl ? "" : esc(t.shotHint)}</p>`;
  const btns = [];
  if (canDl) btns.push(["dl", t.download, true]);
  btns.push(["copyimg", t.copyImg, !canDl], ["close", t.close]);
  $("df").innerHTML = btns.map(([act, label, main]) => `<button type="button" class="btn${main ? " main" : ""}" data-act="${act}">${esc(label)}</button>`).join("");
}

// ---------- Évènements ----------
document.addEventListener("click", async (e) => {
  const t = T();
  const gh = e.target.closest(".gh[data-gen]");
  if (gh && marking) { // pinceau sur une génération : pas jouée / jouée
    const n = +gh.dataset.gen;
    state.unplayed = isUnplayed(n) ? state.unplayed.filter((x) => x !== n) : [...state.unplayed, n];
    save(); render();
    document.querySelector(`.gh[data-gen="${n}"]`)?.focus();
    return;
  }
  const cell = e.target.closest("[data-k]");
  if (cell && !$("ov").contains(cell)) {
    if (marking) { // pinceau : marque ou démarque le monstre de cette case
      const p = pickOf(cell.dataset.k);
      if (p && p.m) {
        const id = p.m.id;
        state.unfought = isUnfought(p.m) ? state.unfought.filter((x) => x !== id) : [...state.unfought, id];
        save(); render();
        document.querySelector(`[data-k="${CSS.escape(cell.dataset.k)}"]`)?.focus();
      }
      return;
    }
    openPicker(cell.dataset.k, cell); return;
  }
  const tile = e.target.closest(".tile[data-v]");
  if (tile && curKey && !tile.disabled) { const k = curKey; closeOv(); setPick(k, tile.dataset.v); opener?.focus(); return; }
  const act = e.target.closest("[data-act]")?.dataset.act;
  if (!act) { if (e.target === $("ov")) closeOv(); return; }
  if (act === "close") closeOv();
  if (act === "clear" && curKey) { const k = curKey; closeOv(); setPick(k, null); opener?.focus(); }
  if (act === "copy") {
    const ta = $("code");
    try { await navigator.clipboard.writeText(ta.value); $("cmsg").textContent = t.copied; }
    catch (err) { ta.select(); $("cmsg").textContent = t.copyBlocked; }
  }
  if (act === "doimport") {
    try { importCode($("code").value.trim()); closeOv(); }
    catch (err) { $("cmsg").textContent = t.importError; }
  }
  if (act === "doreset") { state.picks = {}; state.unfought = []; state.unplayed = []; save(); render(); closeOv(); }
  if (act === "dl" && shotBlob && !downloads) { // hors de claude.ai (GitHub Pages…) : simple lien de téléchargement
    const a = document.createElement("a");
    a.href = shotUrl; a.download = t.fileName;
    document.body.appendChild(a); a.click(); a.remove();
  } else if (act === "dl" && shotBlob) {
    try { await downloads.save({ filename: t.fileName, data: shotBlob }); $("shotmsg").textContent = t.saved; }
    catch (err) { $("shotmsg").textContent = err && err.code === "declined" ? t.dlCancel : t.dlFail; }
  }
  if (act === "copyimg" && shotBlob) {
    try { await navigator.clipboard.write([new ClipboardItem({ "image/png": shotBlob })]); $("shotmsg").textContent = t.imgCopied; }
    catch (err) { $("shotmsg").textContent = t.imgCopyBlocked; }
  }
});

$("q").addEventListener("input", () => {
  const q = $("q").value.trim().toLowerCase();
  for (const t of $("db").querySelectorAll(".tile")) t.hidden = !!q && !t.dataset.n.includes(q);
  for (const s of $("db").querySelectorAll("section")) s.hidden = !s.querySelector(".tile:not([hidden])");
});
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if ($("ov").classList.contains("show")) closeOv();
  else if (marking) { marking = false; render(); $("dzbtn").focus(); }
});
$("dzbtn").addEventListener("click", () => { marking = !marking; render(); });
$("lang").addEventListener("click", () => {
  state.lang = state.lang === "fr" ? "en" : "fr";
  save();
  sortMonsters();
  render();
  $("lang").focus();
});
function setMode(id) {
  if (!MODES[id] || id === state.mode) return;
  state.mode = id; save(); render();
  $("modes").querySelector(`[data-mode="${id}"]`)?.focus();
}
$("modes").addEventListener("click", (e) => { const b = e.target.closest("[data-mode]"); if (b) setMode(b.dataset.mode); });
$("modes").addEventListener("keydown", (e) => { // flèches : mode précédent / suivant
  const ids = Object.keys(MODES), d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (!d) return;
  e.preventDefault();
  setMode(ids[(ids.indexOf(state.mode) + d + ids.length) % ids.length]);
});
$("uniq")?.addEventListener("click", () => { state.unique = !state.unique; save(); render(); });
$("iconset").addEventListener("change", () => { state.icons = $("iconset").value; save(); render(); });
$("exp").addEventListener("click", () => { const t = T(); dialog(t.copyTitle,
  `<p class="msg">${esc(t.copyText)}</p><textarea id="code" readonly aria-label="${esc(t.copyArea)}">${esc(exportCode())}</textarea><p class="msg" id="cmsg"></p>`,
  [["copy", t.copy, true], ["close", t.close]]); });
$("imp").addEventListener("click", () => { const t = T(); dialog(t.importTitle,
  `<p class="msg">${esc(t.importText)}</p><textarea id="code" aria-label="${esc(t.importArea)}"></textarea><p class="msg" id="cmsg"></p>`,
  [["doimport", t.importBtn, true], ["close", t.cancel]]); });
$("reset").addEventListener("click", () => { const t = T(); dialog(t.resetTitle,
  `<p class="msg">${esc(t.resetText)}</p>`,
  [["doreset", t.resetBtn, true], ["close", t.cancel]]); });
$("shot").addEventListener("click", showShot);
$("shot2").addEventListener("click", showShot);

addEventListener("claude:export", (e) => {
  const t = T(), [colWhere, colPick, colDz] = t.exportCols;
  const rows = Object.keys(state.picks).map((k) => {
    let where = k;
    if (isGridKey(k)) where = cellLabel(k);
    else if (k[0] === "g") where = t.favGen(GENS[+k.slice(1) - 1].num);
    else if (k.startsWith("k|")) where = t.favCls(clsLabel(k.slice(2)));
    else if (k === "all") where = t.favAll;
    else if (k.startsWith("x|")) {
      const id = k.slice(2), m = id.endsWith("-m"), c = CATS.find((x) => x.id === (m ? id.slice(0, -2) : id));
      where = c ? (c.pair ? `${L(c.t)} · ${m ? t.slotMonster : t.slotWeapon}` : L(c.t)) : k;
    }
    const p = pickOf(k);
    return { [colWhere]: where, [colPick]: pickName(p), [colDz]: isDz(p) ? t.yes : "" };
  });
  e.detail.setRows("#grid", rows);
});

// ---------- Démarrage ----------
function start(data) {
  const saved = data && data.picks ? data : load();
  if (saved) state = { v: 3, lang: langOf(saved), mode: modeOf(saved), unique: uniqueOf(saved), icons: iconsOf(saved), picks: migratePicks(saved.picks || {}), unfought: cleanIds(saved.unfought), unplayed: cleanGens(saved.unplayed) };
  if (window.ATLAS) ATLAS = window.ATLAS;
  // La liste vient de data.js, chargé juste avant ce script.
  const d = window.MONSTERS;
  if (!Array.isArray(d) || !d.length) {
    renderStatic();
    $("grid").innerHTML = `<p class="empty" style="padding:20px">${esc(T().loadError)}</p>`;
    return;
  }
  M = d;
  for (const m of M) { m.cls = CLASS_GROUP[m.cls] || m.cls; byId[m.id] = m; byName[m.name] = m; }
  sortMonsters();
  render();
  document.fonts?.ready.then(placeHint); // la police de la bulle change sa largeur
  new ResizeObserver(placeHint).observe($("grid"));
  window.claude?.use?.("downloads").then((d) => { downloads = d; }).catch(() => {});
}
const hot = window.claude?.hot;
if (hot?.ready) hot.ready(start); else start(hot?.data ?? null);
}
