<?php
namespace Database\Seeders;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            // BLOQUE 1: Tablas independientes (Sin claves foráneas)
            CountrySeeder::class,
            TrainingAreaSeeder::class,
            CenterSeeder::class,
            DocumentTypeSeeder::class,
            RoleSeeder::class,
            EnsoRoleSeeder::class,
            EnsoGameSeeder::class,
            EnsoTagSeeder::class,
            UserSeeder::class,
            EnsoRecipientTypeSeeder::class,
            
            // BLOQUE 2: Tablas dependientes (Con claves foráneas)
            EnsoUserSeeder::class,
            EnsoMessageSeeder::class,
            ProvinceSeeder::class,
            CitySeeder::class,
            CourseSeeder::class,
            EmailSeeder::class,
            EnsoAppointmentSeeder::class,
           
            //BLOQUE 3: Tablas que faltavan
            UsersDataSeeder::class,              // Cruza users con cities y document_types
            UsersCoursesSeeder::class,           // Cruza users con courses y roles
            EnsoTutorStudentSeeder::class,       // Cruza enso_users entre sí
            EnsoCollectionSeeder::class,         // Depende de courses
            EnsoCollectionsGamesSeeder::class,   // Cruza collections con games
            EnsoUsersGamesSeeder::class,         // Cruza games con enso_users
            EnsoFileSeeder::class,               // Depende de enso_users
            EnsoSopTrackingSeeder::class,        // Depende de enso_users
            EnsoMessagesRecipientsSeeder::class, // Cruza messages con enso_users y types
            EnsoTagRelationsSeeder::class,       // Depende de tags
            EnsoApptUserSeeder::class,           // Cruza appointments con enso_users
        ]);
    }
}