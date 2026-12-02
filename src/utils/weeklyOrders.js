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

export function buildWeeklyOrders(orders, clients, products, start, end) {
  const clientsById = new Map(clients.map(client => [client.id, client]));
  const productNames = new Map(products.map(product => [product.id, product.name]));
  const towns = new Map();
  const orderingClients = new Set();
  const totals = new Map();

  for (const order of orders) {
    const day = String(order.date ?? '').slice(0, 10);
    if (day < start || day > end) continue;

    orderingClients.add(order.clientId);
    const client = clientsById.get(order.clientId);
    const city = client?.city?.trim().replace(/\s+/g, ' ') || '';
    const cityKey = city.toLocaleLowerCase('es').normalize('NFD').replace(/\p{Diacritic}/gu, '');
    if (!towns.has(cityKey)) {
      towns.set(cityKey, { key: cityKey, name: city || 'Sin población indicada', orders: [] });
    }

    const items = (order.items || []).map(item => {
      const currentName = productNames.get(item.productId);
      const name = item.name || currentName || 'Producto desconocido';
      const quantity = Number(item.quantity);
      if (Number.isFinite(quantity) && quantity > 0) {
        const key = item.productId || name.trim().toLocaleLowerCase('es');
        const total = totals.get(key) || { name: currentName || name, quantity: 0 };
        total.quantity += quantity;
        totals.set(key, total);
      }
      return { name, quantity: item.quantity };
    });

    towns.get(cityKey).orders.push({
      id: order.id,
      client: client?.commercialName || client?.name || 'Cliente desconocido',
      status: statuses[order.status] || 'Sin estado',
      items
    });
  }

  const sortedTowns = [...towns.values()]
    .sort((a, b) => Number(!a.key) - Number(!b.key) || byName.compare(a.name, b.name))
    .map(town => ({ ...town, orders: town.orders.sort((a, b) => byName.compare(a.client, b.client)) }));

  const clientsWithoutOrders = clients
    .filter(client => client.isPrivateCustomer !== true && !orderingClients.has(client.id))
    .map(client => ({
      id: client.id,
      name: client.commercialName || client.name || 'Cliente desconocido',
      town: client.city?.trim() || 'Sin población indicada'
    }))
    .sort((a, b) => byName.compare(a.name, b.name));

  return {
    towns: sortedTowns,
    clientsWithoutOrders,
    varietyTotals: [...totals].map(([key, total]) => ({ key, ...total }))
      .sort((a, b) => byName.compare(a.name, b.name))
  };
}
