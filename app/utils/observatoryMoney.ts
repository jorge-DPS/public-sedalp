const countFormat = new Intl.NumberFormat("es-BO");
const bolivianos = new Intl.NumberFormat("es-BO", {
  style: "currency", currency: "BOB", maximumFractionDigits: 0,
});

export function formatObservatoryCount(value: number): string {
  return countFormat.format(value);
}

export function observatoryMoney(value?: string | null): string {
  if (!value || !/^\d+(\.\d{1,2})?$/.test(value)) return "N/D";
  const [whole = "0", decimals = ""] = value.split(".");
  return bolivianos.format(BigInt(whole)) + "," + decimals.padEnd(2, "0");
}
