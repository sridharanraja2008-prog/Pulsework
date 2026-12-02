import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  createTask,
  extractApiError,
  updateTask,
  uploadTaskReport,
} from '@/lib/api';
import {
  ACCEPTED_REPORT_ACCEPT,
  formatReportSize,
  validateReportFile,
} from '@/lib/reportFile';
import { EMPLOYEES, taskSchema } from '@/lib/taskSchema';
import { cn } from '@/lib/utils';

const EMPTY_VALUES = {
  title: '',
  description: '',
  assignedEmployee: '',
  priority: '',
  dueDate: '',
  status: '',
};

const selectClassName =
  'flex h-10 w-full rounded-md border border-[#d6cec2] bg-white px-3 py-2 text-sm text-[#1c1917] transition-[color,box-shadow] outline-none focus-visible:border-[#9a3412] focus-visible:ring-3 focus-visible:ring-[#9a3412]/15 aria-invalid:border-destructive aria-invalid:ring-destructive/20';

function FieldError({ message }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1 text-xs font-medium text-[#991b1b]">
      {message}
    </p>
  );
}

/**
 * Reusable Task Form supporting Create and Edit modes with RHF, Zod, and MongoDB persistence.
 */
export default function CreateTaskForm({
  onTaskCreated,
  onTaskUpdated,
  editingTask = null,
  onCancelEdit,
  lastSubmitted,
  employees = EMPLOYEES,
}) {
  const [submitError, setSubmitError] = useState('');
  const [reportDraft, setReportDraft] = useState({
    key: 'new',
    file: null,
    error: '',
    version: 0,
  });
  const isEditing = Boolean(editingTask);
  const formKey = editingTask?.id || editingTask?._id || 'new';
  const selectedReportFile = reportDraft.key === formKey ? reportDraft.file : null;
  const reportError = reportDraft.key === formKey ? reportDraft.error : '';
  const reportInputVersion = reportDraft.key === formKey ? reportDraft.version : 0;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(taskSchema),
    defaultValues: EMPTY_VALUES,
  });

  useEffect(() => {
    if (editingTask) {
      reset({
        title: editingTask.title || '',
        description: editingTask.description || '',
        assignedEmployee: editingTask.assignedEmployee || '',
        priority: editingTask.priority || '',
        dueDate: editingTask.dueDate || '',
        status: editingTask.status || 'Pending',
      });
    } else {
      reset(EMPTY_VALUES);
    }
  }, [editingTask, reset]);

  const employeeOptions = editingTask?.assignedEmployee &&
    !employees.includes(editingTask.assignedEmployee)
    ? [editingTask.assignedEmployee, ...employees]
    : employees;

  const handleReportSelection = (event) => {
    const file = event.target.files?.[0] || null;
    if (!file) {
      setReportDraft((prev) => ({
        key: formKey,
        file: null,
        error: '',
        version: prev.key === formKey ? prev.version : 0,
      }));
      return;
    }

    const validationError = validateReportFile(file);
    if (validationError) {
      event.target.value = '';
      setReportDraft((prev) => ({
        key: formKey,
        file: null,
        error: validationError,
        version: prev.key === formKey ? prev.version + 1 : 1,
      }));
      return;
    }

    setReportDraft((prev) => ({
      key: formKey,
      file,
      error: '',
      version: prev.key === formKey ? prev.version : 0,
    }));
  };

  const clearSelectedReport = () => {
    setReportDraft((prev) => ({
      key: formKey,
      file: null,
      error: '',
      version: prev.key === formKey ? prev.version + 1 : 1,
    }));
  };

  const onSubmit = async (data) => {
    setSubmitError('');
    let savedTask = null;
    try {
      if (isEditing) {
        const taskId = editingTask.id || editingTask._id;
        savedTask = await updateTask(taskId, data);
        if (selectedReportFile) {
          savedTask = await uploadTaskReport(savedTask.id || savedTask._id, selectedReportFile);
        }
        clearSelectedReport();
        if (onTaskUpdated) {
          onTaskUpdated(savedTask);
        }
      } else {
        savedTask = await createTask(data);
        if (selectedReportFile) {
          savedTask = await uploadTaskReport(savedTask.id || savedTask._id, selectedReportFile);
        }
        clearSelectedReport();
        if (onTaskCreated) {
          onTaskCreated(savedTask);
        }
        reset(EMPTY_VALUES);
      }
    } catch (err) {
      if (savedTask) {
        clearSelectedReport();
        if (isEditing && onTaskUpdated) {
          onTaskUpdated(savedTask);
        } else if (!isEditing && onTaskCreated) {
          onTaskCreated(savedTask);
          reset(EMPTY_VALUES);
        }
        setSubmitError(
          `Task was saved, but report upload failed: ${extractApiError(err, 'Could not upload report.')}`
        );
        return;
      }

      setSubmitError(
        extractApiError(
          err,
          isEditing ? 'Could not update task in MongoDB.' : 'Could not save task to MongoDB.'
        )
      );
    }
  };

  return (
    <div className="rounded-md border border-[#e4ddd3] bg-white">
      <div className="flex items-center justify-between border-b border-[#e4ddd3] px-5 py-4">
        <h2 className="text-base font-semibold text-[#1c1917]">
          {isEditing ? 'Edit Task' : 'Create New Task'}
        </h2>
        {isEditing && onCancelEdit && (
          <button
            type="button"
            onClick={onCancelEdit}
            aria-label="Cancel editing"
            className="rounded px-2 py-1 text-xs font-medium text-[#57534e] hover:bg-[#f3efe9] hover:text-[#1c1917]"
          >
            Cancel
          </button>
        )}
      </div>

      <div className="p-5">
        <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <Label htmlFor="task-title" className="text-xs font-medium text-[#44403c]">
              Task Title
            </Label>
            <Input
              id="task-title"
              type="text"
              placeholder="e.g., Implement OAuth token refresh"
              aria-invalid={Boolean(errors.title)}
              className="mt-1.5 h-10 border-[#d6cec2] bg-white focus-visible:border-[#9a3412] focus-visible:ring-[#9a3412]/15"
              {...register('title')}
            />
            <FieldError message={errors.title?.message} />
          </div>

          <div>
            <Label htmlFor="task-description" className="text-xs font-medium text-[#44403c]">
              Description
            </Label>
            <Textarea
              id="task-description"
              placeholder="Brief task description..."
              aria-invalid={Boolean(errors.description)}
              className="mt-1.5 min-h-20 border-[#d6cec2] bg-white focus-visible:border-[#9a3412] focus-visible:ring-[#9a3412]/15"
              {...register('description')}
            />
            <FieldError message={errors.description?.message} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="task-employee" className="text-xs font-medium text-[#44403c]">
                Assigned Employee
              </Label>
              <select
                id="task-employee"
                aria-invalid={Boolean(errors.assignedEmployee)}
                className={cn(selectClassName, 'mt-1.5')}
                {...register('assignedEmployee')}
              >
                <option value="">Select employee...</option>
                {employeeOptions.map((employee) => (
                  <option key={employee} value={employee}>
                    {employee}
                  </option>
                ))}
              </select>
              <FieldError message={errors.assignedEmployee?.message} />
            </div>

            <div>
              <Label htmlFor="task-priority" className="text-xs font-medium text-[#44403c]">
                Priority
              </Label>
              <select
                id="task-priority"
                aria-invalid={Boolean(errors.priority)}
                className={cn(selectClassName, 'mt-1.5')}
                {...register('priority')}
              >
                <option value="">Select priority...</option>
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
              <FieldError message={errors.priority?.message} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="task-due-date" className="text-xs font-medium text-[#44403c]">
                Due Date
              </Label>
              <Input
                id="task-due-date"
                type="date"
                aria-invalid={Boolean(errors.dueDate)}
                className="mt-1.5 h-10 border-[#d6cec2] bg-white focus-visible:border-[#9a3412] focus-visible:ring-[#9a3412]/15"
                {...register('dueDate')}
              />
              <FieldError message={errors.dueDate?.message} />
            </div>

            <div>
              <Label htmlFor="task-status" className="text-xs font-medium text-[#44403c]">
                Task Status
              </Label>
              <select
                id="task-status"
                aria-invalid={Boolean(errors.status)}
                className={cn(selectClassName, 'mt-1.5')}
                {...register('status')}
              >
                <option value="">Select status...</option>
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
              <FieldError message={errors.status?.message} />
            </div>
          </div>

          <div>
            <Label htmlFor="task-report-file" className="text-xs font-medium text-[#44403c]">
              Task Report{' '}
              <span className="font-normal text-[#78716c]">
                (Optional &bull; PDF, JPG, PNG, max 10 MB)
              </span>
            </Label>

            {isEditing && editingTask?.reportFile && !selectedReportFile && (
              <div className="mt-1.5 rounded border border-[#e4ddd3] bg-[#faf8f5] px-3 py-2 text-xs text-[#44403c]">
                Current report:{' '}
                <a
                  href={editingTask.reportFile.url}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-[#9a3412] underline"
                >
                  {editingTask.reportFile.originalName}
                </a>{' '}
                ({formatReportSize(editingTask.reportFile.size)})
              </div>
            )}

            <div className="mt-1.5 flex items-center gap-2">
              <label
                htmlFor="task-report-file"
                className="flex h-10 flex-1 cursor-pointer items-center rounded-md border border-dashed border-[#d6cec2] bg-[#faf8f5] px-3 text-xs text-[#57534e] hover:border-[#9a3412] hover:bg-[#f3efe9]"
              >
                <span className="truncate">
                  {selectedReportFile
                    ? `${selectedReportFile.name} (${formatReportSize(selectedReportFile.size)})`
                    : isEditing && editingTask?.reportFile
                      ? 'Choose replacement report (PDF, JPG, PNG)...'
                      : 'Attach completion report (PDF, JPG, PNG)...'}
                </span>
                <input
                  key={`${formKey}-${reportInputVersion}`}
                  id="task-report-file"
                  type="file"
                  accept={ACCEPTED_REPORT_ACCEPT}
                  onChange={handleReportSelection}
                  className="sr-only"
                />
              </label>

              {selectedReportFile && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={clearSelectedReport}
                  className="h-10 border-[#d6cec2] bg-white text-xs text-[#44403c]"
                >
                  Clear
                </Button>
              )}
            </div>
            <FieldError message={reportError} />
          </div>

          <div className="flex gap-2 pt-1">
            <Button
              type="submit"
              disabled={isSubmitting}
              className="h-10 flex-1 bg-[#9a3412] text-sm font-semibold text-[#faf8f5] hover:bg-[#7c2d12]"
            >
              {isSubmitting
                ? isEditing
                  ? 'Updating...'
                  : 'Saving...'
                : isEditing
                  ? 'Update Task'
                  : 'Create Task'}
            </Button>
            {isEditing && onCancelEdit && (
              <Button
                type="button"
                variant="outline"
                onClick={onCancelEdit}
                className="h-10 border-[#d6cec2] bg-white text-[#44403c] hover:bg-[#f3efe9]"
              >
                Cancel
              </Button>
            )}
          </div>
        </form>

        {submitError && (
          <p
            role="alert"
            className="mt-4 rounded border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-xs font-medium text-[#991b1b]"
          >
            {submitError}
          </p>
        )}

        {lastSubmitted && !submitError && !isEditing && (
          <p
            role="status"
            className="mt-4 rounded border border-[#bbf7d0] bg-[#f0fdf4] px-3 py-2 text-xs font-medium text-[#166534]"
          >
            Saved &ldquo;{lastSubmitted.title}&rdquo; ({lastSubmitted.assignedEmployee}) to MongoDB.
          </p>
        )}
      </div>
    </div>
  );
}
