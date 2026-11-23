/** Today's date in words (UK time), for the writer and the fact-checker. */
export const todayLong = (d = new Date()) =>
  d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/London" });
