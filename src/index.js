import './styles.css';

const DEFAULT_STATE = {
  columns: [
    { id: 'todo', title: 'TODO', cards: [{ id: '1', content: 'Welcome to Trello!' }] },
    { id: 'in-progress', title: 'IN PROGRESS', cards: [] },
    { id: 'done', title: 'DONE', cards: [] },
  ],
};

function loadState() {
  const saved = localStorage.getItem('trello-state');
  return saved ? JSON.parse(saved) : DEFAULT_STATE;
}

function saveState(state) {
  localStorage.setItem('trello-state', JSON.stringify(state));
}

function renderBoard(state) {
  const app = document.getElementById('app');
  app.innerHTML = '';

  const board = document.createElement('div');
  board.className = 'board';

  state.columns.forEach(column => {
    const colEl = document.createElement('div');
    colEl.className = 'column';
    colEl.dataset.columnId = column.id;

    colEl.innerHTML = `
      <div class="column-header">${column.title}</div>
      <div class="cards" data-column-id="${column.id}"></div>
      <div class="add-card" data-column-id="${column.id}">+ Add another card</div>
    `;

    const cardsContainer = colEl.querySelector('.cards');
    column.cards.forEach(card => {
      const cardEl = createCardElement(card);
      cardsContainer.appendChild(cardEl);
    });

    board.appendChild(colEl);
  });

  app.appendChild(board);
  attachEventListeners(state);
}

function createCardElement(card) {
  const el = document.createElement('div');
  el.className = 'card';
  el.dataset.cardId = card.id;
  el.draggable = true;
  el.innerHTML = `
    ${card.content}
    <button class="delete-btn">&times;</button>
  `;
  return el;
}

let draggedCard = null;
let dropIndicator = null;

function attachEventListeners(state) {
  document.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const cardId = e.target.closest('.card').dataset.cardId;
      const columnId = e.target.closest('.column').dataset.columnId;
      deleteCard(state, columnId, cardId);
    });
  });

  document.querySelectorAll('.add-card').forEach(btn => {
    btn.addEventListener('click', () => {
      const columnId = btn.dataset.columnId;
      showAddForm(state, columnId, btn);
    });
  });

  document.querySelectorAll('.card').forEach(card => {
    card.addEventListener('dragstart', (e) => {
      draggedCard = card;
      e.dataTransfer.effectAllowed = 'move';
      card.style.opacity = '0.5';
      document.body.style.cursor = 'grabbing';
    });

    card.addEventListener('dragend', () => {
      draggedCard = null;
      document.querySelectorAll('.card').forEach(c => c.style.opacity = '1');
      document.body.style.cursor = 'default';
      if (dropIndicator) dropIndicator.remove();
    });
  });

  document.querySelectorAll('.cards').forEach(container => {
    container.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';

      if (!draggedCard) return;

      if (dropIndicator) dropIndicator.remove();

      dropIndicator = document.createElement('div');
      dropIndicator.className = 'drop-indicator';
      container.appendChild(dropIndicator);

      const rect = container.getBoundingClientRect();
      const mouseY = e.clientY;
      const containerTop = rect.top;
      const containerHeight = rect.height;
      const mid = containerTop + containerHeight / 2;

      if (mouseY < mid) {
        container.insertBefore(dropIndicator, container.firstChild);
      } else {
        container.appendChild(dropIndicator);
      }
    });

    container.addEventListener('drop', (e) => {
      e.preventDefault();
      if (!draggedCard || !dropIndicator) return;

      const fromColumnId = draggedCard.closest('.column').dataset.columnId;
      const toColumnId = container.dataset.columnId;
      const cardId = draggedCard.dataset.cardId;

      moveCard(state, fromColumnId, toColumnId, cardId);

      dropIndicator.remove();
      dropIndicator = null;
    });
  });
}

function deleteCard(state, columnId, cardId) {
  const column = state.columns.find(c => c.id === columnId);
  column.cards = column.cards.filter(c => c.id !== cardId);
  saveState(state);
  renderBoard(state);
}

function showAddForm(state, columnId, addButton) {
  const form = document.createElement('div');
  form.className = 'add-form';
  form.innerHTML = `
    <textarea placeholder="Enter a title for this card..."></textarea>
    <button type="submit">Add Card</button>
    <button type="button" class="cancel">Cancel</button>
  `;

  addButton.replaceWith(form);

  const textarea = form.querySelector('textarea');
  const submitBtn = form.querySelector('button[type="submit"]');
  const cancelBtn = form.querySelector('.cancel');

  submitBtn.addEventListener('click', () => {
    const content = textarea.value.trim();
    if (content) {
      const newCard = { id: Date.now().toString(), content };
      const column = state.columns.find(c => c.id === columnId);
      column.cards.push(newCard);
      saveState(state);
      renderBoard(state);
    }
  });

  cancelBtn.addEventListener('click', () => {
    form.replaceWith(addButton);
  });
}

function moveCard(state, fromColumnId, toColumnId, cardId) {
  if (fromColumnId === toColumnId) return;

  const fromColumn = state.columns.find(c => c.id === fromColumnId);
  const toColumn = state.columns.find(c => c.id === toColumnId);
  const cardIndex = fromColumn.cards.findIndex(c => c.id === cardId);
  const card = fromColumn.cards.splice(cardIndex, 1)[0];
  toColumn.cards.push(card);

  saveState(state);
  renderBoard(state);
}

const state = loadState();
renderBoard(state);