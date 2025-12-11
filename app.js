// app.js — вся логика на Vanilla JS
// Комментарии: здесь ассистент реализует:
// - данные (примерные события)
// - отрисовку карточек
// - фильтры: поиск, категория, дата
// - добавление мероприятия локально (localStorage)
// - модальное окно
// Пользователь: может открыть index.html и проверять поведение, добавлять свои данные.

const SAMPLE_EVENTS = [
  {
    id: 'e1',
    img: 'img/1.jpg',
    title: 'Ночной концерт: Электро-сеты 1',
    category: 'Концерт',
    date: '2025-12-20',
    place: 'Клуб «Ритм»',
    desc: 'Диджеи из города и соседних регионов. Графика и свет.'
  },
  {
    id: 'e2',
    img: 'img/2.jpg',
    title: 'Выставка: Современное искусство',
    category: 'Выставка',
    date: '2025-12-05',
    place: 'Городская галерея',
    desc: 'Работы молодых авторов, перформансы по выходным.'
  },
  {
    id: 'e3',
    title: 'Пьеса: Семейная история',
    category: 'Театр',
    date: '2025-11-30',
    place: 'Театр драмы',
    desc: 'Мелодрама в двух актах; премьера сезона.'
  },
  {
    id: 'e4',
    title: 'Детский киносеанс: Фантазеры',
    category: 'Детям',
    date: '2025-12-12',
    place: 'Кинотеатр «Синема»',
    desc: 'Показ с анимацией и мастер-классом после сеанса.'
  },
  {
    id: 'e5',
    title: 'Открытый урок по йоге в парке',
    category: 'Кино',
    date: '2025-12-08',
    place: 'Парк им. Ленина',
    desc: 'Урок на свежем воздухе, вход свободный.'
  }
];

// --- Утилиты для localStorage ---
const STORAGE_KEY = 'afisha_events_v1';

function loadEvents(){
  const raw = localStorage.getItem(STORAGE_KEY);
  if(raw){ try { return JSON.parse(raw); } catch(e){ console.warn('Ошибка парсинга localStorage, сброс.'); localStorage.removeItem(STORAGE_KEY); } }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(SAMPLE_EVENTS));
  return SAMPLE_EVENTS.slice();
}

function saveEvents(events){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
}

// --- Состояние приложения ---
let events = loadEvents();
let filters = { q: '', category: '', date: '' };

// --- Селекторы DOM ---
const eventsList = document.getElementById('eventsList');
const searchInput = document.getElementById('searchInput');
const categorySelect = document.getElementById('categorySelect');
const dateInput = document.getElementById('dateInput');
const addBtn = document.getElementById('addBtn');
const addForm = document.getElementById('addForm');
const modal = document.getElementById('modal');
const modalBody = document.getElementById('modalBody');
const modalClose = document.getElementById('modalClose');
const resetBtn = document.getElementById('resetBtn');

// --- Инициализация категорий в селекте ---
function populateCategories(){
  const cats = Array.from(new Set(events.map(e=>e.category))).sort();
  categorySelect.innerHTML = '<option value="">Все категории</option>' + cats.map(c=>`<option value="${c}">${c}</option>`).join('');
}
populateCategories();

// --- Рендер карточек ---
function renderList(){
  const filtered = events.filter(e=>{
    // фильтр по поиску
    const q = filters.q.trim().toLowerCase();
    if(q){
      const hay = (e.title + ' ' + e.img + ' ' + e.desc + ' ' + e.place + ' ' + e.category).toLowerCase();
      if(!hay.includes(q)) return false;
    }
    if(filters.category && e.category !== filters.category) return false;
    if(filters.date && e.date !== filters.date) return false;
    return true;
  }).sort((a,b)=> a.date.localeCompare(b.date));

  if(filtered.length === 0){
    eventsList.innerHTML = '<p class="muted">Мероприятия не найдены. Попробуйте очистить фильтры.</p>';
    return;
  }

  eventsList.innerHTML = filtered.map(e=>`
    <article class="card" data-id="${e.id}">
      ${
      e.img 
      ? `<img src="${e.img}" class="event-photo" alt="${escapeHtml(e.title)}"
           >`
      : `<div class="thumb" aria-hidden="true">${e.category[0] || 'E'}</div>`
    }
        <div class="info">
        <h3>${escapeHtml(e.title)}</h3>
        <div class="meta">${formatDate(e.date)} — ${escapeHtml(e.place)}</div>
        <div class="muted">${escapeHtml(e.category)}</div>
      </div>
      <div class="actions">
        <button class="button" data-action="view" data-id="${e.id}">Подробнее</button>
        <button class="button" data-action="remove" data-id="${e.id}">Удалить</button>
      </div>
    </article>
  `).join('');

  // делегирование событий кнопок
  eventsList.querySelectorAll('button').forEach(btn=>{
    btn.onclick = (ev)=>{
      const action = btn.getAttribute('data-action');
      const id = btn.getAttribute('data-id');
      if(action==='view') showModal(id);
      if(action==='remove') removeEvent(id);
    };
  });
}

