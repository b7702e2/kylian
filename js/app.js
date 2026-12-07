// Menu and screen routing.
(function () {
  // Each game source: its inventory, where flag images live, and whether levels apply.
  const SOURCES = {
    countries: { items: () => window.COUNTRIES, flagDir: "flags/", levels: true },
    regions: { items: () => window.REGIONS, flagDir: "flags/regions/", levels: true },
    // Odd flag: plain-design countries only (no coat of arms or emblems). No levels.
    odd: { items: () => window.COUNTRIES.filter(c => !c.emblem), flagDir: "flags/", levels: false },
  };

  const state = { source: "countries", level: 1 };
  const countInput = document.getElementById("count");
  const capHint = document.getElementById("cap-hint");
  const levelRow = document.getElementById("level-row");

  // Maximum questions = flags available for the chosen source (and level, where it applies),
  // so no flag repeats within one game.
  function cap() {
    const source = SOURCES[state.source];
    const items = source.items();
    return source.levels ? Data.byLevel(items, state.level).length : items.length;
  }

  // Auto-correct the number: below 1 becomes 1, above the cap becomes the cap.
  function clampCount() {
    const max = cap();
    let n = Math.floor(Number(countInput.value));
    if (!Number.isFinite(n) || n < 1) n = 1;
    if (n > max) n = max;
    countInput.value = n;
    countInput.max = max;
    capHint.textContent = `(max ${max})`;
    return n;
  }

  // Chip groups: data-source and data-level. Selecting one updates the state and the view.
  function bindChips(attr, key, convert) {
    document.querySelectorAll(`[data-${attr}]`).forEach(chip =>
      chip.addEventListener("click", () => {
        state[key] = convert(chip.dataset[attr]);
        document.querySelectorAll(`[data-${attr}]`).forEach(c => c.classList.toggle("active", c === chip));
        updateView();
      })
    );
  }

  // Hide the level chips for modes that don't use them, and refresh the question cap.
  function updateView() {
    levelRow.classList.toggle("hidden", !SOURCES[state.source].levels);
    clampCount();
  }

  bindChips("source", "source", v => v);
  bindChips("level", "level", Number);

  countInput.addEventListener("change", clampCount);
  countInput.addEventListener("blur", clampCount);
  updateView();

  function launch() {
    const source = SOURCES[state.source];
    const config = {
      items: source.items(),
      flagDir: source.flagDir,
      level: state.level,
      count: clampCount(),
    };
    const onExit = action => (action === "again" ? launch() : UI.show("screen-menu"));
    if (state.source === "odd") OddFlagGame.start(config, onExit);
    else QuizGame.start(config, onExit);
  }

  document.getElementById("start").addEventListener("click", launch);
  document.getElementById("learn").addEventListener("click", () =>
    LearningMode.start(() => UI.show("screen-menu")));
})();
