<?php

namespace App\Http\Controllers;

use App\Models\Donation;
use App\Support\Funeraria;
use Illuminate\Http\Request;
use Inertia\Inertia;

class DonationController extends Controller
{
    public function index(Request $request)
    {
        $query = Donation::query()->orderByDesc('donated_on')->orderByDesc('id');

        if ($search = trim((string) $request->input('q', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('beneficiary_name', 'like', "%{$search}%")
                    ->orWhere('beneficiary_type', 'like', "%{$search}%")
                    ->orWhere('contribution_type', 'like', "%{$search}%")
                    ->orWhere('contact_name', 'like', "%{$search}%");
            });
        }

        if ($status = $request->input('status')) {
            $query->where('status', $status);
        }

        if ($type = $request->input('beneficiary_type')) {
            $query->where('beneficiary_type', $type);
        }

        if ($request->filled('from')) {
            $query->whereDate('donated_on', '>=', $request->date('from')->toDateString());
        }

        if ($request->filled('to')) {
            $query->whereDate('donated_on', '<=', $request->date('to')->toDateString());
        }

        if ($request->input('active') === '1') {
            $query->where('active', true);
        } elseif ($request->input('active') === '0') {
            $query->where('active', false);
        }

        $donations = $query->get();
        $all = Donation::all();

        return Inertia::render('donations/index', [
            'donations' => $donations,
            'filters' => [
                'q' => $request->input('q', ''),
                'status' => $request->input('status', ''),
                'beneficiary_type' => $request->input('beneficiary_type', ''),
                'from' => $request->input('from', ''),
                'to' => $request->input('to', ''),
                'active' => $request->input('active', ''),
            ],
            'summary' => [
                'total_count' => $all->count(),
                'active_count' => $all->where('active', true)->count(),
                'total_amount' => (int) $all->sum('amount_clp'),
                'year_amount' => (int) $all->filter(fn ($d) => $d->donated_on?->year === now()->year)->sum('amount_clp'),
                'teams_count' => $all->pluck('beneficiary_name')->filter()->unique()->count(),
            ],
            'statuses' => Funeraria::DONATION_STATUSES,
            'beneficiaryTypes' => Funeraria::DONATION_BENEFICIARY_TYPES,
            'contributionTypes' => Funeraria::DONATION_CONTRIBUTION_TYPES,
        ]);
    }

    public function store(Request $request)
    {
        Donation::create($this->validateData($request));

        return redirect()->route('donaciones.index')->with('success', 'Donativo/auspicio registrado.');
    }

    public function update(Request $request, Donation $donation)
    {
        $donation->update($this->validateData($request));

        return redirect()->route('donaciones.index')->with('success', 'Donativo/auspicio actualizado.');
    }

    public function toggleActive(Donation $donation)
    {
        $donation->update(['active' => ! $donation->active]);

        return back()->with('success', $donation->active
            ? 'Donativo/auspicio activado.'
            : 'Donativo/auspicio desactivado. Se mantiene en el historial.');
    }

    private function validateData(Request $request): array
    {
        return $request->validate([
            'beneficiary_name' => 'required|string|max:255',
            'beneficiary_type' => 'required|string|in:'.implode(',', Funeraria::DONATION_BENEFICIARY_TYPES),
            'contribution_type' => 'required|string|in:'.implode(',', Funeraria::DONATION_CONTRIBUTION_TYPES),
            'amount_clp' => 'nullable|integer|min:0',
            'donated_on' => 'required|date',
            'status' => 'required|string|in:'.implode(',', Funeraria::DONATION_STATUSES),
            'contact_name' => 'nullable|string|max:255',
            'contact_phone' => 'nullable|string|max:30',
            'description' => 'nullable|string|max:2000',
            'notes' => 'nullable|string|max:2000',
            'active' => 'sometimes|boolean',
        ]);
    }
}
