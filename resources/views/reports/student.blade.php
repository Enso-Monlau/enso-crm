<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<style>
  body { font-family: DejaVu Sans, sans-serif; font-size: 13px; color: #1a1a1a; margin: 40px; }
  .header { border-bottom: 2px solid #4f46e5; padding-bottom: 12px; margin-bottom: 24px; }
  .header h1 { font-size: 20px; margin: 0 0 4px; color: #1a1a1a; }
  .header p  { margin: 0; color: #6b7280; font-size: 12px; }
  .badge { display: inline-block; background: #ede9fe; color: #4f46e5;
           font-size: 11px; padding: 2px 10px; border-radius: 20px; margin-right: 6px; }
  .content { line-height: 1.8; margin-top: 20px; }
  .footer { margin-top: 40px; border-top: 1px solid #e5e7eb;
            padding-top: 10px; font-size: 11px; color: #9ca3af; }
</style>
</head>
<body>
  <div class="header">
    <h1>Informe Ensō · {{ $student->name }}</h1>
    <p>{{ $student->group ?? '' }} &nbsp;·&nbsp; Generado el {{ $generatedAt }}</p>
    <div style="margin-top:8px">
      <span class="badge">
        {{ $mode === 'comparative' ? 'Evolución reciente' : 'Estado actual' }}
      </span>
      <span class="badge">
        {{ match($audience) {
          'sop'     => 'Equipo SOP',
          'teacher' => 'Tutor/a',
          'family'  => 'Familia',
          default   => $audience
        } }}
      </span>
    </div>
  </div>

  <div class="content">
    {!! (new Parsedown)->text($content) !!}
  </div>

  <div class="footer">
    Ensō CRM · Este informe es orientativo y no constituye un diagnóstico clínico.<br>
    Generado por Ensō·Report el {{ $generatedAt }},
    a partir de {{ $mode === 'comparative' ? 'los dos últimos análisis globales' : 'el último análisis global' }}
    de Ensō·Insight.
  </div>
</body>
</html>
