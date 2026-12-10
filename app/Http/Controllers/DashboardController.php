<?php

namespace App\Http\Controllers;

use App\Models\Absence;
use App\Models\CalendarEvent;
use App\Models\CatalogItem;
use App\Models\Donation;
use App\Models\Invoice;
use App\Models\Quote;
use App\Models\Reservation;
use App\Models\ReservationPayment;
use App\Models\Service;
use App\Models\Trip;
use App\Models\User;
use App\Support\Funeraria;
use Illuminate\Http\Request;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $services = Service::all();
        $products = CatalogItem::all();
        $pendingReservations = Reservation::all();

        $byStatus = collect(Funeraria::SERVICE_STATUSES)
            ->mapWithKeys(fn (string $status) => [$status => $services->where('status', $status)->count()]);

        $stockByCategory = collect(Funeraria::CATEGORIES)
            ->mapWithKeys(fn (string $category) => [$category => $products->where('category', $category)->sum('stock')]);

        $criticalStock = $products
            ->filter(fn ($product) => $product->active && $product->stock <= $product->min_stock)
            ->sortBy('stock')
            ->take(6)
            ->values()
            ->map(fn ($product) => [
                'id' => $product->id,
                'name' => $product->name,
                'category' => $product->category,
                'stock' => $product->stock,
                'min_stock' => $product->min_stock,
            ]);

        $financial = null;
        if ($user->role === 'dueno') {
            $monthly = [];
            for ($i = 5; $i >= 0; $i--) {
                $month = now()->startOfMonth()->subMonths($i);
                $monthly[$month->format('Y-m')] = (int) Invoice::whereNull('voided_at')
                    ->whereBetween('issue_date', [$month->toDateString(), $month->copy()->endOfMonth()->toDateString()])
                    ->sum('total');
            }

            $aging = ['0 a 30 dÃ­as' => 0, '31 a 60 dÃ­as' => 0, 'MÃ¡s de 60 dÃ­as' => 0];
            foreach ($pendingReservations as $reservation) {
                if ($reservation->pending <= 0) {
                    continue;
                }
                $days = $reservation->created_at->diffInDays(now());
                $bucket = $days <= 30 ? '0 a 30 dÃ­as' : ($days <= 60 ? '31 a 60 dÃ­as' : 'MÃ¡s de 60 dÃ­as');
                $aging[$bucket] += $reservation->pending;
            }

            $financial = [
                'invoices_total' => (int) Invoice::whereNull('voided_at')->sum('total'),
                'payments_received' => (int) ReservationPayment::sum('amount'),
                'pending_balance' => (int) $pendingReservations->sum('pending'),
                'invoice_count' => Invoice::whereNull('voided_at')->count(),
                'voided_count' => Invoice::whereNotNull('voided_at')->count(),
                'active_users' => User::where('is_active', true)->count(),
                'low_stock' => $products->filter(fn ($product) => $product->stock < $product->min_stock)->count(),
                'pending_absences' => Absence::where('status', 'Pendiente')->count(),
                'trips_in_progress' => Trip::where('status', 'En curso')->count(),
                'monthly' => $monthly,
                'aging' => $aging,
            ];
        }

        $donations = null;
        if (in_array($user->role, ['dueno', 'encargado'], true)) {
            $allDonations = Donation::all();
            $donations = [
                'total_count' => $allDonations->count(),
                'active_count' => $allDonations->where('active', true)->count(),
                'total_amount' => (int) $allDonations->sum('amount_clp'),
                'year_amount' => (int) $allDonations->filter(fn ($d) => $d->donated_on?->year === now()->year)->sum('amount_clp'),
                'teams_count' => $allDonations->pluck('beneficiary_name')->filter()->unique()->count(),
                'recent' => $allDonations->sortByDesc('donated_on')->take(4)->values()->map(fn ($d) => [
                    'id' => $d->id,
                    'beneficiary_name' => $d->beneficiary_name,
                    'beneficiary_type' => $d->beneficiary_type,
                    'contribution_type' => $d->contribution_type,
                    'amount_clp' => $d->amount_clp,
                    'donated_on' => $d->donated_on?->toDateString(),
                    'status' => $d->status,
                    'active' => $d->active,
                ]),
            ];
        }

        $urgentServices = $services
            ->whereIn('status', ['Urgente', 'Documentos pendientes'])
            ->sortByDesc('service_date')
            ->take(5)
            ->values()
            ->map(fn ($s) => [
                'id' => $s->id,
                'code' => $s->code,
                'deceased_name' => $s->deceased_name,
                'service_date' => $s->service_date?->toDateString(),
                'status' => $s->status,
            ]);

        return Inertia::render('dashboard', [
            'stats' => [
                'services' => $services->count(),
                'urgent' => $services->where('status', 'Urgente')->count(),
                'stock' => (int) $products->sum('stock'),
                'reservations' => Reservation::count(),
                'invoices' => Invoice::count(),
                'quotes' => Quote::count(),
                'trips_in_progress' => Trip::where('status', 'En curso')->count(),
                'trips_today' => Trip::whereDate('trip_date', now()->toDateString())->count(),
                'pending_reservations' => $pendingReservations->filter(fn ($r) => $r->status !== 'Entregado')->count(),
                'pending_balance' => (int) $pendingReservations->sum('pending'),
            ],
            'byStatus' => $byStatus,
            'stockByCategory' => $stockByCategory,
            'criticalStock' => $criticalStock,
            'urgentServices' => $urgentServices,
            'financial' => $financial,
            'donations' => $donations,
            'upcoming' => CalendarEvent::where('event_date', '>=', now()->toDateString())
                ->orderBy('event_date')->orderBy('start_time')->limit(6)
                ->get(['id', 'title', 'type', 'event_date', 'start_time', 'location']),
            'myTrips' => Trip::with(['vehicle', 'driver'])
                ->whereDate('trip_date', now()->toDateString())
                ->when($user->role === 'chofer', fn ($query) => $query->where('driver_id', $user->id))
                ->orderBy('start_time')->limit(8)->get(),
            'recentServices' => Service::with('product')->latest('service_date')->limit(5)->get(),
            'constants' => [
                'statuses' => Funeraria::SERVICE_STATUSES,
                'categories' => Funeraria::CATEGORIES,
            ],
        ]);
    }
}

