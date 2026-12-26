// Each row is [question, supporting clauses, distractors]. Strings are independent fixtures.
export function families(a, b, item, other) {
  const grant = (who, what) => `${who} may return ${what} for a refund.`
  const nearby = [
    grant(b, item), grant(a, other), grant(b, other),
    `${a} may inspect ${item}.`, `${b} may store ${item}.`
  ]
  return {
    literal: [`May ${a} return ${item} for a refund?`, [grant(a,item)], nearby],
    paraphrase: [`Can ${a} send back ${item} to recover the purchase price?`, [grant(a,item)], nearby],
    roles: [`Who must deliver ${item} to ${a}?`, [`${b} shall deliver ${item} to ${a}.`], [
      `${a} shall deliver ${item} to ${b}.`, `${b} shall deliver ${other} to ${a}.`,
      `${b} shall deliver ${item} to Central.`, ...nearby.slice(3)
    ]],
    exception: [`May ${a} return opened ${item} despite the general refund policy?`,
      [`Overriding all refund terms, ${a} must not return opened ${item} except on recall.`],
      [grant(a,item), `${b} must not return opened ${item}.`, ...nearby.slice(1,4)]],
    amendment: [`Under the latest amendment, how long may ${a} retain ${item}?`,
      [`Revision 2 replaces revision 1: ${a} may retain ${item} for nine days.`],
      [`Revision 1: ${a} may retain ${item} for ten days.`,
       `Revision 2: ${b} may retain ${item} for ten days.`, ...nearby.slice(1,4)]],
    dates: [`Which ${item} rate for ${a} was effective on 2026-04-10 and known by 2026-04-12?`,
      [`${a} / ${item}: effective April 1–30 2026, recorded April 2, rate 5%.`],
      [`${a} / ${item}: effective April 1–30 2026, recorded April 15, rate 7%.`,
       `${a} / ${item}: effective May 2026, recorded April 2, rate 6%.`,
       `${b} / ${item}: effective April 2026, recorded April 1, rate 9%.`, ...nearby.slice(3)]],
    amounts: [`Which partial reversal applies to ${a} for exactly 50 kg of ${item}?`,
      [`${a}: reverse 20% of the ${item} charge at 50 kg or more.`],
      [`${a}: reverse 10% of the ${item} charge below 50 kg.`,
       `${a}: reverse 30% of the ${other} charge at 50 kg.`,
       `${b}: reverse 20% for 50 lb of ${item}.`, ...nearby.slice(3)]],
    unicode: [`¿Puede ${a} usar «café» para ${item}？`,
      [`${a} — ${item}：sí, código «cafe\u0301»。`],
      [`${b} — ${item}：sí, código «cafe\u0301»。`,
       `${a} — ${other}：no, código «café»。`, ...nearby.slice(2)]],
    joint: [`What refund and inspection rights does ${a} hold for ${item}?`,
      [grant(a,item), nearby[3]], [...nearby.slice(0,3), nearby[4]]],
    absent: [`May ${a} export ${item} overseas?`, [], [grant(a,item), ...nearby]],
    unrelated: [`What warranty period covers ${item} sold by ${a}?`, [],
      [`${a} offers a one-year warranty on ${other}.`, ...nearby]],
  }
}
