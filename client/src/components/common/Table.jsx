import Spinner from './Spinner';
import EmptyState from './EmptyState';

export default function Table({
  columns = [],
  data = [],
  rowKey = '_id',
  rowClassName,
  loading = false,
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting your search or filter criteria.',
  emptyAction,
  className = '',
}) {
  if (loading) {
    return (
      <div
        className={`rounded-xl border border-slate-200 bg-white py-14 ${className}`}
      >
        <Spinner label="Loading data..." />
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div
        className={`rounded-xl border border-slate-200 bg-white ${className}`}
      >
        <EmptyState
          title={emptyTitle}
          description={emptyDescription}
          action={emptyAction}
        />
      </div>
    );
  }

  return (
    <div
      className={`overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm ${className}`}
    >
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={`whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500 ${
                    col.headerClassName || ''
                  }`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {data.map((row, rowIndex) => {
              const key =
                typeof rowKey === 'function' ? rowKey(row) : row[rowKey] ?? rowIndex;
              const extraRowClass =
                typeof rowClassName === 'function' ? rowClassName(row) : '';
              return (
                <tr
                  key={key}
                  className={`transition-colors hover:bg-slate-50/80 ${extraRowClass}`}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-4 py-3.5 align-middle text-slate-700 ${
                        col.cellClassName || ''
                      }`}
                    >
                      {col.render ? col.render(row) : row[col.key]}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