// --- Вспомогательные функции ---
function formatDate(d){
  try{
    const dt = new Date(d + 'T00:00:00');
    return dt.toLocaleDateString('ru-RU', {day:'2-digit',month:'short',year:'numeric'});
  }catch(e){ return d; }
}
function escapeHtml(s){
  return String(s).replace(/[&<>"']/g, (m)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[m]);
}

// --- Модальное окно ---
function showModal(id){
  const e = events.find(x=>x.id===id);
  if(!e) return;
  modalBody.innerHTML = `
    <h2>${escapeHtml(e.title)}</h2>
    <p class="meta">${formatDate(e.date)} — ${escapeHtml(e.place)} — ${escapeHtml(e.category)}</p>
    <p>${escapeHtml(e.desc)}</p>
  `;
  modal.classList.add('show');
  modal.setAttribute('aria-hidden','false');
}
modalClose.onclick = ()=> closeModal();
modal.onclick = (ev)=> { if(ev.target===modal) closeModal(); };
function closeModal(){
  modal.classList.remove('show');
  modal.setAttribute('aria-hidden','true');
}

// --- Удаление события ---
function removeEvent(id){
  if(!confirm('Удалить это мероприятие?')) return;
  events = events.filter(e=>e.id!==id);
  saveEvents(events);
  populateCategories();
  renderList();
}

// --- Фильтры, поиск ---
searchInput.oninput = (e)=>{ filters.q = e.target.value; renderList(); };
categorySelect.onchange = (e)=>{ filters.category = e.target.value; renderList(); };
dateInput.onchange = (e)=>{ filters.date = e.target.value; renderList(); };
resetBtn.onclick = (e)=>{ e.preventDefault(); filters={q:'',category:'',date:''}; searchInput.value=''; categorySelect.value=''; dateInput.value=''; renderList(); };

// --- Добавление нового мероприятия ---
addBtn.onclick = ()=>{
  const title = document.getElementById('titleInput').value.trim();
  const place = document.getElementById('placeInput').value.trim();
  const date = document.getElementById('dateAddInput').value;
  const category = document.getElementById('categoryAdd').value;
  const desc = document.getElementById('descInput').value.trim();
  if(!title || !place || !date){ alert('Заполните название, место и дату'); return; }
  const id = 'e' + Date.now();
  const item = { id, title, place, date, category, desc };
  events.push(item);
  saveEvents(events);
  populateCategories();
  renderList();
  addForm.reset();
};

// --- Инициализация приложения ---
(function init(){
  populateCategories();
  renderList();
})();

// --- Дополнительные комментарии ассистента ---
// 1) Веб-проект — полностью статический: HTML + CSS + Vanilla JS.
// 2) Для реального проекта на сервере понадобятся: база данных, бекенд, пользовательские аккаунты, загрузка изображений, API.
// 3) Пользователь (вы) может:
//    - изменить SAMPLE_EVENTS на свои события или добавить загрузку JSON,
//    - подключить внешний календарь или экспорт в .ics,
//    - стилизовать карточки и добавить изображения.
// 4) Если нужно, ассистент может расширить функционал (импорт/экспорт, категории, сортировки), но в рамках текущего запроса реализовано базовое рабочее приложение.
ы