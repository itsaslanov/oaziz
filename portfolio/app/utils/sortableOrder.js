// Pure list reordering helpers for the admin drag-and-drop lists.

export function reorderByKey(items, fromKey, toKey, getKey = (item) => item.id) {
  const fromIndex = items.findIndex((item) => getKey(item) === fromKey);
  const toIndex = items.findIndex((item) => getKey(item) === toKey);

  if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) return items;

  const next = [...items];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function reorderByOffset(items, key, offset, getKey = (item) => item.id) {
  const fromIndex = items.findIndex((item) => getKey(item) === key);
  const toIndex = fromIndex + offset;

  if (fromIndex === -1 || toIndex < 0 || toIndex >= items.length) return items;

  const next = [...items];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

/** Assigns 10, 20, 30... so the existing numeric sortOrder API stays intact. */
export function withSortOrder(items, step = 10) {
  return items.map((item, index) => ({
    ...item,
    sortOrder: (index + 1) * step,
  }));
}

export function nextSortOrder(items, step = 10) {
  const max = items.reduce((highest, item) => {
    const order = Number(item.sortOrder);
    return Number.isFinite(order) ? Math.max(highest, order) : highest;
  }, 0);

  return max + step;
}
