// The library is intentionally local-first: no account or server is required.
const STORAGE_KEY = "my-ebook-library-books-v1";
const STATUSES = ["Want to read", "Reading", "Finished"];

const elements = {
  list: document.querySelector("#book-list"),
  empty: document.querySelector("#empty-state"),
  search: document.querySelector("#search"),
  formatFilter: document.querySelector("#format-filter"),
  statusFilter: document.querySelector("#status-filter"),
  dialog: document.querySelector("#book-dialog"),
  form: document.querySelector("#book-form"),
  driveDialog: document.querySelector("#drive-dialog"),
  toast: document.querySelector("#toast"),
};

let books = loadBooks();
let toastTimer;

function loadBooks() {
  try {
    const savedBooks = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(savedBooks)
      ? savedBooks.filter((book) => book && typeof book.id === "string" && typeof book.title === "string")
      : [];
  } catch {
    showToast("Saved books could not be loaded. Your browser storage may be unavailable.");
    return [];
  }
}

function saveBooks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(books));
    return true;
  } catch {
    showToast("Couldn’t save changes. Check your browser’s available storage.");
    return false;
  }
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);
}

function formatDate(date) {
  if (!date) return "Not read yet";
  const parsedDate = new Date(`${date}T00:00:00`);
  return Number.isNaN(parsedDate.getTime())
    ? "Not read yet"
    : `Last read ${new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(parsedDate)}`;
}

function render() {
  const query = elements.search.value.trim().toLocaleLowerCase();
  const format = elements.formatFilter.value;
  const status = elements.statusFilter.value;
  const visibleBooks = books.filter((book) =>
    book.title.toLocaleLowerCase().includes(query)
    && (!format || book.format === format)
    && (!status || book.status === status));

  elements.list.innerHTML = visibleBooks.map((book) => {
    const progress = Math.max(0, Math.min(100, Number(book.progress) || 0));
    const bookFormat = ["PDF", "EPUB", "DOCX", "TXT"].includes(book.format) ? book.format : "Other";
    const safeLink = isSafeDriveLink(book.link) ? book.link : "";
    const statusOptions = STATUSES.map((option) =>
      `<option${option === book.status ? " selected" : ""}>${option}</option>`).join("");
    return `
      <article class="book-card" data-id="${escapeHtml(book.id)}">
        <div class="book-top">
          <div class="book-cover ${bookFormat.toLocaleLowerCase()}">${escapeHtml(bookFormat)}</div>
          <div class="book-main">
            <h3 class="book-title">${escapeHtml(book.title)}</h3>
            <p class="book-meta">${escapeHtml(bookFormat)}${book.size ? ` · ${escapeHtml(book.size)}` : ""}</p>
          </div>
          <div class="book-actions">
            <button class="small-button edit-book" type="button" aria-label="Edit ${escapeHtml(book.title)}">✎</button>
            <button class="small-button delete-book" type="button" aria-label="Delete ${escapeHtml(book.title)}">×</button>
          </div>
        </div>
        <div class="status-row">
          <label class="sr-only">Reading status for ${escapeHtml(book.title)}</label>
          <select class="status-select" data-field="status">${statusOptions}</select>
          <span class="last-read">${escapeHtml(formatDate(book.lastRead))}</span>
        </div>
        <div class="progress-label"><span>Reading progress</span><strong>${progress}%</strong></div>
        <div class="progress-track" role="progressbar" aria-label="Reading progress for ${escapeHtml(book.title)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}">
          <div class="progress-fill" style="width: ${progress}%"></div>
        </div>
        <div class="progress-control">
          <label class="sr-only" for="range-${escapeHtml(book.id)}">Update progress for ${escapeHtml(book.title)}</label>
          <input id="range-${escapeHtml(book.id)}" data-field="progress" type="range" min="0" max="100" value="${progress}">
          <label class="sr-only" for="number-${escapeHtml(book.id)}">Progress percentage</label>
          <input id="number-${escapeHtml(book.id)}" data-field="progress-number" type="number" min="0" max="100" value="${progress}">
          <span>%</span>
        </div>
        <div class="card-footer">
          ${safeLink
            ? `<a class="button button-outline" href="${escapeHtml(safeLink)}" target="_blank" rel="noopener noreferrer">Open in Drive ↗</a>`
            : '<span class="button button-outline" aria-label="No Drive link added">No Drive link</span>'}
          <button class="button button-primary edit-book" type="button">Edit details</button>
        </div>
        <p class="card-hint">Read this ${escapeHtml(bookFormat)} in Google Drive or a compatible viewer.</p>
      </article>`;
  }).join("");

  elements.empty.hidden = visibleBooks.length > 0;
  elements.list.hidden = visibleBooks.length === 0;
  const noBooks = books.length === 0;
  document.querySelector("#empty-title").textContent = noBooks ? "Your bookshelf is waiting" : "No books match those filters";
  document.querySelector("#empty-copy").textContent = noBooks
    ? "Add your first ebook to start keeping track of your reading."
    : "Try another title or change your filters to find a book.";
  document.querySelector("#empty-add").hidden = !noBooks;
  document.querySelector("#books-count").textContent = `${books.length} ${books.length === 1 ? "book" : "books"} in your library`;
  document.querySelector("#total-count").textContent = books.length;
  document.querySelector("#reading-count").textContent = books.filter((book) => book.status === "Reading").length;
  document.querySelector("#finished-count").textContent = books.filter((book) => book.status === "Finished").length;
  const average = books.length
    ? Math.round(books.reduce((sum, book) => sum + (Number(book.progress) || 0), 0) / books.length)
    : 0;
  document.querySelector("#average-progress").textContent = `${average}%`;
}

