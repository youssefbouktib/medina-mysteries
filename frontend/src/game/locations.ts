/**
 * Presentation data for "The Stolen Fassi Carpet": where each suspect is found and what can be looked at.
 *
 * HOTSPOT RULE (see docs/ART.md and docs/DEVPOST.md): hotspots are flavour and hints only. Their text may only repeat
 * what the public case file already shows the player (briefing, public facts, public bios) or plain scenery. They never
 * unlock clues and never state a clue's content: clues are still only obtained by questioning suspects, so the case's
 * difficulty and solution path are unchanged.
 */
export type Hotspot = { id: string; x: number; y: number; label: string; text: string };

export type Location = {
  id: string;
  scene: string;
  name: string;
  subtitle: string;
  suspectId: string;
  map: { x: number; y: number };
  hotspots: Hotspot[];
};

export const LOCATIONS: Location[] = [
  {
    id: "shop",
    scene: "shop",
    name: "Bazar Al Andalous",
    subtitle: "The carpet shop on Talaa Kebira",
    suspectId: "tazi",
    map: { x: 45, y: 45 },
    hotspots: [
      { id: "storeroom", x: 61.3, y: 42, label: "The back storeroom",
        text: "The back storeroom: shelves, the smell of wool, and an empty space where the restored carpet lay rolled last night." },
      { id: "threshold", x: 61.3, y: 64.5, label: "The storeroom threshold",
        text: "A worn stone threshold. The Hajj was the first one here at dawn: ask him what he noticed when he opened up." },
      { id: "tea", x: 41.3, y: 60.5, label: "The tea tray",
        text: "Mint tea on a brass tray. The Hajj always offers tea; this morning his own glass has gone cold." },
      { id: "grille", x: 80, y: 42, label: "The front grille",
        text: "The front grille onto Talaa Kebira. It was found locked and intact: whoever took the carpet did not come in this way." },
    ],
  },
  {
    id: "cafe",
    scene: "cafe",
    name: "Café on Talaa Kebira",
    subtitle: "Across the street from the bazaar",
    suspectId: "rachid",
    map: { x: 26, y: 33 },
    hotspots: [
      { id: "glass", x: 46.3, y: 61, label: "Rachid's tea",
        text: "Rachid's tea has gone cold. He keeps turning the glass in his fingers." },
      { id: "facade", x: 60, y: 44.5, label: "The bazaar, across the street",
        text: "Bazar Al Andalous, grille down. The shop closed at 19:45 on Thursday and has not opened since." },
      { id: "menu", x: 80.5, y: 29, label: "The chalkboard",
        text: "Atay b nana, nous-nous, msemen, bissara. The café opens at dawn for the shopkeepers of Talaa Kebira." },
      { id: "street", x: 74, y: 59, label: "Talaa Kebira",
        text: "The main street wakes up: mules loaded with gas bottles, schoolchildren, the smell of fresh msemen." },
    ],
  },
  {
    id: "derb",
    scene: "derb",
    name: "The derb",
    subtitle: "The alley behind the bazaar",
    suspectId: "driss",
    map: { x: 48, y: 70 },
    hotspots: [
      { id: "door", x: 79.3, y: 53, label: "The back door and its padlock",
        text: "The storeroom's back door opens onto this derb, closed with an old padlock. The Hajj is the one who found it this morning: ask him." },
      { id: "chair", x: 37.4, y: 59, label: "The straw chair",
        text: "Ba Driss's straw chair. Thirty years in the same spot; from here, he says, he sees the whole derb." },
      { id: "shelf", x: 39, y: 38, label: "Thermos and radio",
        text: "A thermos of mint tea and a little radio on a shelf: the night guard's whole equipment." },
      { id: "alley", x: 52, y: 46, label: "Down the alley",
        text: "The derb winds downhill under a covered passage, towards the souks. The cobbles are still damp at this hour." },
    ],
  },
  {
    id: "dyers",
    scene: "dyers",
    name: "Nadia's atelier",
    subtitle: "Sabbaghine, the dyers' souk",
    suspectId: "nadia",
    map: { x: 80.5, y: 79 },
    hotspots: [
      { id: "loom", x: 63.5, y: 33, label: "The loom",
        text: "A half-woven border, knot by knot. Nadia restores the oldest carpets in Fes on this loom." },
      { id: "skeins", x: 83.5, y: 24, label: "Drying skeins",
        text: "Skeins of wool drying: indigo, saffron, madder red. The dyes come from her cousin's workshop next door." },
      { id: "vats", x: 40, y: 50, label: "The dye vats",
        text: "The dye pits of Sabbaghine steam in the morning cold. Here the colours stain everything: floors, walls, hands." },
      { id: "table", x: 81.3, y: 57, label: "The work table",
        text: "A weaving comb, shears, spools. Like her fingertips, the comb's handle is stained indigo blue." },
    ],
  },
];

export function locationOf(suspectId: string): Location | undefined {
  return LOCATIONS.find((l) => l.suspectId === suspectId);
}
