<?php

namespace App\Events;

use App\Models\EnsoCollection;
use App\Models\EnsoUser;
use Carbon\Carbon;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class CollectionAssigned implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public EnsoCollection $collection,
        public EnsoUser $teacher,
    ) {}

    public function broadcastOn(): array
    {
        return [new PrivateChannel('notifications.user.' . $this->teacher->id)];
    }

    public function broadcastAs(): string
    {
        return 'CollectionAssigned';
    }

    public function broadcastWith(): array
    {
        $c = $this->collection;

        return [
            'id'      => (string) $c->id,
            'name'    => $c->name,
            'dueDate' => $c->due_date ? Carbon::parse($c->due_date)->isoFormat('D MMM') : null,
        ];
    }
}
