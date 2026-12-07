// Learning mode: browse all the flags, with filters and sorting. No scoring.
const LearningMode = {
  CONTINENTS: ["All", "Africa", "Asia", "Europe", "North America", "South America", "Oceania"],
  SOURCES: {
    countries: { label: "Countries", items: () => window.COUNTRIES, flagDir: "flags/" },
    regions: { label: "US, Canada & UK regions", items: () => window.REGIONS, flagDir: "flags/regions/" },
  },

  start(onExit) {
    this.onExit = onExit;
    this.state = { source: "countries", continent: "All", sort: "name", query: "" };
    this.render();
  },

  // The flags that match the current filters, in the chosen order.
  visibleItems() {
    const { source, continent, sort, query } = this.state;
    const q = query.trim().toLowerCase();
    let items = this.SOURCES[source].items().filter(item =>
      (continent === "All" || item.continent === continent) &&
      (!q || item.name.toLowerCase().includes(q))
    );
    const byName = (a, b) => a.name.localeCompare(b.name);
    if (sort === "name-desc") items = items.sort((a, b) => byName(b, a));
    else if (sort === "continent") items = items.sort((a, b) => a.continent.localeCompare(b.continent) || byName(a, b));
    else if (sort === "population") {
      // Regions have no population figures; they fall back to name order.
      items = items.sort((a, b) => (b.population ?? -1) - (a.population ?? -1) || byName(a, b));
    } else items = items.sort(byName);
    return items;
  },

  render() {
    const root = document.getElementById("screen-game");
    root.replaceChildren();
    UI.show("screen-game");

    const { source, continent, sort } = this.state;
    const search = UI.el("input", {
      type: "search", placeholder: "Search by name", class: "learn-search", value: this.state.query,
      oninput: e => { this.state.query = e.target.value; this.renderGrid(grid, count); },
    });
    const sortSelect = UI.el("select", { class: "learn-select", onchange: e => { this.state.sort = e.target.value; this.renderGrid(grid, count); } },
      ...[["name", "A to Z"], ["name-desc", "Z to A"], ["continent", "By continent"], ["population", "Largest population"]]
        .map(([v, label]) => UI.el("option", { value: v }, label)));
    sortSelect.value = sort;
    const count = UI.el("p", { class: "sub learn-count" });
    const grid = UI.el("div", { class: "learn-grid" });

    root.append(
      UI.el("div", { class: "topbar" },
        UI.el("button", { class: "btn small", onclick: () => this.onExit() }, "Back to menu"),
        UI.el("span", {}, "Learn the flags")),
      UI.el("div", { class: "card learn-controls" },
        UI.el("div", { class: "row" },
          ...Object.entries(this.SOURCES).map(([key, s]) =>
            UI.el("button", {
              class: "chip" + (key === source ? " active" : ""),
              onclick: () => { this.state.source = key; this.state.continent = "All"; this.render(); },
            }, s.label))),
        source === "countries"
          ? UI.el("div", { class: "row" },
              ...this.CONTINENTS.map(c =>
                UI.el("button", {
                  class: "chip" + (c === continent ? " active" : ""),
                  onclick: () => { this.state.continent = c; this.render(); },
                }, c)))
          : UI.el("div", { class: "row" }, UI.el("span", { class: "sub" }, "Showing the 68 US, Canada and UK regions")),
        UI.el("div", { class: "row" }, search, sortSelect)),
      count,
      grid
    );
    this.renderGrid(grid, count);
  },

  renderGrid(grid, count) {
    const items = this.visibleItems();
    const dir = this.SOURCES[this.state.source].flagDir;
    count.textContent = `${items.length} flag${items.length === 1 ? "" : "s"}`;
    grid.replaceChildren(...items.map(item =>
      UI.el("div", { class: "learn-card" },
        UI.el("img", { src: `${dir}${item.code}.svg`, alt: item.name, loading: "lazy" }),
        UI.el("div", { class: "learn-name" }, item.name),
        UI.el("div", { class: "learn-meta" }, item.continent || ""))
    ));
  },
};
