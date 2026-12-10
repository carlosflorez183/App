/* =============================================
   Tabla de datos reutilizable (TanStack Table v8).
   Se usa para listados que NO son de personas
   (certificados, materias, cursos, cartera de
   pagos…). Las listas de personas usan
   TarjetasRegistro.

   TanStack Table v8 (headless) controla las filas y
   columnas; el diseño va con clases propias en registros.css.

   Uso:
   <TablaDatos
     datos={filas}
     columnas={[
       { id: 'codigo', header: 'Código', accessorKey: 'codigo', cell: (ctx) => <code>…</code> },
       { id: 'valor', header: 'Valor', accessorKey: 'valor', cell: (ctx) => …, alinear: 'right' },
     ]}
     vacio="Sin registros."
   />
   ============================================= */
import React from 'react';
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
} from '@tanstack/react-table';

export default function TablaDatos({ datos = [], columnas = [], vacio = 'Sin registros.', getRowId }) {
  const tabla = useReactTable({
    data: datos,
    columns: columnas,
    getCoreRowModel: getCoreRowModel(),
    getRowId,
  });

  const filas = tabla.getRowModel().rows;

  return (
    <div className="tabla-datos-wrap">
      <table className="tabla-datos">
        <thead>
          {tabla.getHeaderGroups().map((grupo) => (
            <tr key={grupo.id}>
              {grupo.headers.map((h) => {
                const alinear = h.column.columnDef.alinear || 'left';
                return (
                  <th key={h.id} style={{ textAlign: alinear }}>
                    {h.isPlaceholder ? null : flexRender(h.column.columnDef.header, h.getContext())}
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>
        <tbody>
          {filas.length === 0 && (
            <tr>
              <td colSpan={columnas.length} className="tabla-vacio">{vacio}</td>
            </tr>
          )}
          {filas.map((fila) => (
            <tr key={fila.id}>
              {fila.getVisibleCells().map((celda) => (
                <td key={celda.id} style={{ textAlign: celda.column.columnDef.alinear || 'left' }}>
                  {flexRender(celda.column.columnDef.cell, celda.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
