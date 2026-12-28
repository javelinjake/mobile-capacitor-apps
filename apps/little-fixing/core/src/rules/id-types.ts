/** Everything that is known by a name of its own: the places, the people, the plastics, and what can go right or wrong with a print. */

/** Everywhere you can get to on foot. */
export type NearbyId = 'home' | 'street' | 'harbour' | 'allotments' | 'pier' | 'station' | 'works' | 'observatory' | 'lighthouse'
/** Down the line, by railcar. Each is an area, the room the railcar stops in and the workbench there, all by the one name. */
export type VillageId = 'much-rattling' | 'nether-creak' | 'great-wobbling'
export type AreaId = NearbyId | VillageId
export type PlaceId = 'box-room' | 'garage' | 'shop' | 'works-1' | 'works-2' | 'works-3'
export type PlasticId = 'PLA' | 'PETG' | 'TPU' | 'ASA' | 'Nylon'
/** Whoever lives down the line, a row for each village. */
export type VillagePerson
  = | 'Hilda' | 'Cyril' | 'Bea'
    | 'Perpetua' | 'Osk' | 'Jory'
    | 'Morwenna' | 'Stan' | 'Dot'
export type Who
  = | 'Bex' | 'Len' | 'Pat' | 'Wren' | 'Marta' | 'Dev' | 'Mrs Lall' | 'Sunita' | 'Noor' | 'Mags' | 'Dov' | 'Kit'
    | 'Fitz' | 'Joyce' | 'Arthur' | 'Tomasz' | 'Ines' | 'Olwen' | 'Mr Cole' | 'Ida'
    | VillagePerson
  /** From across the water, and nobody has met them until the end of The Other Light. */
    | 'Merrin'
/** What a print can ask of you besides the plastic: the first layer, how much room it needs, filling the plate, which way up, drawing it, and gears. */
export type SkillId = 'layer' | 'fit' | 'plate' | 'way' | 'shape' | 'gears'
/** A spool with a look of its own. All of them are PLA, so nothing in one ever goes outdoors as a repair. */
export type FinishId = 'silk' | 'wood' | 'glow' | 'beach'
export type Axis = 'length' | 'width' | 'height'
/** Across, along and up, in squares of a printer's plate, lying flat. */
export type Block = [across: number, along: number, up: number]
/** What you can see is wrong with it. The wrong plastic is not one of these: that is read from the plastic. */
export type Mistake = 'too-tight' | 'too-loose' | 'snapped' | 'sticks-out' | 'backwards'
/** How a turn at the bench came out. Fine works and says nothing. A mistake works as well, and shows. */
export type BenchResult = 'neat' | 'fine' | Mistake
/** The things to mend that are not among the sixty. */
export type SetId = 'house' | 'quests' | 'much-rattling' | 'nether-creak' | 'great-wobbling' | 'other-light' | 'away'
/** Which way Great Wobbling is leaning: to whichever side you are on. */
export type Lean = 'left' | 'level' | 'right'
/** Where a travelling printer plugs in. */
export type BenchId = 'harbour' | 'allotments' | 'station' | 'observatory' | VillageId
