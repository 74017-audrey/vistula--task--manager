const form = document.querySelector("#task-form");
const titleInput = document.querySelector("#task-title");
const descriptionInput = document.querySelector("#task-description");
const taskList = document.querySelector("#task-list");
const statusMessage = document.querySelector("#status-message");
const submitButton = document.querySelector("#submit-button");
const cancelEditButton = document.querySelector("#cancel-edit");
const refreshButton = document.querySelector("#refresh-tasks");
const formHeading = document.querySelector("#form-heading");

let config;
let editingTaskId = null;
let isSaving = false;

async function loadConfig() {
  const response = await fetch("./config.json", { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Could not load config.json (${response.status}).`);
  }

  const loadedConfig = await response.json();
  if (
    typeof loadedConfig.supabaseUrl !== "string" ||
    typeof loadedConfig.supabasePublishableKey !== "string" ||
    loadedConfig.tableName !== "tasks"
  ) {
    throw new Error("config.json must include supabaseUrl, supabasePublishableKey, and tableName set to tasks.");
  }
  if (!loadedConfig.supabaseUrl.trim() || !loadedConfig.supabasePublishableKey.trim()) {
    throw new Error("Add your Supabase project URL and public publishable key to config.json to load tasks.");
  }

  config = {
    url: loadedConfig.supabaseUrl.replace(/\/+$/, ""),
    key: loadedConfig.supabasePublishableKey,
    table: loadedConfig.tableName,
  };
}

function tasksEndpoint(query = "") {
  return `${config.url}/rest/v1/${encodeURIComponent(config.table)}${query}`;
}

async function request(path, options = {}) {
  const response = await fetch(tasksEndpoint(path), {
    ...options,
    headers: {
      apikey: config.key,
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    const details = await response.text();
    throw new Error(details || `Supabase request failed (${response.status}).`);
  }
  if (response.status === 204) {
    return null;
  }
  const body = await response.text();
  return body ? JSON.parse(body) : null;
}

function setStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.classList.toggle("status-error", isError);
}

function createButton(text, className, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `button button-quiet ${className}`;
  button.textContent = text;
  button.addEventListener("click", onClick);
  return button;
}

function renderTasks(tasks) {
  taskList.replaceChildren();

  if (tasks.length === 0) {
    setStatus("No tasks yet. Add one above to get started.");
    return;
  }

  setStatus("");
  for (const task of tasks) {
    const item = document.createElement("li");
    item.className = `task-item${task.completed ? " task-completed" : ""}`;

    const row = document.createElement("div");
    row.className = "task-row";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "complete-checkbox";
    checkbox.checked = Boolean(task.completed);
    checkbox.setAttribute("aria-label", `Mark ${task.title} as ${task.completed ? "incomplete" : "completed"}`);
    checkbox.addEventListener("change", () => updateTask(task.id, { completed: checkbox.checked }));

    const content = document.createElement("div");
    content.className = "task-content";

    const title = document.createElement("h3");
    title.className = "task-title";
    title.textContent = task.title;
    content.append(title);

    if (task.description) {
      const description = document.createElement("p");
      description.className = "task-description";
      description.textContent = task.description;
      content.append(description);
    }

    row.append(checkbox, content);

    const actions = document.createElement("div");
    actions.className = "task-actions";
    actions.append(
      createButton("Edit", "", () => beginEdit(task.id)),
      createButton("Delete", "button-danger", () => deleteTask(task.id, task.title)),
    );

    item.append(row, actions);
    taskList.append(item);
  }
}

async function loadTasks() {
  if (!config) {
    setStatus("Connecting to Supabase...");
    try {
      await loadConfig();
    } catch (error) {
      setStatus(error.message, true);
      return;
    }
  }

  setStatus("Loading tasks...");
  try {
    const tasks = await request("?select=*&order=id.asc");
    renderTasks(tasks);
  } catch (error) {
    setStatus(`Could not load tasks: ${error.message}`, true);
  }
}

async function getTask(id) {
  const tasks = await request(`?id=eq.${encodeURIComponent(id)}&select=*`);
  if (!tasks.length) {
    throw new Error("This task no longer exists. Refresh the list and try again.");
  }
  return tasks[0];
}

async function beginEdit(id) {
  try {
    const task = await getTask(id);
    editingTaskId = task.id;
    titleInput.value = task.title;
    descriptionInput.value = task.description || "";
    formHeading.textContent = "Edit task";
    submitButton.textContent = "Save changes";
    cancelEditButton.hidden = false;
    titleInput.focus();
    form.scrollIntoView({ behavior: "smooth", block: "center" });
  } catch (error) {
    setStatus(`Could not open task: ${error.message}`, true);
  }
}

function resetForm() {
  editingTaskId = null;
  form.reset();
  formHeading.textContent = "Add a task";
  submitButton.textContent = "Add task";
  cancelEditButton.hidden = true;
}

async function updateTask(id, changes) {
  try {
    await request(`?id=eq.${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify(changes),
    });
    await loadTasks();
  } catch (error) {
    setStatus(`Could not update task: ${error.message}`, true);
  }
}

async function deleteTask(id, title) {
  if (!window.confirm(`Delete "${title}"? This cannot be undone.`)) {
    return;
  }

  try {
    await request(`?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" });
    if (editingTaskId === id) {
      resetForm();
    }
    await loadTasks();
  } catch (error) {
    setStatus(`Could not delete task: ${error.message}`, true);
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (isSaving) {
    return;
  }

  const task = {
    title: titleInput.value.trim(),
    description: descriptionInput.value.trim() || null,
  };
  if (!task.title) {
    titleInput.setCustomValidity("Enter a title for this task.");
    titleInput.reportValidity();
    titleInput.setCustomValidity("");
    return;
  }

  isSaving = true;
  submitButton.disabled = true;
  try {
    if (editingTaskId !== null) {
      await request(`?id=eq.${encodeURIComponent(editingTaskId)}`, {
        method: "PATCH",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify(task),
      });
      resetForm();
      setStatus("Task updated.");
    } else {
      await request("", {
        method: "POST",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify(task),
      });
      form.reset();
      setStatus("Task added.");
    }
    await loadTasks();
  } catch (error) {
    setStatus(`Could not save task: ${error.message}`, true);
  } finally {
    isSaving = false;
    submitButton.disabled = false;
  }
});

cancelEditButton.addEventListener("click", resetForm);
refreshButton.addEventListener("click", loadTasks);
loadTasks();
