import {
  ArrowDownWideNarrow,
  ArrowUpDown,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  ClipboardList,
  Clock3,
  LayoutDashboard,
  ListTodo,
  Moon,
  Pencil,
  Plus,
  Search,
  Settings,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  BrowserRouter,
  Link,
  NavLink,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useProductivity } from "./hooks/useProductivity";
import {
  categories,
  priorities,
  statuses,
  type Task,
  type TaskCategory,
  type TaskDraft,
  type TaskPriority,
  type TaskStatus,
} from "./types/task";

const navigation = [
  { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/tasks", label: "My tasks", icon: ListTodo, end: false },
  { to: "/calendar", label: "Calendar", icon: CalendarDays, end: false },
  { to: "/settings", label: "Settings", icon: Settings, end: false },
];

const statusLabels: Record<TaskStatus, string> = {
  pending: "Pending",
  in_progress: "In progress",
  completed: "Completed",
};

const priorityLabels: Record<TaskPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

const categoryLabels: Record<TaskCategory, string> = {
  personal: "Personal",
  work: "Work",
  learning: "Learning",
  other: "Other",
};

type TaskFilter = "all" | TaskStatus | "overdue";
type SortOrder = "dueDate" | "newest" | "priority" | "title";

function isOverdue(task: Task, today: string): boolean {
  return task.status !== "completed" && Boolean(task.dueDate && task.dueDate < today);
}

function dateLabel(value: string): string {
  return new Date(`${value}T12:00:00`).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function AppFrame({
  children,
  theme,
  toggleTheme,
  search,
  setSearch,
  storageError,
  onCreate,
}: {
  children: React.ReactNode;
  theme: "light" | "dark";
  toggleTheme: () => void;
  search: string;
  setSearch: (value: string) => void;
  storageError: string | null;
  onCreate: () => void;
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const currentPage = navigation.find((item) =>
    item.end ? location.pathname === item.to : location.pathname.startsWith(item.to),
  );
  const pageTitle = currentPage?.label ?? "Overview";

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigate("/tasks");
  }

  return (
    <div className="app-shell" data-theme={theme}>
      <aside className="sidebar">
        <Link className="brand" to="/" aria-label="Smart Todo home">
          <span className="brand-symbol"><Check size={18} strokeWidth={3} /></span>
          <span>smart<span className="brand-accent">todo</span></span>
        </Link>
        <div className="sidebar-section-label">Workspace</div>
        <nav className="sidebar-nav" aria-label="Main navigation">
          {navigation.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              className={({ isActive }) => `nav-link${isActive ? " nav-link-active" : ""}`}
              end={end}
              key={to}
              to={to}
            >
              <Icon size={18} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <span className="sidebar-note-icon"><CheckCircle2 size={16} /></span>
            <span>Small steps, steady progress.</span>
          </div>
          <div className="sidebar-credit">Your personal space</div>
        </div>
      </aside>

      <div className="main-shell">
        <header className="topbar">
          <div className="mobile-brand">
            <Link className="brand" to="/">
              <span className="brand-symbol"><Check size={18} strokeWidth={3} /></span>
              <span>smart<span className="brand-accent">todo</span></span>
            </Link>
          </div>
          <div className="topbar-page">{pageTitle}</div>
          <div className="topbar-actions">
            <form className="global-search" role="search" onSubmit={submitSearch}>
              <Search size={16} aria-hidden="true" />
              <input
                aria-label="Search tasks"
                placeholder="Search tasks..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              <kbd>/</kbd>
            </form>
            <button
              className="icon-button theme-toggle"
              type="button"
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
              title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
              onClick={toggleTheme}
            >
              {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
            </button>
            <button className="button button-primary topbar-add" type="button" aria-label="New task" onClick={onCreate}>
              <Plus size={17} />
              <span>New task</span>
            </button>
          </div>
        </header>
        <main className="page-content">
          {storageError && <p className="storage-alert" role="alert">{storageError}</p>}
          {children}
        </main>
      </div>
    </div>
  );
}

function PageHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p className="page-description">{description}</p>}
      </div>
      {action}
    </div>
  );
}

function EmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="empty-state">
      <span className="empty-icon"><ClipboardList size={23} /></span>
      <h3>A little room to begin</h3>
      <p>Your tasks will live here. Add one small next step and build momentum from there.</p>
      <button className="button button-primary" type="button" onClick={onCreate}>
        <Plus size={16} /> Create your first task
      </button>
    </div>
  );
}

