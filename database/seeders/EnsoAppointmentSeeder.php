<?php
namespace Database\Seeders;
use Illuminate\Database\Seeder;
use App\Models\EnsoAppointment; 

class EnsoAppointmentSeeder extends Seeder
{
    public function run(): void
    {
        // Generamos 15 citas en la agenda.
        EnsoAppointment::factory(15)->create();
    }
}