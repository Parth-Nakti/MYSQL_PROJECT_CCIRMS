/**
 * Converts an array of objects to a CSV string and triggers a download.
 * @param {Array<Object>} data - Array of row objects
 * @param {string} filename - Name for the downloaded file (without extension)
 * @param {Array<{key: string, label: string}>} columns - Column definitions
 */
export function downloadCSV(data, filename, columns) {
  if (!data || !data.length) {
    alert('No data available to export.');
    return;
  }

  const header = columns.map(c => `"${c.label}"`).join(',');
  const rows = data.map(row =>
    columns.map(c => {
      let val = row[c.key];
      if (val === null || val === undefined) val = '';
      // Escape quotes
      val = String(val).replace(/"/g, '""');
      return `"${val}"`;
    }).join(',')
  );

  const csv = [header, ...rows].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = `${filename}_${new Date().toISOString().split('T')[0]}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Generates a full text report and triggers download as .txt
 */
export function downloadTextReport(title, sections) {
  const divider = '═'.repeat(60);
  const lines = [
    divider,
    `  ${title.toUpperCase()}`,
    `  Generated: ${new Date().toLocaleString('en-IN')}`,
    divider,
    '',
  ];

  sections.forEach(section => {
    lines.push(`── ${section.heading} ──`);
    lines.push('');
    if (section.items && section.items.length) {
      section.items.forEach((item, i) => {
        lines.push(`  ${i + 1}. ${item}`);
      });
    } else if (section.text) {
      lines.push(`  ${section.text}`);
    } else {
      lines.push('  No data available.');
    }
    lines.push('');
  });

  lines.push(divider);
  lines.push('  END OF REPORT');
  lines.push(divider);

  const content = lines.join('\n');
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = `${title.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
