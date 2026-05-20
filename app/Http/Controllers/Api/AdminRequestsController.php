<?php

namespace App\Http\Controllers\Api;

use App\Events\AdminRequestReceived;
use App\Events\AdminRequestUpdated;
use App\Http\Controllers\Controller;
use App\Models\EnsoAdminRequest;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class AdminRequestsController extends Controller
{
    public function store(Request $request)
    {
        $data = $request->validate([
            'type'    => 'required|in:suggestion,create_user,modify_role,other',
            'subject' => 'required|string|max:200',
            'body'    => 'required|string|max:5000',
        ]);

        $adminRequest = EnsoAdminRequest::create([
            'sender_id' => Auth::id(),
            'type'      => $data['type'],
            'subject'   => $data['subject'],
            'body'      => $data['body'],
            'status'    => 'pending',
        ]);

        broadcast(new AdminRequestReceived($adminRequest->fresh()));

        return response()->json(['ok' => true], 201);
    }

    public function updateStatus(Request $request, string $id)
    {
        $data = $request->validate([
            'status' => 'required|in:resolved,dismissed',
        ]);

        $adminRequest = EnsoAdminRequest::findOrFail($id);
        $adminRequest->update(['status' => $data['status']]);

        broadcast(new AdminRequestUpdated($adminRequest->fresh()));

        return back();
    }
}
