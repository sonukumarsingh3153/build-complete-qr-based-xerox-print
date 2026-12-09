export type ServiceRates = {
  price_mono: number;
  price_colour: number;
};

export type PriceInput = {
  mode: "mono" | "colour";
  sides: "single" | "double";
  copies: number;
  pages: number;
};

export function calcPrice(service: ServiceRates, input: PriceInput) {
  const rate = input.mode === "colour" ? service.price_colour : service.price_mono;
  const copies = Math.max(1, Math.min(50, Math.floor(input.copies || 1)));
  const pages = Math.max(0, Math.floor(input.pages || 0));
  const sheetsPerCopy = input.sides === "double" ? Math.max(1, Math.ceil(pages / 2)) : pages;
  const sheets = sheetsPerCopy * copies;
  const amount = Math.round(sheets * rate * 100) / 100;
  return { rate, copies, pages, sheetsPerCopy, sheets, amount };
}

export function inr(value: number): string {
  return `₹${value.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}
