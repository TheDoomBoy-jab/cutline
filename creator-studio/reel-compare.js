const number = (value, suffix = '') => Number.isFinite(value) ? value.toFixed(2) + suffix : 'Unavailable';
const opening = (report, label) => {
  const signal = Array.isArray(report.opening?.signals) && report.opening.signals.find(item => item?.label === label);
  return typeof signal?.value === 'string' ? signal.value : 'Unavailable';
};

export function compareReviews(original, revised) {
  const numeric = (label, first, second, suffix) => ({
    label, original: number(first, suffix), revised: number(second, suffix),
    change: Number.isFinite(first) && Number.isFinite(second)
      ? (second - first > .005 ? '+' : '') + number(second - first, suffix) : 'Unavailable',
  });
  const sameSampler = original.source === revised.source &&
    ['browser', 'batch-service'].includes(original.source);
  const cadence = numeric('Detected cuts per 10s', original.telemetry?.cutsPer10s, revised.telemetry?.cutsPer10s, '');
  if (!sameSampler) cadence.change = 'Different analyzers';
  return [
    numeric('Duration', original.duration, revised.duration, 's'),
    cadence,
    {
      label: 'Quiet at start',
      original: original.audioMeasured ? opening(original, 'Opening quiet') : 'Unavailable',
      revised: revised.audioMeasured ? opening(revised, 'Opening quiet') : 'Unavailable',
      change: '—',
    },
    {
      label: 'Pacing style',
      original: original.pacing?.style || 'Unavailable',
      revised: revised.pacing?.style || 'Unavailable',
      change: '—',
    },
    {label: 'What to review next', original: original.verdict.action, revised: revised.verdict.action, change: '—'},
  ];
}

export function setupReviewComparison(root) {
  const original = root.querySelector('#compare-original');
  const revised = root.querySelector('#compare-revised');
  const output = root.querySelector('#reel-compare-output');
  let reports = [];
  function render() {
    output.replaceChildren();
    const before = reports.find(report => report.id === original.value);
    const after = reports.find(report => report.id === revised.value);
    if (!before || !after || before.id === after.id) {
      output.textContent = reports.length < 2 ? 'Save two reviews to compare them.'
        : 'Choose two different reviews.';
      return;
    }
    const table = document.createElement('table');
    const head = table.createTHead().insertRow();
    for (const label of ['Measurement', 'Original', 'Revised', 'Change']) {
      const cell = document.createElement('th');
      cell.scope = 'col';
      cell.textContent = label;
      head.append(cell);
    }
    const body = table.createTBody();
    for (const item of compareReviews(before, after)) {
      const row = body.insertRow();
      const heading = document.createElement('th');
      heading.scope = 'row';
      heading.textContent = item.label;
      row.append(heading);
      for (const text of [item.original, item.revised, item.change]) row.insertCell().textContent = text;
    }
    output.append(table);
  }
  for (const select of [original, revised]) select.addEventListener('change', render);
  return records => {
    reports = records;
    for (const select of [original, revised]) {
      const current = select.value;
      const empty = document.createElement('option');
      empty.value = '';
      empty.textContent = 'Choose a review';
      select.replaceChildren(empty);
      for (const report of records) {
        const option = document.createElement('option');
        option.value = report.id;
        option.textContent = report.name + ' · ' + new Date(report.reviewedAt).toLocaleString();
        select.append(option);
      }
      select.value = records.some(report => report.id === current) ? current : '';
    }
    render();
  };
}
