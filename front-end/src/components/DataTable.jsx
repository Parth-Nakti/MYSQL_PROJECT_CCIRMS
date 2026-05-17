import React from 'react';
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  getSortedRowModel,
  getPaginationRowModel,
} from '@tanstack/react-table';

const DataTable = ({ columns, data, loading, onRowClick }) => {
  const [sorting, setSorting] = React.useState([]);

  const table = useReactTable({
    data,
    columns,
    state: {
      sorting,
    },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    enableSortingRemoval: true,
    initialState: {
      pagination: { pageSize: 20 },
    },
  });

  if (loading) {
    return (
      <div className="flex justify-center py-xl space-x-2">
        <div className="animate-pulse bg-slate-800 h-8 w-full rounded"></div>
      </div>
    );
  }

  return (
    <div className="w-full bg-surface-container border border-outline-variant rounded-xl overflow-hidden shadow-2xl">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-slate-800/80 sticky top-0 z-10">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    onClick={header.column.getToggleSortingHandler()}
                    className="px-lg py-md font-label-caps text-label-caps uppercase text-slate-400 tracking-widest font-bold cursor-pointer hover:text-white select-none whitespace-nowrap"
                  >
                    <div className="flex items-center gap-xs">
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      {{
                        asc: <span className="material-symbols-outlined text-[14px]">arrow_upward</span>,
                        desc: <span className="material-symbols-outlined text-[14px]">arrow_downward</span>,
                      }[header.column.getIsSorted()] ?? null}
                    </div>
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-slate-800/50">
            {table.getRowModel().rows.length > 0 ? (
              table.getRowModel().rows.map((row) => (
                <tr 
                  key={row.id} 
                  onClick={() => onRowClick?.(row.original)}
                  className="group zebra-row hover:bg-slate-800/40 transition-colors cursor-pointer"
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-lg py-md text-body-sm text-on-surface">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={columns.length} className="px-lg py-xl text-center text-slate-500 italic">
                  <div className="flex flex-col items-center gap-sm opacity-50">
                    <span className="material-symbols-outlined text-4xl">inventory_2</span>
                    <p className="text-body-sm">No records found</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="bg-slate-800/40 border-t border-slate-800 px-lg py-md flex items-center justify-between">
        <div className="text-label-caps text-slate-400 uppercase tracking-widest text-[10px]">
          Showing <span className="text-white font-bold">{table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1}</span>-
          <span className="text-white font-bold">{Math.min((table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize, data.length)}</span> of 
          <span className="text-white font-bold"> {data.length}</span>
        </div>
        
        <div className="flex gap-sm">
          <button
            onClick={(e) => { e.stopPropagation(); table.previousPage(); }}
            disabled={!table.getCanPreviousPage()}
            className="flex items-center gap-xs px-md py-sm rounded border border-slate-700 text-body-sm font-bold text-slate-400 hover:text-white hover:border-slate-500 disabled:opacity-30 disabled:hover:border-slate-700 transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">chevron_left</span>
            PREV
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); table.nextPage(); }}
            disabled={!table.getCanNextPage()}
            className="flex items-center gap-xs px-md py-sm rounded border border-slate-700 text-body-sm font-bold text-slate-400 hover:text-white hover:border-slate-500 disabled:opacity-30 disabled:hover:border-slate-700 transition-all"
          >
            NEXT
            <span className="material-symbols-outlined text-[18px]">chevron_right</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default DataTable;