function TaskRow({
  task,
  today,
  onEdit,
  onStatus,
  onDelete,
  compact = false,
}: {
  task: Task;
  today: string;
  onEdit: (task: Task) => void;
  onStatus: (task: Task, status: TaskStatus) => void;
  onDelete: (task: Task) => void;
  compact?: boolean;
}) {
  const overdue = isOverdue(task, today);
  return (
    <article className={`task-row${compact ? " task-row-compact" : ""}${task.status === "completed" ? " task-row-done" : ""}`}>
      <button
        className={`task-check${task.status === "completed" ? " task-check-done" : ""}`}
        type="button"
        aria-label={task.status === "completed" ? `Mark ${task.title} pending` : `Mark ${task.title} complete`}
        title={task.status === "completed" ? "Mark as pending" : "Mark as completed"}
        onClick={() => onStatus(task, task.status === "completed" ? "pending" : "completed")}
      >
        {task.status === "completed" ? <Check size={14} /> : <Circle size={19} />}
      </button>
      <button className="task-main" type="button" onClick={() => onEdit(task)}>
        <span className="task-title">{task.title}</span>
        {!compact && task.description && <span className="task-description">{task.description}</span>}
      </button>
      <span className={`category-pill category-${task.category}`}>{categoryLabels[task.category]}</span>
      <span className={`priority-label priority-${task.priority}`}>
        <span className="priority-dot" />{priorityLabels[task.priority]}
      </span>
      {task.dueDate ? (
        <span className={`task-due${overdue ? " task-due-overdue" : ""}`}>
          <CalendarDays size={14} />{overdue ? "Overdue" : dateLabel(task.dueDate)}
        </span>
      ) : <span className="task-due task-no-date">No due date</span>}
      <label className="status-select-label">
        <span className="sr-only">Status for {task.title}</span>
        <select
          className={`status-select status-${task.status}`}
          value={task.status}
          aria-label={`Status for ${task.title}`}
          onChange={(event) => onStatus(task, event.target.value as TaskStatus)}
        >
          {statuses.map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}
        </select>
      </label>
      {!compact && (
        <div className="task-actions">
          <button className="icon-button small-icon-button" type="button" onClick={() => onEdit(task)} aria-label={`Edit ${task.title}`} title="Edit task">
            <Pencil size={15} />
          </button>
          <button className="icon-button small-icon-button delete-icon" type="button" onClick={() => onDelete(task)} aria-label={`Delete ${task.title}`} title="Delete task">
            <Trash2 size={15} />
          </button>
        </div>
      )}
    </article>
  );
}

