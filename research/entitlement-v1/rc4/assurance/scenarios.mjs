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
      for (const [family,party,asset] of [['missingProduct',a,z],['missingParty',u,x]]) {
        const near=[`${a} may insure ${x} for transit.`,`${c} pays the broker for ${x}.`,
          `Only ${b} can repackage ${y}.`,`${a} renews the lease of ${x} monthly.`]
        add(family,`Can ${party} buy transit insurance for ${asset}?`,[],near)
        add(family,`Who pays the broker on ${party}’s ${asset} deal?`,[],near)
        add(family,`Lease rollover schedule sought by ${party} for ${asset}.`,[],near)
      }
      add('simultaneous',pick(`List both steps ${a} owes on discovery of defective ${x}.`,
        `${a} found faulty ${x}. What must be logged and who must hear?`,
        `Incident checklist for ${a} on damage to ${x} — record and notification?`),
        [`${a} must log the serials of damaged or defective ${x}.`,
         `${a} shall alert ${b} immediately upon finding damage or defects in ${x}.`],
        [`${b} logs defects in ${y}.`,`${a} reports missing ${x} to police.`])
      add('partialRight',pick(`How much of the ${x} batch may ${a} retain and where does the balance go?`,
        `${a} needs the split for ${x}, including the recipient of the residue.`,
        `Identify ${a}’s allotted fraction of ${x} and the fate of the rest.`),
        [`${a} may keep one quarter of the ${x} consignment.`,
         `The remainder of ${a}’s ${x} consignment goes to the ${site} office.`],
        [`${b} may keep half the ${y}.`,`${a} may photograph all ${x}.`])
      add('conflict',pick(`Find both incompatible rules about ${a} sublicensing ${x}.`,
        `Which clauses disagree over onward licensing of ${x} by ${a}?`,
        `Show the grant and denial of sublicensing rights for ${a} on ${x}.`),
        [`Exhibit R permits ${a} to sublicense ${x}.`,`Exhibit S bars ${a} from sublicensing ${x}.`],
        [`${a} may sublicense ${y}.`,`${b} may license ${x} directly.`])
      add('precedence',pick(`What is ${a}’s current cancellation fee on ${x}?`,
        `Find the controlling buyout charge for ${a} cancelling ${x} after amendment.`,
        `${a} cancels ${x} today. Which fee survives the rider?`),
        [`Rider B supersedes clause 8 and sets ${a}’s cancellation fee on ${x} at 6%.`],
        [`Clause 8 sets ${a}’s cancellation fee on ${x} at 8%.`,`Rider C amends only ${y} fees for ${a}.`])
      add('window',pick(`Which access window covers ${a} viewing ${x} on 2031-06-01?`,
        `June opens in 2031. Can ${a} view ${x} that first day?`,
        `Find ${a}’s viewing rights for ${x} one day after May 31, 2031.`),
        [`${a} can view ${x} from 1 June through 8 June 2031 inclusive.`],
        [`${a} can view ${x} through 31 May 2031.`,`${a} can view ${x} starting June 2032.`])
      add('units',pick(`Which handling tariff applies to ${a} shipping 2000 g of ${x}?`,
        `${a} ships ${x} weighing two kilograms. Find the applicable band.`,
        `Pick the charge for ${a}’s 2 kg lot of ${x}.`),
        [`For ${a} moving ${x}, lots of at least 2 kg cost twelve credits.`],
        [`For ${a} moving ${x}, lots below 2 kg cost ten credits.`,
         `For ${b} moving ${x}, lots of 2000 lb cost twelve credits.`])
      add('languages',pick(`¿Quién autoriza a ${a} a retirar «${x}»?`,
        `Qui doit permettre à ${a} de retirer « ${x} » ?`,
        `${a} が「${x}」を引き取るには誰の許可が必要ですか？`,
        `Wer genehmigt die Abholung von „${x}“ durch ${a}?`),
        [`${a} needs written permission from ${b} to collect ${x}.`],
        [`${a} approves collection of ${x} by ${b}.`,`${a} can inspect ${x} freely.`])
      add('passive',pick(`By whom must ${a}’s ${x} be sealed?`,
        `${a} expects ${x} to arrive sealed. Identify the responsible contractor.`,
        `Sealing duty for ${x} destined for ${a} falls to whom?`),
        [`Prior to dispatch, ${x} bound for ${a} shall be sealed by ${b}.`],
        [`${a} seals ${x} destined for ${b}.`,`${a} receives ${y} sealed by ${b}.`])
      add('twins',pick('Find '+a+'’s deductible for '+x+' under schedule L7.',
        'L7, not L1 — what excess does '+a+' bear on '+x+'?',
        'Schedule L7 insurance on '+x+' for '+a+': amount withheld?'),
        ['L7 | '+a+' | '+x+' | deductible 315'],
        ['L1 | '+a+' | '+x+' | deductible 351','L7 | '+b+' | '+x+' | deductible 135'])
      add('chain',pick('Trace '+a+'’s '+x+' permit to its color, approver and expiry.',
        'For '+a+' and '+x+', identify pass class, signing desk and last valid day.',
        'Which permit covers '+a+' moving '+x+', who signs that class and when does it lapse?'),
        [a+' uses a violet pass to move '+x+'.','Violet passes require the harbor desk signature.',
        'Violet passes expire at close of 9 July 2033.'],
        [b+' uses a yellow pass for '+x+'.','Yellow passes expire in May.'])
    }
  }
  return result
}
