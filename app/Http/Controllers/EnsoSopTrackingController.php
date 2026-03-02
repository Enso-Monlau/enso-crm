<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\EnsoSopTracking;

class EnsoSopTrackingController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        $tracking = EnsoSopTracking::with(['student', 'file'])
        ->get();
        return response()->json($tracking);
    }

    /**
     * Display a listing of the resource by student.
     */
    public function getByStudent($studentId)
    {
        $trackings = EnsoSopTracking::where('student_id', $studentId)
            ->with('file')
            ->orderBy('tracked_at', 'desc')
            ->get();
        return response()->json($trackings);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $request->validate([
            'student_id' => 'required|exists:enso_users,id',
            'tracking_date' => 'required|date',
            'notes' => 'required|string',
        ]);
        $sopTracking = EnsoSopTracking::create($request->all());

        $sopTracking->load(['student', 'file']);
        return response()->json($sopTracking, 201);
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id)
    {
        $sopTracking = EnsoSopTracking::with(['student', 'file'])->findOrFail($id);
        return response()->json($sopTracking);
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(string $id)
    {
        //
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        $sopTracking = EnsoSopTracking::findOrFail($id);
        $request->validate([
            'student_id' => 'required|exists:enso_users,id',
            'tracking_date' => 'required|date',
            'notes' => 'required|string',
        ]);
        $sopTracking->update($request->all());
        return response()->json($sopTracking);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        $sopTracking = EnsoSopTracking::findOrFail($id);
        $sopTracking->delete();
        return redirect()->route('sop-tracking.index')->with('success', 'SOP tracking entry deleted successfully');
    }
}
