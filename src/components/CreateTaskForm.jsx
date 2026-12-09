import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { createTask, extractApiError, updateTask } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { hasPermission } from '@/lib/rbac';
import { EMPLOYEES, taskSchema } from '@/lib/taskSchema';
import { cn } from '@/lib/utils';

const EMPTY_VALUES = {
  title: '',
  description: '',
  assignedEmployee: '',
  priority: 'Medium',
  dueDate: '',
  status: 'Pending',
};

const selectClassName =
  'flex h-10 w-full rounded-md border border-[#d6cec2] bg-white px-3 py-2 text-sm text-[#1c1917] transition-[color,box-shadow] outline-none focus-visible:border-[#9a3412] focus-visible:ring-3 focus-visible:ring-[#9a3412]/15';

function FieldError({ message }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1 text-xs font-medium text-[#991b1b]">
      {message}
    </p>
  );
}

/**
 * Simple Task Form: only Task Title is required; all other fields are optional with defaults.
 */
export default function CreateTaskForm({
  onTaskCreated,
  onTaskUpdated,
  editingTask = null,
  onCancelEdit,
  lastSubmitted,
  employees = EMPLOYEES,
}) {
  const { user } = useAuth();
  const canAssignTask = hasPermission(user, 'tasks:assign');
  const [submitError, setSubmitError] = useState('');
  const isEditing = Boolean(editingTask);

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
        priority: editingTask.priority || 'Medium',
        dueDate: editingTask.dueDate || '',
        status: editingTask.status || 'Pending',
      });
    } else {
      reset(EMPTY_VALUES);
    }
  }, [editingTask, reset]);

  const employeeOptions =
    editingTask?.assignedEmployee && !employees.includes(editingTask.assignedEmployee)
      ? [editingTask.assignedEmployee, ...employees]
      : employees;

  const onSubmit = async (data) => {
    setSubmitError('');
    try {
      if (isEditing) {
        const taskId = editingTask.id || editingTask._id;
        const payload = canAssignTask
          ? data
          : {
              title: data.title,
              description: data.description,
              priority: data.priority,
              dueDate: data.dueDate,
              status: data.status,
            };
        const savedTask = await updateTask(taskId, payload);
        if (onTaskUpdated) {
          onTaskUpdated(savedTask);
        }
      } else {
        const savedTask = await createTask(data);
        if (onTaskCreated) {
          onTaskCreated(savedTask);
        }
        reset(EMPTY_VALUES);
      }
    } catch (err) {
      setSubmitError(
        extractApiError(
          err,
          isEditing ? 'Could not update task.' : 'Could not create task.'
        )
      );
    }
  };

  return (
    <div className="rounded-md border border-[#e4ddd3] bg-white">
      <div className="flex items-center justify-between border-b border-[#e4ddd3] px-5 py-3.5">
        <h2 className="text-sm font-semibold text-[#1c1917]">
          {isEditing ? 'Edit Task' : 'New Task'}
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
              placeholder="What needs to be done?"
              aria-invalid={Boolean(errors.title)}
              className="mt-1.5 h-10 border-[#d6cec2] bg-white focus-visible:border-[#9a3412] focus-visible:ring-[#9a3412]/15"
              {...register('title')}
            />
            <FieldError message={errors.title?.message} />
          </div>

          <div>
            <Label htmlFor="task-description" className="text-xs font-medium text-[#44403c]">
              Notes <span className="font-normal text-[#78716c]">(Optional)</span>
            </Label>
            <Textarea
              id="task-description"
              placeholder="Add any extra details..."
              className="mt-1.5 min-h-16 border-[#d6cec2] bg-white focus-visible:border-[#9a3412] focus-visible:ring-[#9a3412]/15"
              {...register('description')}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <Label htmlFor="task-employee" className="text-xs font-medium text-[#44403c]">
                Assignee <span className="font-normal text-[#78716c]">(Optional)</span>
              </Label>
              <select
                id="task-employee"
                disabled={!canAssignTask}
                className={cn(
                  selectClassName,
                  'mt-1.5 disabled:cursor-not-allowed disabled:bg-[#f5f1eb] disabled:text-[#78716c]'
                )}
                {...register('assignedEmployee')}
              >
                <option value="">Unassigned</option>
                {employeeOptions.map((employee) => (
                  <option key={employee} value={employee}>
                    {employee}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label htmlFor="task-priority" className="text-xs font-medium text-[#44403c]">
                Priority
              </Label>
              <select
                id="task-priority"
                className={cn(selectClassName, 'mt-1.5')}
                {...register('priority')}
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>

            <div>
              <Label htmlFor="task-due-date" className="text-xs font-medium text-[#44403c]">
                Due Date <span className="font-normal text-[#78716c]">(Optional)</span>
              </Label>
              <Input
                id="task-due-date"
                type="date"
                className="mt-1.5 h-10 border-[#d6cec2] bg-white focus-visible:border-[#9a3412] focus-visible:ring-[#9a3412]/15"
                {...register('dueDate')}
              />
              <FieldError message={errors.dueDate?.message} />
            </div>
          </div>

          {isEditing && (
            <div>
              <Label htmlFor="task-status" className="text-xs font-medium text-[#44403c]">
                Status
              </Label>
              <select
                id="task-status"
                className={cn(selectClassName, 'mt-1.5')}
                {...register('status')}
              >
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          )}

          <div className="flex gap-2 pt-1">
            <Button
              type="submit"
              disabled={isSubmitting}
              className="h-10 flex-1 bg-[#9a3412] text-sm font-semibold text-[#faf8f5] hover:bg-[#7c2d12]"
            >
              {isSubmitting
                ? isEditing
                  ? 'Updating...'
                  : 'Creating...'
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
            Created &ldquo;{lastSubmitted.title}&rdquo;.
          </p>
        )}
      </div>
    </div>
  );
}
