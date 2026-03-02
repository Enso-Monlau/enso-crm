<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\EnsoFile;

class EnsoFileController extends Controller
{
    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $request->validate([
            'owner_id'   => 'required|exists:enso_users,id',
            'file'       => 'required|file|max:5120', // Max 5MB
            'table_name' => 'required|string',       // Ej: 'enso_sop_tracking'
            'fk_id'      => 'required|integer',      // ID del seguimiento o mensaje
            'type'       => 'nullable|string'        // Ej: 'image/pdf'
        ]);

        if ($request->hasFile('file')) {
            $file = $request->file('file');
            $originalName = $file->getClientOriginalName();

            // Guardar físicamente en el storage
            $path = $file->store('enso_uploads', 'public');

            // Crear el registro en la base de datos
            $ensoFile = EnsoFile::create([
                'owner_id'   => $request->owner_id,
                'name'       => $originalName,
                'path'       => $path,
                'table_name' => $request->table_name,
                'fk_id'      => $request->fk_id,
                'type'       => $file->getMimeType(),
            ]);

            return response()->json($ensoFile, 201);
        }

        return response()->json(['message' => 'No file uploaded'], 400);
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id)
    {
        $file = EnsoFile::findOrFail($id);
        return response()->json($file);
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(string $id)
    {
        $file = EnsoFile::findOrFail($id);
        return view('files.edit', compact('file'));
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        $request->validate([
            'owner_id'   => 'required|exists:enso_users,id',
            'table_name' => 'required|string',
            'fk_id'      => 'required|integer',
            'type'       => 'nullable|string'
        ]);
        $file = EnsoFile::findOrFail($id);
        $file->update($request->only(['owner_id', 'table_name', 'fk_id', 'type']));
        return response()->json($file);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        $file = EnsoFile::findOrFail($id);
        $file->delete();
        return redirect()->route('files.index')->with('success', 'File deleted successfully');
    }
}
