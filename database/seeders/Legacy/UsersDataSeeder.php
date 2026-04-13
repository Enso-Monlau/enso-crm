<?php

namespace Database\Seeders\Legacy;

use App\Models\City;
use App\Models\DocumentType;
use App\Models\User;
use App\Models\UserData;
use Illuminate\Database\Seeder;

class UsersDataSeeder extends Seeder
{
    public function run(): void
    {
        /** City */
        $barcelona = City::where('name', 'Barcelona')->first();

        /** Document Type */
        $doc = DocumentType::where('abbreviation', 'DNI')->first();

        /** Users Data */
        $data = [
            'A001' => [
                'name' => 'Alizon',
                'last_name_1' => 'García',
                'last_name_2' => 'López',
                'birthdate' => '1998-05-12',
                'dni' => '12345678A',
                'address' => 'Carrer Mallorca 123',
                'postal_code' => '08036',
                'social_security' => '08 1234567890',
                'health_card' => 'CAT123456789',
                'phone_number' => '600111222',
                'city_id' => $barcelona->id,
                'document_type_id' => $doc->id,
                'fct_situation' => 'no_aplica',
                'fct_suitable' => true,
                'genre' => 'M',
                'lat' => '41.3851',
                'lon' => '2.1734',
            ],

            'A002' => [
                'name' => 'Laura',
                'last_name_1' => 'Martínez',
                'last_name_2' => 'Santos',
                'birthdate' => '1985-09-20',
                'dni' => '87654321B',
                'address' => 'Carrer Aragó 45',
                'postal_code' => '08015',
                'social_security' => '08 9876543210',
                'health_card' => 'CAT987654321',
                'phone_number' => '600222333',
                'city_id' => $barcelona->id,
                'document_type_id' => $doc->id,
                'fct_situation' => 'no_aplica',
                'fct_suitable' => true,
                'genre' => 'F',
                'lat' => '41.3890',
                'lon' => '2.1540',
            ],

            'A003' => [
                'name' => 'Carlos',
                'last_name_1' => 'Pérez',
                'last_name_2' => 'Ruiz',
                'birthdate' => '2003-02-10',
                'dni' => '11223344C',
                'address' => 'Carrer Marina 88',
                'postal_code' => '08025',
                'social_security' => '08 1122334455',
                'health_card' => 'CAT112233445',
                'phone_number' => '600333444',
                'city_id' => $barcelona->id,
                'document_type_id' => $doc->id,
                'fct_situation' => 'buscando_empresa',
                'fct_suitable' => true,
                'genre' => 'M',
                'lat' => '41.4036',
                'lon' => '2.1744',
            ],

            'A004' => [
                'name' => 'Marta',
                'last_name_1' => 'López',
                'last_name_2' => 'Gómez',
                'birthdate' => '2004-11-03',
                'dni' => '55667788D',
                'address' => 'Carrer Provença 201',
                'postal_code' => '08008',
                'social_security' => '08 5566778899',
                'health_card' => 'CAT556677889',
                'phone_number' => '600444555',
                'city_id' => $barcelona->id,
                'document_type_id' => $doc->id,
                'fct_situation' => 'en_curso',
                'fct_suitable' => true,
                'genre' => 'F',
                'lat' => '41.3948',
                'lon' => '2.1590',
            ],

            'A005' => [
                'name' => 'Jordi',
                'last_name_1' => 'Sánchez',
                'last_name_2' => 'Vidal',
                'birthdate' => '2002-07-25',
                'dni' => '99887766E',
                'address' => 'Carrer València 12',
                'postal_code' => '08010',
                'social_security' => '08 9988776655',
                'health_card' => 'CAT998877665',
                'phone_number' => '600555666',
                'city_id' => $barcelona->id,
                'document_type_id' => $doc->id,
                'fct_situation' => 'finalizado',
                'fct_suitable' => true,
                'genre' => 'M',
                'lat' => '41.3955',
                'lon' => '2.1682',
            ],
        ];

        foreach ($data as $identifier => $info) {
            $user = User::where('identifier', $identifier)->first();

            if ($user) {
                UserData::updateOrCreate(
                    ['user_id' => $user->id],
                    $info
                );
            }
        }
    }
}
