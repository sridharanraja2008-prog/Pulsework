import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import CreateTaskForm from '@/components/CreateTaskForm';
import TaskDetailsModal from '@/components/TaskDetailsModal';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  deleteTask,
  extractApiError,
  fetchTasks,
  fetchUsers,
  toggleTaskStatus,
} from '@/lib/api';
import { EMPLOYEES } from '@/lib/taskSchema';
import { cn } from '@/lib/utils';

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
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [editingTask, setEditingTask] = useState(null);
  const [detailsTask, setDetailsTask] = useState(null);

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

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8">
      <div className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e4ddd3] pb-5">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#1c1917]">
              Dashboard
            </h1>
            <p className="mt-1 text-sm text-[#6b655e]">
              Live tasks and team directory persisted in MongoDB.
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
            <Link
              to="/tasks"
              className={cn(
                buttonVariants({ size: 'default' }),
                'h-9 bg-[#9a3412] text-xs font-semibold text-[#faf8f5] hover:bg-[#7c2d12]'
              )}
            >
              New Task
            </Link>
          </div>
        </div>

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
          <div className="p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-[#78716c]">
              Total Tasks
            </p>
            <p className="mt-1 text-2xl font-bold text-[#1c1917]">
              {loading ? '-' : tasks.length}
            </p>
          </div>

          <div className="p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-[#78716c]">
              Completed
            </p>
            <p className="mt-1 text-2xl font-bold text-[#166534]">
              {loading ? '-' : completedCount}
            </p>
          </div>

          <div className="p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-[#78716c]">
              Team Members
            </p>
            <p className="mt-1 text-2xl font-bold text-[#1c1917]">
              {loading ? '-' : users.length}
            </p>
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          <section className="rounded-md border border-[#e4ddd3] bg-white lg:col-span-7">
            <div className="border-b border-[#e4ddd3] px-5 py-4">
              <h2 className="text-sm font-semibold text-[#1c1917]">Tasks</h2>
              <p className="mt-0.5 text-xs text-[#78716c]">
                Click a task to toggle completion or use actions on the right.
              </p>
            </div>

            <div className="px-5 py-2">
              {loading ? (
                <div className="space-y-3 py-3" aria-label="Loading tasks">
                  {[1, 2, 3].map((item) => (
                    <div
                      key={item}
                      className="h-11 animate-pulse rounded bg-[#f3efe9]"
                    />
                  ))}
                </div>
              ) : tasks.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#78716c]">
                  No tasks in MongoDB yet.
                </p>
              ) : (
                <ul className="divide-y divide-[#e4ddd3]">
                  {tasks.map((task) => {
                    const taskId = task.id || task._id;
                    return (
                      <li
                        key={taskId}
                        className="flex flex-wrap items-center justify-between gap-3 py-3"
                      >
                        <button
                          type="button"
                          disabled={busyId === taskId}
                          onClick={() => handleToggleTask(task)}
                          className="flex min-w-0 flex-1 items-start gap-2.5 text-left disabled:opacity-60"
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
                          <div className="min-w-0">
                            <p
                              className={cn(
                                'truncate text-sm',
                                task.completed
                                  ? 'text-[#a8a29e] line-through'
                                  : 'font-medium text-[#1c1917]'
                              )}
                            >
                              {task.title}
                            </p>
                            <p className="text-xs text-[#78716c]">
                              {task.assignedEmployee} &bull; Due {task.dueDate}
                            </p>
                          </div>
                        </button>

                        <div className="flex shrink-0 items-center gap-1.5">
                          {task.reportFile ? (
                            <a
                              href={task.reportFile.url}
                              target="_blank"
                              rel="noreferrer"
                              aria-label={`View report for ${task.title}`}
                              className="rounded border border-[#d6cec2] bg-[#faf8f5] px-2 py-0.5 text-[11px] font-medium text-[#1c1917] hover:bg-[#f3efe9]"
                            >
                              Report
                            </a>
                          ) : task.completed ? (
                            <button
                              type="button"
                              onClick={() => setDetailsTask(task)}
                              aria-label={`Upload report for ${task.title}`}
                              className="rounded border border-dashed border-[#d6cec2] bg-white px-2 py-0.5 text-[11px] font-medium text-[#57534e] hover:border-[#9a3412] hover:text-[#1c1917]"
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
                            className="rounded px-1.5 py-0.5 text-xs font-medium text-[#57534e] hover:bg-[#f3efe9] hover:text-[#1c1917]"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingTask(task)}
                            aria-label={`Edit ${task.title}`}
                            className="rounded px-1.5 py-0.5 text-xs font-medium text-[#57534e] hover:bg-[#f3efe9] hover:text-[#1c1917]"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={busyId === taskId}
                            onClick={() => handleDeleteTask(taskId)}
                            aria-label={`Delete ${task.title}`}
                            className="rounded px-1.5 py-0.5 text-xs font-medium text-[#78716c] hover:bg-[#fef2f2] hover:text-[#991b1b] disabled:opacity-50"
                          >
                            Delete
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>

          <section className="rounded-md border border-[#e4ddd3] bg-white lg:col-span-5">
            <div className="border-b border-[#e4ddd3] px-5 py-4">
              <h2 className="text-sm font-semibold text-[#1c1917]">Team Members</h2>
              <p className="mt-0.5 text-xs text-[#78716c]">
                Registered users in MongoDB
              </p>
            </div>

            <div className="px-5 py-2">
              {loading ? (
                <div className="space-y-3 py-3" aria-label="Loading team members">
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
                  {users.map((user) => (
                    <li key={user.id} className="flex items-center gap-3 py-3">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded border border-[#d6cec2] bg-[#f5f1eb] text-xs font-semibold text-[#1c1917]">
                        {user.fullName?.[0]?.toUpperCase() || 'U'}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[#1c1917]">
                          {user.fullName}
                        </p>
                        <p className="truncate text-xs text-[#78716c]">{user.email}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>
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
