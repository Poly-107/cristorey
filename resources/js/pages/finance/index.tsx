import { Head, router } from '@inertiajs/react';
import { CircleDollarSign, Download, Printer, Receipt, ShieldCheck, Wallet } from 'lucide-react';
import { useState } from 'react';
import {
    Badge,
    Button,
    Card,
    EmptyState,
    Field,
    PageHeader,
    StatCard,
    TableShell,
    Td,
    Th,
    clp,
    dateES,
    toneForStatus,
} from '@/components/funeraria/ui';

type SummaryItem = {
    label: string;
    value: string;
    hint?: string;
    tone?: 'lavender' | 'green' | 'amber' | 'blue';
};

type OverviewItem = { label: string; value: string };

type InvoiceRow = {
    id: number;
    folio: string;
    issue_date: string | null;
    origin: string;
    customer: string;
    net_amount: number;
    iva_amount: number;
    afp_discount: number;
    family_copay: number;
    total: number;
    voided: boolean;
};

type PaymentRow = {
    id: number;
    paid_on: string | null;
    reservation_folio: string;
    customer: string;
    product: string;
    amount: number;
    note: string | null;
};

type ReceivableRow = {
    id: number;
    folio: string;
    created_at: string | null;
    customer: string;
    product: string;
    total_value: number;
    paid_amount: number;
    pending: number;
    status: string;
};

type Props = {
    filters: { start: string; end: string };
    summary: SummaryItem[];
    overview: OverviewItem[];
    invoices: InvoiceRow[];
    payments: PaymentRow[];
    receivables: ReceivableRow[];
};

const exportSections = [
    { value: 'resumen', label: 'Resumen general' },
    { value: 'boletas', label: 'Boletas' },
    { value: 'abonos', label: 'Abonos' },
    { value: 'saldos', label: 'Saldos por cobrar' },
];

