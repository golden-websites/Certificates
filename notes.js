const NOTES_URL = "PASTE_RAW_GIST_URL_HERE";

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
        const preview = documentRef.createElement("p");
        preview.className = "note-preview";
        preview.textContent = `${characters.slice(0, 180).join("").trimEnd()}…`;

        const details = documentRef.createElement("details");
        const summary = documentRef.createElement("summary");
        summary.textContent = "خواندن ادامه‌ی یادداشت";
        const fullText = documentRef.createElement("p");
        fullText.className = "note-full";
        fullText.textContent = text;
        details.append(summary, fullText);
        article.append(preview, details);
    }

    list.append(article);
}

export function renderNotes(data, documentRef = document) {
    const status = documentRef.querySelector("#notes-status");
    const currentStatus = documentRef.querySelector("#current-status");
    const currentStatusText = documentRef.querySelector("#current-status-text");
    const currentStatusDate = documentRef.querySelector("#current-status-date");
    const list = documentRef.querySelector("#notes-list");

    list.replaceChildren();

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

    const notes = sortNotes(payload.notes);
    notes.slice(0, 3).forEach((note) => addNote(note, list, documentRef));
    status.dataset.state = "ready";
    status.textContent = notes.length
        ? ""
        : "هنوز یادداشتی برای نمایش ثبت نشده است.";
    status.hidden = notes.length > 0;
}

function showNotesError(message, documentRef) {
    const status = documentRef.querySelector("#notes-status");
    const currentStatus = documentRef.querySelector("#current-status");
    const list = documentRef.querySelector("#notes-list");
    currentStatus.hidden = true;
    list.replaceChildren();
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

    try {
        const response = await fetcher(url, { cache: "no-store" });
        if (!response.ok) throw new Error(`Notes request failed (${response.status})`);
        const data = await response.json();
        renderNotes(data, documentRef);
    } catch (error) {
        const message = error instanceof SyntaxError
            ? "فایل یادداشت‌ها قالب JSON معتبر ندارد."
            : "یادداشت‌ها فعلاً در دسترس نیستند؛ بخش‌های دیگر سایت همچنان قابل استفاده‌اند.";
        showNotesError(message, documentRef);
    }
}

loadNotes();
