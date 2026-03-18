<?php
namespace Database\Seeders;
use Illuminate\Database\Seeder;
use App\Models\DocumentType; 

class DocumentTypeSeeder extends Seeder
{
    public function run(): void
    {
        // Creamos 4 tipos de documentos (ej. DNI, NIE, Pasaporte)
        DocumentType::factory(4)->create();
    }
}