export default function Finance({ filters, summary, overview, invoices, payments, receivables }: Props) {
    const [start, setStart] = useState(filters.start);
    const [end, setEnd] = useState(filters.end);
    const [exportSection, setExportSection] = useState('resumen');

    const query = `start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`;
    const icons = [
        <Wallet className="size-5" />,
        <Receipt className="size-5" />,
        <CircleDollarSign className="size-5" />,
        <ShieldCheck className="size-5" />,
    ];

    const apply = () => {
        router.get('/finanzas', { start, end }, { preserveState: true });
    };

    return (
        <>
            <Head title="Finanzas" />
            <div className="p-4 sm:p-6 lg:p-8">
                <PageHeader
                    title="Finanzas"
                    subtitle="Ventas, recaudación, saldos por cobrar y Cuota Mortuoria en un rango de fechas."
                    actions={
                        <>
                            <div className="flex items-center gap-2">
                                <select
                                    aria-label="Sección a exportar"
                                    className="rounded-lg border border-[#e5dfd5] bg-white px-3 py-2 text-sm text-[#2d2542]"
                                    value={exportSection}
                                    onChange={(event) => setExportSection(event.target.value)}
                                >
                                    {exportSections.map((section) => (
                                        <option key={section.value} value={section.value}>{section.label}</option>
                                    ))}
                                </select>
                                <a
                                    href={`/finanzas/exportar/csv?${query}&section=${exportSection}`}
                                    className="inline-flex items-center gap-2 rounded-lg border border-[#e5dfd5] bg-white px-3 py-2 text-sm font-medium text-[#5a4a86] hover:bg-[#f1ecf8]"
                                >
                                    <Download className="size-4" /> CSV
                                </a>
                            </div>
                            <a
                                href={`/finanzas/imprimir?${query}`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-2 rounded-lg border border-[#e5dfd5] bg-white px-3 py-2 text-sm font-medium text-[#5a4a86] hover:bg-[#f1ecf8]"
                            >
                                <Printer className="size-4" /> Imprimir
                            </a>
                        </>
                    }
                />

                <Card className="mb-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                        <Field label="Fecha desde">
                            <input type="date" className="funeraria-input" value={start} onChange={(event) => setStart(event.target.value)} />
                        </Field>
                        <Field label="Fecha hasta">
                            <input type="date" className="funeraria-input" value={end} onChange={(event) => setEnd(event.target.value)} />
                        </Field>
                        <Button onClick={apply}>Aplicar filtro</Button>
                        <p className="text-xs text-[#8b8495] sm:pb-2">
                            Rango aplicado: {dateES(filters.start)} – {dateES(filters.end)}
                        </p>
                    </div>
                </Card>

                <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {summary.map((item, index) => (
                        <StatCard
                            key={item.label}
                            label={item.label}
                            value={item.value}
                            hint={item.hint}
                            tone={item.tone}
                            icon={icons[index]}
                        />
                    ))}
                </div>

                <Card className="mb-5">
                    <div className="mb-4 flex items-center gap-2">
                        <Wallet className="size-5 text-[#7b68ae]" />
                        <div>
                            <h2 className="text-base font-semibold text-[#2d2542]">Resumen general</h2>
                            <p className="text-xs text-[#8b8495]">Cifras consolidadas del rango seleccionado.</p>
                        </div>
                    </div>
                    <dl className="grid gap-x-8 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
                        {overview.map((item) => (
                            <div key={item.label} className="flex items-center justify-between gap-3 border-b border-[#f1ece5] py-2">
                                <dt className="text-sm text-[#6f6878]">{item.label}</dt>
                                <dd className="text-sm font-semibold text-[#2d2542]">{item.value}</dd>
                            </div>
                        ))}
                    </dl>
                </Card>

                <Card padded={false} className="mb-5">
                    <div className="border-b border-[#e5dfd5] p-5">
                        <h2 className="text-base font-semibold text-[#2d2542]">Boletas del período</h2>
                        <p className="mt-0.5 text-xs text-[#8b8495]">
                            Incluye boletas anuladas para auditoría; solo las vigentes suman en los totales.
                        </p>
                    </div>
                    {invoices.length === 0 ? (
                        <div className="p-5"><EmptyState message="No hay boletas en el rango seleccionado." /></div>
                    ) : (
                        <TableShell>
                            <thead>
                                <tr>
                                    <Th>Folio</Th>
                                    <Th>Fecha</Th>
                                    <Th>Origen</Th>
                                    <Th>Cliente / Fallecido</Th>
                                    <Th>Neto</Th>
                                    <Th>IVA</Th>
                                    <Th>AFP</Th>
                                    <Th>Copago</Th>
                                    <Th>Total</Th>
                                    <Th>Estado</Th>
                                </tr>
                            </thead>
                            <tbody>
                                {invoices.map((invoice) => (
                                    <tr key={invoice.id} className={invoice.voided ? 'opacity-60' : ''}>
                                        <Td className="font-medium text-[#5a4a86]">{invoice.folio}</Td>
                                        <Td>{dateES(invoice.issue_date)}</Td>
                                        <Td>{invoice.origin}</Td>
                                        <Td>{invoice.customer}</Td>
                                        <Td>{clp(invoice.net_amount)}</Td>
                                        <Td>{clp(invoice.iva_amount)}</Td>
                                        <Td>{invoice.afp_discount > 0 ? `-${clp(invoice.afp_discount)}` : clp(0)}</Td>
                                        <Td>{clp(invoice.family_copay)}</Td>
                                        <Td className="font-semibold">{clp(invoice.total)}</Td>
                                        <Td>
                                            <Badge tone={invoice.voided ? 'red' : 'green'}>
                                                {invoice.voided ? 'Anulada' : 'Vigente'}
                                            </Badge>
                                        </Td>
                                    </tr>
                                ))}
                            </tbody>
                        </TableShell>
                    )}
                </Card>

                <Card padded={false} className="mb-5">
                    <div className="border-b border-[#e5dfd5] p-5">
                        <h2 className="text-base font-semibold text-[#2d2542]">Abonos recibidos</h2>
                        <p className="mt-0.5 text-xs text-[#8b8495]">Pagos parciales registrados en reservas durante el período.</p>
                    </div>
                    {payments.length === 0 ? (
                        <div className="p-5"><EmptyState message="No hay abonos en el rango seleccionado." /></div>
                    ) : (
                        <TableShell>
                            <thead>
                                <tr>
                                    <Th>Fecha</Th>
                                    <Th>Reserva</Th>
                                    <Th>Cliente</Th>
                                    <Th>Producto</Th>
                                    <Th>Monto</Th>
                                    <Th>Nota</Th>
                                </tr>
                            </thead>
                            <tbody>
                                {payments.map((payment) => (
                                    <tr key={payment.id}>
                                        <Td>{dateES(payment.paid_on)}</Td>
                                        <Td className="font-medium text-[#5a4a86]">{payment.reservation_folio}</Td>
                                        <Td>{payment.customer}</Td>
                                        <Td className="text-[#7a7285]">{payment.product}</Td>
                                        <Td className="font-semibold text-[#2f6b45]">{clp(payment.amount)}</Td>
                                        <Td className="text-[#7a7285]">{payment.note ?? '—'}</Td>
                                    </tr>
                                ))}
                            </tbody>
                        </TableShell>
                    )}
                </Card>

                <Card padded={false}>
                    <div className="border-b border-[#e5dfd5] p-5">
                        <h2 className="text-base font-semibold text-[#2d2542]">Saldos por cobrar</h2>
                        <p className="mt-0.5 text-xs text-[#8b8495]">Reservas del período que aún mantienen un saldo pendiente.</p>
                    </div>
                    {receivables.length === 0 ? (
                        <div className="p-5"><EmptyState message="No hay saldos pendientes en el rango seleccionado." /></div>
                    ) : (
                        <TableShell>
                            <thead>
                                <tr>
                                    <Th>Reserva</Th>
                                    <Th>Fecha</Th>
                                    <Th>Cliente</Th>
                                    <Th>Producto</Th>
                                    <Th>Total</Th>
                                    <Th>Abonado</Th>
                                    <Th>Saldo</Th>
                                    <Th>Estado</Th>
                                </tr>
                            </thead>
                            <tbody>
                                {receivables.map((reservation) => (
                                    <tr key={reservation.id}>
                                        <Td className="font-medium text-[#5a4a86]">{reservation.folio}</Td>
                                        <Td>{dateES(reservation.created_at)}</Td>
                                        <Td>{reservation.customer}</Td>
                                        <Td className="text-[#7a7285]">{reservation.product}</Td>
                                        <Td>{clp(reservation.total_value)}</Td>
                                        <Td>{clp(reservation.paid_amount)}</Td>
                                        <Td className="font-semibold text-[#8a651c]">{clp(reservation.pending)}</Td>
                                        <Td><Badge tone={toneForStatus(reservation.status)}>{reservation.status}</Badge></Td>
                                    </tr>
                                ))}
                            </tbody>
                        </TableShell>
                    )}
                </Card>

                <p className="mt-3 text-xs text-[#8b8495]">
                    Ventas = boletas vigentes + reservas del período sin boleta vigente. Recaudado = abonos + boletas vigentes.
                    La Cuota Mortuoria es un descuento AFP aplicado en boletas, no dinero recibido.
                </p>
            </div>
        </>
    );
}
