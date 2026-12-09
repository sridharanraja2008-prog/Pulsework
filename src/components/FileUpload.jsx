import { useId, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { deleteTaskReport, extractApiError, uploadTaskReport } from '@/lib/api';
import { canEditTask } from '@/lib/rbac';
import {
  ACCEPTED_REPORT_ACCEPT,
  formatReportSize,
  validateReportFile,
} from '@/lib/reportFile';

export default function FileUpload({ task, onTaskUpdated, compact = false }) {
  const { user } = useAuth();
  const inputId = useId();
  const inputRef = useRef(null);
  const [busyAction, setBusyAction] = useState('');
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  if (!task) return null;

  const canAttach = canEditTask(user, task);
  const taskId = task.id || task._id;
  const report = task.reportFile || null;
  if (!report && !canAttach) return null;
  const isCompleted = task.status === 'Completed' || Boolean(task.completed);
  const isBusy = Boolean(busyAction);

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0] || null;
    event.target.value = '';
    if (!file || !taskId || isBusy) return;

    setError('');
    setStatusMessage('');

    const validationError = validateReportFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    setBusyAction('upload');
    try {
      const updatedTask = await uploadTaskReport(taskId, file);
      if (onTaskUpdated) {
        onTaskUpdated(updatedTask);
      }
      setStatusMessage('Report attached.');
    } catch (uploadError) {
      setError(extractApiError(uploadError, 'Could not upload the selected report.'));
    } finally {
      setBusyAction('');
    }
  };

  const handleRemove = async () => {
    if (!taskId || isBusy) return;

    setError('');
    setStatusMessage('');
    setBusyAction('remove');
    try {
      const updatedTask = await deleteTaskReport(taskId);
      if (onTaskUpdated) {
        onTaskUpdated(updatedTask);
      }
      setStatusMessage('Report removed.');
    } catch (removeError) {
      setError(extractApiError(removeError, 'Could not remove the attached report.'));
    } finally {
      setBusyAction('');
    }
  };

  const triggerPicker = () => {
    inputRef.current?.click();
  };

  return (
    <div
      className={
        compact
          ? 'mt-3 rounded border border-[#e4ddd3] bg-[#faf8f5] px-3 py-2'
          : 'rounded border border-[#e4ddd3] bg-[#faf8f5] p-3'
      }
    >
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={ACCEPTED_REPORT_ACCEPT}
        onChange={handleFileChange}
        disabled={isBusy}
        className="sr-only"
        aria-label={`Upload report for ${task.title}`}
      />

      {report ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2 text-xs text-[#44403c]">
            <a
              href={report.url}
              target="_blank"
              rel="noreferrer"
              className="truncate font-medium text-[#1c1917] underline decoration-[#d6cec2] underline-offset-2 hover:decoration-[#9a3412]"
            >
              {report.originalName}
            </a>
            <span className="shrink-0 text-[11px] text-[#78716c]">
              ({formatReportSize(report.size)})
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <a
              href={report.url}
              target="_blank"
              rel="noreferrer"
              className="rounded border border-[#d6cec2] bg-white px-2 py-1 text-[11px] font-medium text-[#1c1917] hover:bg-[#f3efe9]"
            >
              View
            </a>
            {canAttach && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isBusy}
                  onClick={triggerPicker}
                  className="h-6.5 border-[#d6cec2] bg-white px-2 text-[11px] font-medium text-[#44403c] hover:bg-[#f3efe9]"
                >
                  {busyAction === 'upload' ? 'Uploading...' : 'Replace'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isBusy}
                  onClick={handleRemove}
                  aria-label={`Remove report for ${task.title}`}
                  className="h-6.5 border-[#fecaca] bg-white px-2 text-[11px] font-medium text-[#991b1b] hover:bg-[#fef2f2]"
                >
                  {busyAction === 'remove' ? 'Removing...' : 'Remove'}
                </Button>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#1c1917]">
              {isCompleted ? 'Completion Report' : 'Task Report'}
            </p>
            <p className="text-[11px] text-[#78716c]">
              {isCompleted
                ? 'Task completed — upload report (PDF, JPG, PNG up to 10 MB).'
                : 'Attach report after completing (PDF, JPG, PNG up to 10 MB).'}
            </p>
          </div>

          <Button
            type="button"
            variant={isCompleted ? 'default' : 'outline'}
            size="sm"
            disabled={isBusy}
            onClick={triggerPicker}
            className={
              isCompleted
                ? 'h-7 bg-[#9a3412] px-2.5 text-xs font-medium text-[#faf8f5] hover:bg-[#7c2d12]'
                : 'h-7 border-[#d6cec2] bg-white px-2.5 text-xs font-medium text-[#44403c] hover:bg-[#f3efe9]'
            }
          >
            {busyAction === 'upload'
              ? 'Uploading...'
              : isCompleted
                ? 'Upload Report'
                : 'Attach Report'}
          </Button>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-2 text-[11px] font-medium text-[#991b1b]">
          {error}
        </p>
      )}

      {statusMessage && !error && (
        <p className="mt-2 text-[11px] font-medium text-[#166534]">{statusMessage}</p>
      )}
    </div>
  );
}
