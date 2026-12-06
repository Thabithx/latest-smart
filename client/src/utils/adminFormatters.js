export function formatLkr(amount) {
   return `LKR ${Math.round(Number(amount || 0)).toLocaleString()}`;
}

export function formatDate(value, withTime = false) {
   if (!value) return '—';
   const d = new Date(value);
   if (Number.isNaN(d.getTime())) return '—';
   return withTime
      ? d.toLocaleString('en-LK', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
      : d.toLocaleDateString('en-LK', { year: 'numeric', month: 'short', day: 'numeric' });
}

export function downloadCsv(filename, headers = [], rows = []) {
   const esc = (cell) => {
      const str = String(cell ?? '').replace(/"/g, '""');
      return /[",\n]/.test(str) ? `"${str}"` : str;
   };
   const csv = [
      headers.map(esc).join(','),
      ...rows.map((r) => r.map(esc).join(','))
   ].join('\n');
   const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
   const url = URL.createObjectURL(blob);
   const a = document.createElement('a');
   a.href = url;
   a.download = filename;
   document.body.appendChild(a);
   a.click();
   document.body.removeChild(a);
   URL.revokeObjectURL(url);
}

export function parseCsvText(text = '') {
   const lines = String(text || '').split(/\r?\n/).filter((l) => l.trim());
   if (lines.length < 2) return [];
   const splitLine = (line) => {
      const cells = [];
      let cur = '';
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
         const ch = line[i];
         if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; continue; }
         if (ch === '"') { inQuotes = !inQuotes; continue; }
         if (ch === ',' && !inQuotes) { cells.push(cur.trim()); cur = ''; continue; }
         cur += ch;
      }
      cells.push(cur.trim());
      return cells;
   };
   const headers = splitLine(lines[0]);
   return lines.slice(1).map((line) => {
      const vals = splitLine(line);
      const obj = {};
      headers.forEach((h, idx) => { obj[h] = vals[idx] ?? ''; });
      return obj;
   });
}
