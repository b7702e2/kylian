// "Odd flag": show 3 real flags and 1 fake, the child picks the fake.
// The fake is generated in the browser from a real plain flag (no emblems). Each fake uses one tactic:
//   stretch: wrong proportions        swap:    two colors trade places
//   shade:   one color is a clearly different shade
//   palette: one color is replaced with a different standard flag color
//   shift:   one part of the design is moved out of place
//   missing: one part of the design is gone (the explanation names its color)
//   dot:     an extra dot is added
//   flip:    mirrored left-right or top-bottom (only when the flag really changes)
//   rotate:  upside down (only when the flag really changes)
// Only plain-design flags are used (see emblem tags in data/countries.js).
const OddFlagGame = {
  MUTATIONS: ["stretch", "swap", "shade", "palette", "shift", "missing", "dot", "flip", "rotate"],
  REFLECTIONS: ["flip", "rotate"],
  // Common flag colors, used for palette and dot tactics.
  PALETTE: ["#012169", "#003893", "#ce1126", "#007a3d", "#fcd116", "#000000", "#ffffff", "#ff8c00"],
  NAMED: { red: "#ff0000", white: "#ffffff", black: "#000000", blue: "#0000ff", green: "#008000", yellow: "#ffff00" },
  // Rough names for the colors kids see on flags, used in explanations.
  COLOR_NAMES: [
    ["white", [255, 255, 255]], ["black", [0, 0, 0]], ["red", [206, 17, 38]], ["dark blue", [1, 33, 105]],
    ["blue", [0, 56, 147]], ["light blue", [0, 150, 220]], ["green", [0, 122, 61]], ["yellow", [252, 209, 22]],
    ["orange", [255, 140, 0]], ["brown", [120, 70, 40]], ["gray", [128, 128, 128]],
  ],
  MIN_COLOR_GAP: 90, // RGB distance a changed color must have from the original, so the change is visible
  NS: "http://www.w3.org/2000/svg",

  start(config, onExit) {
    this.onExit = onExit;
    this.parser = new DOMParser();
    this.serializer = new XMLSerializer();
    this.items = config.items;
    this.total = config.count;
    // Canonical text of every real flag, so a fake that happens to equal a real flag is rejected.
    this.canonical = new Set(this.items.map(item => this.canon(FLAG_SVG[item.code])));
    this.flipsAvailable = true; // turns false if the browser blocks the pixel check needed for flips
    this.canvasOk = true; // turns false if the browser blocks all pixel checks
    this.signatures = new Map(); // code -> small pixel grid of each real flag
    this.lastKind = null;
    this.index = 0;
    this.score = 0;
    this.urls = [];
    this.prepare().then(() => this.render());
  },

  // Pixel grid of every real flag, so a fake that looks like another real flag can be rejected.
  async prepare() {
    for (const item of this.items) {
      const grid = await this.raster(FLAG_SVG[item.code]);
      if (!grid) { this.canvasOk = false; return; }
      this.signatures.set(item.code, grid);
    }
  },

  // Small pixel grid of an SVG, or null if the browser blocks reading it.
  async raster(svgText) {
    try {
      const img = await this.loadImage(svgText);
      const W = 32, H = 24;
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, W, H);
      return ctx.getImageData(0, 0, W, H).data;
    } catch (e) {
      return null;
    }
  },

  // True if two pixel grids look the same to a child (average color difference per pixel is small).
  sameLook(a, b) {
    let diff = 0;
    for (let i = 0; i < a.length; i += 4) {
      diff += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
    }
    return diff / (a.length / 4) < 24;
  },

  canon(svgText) {
    return this.serializer.serializeToString(this.parser.parseFromString(svgText, "image/svg+xml"));
  },

  // Build one fake from the given real flag. Returns { svg, kind, detail }, or null if no valid change was found.
  async makeFake(code) {
    for (let attempt = 0; attempt < 40; attempt++) {
      const kind = this.pickKind();
      const doc = this.parser.parseFromString(FLAG_SVG[code], "image/svg+xml");
      const detail = this.mutate(doc, kind);
      if (!detail) continue;
      const svg = this.serializer.serializeToString(doc);
      if (this.canonical.has(svg)) continue;
      if (this.REFLECTIONS.includes(kind)) {
        // The flip must change the flag. If the flag looks the same mirrored, this flip is not a fair fake.
        const same = await this.looksSymmetric(FLAG_SVG[code], detail.flip);
        if (same === null) { this.flipsAvailable = false; continue; }
        if (same) continue;
      }
      // Text can differ while the picture is the same as another flag (e.g. a color swap that gives a real flag).
      // Compare the rendered picture against every real flag.
      if (this.canvasOk) {
        const grid = await this.raster(svg);
        if (!grid) { this.canvasOk = false; continue; }
        if ([...this.signatures.values()].some(other => this.sameLook(grid, other))) continue;
      }
      this.lastKind = kind;
      return { svg, kind, detail };
    }
    return null;
  },

  // Random tactic, never the same one twice in a row, so the variety stays high.
  // If the browser blocks the pixel checks, only the two tactics that can never make another real flag are used.
  pickKind() {
    const allowed = this.canvasOk ? this.MUTATIONS : ["stretch", "shade"];
    const options = allowed.filter(k =>
      k !== this.lastKind && (this.flipsAvailable || !this.REFLECTIONS.includes(k)));
    return Data.shuffle(options)[0];
  },

  // Draws the flag and its mirror image on small canvases and compares the pixels.
  // Returns true if they match (the flip would not be visible), false if they differ, null if the browser blocks the check.
  async looksSymmetric(svgText, flip) {
    try {
      const img = await this.loadImage(svgText);
      const W = 64, H = 48;
      const pixels = transform => {
        const canvas = document.createElement("canvas");
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext("2d");
        ctx.setTransform(...transform);
        ctx.drawImage(img, 0, 0, W, H);
        return ctx.getImageData(0, 0, W, H).data;
      };
      const original = pixels([1, 0, 0, 1, 0, 0]);
      const flipped = pixels(
        flip === "h" ? [-1, 0, 0, 1, W, 0] : flip === "v" ? [1, 0, 0, -1, 0, H] : [-1, 0, 0, -1, W, H]
      );
      let diff = 0;
      for (let i = 0; i < original.length; i += 4) {
        diff += Math.abs(original[i] - flipped[i]) + Math.abs(original[i + 1] - flipped[i + 1]) + Math.abs(original[i + 2] - flipped[i + 2]);
      }
      return diff / (W * H) < 12; // average color difference per pixel, summed over the RGB channels
    } catch (e) {
      return null;
    }
  },

  loadImage(svgText) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(new Blob([svgText], { type: "image/svg+xml" }));
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("image failed to load")); };
      img.src = url;
    });
  },

  // "#rgb", "#rrggbb" or a few named colors -> [r, g, b]. Returns null for anything else.
  toRgb(color) {
    if (!color) return null;
    if (this.NAMED[color]) color = this.NAMED[color];
    if (!/^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(color)) return null;
    let h = color.slice(1);
    if (h.length === 3) h = h.split("").map(c => c + c).join("");
    return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16));
  },

  toHex(rgb) {
    return "#" + rgb.map(c => Math.round(c).toString(16).padStart(2, "0")).join("");
  },

  distance(a, b) {
    return Math.sqrt(a.reduce((s, c, i) => s + (c - b[i]) ** 2, 0));
  },

  colorName(color) {
    const rgb = this.toRgb(color);
    if (!rgb) return null;
    let best = null, bestDistance = Infinity;
    for (const [name, c] of this.COLOR_NAMES) {
      const d = this.distance(rgb, c);
      if (d < bestDistance) { best = name; bestDistance = d; }
    }
    return best;
  },

  // Fill of an element, or the nearest ancestor's fill (children inherit from groups).
  effectiveFill(el) {
    for (let node = el; node && node.getAttribute; node = node.parentNode) {
      if (node.hasAttribute("fill")) return node.getAttribute("fill");
    }
    return null;
  },

  // Every element with a fill, groups included.
  painted(root) {
    return [...root.querySelectorAll("[fill]")].filter(el => el.getAttribute("fill") !== "none");
  },

  // Paths that are not the first one (the first is usually the background).
  movable(root) {
    return [...root.querySelectorAll("path")].slice(1).filter(el => el.hasAttribute("fill") && !el.hasAttribute("transform"));
  },

  // Applies the tactic to the SVG document. Returns a detail object (truthy) when it changed something, else false.
  mutate(doc, kind) {
    const root = doc.documentElement;

    if (kind === "stretch") {
      // Real flags are 4:3 (about 1.33). These ratios are all at least 25% away from that, so the change is visible.
      const [w, h] = Data.shuffle([[640, 356], [640, 640], [640, 853]])[0]; // ratios 1.8, 1.0, 0.75
      root.setAttribute("width", w);
      root.setAttribute("height", h);
      root.setAttribute("preserveAspectRatio", "none");
      return {};
    }

    if (kind === "flip" || kind === "rotate") {
      const flip = kind === "rotate" ? "r" : (Math.random() < 0.5 ? "h" : "v");
      const matrix = flip === "h" ? "matrix(-1 0 0 1 640 0)"
        : flip === "v" ? "matrix(1 0 0 -1 0 480)"
        : "matrix(-1 0 0 -1 640 480)";
      const g = doc.createElementNS(this.NS, "g");
      while (root.firstChild) g.appendChild(root.firstChild);
      g.setAttribute("transform", matrix);
      root.appendChild(g);
      return { flip };
    }

    const painted = this.painted(root);

    if (kind === "swap") {
      const colors = [...new Set(painted.map(el => el.getAttribute("fill")))];
      if (colors.length < 2) return false;
      const [a, b] = Data.shuffle(colors);
      painted.forEach(el => {
        const f = el.getAttribute("fill");
        if (f === a) el.setAttribute("fill", b);
        else if (f === b) el.setAttribute("fill", a);
      });
      return {};
    }

    if (kind === "shade") {
      const candidates = painted.filter(el => this.toRgb(el.getAttribute("fill")));
      if (!candidates.length) return false;
      const el = candidates[Math.floor(Math.random() * candidates.length)];
      const rgb = this.toRgb(el.getAttribute("fill"));
      const avg = rgb.reduce((s, c) => s + c, 0) / 3;
      // Bright colors go clearly darker, dark colors clearly lighter.
      const target = avg > 128 ? rgb.map(c => c * 0.6) : rgb.map(c => c + (255 - c) * 0.5);
      if (this.distance(rgb, target) < this.MIN_COLOR_GAP) return false;
      el.setAttribute("fill", this.toHex(target));
      return {};
    }

    if (kind === "palette") {
      const used = painted.map(el => this.toRgb(el.getAttribute("fill"))).filter(Boolean);
      const old = painted.find(el => this.toRgb(el.getAttribute("fill")));
      if (!old) return false;
      const oldColor = old.getAttribute("fill");
      const choices = this.PALETTE.filter(p => used.every(u => this.distance(u, this.toRgb(p)) >= this.MIN_COLOR_GAP));
      if (!choices.length) return false;
      const replacement = choices[Math.floor(Math.random() * choices.length)];
      painted.forEach(el => { if (el.getAttribute("fill") === oldColor) el.setAttribute("fill", replacement); });
      return {};
    }

    if (kind === "shift") {
      const candidates = this.movable(root);
      if (!candidates.length) return false;
      const el = candidates[Math.floor(Math.random() * candidates.length)];
      const [dx, dy] = Data.shuffle([[40, 0], [-40, 0], [0, 40], [0, -40]])[0];
      el.setAttribute("transform", `translate(${dx} ${dy})`);
      return {};
    }

    if (kind === "missing") {
      const candidates = this.movable(root);
      if (!candidates.length) return false;
      const el = candidates[Math.floor(Math.random() * candidates.length)];
      const part = this.colorName(this.effectiveFill(el));
      el.remove();
      return { part };
    }

    if (kind === "dot") {
      const used = painted.map(el => this.toRgb(el.getAttribute("fill"))).filter(Boolean);
      const choices = this.PALETTE.filter(p => used.every(u => this.distance(u, this.toRgb(p)) >= this.MIN_COLOR_GAP));
      if (!choices.length) return false;
      const dot = doc.createElementNS(this.NS, "circle");
      dot.setAttribute("cx", 120 + Math.floor(Math.random() * 400));
      dot.setAttribute("cy", 90 + Math.floor(Math.random() * 300));
      dot.setAttribute("r", 30 + Math.floor(Math.random() * 25));
      dot.setAttribute("fill", choices[Math.floor(Math.random() * choices.length)]);
      root.appendChild(dot);
      return {};
    }

    return false;
  },

  // Kid-friendly explanation of what was changed in the fake.
  explain(kind, baseName, detail) {
    const of = `This is ${baseName}'s flag, but `;
    switch (kind) {
      case "stretch": return of + "it is stretched out of shape. Its proportions are wrong.";
      case "swap": return `This is ${baseName}'s flag with two of its colors swapped.`;
      case "shade": return `This is ${baseName}'s flag with one color changed to a clearly different shade.`;
      case "palette": return of + "one of its colors has been replaced with another color.";
      case "shift": return of + "one part of the design has been moved out of place.";
      case "missing":
        return detail.part ? of + `the ${detail.part} part is missing.` : of + "one part of the design is missing.";
      case "dot": return of + "an extra dot has been added.";
      case "flip":
        return detail.flip === "h"
          ? of + "it is mirrored: the left and right sides are swapped."
          : of + "it is mirrored: the top and bottom are swapped.";
      default: return of + "it is upside down.";
    }
  },

  imageUrl(svgText) {
    const url = URL.createObjectURL(new Blob([svgText], { type: "image/svg+xml" }));
    this.urls.push(url);
    return url;
  },

  // One round: 3 real flags plus 1 fake made from a fourth real flag that is not shown.
  async makeRound() {
    for (;;) {
      const [a, b, c, base] = Data.shuffle(this.items).slice(0, 4);
      const fake = await this.makeFake(base.code);
      if (!fake) continue;
      return Data.shuffle([
        { svg: FLAG_SVG[a.code], fake: false, name: a.name },
        { svg: FLAG_SVG[b.code], fake: false, name: b.name },
        { svg: FLAG_SVG[c.code], fake: false, name: c.name },
        { svg: fake.svg, fake: true, note: this.explain(fake.kind, base.name, fake.detail) },
      ]);
    }
  },

  async render() {
    this.urls.forEach(url => URL.revokeObjectURL(url));
    this.urls = [];

    const root = document.getElementById("screen-game");
    root.replaceChildren();
    UI.show("screen-game");

    if (this.index >= this.total) return this.renderResult(root);

    root.append(UI.el("p", { class: "sub" }, "Making a flag..."));
    const options = await this.makeRound();
    root.replaceChildren();

    const tiles = options.map(opt => {
      // The caption stays hidden until the answers are revealed: the country name for real flags, the explanation for the fake.
      const caption = UI.el("div", { class: "caption hidden" });
      const btn = UI.el("button", { class: "btn tile", onclick: () => this.answer(opt, tiles, root) },
        UI.el("img", { src: this.imageUrl(opt.svg), alt: "Flag" }),
        caption);
      return { btn, opt, caption };
    });

    root.append(
      UI.el("div", { class: "topbar" },
        UI.el("span", {}, `Round ${this.index + 1} / ${this.total}`),
        UI.el("span", {}, `Score ${this.score}`)),
      UI.el("p", { class: "sub" }, "Which flag is fake?"),
      UI.el("div", { class: "choices tiles" }, ...tiles.map(t => t.btn))
    );
  },

  // Picking the fake: green. Picking a real flag: red, and the answers are revealed right away.
  // Either way the child can press "Show answers" (a lucky guess should still teach something) and then "Next".
  answer(opt, tiles, root) {
    tiles.forEach(t => (t.btn.disabled = true));
    const clicked = tiles.find(t => t.opt === opt).btn;

    if (opt.fake) {
      this.score++;
      clicked.classList.add("good");
      root.append(UI.el("button", { class: "btn reveal", onclick: e => { e.target.remove(); this.reveal(tiles); } }, "Show answers"));
    } else {
      clicked.classList.add("bad");
      this.reveal(tiles);
    }
    root.append(UI.el("button", { class: "btn primary next", onclick: () => this.next() }, "Next"));
  },

  // Names under the real flags, the explanation under the fake one.
  reveal(tiles) {
    tiles.forEach(t => {
      t.btn.classList.toggle("good", t.opt.fake);
      t.caption.textContent = t.opt.fake ? `FAKE. ${t.opt.note}` : t.opt.name;
      t.caption.classList.remove("hidden");
    });
  },

  next() {
    this.index++;
    this.render();
  },

  renderResult(root) {
    root.append(
      UI.el("p", { class: "result" }, `${this.score} / ${this.total}`),
      UI.el("p", { class: "sub" }, this.score >= this.total * 0.8 ? "Eagle eyes!" : this.score >= this.total / 2 ? "Nice job!" : "Keep looking closely!"),
      UI.el("button", { class: "btn primary", onclick: () => this.onExit("again") }, "Play again"),
      UI.el("button", { class: "btn", onclick: () => this.onExit("menu") }, "Menu")
    );
  },
};
