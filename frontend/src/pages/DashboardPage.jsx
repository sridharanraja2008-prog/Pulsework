import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ActivityFeed from '@/components/ActivityFeed';
import CreateTaskForm from '@/components/CreateTaskForm';
import TaskDetailsModal from '@/components/TaskDetailsModal';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { useSocket } from '@/hooks/useSocket';
import {
  deletePhoto,
  deleteTask,
  extractApiError,
  fetchPhotos,
  fetchTasks,
  fetchUsers,
  toggleTaskStatus,
  uploadPhoto,
} from '@/lib/api';
import { EMPLOYEES } from '@/lib/taskSchema';
import { canEditTask, hasPermission } from '@/lib/rbac';
import { cn } from '@/lib/utils';

const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const ALLOWED_PHOTO_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_PHOTO_EXTS = /\.(jpe?g|png|webp)$/i;

async function fetchDashboardPayload() {
  const [tasksData, usersData] = await Promise.all([
    fetchTasks(),
    fetchUsers(),
  ]);
  return {
    tasks: Array.isArray(tasksData) ? tasksData : [],
    users: Array.isArray(usersData) ? usersData : [],
  };
}

export default function DashboardPage() {
  const { user, isAuthenticated } = useAuth();
  const { socket } = useSocket();
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [editingTask, setEditingTask] = useState(null);
  const [detailsTask, setDetailsTask] = useState(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoNotice, setPhotoNotice] = useState('');
  const [photoError, setPhotoError] = useState('');

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchDashboardPayload();
      setTasks(data.tasks);
      setUsers(data.users);
    } catch (err) {
      setError(
        extractApiError(err, 'Failed to fetch dashboard data from MongoDB API.')
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchDashboardPayload()
      .then((data) => {
        if (!active) return;
        setTasks(data.tasks);
        setUsers(data.users);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          extractApiError(err, 'Failed to fetch dashboard data from MongoDB API.')
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    fetchPhotos()
      .then((data) => {
        if (active) setPhotos(Array.isArray(data) ? data : []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  useEffect(() => {
    if (!socket) return undefined;

    const handleTaskCreated = (task) => {
      const taskId = task?.id || task?._id;
      if (!taskId) return;
      setTasks((prev) =>
        prev.some((t) => (t.id || t._id) === taskId) ? prev : [task, ...prev]
      );
    };

    const handleTaskUpdated = (task) => {
      const taskId = task?.id || task?._id;
      if (!taskId) return;
      setTasks((prev) =>
        prev.map((t) => ((t.id || t._id) === taskId ? task : t))
      );
      setDetailsTask((prev) =>
        prev && (prev.id || prev._id) === taskId ? task : prev
      );
    };

    const handleTaskDeleted = ({ id }) => {
      if (!id) return;
      setTasks((prev) => prev.filter((t) => (t.id || t._id) !== id));
    };

    socket.on('task:created', handleTaskCreated);
    socket.on('task:updated', handleTaskUpdated);
    socket.on('task:deleted', handleTaskDeleted);

    return () => {
      socket.off('task:created', handleTaskCreated);
      socket.off('task:updated', handleTaskUpdated);
      socket.off('task:deleted', handleTaskDeleted);
    };
  }, [socket]);

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setPhotoError('');
    setPhotoNotice('');

    if (!ALLOWED_PHOTO_TYPES.has(file.type) || !ALLOWED_PHOTO_EXTS.test(file.name)) {
      setPhotoError('Only JPG, JPEG, PNG, and WEBP photos are allowed.');
      return;
    }

    if (file.size > MAX_PHOTO_BYTES) {
      setPhotoError('Photo must not exceed 2 MB.');
      return;
    }

    setPhotoBusy(true);
    try {
      const data = await uploadPhoto(file);
      if (data?.photo) {
        setPhotos((prev) => [data.photo, ...prev]);
      }
      setPhotoNotice('Uploaded');
    } catch (err) {
      setPhotoError(extractApiError(err, 'Could not upload photo.'));
    } finally {
      setPhotoBusy(false);
    }
  };

  const handlePhotoRemove = async (photoId) => {
    setPhotoError('');
    setPhotoNotice('');
    setPhotoBusy(true);
    try {
      await deletePhoto(photoId);
      setPhotos((prev) => prev.filter((item) => item._id !== photoId));
    } catch (err) {
      setPhotoError(extractApiError(err, 'Could not remove photo.'));
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleToggleTask = async (task) => {
    const taskId = task.id || task._id;
    setBusyId(taskId);
    setError('');
    try {
      const updated = await toggleTaskStatus(taskId, !task.completed);
      setTasks((prev) =>
        prev.map((item) => ((item.id || item._id) === taskId ? updated : item))
      );
      setDetailsTask((prev) =>
        prev && (prev.id || prev._id) === taskId ? updated : prev
      );
    } catch (err) {
      setError(extractApiError(err, 'Could not update task status.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteTask = async (taskId) => {
    setBusyId(taskId);
    setError('');
    try {
      await deleteTask(taskId);
      setTasks((prev) => prev.filter((item) => (item.id || item._id) !== taskId));
      setDetailsTask((prev) =>
        prev && (prev.id || prev._id) === taskId ? null : prev
      );
      setEditingTask((prev) =>
        prev && (prev.id || prev._id) === taskId ? null : prev
      );
    } catch (err) {
      setError(extractApiError(err, 'Could not delete task.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleTaskUpdated = (updatedTask) => {
    const updatedId = updatedTask.id || updatedTask._id;
    setTasks((prev) =>
      prev.map((item) => ((item.id || item._id) === updatedId ? updatedTask : item))
    );
    setDetailsTask((prev) =>
      prev && (prev.id || prev._id) === updatedId ? updatedTask : prev
    );
    setEditingTask(null);
  };

  const handleReportUpdated = (updatedTask) => {
    const updatedId = updatedTask.id || updatedTask._id;
    setTasks((prev) =>
      prev.map((item) => ((item.id || item._id) === updatedId ? updatedTask : item))
    );
    setDetailsTask((prev) =>
      prev && (prev.id || prev._id) === updatedId ? updatedTask : prev
    );
    setEditingTask((prev) =>
      prev && (prev.id || prev._id) === updatedId ? updatedTask : prev
    );
  };

  const employeeOptions = Array.from(
    new Set([...users.map((u) => u.fullName), ...EMPLOYEES])
  );

  const completedCount = tasks.filter((t) => t.completed).length;
  const currentInitial = user?.fullName?.[0]?.toUpperCase() || 'U';

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-8 sm:px-10">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e4ddd3] pb-5">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#1c1917]">
              Dashboard
            </h1>
            <p className="mt-1 text-sm text-[#6b655e]">
              Tasks and team overview.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={loadDashboardData}
              disabled={loading}
              className="h-9 border-[#d6cec2] bg-white text-xs font-medium text-[#1c1917] hover:bg-[#f3efe9]"
            >
              {loading ? 'Refreshing...' : 'Refresh'}
            </Button>
            {hasPermission(user, 'tasks:create') && (
              <Link
                to="/tasks"
                className={cn(
                  buttonVariants({ size: 'default' }),
                  'h-9 bg-[#9a3412] text-xs font-semibold text-[#faf8f5] hover:bg-[#7c2d12]'
                )}
              >
                New Task
              </Link>
            )}
          </div>
        </div>

        {isAuthenticated && (
          <section
            aria-label="Photo upload"
            className="rounded-md border border-[#e4ddd3] bg-white px-5 py-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-md border border-[#d6cec2] bg-[#f5f1eb] text-sm font-bold text-[#1c1917]">
                  {currentInitial}
                </span>
                <div>
                  <p className="text-sm font-semibold text-[#1c1917]">{user.fullName}</p>
                  <p className="text-xs text-[#6b655e]">
                    Upload a photo (JPG, PNG, WEBP up to 2 MB)
                  </p>
                  {photoNotice && (
                    <p className="mt-1 text-xs font-medium text-[#166534]">{photoNotice}</p>
                  )}
                  {photoError && (
                    <p role="alert" className="mt-1 text-xs font-medium text-[#991b1b]">
                      {photoError}
                    </p>
                  )}
                </div>
              </div>

              <label className="inline-flex h-8 cursor-pointer items-center rounded border border-[#d6cec2] bg-[#faf8f5] px-3 text-xs font-medium text-[#1c1917] hover:bg-[#f3efe9]">
                {photoBusy ? 'Uploading...' : 'Upload Photo'}
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  disabled={photoBusy}
                  onChange={handlePhotoUpload}
                  className="sr-only"
                />
              </label>
            </div>

            {photos.length > 0 && (
              <ul className="mt-3 divide-y divide-[#e4ddd3] border-t border-[#e4ddd3] pt-2">
                {photos.map((photo) => (
                  <li
                    key={photo._id}
                    className="flex items-center justify-between gap-3 py-2 text-xs"
                  >
                    <span className="truncate font-medium text-[#1c1917]">
                      {photo.originalName || 'Photo'}
                    </span>
                    <div className="flex shrink-0 items-center gap-2">
                      <a
                        href={photo.url}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded border border-[#d6cec2] bg-[#faf8f5] px-2 py-0.5 text-[11px] font-medium text-[#1c1917] hover:bg-[#f3efe9]"
                      >
                        View
                      </a>
                      <button
                        type="button"
                        disabled={photoBusy}
                        onClick={() => handlePhotoRemove(photo._id)}
                        className="rounded px-2 py-0.5 text-[11px] font-medium text-[#78716c] hover:bg-[#fef2f2] hover:text-[#991b1b] disabled:opacity-50"
                      >
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {error && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-sm text-[#991b1b]"
          >
            <span>{error}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={loadDashboardData}
              className="border-[#fca5a5] bg-white text-[#991b1b] hover:bg-[#fee2e2]"
            >
              Retry
            </Button>
          </div>
        )}

        <div className="grid divide-y divide-[#e4ddd3] rounded-md border border-[#e4ddd3] bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="px-5 py-4">
            <p className="text-xs font-medium uppercase tracking-wide text-[#78716c]">
              Total Tasks
            </p>
            <p className="mt-1 text-2xl font-bold text-[#1c1917]">
              {loading ? '-' : tasks.length}
            </p>
          </div>

          <div className="px-5 py-4">
            <p className="text-xs font-medium uppercase tracking-wide text-[#78716c]">
              Completed
            </p>
            <p className="mt-1 text-2xl font-bold text-[#166534]">
              {loading ? '-' : completedCount}
            </p>
          </div>

          <div className="px-5 py-4">
            <p className="text-xs font-medium uppercase tracking-wide text-[#78716c]">
              Team Members
            </p>
            <p className="mt-1 text-2xl font-bold text-[#1c1917]">
              {loading ? '-' : users.length}
            </p>
          </div>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-12">
          <section className="rounded-md border border-[#e4ddd3] bg-white lg:col-span-8">
            <div className="border-b border-[#e4ddd3] px-5 py-3.5">
              <h2 className="text-sm font-semibold text-[#1c1917]">Tasks</h2>
            </div>

            <div className="px-5">
              {loading ? (
                <div className="space-y-3 py-4" aria-label="Loading tasks">
                  {[1, 2, 3].map((item) => (
                    <div
                      key={item}
                      className="h-12 animate-pulse rounded bg-[#f3efe9]"
                    />
                  ))}
                </div>
              ) : tasks.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#78716c]">
                  No tasks yet.
                </p>
              ) : (
                <ul className="divide-y divide-[#e4ddd3]">
                  {tasks.map((task) => {
                    const taskId = task.id || task._id;
                    const editable = canEditTask(user, task);
                    return (
                      <li
                        key={taskId}
                        className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                      >
                        <button
                          type="button"
                          disabled={busyId === taskId || !editable}
                          onClick={() => handleToggleTask(task)}
                          className="flex min-w-0 flex-1 items-start gap-3 text-left disabled:cursor-default disabled:opacity-60"
                        >
                          <span
                            aria-hidden="true"
                            className={cn(
                              'mt-1 size-3.5 shrink-0 rounded-sm border',
                              task.completed
                                ? 'border-[#15803d] bg-[#15803d]'
                                : 'border-[#a8a29e] bg-white'
                            )}
                          />
                          <div className="min-w-0 flex-1">
                            <p
                              className={cn(
                                'text-sm leading-snug',
                                task.completed
                                  ? 'text-[#a8a29e] line-through'
                                  : 'font-medium text-[#1c1917]'
                              )}
                            >
                              {task.title}
                            </p>
                            <p className="mt-0.5 whitespace-nowrap text-xs text-[#78716c]">
                              {task.assignedEmployee || 'Unassigned'}
                              {task.dueDate ? ` • Due ${task.dueDate}` : ''}
                            </p>
                          </div>
                        </button>

                        <div className="flex shrink-0 flex-wrap items-center gap-1.5 pl-6 sm:pl-0">
                          {task.reportFile ? (
                            <a
                              href={task.reportFile.url}
                              target="_blank"
                              rel="noreferrer"
                              aria-label={`View report for ${task.title}`}
                              className="whitespace-nowrap rounded border border-[#d6cec2] bg-[#faf8f5] px-2 py-0.5 text-[11px] font-medium text-[#1c1917] hover:bg-[#f3efe9]"
                            >
                              Report
                            </a>
                          ) : task.completed && editable ? (
                            <button
                              type="button"
                              onClick={() => setDetailsTask(task)}
                              aria-label={`Upload report for ${task.title}`}
                              className="whitespace-nowrap rounded border border-dashed border-[#d6cec2] bg-white px-2 py-0.5 text-[11px] font-medium text-[#57534e] hover:border-[#9a3412] hover:text-[#1c1917]"
                            >
                              Upload Report
                            </button>
                          ) : null}
                          <Badge variant={task.completed ? 'success' : 'outline'}>
                            {task.status}
                          </Badge>
                          <button
                            type="button"
                            onClick={() => setDetailsTask(task)}
                            aria-label={`Details for ${task.title}`}
                            className="rounded px-2 py-1 text-xs font-medium text-[#57534e] hover:bg-[#f3efe9] hover:text-[#1c1917]"
                          >
                            View
                          </button>
                          {editable && (
                            <button
                              type="button"
                              onClick={() => setEditingTask(task)}
                              aria-label={`Edit ${task.title}`}
                              className="rounded px-2 py-1 text-xs font-medium text-[#57534e] hover:bg-[#f3efe9] hover:text-[#1c1917]"
                            >
                              Edit
                            </button>
                          )}
                          {hasPermission(user, 'tasks:delete') && (
                            <button
                              type="button"
                              disabled={busyId === taskId}
                              onClick={() => handleDeleteTask(taskId)}
                              aria-label={`Delete ${task.title}`}
                              className="rounded px-2 py-1 text-xs font-medium text-[#78716c] hover:bg-[#fef2f2] hover:text-[#991b1b] disabled:opacity-50"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>

          <section className="rounded-md border border-[#e4ddd3] bg-white lg:col-span-4">
            <div className="border-b border-[#e4ddd3] px-5 py-3.5">
              <h2 className="text-sm font-semibold text-[#1c1917]">Team Members</h2>
            </div>

            <div className="px-5">
              {loading ? (
                <div className="space-y-3 py-4" aria-label="Loading team members">
                  {[1, 2, 3].map((item) => (
                    <div
                      key={item}
                      className="h-11 animate-pulse rounded bg-[#f3efe9]"
                    />
                  ))}
                </div>
              ) : users.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#78716c]">
                  No users found.
                </p>
              ) : (
                <ul className="divide-y divide-[#e4ddd3]">
                  {users.map((member) => (
                    <li
                      key={member.id}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded border border-[#d6cec2] bg-[#f5f1eb] text-xs font-semibold text-[#1c1917]">
                          {member.fullName?.[0]?.toUpperCase() || 'U'}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-[#1c1917]">
                            {member.fullName}
                          </p>
                          <p className="truncate text-xs text-[#78716c]">{member.email}</p>
                        </div>
                      </div>
                      <Badge
                        variant={
                          member.role === 'admin' ? 'destructive' : 'secondary'
                        }
                        className="shrink-0 capitalize"
                      >
                        {member.role || 'employee'}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>

        <ActivityFeed className="mt-6" maxItems={15} />
      </div>

      <TaskDetailsModal
        task={detailsTask}
        onClose={() => setDetailsTask(null)}
        onEdit={(task) => setEditingTask(task)}
        onTaskUpdated={handleReportUpdated}
      />

      {editingTask && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit task"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1c1917]/40 p-4"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto">
            <CreateTaskForm
              editingTask={editingTask}
              onTaskUpdated={handleTaskUpdated}
              onCancelEdit={() => setEditingTask(null)}
              employees={employeeOptions}
            />
          </div>
        </div>
      )}
    </main>
  );
}
