const dayFormat = new Intl.DateTimeFormat('es-ES', { dateStyle: 'full', timeZone: 'UTC' });
const weekFormat = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const madridDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid', dateStyle: 'short' });
const byName = new Intl.Collator('es', { sensitivity: 'base' });

export function shiftDay(day, offset) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

export function currentWeekStart() {
  const today = madridDate.format(new Date());
  const weekday = new Date(`${today}T00:00:00Z`).getUTCDay();
  return shiftDay(today, -((weekday + 6) % 7));
}

export function weekLabel(start, end) {
  return weekFormat.formatRange(new Date(start), new Date(end));
}

const statuses = {
  PENDING: 'Pendiente',
  PREPARED: 'Preparado',
  IN_TRANSIT: 'En reparto',
  DELIVERED: 'Entregado'
};

export function groupWeeklyOrders(orders, clients, products, start, end) {
  const clientsById = new Map(clients.map(client => [client.id, client]));
  const productNames = new Map(products.map(product => [product.id, product.name]));
  const days = new Map();

  for (const order of orders) {
    const day = String(order.date ?? '').slice(0, 10);
    if (day < start || day > end) continue;

    const client = clientsById.get(order.clientId);
    const city = client?.city?.trim().replace(/\s+/g, ' ') || '';
    const cityKey = city.toLocaleLowerCase('es').normalize('NFD').replace(/\p{Diacritic}/gu, '');
    if (!days.has(day)) days.set(day, new Map());
    const towns = days.get(day);
    if (!towns.has(cityKey)) {
      towns.set(cityKey, { key: cityKey, name: city || 'Sin población indicada', orders: [] });
    }

    towns.get(cityKey).orders.push({
      id: order.id,
      client: client?.commercialName || client?.name || 'Cliente desconocido',
      status: statuses[order.status] || 'Sin estado',
      items: (order.items || []).map(item => ({
        name: item.name || productNames.get(item.productId) || 'Producto desconocido',
        quantity: item.quantity
      }))
    });
  }

  return [...days.keys()].sort().map(day => ({
    day,
    label: dayFormat.format(new Date(day)),
    towns: [...days.get(day).values()]
      .sort((a, b) => Number(!a.key) - Number(!b.key) || byName.compare(a.name, b.name))
      .map(town => ({ ...town, orders: town.orders.sort((a, b) => byName.compare(a.client, b.client)) }))
  }));
}
