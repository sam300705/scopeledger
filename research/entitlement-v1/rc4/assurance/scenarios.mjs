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
      add('specialist',pick(`Who absorbs delay costs when ${a} fails to collect ${x}?`,
        `Storage clock expired on ${x}. Who pays for ${a} being late?`,
        `Which term prices ${a}’s overdue pickup of ${x}?`),
        [`Demurrage accrues to the account of ${a} on uncollected ${x} after free time.`],
        [`${a} pays for damage to ${x}.`,`${b} pays delay costs on ${y}.`])
      add('permission',pick(`Can ${a} skip a second trip for ${x}?`,
        `Is one visit enough for ${a} to take all ${x}?`,
        `Would consolidating collections of ${x} put ${a} in breach?`),
        [`At its election ${a} may combine all ${x} pickups into one appointment.`],
        [`${b} has two mandatory appointments for ${x}.`,`${a} must collect ${y} separately.`])
      add('prohibition',pick(`Is ${a} free to bring ${x} through the north gate?`,
        `${a} plans northern entry with ${x}. Is that allowed?`,
        `Would the north entrance work for ${a} moving ${x}?`),
        [`The south gate is the sole authorized entry for ${a} carrying ${x}.`],
        [`${a} can exit north with ${x}.`,`${b} may enter north with ${x}.`])
      add('identity',pick(`Which bond secures ${a} alone for ${x}?`,
        `Bond amount for ${x} held by ${a}, excluding its eastern affiliate?`,
        `How much collateral must ${a} itself lodge for ${x}?`),
        [`${a} posts a 400 euro bond on ${x}.`],
        [`${c} posts a 40 euro bond on ${x}.`,`${a} posts a 70 euro bond on ${y}.`])
      add('direction',pick(`What must ${a} send ${b} for ${x}?`,
        `Find the ${x} paperwork owed to ${b} by ${a}.`,
        `${b} awaits a document from ${a} concerning ${x}. Which one?`),
        [`${a} owes ${b} a custody receipt for ${x}.`],
        [`${b} owes ${a} a release form for ${x}.`,`${a} owes ${b} a release form for ${y}.`])
      // continued
    }
  }
  return result
}
