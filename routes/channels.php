<?php

use App\Models\EnsoSupportRequest;
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('App.Models.User.{id}', function ($user, $id) {
    return (int) $user->id === (int) $id;
});

// Canal del chat: cualquier SOP/admin, o el alumno dueño de la conversación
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

// Canal de notificaciones personales: cada usuario escucha el suyo
Broadcast::channel('notifications.user.{id}', function ($user, $id) {
    return (int) $user->id === (int) $id;
});

// Canal compartido del inbox SOP: cualquier SOP o admin puede suscribirse
Broadcast::channel('sop.inbox', function ($user) {
    return in_array($user->activeRole()?->name, ['sop', 'admin']);
});

// Canal de solicitudes de cita al SOP: cualquier SOP o admin puede suscribirse
Broadcast::channel('sop.appointments', function ($user) {
    return in_array($user->activeRole()?->name, ['sop', 'admin']);
});

// Canal de solicitudes a administración: solo admins
Broadcast::channel('admin.requests', function ($user) {
    return $user->activeRole()?->name === 'admin';
});
