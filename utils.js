function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function getPriorityLabel(priority) {
  const labels = {
    high: 'Высокий',
    medium: 'Средний',
    low: 'Низкий'
  };
  return labels[priority] || priority;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
