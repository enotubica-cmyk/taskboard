const STORAGE_KEY = 'taskboard_tasks';

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function getPriorityLabel(p) {
  return { high: 'Высокий', medium: 'Средний', low: 'Низкий' }[p] || p;
}

function escapeHtml(str) {
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}

function loadTasks() {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? JSON.parse(raw) : [];
}

function saveTasks(tasks) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function addTask(name, desc, priority, status) {
  const tasks = loadTasks();
  const task = { id: generateId(), name, desc, priority, status };
  tasks.push(task);
  saveTasks(tasks);
  return task;
}

function updateTask(id, name, desc, priority, status) {
  const tasks = loadTasks();
  const i = tasks.findIndex(t => t.id === id);
  if (i === -1) return null;
  tasks[i] = { id, name, desc, priority, status };
  saveTasks(tasks);
  return tasks[i];
}

function deleteTask(id) {
  saveTasks(loadTasks().filter(t => t.id !== id));
}

function incrementVisits() {
  const count = parseInt(localStorage.getItem('taskboard_visits') || '0') + 1;
  localStorage.setItem('taskboard_visits', count);
  return count;
}

function createTaskCard(task) {
  const card = document.createElement('div');
  card.className = `task-card task-card--${task.priority}`;
  card.innerHTML = `
    <div class="task-card__name">${escapeHtml(task.name)}</div>
    ${task.desc ? `<div class="task-card__desc">${escapeHtml(task.desc)}</div>` : ''}
    <div class="task-card__footer">
      <span class="badge badge--${task.priority}">${getPriorityLabel(task.priority)}</span>
      <div class="task-card__actions">
        <button class="icon-btn" data-edit="${task.id}" title="Редактировать">
          <i class="fa-solid fa-pen"></i>
        </button>
        <button class="icon-btn icon-btn--delete" data-delete="${task.id}" title="Удалить">
          <i class="fa-solid fa-trash"></i>
        </button>
      </div>
    </div>
  `;
  return card;
}

function renderTasks(search, filter) {
  const listTodo = document.getElementById('list-todo');
  const listDone = document.getElementById('list-done');
  listTodo.innerHTML = '';
  listDone.innerHTML = '';

  let tasks = loadTasks();

  if (filter && filter !== 'all') {
    tasks = tasks.filter(t => t.status === filter);
  }

  if (search && search.trim()) {
    const q = search.toLowerCase();
    tasks = tasks.filter(t => t.name.toLowerCase().includes(q));
  }

  const todoTasks = tasks.filter(t => t.status !== 'done');
  const doneTasks = tasks.filter(t => t.status === 'done');

  document.getElementById('count-todo').textContent = todoTasks.length;
  document.getElementById('count-done').textContent = doneTasks.length;

  if (todoTasks.length === 0) {
    listTodo.innerHTML = '<div class="empty-state"><i class="fa-regular fa-circle-check"></i>Нет задач</div>';
  } else {
    todoTasks.forEach(t => listTodo.appendChild(createTaskCard(t)));
  }

  if (doneTasks.length === 0) {
    listDone.innerHTML = '<div class="empty-state"><i class="fa-regular fa-circle-check"></i>Пусто</div>';
  } else {
    doneTasks.forEach(t => listDone.appendChild(createTaskCard(t)));
  }

  listTodo.addEventListener('click', handleCardClick);
  listDone.addEventListener('click', handleCardClick);
}

function handleCardClick(e) {
  const editBtn = e.target.closest('[data-edit]');
  const deleteBtn = e.target.closest('[data-delete]');
  if (editBtn) openEditModal(editBtn.dataset.edit);
  if (deleteBtn) openConfirmDelete(deleteBtn.dataset.delete);
}

function openModal(id) {
  document.getElementById(id).classList.add('active');
  document.getElementById('overlay').classList.add('active');
}

function closeModal(id) {
  document.getElementById(id).classList.remove('active');
  document.getElementById('overlay').classList.remove('active');
}

function clearForm() {
  document.getElementById('taskName').value = '';
  document.getElementById('taskDesc').value = '';
  document.getElementById('taskPriority').value = 'low';
  document.getElementById('taskStatus').value = 'todo';
  document.getElementById('nameError').textContent = '';
}

