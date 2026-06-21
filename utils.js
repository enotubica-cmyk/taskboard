// =====================
// utils.js — вспомогательные функции
// =====================

// Генерация уникального ID для задачи
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

// Получение текстового названия приоритета
function getPriorityLabel(priority) {
  const labels = {
    high: 'Высокий',
    medium: 'Средний',
    low: 'Низкий'
  };
  return labels[priority] || priority;
}

// Экранирование HTML (защита от XSS при выводе текста)
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
