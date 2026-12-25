const NOTES_URL = "https://gist.githubusercontent.com/golden-websites/79c397ae7a5c08b018ac8bf26b95d37a/raw/notes.json";
let allNotes = [];
let showingAllNotes = false;
const viewAllButton = document.querySelector("#notes-view-all");

viewAllButton?.addEventListener("click", () => {
    showingAllNotes = !showingAllNotes;
    document.querySelectorAll("#notes-list .note-entry").forEach((note, index) => {
        note.hidden = !showingAllNotes && index >= 3;
    });
    viewAllButton.setAttribute("aria-expanded", String(showingAllNotes));
    viewAllButton.textContent = showingAllNotes
        ? "نمایش یادداشت‌های تازه‌تر"
        : "نمایش همه‌ی یادداشت‌ها";
});

export function sortNotes(notes) {
    if (!Array.isArray(notes)) return [];

    return notes
        .filter((note) => note && typeof note === "object" && !Array.isArray(note))
        .filter((note) => typeof note.title === "string" && note.title.trim())
        .filter((note) => typeof note.text === "string" && note.text.trim())
        .map((note, index) => ({ note, index }))
        .sort((a, b) => {
            const dateDifference = validDateTimestamp(b.note.date) - validDateTimestamp(a.note.date);
            return dateDifference || a.index - b.index;
        })
        .map(({ note }) => note);
}

function validDateTimestamp(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return 0;
    const timestamp = Date.parse(`${value}T00:00:00Z`);
    return Number.isNaN(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== value ? 0 : timestamp;
}

function displayDate(value) {
    const timestamp = validDateTimestamp(value);
    if (!timestamp) return "";
    return new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeZone: "UTC" }).format(timestamp);
}

function addNote(note, list, documentRef) {
    const article = documentRef.createElement("article");
    article.className = "note-entry";

    const date = displayDate(note.date);
    if (date) {
        const time = documentRef.createElement("time");
        time.className = "note-date";
        time.dateTime = note.date;
        time.textContent = date;
        article.append(time);
    }

    const title = documentRef.createElement("h3");
    title.textContent = note.title.trim();
    article.append(title);

    const text = note.text.trim();
    const characters = Array.from(text);
    if (characters.length <= 180) {
        const paragraph = documentRef.createElement("p");
        paragraph.className = "note-preview";
        paragraph.textContent = text;
        article.append(paragraph);
    } else {
        const previewText = `${characters.slice(0, 180).join("").trimEnd()}…`;
        const paragraph = documentRef.createElement("p");
        paragraph.className = "note-preview";
        paragraph.textContent = previewText;

        const toggle = documentRef.createElement("button");
        toggle.className = "note-toggle";
        toggle.type = "button";
        toggle.setAttribute("aria-expanded", "false");
        toggle.textContent = "خواندن ادامه‌ی یادداشت";
        toggle.addEventListener("click", () => {
            const expanded = toggle.getAttribute("aria-expanded") !== "true";
            paragraph.textContent = expanded ? text : previewText;
            toggle.setAttribute("aria-expanded", String(expanded));
            toggle.textContent = expanded ? "بستن یادداشت" : "خواندن ادامه‌ی یادداشت";
        });

        article.append(paragraph, toggle);
    }

    list.append(article);
    return article;
}

export function renderNotes(data, documentRef = document) {
    const status = documentRef.querySelector("#notes-status");
    const currentStatus = documentRef.querySelector("#current-status");
    const currentStatusText = documentRef.querySelector("#current-status-text");
    const currentStatusDate = documentRef.querySelector("#current-status-date");
    const list = documentRef.querySelector("#notes-list");
    const viewAllButton = documentRef.querySelector("#notes-view-all");

    list.replaceChildren();
    allNotes = [];
    showingAllNotes = false;

    const payload = data && typeof data === "object" && !Array.isArray(data) ? data : {};
    const focus = typeof payload.status === "string" ? payload.status.trim() : "";
    if (focus) {
        currentStatusText.textContent = focus;
        currentStatus.hidden = false;
        const updatedAt = displayDate(payload.updatedAt);
        currentStatusDate.hidden = !updatedAt;
        currentStatusDate.textContent = updatedAt ? `به‌روزرسانی: ${updatedAt}` : "";
        currentStatusDate.dateTime = updatedAt ? payload.updatedAt : "";
    } else {
        currentStatus.hidden = true;
        currentStatusText.textContent = "";
        currentStatusDate.hidden = true;
        currentStatusDate.textContent = "";
        currentStatusDate.removeAttribute("datetime");
    }

    allNotes = sortNotes(payload.notes);
    allNotes.forEach((note, index) => {
        const article = addNote(note, list, documentRef);
        article.hidden = index >= 3;
    });
    status.dataset.state = "ready";
    status.textContent = allNotes.length
        ? ""
        : "هنوز یادداشتی برای نمایش ثبت نشده است.";
    status.hidden = allNotes.length > 0;
    viewAllButton.hidden = allNotes.length <= 3;
    viewAllButton.setAttribute("aria-expanded", "false");
    viewAllButton.textContent = "نمایش همه‌ی یادداشت‌ها";
}

function showNotesError(message, documentRef) {
    const status = documentRef.querySelector("#notes-status");
    const currentStatus = documentRef.querySelector("#current-status");
    const list = documentRef.querySelector("#notes-list");
    currentStatus.hidden = true;
    documentRef.querySelector("#current-status-text").textContent = "";
    documentRef.querySelector("#current-status-date").hidden = true;
    list.replaceChildren();
    allNotes = [];
    showingAllNotes = false;
    const viewAllButton = documentRef.querySelector("#notes-view-all");
    viewAllButton.hidden = true;
    viewAllButton.setAttribute("aria-expanded", "false");
    status.hidden = false;
    status.dataset.state = "error";
    status.textContent = message;
}

export async function loadNotes({
    url = NOTES_URL,
    fetcher = (...args) => fetch(...args),
    documentRef = document,
} = {}) {
    if (!url || url === "PASTE_RAW_GIST_URL_HERE") {
        showNotesError("برای نمایش یادداشت‌ها، نشانی خام فایل Gist هنوز تنظیم نشده است.", documentRef);
        return;
    }

    let response;
    try {
        const requestUrl = new URL(url);
        requestUrl.searchParams.set("t", String(Date.now()));
        response = await fetcher(requestUrl, { cache: "no-store" });
    } catch {
        showNotesError("یادداشت‌ها فعلاً در دسترس نیستند؛ بخش‌های دیگر سایت همچنان قابل استفاده‌اند.", documentRef);
        return;
    }

    if (!response.ok) {
        showNotesError("یادداشت‌ها فعلاً در دسترس نیستند؛ بخش‌های دیگر سایت همچنان قابل استفاده‌اند.", documentRef);
        return;
    }

    let data;
    try {
        data = await response.json();
    } catch (error) {
        const message = error instanceof SyntaxError
            ? "فایل یادداشت‌ها قالب JSON معتبر ندارد."
            : "یادداشت‌ها فعلاً در دسترس نیستند؛ بخش‌های دیگر سایت همچنان قابل استفاده‌اند.";
        showNotesError(message, documentRef);
        return;
    }

    renderNotes(data, documentRef);
}

loadNotes();
