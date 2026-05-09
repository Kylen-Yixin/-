let tasks = [];

async function initTasks() {
  tasks = await window.pomodoroAPI.getTasks();
  renderTasks();

  dom.taskInput.addEventListener('keydown', async (e) => {
    if (e.key === 'Enter') {
      await addTask();
    }
  });

  dom.btnAddTask.addEventListener('click', async () => {
    await addTask();
  });
}

async function addTask() {
  const text = dom.taskInput.value.trim();
  if (!text) return;

  tasks = await window.pomodoroAPI.addTask(text);
  dom.taskInput.value = '';
  renderTasks();
}

async function toggleTask(id) {
  tasks = await window.pomodoroAPI.toggleTask(id);
  renderTasks();
}

async function deleteTask(id) {
  tasks = await window.pomodoroAPI.deleteTask(id);
  renderTasks();
}

function renderTasks() {
  dom.taskList.innerHTML = '';

  if (tasks.length === 0) {
    dom.taskList.innerHTML = '<div class="empty-tasks">暂无任务，添加一个开始专注吧</div>';
    dom.taskCount.textContent = '0';
    return;
  }

  const activeTasks = tasks.filter((t) => !t.completed);
  dom.taskCount.textContent = activeTasks.length;

  tasks.forEach((task) => {
    const li = document.createElement('li');
    li.className = 'task-item';

    const checkbox = document.createElement('button');
    checkbox.className = `task-checkbox ${task.completed ? 'checked' : ''}`;
    checkbox.addEventListener('click', () => toggleTask(task.id));

    const text = document.createElement('span');
    text.className = `task-text ${task.completed ? 'completed' : ''}`;
    text.textContent = task.text;

    const delBtn = document.createElement('button');
    delBtn.className = 'delete-btn';
    delBtn.textContent = '✕';
    delBtn.addEventListener('click', () => deleteTask(task.id));

    li.appendChild(checkbox);
    li.appendChild(text);
    li.appendChild(delBtn);
    dom.taskList.appendChild(li);
  });
}
