"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { useRouter } from "next/navigation";

type Priority = "High" | "Medium" | "Low";
type Page = "Overview" | "My Tasks" | "My Lists" | "Settings";
type Filter = "All" | "Open" | "Completed";

type Task = {
  id: string;
  title: string;
  category: string;
  priority: Priority;
  completed: boolean;
  listId: string;
};

type TaskList = {
  id: string;
  name: string;
};

type Preferences = {
  displayName: string;
  defaultPriority: Priority;
  compactMode: boolean;
  showCompleted: boolean;
};

const initialPreferences: Preferences = {
  displayName: "User",
  defaultPriority: "Medium",
  compactMode: false,
  showCompleted: true,
};

function isPriority(value: unknown): value is Priority {
  return value === "High" || value === "Medium" || value === "Low";
}

export default function Home() {
  const supabase = createClient();
  const router = useRouter();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [lists, setLists] = useState<TaskList[]>([]);
  const [preferences, setPreferences] =
    useState<Preferences>(initialPreferences);

  const [activePage, setActivePage] = useState<Page>("Overview");
  const [menuOpen, setMenuOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const [newTask, setNewTask] = useState("");
  const [category, setCategory] = useState("Personal");
  const [priority, setPriority] = useState<Priority>("Medium");
  const [selectedListId, setSelectedListId] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editCategory, setEditCategory] = useState("Personal");
  const [editPriority, setEditPriority] = useState<Priority>("Medium");
  const [editListId, setEditListId] = useState("");

  const [filter, setFilter] = useState<Filter>("All");
  const [search, setSearch] = useState("");
  const [viewingListId, setViewingListId] = useState("");

  const [newListName, setNewListName] = useState("");
  const [editingListId, setEditingListId] = useState<string | null>(null);
  const [editListName, setEditListName] = useState("");

  // Load the signed-in user's profile, lists and tasks from Supabase.
  useEffect(() => {
    let cancelled = false;

    async function loadDashboard() {
      setErrorMessage("");

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        router.replace("/login");
        return;
      }

      const [profileResult, listResult, taskResult] = await Promise.all([
        supabase
          .from("profiles")
          .select("display_name")
          .eq("id", user.id)
          .maybeSingle(),
        supabase
          .from("task_lists")
          .select("id, name")
          .eq("user_id", user.id)
          .order("created_at", { ascending: true }),
        supabase
          .from("tasks")
          .select("id, title, category, priority, is_completed, list_id")
          .eq("user_id", user.id)
          .order("created_at", { ascending: true }),
      ]);

      if (cancelled) return;

      if (profileResult.error || listResult.error || taskResult.error) {
        console.error(
          "Dashboard loading error:",
          profileResult.error || listResult.error || taskResult.error
        );
        setErrorMessage(
          "We could not load your information from the database. Please refresh the page."
        );
        setLoaded(true);
        return;
      }

      let userLists: TaskList[] = (listResult.data ?? []).map((item) => ({
        id: item.id,
        name: item.name,
      }));

      // Safety fallback: create a default list if the account has none.
      if (userLists.length === 0) {
        const { data: createdList, error: createListError } = await supabase
          .from("task_lists")
          .insert({ user_id: user.id, name: "My Tasks" })
          .select("id, name")
          .single();

        if (createListError || !createdList) {
          console.error("Default list creation error:", createListError);
          setErrorMessage("Your default task list could not be created.");
          setLoaded(true);
          return;
        }

        userLists = [{ id: createdList.id, name: createdList.name }];
      }

      const userTasks: Task[] = (taskResult.data ?? []).map((item) => ({
        id: item.id,
        title: item.title,
        category: item.category ?? "Personal",
        priority: isPriority(item.priority) ? item.priority : "Medium",
        completed: item.is_completed,
        listId: item.list_id,
      }));

      const savedPreferences = localStorage.getItem("medinexus-preferences");
      let localPreferences: Partial<Preferences> = {};

      try {
        if (savedPreferences) {
          localPreferences = JSON.parse(savedPreferences);
        }
      } catch {
        localPreferences = {};
      }

      setPreferences({
        ...initialPreferences,
        ...localPreferences,
        displayName:
          profileResult.data?.display_name ||
          user.user_metadata?.display_name ||
          localPreferences.displayName ||
          "User",
      });
      setLists(userLists);
      setTasks(userTasks);
      setSelectedListId(userLists[0].id);
      setEditListId(userLists[0].id);
      setLoaded(true);
    }

    loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [router, supabase]);

  // Only non-database display preferences are stored in this browser.
  useEffect(() => {
    if (!loaded) return;

    localStorage.setItem(
      "medinexus-preferences",
      JSON.stringify({
        defaultPriority: preferences.defaultPriority,
        compactMode: preferences.compactMode,
        showCompleted: preferences.showCompleted,
      })
    );
  }, [preferences, loaded]);

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((task) => task.completed).length;
  const pendingTasks = totalTasks - completedTasks;
  const progress =
    totalTasks === 0
      ? 0
      : Math.round((completedTasks / totalTasks) * 100);

  const displayedTasks = useMemo(() => {
    return tasks.filter((task) => {
      const matchesSearch = task.title
        .toLowerCase()
        .includes(search.toLowerCase());
      const matchesFilter =
        filter === "All"
          ? true
          : filter === "Open"
            ? !task.completed
            : task.completed;
      const matchesPreference =
        preferences.showCompleted ||
        filter === "Completed" ||
        !task.completed;
      const matchesList =
        !viewingListId || task.listId === viewingListId;

      return (
        matchesSearch &&
        matchesFilter &&
        matchesPreference &&
        matchesList
      );
    });
  }, [
    tasks,
    search,
    filter,
    preferences.showCompleted,
    viewingListId,
  ]);

  function showError(message: string) {
    setErrorMessage(message);
  }

  function navigate(page: Page) {
    setActivePage(page);
    setMenuOpen(false);
    if (page !== "My Tasks") setViewingListId("");
  }

  async function handleLogout() {
    setLoggingOut(true);
    const { error } = await supabase.auth.signOut();

    if (error) {
      showError("Logout failed. Please try again.");
      setLoggingOut(false);
      return;
    }

    router.replace("/login");
    router.refresh();
  }

  async function addTask() {
    if (!newTask.trim() || !selectedListId || saving) return;

    setSaving(true);
    setErrorMessage("");

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.replace("/login");
      return;
    }

    const { data, error } = await supabase
      .from("tasks")
      .insert({
        user_id: user.id,
        list_id: selectedListId,
        title: newTask.trim(),
        category,
        priority,
        is_completed: false,
      })
      .select("id, title, category, priority, is_completed, list_id")
      .single();

    if (error || !data) {
      console.error("Add task error:", error);
      showError("The task could not be saved. Please try again.");
      setSaving(false);
      return;
    }

    setTasks((current) => [
      ...current,
      {
        id: data.id,
        title: data.title,
        category: data.category ?? "Personal",
        priority: isPriority(data.priority) ? data.priority : "Medium",
        completed: data.is_completed,
        listId: data.list_id,
      },
    ]);
    setNewTask("");
    setCategory("Personal");
    setPriority(preferences.defaultPriority);
    setSaving(false);
  }

  async function toggleTask(id: string) {
    const task = tasks.find((item) => item.id === id);
    if (!task) return;

    const nextCompleted = !task.completed;
    const { error } = await supabase
      .from("tasks")
      .update({ is_completed: nextCompleted })
      .eq("id", id);

    if (error) {
      console.error("Toggle task error:", error);
      showError("The task status could not be updated.");
      return;
    }

    setTasks((current) =>
      current.map((item) =>
        item.id === id ? { ...item, completed: nextCompleted } : item
      )
    );
  }

  async function deleteTask(id: string) {
    if (!window.confirm("Delete this task?")) return;

    const { error } = await supabase.from("tasks").delete().eq("id", id);

    if (error) {
      console.error("Delete task error:", error);
      showError("The task could not be deleted.");
      return;
    }

    setTasks((current) => current.filter((task) => task.id !== id));
    if (editingId === id) cancelEditing();
  }

  function startEditing(task: Task) {
    setEditingId(task.id);
    setEditTitle(task.title);
    setEditCategory(task.category);
    setEditPriority(task.priority);
    setEditListId(task.listId);
  }

  async function updateTask(id: string) {
    if (!editTitle.trim() || !editListId) return;

    const updatedValues = {
      title: editTitle.trim(),
      category: editCategory,
      priority: editPriority,
      list_id: editListId,
    };

    const { error } = await supabase
      .from("tasks")
      .update(updatedValues)
      .eq("id", id);

    if (error) {
      console.error("Update task error:", error);
      showError("The task changes could not be saved.");
      return;
    }

    setTasks((current) =>
      current.map((task) =>
        task.id === id
          ? {
              ...task,
              title: updatedValues.title,
              category: updatedValues.category,
              priority: updatedValues.priority,
              listId: updatedValues.list_id,
            }
          : task
      )
    );

    cancelEditing();
  }

  function cancelEditing() {
    setEditingId(null);
    setEditTitle("");
  }

  async function addList() {
    if (!newListName.trim() || saving) return;

    setSaving(true);
    setErrorMessage("");

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.replace("/login");
      return;
    }

    const { data, error } = await supabase
      .from("task_lists")
      .insert({ user_id: user.id, name: newListName.trim() })
      .select("id, name")
      .single();

    if (error || !data) {
      console.error("Add list error:", error);
      showError("The list could not be created.");
      setSaving(false);
      return;
    }

    const newList = { id: data.id, name: data.name };
    setLists((current) => [...current, newList]);
    setSelectedListId(newList.id);
    setNewListName("");
    setSaving(false);
  }

  function startEditingList(list: TaskList) {
    setEditingListId(list.id);
    setEditListName(list.name);
  }

  async function saveListName(id: string) {
    if (!editListName.trim()) return;

    const { error } = await supabase
      .from("task_lists")
      .update({ name: editListName.trim() })
      .eq("id", id);

    if (error) {
      console.error("Rename list error:", error);
      showError("The list name could not be updated.");
      return;
    }

    setLists((current) =>
      current.map((list) =>
        list.id === id ? { ...list, name: editListName.trim() } : list
      )
    );
    setEditingListId(null);
  }

  async function deleteList(id: string) {
    if (lists.length <= 1) {
      showError("You must keep at least one task list.");
      return;
    }

    const replacement = lists.find((list) => list.id !== id);
    if (!replacement) return;

    if (
      !window.confirm(
        "Delete this list? Its tasks will be moved to another list."
      )
    ) {
      return;
    }

    setErrorMessage("");

    // Move the list's tasks first because the database relationship is
    // configured to cascade-delete tasks if their list is deleted.
    const { error: moveError } = await supabase
      .from("tasks")
      .update({ list_id: replacement.id })
      .eq("list_id", id);

    if (moveError) {
      console.error("Move tasks error:", moveError);
      showError("The tasks could not be moved. The list was not deleted.");
      return;
    }

    const { error: deleteError } = await supabase
      .from("task_lists")
      .delete()
      .eq("id", id);

    if (deleteError) {
      console.error("Delete list error:", deleteError);
      showError("The list could not be deleted.");
      return;
    }

    setTasks((current) =>
      current.map((task) =>
        task.listId === id ? { ...task, listId: replacement.id } : task
      )
    );
    setLists((current) => current.filter((list) => list.id !== id));

    if (selectedListId === id) setSelectedListId(replacement.id);
    if (viewingListId === id) setViewingListId("");
    if (editingListId === id) setEditingListId(null);
  }

  async function updatePreference<K extends keyof Preferences>(
    key: K,
    value: Preferences[K]
  ) {
    if (key === "displayName") {
      const { data: authData } = await supabase.auth.getUser();
      if (!authData.user) {
        router.replace("/login");
        return;
      }

      const { error } = await supabase
        .from("profiles")
        .upsert({
          id: authData.user.id,
          display_name: String(value).trim() || "User",
        });

      if (error) {
        console.error("Profile update error:", error);
        showError("Your display name could not be saved.");
        return;
      }
    }

    setPreferences((current) => ({ ...current, [key]: value }));
  }

  async function resetApplication() {
    if (
      !window.confirm(
        "Delete all your tasks and lists and create a fresh My Tasks list? This cannot be undone."
      )
    ) {
      return;
    }

    setErrorMessage("");
    const { error: taskError } = await supabase
      .from("tasks")
      .delete()
      .neq("id", "00000000-0000-0000-0000-000000000000");

    if (taskError) {
      console.error("Reset tasks error:", taskError);
      showError("Your tasks could not be reset.");
      return;
    }

    const { error: listError } = await supabase
      .from("task_lists")
      .delete()
      .neq("id", "00000000-0000-0000-0000-000000000000");

    if (listError) {
      console.error("Reset lists error:", listError);
      showError("Your lists could not be reset.");
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.replace("/login");
      return;
    }

    const { data: newList, error: createError } = await supabase
      .from("task_lists")
      .insert({ user_id: user.id, name: "My Tasks" })
      .select("id, name")
      .single();

    if (createError || !newList) {
      console.error("Reset default list error:", createError);
      showError("Data was cleared, but a new default list could not be created.");
      setTasks([]);
      setLists([]);
      return;
    }

    setTasks([]);
    setLists([{ id: newList.id, name: newList.name }]);
    setSelectedListId(newList.id);
    setViewingListId("");
    setFilter("All");
    setSearch("");
    setPreferences((current) => ({
      ...initialPreferences,
      displayName: current.displayName,
    }));
  }

  function getListName(id: string) {
    return lists.find((list) => list.id === id)?.name ?? "Unknown list";
  }

  if (!loaded) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-600">
        <p className="font-medium">Loading your MediNexus workspace...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-800 md:flex">
      {/* Mobile top navigation */}
      <header className="sticky top-0 z-30 flex items-center justify-between bg-slate-950 p-4 text-white md:hidden">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 font-bold">
            M
          </div>
          <span className="font-bold">MediNexus</span>
        </div>
        <button
          onClick={() => setMenuOpen(!menuOpen)}
          className="rounded-lg border border-slate-600 px-3 py-2 text-xl"
          aria-label="Toggle navigation"
          aria-expanded={menuOpen}
        >
          {menuOpen ? "✕" : "☰"}
        </button>
      </header>

      {menuOpen && (
        <button
          className="fixed inset-0 z-30 bg-black/50 md:hidden"
          onClick={() => setMenuOpen(false)}
          aria-label="Close navigation"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col bg-slate-950 p-6 text-white transition-transform duration-200 md:sticky md:top-0 md:h-screen md:w-64 md:shrink-0 md:translate-x-0 ${
          menuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-xl font-bold">
            M
          </div>
          <div>
            <h1 className="text-xl font-bold">MediNexus</h1>
            <p className="text-xs text-slate-400">TASK MANAGER</p>
          </div>
        </div>

        <p className="mb-3 mt-10 text-xs font-semibold uppercase tracking-widest text-slate-500">
          Workspace
        </p>
        <nav className="space-y-2">
          {(["Overview", "My Tasks", "My Lists"] as Page[]).map((page) => (
            <button
              key={page}
              onClick={() => navigate(page)}
              className={`w-full rounded-xl px-4 py-3 text-left font-medium transition ${
                activePage === page
                  ? "bg-blue-600 text-white"
                  : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              {page === "Overview" ? "◫" : page === "My Tasks" ? "▤" : "▣"}
              &nbsp; {page}
            </button>
          ))}
        </nav>

        <p className="mb-3 mt-10 text-xs font-semibold uppercase tracking-widest text-slate-500">
          Preferences
        </p>
        <button
          onClick={() => navigate("Settings")}
          className={`w-full rounded-xl px-4 py-3 text-left transition ${
            activePage === "Settings"
              ? "bg-blue-600 text-white"
              : "text-slate-300 hover:bg-slate-800"
          }`}
        >
          ⚙ &nbsp; Settings
        </button>

        <div className="mt-auto space-y-4">
          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="w-full rounded-xl border border-red-500/30 px-4 py-3 text-left font-medium text-red-400 transition hover:bg-red-500/10 disabled:opacity-50"
          >
            {loggingOut ? "Signing out..." : "↪ Logout"}
          </button>
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
            <p className="font-semibold">Stay productive!</p>
            <p className="mt-2 text-sm text-slate-400">
              Small steps every day lead to great results.
            </p>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <section className="min-w-0 flex-1 p-4 sm:p-6 lg:p-10">
        <header className="mb-8">
          <p className="text-sm font-medium text-blue-600">
            WORKSPACE / {activePage.toUpperCase()}
          </p>
          <h2 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
            {activePage === "Overview"
              ? `Welcome, ${preferences.displayName}!`
              : activePage}
          </h2>
          <p className="mt-2 text-slate-500">
            {activePage === "Overview"
              ? "Here's what's happening with your tasks today."
              : activePage === "My Tasks"
                ? "Organize, search and manage your activities."
                : activePage === "My Lists"
                  ? "Organize your tasks into separate lists."
                  : "Manage your application preferences."}
          </p>
        </header>

        {errorMessage && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {errorMessage}
            <button
              onClick={() => setErrorMessage("")}
              className="ml-3 font-semibold underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* OVERVIEW */}
        {activePage === "Overview" && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <StatCard title="Total Tasks" value={totalTasks} note="Across all your lists" icon="▤" />
              <StatCard title="Completed" value={completedTasks} note="Tasks successfully finished" icon="✓" />
              <StatCard title="Pending" value={pendingTasks} note="Tasks waiting for action" icon="◷" />
            </div>

            <div className="mt-8 grid gap-6 xl:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 xl:col-span-2">
                <h3 className="text-lg font-bold text-slate-900">Recent Tasks</h3>
                <p className="mt-1 text-sm text-slate-500">Your latest activities.</p>
                <div className="mt-5 space-y-3">
                  {tasks.slice(-5).reverse().map((task) => (
                    <TaskRow
                      key={task.id}
                      task={task}
                      listName={getListName(task.listId)}
                      compact={preferences.compactMode}
                      onToggle={toggleTask}
                      onEdit={startEditing}
                      onDelete={deleteTask}
                      onSave={updateTask}
                      onCancel={cancelEditing}
                      editingId={editingId}
                      editTitle={editTitle}
                      setEditTitle={setEditTitle}
                      editCategory={editCategory}
                      setEditCategory={setEditCategory}
                      editPriority={editPriority}
                      setEditPriority={setEditPriority}
                      editListId={editListId}
                      setEditListId={setEditListId}
                      lists={lists}
                    />
                  ))}
                  {tasks.length === 0 && <EmptyMessage />}
                </div>
                <button
                  onClick={() => navigate("My Tasks")}
                  className="mt-5 font-semibold text-blue-600 hover:text-blue-800"
                >
                  View all tasks →
                </button>
              </div>
              <ProgressPanel
                progress={progress}
                completed={completedTasks}
                pending={pendingTasks}
              />
            </div>
          </>
        )}

        {/* MY TASKS */}
        {activePage === "My Tasks" && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h3 className="text-lg font-bold text-slate-900">Manage Tasks</h3>

            {viewingListId && (
              <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                <span className="text-slate-500">
                  Showing list: <strong>{getListName(viewingListId)}</strong>
                </span>
                <button
                  onClick={() => setViewingListId("")}
                  className="font-semibold text-blue-600"
                >
                  Show all lists
                </button>
              </div>
            )}

            <div className="mt-5 grid gap-3">
              <input
                value={newTask}
                onChange={(event) => setNewTask(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") addTask();
                }}
                placeholder="What needs to be done?"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500"
              />
              <div className="grid gap-3 sm:grid-cols-3">
                <select
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  className="rounded-lg border border-slate-200 px-3 py-3"
                >
                  <option>Personal</option>
                  <option>Education</option>
                  <option>Project</option>
                  <option>Learning</option>
                  <option>Work</option>
                </select>
                <select
                  value={priority}
                  onChange={(event) => setPriority(event.target.value as Priority)}
                  className="rounded-lg border border-slate-200 px-3 py-3"
                >
                  <option>Low</option>
                  <option>Medium</option>
                  <option>High</option>
                </select>
                <select
                  value={selectedListId}
                  onChange={(event) => setSelectedListId(event.target.value)}
                  className="rounded-lg border border-slate-200 px-3 py-3"
                >
                  {lists.map((list) => (
                    <option key={list.id} value={list.id}>{list.name}</option>
                  ))}
                </select>
              </div>
              <button
                onClick={addTask}
                disabled={!newTask.trim() || !selectedListId || saving}
                className="rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50 sm:w-fit"
              >
                {saving ? "Saving..." : "+ Add Task"}
              </button>
            </div>

            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search tasks..."
                className="rounded-lg border border-slate-200 px-4 py-3"
              />
              <select
                value={filter}
                onChange={(event) => setFilter(event.target.value as Filter)}
                className="rounded-lg border border-slate-200 px-4 py-3"
              >
                <option>All</option>
                <option>Open</option>
                <option>Completed</option>
              </select>
            </div>

            <div className="mt-6 space-y-3">
              {displayedTasks.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  listName={getListName(task.listId)}
                  compact={preferences.compactMode}
                  onToggle={toggleTask}
                  onEdit={startEditing}
                  onDelete={deleteTask}
                  onSave={updateTask}
                  onCancel={cancelEditing}
                  editingId={editingId}
                  editTitle={editTitle}
                  setEditTitle={setEditTitle}
                  editCategory={editCategory}
                  setEditCategory={setEditCategory}
                  editPriority={editPriority}
                  setEditPriority={setEditPriority}
                  editListId={editListId}
                  setEditListId={setEditListId}
                  lists={lists}
                />
              ))}
              {displayedTasks.length === 0 && (
                <EmptyMessage message="No matching tasks found." />
              )}
            </div>
          </div>
        )}

        {/* MY LISTS */}
        {activePage === "My Lists" && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h3 className="text-lg font-bold text-slate-900">Your Task Lists</h3>
            <p className="mt-1 text-sm text-slate-500">
              Create separate spaces for your activities.
            </p>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <input
                value={newListName}
                onChange={(event) => setNewListName(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") addList();
                }}
                placeholder="Enter a new list name"
                className="min-w-0 flex-1 rounded-lg border border-slate-200 px-4 py-3"
              />
              <button
                onClick={addList}
                disabled={!newListName.trim() || saving}
                className="rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white disabled:opacity-50"
              >
                {saving ? "Creating..." : "+ Create List"}
              </button>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {lists.map((list) => {
                const listTasks = tasks.filter((task) => task.listId === list.id);
                return (
                  <div key={list.id} className="rounded-xl border border-slate-200 p-5">
                    {editingListId === list.id ? (
                      <div className="space-y-3">
                        <input
                          value={editListName}
                          onChange={(event) => setEditListName(event.target.value)}
                          className="w-full rounded-lg border border-slate-200 px-3 py-2"
                        />
                        <div className="flex flex-wrap gap-2">
                          <button
                            onClick={() => saveListName(list.id)}
                            className="rounded-lg bg-blue-600 px-3 py-2 text-sm text-white"
                          >
                            Save
                          </button>
                          <button
                            onClick={() => setEditingListId(null)}
                            className="rounded-lg border px-3 py-2 text-sm"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <h4 className="text-lg font-bold">{list.name}</h4>
                        <p className="mt-2 text-sm text-slate-500">
                          {listTasks.length} tasks ·{" "}
                          {listTasks.filter((task) => task.completed).length} completed
                        </p>
                        <div className="mt-5 flex flex-wrap gap-3">
                          <button
                            onClick={() => {
                              setSelectedListId(list.id);
                              setViewingListId(list.id);
                              navigate("My Tasks");
                            }}
                            className="text-sm font-semibold text-blue-600"
                          >
                            View tasks
                          </button>
                          <button
                            onClick={() => startEditingList(list)}
                            className="text-sm font-semibold text-slate-600"
                          >
                            Rename
                          </button>
                          <button
                            onClick={() => deleteList(list.id)}
                            className="text-sm font-semibold text-red-600"
                          >
                            Delete
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* SETTINGS */}
        {activePage === "Settings" && (
          <div className="max-w-2xl space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <h3 className="text-lg font-bold">Profile Preferences</h3>
              <label className="mt-5 block text-sm font-medium text-slate-600">
                Display name
              </label>
              <input
                value={preferences.displayName}
                onChange={(event) => {
                  setPreferences((current) => ({
                    ...current,
                    displayName: event.target.value,
                  }));
                }}
                onBlur={() => updatePreference("displayName", preferences.displayName)}
                className="mt-2 w-full rounded-lg border border-slate-200 px-4 py-3"
                placeholder="Your display name"
              />
              <p className="mt-2 text-xs text-slate-400">
                Your display name is saved to your account when you leave this field.
              </p>

              <label className="mt-5 block text-sm font-medium text-slate-600">
                Default task priority
              </label>
              <select
                value={preferences.defaultPriority}
                onChange={(event) =>
                  updatePreference("defaultPriority", event.target.value as Priority)
                }
                className="mt-2 w-full rounded-lg border border-slate-200 px-4 py-3"
              >
                <option>Low</option>
                <option>Medium</option>
                <option>High</option>
              </select>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <h3 className="text-lg font-bold">Display Preferences</h3>
              <label className="mt-5 flex items-center justify-between gap-4">
                <span>
                  <span className="block font-medium">Compact task view</span>
                  <span className="text-sm text-slate-500">Reduce spacing between tasks.</span>
                </span>
                <input
                  type="checkbox"
                  checked={preferences.compactMode}
                  onChange={(event) => updatePreference("compactMode", event.target.checked)}
                  className="h-5 w-5 accent-blue-600"
                />
              </label>
              <label className="mt-5 flex items-center justify-between gap-4">
                <span>
                  <span className="block font-medium">Show completed tasks</span>
                  <span className="text-sm text-slate-500">
                    Display completed tasks in the normal task view.
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={preferences.showCompleted}
                  onChange={(event) => updatePreference("showCompleted", event.target.checked)}
                  className="h-5 w-5 accent-blue-600"
                />
              </label>
            </div>

            <div className="rounded-2xl border border-red-200 bg-white p-5 shadow-sm sm:p-6">
              <h3 className="font-bold text-red-600">Reset Application</h3>
              <p className="mt-2 text-sm text-slate-500">
                Delete your tasks and lists and start with one empty default list.
              </p>
              <button
                onClick={resetApplication}
                className="mt-4 rounded-lg bg-red-600 px-5 py-3 font-semibold text-white hover:bg-red-700"
              >
                Reset All Data
              </button>
            </div>
          </div>
        )}

        <footer className="mt-10 border-t border-slate-200 pt-5 text-center text-sm text-slate-400">
          © 2026 MediNexus Tasks. Stay organized, stay productive.
        </footer>
      </section>
    </main>
  );
}

function TaskRow({
  task,
  listName,
  compact,
  onToggle,
  onEdit,
  onDelete,
  onSave,
  onCancel,
  editingId,
  editTitle,
  setEditTitle,
  editCategory,
  setEditCategory,
  editPriority,
  setEditPriority,
  editListId,
  setEditListId,
  lists,
}: {
  task: Task;
  listName: string;
  compact: boolean;
  onToggle: (id: string) => void;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
  onSave: (id: string) => void;
  onCancel: () => void;
  editingId: string | null;
  editTitle: string;
  setEditTitle: (value: string) => void;
  editCategory: string;
  setEditCategory: (value: string) => void;
  editPriority: Priority;
  setEditPriority: (value: Priority) => void;
  editListId: string;
  setEditListId: (value: string) => void;
  lists: TaskList[];
}) {
  const isEditing = editingId === task.id;

  return (
    <div
      className={`flex flex-col gap-3 rounded-xl border border-slate-100 hover:bg-slate-50 sm:flex-row sm:items-start sm:justify-between ${
        compact ? "p-3" : "p-4"
      }`}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <input
          type="checkbox"
          checked={task.completed}
          onChange={() => onToggle(task.id)}
          className="mt-1 h-5 w-5 shrink-0 accent-blue-600"
          aria-label={`Mark ${task.title} as completed`}
        />
        <div className="min-w-0 flex-1">
          {isEditing ? (
            <div className="space-y-3">
              <input
                value={editTitle}
                onChange={(event) => setEditTitle(event.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2"
                placeholder="Task title"
              />
              <div className="grid gap-2 sm:grid-cols-3">
                <select
                  value={editCategory}
                  onChange={(event) => setEditCategory(event.target.value)}
                  className="min-w-0 rounded-lg border px-2 py-2 text-sm"
                >
                  <option>Personal</option>
                  <option>Education</option>
                  <option>Project</option>
                  <option>Learning</option>
                  <option>Work</option>
                </select>
                <select
                  value={editPriority}
                  onChange={(event) => setEditPriority(event.target.value as Priority)}
                  className="min-w-0 rounded-lg border px-2 py-2 text-sm"
                >
                  <option>Low</option>
                  <option>Medium</option>
                  <option>High</option>
                </select>
                <select
                  value={editListId}
                  onChange={(event) => setEditListId(event.target.value)}
                  className="min-w-0 rounded-lg border px-2 py-2 text-sm"
                >
                  {lists.map((list) => (
                    <option key={list.id} value={list.id}>{list.name}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => onSave(task.id)}
                  disabled={!editTitle.trim()}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
                >
                  Save Changes
                </button>
                <button
                  onClick={onCancel}
                  className="rounded-lg border px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <>
              <p
                className={`break-words font-medium ${
                  task.completed ? "text-slate-400 line-through" : "text-slate-800"
                }`}
              >
                {task.title}
              </p>
              <p className="mt-1 break-words text-xs text-slate-500">
                {task.category} · {task.priority} priority · {listName}
              </p>
            </>
          )}
        </div>
      </div>

      {!isEditing && (
        <div className="flex items-center gap-4 pl-8 sm:pl-0">
          <button onClick={() => onEdit(task)} className="text-sm font-medium text-blue-600">
            Edit
          </button>
          <button onClick={() => onDelete(task.id)} className="text-sm font-medium text-red-500">
            Delete
          </button>
        </div>
      )}
    </div>
  );
}

function StatCard({
  title,
  value,
  note,
  icon,
}: {
  title: string;
  value: number;
  note: string;
  icon: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-xl text-blue-600">
          {icon}
        </div>
      </div>
      <h3 className="mt-4 text-3xl font-bold text-slate-900">{value}</h3>
      <p className="mt-2 text-xs text-slate-400">{note}</p>
    </div>
  );
}

function ProgressPanel({
  progress,
  completed,
  pending,
}: {
  progress: number;
  completed: number;
  pending: number;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h3 className="text-lg font-bold text-slate-900">Your Progress</h3>
      <p className="mt-1 text-sm text-slate-500">Overall task completion.</p>
      <div className="my-8 flex justify-center">
        <div
          className="flex h-40 w-40 items-center justify-center rounded-full"
          style={{
            background: `conic-gradient(#2563eb ${progress}%, #dbeafe ${progress}% 100%)`,
          }}
        >
          <div className="flex h-32 w-32 flex-col items-center justify-center rounded-full bg-white">
            <p className="text-4xl font-bold text-slate-900">{progress}%</p>
            <p className="text-xs text-slate-500">Completed</p>
          </div>
        </div>
      </div>
      <div className="space-y-4">
        <div className="flex justify-between text-sm">
          <span className="text-slate-500">Completed tasks</span>
          <span className="font-semibold">{completed}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-slate-500">Pending tasks</span>
          <span className="font-semibold">{pending}</span>
        </div>
      </div>
    </div>
  );
}

function EmptyMessage({
  message = "No tasks yet. Add your first task.",
}: {
  message?: string;
}) {
  return (
    <p className="rounded-xl bg-slate-50 py-8 text-center text-sm text-slate-400">
      {message}
    </p>
  );
}
