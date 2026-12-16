export function matchesSearch(query, ...values) {
  return (
    !query ||
    values.some((value) =>
      String(value ?? "")
        .toLowerCase()
        .includes(query),
    )
  );
}

export function statusView(rows, definitions, selected) {
  const active = definitions.find((item) => item.id === selected) || definitions[0];
  const visible = rows.filter(active.match);
  const tabs = definitions.map((item) => ({
    ...item,
    count: item.showCount ? (item === active ? visible : rows.filter(item.match)).length : undefined,
  }));
  return { tabs, visible };
}

export function pageView(rows, page, size = 15) {
  const pageCount = Math.max(1, Math.ceil(rows.length / size));
  const currentPage = Math.max(1, Math.min(page, pageCount));
  const items = rows.slice((currentPage - 1) * size, currentPage * size);
  return { pageCount, currentPage, items };
}
