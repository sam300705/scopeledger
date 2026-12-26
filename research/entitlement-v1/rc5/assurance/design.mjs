export const domains=`orchard|pear crates|apple bins|plum baskets
aquarium|reef tanks|filter drums|salt probes
printshop|foil dies|press rollers|ink jars
theater|velvet drapes|spot lamps|seat pads
creamery|cheese wheels|milk cans|curd trays
stables|pony saddles|bridle sets|feed sacks
library|map folios|book carts|loan tablets
foundry|brass molds|sand cores|iron bars
winery|oak casks|cork bundles|grape tubs
stadium|score panels|goal nets|bench covers
observatory|lens caps|mirror blanks|star trackers
apiary|wax sheets|queen cages|hive stands
bakery|bread tins|flour bags|yeast packs
marina|dock cleats|rope coils|stern lights
quarry|slate slabs|stone drills|gravel bags
tailoring|silk rolls|button cards|wool cones
clinic|bed rails|linen bales|ice packs
museum|bronze casts|display cases|catalog cards
tramway|ticket reels|fare boxes|route signs
nursery|cedar pots|hedge cutters|moss plugs`.split('\n').map(x=>x.split('|'))
export const firms=['Fenwick','Lumen','Nacre']
export function random(seed=510073) {
  return ()=>{ seed^=seed<<13; seed^=seed>>>17; seed^=seed<<5; return (seed>>>0)/2**32 }
}