function DashboardPage({
  tasks,
  today,
  onCreate,
  onEdit,
  onStatus,
  onDelete,
}: {
  tasks: Task[];
  today: string;
  onCreate: () => void;
  onEdit: (task: Task) => void;
  onStatus: (task: Task, status: TaskStatus) => void;
  onDelete: (task: Task) => void;
}) {
  const completed = tasks.filter((task) => task.status === "completed").length;
  const pending = tasks.filter((task) => task.status === "pending").length;
  const inProgress = tasks.filter((task) => task.status === "in_progress").length;
  const overdue = tasks.filter((task) => isOverdue(task, today)).length;
  const completion = tasks.length ? Math.round((completed / tasks.length) * 100) : 0;
  const upcoming = tasks
    .filter((task) => task.status !== "completed" && task.dueDate && task.dueDate >= today)
    .sort((a, b) => (a.dueDate ?? "").localeCompare(b.dueDate ?? ""))
    .slice(0, 4);
  const recent = [...tasks].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);

  return (
    <div className="page-stack">
      <PageHeading
        eyebrow="Your personal workspace"
        title="Make today count."
        description="A clear view of what matters, one step at a time."
        action={<button className="button button-primary heading-action" type="button" onClick={onCreate}><Plus size={17} /> Add a task</button>}
      />
      <section className="stats-grid" aria-label="Task overview">
        <StatCard label="Total tasks" value={tasks.length} icon={<ListTodo size={18} />} tone="violet" />
        <StatCard label="Pending" value={pending} icon={<Clock3 size={18} />} tone="amber" />
        <StatCard label="In progress" value={inProgress} icon={<ArrowDownWideNarrow size={18} />} tone="blue" />
        <StatCard label="Completed" value={completed} icon={<CheckCircle2 size={18} />} tone="green" />
        <StatCard label="Overdue" value={overdue} icon={<CalendarDays size={18} />} tone="rose" />
      </section>

      {tasks.length === 0 && (
        <section className="panel dashboard-empty-panel"><EmptyState onCreate={onCreate} /></section>
      )}
      <section className="overview-grid">
        <div className="panel completion-panel">
          <div className="panel-heading">
            <div><h2>Your progress</h2><p>A little progress adds up.</p></div>
            <span className="progress-value">{completion}<small>%</small></span>
          </div>
          <div className="progress-track" role="progressbar" aria-valuenow={completion} aria-valuemin={0} aria-valuemax={100} aria-label="Task completion">
            <span style={{ width: `${completion}%` }} />
          </div>
          <div className="progress-caption"><span>{completed} of {tasks.length} tasks complete</span><span>{tasks.length - completed} left to go</span></div>
          <div className="completion-divider" />
          <div className="completion-foot"><span>Keep going at your own pace.</span><CheckCircle2 size={17} /></div>
        </div>
        <div className="panel upcoming-panel">
          <div className="panel-heading">
            <div><h2>Coming up</h2><p>Your next deadlines</p></div>
            <Link className="text-link" to="/calendar">Open calendar <ChevronRight size={14} /></Link>
          </div>
          {upcoming.length ? <div className="upcoming-list">
            {upcoming.map((task) => (
              <button className="upcoming-item" key={task.id} type="button" onClick={() => onEdit(task)}>
                <span className="upcoming-date"><strong>{new Date(`${task.dueDate}T12:00:00`).getDate()}</strong><small>{new Date(`${task.dueDate}T12:00:00`).toLocaleDateString(undefined, { month: "short" })}</small></span>
                <span className="upcoming-copy"><strong>{task.title}</strong><small>{task.dueDate === today ? "Due today" : `Due ${dateLabel(task.dueDate!)}`}</small></span>
                <span className={`priority-dot priority-dot-${task.priority}`} />
              </button>
            ))}
          </div> : <div className="subtle-empty"><CalendarDays size={19} /><span>No upcoming deadlines. Add a due date to keep a task on your radar.</span></div>}
        </div>
      </section>
      {tasks.length > 0 && (
        <section className="panel recent-panel">
          <div className="panel-heading">
            <div><h2>Recently added</h2><p>Your latest tasks at a glance</p></div>
            <Link className="text-link" to="/tasks">View all tasks <ChevronRight size={14} /></Link>
          </div>
          <div className="task-list">
            {recent.map((task) => <TaskRow key={task.id} task={task} today={today} onEdit={onEdit} onStatus={onStatus} onDelete={onDelete} compact />)}
          </div>
        </section>
      )}
    </div>
  );
}

function StatCard({ label, value, icon, tone }: { label: string; value: number; icon: React.ReactNode; tone: string }) {
  return <article className="stat-card"><span className={`stat-icon stat-${tone}`}>{icon}</span><div><span className="stat-label">{label}</span><strong className="stat-value">{value}</strong></div></article>;
}

