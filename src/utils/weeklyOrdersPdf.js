import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export function downloadWeeklyOrdersPdf({ towns, clientsWithoutOrders, varietyTotals }, label, start) {
  const doc = new jsPDF();
  const section = content => [{ content, colSpan: 3, styles: { fillColor: [225, 241, 232], fontStyle: 'bold' } }];
  const body = towns.flatMap(town => [
    section(town.name),
    ...town.orders.map(order => [
      order.client,
      order.status,
      order.items.map(item => `${item.quantity} × ${item.name}`).join('\n') || 'Sin productos'
    ])
  ]);
  body.push(
    section(`Clientes sin pedidos esta semana (${clientsWithoutOrders.length})`),
    ...(clientsWithoutOrders.length
      ? clientsWithoutOrders.map(client => [client.name, { content: client.town, colSpan: 2 }])
      : [[{ content: 'No hay empresas sin pedidos esta semana.', colSpan: 3 }]]),
    section('Total de unidades por variedad'),
    ...varietyTotals.map(total => [{ content: total.name, colSpan: 2 }, `${total.quantity} uds.`])
  );
  if (!varietyTotals.length) body.push([{ content: 'No hay unidades pedidas esta semana.', colSpan: 3 }]);

  autoTable(doc, {
    head: [['Cliente', 'Estado', 'Productos y cantidades']],
    body,
    margin: { top: 28, right: 12, bottom: 14, left: 12 },
    rowPageBreak: 'avoid',
    headStyles: { fillColor: [19, 84, 61] },
    styles: { fontSize: 10, cellPadding: 3, overflow: 'linebreak' },
    columnStyles: { 0: { cellWidth: 53 }, 1: { cellWidth: 27 } },
    willDrawPage: () => {
      doc.setFontSize(16);
      doc.text('Pedidos de la semana', 12, 12);
      doc.setFontSize(10);
      doc.text(label, 12, 19);
    },
    didDrawPage: ({ pageNumber }) => {
      doc.setFontSize(9);
      doc.text(String(pageNumber), 198, 288, { align: 'right' });
    }
  });
  doc.save(`pedidos-semana-${start}.pdf`);
}
