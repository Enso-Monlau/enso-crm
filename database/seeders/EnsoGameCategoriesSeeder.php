<?php

namespace Database\Seeders;

use App\Models\EnsoGameCategory;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class EnsoGameCategoriesSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $categories = [
            [
                'id' => 1,
                'name' => 'Lenguaje',
                'description' => 'Games that emphasize physical challenges, including hand-eye coordination and reaction time.',
            ],
            [
                'id' => 2,
                'name' => 'Atención',
                'description' => 'Games that focus on exploration, puzzle-solving, and narrative elements.',
            ],
            [
                'id' => 3,
                'name' => 'Memoria',
                'description' => 'Games where players assume the roles of characters in a fictional setting, often involving character development and story progression.',
            ],
            [
                'id' => 4,
                'name' => 'Planificación',
                'description' => 'Games that require players to plan and make decisions to achieve victory, often involving resource management and tactical thinking.',
            ],
            [
                'id' => 5,
                'name' => 'Visuoespacial',
                'description' => 'Games that involve spatial reasoning and visual perception, often requiring players to navigate or manipulate objects in a virtual space.',
            ],
            [
                'id' => 6,
                'name' => 'Musical',
                'description' => 'Games that combine elements from multiple cognitive domains, providing a comprehensive challenge to players.',
            ],
            [
                'id' => 7,
                'name' => 'Multilingüe',
                'description' => 'Games that combine elements from multiple cognitive domains, providing a comprehensive challenge to players.',
            ]
        ];

        foreach ($categories as $category) {
            EnsoGameCategory ::create($category);
        }
    }
}