function TasksPage({
  tasks,
  today,
  search,
  setSearch,
  onCreate,
  onEdit,
  onStatus,
  onDelete,
}: {
  tasks: Task[];
  today: string;
  search: string;
  setSearch: (value: string) => void;
  onCreate: () => void;
  onEdit: (task: Task) => void;
  onStatus: (task: Task, status: TaskStatus) => void;
  onDelete: (task: Task) => void;
}) {
  const [filter, setFilter] = useState<TaskFilter>("all");
  const [category, setCategory] = useState("all");
  const [priority, setPriority] = useState("all");
  const [sort, setSort] = useState<SortOrder>("dueDate");
  const overdueCount = tasks.filter((task) => isOverdue(task, today)).length;
  const tabs: { value: TaskFilter; label: string; count: number }[] = [
    { value: "all", label: "All tasks", count: tasks.length },
    { value: "pending", label: "Pending", count: tasks.filter((task) => task.status === "pending").length },
    { value: "in_progress", label: "In progress", count: tasks.filter((task) => task.status === "in_progress").length },
    { value: "completed", label: "Completed", count: tasks.filter((task) => task.status === "completed").length },
    { value: "overdue", label: "Overdue", count: overdueCount },
  ];
  const visibleTasks = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    const result = tasks.filter((task) => {
      const matchesSearch = !query || `${task.title} ${task.description} ${categoryLabels[task.category]}`.toLocaleLowerCase().includes(query);
      const matchesFilter = filter === "all" || (filter === "overdue" ? isOverdue(task, today) : task.status === filter);
      return matchesSearch && matchesFilter && (category === "all" || task.category === category) && (priority === "all" || task.priority === priority);
    });
    const priorityRank: Record<TaskPriority, number> = { high: 0, medium: 1, low: 2 };
    return result.sort((a, b) => {
      if (sort === "newest") return b.createdAt.localeCompare(a.createdAt);
      if (sort === "priority") return priorityRank[a.priority] - priorityRank[b.priority];
      if (sort === "title") return a.title.localeCompare(b.title);
      if (!a.dueDate) return b.dueDate ? 1 : 0;
      if (!b.dueDate) return -1;
      return a.dueDate.localeCompare(b.dueDate);
    });
  }, [tasks, search, filter, today, category, priority, sort]);

  return (
    <div className="page-stack">
      <PageHeading eyebrow="Stay on top of it" title="My tasks" description="Capture, organize, and move work forward." action={<button className="button button-primary heading-action" type="button" onClick={onCreate}><Plus size={17} /> New task</button>} />
      <section className="panel tasks-panel">
        <div className="task-tabs" role="tablist" aria-label="Filter tasks by status">
          {tabs.map((tab) => <button className={`task-tab${filter === tab.value ? " task-tab-active" : ""}`} type="button" key={tab.value} role="tab" aria-selected={filter === tab.value} onClick={() => setFilter(tab.value)}>{tab.label}<span>{tab.count}</span></button>)}
        </div>
        <div className="filter-toolbar">
          <label className="filter-search">
            <Search size={16} />
            <span className="sr-only">Search task titles and descriptions</span>
            <input placeholder="Find a task..." value={search} onChange={(event) => setSearch(event.target.value)} />
            {search && <button type="button" aria-label="Clear search" onClick={() => setSearch("")}><X size={14} /></button>}
          </label>
          <label className="filter-select"><span className="sr-only">Filter by category</span><select value={category} onChange={(event) => setCategory(event.target.value)}><option value="all">All categories</option>{categories.map((item) => <option value={item} key={item}>{categoryLabels[item]}</option>)}</select></label>
          <label className="filter-select"><span className="sr-only">Filter by priority</span><select value={priority} onChange={(event) => setPriority(event.target.value)}><option value="all">All priorities</option>{priorities.map((item) => <option value={item} key={item}>{priorityLabels[item]} priority</option>)}</select></label>
          <label className="filter-select sort-select"><ArrowUpDown size={14} /><span className="sr-only">Sort tasks</span><select value={sort} onChange={(event) => setSort(event.target.value as SortOrder)}><option value="dueDate">Due date</option><option value="newest">Recently added</option><option value="priority">Priority</option><option value="title">Title A-Z</option></select></label>
        </div>
        {tasks.length === 0 ? <EmptyState onCreate={onCreate} /> : visibleTasks.length === 0 ? <div className="filter-empty"><Search size={20} /><strong>No matching tasks</strong><span>Try adjusting your search or filters.</span><button className="text-link" type="button" onClick={() => { setSearch(""); setCategory("all"); setPriority("all"); setFilter("all"); }}>Clear all filters</button></div> : <div className="task-list">{visibleTasks.map((task) => <TaskRow key={task.id} task={task} today={today} onEdit={onEdit} onStatus={onStatus} onDelete={onDelete} />)}</div>}
        {visibleTasks.length > 0 && <div className="list-footer">Showing {visibleTasks.length} of {tasks.length} tasks</div>}
      </section>
    </div>
  );
}

