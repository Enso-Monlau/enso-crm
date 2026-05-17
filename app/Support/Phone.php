<?php

namespace App\Support;

use Illuminate\Validation\ValidationException;

class Phone
{
    public static function normalize(?string $raw): ?string
    {
        if (!$raw) {
            return null;
        }

        $clean = preg_replace('/[\s\-\(\)]/', '', $raw);

        if (str_starts_with($clean, '00')) {
            $clean = '+' . substr($clean, 2);
        }

        if (!str_starts_with($clean, '+')) {
            $clean = '+34' . $clean;
        }

        if (!preg_match('/^\+[0-9]{7,20}$/', $clean)) {
            throw ValidationException::withMessages([
                'phone_number' => 'El número de teléfono no es válido.',
            ]);
        }

        return $clean;
    }
}
