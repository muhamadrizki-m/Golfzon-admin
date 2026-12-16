// Existing tabs, search and status counters require a complete range.
export async function loadPages(request, path, field, signal) {
  const first = await request(path, { signal });
  const rows = [...first[field]];
  let next = first.nextOffset;
  while (next != null) {
    if (next !== rows.length || !next) throw new Error("Urutan halaman tidak valid. Muat ulang data.");
    const page = await request(path + (path.includes("?") ? "&" : "?") + "offset=" + next, { signal });
    if (!page[field].length) throw new Error("Data berubah. Muat ulang daftar.");
    rows.push(...page[field]);
    next = page.nextOffset;
  }
  if (first.truncated && first.nextOffset === undefined)
    throw new Error("Perbarui layanan untuk membaca seluruh daftar.");
  return { ...first, [field]: rows, truncated: false, nextOffset: null };
}
