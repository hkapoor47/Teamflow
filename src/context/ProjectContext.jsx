import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

const ProjectContext = createContext(null);
const API_BASE_URL = "http://65.0.11.153/api";

const getToken = () => localStorage.getItem("token");

const normalizeTask = (task) => ({
  ...task,
  id: task.id,
  projectId: task.project_id ?? task.projectId ?? null,
  title: task.title || "",
  assigneeId:
    task.assigned_to ?? task.assigneeId ?? task.assignee_id ?? null,
  status: task.status || "TODO",
  progress: Number(task.progress) || 0,
  dueDate: task.due_date ?? task.dueDate ?? task.deadline ?? null,
  claimedBy: task.claimed_by ?? null,
  claimedByName: task.claimed_by_name ?? null,
  projectName: task.project_name ?? "",
});

export function ProjectProvider({ children }) {
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);
  const [claimRequests] = useState([]);
  const [activities] = useState([]);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [loadingTasks, setLoadingTasks] = useState(false);

  const clearData = () => {
    setProjects([]);
    setTasks([]);
    setMembers([]);
    setLoadingProjects(false);
    setLoadingTasks(false);
  };

  const fetchProjects = async () => {
    const token = getToken();
    if (!token) {
      setProjects([]);
      setLoadingProjects(false);
      return;
    }

    try {
      setLoadingProjects(true);
      const response = await fetch(`${API_BASE_URL}/projects`, {
        method: "GET",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();

      console.log("PROJECT CONTEXT - PROJECTS:", data);

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch projects");
      }

      setProjects(Array.isArray(data.projects) ? data.projects : []);
    } catch (error) {
      console.error("ProjectContext projects error:", error);
      setProjects([]);
    } finally {
      setLoadingProjects(false);
    }
  };

  const fetchTasks = async () => {
    const token = getToken();
    if (!token) {
      setTasks([]);
      setLoadingTasks(false);
      return;
    }

    try {
      setLoadingTasks(true);
      const response = await fetch(`${API_BASE_URL}/all-tasks`, {
        method: "GET",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();

      console.log("PROJECT CONTEXT - ALL TASKS:", data);

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch tasks");
      }

      setTasks(
        Array.isArray(data.tasks) ? data.tasks.map(normalizeTask) : []
      );
    } catch (error) {
      console.error("ProjectContext tasks error:", error);
      setTasks([]);
    } finally {
      setLoadingTasks(false);
    }
  };

  const fetchUsers = async () => {
    const token = getToken();
    if (!token) {
      setMembers([]);
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/auth/users`, {
        method: "GET",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();

      console.log("PROJECT CONTEXT - USERS:", data);

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch users");
      }

      setMembers(Array.isArray(data.users) ? data.users : []);
    } catch (error) {
      console.error("ProjectContext users error:", error);
      setMembers([]);
    }
  };

  // This function is also exposed so pages can refresh the context after
  // creating/updating records.
  const refreshData = async () => {
    if (!getToken()) {
      clearData();
      return;
    }

    await Promise.all([fetchProjects(), fetchTasks(), fetchUsers()]);
  };

  // Do not call protected APIs on the login/register pages. Load data only
  // when a token exists, and reload when Login dispatches auth-changed.
  useEffect(() => {
    const handleAuthChange = () => {
      if (getToken()) {
        refreshData();
      } else {
        clearData();
      }
    };

    if (getToken()) {
      refreshData();
    } else {
      clearData();
    }

    window.addEventListener("teamflow:auth-changed", handleAuthChange);

    // The storage event covers login/logout performed in another browser tab.
    const handleStorage = (event) => {
      if (event.key === "token") handleAuthChange();
    };
    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener("teamflow:auth-changed", handleAuthChange);
      window.removeEventListener("storage", handleStorage);
    };
    // Run once when the provider mounts; auth changes are handled by events.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const projectProgress = (projectId) => {
    const projectTasks = tasks.filter(
      (task) =>
        task.projectId != null &&
        Number(task.projectId) === Number(projectId)
    );

    if (!projectTasks.length) return 0;

    const completedTasks = projectTasks.filter((task) => {
      const status = String(task.status || "").trim().toLowerCase();
      return ["completed", "complete", "done", "closed"].includes(status);
    }).length;

    return Math.round((completedTasks / projectTasks.length) * 100);
  };

  const refreshProjects = async () => {
    await fetchProjects();
  };

  const refreshTasks = async () => {
    await fetchTasks();
  };

  const createProject = async ({
    name,
    requirements = "",
    deadline = "",
    description = "",
  }) => {
    const token = getToken();
    if (!token) {
      throw new Error("Authentication required. Please login again.");
    }

    const requestBody = {
      name: name.trim(),
      description: description?.trim() || null,
      deadline: deadline || null,
    };

    console.log("CREATE PROJECT REQUEST:", requestBody);

    const response = await fetch(`${API_BASE_URL}/projects`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(requestBody),
    });

    const data = await response.json();
    console.log("CREATE PROJECT RESPONSE:", data);

    if (!response.ok) {
      throw new Error(data.message || "Failed to create project");
    }

    await fetchProjects();
    return data.project || data;
  };

  const createTask = async ({
    projectId = null,
    title,
    description = "",
    priority = "medium",
    status = "pending",
    assigneeId = null,
    dueDate = null,
  }) => {
    const token = getToken();
    if (!token) {
      throw new Error("Authentication required. Please login again.");
    }
    if (!title?.trim()) {
      throw new Error("Task title is required.");
    }

    const requestBody = {
      title: title.trim(),
      description: description?.trim() || null,
      priority: priority || "medium",
      status: status || "pending",
      assigned_to: assigneeId ? Number(assigneeId) : null,
      due_date: dueDate || null,
      project_id: projectId ? Number(projectId) : null,
    };

    console.log("CREATE TASK REQUEST:", requestBody);

    const endpoint = projectId
      ? `${API_BASE_URL}/projects/${projectId}/tasks`
      : `${API_BASE_URL}/projects/tasks`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(requestBody),
    });

    const data = await response.json();
    console.log("CREATE TASK RESPONSE:", data);

    if (!response.ok) {
      throw new Error(data.message || "Failed to create task");
    }

    await fetchTasks();
    return data.task || data;
  };

  const assignTask = async (taskId, memberId) => {
    console.warn(
      "assignTask backend API is not connected yet.",
      { taskId, memberId }
    );
  };

  const requestClaim = async (taskId) => {
    const token = getToken();
    if (!token) throw new Error("Please login again.");

    const response = await fetch(`${API_BASE_URL}/projects/${taskId}/claim`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });

    const data = await response.json();
    console.log("CLAIM TASK RESPONSE:", data);

    if (!response.ok) {
      throw new Error(data.message || "Failed to claim task");
    }

    await fetchTasks();
    return data;
  };

  const approveClaim = async (requestId) => {
    console.warn(
      "approveClaim backend API is not connected yet.",
      { requestId }
    );
  };

  const completeTask = async (taskId) => {
    const token = getToken();
    if (!token) throw new Error("Please login again.");

    const response = await fetch(
      `${API_BASE_URL}/projects/tasks/${taskId}/complete`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      }
    );

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || "Failed to complete task");
    }

    await Promise.all([fetchTasks(), fetchProjects()]);
    return data;
  };

  const completeProject = async (projectId) => {
    const token = getToken();
    if (!token) throw new Error("Please login again.");

    const response = await fetch(
      `${API_BASE_URL}/projects/${projectId}/complete`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      }
    );

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || "Failed to complete project");
    }

    await Promise.all([fetchTasks(), fetchProjects()]);
    return data;
  };

  const updateTaskStatus = async (taskId, newStatus) => {
    const normalizedStatus = String(newStatus || "").trim().toUpperCase();
    if (normalizedStatus !== "COMPLETED") {
      throw new Error(
        "Only COMPLETED status is currently supported by the backend."
      );
    }
    return completeTask(taskId);
  };

  const updateTaskProgress = async (taskId, progress) => {
    console.warn(
      "Progress update API is not implemented in the current backend.",
      { taskId, progress }
    );
  };

  const value = useMemo(
    () => ({
      projects,
      tasks,
      members,
      claimRequests,
      activities,
      loadingProjects,
      loadingTasks,
      projectProgress,
      refreshProjects,
      refreshTasks,
      refreshData,
      createProject,
      createTask,
      assignTask,
      requestClaim,
      approveClaim,
      completeTask,
      completeProject,
      updateTaskStatus,
      updateTaskProgress,
    }),
    [
      projects,
      tasks,
      members,
      claimRequests,
      activities,
      loadingProjects,
      loadingTasks,
    ]
  );

  return (
    <ProjectContext.Provider value={value}>
      {children}
    </ProjectContext.Provider>
  );
}

export function useProjects() {
  const context = useContext(ProjectContext);

  if (!context) {
    throw new Error("useProjects must be used inside ProjectProvider");
  }

  return context;
}
