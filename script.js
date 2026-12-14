/* ==========================================================================
   wildtamatoa.com — scripts
   ========================================================================== */

/* --------------------------------------------------------------------------
   Terminal d'accueil (seulement sur les pages qui ont un #boot)
   Le texte est dans le HTML ; ce script le fait apparaître ligne par ligne,
   puis attend une commande : « cat about » affiche <template id="file-about">.
   -------------------------------------------------------------------------- */

const boot = document.getElementById("boot");
if (boot) runBoot(boot);

function runBoot(boot) {
  const screen = boot.querySelector(".screen");
  const out = boot.querySelector("#out");
  const input = boot.querySelector("#cmd");
  const cmdline = boot.querySelector(".cmdline");
  const ps1 = boot.querySelector(".ps1");
  const typed = boot.querySelector(".typed");   // ce qu'on voit du champ, lui invisible
  const files = [...boot.querySelectorAll("nav [data-cat]")].map((b) => b.dataset.cat);
  const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000));
  const cursor = document.createElement("span");
  cursor.className = "cursor";
  boot.querySelectorAll(".type").forEach((el) => { el.dataset.text = el.textContent; });
  lastLogin(boot.querySelector("#last-login"));

  // le clavier de l'ordinateur va dans l'invite ; sur mobile, pas de clavier qui surgit tout seul
  const focus = () => {
    if (matchMedia("(pointer: fine)").matches) input.focus({ preventScroll: true });
  };

  // fin de l'animation, ou saut : tout afficher et attendre une commande
  let done = false;
  const ready = () => {
    if (done) return;
    done = true;
    typed.after(cursor);   // le curseur bloc de l'intro reste dans l'invite
    cursor.classList.add("blink");
    boot.querySelectorAll(".type").forEach((el) => { el.textContent = el.dataset.text; });
    boot.querySelectorAll(".l").forEach((l) => l.classList.add("on"));
    boot.classList.add("ready");
    screen.scrollTop = screen.scrollHeight;
    focus();
  };
  boot.querySelector(".boot-skip").addEventListener("click", ready);

  // un clic sur un fichier lance « cat » ; ailleurs, une fois prêt, il donne la main au clavier
  let wasDone = false;
  boot.addEventListener("pointerdown", () => { wasDone = done; ready(); });
  boot.addEventListener("click", (e) => {
    const file = e.target.closest("[data-cat]");
    if (file) exec(`cat ${file.dataset.cat}`);
    else if (wasDone && !e.target.closest("a, button")) input.focus({ preventScroll: true });
  });

  // une touche saute l'animation ; ensuite, une lettre tapée hors de tout retourne à l'invite
  addEventListener("keydown", (e) => {
    if (!done) ready();
    else if (e.target === document.body && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) focus();
  });

  // une ligne de sortie ; ce que tape le visiteur reste du texte, jamais du HTML
  const print = (text, cls = "") => {
    const l = document.createElement("div");
    l.className = `l on ${cls}`;
    l.textContent = text;
    out.append(l);
    return l;
  };
  const copy = (lines) => lines.forEach((l) => {
    const c = l.cloneNode(true);
    c.classList.add("on");
    out.append(c);
  });

  const run = (cmd) => {
    const [name, ...args] = cmd.split(/\s+/);
    const file = (arg) => arg.replace(/^(~\/|\.\/)/, "");
    if (name === "cat") {
      for (const arg of args) {
        if (files.includes(file(arg))) copy(document.getElementById(`file-${file(arg)}`).content.querySelectorAll(".l"));
        else print(`cat: ${arg}: No such file or directory`);
      }
    } else if (name === "ls" || name === "ll") {
      copy(boot.querySelectorAll("nav .l"));
    } else if (name === "fastfetch") {
      const fetch = boot.querySelector(".fetch").cloneNode(true);
      fetch.querySelectorAll(".l").forEach((l) => l.classList.add("on"));
      out.append(fetch);
    } else if (name === "cd") {
      const dir = args[0];
      if (dir && !["~", ".", ".."].includes(dir)) {
        print(`bash: cd: ${dir}: ${files.includes(file(dir)) ? "Not a directory" : "No such file or directory"}`);
      }
    } else if (name === "clear") {
      boot.querySelectorAll(".screen .l:not(.cmdline)").forEach((l) => l.classList.remove("on"));
    } else if (name) {
      if (name !== "help") print(`bash: ${name}: command not found`);
      print(`try: ll, cat ${files[0]}, fastfetch, clear`, "dim");
    }
  };

  // lance une commande comme si elle avait été tapée, et montre le début de sa sortie
  const exec = (cmd) => {
    const echo = print(cmd);
    echo.prepend(ps1.cloneNode(true));
    run(cmd);
    echo.scrollIntoView({ block: "start" });
    focus();
  };

  // shortcut: le curseur reste toujours en fin de ligne, même si on déplace le curseur caché avec les flèches
  input.addEventListener("input", () => {
    typed.textContent = input.value;
    cursor.classList.remove("blink");   // plein pendant la frappe, puis il reclignote
    void cursor.offsetWidth;
    cursor.classList.add("blink");
    cmdline.scrollIntoView({ block: "nearest" });
  });

  input.addEventListener("keydown", (e) => {
    if (e.ctrlKey && e.key === "l") { e.preventDefault(); run("clear"); return; }   // Ctrl+L, comme dans bash
    if (e.key !== "Enter") return;
    const cmd = input.value.trim();
    input.value = typed.textContent = "";
    exec(cmd);
  });

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    ready();
    return;
  }

  (async () => {
    let first = true;
    for (const line of screen.querySelectorAll(".l")) {
      // temps d'attente : data-wait, sinon un petit délai irrégulier
      const wait = line.dataset.wait !== undefined
        ? parseFloat(line.dataset.wait)
        : (first ? 0 : 0.08 + Math.random() * 0.22);
      first = false;
      await sleep(wait);
      if (done) return;

      // texte tapé : on le vide, on affiche la ligne, puis on le retape
      const typedSpans = [...line.querySelectorAll(".type")];
      typedSpans.forEach((el) => { el.textContent = ""; });
      line.classList.add("on");
      line.append(cursor);
      screen.scrollTop = screen.scrollHeight;       // garde les dernières lignes à l'écran
      for (const el of typedSpans) {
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

/* Last login, comme ssh : la date et l'IP de la visite précédente de ce navigateur.
   Gardées dans son localStorage seulement ; rien n'est envoyé nulle part. */
function lastLogin(line) {
  let prev = null;
  try { prev = JSON.parse(localStorage.getItem("lastLogin")); } catch {}
  if (prev && typeof prev.t === "number") {
    const [day, mon, date, year, time] = new Date(prev.t).toString().split(" ");
    line.textContent = `Last login: ${day} ${mon} ${date.replace(/^0/, " ")} ${time} ${year}`
      + (typeof prev.ip === "string" ? ` from ${prev.ip}` : "");
  } else {
    line.remove();   // première visite : ssh n'affiche rien non plus
  }
  const save = (ip) => { try { localStorage.setItem("lastLogin", JSON.stringify({ t: Date.now(), ip })); } catch {} };
  // l'IP vue par Cloudflare, sur le même domaine ; hors Cloudflare (en local), pas d'IP
  fetch("/cdn-cgi/trace").then((r) => (r.ok ? r.text() : "")).then((t) => save(/^ip=(.+)$/m.exec(t)?.[1])).catch(() => save());
}
