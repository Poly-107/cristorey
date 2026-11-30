<?php

namespace App\Http\Controllers;

use App\Models\Invoice;
use App\Models\Reservation;
use App\Models\ReservationPayment;
use App\Models\Service;
use App\Support\Funeraria;
use Illuminate\Http\Request;
use Inertia\Inertia;

class FinanceController extends Controller
{
    public function index(Request $request)
    {
        $filters = $this->filters($request);

        return Inertia::render('finance/index', [
            ...$this->build($filters),
            'filters' => $filters,
        ]);
    }

    public function print(Request $request)
    {
        $filters = $this->filters($request);

        return Inertia::render('print/finance', [
            ...$this->build($filters),
            'filters' => $filters,
            'company' => [
                'name' => 'Funeraria Cristo Rey',
                'rut' => '76.123.456-7',
                'address' => 'Av. Alemania 0450, Temuco, Chile',
                'phone' => '+56 45 221 4500',
            ],
        ]);
    }

    public function export(Request $request, string $format)
    {
        $filters = $this->filters($request);
        $data = $this->build($filters);
        $section = $this->section($request);

        [$headers, $rows] = match ($section) {
            'boletas' => $this->invoiceExport($data['invoices']),
            'abonos' => $this->paymentExport($data['payments']),
            'saldos' => $this->receivableExport($data['receivables']),
            default => $this->overviewExport($data['overview']),
        };

        $filename = 'finanzas-'.$section.'-'.$filters['start'].'-'.$filters['end'];

        if ($format === 'excel') {
            $html = "\xEF\xBB\xBF".'<html><head><meta charset="UTF-8"></head><body><table border="1">';
            $html .= '<tr>'.implode('', array_map(fn ($header) => '<th>'.e($header).'</th>', $headers)).'</tr>';
            foreach ($rows as $row) {
                $html .= '<tr>'.implode('', array_map(fn ($cell) => '<td>'.e((string) $cell).'</td>', $row)).'</tr>';
            }
            $html .= '</table></body></html>';

            return response($html, 200, [
                'Content-Type' => 'application/vnd.ms-excel; charset=UTF-8',
                'Content-Disposition' => 'attachment; filename="'.$filename.'.xls"',
            ]);
        }

        $csv = "\xEF\xBB\xBF".implode(';', $headers)."\n";
        foreach ($rows as $row) {
            $csv .= implode(';', array_map(fn ($cell) => '"'.str_replace('"', '""', (string) $cell).'"', $row))."\n";
        }

        return response($csv, 200, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="'.$filename.'.csv"',
        ]);
    }

    private function filters(Request $request): array
    {
        $start = $this->normalizeDate($request->input('start'), now()->startOfMonth()->toDateString());
        $end = $this->normalizeDate($request->input('end'), now()->endOfMonth()->toDateString());

        if ($start > $end) {
            [$start, $end] = [$end, $start];
        }

        return ['start' => $start, 'end' => $end];
    }

    private function normalizeDate(mixed $value, string $fallback): string
    {
        if (! is_string($value) || $value === '') {
            return $fallback;
        }

        $timestamp = strtotime($value);

        return $timestamp === false ? $fallback : date('Y-m-d', $timestamp);
    }

    private function section(Request $request): string
    {
        $section = (string) $request->input('section', 'resumen');

        return in_array($section, ['resumen', 'boletas', 'abonos', 'saldos'], true) ? $section : 'resumen';
    }

    private function build(array $filters): array
    {
        $start = $filters['start'];
        $end = $filters['end'];

        $invoices = Invoice::with(['service', 'reservation'])
            ->whereBetween('issue_date', [$start, $end])
            ->orderBy('issue_date')
            ->orderBy('id')
            ->get();

        $payments = ReservationPayment::with(['reservation.product'])
            ->whereBetween('paid_on', [$start, $end])
            ->orderBy('paid_on')
            ->orderBy('id')
            ->get();

        $reservations = Reservation::with('product')
            ->whereBetween('created_at', [$start.' 00:00:00', $end.' 23:59:59'])
            ->orderByDesc('id')
            ->get();

        $services = Service::whereBetween('service_date', [$start, $end])->get();

        $activeInvoices = $invoices->whereNull('voided_at');
        $invoicedReservationIds = Invoice::whereNotNull('reservation_id')
            ->whereNull('voided_at')
            ->pluck('reservation_id')
            ->all();
        $unbilledReservations = $reservations->whereNotIn('id', $invoicedReservationIds);

        $invoicesTotal = (int) $activeInvoices->sum('total');
        $paymentsTotal = (int) $payments->sum('amount');
        $salesTotal = $invoicesTotal + (int) $unbilledReservations->sum('total_value');
        $receivableTotal = (int) $reservations->sum(fn (Reservation $reservation) => $reservation->pending);
        $afpTotal = (int) $activeInvoices->sum('afp_discount');
        $ivaTotal = (int) $activeInvoices->sum('iva_amount');
        $copayTotal = (int) $activeInvoices->sum('family_copay');
        $voidedCount = $invoices->whereNotNull('voided_at')->count();
        $reservationCount = $reservations->filter(fn (Reservation $reservation) => $reservation->pending > 0)->count();
        $afpInvoices = $activeInvoices->where('afp_discount', '>', 0)->count();

        return [
            'summary' => [
                [
                    'label' => 'Ventas del período',
                    'value' => Funeraria::money($salesTotal),
                    'hint' => 'Boletas vigentes + reservas sin boleta',
                    'tone' => 'lavender',
                ],
                [
                    'label' => 'Recaudado (abonos + boletas)',
                    'value' => Funeraria::money($paymentsTotal + $invoicesTotal),
                    'hint' => Funeraria::money($paymentsTotal).' en abonos · '.Funeraria::money($invoicesTotal).' en boletas',
                    'tone' => 'green',
                ],
                [
                    'label' => 'Saldo por cobrar',
                    'value' => Funeraria::money($receivableTotal),
                    'hint' => $reservationCount.' '.($reservationCount === 1 ? 'reserva con saldo' : 'reservas con saldo'),
                    'tone' => 'amber',
                ],
                [
                    'label' => 'Cuota Mortuoria aplicada',
                    'value' => Funeraria::money($afpTotal),
                    'hint' => $afpInvoices.' '.($afpInvoices === 1 ? 'boleta con descuento AFP' : 'boletas con descuento AFP'),
                    'tone' => 'blue',
                ],
            ],
            'overview' => [
                ['label' => 'Boletas vigentes', 'value' => (string) $activeInvoices->count()],
                ['label' => 'Total boletas vigentes', 'value' => Funeraria::money($invoicesTotal)],
                ['label' => 'Abonos recibidos', 'value' => Funeraria::money($paymentsTotal)],
                ['label' => 'Recaudado total', 'value' => Funeraria::money($paymentsTotal + $invoicesTotal)],
                ['label' => 'Saldo por cobrar', 'value' => Funeraria::money($receivableTotal)],
                ['label' => 'Cuota Mortuoria AFP', 'value' => Funeraria::money($afpTotal)],
                ['label' => 'Copago familiar', 'value' => Funeraria::money($copayTotal)],
                ['label' => 'IVA de boletas vigentes', 'value' => Funeraria::money($ivaTotal)],
                ['label' => 'Boletas anuladas', 'value' => (string) $voidedCount],
                ['label' => 'Reservas del período', 'value' => (string) $reservations->count()],
                ['label' => 'Expedientes del período', 'value' => (string) $services->count()],
            ],
            'invoices' => $invoices->map(fn (Invoice $invoice) => [
                'id' => $invoice->id,
                'folio' => $invoice->folio,
                'issue_date' => $invoice->issue_date?->toDateString(),
                'origin' => $invoice->service
                    ? 'Expediente '.$invoice->service->code
                    : ($invoice->reservation ? 'Reserva '.$invoice->reservation->folio : 'Sin origen'),
                'customer' => $invoice->service?->deceased_name ?? $invoice->reservation?->customer_name ?? '—',
                'net_amount' => $invoice->net_amount,
                'iva_amount' => $invoice->iva_amount,
                'afp_discount' => $invoice->afp_discount,
                'family_copay' => $invoice->family_copay,
                'total' => $invoice->total,
                'voided' => $invoice->voided_at !== null,
            ])->all(),
            'payments' => $payments->map(fn (ReservationPayment $payment) => [
                'id' => $payment->id,
                'paid_on' => $payment->paid_on?->toDateString(),
                'reservation_folio' => $payment->reservation?->folio ?? '—',
                'customer' => $payment->reservation?->customer_name ?? '—',
                'product' => $payment->reservation?->product?->name ?? '—',
                'amount' => $payment->amount,
                'note' => $payment->note,
            ])->all(),
            'receivables' => $reservations
                ->filter(fn (Reservation $reservation) => $reservation->pending > 0)
                ->map(fn (Reservation $reservation) => [
                    'id' => $reservation->id,
                    'folio' => $reservation->folio,
                    'created_at' => $reservation->created_at?->toDateString(),
                    'customer' => $reservation->customer_name,
                    'product' => $reservation->product?->name ?? '—',
                    'total_value' => $reservation->total_value,
                    'paid_amount' => $reservation->paid_amount,
                    'pending' => $reservation->pending,
                    'status' => $reservation->status,
                ])
                ->values()
                ->all(),
        ];
    }

    private function overviewExport(array $overview): array
    {
        return [
            ['Concepto', 'Valor'],
            array_map(fn (array $item) => [$item['label'], $item['value']], $overview),
        ];
    }

    private function invoiceExport(array $invoices): array
    {
        return [
            ['Folio', 'Fecha', 'Origen', 'Cliente / Fallecido', 'Neto', 'IVA', 'AFP', 'Copago', 'Total', 'Estado'],
            array_map(fn (array $invoice) => [
                $invoice['folio'],
                $invoice['issue_date'],
                $invoice['origin'],
                $invoice['customer'],
                Funeraria::money($invoice['net_amount']),
                Funeraria::money($invoice['iva_amount']),
                Funeraria::money($invoice['afp_discount']),
                Funeraria::money($invoice['family_copay']),
                Funeraria::money($invoice['total']),
                $invoice['voided'] ? 'Anulada' : 'Vigente',
            ], $invoices),
        ];
    }

    private function paymentExport(array $payments): array
    {
        return [
            ['Fecha', 'Reserva', 'Cliente', 'Producto', 'Monto', 'Nota'],
            array_map(fn (array $payment) => [
                $payment['paid_on'],
                $payment['reservation_folio'],
                $payment['customer'],
                $payment['product'],
                Funeraria::money($payment['amount']),
                $payment['note'] ?? '',
            ], $payments),
        ];
    }

    private function receivableExport(array $receivables): array
    {
        return [
            ['Reserva', 'Fecha', 'Cliente', 'Producto', 'Total', 'Abonado', 'Saldo', 'Estado'],
            array_map(fn (array $reservation) => [
                $reservation['folio'],
                $reservation['created_at'],
                $reservation['customer'],
                $reservation['product'],
                Funeraria::money($reservation['total_value']),
                Funeraria::money($reservation['paid_amount']),
                Funeraria::money($reservation['pending']),
                $reservation['status'],
            ], $receivables),
        ];
    }
}
