export const domains = [
  ['reef restoration','coral frames','larval traps','tide gauges','reef'],
  ['orbital imaging','radar mosaics','thermal maps','star charts','orbit'],
  ['seed banking','barley accessions','rye samples','pea strains','vault'],
  ['concert logistics','lighting rigs','monitor wedges','stage lifts','venue'],
  ['ice core research','firn cylinders','brine vials','snow probes','glacier'],
  ['rail signaling','axle counters','relay boxes','track beacons','depot'],
  ['film preservation','nitrate reels','sound negatives','glass slides','archive'],
  ['aquifer surveys','well logs','sonar traces','flow sensors','basin']
]
const teams=['Oriole','Tern','Kestrel','Plover']
export function grid(names) {
  const result=[]
  for (const [i,[industry,x,y,z,site]] of domains.entries()) {
    for (let j=0;j<4;j++) {
      const a=teams[j], b=teams[(j+1)%4], c=a+' East', u=a+' West'
      const pick=(...options)=>options[(i+j)%options.length]
      function add(family,query,gold,near) {
        if (!names || names.includes(family)) result.push({industry,family,query,gold,
          texts:[...gold,...near,a+' inventories '+y+' each Friday.',b+' assigns a serial to all '+x+'.',
            'The '+site+' office keeps copies of invoices for '+x+'.']})
      }
      add('paraphrase',pick(
        'Whose blessing does '+a+' need before letting outsiders use the '+x+'?',
        a+' wants a third party to borrow the '+x+'. Who gets a veto?',
        'Identify the signatory needed if '+a+' lends out '+x+'.',
        'Loan of '+x+' by '+a+' to an unaffiliated group — who clears it?'),
        [b+' must countersign any external bailment of '+x+' by '+a+'.'],
        [a+' can lend '+y+' without consent.',b+' may borrow '+x+' internally.'])
      // continued
    }
  }
  return result
}
