// One order for social links everywhere (profile card, footer).
// Admin-managed links carry an explicit sortOrder. Links without one keep the
// legacy order: GitHub, LinkedIn, Instagram, then the rest.
const LINK_ORDER = ['github.com', 'linkedin.com', 'instagram.com'];

function linkRank(link) {
  const index = LINK_ORDER.findIndex((host) => String(link).includes(host));
  return index === -1 ? LINK_ORDER.length : index;
}

function explicitOrder(item) {
  if (
    !item ||
    item.sortOrder === undefined ||
    item.sortOrder === null ||
    item.sortOrder === ''
  ) {
    return null;
  }

  const order = Number(item.sortOrder);
  return Number.isFinite(order) ? order : null;
}

export function sortSocialLinks(social = []) {
  return [...social].sort((a, b) => {
    const aOrder = explicitOrder(a);
    const bOrder = explicitOrder(b);

    if (aOrder !== null && bOrder !== null && aOrder !== bOrder) {
      return aOrder - bOrder;
    }
    if (aOrder !== null && bOrder === null) return -1;
    if (aOrder === null && bOrder !== null) return 1;

    return linkRank(a?.link) - linkRank(b?.link);
  });
}
