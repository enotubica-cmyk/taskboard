let editingId = null;

let deletingId = null;

document.addEventListener('DOMContentLoaded', function () {

  const count = incrementVisits();
  document.getElementById('visitCount').textContent = count;

  renderTasks('', 'all');

  document.getElementById('searchInput').addEventListener('input', function () {
    const filter = document.getElementById('filterSelect').value;
    renderTasks(this.value, filter);
  });

  document.getElementById('filterSelect').addEventListener('change', function () {
    const search = document.getElementById('searchInput').value;
    renderTasks(search, this.value);
  });

  document.getElementById('openAddModal').addEventListener('click', function () {
    editingId = null;
    document.getElementById('modalTitle').textContent = 'Новая задача';
    clearModalForm();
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
});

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

function openConfirmDelete(id) {
  deletingId = id;
  openModal('confirmModal');
}

function clearModalForm() {
  document.getElementById('taskName').value     = '';
  document.getElementById('taskDesc').value     = '';
  document.getElementById('taskPriority').value = 'low';
  document.getElementById('taskStatus').value   = 'todo';
  document.getElementById('nameError').textContent = '';
}

function rerenderBoard() {
  const search = document.getElementById('searchInput').value;
  const filter = document.getElementById('filterSelect').value;
  renderTasks(search, filter);
}
