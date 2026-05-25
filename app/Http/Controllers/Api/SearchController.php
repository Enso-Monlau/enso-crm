<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AdGroup;
use App\Models\EnsoGroup;
use App\Models\EnsoSlug;
use App\Models\EnsoUser;
use Illuminate\Http\Request;

class SearchController extends Controller
{
    public function users(Request $request)
    {
        $q    = $request->input('q', '');
        $role = $request->input('role');

        $query = EnsoUser::whereNull('deleted_at')
            ->where(fn ($q2) => $q2
                ->whereRaw("CONCAT(COALESCE(name,''), ' ', COALESCE(last_name_1,'')) ILIKE ?", ["%{$q}%"])
                ->orWhere('email', 'ilike', "%{$q}%")
            );

        if ($role) {
            $query->whereHas('ensoGroups.roleAssignation.role', fn ($q2) => $q2->where('name', $role));
        }

        $results = $query->limit(10)->get();

        return response()->json(
            $results->map(fn (EnsoUser $u) => [
                'value' => (string) $u->id,
                'label' => $u->fullName(),
                'meta'  => ['id' => (string) $u->id, 'email' => $u->email ?? ''],
            ])
        );
    }

    public function groups(Request $request)
    {
        $q    = $request->input('q', '');
        $role = $request->input('role');

        $query = EnsoGroup::whereNull('deleted_at')
            ->where('is_system', false)
            ->where('name', 'ilike', "%{$q}%");

        if ($role) {
            $query->whereHas('roleAssignation.role', fn ($q2) => $q2->where('name', $role));
        }

        $results = $query->withCount('ensoUsers')->limit(10)->get();

        return response()->json(
            $results->map(fn ($g) => [
                'value' => (string) $g->id,
                'label' => $g->name,
                'meta'  => ['studentsCount' => $g->enso_users_count],
            ])
        );
    }

    public function adGroups(Request $request)
    {
        $q = $request->input('q', '');

        $results = AdGroup::where('name', 'ilike', "%{$q}%")
            ->orderBy('name')
            ->limit(15)
            ->get();

        return response()->json(
            $results->map(fn ($g) => [
                'value' => (string) $g->id,
                'label' => $g->name,
                'meta'  => ['description' => $g->description ?? ''],
            ])
        );
    }

    public function collections(Request $request)
    {
        $q = $request->input('q', '');

        $results = \App\Models\EnsoCollection::whereNull('deleted_at')
            ->where('name', 'ilike', "%{$q}%")
            ->orderBy('name')
            ->limit(10)
            ->get();

        return response()->json(
            $results->map(fn ($c) => [
                'value' => (string) $c->id,
                'label' => $c->name,
                'meta'  => ['dueDate' => $c->due_date?->format('Y-m-d\TH:i')],
            ])
        );
    }

    public function slugs(Request $request)
    {
        $q = $request->input('q', '');

        $results = EnsoSlug::where('slug', 'ilike', "%{$q}%")
            ->orderBy('slug')
            ->limit(20)
            ->get();

        return response()->json(
            $results->map(fn ($s) => [
                'value' => (string) $s->id,
                'label' => $s->slug,
                'meta'  => ['description' => $s->description ?? ''],
            ])
        );
    }
}
