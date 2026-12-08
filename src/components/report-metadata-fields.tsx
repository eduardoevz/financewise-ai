'use client';

import { Input } from '@/components/ui/input';
import type { ReportMetadata } from '@/lib/report-metadata';

const fields: Array<{ key: keyof ReportMetadata; label: string; placeholder: string; maxLength: number }> = [
  { key: 'empresa', label: 'Empresa', placeholder: 'Comercial Mirador', maxLength: 160 },
  { key: 'moneda', label: 'Moneda', placeholder: 'NIO', maxLength: 3 },
  { key: 'periodoActual', label: 'Etiqueta del período actual', placeholder: '2025', maxLength: 32 },
  { key: 'periodoAnterior', label: 'Etiqueta del período anterior', placeholder: '2024', maxLength: 32 },
];

export function ReportMetadataFields({ value, onChange }: { value: ReportMetadata; onChange: (value: ReportMetadata) => void }) {
  return (
    <fieldset className="my-5 grid gap-3 rounded-lg border p-4 sm:grid-cols-2">
      <legend className="px-1 font-semibold">Datos del informe (opcionales)</legend>
      {fields.map(({ key, label, placeholder, maxLength }) => (
        <label key={key} className="grid gap-1 text-sm">
          {label}
          <Input value={value[key]} placeholder={placeholder} maxLength={maxLength}
            onChange={(event) => onChange({ ...value, [key]: event.target.value })} />
        </label>
      ))}
    </fieldset>
  );
}
