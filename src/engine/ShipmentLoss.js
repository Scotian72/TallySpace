// A case reservation is buyer money until delivery at staging.
// Legacy returns did not retain the winning account, so do not guess it.
export function cancelLostHaul(s, shipId) {
  const b = s.powers, h = b?.haul;
  if (b?.concession?.preferred === shipId) b.concession.preferred = null;
  if (!h || h.shipId !== shipId) return;
  const buyer = b.accounts[h.buyer];
  const refund = h.phase === 'return' ? h.price * h.cases : 0;
  b.haul = null;
  let result = 'Settlement supplier lost. No sale.';
  if (refund && buyer && buyer.spending >= refund) {
    buyer.spending -= refund;
    buyer.cash += refund;
    result += ' Returned ' + refund + ' GT to ' + h.buyer + '.';
  } else if (refund) result += ' Legacy reservation has no verified buyer.';
  s.log(result);
  b.bulletin.unshift({day:s.day,message:result});
  b.bulletin.length = Math.min(12,b.bulletin.length);
}
