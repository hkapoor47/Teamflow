
import { useEffect, useMemo, useState } from "react";
import DashboardLayout from "../layouts/DashboardLayout.jsx";
import {
  apiGet,
  getArray,
  getCurrentUserId,
  normalizeStatus,
  formatDate,
} from "./workspaceApi.js";

function Notifications() {
  const [tasks, setTasks] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const userId = getCurrentUserId();

  useEffect(() => {
    let mounted = true;

    async function fetchNotifications() {
      setLoading(true);
      setError("");

      const [taskResult, ticketResult] = await Promise.allSettled([
        apiGet("/all-tasks"),
        apiGet("/tickets"),
      ]);

      if (!mounted) return;

      const errors = [];

      if (taskResult.status === "fulfilled") {
        setTasks(getArray(taskResult.value, ["tasks", "data"]));
      } else {
        setTasks([]);
        errors.push(`Tasks: ${taskResult.reason?.message || "Failed to load"}`);
      }

      if (ticketResult.status === "fulfilled") {
        setTickets(getArray(ticketResult.value, ["tickets", "data"]));
      } else {
        setTickets([]);
        errors.push(`Tickets: ${ticketResult.reason?.message || "Failed to load"}`);
      }

      if (errors.length) {
        setError(errors.join(" | "));
      }

      setLoading(false);
    }

    fetchNotifications();

    return () => {
      mounted = false;
    };
  }, []);

  const notifications = useMemo(() => {
    if (userId == null) return [];

    const result = [];
    const now = new Date();

    const addNotification = (notification) => {
      result.push({
        id: `${notification.type}-${notification.id}-${result.length}`,
        ...notification,
      });
    };

    const isCurrentUser = (value) =>
      value != null && String(value) === String(userId);

    const getDueDate = (item) =>
      item.due_date ??
      item.dueDate ??
      item.deadline ??
      item.deadline_date ??
      null;

    // TASK NOTIFICATIONS
    tasks.forEach((task) => {
      const owner =
        task.assigned_to ??
        task.assignee_id ??
        task.assigneeId ??
        task.assignedTo ??
        task.claimed_by ??
        task.claimedBy;

      if (!isCurrentUser(owner)) return;

      const taskId = task.id ?? task.task_id ?? task._id;
      const taskName = task.title ?? task.task_name ?? task.name ?? "Task";

      const dueValue = getDueDate(task);

      if (dueValue) {
        const due = new Date(dueValue);

        if (!Number.isNaN(due.getTime())) {
          const today = new Date();
          today.setHours(0, 0, 0, 0);

          const dueDay = new Date(due);
          dueDay.setHours(0, 0, 0, 0);

          const days = Math.round(
            (dueDay.getTime() - today.getTime()) / 86400000
          );

          if (days < 0) {
            addNotification({
              type: "overdue",
              title: "Task overdue",
              message: `${taskName} is overdue.`,
              date: dueValue,
              id: taskId,
            });
          } else if (days === 0) {
            addNotification({
              type: "deadline",
              title: "Task due today",
              message: `${taskName} is due today.`,
              date: dueValue,
              id: taskId,
            });
          } else if (days <= 2) {
            addNotification({
              type: "deadline",
              title: "Upcoming deadline",
              message: `${taskName} is due in ${days} day(s).`,
              date: dueValue,
              id: taskId,
            });
          }
        }
      }

      const status = normalizeStatus(task.status);

      if (["COMPLETED", "COMPLETE", "DONE"].includes(status)) {
        addNotification({
          type: "completed",
          title: "Task completed",
          message: `${taskName} has been completed.`,
          date:
            task.updated_at ??
            task.updatedAt ??
            task.completed_at ??
            task.completedAt ??
            task.created_at,
          id: taskId,
        });
      }
    });

    // TICKET NOTIFICATIONS
    tickets.forEach((ticket) => {
      const claimedBy =
        ticket.claimed_by ??
        ticket.claimedBy ??
        ticket.assigned_to ??
        ticket.assignee_id ??
        ticket.assigneeId;

      if (!isCurrentUser(claimedBy)) return;

      const ticketId = ticket.id ?? ticket.ticket_id ?? ticket._id;
      const ticketName =
        ticket.title ?? ticket.ticket_name ?? ticket.name ?? "Ticket";

      addNotification({
        type: "ticket",
        title: "Ticket assigned to you",
        message: `You have claimed ${ticketName}.`,
        date:
          ticket.updated_at ??
          ticket.updatedAt ??
          ticket.created_at ??
          ticket.createdAt,
        id: ticketId,
      });

      const dueValue = getDueDate(ticket);

      if (dueValue) {
        const due = new Date(dueValue);

        if (!Number.isNaN(due.getTime())) {
          const today = new Date();
          today.setHours(0, 0, 0, 0);

          const dueDay = new Date(due);
          dueDay.setHours(0, 0, 0, 0);

          const days = Math.round(
            (dueDay.getTime() - today.getTime()) / 86400000
          );

          if (days < 0) {
            addNotification({
              type: "overdue",
              title: "Ticket overdue",
              message: `${ticketName} is overdue.`,
              date: dueValue,
              id: ticketId,
            });
          } else if (days <= 2) {
            addNotification({
              type: "deadline",
              title: "Ticket deadline approaching",
              message:
                days === 0
                  ? `${ticketName} is due today.`
                  : `${ticketName} is due in ${days} day(s).`,
              date: dueValue,
              id: ticketId,
            });
          }
        }
      }
    });

    return result
      .sort((a, b) => {
        const dateA = new Date(a.date || 0).getTime();
        const dateB = new Date(b.date || 0).getTime();

        return (
          (Number.isNaN(dateB) ? 0 : dateB) -
          (Number.isNaN(dateA) ? 0 : dateA)
        );
      })
      .slice(0, 30);
  }, [tasks, tickets, userId]);

  const getIcon = (type) => {
    switch (type) {
      case "overdue":
        return "⚠️";
      case "deadline":
        return "⏰";
      case "completed":
        return "✅";
      case "ticket":
        return "🎫";
      default:
        return "🔔";
    }
  };

  return (
    <DashboardLayout>
      <div className="p-6">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Notifications</h1>
            <p className="mt-1 text-sm text-gray-500">
              Stay updated with your tasks and tickets.
            </p>
          </div>

          <span className="rounded-full bg-blue-100 px-3 py-1 text-sm font-semibold text-blue-700">
            {notifications.length} Notifications
          </span>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {userId == null && !loading && (
          <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4 text-sm text-yellow-800">
            Unable to identify the logged-in user. Please log in again.
          </div>
        )}

        {loading ? (
          <div className="py-10 text-center text-gray-500">
            Loading notifications...
          </div>
        ) : notifications.length === 0 ? (
          <div className="rounded-xl border border-gray-200 bg-white p-10 text-center">
            <div className="mb-3 text-4xl">🔔</div>
            <h2 className="text-lg font-semibold">No notifications yet</h2>
            <p className="mt-2 text-sm text-gray-500">
              Your task deadlines, completed tasks, and claimed tickets will
              appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map((notification) => (
              <div
                key={notification.id}
                className="flex items-start gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-100 text-xl">
                  {getIcon(notification.type)}
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-gray-800">
                    {notification.title}
                  </h3>

                  <p className="mt-1 text-sm text-gray-600">
                    {notification.message}
                  </p>

                  <p className="mt-2 text-xs text-gray-400">
                    {formatDate(notification.date)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

export default Notifications;
