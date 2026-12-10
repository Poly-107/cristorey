<?php

namespace App\Http\Controllers;

use App\Models\Agreement;
use App\Support\Funeraria;
use Illuminate\Http\Request;
use Inertia\Inertia;

class AgreementController extends Controller
{
    public function index(Request $request)
    {
        $query = Agreement::query()->orderByDesc('active')->orderBy('institution_name');

        if ($search = trim((string) $request->input('q', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('institution_name', 'like', "%{$search}%")
                    ->orWhere('beneficiaries', 'like', "%{$search}%")
                    ->orWhere('benefit_description', 'like', "%{$search}%")
                    ->orWhere('contact_name', 'like', "%{$search}%");
            });
        }

        if ($status = $request->input('status')) {
            $query->where('status', $status);
        }

        if ($request->input('active') === '1') {
            $query->where('active', true);
        } elseif ($request->input('active') === '0') {
            $query->where('active', false);
        }

        $agreements = $query->get();
        $all = Agreement::all();

        return Inertia::render('agreements/index', [
            'agreements' => $agreements,
            'filters' => [
                'q' => $request->input('q', ''),
                'status' => $request->input('status', ''),
                'active' => $request->input('active', ''),
            ],
            'summary' => [
                'total_count' => $all->count(),
                'active_count' => $all->where('active', true)->count(),
                'avg_discount' => $all->where('active', true)->count() > 0
                    ? (int) round($all->where('active', true)->avg('discount_percent'))
                    : 0,
            ],
            'statuses' => Funeraria::AGREEMENT_STATUSES,
        ]);
    }

    public function store(Request $request)
    {
        Agreement::create($this->validateData($request));

        return redirect()->route('convenios.index')->with('success', 'Convenio registrado.');
    }

    public function update(Request $request, Agreement $agreement)
    {
        $agreement->update($this->validateData($request));

        return redirect()->route('convenios.index')->with('success', 'Convenio actualizado.');
    }

    public function toggleActive(Agreement $agreement)
    {
        $agreement->update(['active' => ! $agreement->active]);

        return back()->with('success', $agreement->active
            ? 'Convenio activado.'
            : 'Convenio desactivado. Se mantiene en el historial.');
    }

    private function validateData(Request $request): array
    {
        return $request->validate([
            'institution_name' => 'required|string|max:255',
            'beneficiaries' => 'nullable|string|max:255',
            'discount_percent' => 'required|integer|min:0|max:100',
            'benefit_description' => 'nullable|string|max:500',
            'contact_name' => 'nullable|string|max:255',
            'contact_phone' => 'nullable|string|max:30',
            'status' => 'required|string|in:'.implode(',', Funeraria::AGREEMENT_STATUSES),
            'starts_on' => 'nullable|date',
            'ends_on' => 'nullable|date|after_or_equal:starts_on',
            'notes' => 'nullable|string|max:2000',
            'active' => 'sometimes|boolean',
        ]);
    }
}