function CalendarPage({
  tasks,
  today,
  onEdit,
}: {
  tasks: Task[];
  today: string;
  onEdit: (task: Task) => void;
}) {
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState(today);
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const firstDay = new Date(year, monthIndex, 1);
  const startOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cellCount = Math.ceil((startOffset + daysInMonth) / 7) * 7;
  const cells = Array.from({ length: cellCount }, (_, index) => {
    const date = new Date(year, monthIndex, index - startOffset + 1);
    return { date, key: localDateKey(date), currentMonth: date.getMonth() === monthIndex };
  });
  const monthTasks = tasks.filter((task) => task.dueDate?.slice(0, 7) === `${year}-${String(monthIndex + 1).padStart(2, "0")}`);
  const selectedTasks = tasks.filter((task) => task.dueDate === selectedDate);
  const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  function changeMonth(offset: number) {
    const next = new Date(year, monthIndex + offset, 1);
    setMonth(next);
    setSelectedDate(localDateKey(next));
  }

  return (
    <div className="page-stack">
      <PageHeading eyebrow="Plan with perspective" title="Calendar" description="See your deadlines in the context of your month." />
      <section className="panel calendar-panel">
        <div className="calendar-toolbar">
          <div className="calendar-month"><h2>{month.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</h2><span>{monthTasks.length} {monthTasks.length === 1 ? "task" : "tasks"} this month</span></div>
          <div className="calendar-nav">
            <button className="button button-subtle" type="button" onClick={() => { const now = new Date(); setMonth(new Date(now.getFullYear(), now.getMonth(), 1)); setSelectedDate(today); }}>Today</button>
            <button className="icon-button" type="button" aria-label="Previous month" onClick={() => changeMonth(-1)}><ChevronLeft size={18} /></button>
            <button className="icon-button" type="button" aria-label="Next month" onClick={() => changeMonth(1)}><ChevronRight size={18} /></button>
          </div>
        </div>
        <div className="calendar-grid" role="grid" aria-label={month.toLocaleDateString(undefined, { month: "long", year: "numeric" })}>
          {weekdays.map((day) => <div className="calendar-weekday" role="columnheader" key={day}>{day}</div>)}
          {cells.map((cell) => {
            const dayTasks = monthTasks.filter((task) => task.dueDate === cell.key);
            return <button className={`calendar-day${cell.currentMonth ? "" : " calendar-day-muted"}${cell.key === today ? " calendar-day-today" : ""}${cell.key === selectedDate ? " calendar-day-selected" : ""}`} type="button" role="gridcell" key={cell.key} aria-label={`${cell.date.toLocaleDateString()}, ${dayTasks.length} tasks`} aria-pressed={cell.key === selectedDate} onClick={() => setSelectedDate(cell.key)}>
              <span className="day-number">{cell.date.getDate()}</span>
              {dayTasks.slice(0, 2).map((task) => <span className={`calendar-task-chip chip-${task.priority}`} key={task.id} title={task.title}>{task.title}</span>)}
              {dayTasks.length > 2 && <span className="calendar-more">+{dayTasks.length - 2} more</span>}
              {dayTasks.length > 0 && <span className="mobile-day-dot" />}
            </button>;
          })}
        </div>
      </section>
      <section className="panel selected-day-panel">
        <div className="panel-heading"><div><h2>{selectedDate === today ? "Today" : dateLabel(selectedDate)}</h2><p>{selectedTasks.length ? `${selectedTasks.length} ${selectedTasks.length === 1 ? "task" : "tasks"} scheduled` : "A little breathing room."}</p></div></div>
        {selectedTasks.length ? <div className="task-list">{selectedTasks.map((task) => <button className="calendar-agenda-item" key={task.id} type="button" onClick={() => onEdit(task)}><span className={`agenda-indicator agenda-${task.priority}`} /><span><strong>{task.title}</strong><small>{categoryLabels[task.category]} · {statusLabels[task.status]}</small></span><ChevronRight size={16} /></button>)}</div> : <p className="agenda-empty">Nothing due on this day.</p>}
      </section>
    </div>
  );
}

function localDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function SettingsPage({
  theme,
  setTheme,
  tasksCount,
  clearTasks,
}: {
  theme: "light" | "dark";
  setTheme: (theme: "light" | "dark") => void;
  tasksCount: number;
  clearTasks: () => void;
}) {
  function confirmClear() {
    if (window.confirm(`Permanently delete all ${tasksCount} locally stored tasks? This cannot be undone.`)) clearTasks();
  }

  return (
    <div className="page-stack settings-stack">
      <PageHeading eyebrow="Make it yours" title="Settings" description="A few simple preferences for your workspace." />
      <section className="panel settings-panel">
        <div className="settings-section-heading"><span className="settings-icon"><Sun size={18} /></span><div><h2>Appearance</h2><p>Choose the look that feels right for you.</p></div></div>
        <div className="theme-options">
          <button className={`theme-option${theme === "light" ? " theme-option-selected" : ""}`} type="button" aria-pressed={theme === "light"} onClick={() => setTheme("light")}><span className="theme-preview preview-light"><span /><i /><i /><i /></span><span className="theme-option-copy"><strong>Light</strong><small>Bright and focused</small></span>{theme === "light" && <CheckCircle2 size={18} />}</button>
          <button className={`theme-option${theme === "dark" ? " theme-option-selected" : ""}`} type="button" aria-pressed={theme === "dark"} onClick={() => setTheme("dark")}><span className="theme-preview preview-dark"><span /><i /><i /><i /></span><span className="theme-option-copy"><strong>Dark</strong><small>Easy on the eyes</small></span>{theme === "dark" && <CheckCircle2 size={18} />}</button>
        </div>
      </section>
      <section className="panel settings-panel">
        <div className="settings-section-heading"><span className="settings-icon"><Trash2 size={18} /></span><div><h2>Local data</h2><p>Your tasks are saved in this browser only.</p></div></div>
        <div className="data-row"><div><strong>{tasksCount} {tasksCount === 1 ? "task" : "tasks"} stored locally</strong><span>Clearing removes all tasks from this browser. This cannot be undone.</span></div><button className="button button-danger" type="button" onClick={confirmClear} disabled={tasksCount === 0}>Clear all tasks</button></div>
      </section>
      <p className="settings-footnote">Smart Todo keeps your personal data on this device. Nothing is sent to a server.</p>
    </div>
  );
}

function TaskEditor({
  task,
  theme,
  onClose,
  onSave,
}: {
  task: Task | null;
  theme: "light" | "dark";
  onClose: () => void;
  onSave: (draft: TaskDraft) => void;
}) {
  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [category, setCategory] = useState<TaskCategory>(task?.category ?? "personal");
  const [priority, setPriority] = useState<TaskPriority>(task?.priority ?? "medium");
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? "pending");
  const [dueDate, setDueDate] = useState(task?.dueDate ?? "");
  const [error, setError] = useState("");

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) {
      setError("Please enter a task title.");
      return;
    }
    onSave({ title: title.trim(), description: description.trim(), category, priority, status, dueDate: dueDate || null });
  }

  return (
    <div className="app-shell modal-backdrop" data-theme={theme} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="task-dialog" role="dialog" aria-modal="true" aria-labelledby="task-dialog-title">
        <div className="dialog-heading"><div><span className="dialog-icon"><ListTodo size={18} /></span><div><h2 id="task-dialog-title">{task ? "Edit task" : "Create a task"}</h2><p>{task ? "Make changes to your task." : "Give your next step a place to land."}</p></div></div><button className="icon-button" type="button" aria-label="Close dialog" onClick={onClose}><X size={18} /></button></div>
        <form className="task-form" onSubmit={submit}>
          <label className="form-field form-field-wide"><span>Title <b>*</b></span><input autoFocus maxLength={160} placeholder="What needs to get done?" value={title} onChange={(event) => { setTitle(event.target.value); setError(""); }} required /><small>A short, clear title works best.</small></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <label className="form-field form-field-wide"><span>Description <small>(optional)</small></span><textarea maxLength={5000} rows={3} placeholder="Add a few helpful details..." value={description} onChange={(event) => setDescription(event.target.value)} /></label>
          <div className="form-row">
            <label className="form-field"><span>Category</span><select value={category} onChange={(event) => setCategory(event.target.value as TaskCategory)}>{categories.map((item) => <option value={item} key={item}>{categoryLabels[item]}</option>)}</select></label>
            <label className="form-field"><span>Priority</span><select value={priority} onChange={(event) => setPriority(event.target.value as TaskPriority)}>{priorities.map((item) => <option value={item} key={item}>{priorityLabels[item]}</option>)}</select></label>
          </div>
          <div className="form-row">
            <label className="form-field"><span>Status</span><select value={status} onChange={(event) => setStatus(event.target.value as TaskStatus)}>{statuses.map((item) => <option value={item} key={item}>{statusLabels[item]}</option>)}</select></label>
            <label className="form-field"><span>Due date <small>(optional)</small></span><input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} /></label>
          </div>
          <div className="dialog-footer"><button className="button button-subtle" type="button" onClick={onClose}>Cancel</button><button className="button button-primary" type="submit">{task ? "Save changes" : <><Plus size={16} /> Create task</>}</button></div>
        </form>
      </section>
    </div>
  );
}

