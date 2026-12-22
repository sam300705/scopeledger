// Coordinator material. English fictional training derivatives, no private admission.
// Sources carry local row names and day numbers at 12:00 UTC in June 2026.
// Signed reference sides use + for support and - for a competing consideration.
// Field targets are literal, single-occurrence excerpts. No model generated them.
const pickup = 'Charge signed takes and open reservations against the monthly pickup allowance.';
const page = 'Apply the schedule for this service and language to signed page identifiers.';
const record = 'Record three new pickups.';
const invoice = 'Translate two customer invoice pages.';
export const families = [
  {
    family:'relay', contract:'Radio underwriting order 49',unit:'pickup',demand:3,
    obligation:'Sponsor voice replacements',rule:pickup,action:record,
    events:[
      ['a',1,1,'🎙 Radio pool • 7 English narration pickups included per June order. Signed studio acceptance consumes one. Delivery alone uses none. Active bookings reserve one each.',
        {grant:'7 English narration pickups included'}],
      ['b',6,6,'Register is authoritative as known at each cutoff. Three pickups accepted (R1/R2/R3). Two pickups booked (H7/H8).',
        {authority:'Register is authoritative as known at each cutoff',used:'Three pickups accepted',held:'Two pickups booked'}],
      ['c',7,9,'Dispatch released H7 only. H8 stays reserved.',
        {release:'released H7'}]
    ],
    views:[
      [8,8,'PARTIALLY_IN_SCOPE',2,1,'+a -b'],
      [8,9,'IN_SCOPE',3,0,'+a -b +c']
    ]
  },
  {
    family:'press',contract:'Orchard service card P',unit:'page',demand:2,
    obligation:'Machine manuals',rule:page,action:'Translate two Polish manual pages.',
    prefix:'Do not send the Romanian index. ',
    events:[
      ['a',1,1,'Allowance • 4 manual pages per target language. Count by signed source-page ID. Entries bind until a signed correction takes effect.',
        {grant:'4 manual pages per target language'}],
      ['b',6,6,'Complete Polish print register unless updated. Three signed pages P1, P2, P3. No holds.',
        {service:'Polish',used:'Three signed pages',held:'No holds'}],
      ['c',7,7,'Romanian service book. Six signed pages. A different allowance applies.',
        {service:'Romanian',used:'Six signed pages'}],
      ['d',11,9,'Signed Polish correction. Void P3 as duplicate approvals of P1. Restore one page.',
        {correction:'Void P3 as duplicate approvals of P1'}]
    ],
    views:[
      [10,12,'PARTIALLY_IN_SCOPE',1,1,'+a -b'],
      [11,12,'IN_SCOPE',2,0,'+a -b +d']
    ]
  },
  {
    family:'field',contract:'Farm market export charter',unit:'page',demand:2,
    obligation:'Invoice translation',rule:'Use the explicitly controlling signed instrument.',action:invoice,
    events:[
      ['a',1,1,'Signed schedule Mercury. Translation of customer invoices is excluded even for repeat exporters.',
        {exclusion:'Translation of customer invoices is excluded'}],
      ['b',9,12,'Signed schedule Lime supersedes Mercury in full. All June invoice translations for customers are now covered without a cap.',
        {precedence:'Lime supersedes Mercury in full',coverage:'covered without a cap'}]
    ],
    views:[
      [10,10,'OUT_OF_SCOPE',0,2,'+a'],
      [10,12,'IN_SCOPE',2,0,'-a +b']
    ]
  },
  {
    family:'wave',contract:'Subsea signal restoration W',unit:null,demand:null,
    obligation:'Signal repair',rule:'Fault evidence must identify the specific track and defect.',
    events:[
      ['a',1,1,'Field warranty. Correction of a verified recording fault is covered separately during June for the verified track only.',
        {warranty:'Correction of a verified recording fault is covered separately'}],
      ['b',12,12,'Engineer verified hiss on track 51.',{verification:'hiss on track 51'}]
    ],
    views:[
      [15,15,'IN_SCOPE',null,null,'+a +b','Correct hiss on track 51.'],
      [15,15,'INSUFFICIENT_EVIDENCE',null,null,'+a -b','Correct hiss on track 52.']
    ]
  },
  {
    family:'beacon',contract:'Beacon accessibility voice license',unit:'pickup',demand:3,
    obligation:'Audio beacon patches',rule:pickup,action:record,
    events:[
      ['a',1,1,'Pool size: five English narration pickups included. Signed studio acceptance controls. Delivery alone uses none. Active bookings reserve capacity.',
        {grant:'five English narration pickups included'}],
      ['b',8,8,'One pickup accepted (A1). One pickup booked (B1). Register is authoritative as known at each cutoff.',
        {used:'One pickup accepted',held:'One pickup booked',authority:'Register is authoritative as known at each cutoff'}],
      ['c',8,14,'Audit retraction. The register is incomplete. Since the last broadcast, additional takes may be missing. A flex token could count as a pickup under an unsigned exchange memo.',
        {gap:'register is incomplete',implicitDate:'Since the last broadcast',unsupported:'unsigned exchange memo'}]
    ],
    views:[
      [13,13,'IN_SCOPE',3,0,'+a -b'],
      [13,14,'INSUFFICIENT_EVIDENCE',null,null,'+c -b']
    ]
  }
];

// Independent scripted facts for the arithmetic check, never text inference.
// [source, kind, count, individual identities (when applicable), linked fact ordinal].
const relay=[['a','grant',7],['b','accept',3,['R1','R2','R3']],['b','hold',1,['H7']],['b','hold',1,['H8']]];
const press=[['a','grant',4],['b','accept',3,['P1','P2','P3']]];
export const assisted={
  q01:relay,q02:[...relay,['c','release',1,null,2]],
  q03:press,q04:[...press,['d','reverse',1,null,1]],
  q09:[['a','grant',5],['b','accept',1,['A1']],['b','hold',1,['B1']]]
};
