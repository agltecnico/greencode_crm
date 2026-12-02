const dayFormat = new Intl.DateTimeFormat('es-ES', { dateStyle: 'full', timeZone: 'UTC' });
const weekFormat = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const madridDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid', dateStyle: 'short' });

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
    const entry = {
      id: order.id,
      client: client?.commercialName || client?.name || 'Cliente desconocido',
      status: statuses[order.status] || 'Sin estado',
      items: (order.items || []).map(item => ({
        name: item.name || productNames.get(item.productId) || 'Producto desconocido',
        quantity: item.quantity
      }))
    };
    if (!days.has(day)) days.set(day, []);
    days.get(day).push(entry);
  }

  return [...days.keys()].sort().map(day => ({
    day,
    label: dayFormat.format(new Date(day)),
    orders: days.get(day).sort((a, b) => a.client.localeCompare(b.client, 'es'))
  }));
}
