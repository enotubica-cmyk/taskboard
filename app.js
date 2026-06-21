const STORAGE_KEY = 'taskboard_tasks';

function loadTasks() {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? JSON.parse(raw) : [];
}

function saveTasks(tasks) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function addTask(name, desc, priority, status) {
  const tasks = loadTasks();
  const newTask = {
    id: generateId(),
    name: name,
    desc: desc,
    priority: priority,
    status: status
  };
  tasks.push(newTask);
  saveTasks(tasks);
  return newTask;
}

function updateTask(id, name, desc, priority, status) {
  const tasks = loadTasks();
  const index = tasks.findIndex(t => t.id === id);
  if (index === -1) return null;
  tasks[index] = { id, name, desc, priority, status };
  saveTasks(tasks);
  return tasks[index];
}

function deleteTask(id) {
  const tasks = loadTasks();
  const filtered = tasks.filter(t => t.id !== id);
  saveTasks(filtered);
}

function incrementVisits() {
  const count = parseInt(localStorage.getItem('taskboard_visits') || '0') + 1;
  localStorage.setItem('taskboard_visits', count);
  return count;
}
