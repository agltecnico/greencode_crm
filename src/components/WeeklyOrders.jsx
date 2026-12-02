import { useState } from 'react';
import { ChevronLeft, ChevronRight, Download } from 'lucide-react';
import Swal from 'sweetalert2';
import { currentWeekStart, groupWeeklyOrders, shiftDay, weekLabel } from '../utils/weeklyOrders';
import './WeeklyOrders.css';

export default function WeeklyOrders({ orders, clients, products }) {
  const [start, setStart] = useState(currentWeekStart);
  const [downloading, setDownloading] = useState(false);
  const end = shiftDay(start, 6);
  const label = weekLabel(start, end);
  const days = groupWeeklyOrders(orders, clients, products, start, end);
  const orderCount = days.reduce((count, day) =>
    count + day.towns.reduce((subtotal, town) => subtotal + town.orders.length, 0), 0);

  async function downloadPdf() {
    setDownloading(true);
    try {
      const { downloadWeeklyOrdersPdf } = await import('../utils/weeklyOrdersPdf');
      downloadWeeklyOrdersPdf(days, label, start);
    } catch {
      await Swal.fire('Error al descargar', 'Vuelve a intentar la descarga del PDF.', 'error');
    } finally {
      setDownloading(false);
    }
  }

  return (
    <section className="weekly-orders" aria-label="Pedidos de la semana">
      <div className="weekly-orders-toolbar">
        <div>
          <h3>Pedidos de la semana</h3>
          <p>Todos los clientes · {orderCount} pedidos</p>
        </div>
        <div className="weekly-orders-navigation">
          <button type="button" className="btn btn-secondary" aria-label="Semana anterior" onClick={() => setStart(shiftDay(start, -7))}><ChevronLeft size={18}/></button>
          <strong aria-live="polite">{label}</strong>
          <button type="button" className="btn btn-secondary" aria-label="Semana siguiente" onClick={() => setStart(shiftDay(start, 7))}><ChevronRight size={18}/></button>
        </div>
        <button type="button" className="btn btn-secondary" onClick={downloadPdf} disabled={!days.length || downloading}>
          <Download size={16}/> {downloading ? 'Preparando PDF…' : 'Descargar PDF'}
        </button>
      </div>
      {days.length === 0 && <p className="weekly-orders-empty">No hay pedidos en esta semana.</p>}
      {days.map(day => (
        <section key={day.day} className="weekly-orders-day">
          <h4>{day.label}</h4>
          {day.towns.map(town => (
            <section key={town.key} className="weekly-orders-town">
              <h5>{town.name}</h5>
              <ul className="weekly-orders-list">
                {town.orders.map(order => (
                  <li key={order.id}>
                    <div className="weekly-orders-client">
                      <strong>{order.client}</strong>
                      <small>{order.status}</small>
                    </div>
                    {order.items.length ? (
                      <ul className="weekly-orders-products">
                        {order.items.map((item, index) => <li key={index}><strong>{item.quantity} ×</strong> {item.name}</li>)}
                      </ul>
                    ) : <span>Sin productos</span>}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </section>
      ))}
    </section>
  );
}
