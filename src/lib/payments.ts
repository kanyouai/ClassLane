export type PaymentStatus = "PAID" | "PARTIAL" | "UNPAID";

export function feeFilter(raw: string | null | undefined) {
  return raw && ["OUTSTANDING", "PAID", "PARTIAL", "UNPAID"].includes(raw) ? raw : "";
}

export function matchesFeeFilter(filter: string, status: PaymentStatus) {
  return !filter || (filter === "OUTSTANDING" ? status !== "PAID" : status === filter);
}

export function paymentStatus(feeAmount: number, paid: number): PaymentStatus {
  if (feeAmount <= 0 || paid >= feeAmount) return "PAID";
  if (paid > 0) return "PARTIAL";
  return "UNPAID";
}
