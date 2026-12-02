import FileUpload from '@/components/FileUpload';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

const PRIORITY_VARIANTS = {
  Low: 'secondary',
  Medium: 'warning',
  High: 'destructive',
};

const STATUS_VARIANTS = {
  Pending: 'outline',
  'In Progress': 'neutral',
  Completed: 'success',
};

export default function TaskDetailsModal({ task, onClose, onEdit, onTaskUpdated }) {
  if (!task) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Task details"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1c1917]/40 p-4"
    >
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-md border border-[#e4ddd3] bg-white p-6">
        <div className="flex items-start justify-between gap-3 border-b border-[#e4ddd3] pb-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant={PRIORITY_VARIANTS[task.priority] || 'secondary'}>
                {task.priority}
              </Badge>
              <Badge variant={STATUS_VARIANTS[task.status] || 'outline'}>
                {task.status}
              </Badge>
            </div>
            <h2 className="text-lg font-semibold text-[#1c1917]">{task.title}</h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="rounded px-2 py-1 text-xs font-medium text-[#57534e] hover:bg-[#f3efe9] hover:text-[#1c1917]"
          >
            Close
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <p className="text-sm leading-relaxed text-[#44403c]">{task.description}</p>

          <dl className="grid grid-cols-2 gap-3 rounded border border-[#e4ddd3] bg-[#faf8f5] p-3 text-xs">
            <div>
              <dt className="text-[#78716c]">Assignee</dt>
              <dd className="mt-1 font-medium text-[#1c1917]">
                {task.assignedEmployee}
              </dd>
            </div>
            <div>
              <dt className="text-[#78716c]">Due Date</dt>
              <dd className="mt-1 font-medium text-[#1c1917]">{task.dueDate}</dd>
            </div>
          </dl>

          <FileUpload task={task} onTaskUpdated={onTaskUpdated} />

          {task.updatedAt && (
            <p className="text-[11px] text-[#78716c]">
              Last updated {new Date(task.updatedAt).toLocaleString()}
            </p>
          )}
        </div>

        <div className="mt-6 flex justify-end gap-2 border-t border-[#e4ddd3] pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="border-[#d6cec2] bg-white text-[#44403c] hover:bg-[#f3efe9]"
          >
            Close
          </Button>
          {onEdit && (
            <Button
              type="button"
              onClick={() => {
                onClose();
                onEdit(task);
              }}
              className="bg-[#9a3412] text-[#faf8f5] hover:bg-[#7c2d12]"
            >
              Edit Task
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
