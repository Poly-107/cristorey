import { Head } from '@inertiajs/react';
import { Printer } from 'lucide-react';
import { clp, dateES } from '@/components/funeraria/ui';

type SummaryItem = { label: string; value: string; hint?: string };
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
    company: { name: string; rut: string; address: string; phone: string };
};

export default function PrintFinance({ filters, summary, overview, invoices, payments, receivables, company }: Props) {
    return (
        <>
            <Head title="Resumen financiero" />
            <div className="min-h-screen bg-[#faf8f5] py-6">
                <div className="no-print mx-auto mb-4 flex max-w-6xl justify-end px-4">
                    <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#7b68ae] px-4 py-2 text-sm font-medium text-white hover:bg-[#69579b]"
                    >
                        <Printer className="size-4" /> Imprimir / guardar como PDF
                    </button>
                </div>

                <article className="mx-auto max-w-6xl bg-white p-10 text-[#2d2542] shadow-sm">
                    <header className="flex items-start justify-between border-b-2 border-[#7b68ae] pb-5">
                        <div>
                            <h1 className="text-2xl font-semibold">{company.name}</h1>
                            <p className="mt-1 text-sm text-[#6f6878]">RUT {company.rut} · {company.address}</p>
                            <p className="text-sm text-[#6f6878]">{company.phone}</p>
                        </div>
                        <div className="text-right text-sm">
                            <p className="text-xs uppercase tracking-wide text-[#8b8495]">Resumen financiero</p>
                            <p className="mt-1 font-semibold text-[#5a4a86]">{dateES(filters.start)} – {dateES(filters.end)}</p>
                        </div>
                    </header>

                    <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {summary.map((item) => (
                            <div key={item.label} className="rounded-lg border border-[#e5dfd5] p-4">
                                <p className="text-xs uppercase tracking-wide text-[#8b8495]">{item.label}</p>
                                <p className="mt-2 text-xl font-semibold text-[#2d2542]">{item.value}</p>
                                {item.hint && <p className="mt-1 text-xs text-[#8b8495]">{item.hint}</p>}
                            </div>
                        ))}
                    </section>

                    <section className="mt-8">
                        <h2 className="mb-4 border-b border-[#e5dfd5] pb-2 text-sm font-semibold uppercase tracking-wide text-[#7b68ae]">Resumen general</h2>
                        <dl className="grid gap-x-8 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
                            {overview.map((item) => (
                                <div key={item.label} className="flex items-center justify-between gap-3 border-b border-[#f1ece5] py-2">
                                    <dt className="text-sm text-[#6f6878]">{item.label}</dt>
                                    <dd className="text-sm font-semibold text-[#2d2542]">{item.value}</dd>
                                </div>
                            ))}
                        </dl>
                    </section>

                    <section className="mt-8">
                        <h2 className="mb-4 border-b border-[#e5dfd5] pb-2 text-sm font-semibold uppercase tracking-wide text-[#7b68ae]">Boletas del período</h2>
                        <table className="w-full text-left text-xs">
                            <thead>
                                <tr className="border-b border-[#e5dfd5] text-[#8b8495]">
                                    <th className="py-2">Folio</th>
                                    <th className="py-2">Fecha</th>
                                    <th className="py-2">Origen</th>
                                    <th className="py-2">Cliente / Fallecido</th>
                                    <th className="py-2 text-right">Neto</th>
                                    <th className="py-2 text-right">IVA</th>
                                    <th className="py-2 text-right">AFP</th>
                                    <th className="py-2 text-right">Copago</th>
                                    <th className="py-2 text-right">Total</th>
                                    <th className="py-2">Estado</th>
                                </tr>
                            </thead>
                            <tbody>
                                {invoices.length === 0 && (
                                    <tr><td colSpan={10} className="py-4 text-center text-[#8b8495]">Sin boletas en el período.</td></tr>
                                )}
                                {invoices.map((invoice) => (
                                    <tr key={invoice.id} className="border-b border-[#f1ece5]">
                                        <td className="py-2 font-medium text-[#5a4a86]">{invoice.folio}</td>
                                        <td className="py-2">{dateES(invoice.issue_date)}</td>
                                        <td className="py-2">{invoice.origin}</td>
                                        <td className="py-2">{invoice.customer}</td>
                                        <td className="py-2 text-right">{clp(invoice.net_amount)}</td>
                                        <td className="py-2 text-right">{clp(invoice.iva_amount)}</td>
                                        <td className="py-2 text-right">{invoice.afp_discount > 0 ? `-${clp(invoice.afp_discount)}` : clp(0)}</td>
                                        <td className="py-2 text-right">{clp(invoice.family_copay)}</td>
                                        <td className="py-2 text-right font-semibold">{clp(invoice.total)}</td>
                                        <td className="py-2">{invoice.voided ? 'Anulada' : 'Vigente'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </section>

                    <section className="mt-8">
                        <h2 className="mb-4 border-b border-[#e5dfd5] pb-2 text-sm font-semibold uppercase tracking-wide text-[#7b68ae]">Abonos recibidos</h2>
                        <table className="w-full text-left text-xs">
                            <thead>
                                <tr className="border-b border-[#e5dfd5] text-[#8b8495]">
                                    <th className="py-2">Fecha</th>
                                    <th className="py-2">Reserva</th>
                                    <th className="py-2">Cliente</th>
                                    <th className="py-2">Producto</th>
                                    <th className="py-2 text-right">Monto</th>
                                    <th className="py-2">Nota</th>
                                </tr>
                            </thead>
                            <tbody>
                                {payments.length === 0 && (
                                    <tr><td colSpan={6} className="py-4 text-center text-[#8b8495]">Sin abonos en el período.</td></tr>
                                )}
                                {payments.map((payment) => (
                                    <tr key={payment.id} className="border-b border-[#f1ece5]">
                                        <td className="py-2">{dateES(payment.paid_on)}</td>
                                        <td className="py-2 font-medium text-[#5a4a86]">{payment.reservation_folio}</td>
                                        <td className="py-2">{payment.customer}</td>
                                        <td className="py-2">{payment.product}</td>
                                        <td className="py-2 text-right font-semibold">{clp(payment.amount)}</td>
                                        <td className="py-2">{payment.note ?? '—'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </section>

                    <section className="mt-8">
                        <h2 className="mb-4 border-b border-[#e5dfd5] pb-2 text-sm font-semibold uppercase tracking-wide text-[#7b68ae]">Saldos por cobrar</h2>
                        <table className="w-full text-left text-xs">
                            <thead>
                                <tr className="border-b border-[#e5dfd5] text-[#8b8495]">
                                    <th className="py-2">Reserva</th>
                                    <th className="py-2">Fecha</th>
                                    <th className="py-2">Cliente</th>
                                    <th className="py-2">Producto</th>
                                    <th className="py-2 text-right">Total</th>
                                    <th className="py-2 text-right">Abonado</th>
                                    <th className="py-2 text-right">Saldo</th>
                                    <th className="py-2">Estado</th>
                                </tr>
                            </thead>
                            <tbody>
                                {receivables.length === 0 && (
                                    <tr><td colSpan={8} className="py-4 text-center text-[#8b8495]">Sin saldos pendientes en el período.</td></tr>
                                )}
                                {receivables.map((reservation) => (
                                    <tr key={reservation.id} className="border-b border-[#f1ece5]">
                                        <td className="py-2 font-medium text-[#5a4a86]">{reservation.folio}</td>
                                        <td className="py-2">{dateES(reservation.created_at)}</td>
                                        <td className="py-2">{reservation.customer}</td>
                                        <td className="py-2">{reservation.product}</td>
                                        <td className="py-2 text-right">{clp(reservation.total_value)}</td>
                                        <td className="py-2 text-right">{clp(reservation.paid_amount)}</td>
                                        <td className="py-2 text-right font-semibold">{clp(reservation.pending)}</td>
                                        <td className="py-2">{reservation.status}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </section>

                    <footer className="mt-16 border-t border-[#e5dfd5] pt-6 text-center text-xs text-[#8b8495]">
                        Documento generado por el sistema de gestión de Funeraria Cristo Rey · Temuco, Chile
                    </footer>
                </article>
            </div>
        </>
    );
}
