// =====================
// ui.js — отрисовка интерфейса
// =====================

// Отрисовать все задачи на доске
// search — строка поиска, filter — 'all'/'todo'/'done'
function renderTasks(search, filter) {
  const listTodo = document.getElementById('list-todo');
  const listDone = document.getElementById('list-done');

  // Очищаем колонки перед перерисовкой
  listTodo.innerHTML = '';
  listDone.innerHTML = '';

  let tasks = loadTasks();

  // Фильтр по статусу
  if (filter && filter !== 'all') {
    tasks = tasks.filter(t => t.status === filter);
  }

  // Поиск по названию
  if (search && search.trim() !== '') {
    const q = search.toLowerCase();
    tasks = tasks.filter(t => t.name.toLowerCase().includes(q));
  }

  // Если задач нет — показываем заглушку
  if (tasks.length === 0) {
    listTodo.innerHTML = '<p style="color:var(--color-text-light);font-size:0.9rem;">Нет задач</p>';
    return;
  }

  // Раскладываем задачи по колонкам
  tasks.forEach(task => {
    const card = createTaskCard(task);
    if (task.status === 'done') {
      listDone.appendChild(card);
    } else {
      listTodo.appendChild(card);
    }
  });
}

// Создать HTML-элемент карточки задачи
function createTaskCard(task) {
  const card = document.createElement('div');
  card.className = `task-card task-card--${task.priority}`;
  card.dataset.id = task.id;

  card.innerHTML = `
    <div class="task-card__name">${escapeHtml(task.name)}</div>
    ${task.desc ? `<div class="task-card__desc">${escapeHtml(task.desc)}</div>` : ''}
    <div class="task-card__footer">
      <span class="badge badge--${task.priority}">${getPriorityLabel(task.priority)}</span>
      <div class="task-card__actions">
        <button class="icon-btn" onclick="openEditModal('${task.id}')" title="Редактировать">
          <i class="fa-solid fa-pen"></i>
        </button>
        <button class="icon-btn icon-btn--delete" onclick="openConfirmDelete('${task.id}')" title="Удалить">
          <i class="fa-solid fa-trash"></i>
        </button>
      </div>
    </div>
  `;

  return card;
}

// Показать или скрыть модальное окно
function openModal(id) {
  document.getElementById(id).classList.add('active');
  document.getElementById('overlay').classList.add('active');
}

function closeModal(id) {
  document.getElementById(id).classList.remove('active');
  document.getElementById('overlay').classList.remove('active');
}
