import cors from "cors";
import express, {
  type Request,
  type Response,
} from "express";
import { DatabaseSync } from "node:sqlite";

const app = express();
const PORT = 5000;

type ProjectStatus = "Planning" | "In progress" | "Completed";

type Project = {
  id: number;
  name: string;
  client: string;
  deadline: string;
  status: ProjectStatus;
  progress: number;
};

type CreateProjectBody = {
  name?: string;
  client?: string;
  deadline?: string;
  status?: ProjectStatus;
};

// Create or open a permanent SQLite database file.
const database = new DatabaseSync("./devflow.db");

// Create the projects table if it does not exist.
database.exec(`
  CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    client TEXT NOT NULL,
    deadline TEXT NOT NULL,
    status TEXT NOT NULL
      CHECK (status IN ('Planning', 'In progress', 'Completed')),
    progress INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) STRICT;
`);

// Add demonstration projects only when the database is empty.
const countResult = database
  .prepare("SELECT COUNT(*) AS count FROM projects")
  .get() as { count: number };

if (countResult.count === 0) {
  const insertProject = database.prepare(`
    INSERT INTO projects (
      name,
      client,
      deadline,
      status,
      progress
    )
    VALUES (?, ?, ?, ?, ?)
  `);

  // Inserted in reverse order because newer IDs are shown first.
  insertProject.run(
    "Booking Platform",
    "Urban Stay",
    "2026-07-18",
    "Completed",
    100,
  );

  insertProject.run(
    "Marketing Dashboard",
    "Bright Media",
    "2026-08-05",
    "Planning",
    25,
  );

  insertProject.run(
    "E-commerce Website",
    "Nova Retail",
    "2026-07-30",
    "In progress",
    70,
  );
}

// Allow requests from the React frontend.
app.use(
  cors({
    origin: "http://localhost:5173",
  }),
);

// Allow Express to read JSON request bodies.
app.use(express.json());

// Health-check endpoint.
app.get("/api/health", (_request: Request, response: Response) => {
  response.status(200).json({
    success: true,
    message: "DevFlow API is running",
    timestamp: new Date().toISOString(),
  });
});

// Return all projects from SQLite.
app.get("/api/projects", (_request: Request, response: Response) => {
  const projects = database
    .prepare(`
      SELECT
        id,
        name,
        client,
        deadline,
        status,
        progress
      FROM projects
      ORDER BY id DESC
    `)
    .all() as Project[];

  response.status(200).json({
    success: true,
    count: projects.length,
    data: projects,
  });
});

// Create a project in SQLite.
app.post(
  "/api/projects",
  (
    request: Request<unknown, unknown, CreateProjectBody>,
    response: Response,
  ) => {
    const { name, client, deadline, status } = request.body;

    if (!name?.trim() || !client?.trim() || !deadline || !status) {
      response.status(400).json({
        success: false,
        message: "Name, client, deadline and status are required",
      });

      return;
    }

    const allowedStatuses: ProjectStatus[] = [
      "Planning",
      "In progress",
      "Completed",
    ];

    if (!allowedStatuses.includes(status)) {
      response.status(400).json({
        success: false,
        message: "Invalid project status",
      });

      return;
    }

    const progress = status === "Completed" ? 100 : 0;

    const insertResult = database
      .prepare(`
        INSERT INTO projects (
          name,
          client,
          deadline,
          status,
          progress
        )
        VALUES (?, ?, ?, ?, ?)
      `)
      .run(
        name.trim(),
        client.trim(),
        deadline,
        status,
        progress,
      );

    const newProject = database
      .prepare(`
        SELECT
          id,
          name,
          client,
          deadline,
          status,
          progress
        FROM projects
        WHERE id = ?
      `)
      .get(Number(insertResult.lastInsertRowid)) as Project | undefined;

    if (!newProject) {
      response.status(500).json({
        success: false,
        message: "Project was created but could not be retrieved",
      });

      return;
    }

    response.status(201).json({
      success: true,
      message: "Project created successfully",
      data: newProject,
    });
  },
);

// Update an existing project.
app.put(
  "/api/projects/:id",
  (
    request: Request<
      { id: string },
      unknown,
      CreateProjectBody
    >,
    response: Response,
  ) => {
    const projectId = Number(request.params.id);
    const { name, client, deadline, status } = request.body;

    if (!Number.isInteger(projectId) || projectId <= 0) {
      response.status(400).json({
        success: false,
        message: "Invalid project ID",
      });

      return;
    }

    if (!name?.trim() || !client?.trim() || !deadline || !status) {
      response.status(400).json({
        success: false,
        message: "Name, client, deadline and status are required",
      });

      return;
    }

    const allowedStatuses: ProjectStatus[] = [
      "Planning",
      "In progress",
      "Completed",
    ];

    if (!allowedStatuses.includes(status)) {
      response.status(400).json({
        success: false,
        message: "Invalid project status",
      });

      return;
    }

    const progress =
      status === "Completed"
        ? 100
        : status === "In progress"
          ? 50
          : 0;

    const updateResult = database
      .prepare(`
        UPDATE projects
        SET
          name = ?,
          client = ?,
          deadline = ?,
          status = ?,
          progress = ?
        WHERE id = ?
      `)
      .run(
        name.trim(),
        client.trim(),
        deadline,
        status,
        progress,
        projectId,
      );

    if (Number(updateResult.changes) === 0) {
      response.status(404).json({
        success: false,
        message: "Project not found",
      });

      return;
    }

    const updatedProject = database
      .prepare(`
        SELECT
          id,
          name,
          client,
          deadline,
          status,
          progress
        FROM projects
        WHERE id = ?
      `)
      .get(projectId) as Project | undefined;

    response.status(200).json({
      success: true,
      message: "Project updated successfully",
      data: updatedProject,
    });
  },
);

// Delete a project from SQLite.
app.delete(
  "/api/projects/:id",
  (
    request: Request<{ id: string }>,
    response: Response,
  ) => {
    const projectId = Number(request.params.id);

    if (!Number.isInteger(projectId) || projectId <= 0) {
      response.status(400).json({
        success: false,
        message: "Invalid project ID",
      });

      return;
    }

    const deleteResult = database
      .prepare("DELETE FROM projects WHERE id = ?")
      .run(projectId);

    if (Number(deleteResult.changes) === 0) {
      response.status(404).json({
        success: false,
        message: "Project not found",
      });

      return;
    }

    response.status(200).json({
      success: true,
      message: "Project deleted successfully",
    });
  },
);

app.listen(PORT, () => {
  console.log(`DevFlow API running at http://localhost:${PORT}`);
});