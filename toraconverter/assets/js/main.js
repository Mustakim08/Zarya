
// ========================================
// TORA CONVERTER - MAIN JAVASCRIPT
// Created by Fajar Mustakim
// ========================================

const searchForm = document.querySelector("#toolSearch");
const searchInput = document.querySelector("#searchInput");
const toolCards = [...document.querySelectorAll(".tool-card")];
const tabs = [...document.querySelectorAll(".tab")];
const emptyState = document.querySelector("#noResults");

let activeFilter = "all";

// PENCARIAN DAN FILTER
function filterTools() {
    const query = (searchInput?.value || "").trim().toLowerCase();
    let visible = 0;

    toolCards.forEach(card => {
        const categoryMatch =
            activeFilter === "all" ||
            card.dataset.category === activeFilter;

        const searchMatch =
            !query ||
            `${card.dataset.name} ${card.innerText}`
                .toLowerCase()
                .includes(query);

        const show = categoryMatch && searchMatch;

        card.hidden = !show;

        if (show) visible++;
    });

    if (emptyState) {
        emptyState.hidden = visible !== 0;
    }
}

searchForm?.addEventListener("submit", event => {
    event.preventDefault();

    document.querySelector("#tools")
        ?.scrollIntoView({ behavior: "smooth" });

    filterTools();
});

searchInput?.addEventListener("input", filterTools);

// FILTER KATEGORI
tabs.forEach(tab => {
    tab.addEventListener("click", () => {
        activeFilter = tab.dataset.filter;

        tabs.forEach(item => {
            item.classList.toggle("active", item === tab);
        });

        filterTools();
    });
});

// LINK FILTER PADA FOOTER
document.querySelectorAll("[data-footer-filter]").forEach(link => {
    link.addEventListener("click", () => {
        activeFilter = link.dataset.footerFilter;

        tabs.forEach(tab => {
            tab.classList.toggle(
                "active",
                tab.dataset.filter === activeFilter
            );
        });

        filterTools();
    });
});

// MENU NAVIGASI HP
const menuToggle = document.querySelector("#menuToggle");
const mainNav = document.querySelector("#mainNav");

menuToggle?.addEventListener("click", () => {
    const isOpen = mainNav.classList.toggle("open");

    menuToggle.setAttribute("aria-expanded", String(isOpen));
});

mainNav?.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
        mainNav.classList.remove("open");
        menuToggle?.setAttribute("aria-expanded", "false");
    });
});

// TAHUN OTOMATIS
const year = document.querySelector("#year, #currentYear");

if (year) {
    year.textContent = new Date().getFullYear();
}

document.addEventListener("keydown", e => {
    if (e.key === "Escape" && mainNav?.classList.contains("open")) { menuToggle.click(); menuToggle.focus(); }
});
