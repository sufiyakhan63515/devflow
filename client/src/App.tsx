import { useEffect, useState, type FormEvent } from "react";
import "./App.css";

type ProjectStatus = "In progress" | "Planning" | "Completed";

type Project = {
  id: number;
  name: string;
  client: string;
  deadline: string;
  status: ProjectStatus;
  progress: number;
};

type ProjectFormData = {
  name: string;
  client: string;
  deadline: string;
  status: ProjectStatus;
};

type ApiStatus = "checking" | "online" | "offline";

type ProjectsApiResponse = {
  success: boolean;
  count: number;
  data: Project[];
};

type CreateProjectApiResponse = {
  success: boolean;
  message: string;
  data: Project;
};

const initialProjects: Project[] = [
  {
    id: 1,
    name: "E-commerce Website",
    client: "Nova Retail",
    deadline: "30 July 2026",
    status: "In progress",
    progress: 70,
  },
  {
    id: 2,
    name: "Marketing Dashboard",
    client: "Bright Media",
    deadline: "5 August 2026",
    status: "Planning",
    progress: 25,
  },
  {
    id: 3,
    name: "Booking Platform",
    client: "Urban Stay",
    deadline: "18 July 2026",
    status: "Completed",
    progress: 100,
  },
];

type StatCardProps = {
  label: string;
  value: string;
  description: string;
};

function StatCard({ label, value, description }: StatCardProps) {
  return (
    <article className="stat-card">
      <p>{label}</p>
      <strong>{value}</strong>
      <span>{description}</span>
    </article>
  );
}

function App() {
  const [projects, setProjects] = useState<Project[]>(initialProjects);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProjectId, setEditingProjectId] =
  useState<number | null>(null);
const [apiStatus, setApiStatus] =
  useState<ApiStatus>("checking");

  const [formData, setFormData] = useState<ProjectFormData>({
    name: "",
    client: "",
    deadline: "",
    status: "Planning",
  });

useEffect(() => {
  async function checkApiConnection() {
    try {
      const response = await fetch(
        "http://localhost:5000/api/health",
      );

      if (!response.ok) {
        throw new Error("API request failed");
      }

      const data: { success: boolean } =
        await response.json();

      setApiStatus(data.success ? "online" : "offline");
    } catch (error) {
      console.error("API connection failed:", error);
      setApiStatus("offline");
    }
  }

  void checkApiConnection();
}, []);

useEffect(() => {
  async function loadProjects() {
    try {
      const response = await fetch(
        "http://localhost:5000/api/projects",
      );

      if (!response.ok) {
        throw new Error("Could not load projects");
      }

      const result: ProjectsApiResponse =
        await response.json();

      setProjects(result.data);
    } catch (error) {
      console.error("Loading projects failed:", error);
    }
  }

  void loadProjects();
}, []);

function openEditForm(project: Project) {
  setEditingProjectId(project.id);

  setFormData({
    name: project.name,
    client: project.client,
    deadline: project.deadline,
    status: project.status,
  });

  setIsFormOpen(true);
}

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();

  const isEditing = editingProjectId !== null;

  const requestUrl = isEditing
    ? `http://localhost:5000/api/projects/${editingProjectId}`
    : "http://localhost:5000/api/projects";

  try {
    const response = await fetch(requestUrl, {
      method: isEditing ? "PUT" : "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(formData),
    });

    if (!response.ok) {
      throw new Error(
        isEditing
          ? "Could not update project"
          : "Could not create project",
      );
    }

    const result: CreateProjectApiResponse =
      await response.json();

    if (isEditing) {
      setProjects((currentProjects) =>
        currentProjects.map((project) =>
          project.id === result.data.id
            ? result.data
            : project,
        ),
      );
    } else {
      setProjects((currentProjects) => [
        result.data,
        ...currentProjects,
      ]);
    }

    setFormData({
      name: "",
      client: "",
      deadline: "",
      status: "Planning",
    });

    setEditingProjectId(null);
    setIsFormOpen(false);
  } catch (error) {
    console.error("Saving project failed:", error);
    alert("The project could not be saved.");
  }
}

async function handleDeleteProject(projectId: number) {
  const shouldDelete = window.confirm(
    "Are you sure you want to delete this project?",
  );

  if (!shouldDelete) {
    return;
  }

  try {
    const response = await fetch(
      `http://localhost:5000/api/projects/${projectId}`,
      {
        method: "DELETE",
      },
    );

    if (!response.ok) {
      throw new Error("Could not delete project");
    }

    setProjects((currentProjects) =>
      currentProjects.filter(
        (project) => project.id !== projectId,
      ),
    );
  } catch (error) {
    console.error("Deleting project failed:", error);
    alert("The project could not be deleted.");
  }
}

  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <p className="brand">DEVFLOW</p>
          <h1>Project dashboard</h1>
        </div>

        <div className="header-actions">
  <span className={`api-status api-status--${apiStatus}`}>
    {apiStatus === "checking"
      ? "Checking API..."
      : apiStatus === "online"
        ? "API connected"
        : "API offline"}
  </span>

  <button
    className="primary-button"
    type="button"
   onClick={() => {
  setEditingProjectId(null);

  setFormData({
    name: "",
    client: "",
    deadline: "",
    status: "Planning",
  });

  setIsFormOpen(true);
}}
  >
    + New project
  </button>
