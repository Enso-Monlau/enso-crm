<?php
namespace Database\Seeders;
use Illuminate\Database\Seeder;
use App\Models\EnsoCollection;

class EnsoCollectionSeeder extends Seeder
{
    public function run(): void { 
        EnsoCollection::factory(10)->create();
    }
}