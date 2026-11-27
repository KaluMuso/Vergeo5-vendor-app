/** Money is integer ngwee everywhere. Display only via formatK (K1,234.56). */
export function formatK(ngwee: number): string {
  if (!Number.isInteger(ngwee)) throw new Error("money must be integer ngwee");
  const sign = ngwee < 0 ? "-" : "";
  const abs = Math.abs(ngwee);
  const kwacha = Math.floor(abs / 100);
  const cents = String(abs % 100).padStart(2, "0");
  const grouped = String(kwacha).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${sign}K${grouped}.${cents}`;
}
