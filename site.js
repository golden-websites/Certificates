const navigationLinks = [...document.querySelectorAll(".header-nav a")];
const navigationSections = navigationLinks
    .map((link) => document.querySelector(link.hash))
    .filter(Boolean);

function setCurrentSection(sectionId) {
    navigationLinks.forEach((link) => {
        const current = link.hash === `#${sectionId}`;
        link.classList.toggle("active", current);
        if (current) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
    });
}

navigationLinks.forEach((link) => {
    link.addEventListener("click", () => setCurrentSection(link.hash.slice(1)));
});

if ("IntersectionObserver" in window) {
    const visibleSections = new Map();
    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) visibleSections.set(entry.target.id, entry.boundingClientRect.top);
            else visibleSections.delete(entry.target.id);
        });

        const current = [...visibleSections.entries()].sort((a, b) => a[1] - b[1])[0];
        if (current) setCurrentSection(current[0]);
    }, { rootMargin: "-15% 0px -70% 0px", threshold: 0 });

    navigationSections.forEach((section) => observer.observe(section));
}

const dialog = document.querySelector("#certificate-dialog");
const preview = document.querySelector("#certificate-preview");
const caption = document.querySelector("#certificate-caption");
const counter = document.querySelector("#certificate-counter");
const triggers = [...document.querySelectorAll("[data-certificate]")];
let currentCertificate = -1;
let returnFocus = null;

function showCertificate(index) {
    if (!triggers.length) return;
    currentCertificate = (index + triggers.length) % triggers.length;
    const trigger = triggers[currentCertificate];
    const image = trigger.querySelector("img");
    const figure = trigger.closest("figure");

    preview.src = image.currentSrc || image.src;
    preview.alt = image.alt;
    caption.textContent = figure.querySelector("figcaption")?.textContent.trim() || image.alt;
    counter.textContent = `${currentCertificate + 1} / ${triggers.length}`;
}

triggers.forEach((trigger, index) => {
    trigger.addEventListener("click", () => {
        returnFocus = trigger;
        showCertificate(index);
        dialog.showModal();
        dialog.querySelector(".dialog-close").focus();
    });
});

dialog.querySelector(".dialog-close").addEventListener("click", () => dialog.close());
dialog.querySelector(".dialog-previous").addEventListener("click", () => showCertificate(currentCertificate - 1));
dialog.querySelector(".dialog-next").addEventListener("click", () => showCertificate(currentCertificate + 1));
dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
});
dialog.addEventListener("close", () => returnFocus?.focus());
dialog.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") {
        event.preventDefault();
        showCertificate(currentCertificate - 1);
    } else if (event.key === "ArrowRight") {
        event.preventDefault();
        showCertificate(currentCertificate + 1);
    }
});
