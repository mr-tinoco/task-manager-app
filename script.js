"use strict";

/* ----- Minimal animation styles injected by JS (no CSS file edits needed) ----- */
(function injectStyles() {
	const css = `
		.fade-in { animation: tm-fade-in .25s ease-out both; }
		@keyframes tm-fade-in { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }

		.fade-out { animation: tm-fade-out .22s ease-in both; }
		@keyframes tm-fade-out { from { opacity: 1; height: var(--h, auto); margin: var(--m, 0); } to { opacity: 0; height: 0; margin: 0; } }

		.scale-in { animation: tm-scale-in .2s ease-out both; }
		@keyframes tm-scale-in { from { transform: scale(.98); opacity: .0; } to { transform: scale(1); opacity: 1; } }

		.checkbox-bounce { animation: tm-bounce .22s ease-out both; }
		@keyframes tm-bounce { 0% { transform: scale(1); } 50% { transform: scale(1.08); } 100% { transform: scale(1); } }

		.task-completed { text-decoration: line-through; color: #6b7280; }
		.progress { width: 100%; height: 8px; background: #e5e7eb; border-radius: 999px; overflow: hidden; }
		.progress-bar { height: 100%; width: 0%; background: linear-gradient(90deg, #8b5cf6, #ec4899); border-radius: 999px; transition: width .25s ease; }
		.card { background: rgba(255,255,255,.8); backdrop-filter: blur(4px); border-radius: 12px; box-shadow: 0 10px 25px rgba(0,0,0,.1); }
		.card-hover { transition: transform .2s ease, box-shadow .2s ease; }
		.card-hover:hover { transform: translateY(-2px); box-shadow: 0 16px 32px rgba(0,0,0,.12); }
		.btn { display: inline-flex; align-items: center; gap: .5rem; border: 0; border-radius: 10px; padding: .7rem 1rem; cursor: pointer; background: #4f46e5; color: #fff; box-shadow: 0 6px 16px rgba(79,70,229,.25); transition: filter .15s ease, transform .05s ease; }
		.btn:hover { filter: brightness(1.05); }
		.btn:active { transform: translateY(1px); }
		.btn-ghost { background: transparent; color: #374151; }
		.input { width: 100%; padding: .75rem .9rem; border: 1px solid #e5e7eb; border-radius: 10px; outline: none; transition: border-color .15s ease, box-shadow .15s ease; }
		.input:focus { border-color: #a78bfa; box-shadow: 0 0 0 3px rgba(167,139,250,.25); }
		.checkbox { width: 18px; height: 18px; border: 2px solid #d1d5db; border-radius: 6px; display: inline-flex; align-items: center; justify-content: center; margin-right: .6rem; cursor: pointer; }
		.checkbox.checked { background: #10b981; border-color: #10b981; color: #fff; }
		.header-title { font-size: 3rem; font-weight: 800; background: linear-gradient(135deg, #7c3aed, #ec4899); -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; margin: 0; }
		.header-subtitle { color: #6b7280; margin-top: .5rem; }
		.grid { display: grid; gap: 1rem; }
		.grid-auto { grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); }
		.grid-auto-tasks { grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); }
		.badge { display: inline-block; padding: .25rem .5rem; font-size: .75rem; border-radius: 999px; background: #eef2ff; color: #3730a3; }
	`;
	const el = document.createElement("style");
	el.textContent = css;
	document.head.appendChild(el);
})();

/* ----- State & Storage ----- */

const STORAGE_KEY = "tm_tasks_v1";
let tasks = []; // {id, text, completed, category}

const categories = [
	{ id: "generic", name: "Generic List", description: "Your everyday tasks and reminders", color: ["#8b5cf6", "#ec4899"], emoji: "📝" },
	{ id: "groceries", name: "Groceries", description: "Shopping lists and meal planning", color: ["#10b981", "#14b8a6"], emoji: "🛒" },
	{ id: "fitness", name: "Fitness", description: "Workout goals and health tracking", color: ["#f59e0b", "#ef4444"], emoji: "🏋️" },
	{ id: "tech", name: "Tech", description: "Projects, coding, and digital tasks", color: ["#3b82f6", "#06b6d4"], emoji: "💻" }
];

let currentView = "dashboard"; // 'dashboard' | 'category'
let selectedCategoryId = null;

