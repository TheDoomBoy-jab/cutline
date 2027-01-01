// One real video for a brand we don't name: nine raw phone takes merged with Cutline.
// Measured from the files by finding each stretch of the merged video's sound in the
// takes. Every used take is one unbroken piece, so a start and an end describe it.
// Seconds, good to about 0.05. Nothing here identifies the brand, the person or the words.
export const TAKES = [
  {take: 1, filmed: 6.83, from: 1.17, to: 5.67},
  {take: 2, filmed: 6.70, from: 1.37, to: 5.74},
  {take: 3, filmed: 8.70, from: 1.60, to: 7.73},
  {take: 4, filmed: 5.43, from: 1.27, to: 3.65},
  {take: 5, filmed: 9.13, from: 1.41, to: 8.10},
  {take: 6, filmed: 6.47, from: 1.60, to: 5.50},
  {take: 7, filmed: 12.43, from: 1.67, to: 11.29},
  {take: 8, filmed: 6.90, from: 0.86, to: 5.53},
  {take: 9, filmed: 15.30, from: 1.69, to: 14.10},
];
// Filmed the same day and left out on purpose by the person who made the video.
export const LEFT_OUT = [{take: 10, filmed: 12.47}, {take: 11, filmed: 8.50}];

const sum = (list, pick) => list.reduce((total, item) => total + pick(item), 0);
export const kept = take => take.to - take.from;
export function totals(takes = TAKES) {
  const filmed = sum(takes, t => t.filmed), result = sum(takes, kept);
  return {filmed, kept: result, trimmed: filmed - result, share: filmed ? (filmed - result) / filmed : 0};
}
export const seconds = value => value.toFixed(1);

export function takesCsv() {
  const rows = TAKES.map(t => [t.take, t.filmed.toFixed(2), t.from.toFixed(2), t.to.toFixed(2), kept(t).toFixed(2)]);
  const left = LEFT_OUT.map(t => [t.take, t.filmed.toFixed(2), '', '', '0.00']);
  return [['take', 'filmed_seconds', 'kept_from', 'kept_to', 'kept_seconds'], ...rows, ...left].map(row => row.join(',')).join('\n') + '\n';
}
