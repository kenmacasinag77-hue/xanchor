// ---------- State ----------
let todos = JSON.parse(localStorage.getItem('todos')) || [];
let currentFilter = 'all';

// ---------- Elements ----------
const form        = document.getElementById('todo-form');
const input       = document.getElementById('todo-input');
const list        = document.getElementById('todo-list');
const taskCount   = document.getElementById('task-count');
const clearBtn    = document.getElementById('clear-completed');
const filterBtns  = document.querySelectorAll('.filter-btn');

// ---------- Persistence ----------
function save() {
    localStorage.setItem('todos', JSON.stringify(todos));
}

// ---------- Render ----------
function render() {
    list.innerHTML = '';

    const filtered = todos.filter(todo => {
        if (currentFilter === 'active')    return !todo.completed;
        if (currentFilter === 'completed') return todo.completed;
        return true;
    });

    if (filtered.length === 0) {
        const empty = document.createElement('li');
        empty.className = 'empty-state';
        empty.textContent =
            currentFilter === 'completed' ? 'No completed tasks' :
            currentFilter === 'active'    ? 'No active tasks' :
                                            'No tasks yet. Add one above!';
        list.appendChild(empty);
    } else {
        filtered.forEach(todo => list.appendChild(createTaskElement(todo)));
    }

    // Update counter
    const remaining = todos.filter(t => !t.completed).length;
    taskCount.textContent = `${remaining} task${remaining !== 1 ? 's' : ''} left`;
}

// ---------- Build a task <li> ----------
function createTaskElement(todo) {
    const li = document.createElement('li');
    if (todo.completed) li.classList.add('completed');

    const span = document.createElement('span');
    span.className = 'task-text';
    span.textContent = todo.text;
    span.title = 'Click to toggle';

    // Toggle complete
    span.addEventListener('click', () => {
        todo.completed = !todo.completed;
        save();
        render();
    });

    // Actions
    const actions = document.createElement('div');
    actions.className = 'task-actions';

    const editBtn = document.createElement('button');
    editBtn.className = 'edit-btn';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const newText = prompt('Edit task:', todo.text);
        if (newText !== null && newText.trim() !== '') {
            todo.text = newText.trim();
            save();
            render();
        }
    });

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete-btn';
    deleteBtn.textContent = '✕';
    deleteBtn.title = 'Delete';
    deleteBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        todos = todos.filter(t => t.id !== todo.id);
        save();
        render();
    });

    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);
    li.appendChild(span);
    li.appendChild(actions);
    return li;
}

// ---------- Add task ----------
form.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;

    todos.push({
        id: crypto.randomUUID(),
        text,
        completed: false,
        createdAt: Date.now(),
    });
    input.value = '';
    input.focus();
    save();
    render();
});

// ---------- Filters ----------
filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.filter;
        render();
    });
});

// ---------- Clear completed ----------
clearBtn.addEventListener('click', () => {
    const count = todos.filter(t => t.completed).length;
    if (count === 0) return;
    if (!confirm(`Delete ${count} completed task${count !== 1 ? 's' : ''}?`)) return;

    todos = todos.filter(t => !t.completed);
    save();
    render();
});

// ---------- Init ----------
render();
