// =====================
// script.js — инициализация и обработчики событий
// =====================

// ID задачи, которую мы сейчас редактируем
let editingId = null;

// ID задачи, которую хотим удалить
let deletingId = null;

// ---- Запуск приложения ----
document.addEventListener('DOMContentLoaded', function () {

  // Показываем счётчик визитов
  const count = incrementVisits();
  document.getElementById('visitCount').textContent = count;

  // Первый рендер задач
  renderTasks('', 'all');

  // ---- Поиск ----
  document.getElementById('searchInput').addEventListener('input', function () {
    const filter = document.getElementById('filterSelect').value;
    renderTasks(this.value, filter);
  });

  // ---- Фильтр ----
  document.getElementById('filterSelect').addEventListener('change', function () {
    const search = document.getElementById('searchInput').value;
    renderTasks(search, this.value);
  });

  // ---- Открыть модалку «Добавить задачу» ----
  document.getElementById('openAddModal').addEventListener('click', function () {
    editingId = null;
    document.getElementById('modalTitle').textContent = 'Новая задача';
    clearModalForm();
    openModal('taskModal');
  });

  // ---- Закрыть модалку задачи ----
  document.getElementById('closeModal').addEventListener('click', function () {
    closeModal('taskModal');
  });

  // ---- Сохранить задачу ----
  document.getElementById('saveTask').addEventListener('click', function () {
    const name     = document.getElementById('taskName').value.trim();
    const desc     = document.getElementById('taskDesc').value.trim();
    const priority = document.getElementById('taskPriority').value;
    const status   = document.getElementById('taskStatus').value;

    // Валидация: название обязательно
    if (!name) {
      document.getElementById('nameError').textContent = 'Введите название задачи';
      return;
    }
    document.getElementById('nameError').textContent = '';

    if (editingId) {
      // Редактируем существующую
      updateTask(editingId, name, desc, priority, status);
    } else {
      // Создаём новую
      addTask(name, desc, priority, status);
    }

    closeModal('taskModal');
    rerenderBoard();
  });

  // ---- Закрыть оба модала по клику на оверлей ----
  document.getElementById('overlay').addEventListener('click', function () {
    closeModal('taskModal');
    closeModal('confirmModal');
  });

  // ---- Подтверждение удаления ----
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
});

// ---- Открыть модалку редактирования ----
function openEditModal(id) {
  const tasks = loadTasks();
  const task = tasks.find(t => t.id === id);
  if (!task) return;

  editingId = id;
  document.getElementById('modalTitle').textContent = 'Редактировать задачу';
  document.getElementById('taskName').value     = task.name;
  document.getElementById('taskDesc').value     = task.desc;
  document.getElementById('taskPriority').value = task.priority;
  document.getElementById('taskStatus').value   = task.status;
  document.getElementById('nameError').textContent = '';

  openModal('taskModal');
}

// ---- Открыть модалку подтверждения удаления ----
function openConfirmDelete(id) {
  deletingId = id;
  openModal('confirmModal');
}

// ---- Очистить поля формы ----
function clearModalForm() {
  document.getElementById('taskName').value     = '';
  document.getElementById('taskDesc').value     = '';
  document.getElementById('taskPriority').value = 'low';
  document.getElementById('taskStatus').value   = 'todo';
  document.getElementById('nameError').textContent = '';
}

// ---- Перерисовать доску с текущими значениями поиска/фильтра ----
function rerenderBoard() {
  const search = document.getElementById('searchInput').value;
  const filter = document.getElementById('filterSelect').value;
  renderTasks(search, filter);
}
