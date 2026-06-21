function renderTasks(search, filter) {
  const listTodo = document.getElementById('list-todo');
  const listDone = document.getElementById('list-done');

  listTodo.innerHTML = '';
  listDone.innerHTML = '';

  let tasks = loadTasks();

  if (filter && filter !== 'all') {
    tasks = tasks.filter(t => t.status === filter);
  }

  if (search && search.trim() !== '') {
    const q = search.toLowerCase();
    tasks = tasks.filter(t => t.name.toLowerCase().includes(q));
  }

  if (tasks.length === 0) {
    listTodo.innerHTML = '<p style="color:var(--color-text-light);font-size:0.9rem;">Нет задач</p>';
    return;
  }

  tasks.forEach(task => {
    const card = createTaskCard(task);
    if (task.status === 'done') {
      listDone.appendChild(card);
    } else {
      listTodo.appendChild(card);
    }
  });
}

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

function openModal(id) {
  document.getElementById(id).classList.add('active');
  document.getElementById('overlay').classList.add('active');
}

function closeModal(id) {
  document.getElementById(id).classList.remove('active');
  document.getElementById('overlay').classList.remove('active');
}
