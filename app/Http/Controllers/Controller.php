<?php

namespace App\Http\Controllers;

use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

abstract class Controller
{
    protected function paginationMeta(\Illuminate\Pagination\LengthAwarePaginator $paginator): array
    {
        return [
            'currentPage' => $paginator->currentPage(),
            'totalItems'  => $paginator->total(),
            'pageSize'    => $paginator->perPage(),
        ];
    }

    /** IDs de los grupos donde el usuario autenticado está asignado como teacher/SOP. */
    protected function myManagedGroupIds(): Collection
    {
        return DB::table('enso_group_teachers')
            ->where('teacher_id', Auth::id())
            ->pluck('group_id');
    }
}
