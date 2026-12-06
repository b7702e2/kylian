// Flag quiz: show a flag, pick its name from 4 choices.
// Used for any inventory: config = { items, flagDir, level, count }.
const QuizGame = {
  start(config, onExit) {
    this.onExit = onExit;
    this.flagDir = config.flagDir;
    // Each flag appears at most once; count is already capped to the flags available at this level.
    this.questions = Data.pick(Data.byLevel(config.items, config.level), config.count);
    this.pool = config.items; // wrong answers come from the whole inventory
    this.index = 0;
    this.score = 0;
    this.render();
  },

  render() {
    const root = document.getElementById("screen-game");
    root.replaceChildren();
    UI.show("screen-game");

    if (this.index >= this.questions.length) return this.renderResult(root);

    const item = this.questions[this.index];
    const options = Data.shuffle([item, ...Data.pick(this.pool, 3, item)]);

    const buttons = options.map(opt =>
      UI.el("button", { class: "btn", onclick: e => this.answer(opt, item, e.target, buttons, root) }, opt.name)
    );

    root.append(
      UI.el("div", { class: "topbar" },
        UI.el("span", {}, `Question ${this.index + 1} / ${this.questions.length}`),
        UI.el("span", {}, `Score ${this.score}`)),
      UI.el("div", { class: "flag-box" },
        UI.el("img", { src: `${this.flagDir}${item.code}.svg`, alt: "Flag" })),
      UI.el("div", { class: "choices" }, ...buttons)
    );
  },

  // Correct: highlight green and move on by itself.
  // Wrong: highlight the wrong pick in red and the right one in green, then wait for "Next question"
  // so the child has time to see which one was correct.
  answer(chosen, correct, button, buttons, root) {
    buttons.forEach(b => (b.disabled = true));
    if (chosen === correct) {
      this.score++;
      button.classList.add("good");
      setTimeout(() => this.next(), 900);
    } else {
      button.classList.add("bad");
      buttons.find(b => b.textContent === correct.name).classList.add("good");
      root.append(
        UI.el("button", { class: "btn primary next", onclick: () => this.next() }, "Next question")
      );
    }
  },

  next() {
    this.index++;
    this.render();
  },

  renderResult(root) {
    root.append(
      UI.el("p", { class: "result" }, `${this.score} / ${this.questions.length}`),
      UI.el("p", { class: "sub" }, this.score >= 8 ? "Flag master!" : this.score >= 5 ? "Nice job!" : "Keep practicing!"),
      UI.el("button", { class: "btn primary", onclick: () => this.onExit("again") }, "Play again"),
      UI.el("button", { class: "btn", onclick: () => this.onExit("menu") }, "Menu")
    );
  },
};
