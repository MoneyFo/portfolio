/* ==========================================================================
   wildtamatoa.com — scripts
   ========================================================================== */

/* --------------------------------------------------------------------------
   Terminal d'accueil (seulement sur les pages qui ont un #boot)
   Le texte est dans le HTML ; ce script le fait apparaître ligne par ligne,
   puis attend une commande : « cd about » ouvre la section #about.
   -------------------------------------------------------------------------- */

const boot = document.getElementById("boot");
if (boot) runBoot(boot);

function runBoot(boot) {
  const screen = boot.querySelector(".screen");
  const out = boot.querySelector("#out");
  const input = boot.querySelector("#cmd");
  const ps1 = boot.querySelector(".ps1");
  const dirs = [...boot.querySelectorAll("nav a")].map((a) => a.hash.slice(1));
  const onPage = () => dirs.includes(location.hash.slice(1));   // une section est ouverte
  const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000));
  const cursor = document.createElement("span");
  cursor.className = "cursor";
  boot.querySelectorAll(".type").forEach((el) => { el.dataset.text = el.textContent; });

  // le clavier de l'ordinateur va dans l'invite ; sur mobile, pas de clavier qui surgit
  const focus = () => {
    if (matchMedia("(pointer: fine)").matches && !onPage()) {
      input.focus({ preventScroll: true });
    }
  };

  // fin de l'animation, ou saut : tout afficher et attendre une commande
  let done = false;
  const ready = () => {
    if (done) return;
    done = true;
    cursor.remove();
    boot.querySelectorAll(".type").forEach((el) => { el.textContent = el.dataset.text; });
    boot.querySelectorAll(".l").forEach((l) => l.classList.add("on"));
    boot.classList.add("ready");
    screen.scrollTop = screen.scrollHeight;
    focus();
  };
  boot.querySelector(".boot-skip").addEventListener("click", ready);
  boot.addEventListener("pointerdown", ready);
  // une lettre tapée hors de l'invite y retourne ; Tab, Entrée, flèches gardent leur rôle
  addEventListener("keydown", (e) => {
    if (!done) ready();
    else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) focus();
  });
  addEventListener("hashchange", () => { if (done) focus(); });

  // une ligne de sortie ; ce que tape le visiteur reste du texte, jamais du HTML
  const print = (text, cls = "") => {
    const l = document.createElement("div");
    l.className = `l on ${cls}`;
    l.textContent = text;
    out.append(l);
    return l;
  };

  const run = (cmd) => {
    const [name, arg = ""] = cmd.split(/\s+/);
    const dir = arg.replace(/^(~\/|\.\/)/, "").replace(/\/$/, "");
    if (!name) return;
    if (name === "cd") {
      if (dirs.includes(dir)) location.hash = dir;
      else if (!["", "~", ".", ".."].includes(dir)) print(`bash: cd: ${arg}: No such file or directory`);
    } else if (name === "ls" || name === "ll") {
      boot.querySelectorAll("nav .l").forEach((l) => out.append(l.cloneNode(true)));
    } else {
      if (name !== "help") print(`bash: ${name}: command not found`);
      print(`try: ll, cd ${dirs[0]}`, "dim");
    }
  };

  input.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    const cmd = input.value.trim();
    input.value = "";
    print(cmd).prepend(ps1.cloneNode(true));
    run(cmd);
    screen.scrollTop = screen.scrollHeight;
  });

  // arrivée directe sur une section (#resume…) ou animations réduites : pas d'animation
  if (onPage() || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    ready();
    return;
  }

  (async () => {
    let first = true;
    for (const line of boot.querySelectorAll(".l")) {
      // temps d'attente : data-wait, sinon un petit délai irrégulier
      const wait = line.dataset.wait !== undefined
        ? parseFloat(line.dataset.wait)
        : (first ? 0 : 0.08 + Math.random() * 0.22);
      first = false;
      await sleep(wait);
      if (done) return;

      // texte tapé : on le vide, on affiche la ligne, puis on le retape
      const typed = [...line.querySelectorAll(".type")];
      typed.forEach((el) => { el.textContent = ""; });
      line.classList.add("on");
      line.append(cursor);
      screen.scrollTop = screen.scrollHeight;       // garde les dernières lignes à l'écran
      for (const el of typed) {
        el.after(cursor);
        const speed = parseFloat(el.dataset.speed || "0.07");
        for (const ch of el.dataset.text) {
          await sleep(speed);
          if (done) return;
          el.textContent += ch;
        }
      }
    }
    ready();
  })();
}