function isSafeDriveLink(value) {
  try {
    const link = new URL(value);
    return link.protocol === "https:" && (link.hostname === "drive.google.com" || link.hostname === "docs.google.com");
  } catch {
    return false;
  }
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => elements.toast.classList.remove("visible"), 3000);
}

function openBookDialog(book) {
  elements.form.reset();
  document.querySelector("#book-id").value = book?.id || "";
  document.querySelector("#dialog-title").textContent = book ? "Edit book" : "Add a book";
  document.querySelector("#book-title").value = book?.title || "";
  document.querySelector("#book-format").value = book?.format || "PDF";
  document.querySelector("#book-size").value = book?.size || "";
  document.querySelector("#book-link").value = book?.link || "";
  document.querySelector("#book-status").value = book?.status || "Want to read";
  document.querySelector("#book-progress").value = book?.progress ?? 0;
  elements.dialog.showModal();
  document.querySelector("#book-title").focus();
}

function updateBook(book, values) {
  Object.assign(book, values, { lastRead: new Date().toISOString().slice(0, 10) });
  saveBooks();
  render();
}

document.querySelector("#add-book").addEventListener("click", () => openBookDialog());
document.querySelector("#empty-add").addEventListener("click", () => openBookDialog());
document.querySelector("#search").addEventListener("input", render);
document.querySelector("#format-filter").addEventListener("change", render);
document.querySelector("#status-filter").addEventListener("change", render);
document.querySelector("#close-dialog").addEventListener("click", () => elements.dialog.close());
document.querySelector("#cancel-dialog").addEventListener("click", () => elements.dialog.close());
document.querySelector("#connect-drive").addEventListener("click", () => elements.driveDialog.showModal());
document.querySelector("#close-drive-dialog").addEventListener("click", () => elements.driveDialog.close());
document.querySelector("#done-drive-dialog").addEventListener("click", () => elements.driveDialog.close());

elements.form.addEventListener("submit", (event) => {
  event.preventDefault();
  const id = document.querySelector("#book-id").value;
  const title = document.querySelector("#book-title").value.trim();
  const link = document.querySelector("#book-link").value.trim();
  if (link && !isSafeDriveLink(link)) {
    showToast("Use a secure Google Drive or Google Docs link.");
    return;
  }
  const progress = Math.max(0, Math.min(100, Number(document.querySelector("#book-progress").value) || 0));
  const values = {
    title,
    format: document.querySelector("#book-format").value,
    size: document.querySelector("#book-size").value.trim(),
    link,
    status: document.querySelector("#book-status").value,
    progress,
  };
  if (id) {
    const book = books.find((item) => item.id === id);
    if (book) Object.assign(book, values);
  } else {
    const hasBeenRead = values.progress > 0 || values.status !== "Want to read";
    books.unshift({
      id: crypto.randomUUID(),
      ...values,
      lastRead: hasBeenRead ? new Date().toISOString().slice(0, 10) : "",
    });
  }
  saveBooks();
  elements.dialog.close();
  render();
});

elements.list.addEventListener("click", (event) => {
  const card = event.target.closest(".book-card");
  if (!card) return;
  const book = books.find((item) => item.id === card.dataset.id);
  if (!book) return;
  if (event.target.closest(".edit-book")) openBookDialog(book);
  if (event.target.closest(".delete-book")) {
    if (window.confirm(`Remove “${book.title}” from your library?`)) {
      books = books.filter((item) => item.id !== book.id);
      saveBooks();
      render();
    }
  }
});

elements.list.addEventListener("change", (event) => {
  const card = event.target.closest(".book-card");
  const field = event.target.dataset.field;
  if (!card || !field) return;
  const book = books.find((item) => item.id === card.dataset.id);
  if (!book) return;
  if (field === "status") updateBook(book, { status: event.target.value });
  if (field === "progress" || field === "progress-number") {
    const progress = Math.max(0, Math.min(100, Number(event.target.value) || 0));
    updateBook(book, { progress });
  }
});

render();