</div>
</header>
{isFormOpen && (
  <div className="modal-backdrop">
    <section className="project-modal">
      <div className="modal-heading">
        <div>
          <p className="section-label">
  {editingProjectId === null ? "NEW PROJECT" : "EDIT PROJECT"}
</p>

<h2>
  {editingProjectId === null
    ? "Create a project"
    : "Update project"}
</h2>
        </div>

        <button
          className="close-button"
          type="button"
          aria-label="Close project form"
        onClick={() => {
  setEditingProjectId(null);
  setIsFormOpen(false);
}}
        >
          ×
        </button>
      </div>

      <form className="project-form" onSubmit={handleSubmit}>
        <label>
          Project name
          <input
            type="text"
            value={formData.name}
            placeholder="Portfolio website"
            required
            onChange={(event) =>
              setFormData({
                ...formData,
                name: event.target.value,
              })
            }
          />
        </label>

        <label>
          Client name
          <input
            type="text"
            value={formData.client}
            placeholder="Berlin Studio"
            required
            onChange={(event) =>
              setFormData({
                ...formData,
                client: event.target.value,
              })
            }
          />
        </label>

        <label>
          Deadline
          <input
            type="date"
            value={formData.deadline}
            required
            onChange={(event) =>
              setFormData({
                ...formData,
                deadline: event.target.value,
              })
            }
          />
        </label>

        <label>
          Status
          <select
            value={formData.status}
            onChange={(event) =>
              setFormData({
                ...formData,
                status: event.target.value as ProjectStatus,
              })
            }
          >
            <option value="Planning">Planning</option>
            <option value="In progress">In progress</option>
            <option value="Completed">Completed</option>
          </select>
        </label>

        <div className="form-actions">
          <button
            className="secondary-button"
            type="button"
            onClick={() => setIsFormOpen(false)}
          >
            Cancel
          </button>

          <button className="primary-button" type="submit">
          {editingProjectId === null
  ? "Create project"
  : "Save changes"}
          </button>
        </div>
      </form>
    </section>
  </div>
)}
      <main className="dashboard">
        <section className="welcome-card">
          <div>
            <p className="section-label">WELCOME BACK</p>
            <h2>Manage your development work in one place.</h2>
            <p>
              Track clients, projects, deadlines and tasks from a single
              dashboard.
            </p>
          </div>

          <div className="completion">
            <strong>72%</strong>
            <span>Overall completion</span>
          </div>
        </section>

        <section className="stats-grid">
          <StatCard
  label="Total projects"
  value={projects.length.toString()}
  description="Projects currently in your workspace"
/>

          <StatCard
            label="Open tasks"
            value="18"
            description="Five high-priority tasks"
          />

          <StatCard
            label="Clients"
            value="9"
            description="One new client this month"
          />

          <StatCard
            label="Completed"
            value="14"
            description="Across all projects"
          />
        </section>

        <section className="content-grid">
          <div className="panel">
            <div className="panel-heading">
              <div>
                <p className="section-label">PROJECTS</p>
                <h2>Recent projects</h2>
              </div>

              <button className="text-button" type="button">
                View all
              </button>
            </div>

            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                      <th>Project</th>
  <th>Status</th>
  <th>Deadline</th>
  <th>Progress</th>
  <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {projects.map((project) => {
                    const statusClass = project.status
                      .toLowerCase()
                      .replace(" ", "-");

                    return (
                      <tr key={project.id}>
                        <td>
                          <strong>{project.name}</strong>
                          <span>{project.client}</span>
                        </td>

                        <td>
                          <span className={`status status--${statusClass}`}>
                            {project.status}
                          </span>
                        </td>

                        <td>{project.deadline}</td>

                        <td>
                          <div className="progress-row">
                            <div className="progress-track">
                              <div
                                className="progress-value"
                                style={{ width: `${project.progress}%` }}
                              />
                            </div>

                            <span>{project.progress}%</span>
                          </div>
                        </td>
                       <td>
  <div className="action-buttons">
    <button
      className="edit-button"
      type="button"
      onClick={() => openEditForm(project)}
    >
      Edit
    </button>

    <button
      className="delete-button"
      type="button"
      onClick={() => handleDeleteProject(project.id)}
    >
      Delete
    </button>
  </div>
</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <aside className="panel">
            <div className="panel-heading">
              <div>
                <p className="section-label">TODAY</p>
                <h2>Priority tasks</h2>
              </div>
            </div>

            <ul className="task-list">
              <li>
                <input type="checkbox" />
                <div>
                  <strong>Complete login page</strong>
                  <span>E-commerce Website</span>
                </div>
              </li>

              <li>
                <input type="checkbox" />
                <div>
                  <strong>Review database structure</strong>
                  <span>Marketing Dashboard</span>
                </div>
              </li>

              <li>
                <input type="checkbox" />
                <div>
                  <strong>Send progress update</strong>
                  <span>Nova Retail</span>
                </div>
              </li>
            </ul>
          </aside>
        </section>
      </main>
    </div>
  );
}

export default App;