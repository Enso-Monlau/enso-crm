<?php

namespace App\Http\Controllers;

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
}
