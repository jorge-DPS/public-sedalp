const countFormat = new Intl.NumberFormat("es-BO");
const bolivianos = new Intl.NumberFormat("es-BO", {
  style: "currency", currency: "BOB", maximumFractionDigits: 0,
});

export function formatObservatoryCount(value: number): string {
  return countFormat.format(value);
}

export function observatoryMoney(value?: string | null): string {
  const cents = observatoryCents(value);
  if (cents === null) return "N/D";
  return bolivianos.format(cents / 100n) + "," + String(cents % 100n).padStart(2, "0");
}

export function observatoryCents(value?: string | null): bigint | null {
  if (!value || !/^\d+(\.\d{1,2})?$/.test(value)) return null;
  const [whole = "0", decimals = ""] = value.split(".");
  return BigInt(whole) * 100n + BigInt(decimals.padEnd(2, "0"));
}

function shareBasisPoints(numerator: bigint | null, denominator: bigint | null): bigint | null {
  if (numerator === null || denominator === null || denominator <= 0n) return null;
  return (numerator * 10000n + denominator / 2n) / denominator;
}

export function investmentCostShare(numerator?: string | null, denominator?: string | null): bigint | null {
  return shareBasisPoints(observatoryCents(numerator), observatoryCents(denominator));
}

export function investmentCountShare(numerator?: number, denominator?: number): bigint | null {
  if (numerator === undefined || denominator === undefined || !Number.isSafeInteger(numerator)
      || !Number.isSafeInteger(denominator) || numerator < 0 || denominator < 0) return null;
  return shareBasisPoints(BigInt(numerator), BigInt(denominator));
}

export function formatObservatoryShare(value: bigint | null): string {
  if (value === null) return "N/D";
  return countFormat.format(value / 100n) + "," + String(value % 100n).padStart(2, "0") + "\u00a0%";
}

export function observatoryShareWidth(value: bigint): number {
  return Number(value > 10000n ? 10000n : value) / 100;
}
