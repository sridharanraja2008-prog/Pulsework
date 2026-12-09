import { useEffect, useState } from 'react';
import CreateTaskForm from '@/components/CreateTaskForm';
import FileUpload from '@/components/FileUpload';
import TaskDetailsModal from '@/components/TaskDetailsModal';
import { Badge } from '@/components/ui/badge';
import { deleteTask, extractApiError, fetchTasks, fetchUsers } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { useSocket } from '@/hooks/useSocket';
import { canEditTask, hasPermission } from '@/lib/rbac';
import { EMPLOYEES } from '@/lib/taskSchema';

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

export default function TasksPage() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const canCreateTask = hasPermission(user, 'tasks:create');
  const [tasks, setTasks] = useState([]);
  const [employees, setEmployees] = useState(EMPLOYEES);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [lastSubmitted, setLastSubmitted] = useState(null);
  const [editingTask, setEditingTask] = useState(null);
  const [detailsTask, setDetailsTask] = useState(null);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.all([fetchTasks(), fetchUsers()])
      .then(([tasksData, usersData]) => {
        if (!active) return;
        setTasks(Array.isArray(tasksData) ? tasksData : []);
        if (Array.isArray(usersData) && usersData.length > 0) {
          const names = Array.from(
            new Set([...usersData.map((u) => u.fullName), ...EMPLOYEES])
          );
          setEmployees(names);
        }
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(extractApiError(err, 'Unable to load saved tasks from MongoDB.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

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

  const handleTaskCreated = (savedTask) => {
    setTasks((prev) => [savedTask, ...prev]);
    setLastSubmitted(savedTask);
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
    setLastSubmitted(updatedTask);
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

  const handleStartEdit = (task) => {
    setEditingTask(task);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteTask = async (taskId) => {
    setBusyId(taskId);
    setLoadError('');
    try {
      await deleteTask(taskId);
      setTasks((prev) => prev.filter((item) => (item.id || item._id) !== taskId));
      if ((editingTask?.id || editingTask?._id) === taskId) {
        setEditingTask(null);
      }
      if ((detailsTask?.id || detailsTask?._id) === taskId) {
        setDetailsTask(null);
      }
    } catch (err) {
      setLoadError(extractApiError(err, 'Could not delete task.'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-8">
      <div className="space-y-8">
        <div className="border-b border-[#e4ddd3] pb-5">
          <h1 className="text-2xl font-bold tracking-tight text-[#1c1917]">Tasks</h1>
          <p className="mt-1 text-sm text-[#6b655e]">
            Create, edit, and manage tasks persisted in MongoDB.
          </p>
        </div>

        {(canCreateTask || editingTask) ? (
          <CreateTaskForm
            onTaskCreated={handleTaskCreated}
            onTaskUpdated={handleTaskUpdated}
            editingTask={editingTask}
            onCancelEdit={() => setEditingTask(null)}
            lastSubmitted={lastSubmitted}
            employees={employees}
          />
        ) : (
          <div className="rounded-md border border-[#e4ddd3] bg-white px-4 py-3 text-xs text-[#6b655e]">
            Only admins can create or assign new tasks. You can edit the status and details of tasks assigned to you.
          </div>
        )}

        {loadError && (
          <p role="alert" className="text-xs font-medium text-[#991b1b]">
            {loadError}
          </p>
        )}

        {!loading && tasks.length > 0 && (
          <section className="space-y-3" aria-label="Saved tasks">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-[#78716c]">
              Saved Tasks ({tasks.length})
            </h2>
            <div className="divide-y divide-[#e4ddd3] rounded-md border border-[#e4ddd3] bg-white">
              {tasks.map((task) => {
                const taskId = task.id || task._id;
                return (
                  <div key={taskId} className="p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-semibold text-[#1c1917]">
                          {task.title}
                        </h3>
                        {task.description && (
                          <p className="mt-1 text-xs text-[#57534e]">{task.description}</p>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <Badge variant={PRIORITY_VARIANTS[task.priority] || 'secondary'}>
                          {task.priority}
                        </Badge>
                        <Badge variant={STATUS_VARIANTS[task.status] || 'outline'}>
                          {task.status}
                        </Badge>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-2">
                      <p className="text-xs text-[#78716c]">
                        {task.assignedEmployee || 'Unassigned'}
                        {task.dueDate ? ` • Due ${task.dueDate}` : ''}
                      </p>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setDetailsTask(task)}
                          aria-label={`View details for ${task.title}`}
                          className="rounded px-2 py-1 text-xs font-medium text-[#57534e] hover:bg-[#f3efe9] hover:text-[#1c1917]"
                        >
                          Details
                        </button>
                        {canEditTask(user, task) && (
                          <button
                            type="button"
                            onClick={() => handleStartEdit(task)}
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
                    </div>

                    <FileUpload task={task} onTaskUpdated={handleReportUpdated} compact />
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>

      <TaskDetailsModal
        task={detailsTask}
        onClose={() => setDetailsTask(null)}
        onEdit={handleStartEdit}
        onTaskUpdated={handleReportUpdated}
      />
    </main>
  );
}
