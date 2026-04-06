import { Edit, Trash, Mail, Phone, ChevronLeft, ChevronRight } from "lucide-react";

const UsersTable = ({ users, loading, onEdit, onDelete, pagination, onPageChange }: any) => {
  if (loading) {
    return (
      <div className="p-6 sm:p-8 text-center">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-indigo-600 border-r-transparent"></div>
        <p className="mt-3 text-sm text-gray-500">Loading users...</p>
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <div className="p-6 sm:p-8 text-center text-sm text-gray-500">
        No users found
      </div>
    );
  }

  const StatusBadge = ({ status }: { status: boolean }) => (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${status ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
        }`}
    >
      {status ? "Active" : "Inactive"}
    </span>
  );

  return (
    <>
      {/* MOBILE VIEW - Card Layout */}
      <div className="block lg:hidden">
        <div className="divide-y">
          {users.map((u: any) => (
            <div key={u.userId} className="p-4 hover:bg-gray-50 transition-colors">
              {/* Header Row with Status */}
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-medium text-gray-900 truncate">
                      {u.userName}
                    </h3>
                    <StatusBadge status={u.status} />
                  </div>
                  <p className="text-sm text-gray-600">
                    {u.firstName} {u.lastName}
                  </p>
                </div>

                {/* Action buttons */}
                <div className="flex items-center gap-1 ml-2 flex-shrink-0">
                  <button
                    className="rounded-md p-2 text-gray-600 hover:bg-gray-100 transition-colors"
                    onClick={() => onEdit(u)}
                    title="Edit"
                  >
                    <Edit size={16} />
                  </button>
                  <button
                    className="rounded-md p-2 text-red-600 hover:bg-red-50 transition-colors"
                    onClick={() => onDelete(u.userId)}
                    title="Delete"
                  >
                    <Trash size={16} />
                  </button>
                </div>
              </div>

              {/* Contact Info */}
              <div className="space-y-2 mb-3">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Mail size={14} className="flex-shrink-0" />
                  <span className="truncate">{u.email}</span>
                </div>
                {u.phoneNumber && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Phone size={14} className="flex-shrink-0" />
                    <span>{u.phoneNumber}</span>
                  </div>
                )}
              </div>

              {/* Roles */}
              <div className="flex flex-wrap gap-1.5">
                {u.roles?.map((r: string) => {
                  const label = r === "user" ? "Customer" : r.charAt(0).toUpperCase() + r.slice(1);
                  return (
                    <span
                      key={r}
                      className="inline-flex items-center rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700"
                    >
                      {label}
                    </span>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* DESKTOP VIEW - Table Layout with Sticky Actions */}
      <div className="hidden lg:block overflow-x-auto">
        <table className="w-full">
          <thead className="border-b bg-gray-50">
            <tr>
              <th className="px-3 lg:px-4 xl:px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-600 whitespace-nowrap">
                Username
              </th>
              <th className="px-3 lg:px-4 xl:px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-600 whitespace-nowrap">
                Email
              </th>
              <th className="px-3 lg:px-4 xl:px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-600 whitespace-nowrap">
                Name
              </th>
              <th className="px-3 lg:px-4 xl:px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-600 whitespace-nowrap">
                Phone
              </th>
              <th className="px-3 lg:px-4 xl:px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-600 whitespace-nowrap">
                Roles
              </th>
              <th className="px-3 lg:px-4 xl:px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-600 whitespace-nowrap">
                Status
              </th>
              <th className="sticky right-0 bg-gray-50 px-3 lg:px-4 xl:px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-600 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.05)] whitespace-nowrap">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-200 bg-white">
            {users.map((u: any) => (
              <tr key={u.userId} className="hover:bg-gray-50 transition-colors">
                <td className="px-3 lg:px-4 xl:px-6 py-3 text-sm font-medium text-gray-900 whitespace-nowrap">
                  {u.userName}
                </td>
                <td className="px-3 lg:px-4 xl:px-6 py-3 text-sm text-gray-600 whitespace-nowrap">
                  <span className="max-w-[180px] lg:max-w-none truncate block">{u.email}</span>
                </td>
                <td className="px-3 lg:px-4 xl:px-6 py-3 text-sm text-gray-600 whitespace-nowrap">
                  <span className="max-w-[120px] lg:max-w-none truncate block">
                    {u.firstName} {u.lastName}
                  </span>
                </td>
                <td className="px-3 lg:px-4 xl:px-6 py-3 text-sm text-gray-600 whitespace-nowrap">
                  {u.phoneNumber || "-"}
                </td>
                <td className="px-3 lg:px-4 xl:px-6 py-3 whitespace-nowrap">
                  <div className="flex flex-wrap gap-1">
                    {u.roles?.map((r: string) => {
                      const label = r === "user" ? "Customer" : r.charAt(0).toUpperCase() + r.slice(1);
                      return (
                        <span
                          key={r}
                          className="inline-flex items-center rounded-md bg-indigo-50 px-1.5 lg:px-2 py-0.5 text-xs font-medium text-indigo-700"
                        >
                          {label}
                        </span>
                      );
                    })}
                  </div>
                </td>
                <td className="px-3 lg:px-4 xl:px-6 py-3 whitespace-nowrap">
                  <StatusBadge status={u.status} />
                </td>
                <td className="sticky right-0 bg-white px-3 lg:px-4 xl:px-6 py-3 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.05)]">
                  <div className="flex items-center justify-end gap-1">
                    <button
                      className="rounded-md p-1.5 text-gray-600 hover:bg-gray-100 transition-colors"
                      onClick={() => onEdit(u)}
                      title="Edit"
                    >
                      <Edit size={16} />
                    </button>
                    <button
                      className="rounded-md p-1.5 text-red-600 hover:bg-red-50 transition-colors"
                      onClick={() => onDelete(u.userId)}
                      title="Delete"
                    >
                      <Trash size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* PAGINATION */}
      {pagination && (
        <div className="border-t bg-gray-50">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3">
            <p className="text-sm text-gray-600">
              Page {pagination.currentPage} of {pagination.totalPages}
            </p>

            <div className="flex items-center gap-1">
              <button
                disabled={!pagination.hasPreviousPage}
                onClick={() => onPageChange(pagination.currentPage - 1)}
                className="p-2 rounded-md border disabled:opacity-50 hover:bg-gray-100 disabled:cursor-not-allowed transition-colors"
                aria-label="Previous page"
              >
                <ChevronLeft size={16} />
              </button>

              {pagination.pages.map((p: number) => (
                <button
                  key={p}
                  onClick={() => onPageChange(p)}
                  className={`px-3 py-1.5 text-sm rounded-md border transition-colors ${p === pagination.currentPage
                      ? "bg-indigo-600 text-white border-indigo-600"
                      : "hover:bg-gray-100 border-gray-300"
                    }`}
                >
                  {p}
                </button>
              ))}

              <button
                disabled={!pagination.hasNextPage}
                onClick={() => onPageChange(pagination.currentPage + 1)}
                className="p-2 rounded-md border disabled:opacity-50 hover:bg-gray-100 disabled:cursor-not-allowed transition-colors"
                aria-label="Next page"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default UsersTable;