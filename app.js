// =====================
// app.js — работа с данными (localStorage)
// =====================

const STORAGE_KEY = 'taskboard_tasks';

// Загрузить все задачи из localStorage
function loadTasks() {
  const raw = localStorage.getItem(STORAGE_KEY);
  // Если данных нет — возвращаем пустой массив
  return raw ? JSON.parse(raw) : [];
}

// Сохранить массив задач в localStorage
function saveTasks(tasks) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

// Добавить новую задачу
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

// Обновить существующую задачу по id
function updateTask(id, name, desc, priority, status) {
  const tasks = loadTasks();
  const index = tasks.findIndex(t => t.id === id);
  if (index === -1) return null;
  tasks[index] = { id, name, desc, priority, status };
  saveTasks(tasks);
  return tasks[index];
}

// Удалить задачу по id
function deleteTask(id) {
  const tasks = loadTasks();
  const filtered = tasks.filter(t => t.id !== id);
  saveTasks(filtered);
}

// =====================
// Счётчик визитов (в localStorage)
// =====================
function incrementVisits() {
  const count = parseInt(localStorage.getItem('taskboard_visits') || '0') + 1;
  localStorage.setItem('taskboard_visits', count);
  return count;
}