function loadState() {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		tasks = raw ? JSON.parse(raw) : [];
	} catch {
		tasks = [];
	}
}
function saveState() {
	localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

/* ----- Helpers ----- */

function uid() {
	return Date.now() + Math.floor(Math.random() * 1000);
}
function byCategory(categoryId) {
	return tasks.filter(t => t.category === categoryId);
}
function statsAll() {
	const total = tasks.length;
	const completed = tasks.filter(t => t.completed).length;
	return { total, completed, remaining: total - completed };
}
function statsFor(categoryId) {
	const list = byCategory(categoryId);
	const total = list.length;
	const completed = list.filter(t => t.completed).length;
	return { total, completed, remaining: total - completed, pct: total ? Math.round((completed / total) * 100) : 0 };
}
function findCategory(id) {
	return categories.find(c => c.id === id);
}

/* ----- Rendering ----- */

const app = document.getElementById("app");

function render() {
	if (!app) return;
	if (currentView === "dashboard") {
		renderDashboard();
	} else if (currentView === "category" && selectedCategoryId) {
		renderCategory(selectedCategoryId);
	}
}

function renderDashboard() {
	const { total, completed, remaining } = statsAll();
	const categoryCards = categories.map(renderCategoryCard).join("");

	app.innerHTML = `
		<div class="main-container">
			<header class="header">
				<h1 class="header-title">TaskMaster</h1>
				<p class="header-subtitle">Organize your life, one task at a time ✨</p>
			</header>

			<section class="grid grid-auto stats-grid">
				<div class="card card-hover" style="padding: 1.25rem; text-align:center;">
					<div style="font-size:1.75rem; font-weight:800; color:#7c3aed;">${total}</div>
					<div style="color:#6b7280;">Total Tasks</div>
				</div>
				<div class="card card-hover" style="padding: 1.25rem; text-align:center;">
					<div style="font-size:1.75rem; font-weight:800; color:#10b981;">${completed}</div>
					<div style="color:#6b7280;">Completed</div>
				</div>
				<div class="card card-hover" style="padding: 1.25rem; text-align:center;">
					<div style="font-size:1.75rem; font-weight:800; color:#f59e0b;">${remaining}</div>
					<div style="color:#6b7280;">Remaining</div>
				</div>
			</section>

			<section class="grid grid-auto category-grid">
				${categoryCards}
			</section>

			<section class="card" style="padding:1rem;">
				<div style="display:flex; align-items:center; gap:.5rem; font-weight:700; color:#1f2937; margin-bottom:.5rem;">
					<span>✨</span> Recent Activity
				</div>
				<div id="recent-activity" class="space-y-3">
					${renderRecent()}
				</div>
			</section>
		</div>
	`;

	// Animate in
	requestAnimationFrame(() => {
		[...app.querySelectorAll(".card, .category-card")].forEach(el => el.classList.add("fade-in"));
	});
}

function renderCategoryCard(cat) {
	const s = statsFor(cat.id);
	const gradient = `linear-gradient(90deg, ${cat.color[0]}, ${cat.color[1]})`;

	return `
		<article class="card card-hover category-card" data-category="${cat.id}" style="overflow:hidden;">
			<div style="height:8px; background:${gradient};"></div>
			<div style="padding: 1rem;">
				<div style="display:flex; align-items:center; gap:.75rem; margin-bottom:.4rem;">
					<div class="card" style="padding:.5rem; border-radius:10px; background:${gradient}; color:white;">${cat.emoji}</div>
					<div style="font-weight:800; color:#111827;">${cat.name}</div>
				</div>
				<div style="color:#6b7280; font-size:.9rem; margin-bottom:.75rem;">${cat.description}</div>
				<div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:.5rem;">
					<div style="color:#6b7280; font-size:.9rem;">${s.total} tasks</div>
					${s.total ? `<span class="badge">${s.completed}/${s.total}</span>` : ""}
				</div>
				${s.total ? `
					<div class="progress">
						<div class="progress-bar" style="width:${s.pct}%; background:${gradient};"></div>
					</div>
				` : ""}
			</div>
		</article>
	`;
}

function renderRecent() {
	const recent = [...tasks].slice(-5).reverse();
	if (!recent.length) {
		return `<div style="color:#6b7280; font-size:.9rem;">No recent activity yet</div>`;
	}
	return recent.map(t => {
		const cat = findCategory(t.category);
		return `
			<div class="card" style="padding:.75rem; display:flex; align-items:center; gap:.75rem;">
				<div class="card" style="padding:.35rem .45rem; border-radius:8px; background:linear-gradient(90deg, ${cat.color[0]}, ${cat.color[1]}); color:#fff;">${cat.emoji}</div>
				<div style="flex:1;">
					<div class="${t.completed ? "task-completed" : ""}" style="font-weight:600;">${escapeHTML(t.text)}</div>
					<div style="font-size:.75rem; color:#6b7280;">${cat.name}</div>
				</div>
				<span class="badge" style="${t.completed ? "" : "background:#fff; border:1px solid #e5e7eb; color:#374151;"}">${t.completed ? "Done" : "Pending"}</span>
			</div>
		`;
	}).join("");
}

function renderCategory(categoryId) {
	const cat = findCategory(categoryId);
	const s = statsFor(categoryId);
	const gradient = `linear-gradient(90deg, ${cat.color[0]}, ${cat.color[1]})`;
	const items = byCategory(categoryId);

	app.innerHTML = `
		<div class="main-container" style="min-height:100vh; position:relative;">
			<div style="position:sticky; top:0; background:linear-gradient(135deg, #f0f4ff 0%, #ffffff 50%, #faf5ff 100%); padding: .75rem 0; z-index: 10;">
				<button id="back-btn" class="btn btn-ghost" aria-label="Back to Dashboard">← Back</button>
			</div>

			<section style="padding: .5rem 0 1rem;">
				<div class="card" style="padding:1rem; display:flex; align-items:center; gap: .75rem;">
					<div class="card" style="padding:.6rem .7rem; border-radius:12px; background:${gradient}; color:white;">${cat.emoji}</div>
					<div>
						<div style="font-size:1.4rem; font-weight:800; color:#111827;">${cat.name}</div>
						<div style="color:#6b7280; font-size:.9rem;">${cat.description}</div>
					</div>
				</div>
			</section>

			<section class="card" style="padding:1rem; margin-bottom:1rem;">
				<form id="add-form" style="display:flex; gap:.6rem; align-items:center;">
					<input id="add-input" class="input" type="text" placeholder="Add a new ${cat.name.toLowerCase()} task..." autocomplete="off" />
					<button class="btn" type="submit">➕ Add Task</button>
				</form>
			</section>

			<section class="grid grid-auto-tasks task-grid" id="task-list">
				${items.length ? items.map(renderTaskCard).join("") : renderEmptyState(cat, gradient)}
			</section>

			${s.total ? `
			<section style="margin-top:1rem; text-align:center;">
				<span class="badge" style="background:#fff; border:1px solid #e5e7eb; color:#374151;">
					${s.completed} of ${s.total} tasks completed
				</span>
			</section>
			` : ``}
		</div>
	`;

	requestAnimationFrame(() => {
		[...app.querySelectorAll(".card, .task-card")].forEach(el => el.classList.add("fade-in"));
	});
}

function renderTaskCard(t) {
	return `
		<article class="card task-card" data-id="${t.id}" style="padding:1rem;">
			<div style="display:flex; align-items:flex-start; gap:.6rem;">
				<label class="checkbox ${t.completed ? "checked" : ""}" role="checkbox" aria-checked="${t.completed}" tabindex="0" data-action="toggle">
					${t.completed ? "✓" : ""}
				</label>
				<div style="flex:1; min-width:0;">
					<label class="${t.completed ? "task-completed" : ""}" style="display:block; cursor:pointer;" data-action="toggle">
						${escapeHTML(t.text)}
					</label>
				</div>
				<button class="btn btn-ghost" data-action="delete" aria-label="Delete task">🗑️</button>
			</div>
		</article>
	`;
}

function renderEmptyState(cat, gradient) {
	return `
		<div class="card" style="grid-column: 1 / -1; padding: 2rem; text-align:center;">
			<div class="card" style="width:64px; height:64px; margin:0 auto .75rem; border-radius:999px; display:flex; align-items:center; justify-content:center; color:#fff; background:${gradient};">${cat.emoji}</div>
			<div style="font-weight:700; color:#374151; margin-bottom:.25rem;">No tasks yet!</div>
			<div style="color:#6b7280;">Add your first ${cat.name.toLowerCase()} task above</div>
		</div>
	`;
}

/* ----- Actions ----- */

function addTask(categoryId, text) {
	const value = (text || "").trim();
	if (!value) return;
	const t = { id: uid(), text: value, completed: false, category: categoryId };
	tasks.push(t);
	saveState();
	// If we're in category view, add with animation
	if (currentView === "category" && selectedCategoryId === categoryId) {
		const list = document.getElementById("task-list");
		if (list) {
			const tmp = document.createElement("div");
			tmp.innerHTML = renderTaskCard(t);
			const node = tmp.firstElementChild;
			node.classList.add("scale-in");
			list.insertAdjacentElement("afterbegin", node);
			updateDashboardStatsSilently();
			updateCategorySummary();
			updateProgressBarsOnDashboardSilently();
		} else {
			render();
		}
	} else {
		render();
	}
}

function toggleTask(id) {
	const idx = tasks.findIndex(t => t.id === id);
	if (idx === -1) return;
	tasks[idx].completed = !tasks[idx].completed;
	saveState();

	// Animate checkbox bounce in place if possible
	const card = app.querySelector(`.task-card[data-id="${id}"]`);
	if (card) {
		const checkbox = card.querySelector(".checkbox");
		const label = card.querySelector("label[data-action='toggle']");
		if (checkbox) {
			checkbox.classList.add("checkbox-bounce");
			setTimeout(() => checkbox.classList.remove("checkbox-bounce"), 220);
			checkbox.classList.toggle("checked", tasks[idx].completed);
			checkbox.textContent = tasks[idx].completed ? "✓" : "";
		}
		if (label) label.classList.toggle("task-completed", tasks[idx].completed);
		updateCategorySummary();
		updateProgressBarsOnDashboardSilently();
		updateDashboardStatsSilently();
	} else {
		render();
	}
}

function deleteTask(id) {
	const t = tasks.find(x => x.id === id);
	if (!t) return;
	if (!confirm("Delete this task?")) return;

	// Animate removal if card available
	const card = app.querySelector(`.task-card[data-id="${id}"]`);
	if (card) {
		const h = card.getBoundingClientRect().height + "px";
		const m = getComputedStyle(card).margin;
		card.style.setProperty("--h", h);
		card.style.setProperty("--m", m);
		card.classList.add("fade-out");
		card.addEventListener("animationend", () => {
			tasks = tasks.filter(x => x.id !== id);
			saveState();
			card.remove();
			// If list empty, re-render to show empty state
			const remaining = (selectedCategoryId ? byCategory(selectedCategoryId) : tasks).length;
			if (!remaining) render(); else {
				updateCategorySummary();
				updateProgressBarsOnDashboardSilently();
				updateDashboardStatsSilently();
			}
		}, { once: true });
	} else {
		tasks = tasks.filter(x => x.id !== id);
		saveState();
		render();
	}
}

/* ----- View/state helpers ----- */

function goToDashboard() {
	currentView = "dashboard";
	selectedCategoryId = null;
	render();
}

function goToCategory(id) {
	currentView = "category";
	selectedCategoryId = id;
	render();
}

function updateDashboardStatsSilently() {
	// If currently on dashboard, re-render; otherwise update nothing here
	if (currentView === "dashboard") renderDashboard();
}

function updateProgressBarsOnDashboardSilently() {
	// If currently on dashboard, update progress widths
	if (currentView !== "dashboard") return;
	categories.forEach(cat => {
		const s = statsFor(cat.id);
		const card = app.querySelector(`.category-card[data-category="${cat.id}"]`);
		if (!card) return;
		const bar = card.querySelector(".progress-bar");
		if (bar) bar.style.width = `${s.pct}%`;
		const count = card.querySelector(".badge");
		if (count) count.textContent = `${s.completed}/${s.total}`;
	});
}

function updateCategorySummary() {
	if (currentView !== "category" || !selectedCategoryId) return;
	const s = statsFor(selectedCategoryId);
	const summary = app.querySelector("section > .badge, section .badge");
	if (summary) {
		summary.textContent = `${s.completed} of ${s.total} tasks completed`;
	}
}

/* ----- Event Delegation ----- */

app.addEventListener("click", (e) => {
	const target = e.target;

	// Dashboard: open category
	const catCard = target.closest?.(".category-card");
	if (catCard) {
		const id = catCard.getAttribute("data-category");
		if (id) goToCategory(id);
		return;
	}

	// Category: back
	if (target.id === "back-btn") {
		goToDashboard();
		return;
	}

	// Category: delete
	const delBtn = target.closest?.("[data-action='delete']");
	if (delBtn) {
		const card = delBtn.closest(".task-card");
		if (!card) return;
		const id = Number(card.getAttribute("data-id"));
		deleteTask(id);
		return;
	}

	// Category: toggle via label or checkbox
	const toggleEl = target.closest?.("[data-action='toggle'], .checkbox");
	if (toggleEl) {
		const card = toggleEl.closest(".task-card");
		if (!card) return;
		const id = Number(card.getAttribute("data-id"));
		toggleTask(id);
		return;
	}
});

// Keyboard accessibility for checkbox: Space/Enter
app.addEventListener("keydown", (e) => {
	const el = e.target;
	if (el && el.classList?.contains("checkbox") && (e.key === " " || e.key === "Enter")) {
		e.preventDefault();
		const card = el.closest(".task-card");
		if (!card) return;
		const id = Number(card.getAttribute("data-id"));
		toggleTask(id);
	}
});

// Add form submit
app.addEventListener("submit", (e) => {
	const form = e.target;
	if (form && form.id === "add-form") {
		e.preventDefault();
		const input = form.querySelector("#add-input");
		const text = input?.value || "";
		if (selectedCategoryId) {
			addTask(selectedCategoryId, text);
			if (input) input.value = "";
		}
	}
});

/* ----- Utilities ----- */

function escapeHTML(str) {
	return String(str)
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#039;");
}

/* ----- Init ----- */

loadState();
render();
