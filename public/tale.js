// The story of a discovery: an old travel book opens over the mountain, with a painting of the place on the left and what happened there on the
// right. finds.js knows the stories, and main.js paints the picture. The world waits while it is open.
import { found as heard } from "./sound.js";
import { pad } from "./pads.js";
import { stroke } from "./strokes.js";
import { DISCOVERY, fill } from "./text.js";

const CROSS =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>';
// What colour the paint is behind each sort of story.
export const TONES = {
  History: "#b5482a",
  Legend: "#6b4bb0",
  Mystery: "#2f3a86",
  Wartime: "#5c6b3a",
  "Film and books": "#b0366a",
  Sport: "#1f7f9e",
  Nature: "#2f8a5e",
};
const make = (tag, props = {}, ...inside) => {
  const o = Object.assign(document.createElement(tag), props);
  o.append(...inside.filter(Boolean));
  return o;
};
let now = null;
export const tale = {
  // Whether somebody is reading.
  get on() {
    return !!now;
  },
  close: () => now?.(),
  // `find` is an entry of finds.js, `picture` a promise of a picture as a blob or null, and `n` of `of` discoveries here have been made, near
  // `place`. `done` is called when the book has been closed.
  open(find, { picture, n, of, place, done = () => {} }) {
    now?.();
    const from = document.activeElement,
      frame = make("figure", {}),
      shut = make("button", {
        type: "button",
        className: "away",
        innerHTML: CROSS,
        ariaLabel: DISCOVERY.close,
      }),
      on = make("button", {
        type: "button",
        className: "on",
        textContent: DISCOVERY.on,
      }),
      sort = make("span", { className: "sort", textContent: find.sort }),
      dabs = make(
        "div",
        { className: "dabs", ariaHidden: true },
        ...Array.from({ length: of }, (_, i) =>
          make("i", { className: i < n ? "have" : "" }),
        ),
      ),
      left = make(
        "div",
        { className: "leaf left" },
        make("div", { className: "paper" }),
        frame,
        make("p", {
          className: "under",
          textContent: fill(DISCOVERY.painted, { place }),
        }),
      ),
      right = make(
        "div",
        { className: "leaf right" },
        make("div", { className: "paper" }),
        make(
          "div",
          { className: "when" },
          sort,
          find.when && make("time", { textContent: find.when }),
        ),
        make("h2", { id: "tale-name", textContent: find.name }),
        make("p", { className: "story", textContent: find.story }),
        make(
          "footer",
          {},
          make(
            "div",
            {},
            make("b", { textContent: fill(DISCOVERY.count, { n, of }) }),
            dabs,
          ),
          on,
        ),
      ),
      el = make(
        "div",
        { id: "tale" },
        make("div", { className: "light" }),
        make(
          "div",
          { className: "cover" },
          make("div", { className: "spread" }, left, right),
          shut,
        ),
      );
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", true);
    el.setAttribute("aria-labelledby", "tale-name");
    el.style.setProperty("--tone", TONES[find.sort]);
    sort.style.clipPath = stroke(find.name.length, 0.05, 0.06);
    for (const [i, o] of [...dabs.children].entries())
      o.style.clipPath = stroke(i * 3 + 1, 0.12, 0.12);
    let url = null;
    picture?.then((b) => {
      if (!b || !el.isConnected) return;
      url = URL.createObjectURL(b);
      frame.append(make("img", { src: url, alt: find.name }));
    });
    const release = pad.screen({ stops: () => [on, shut], back: close });
    function close() {
      if (now !== close) return;
      now = null;
      release?.();
      removeEventListener("keydown", onKey, true);
      el.classList.add("gone");
      setTimeout(() => {
        el.remove();
        if (url) URL.revokeObjectURL(url);
      }, 260);
      if (from?.isConnected && from !== document.body)
        from.focus({ preventScroll: true });
      done();
    }
    function onKey(e) {
      if (e.key === "Tab") {
        e.preventDefault();
        (document.activeElement === on ? shut : on).focus();
      } else if (/^(Escape|KeyE)$/.test(e.code) || e.key === "Escape") {
        e.preventDefault();
        if (!e.repeat) close();
      }
      // Nothing else goes on to the skier.
      e.stopPropagation();
    }
    addEventListener("keydown", onKey, true);
    shut.onclick = on.onclick = close;
    el.onclick = (e) => e.target === el && close();
    now = close;
    document.body.append(el);
    heard(false);
    on.focus({ preventScroll: true });
  },
};