function openEditModal(id) {
  const task = loadTasks().find(t => t.id === id);
  if (!task) return;
  editingId = id;
  document.getElementById('modalTitle').textContent = 'Редактировать задачу';
  document.getElementById('taskName').value = task.name;
  document.getElementById('taskDesc').value = task.desc;
  document.getElementById('taskPriority').value = task.priority;
  document.getElementById('taskStatus').value = task.status;
  document.getElementById('nameError').textContent = '';
  openModal('taskModal');
}

function openConfirmDelete(id) {
  deletingId = id;
  openModal('confirmModal');
}

function rerenderBoard() {
  const search = document.getElementById('searchInput').value;
  const filter = document.getElementById('filterSelect').value;
  renderTasks(search, filter);
}

let editingId = null;
let deletingId = null;

document.addEventListener('DOMContentLoaded', function () {
  document.getElementById('visitCount').textContent = incrementVisits();

  rerenderBoard();

  document.getElementById('searchInput').addEventListener('input', rerenderBoard);
  document.getElementById('filterSelect').addEventListener('change', rerenderBoard);

  document.getElementById('openAddModal').addEventListener('click', function () {
    editingId = null;
    document.getElementById('modalTitle').textContent = 'Новая задача';
    clearForm();
    openModal('taskModal');
  });

  document.getElementById('closeModal').addEventListener('click', function () {
    closeModal('taskModal');
  });

  document.getElementById('saveTask').addEventListener('click', function () {
    const name     = document.getElementById('taskName').value.trim();
    const desc     = document.getElementById('taskDesc').value.trim();
    const priority = document.getElementById('taskPriority').value;
    const status   = document.getElementById('taskStatus').value;

    if (!name) {
      document.getElementById('nameError').textContent = 'Введите название задачи';
      return;
    }

    document.getElementById('nameError').textContent = '';

    if (editingId) {
      updateTask(editingId, name, desc, priority, status);
      editingId = null;
    } else {
      addTask(name, desc, priority, status);
    }

    closeModal('taskModal');
    rerenderBoard();
  });

  document.getElementById('overlay').addEventListener('click', function () {
    closeModal('taskModal');
    closeModal('confirmModal');
  });

  document.getElementById('confirmDelete').addEventListener('click', function () {
    if (deletingId) {
      deleteTask(deletingId);
      deletingId = null;
      closeModal('confirmModal');
      rerenderBoard();
    }
  });

  document.getElementById('cancelDelete').addEventListener('click', function () {
    deletingId = null;
    closeModal('confirmModal');
  });

  const themeToggle = document.getElementById('themeToggle');
  const saved = localStorage.getItem('taskboard_theme') || 'dark';
  applyTheme(saved);

  themeToggle.addEventListener('click', function () {
    const current = document.documentElement.getAttribute('data-theme') || 'dark';
    const next = current === 'light' ? 'dark' : 'light';
    applyTheme(next);
    localStorage.setItem('taskboard_theme', next);
  });

  function applyTheme(theme) {
    if (theme === 'light') {
      document.documentElement.setAttribute('data-theme', 'light');
      themeToggle.querySelector('i').className = 'fa-solid fa-moon';
    } else {
      document.documentElement.removeAttribute('data-theme');
      themeToggle.querySelector('i').className = 'fa-solid fa-sun';
    }
  }

  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const dot  = document.getElementById('cursorDot');
    const ring = document.getElementById('cursorRing');
    let rx = 0, ry = 0, mx = 0, my = 0;

    document.addEventListener('mousemove', function (e) {
      mx = e.clientX; my = e.clientY;
      dot.style.left = mx + 'px';
      dot.style.top  = my + 'px';
    });

    (function loop() {
      rx += (mx - rx) * 0.15;
      ry += (my - ry) * 0.15;
      ring.style.left = rx + 'px';
      ring.style.top  = ry + 'px';
      requestAnimationFrame(loop);
    })();

    const hoverTargets = 'a, button, input, select, textarea, .task-card';
    document.addEventListener('mouseover', function (e) {
      if (e.target.closest(hoverTargets)) ring.classList.add('cursor-ring--hover');
    });
    document.addEventListener('mouseout', function (e) {
      if (e.target.closest(hoverTargets)) ring.classList.remove('cursor-ring--hover');
    });
  }
});