function ProductivityApp() {
  const { tasks, theme, setTheme, toggleTheme, createTask, updateTask, deleteTask, clearTasks, storageError } = useProductivity();
  const [editingTask, setEditingTask] = useState<Task | null | undefined>(undefined);
  const [search, setSearch] = useState("");
  const today = localDateKey(new Date());

  function openCreate() {
    setEditingTask(null);
  }

  function saveTask(draft: TaskDraft) {
    if (editingTask) updateTask(editingTask.id, draft);
    else createTask(draft);
    setEditingTask(undefined);
  }

  function handleDelete(task: Task) {
    if (window.confirm(`Delete "${task.title}"? This cannot be undone.`)) deleteTask(task.id);
  }

  function handleStatus(task: Task, status: TaskStatus) {
    updateTask(task.id, { ...task, status });
  }

  return (
    <>
      <AppFrame theme={theme} toggleTheme={toggleTheme} search={search} setSearch={setSearch} storageError={storageError} onCreate={openCreate}>
        <Routes>
          <Route path="/" element={<DashboardPage tasks={tasks} today={today} onCreate={openCreate} onEdit={setEditingTask} onStatus={handleStatus} onDelete={handleDelete} />} />
          <Route path="/tasks" element={<TasksPage tasks={tasks} today={today} search={search} setSearch={setSearch} onCreate={openCreate} onEdit={setEditingTask} onStatus={handleStatus} onDelete={handleDelete} />} />
          <Route path="/calendar" element={<CalendarPage tasks={tasks} today={today} onEdit={setEditingTask} />} />
          <Route path="/settings" element={<SettingsPage theme={theme} setTheme={setTheme} tasksCount={tasks.length} clearTasks={clearTasks} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppFrame>
      {editingTask !== undefined && <TaskEditor key={editingTask?.id ?? "new-task"} task={editingTask} theme={theme} onClose={() => setEditingTask(undefined)} onSave={saveTask} />}
      <span className="sr-only" aria-live="polite">{tasks.length} tasks saved locally</span>
    </>
  );
}

export default function App() {
  return <BrowserRouter><ProductivityApp /></BrowserRouter>;
}
