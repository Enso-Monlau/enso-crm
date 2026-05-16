<?php

use App\Models\EnsoSupportRequest;
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('App.Models.User.{id}', function ($user, $id) {
    return (int) $user->id === (int) $id;
});

// Canal del chat: cualquier SOP, o el alumno dueño de la conversación
Broadcast::channel('chat.{supportRequestId}', function ($user, $supportRequestId) {
    $supportRequest = EnsoSupportRequest::find($supportRequestId);

    if (! $supportRequest) {
        return false;
    }

    $roleName = $user->activeRole()?->name;

    if (in_array($roleName, ['sop', 'admin'])) {
        return true;
    }

    return (int) $user->id === (int) $supportRequest->student_id;
});
