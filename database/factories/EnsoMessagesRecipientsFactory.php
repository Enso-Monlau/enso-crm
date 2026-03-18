<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

class EnsoMessagesRecipientsFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'message_id' => \App\Models\EnsoMessage::factory(),
            'recipient_id' => \App\Models\EnsoUser::factory(),
            'recipient_type_id' => $this->faker->numberBetween(1, 5),
        ];
    }
}