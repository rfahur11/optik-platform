export interface PriceBreakdown {
  unitPriceMinor: number;
  lineTotalMinor: number;
  taxMinor: number;
}

export function calculateOpticalItemPrice(params: {
  baseFramePriceMinor: number;
  variantDeltaMinor: number;
  lensPackagePriceMinor: number;
  coatingPricesMinor: number[];
  qty: number;
  taxRate?: number;
  taxInclusive?: boolean;
}): PriceBreakdown {
  const coatingsTotal = params.coatingPricesMinor.reduce((sum, p) => sum + p, 0);
  const unitPriceMinor =
    params.baseFramePriceMinor +
    params.variantDeltaMinor +
    params.lensPackagePriceMinor +
    coatingsTotal;
  const lineTotalMinor = unitPriceMinor * params.qty;

  const rate = params.taxRate ?? 0;
  const taxMinor = params.taxInclusive
    ? Math.round(lineTotalMinor - lineTotalMinor / (1 + rate))
    : Math.round(lineTotalMinor * rate);

  return { unitPriceMinor, lineTotalMinor, taxMinor };
}
