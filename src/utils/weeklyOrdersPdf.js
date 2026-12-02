import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export function downloadWeeklyOrdersPdf(days, label, start) {
  const doc = new jsPDF();
  const body = days.flatMap(day => [
    [{ content: day.label, colSpan: 3, styles: { fillColor: [225, 241, 232], fontStyle: 'bold' } }],
    ...day.towns.flatMap(town => [
      [{ content: town.name, colSpan: 3, styles: { fillColor: [243, 248, 245], fontStyle: 'bold' } }],
      ...town.orders.map(order => [
        order.client,
        order.status,
        order.items.map(item => `${item.quantity} × ${item.name}`).join('\n') || 'Sin productos'
      ])
    ])
  ]);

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
