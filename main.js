(() => {
  const out = document.getElementById("out");
  const form = document.getElementById("prompt-form");
  const input = document.getElementById("cmd");
  const themeButton = document.querySelector(".theme");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const history = [];
  let historyIndex = -1;
  let draft = "";
  let busy = false;

  const projects = {
    lantern: {
      title: "Lantern SCS",
      eyebrow: "01 · Hackathon · Team of 5",
      lede: "Predict. Prioritise. Protect.",
      body: "After hours, a young person can reach out and nobody is on shift. Team Dashers built Lantern for the Singapore Children’s Society: a Telegram companion that keeps a human in the loop, and one app where youth workers see risk, translate a chat, hand a case over, and take the bot back when they need to.",
      meta: "First runner-up · Dell InnovateDash · Claude API, Supabase, Docker, Kubernetes",
      with: "With Lin Htet Htun, Kyal Sin Lin Latt, Hein Htet Soe, and Phone Thant Ko.",
      cat: "engineering"
    },
    phishing: {
      title: "Phishing URL classification",
      eyebrow: "02 · Machine learning",
      body: "Trained and compared four classifiers, stress-tested the winner, and deployed it as an app on Google Cloud Run.",
      meta: "Python · scikit-learn · pandas · Docker · Cloud Run",
      cat: "engineering"
    },
    rescue: {
      title: "Autonomous rescue vehicle",
      eyebrow: "03 · Hardware · Team of 4 · Fantastic4",
      body: "A battery-powered prototype that detects obstacles, takes commands from a phone, and can park and recall itself.",
      meta: "Arduino Uno · ESP32-S3 · LiDAR · ultrasonic · gyro · Dabble",
      cat: "engineering"
    },
    cnet: {
      title: "Enterprise network",
      eyebrow: "09 · Networking",
      body: "Addressing, multi-area OSPF, HSRP, and border ACLs for a three-site company, sized to double over five to ten years.",
      meta: "Cisco · OSPF · HSRP",
      cat: "engineering"
    },
    nebula: {
      title: "Platform doors",
      eyebrow: "10 · NUS · Nebula X",
      body: "A machine-learning attempt at an MRT problem: train doors that do not line up with the platform doors.",
      cat: "engineering"
    },
    yearbook: {
      title: "EEE Yearbook",
      eyebrow: "04 · Committee lead",
      body: "Led the AY2026 yearbook for the School of Electrical & Electronic Engineering, and now producing AY2027.",
      img: "assets/yearbook.jpg",
      alt: "Yearbook committee presenting the AY2026 EEE yearbook at graduation.",
      cat: "media"
    },
    foc: {
      title: "Freshman orientation",
      eyebrow: "05 · EEE Club",
      body: "Planned and hosted a three-day camp. Designed and ordered shirts for 160 people, then shot the weekend and cut the closing montage.",
      img: "assets/foc.jpg",
      alt: "Freshman orientation group photo for House of Thieves, School of EEE, AY26/27.",
      cat: "media"
    },
    rinc: {
      title: "RINC & SP Open House",
      eyebrow: "06 · Photography",
      body: "Photographer for the Regional Industry Networking Conference and Singapore Polytechnic Open House — industry partners on one side, a few hundred students on the other.",
      img: "assets/rinc.jpg",
      alt: "Photo recap collage from the Regional Industry Networking Conference 26/27.",
      cat: "media"
    },
    emcee: {
      title: "Emcee",
      eyebrow: "07 · SP Comperes",
      body: "Hosted SP Graduation, SP SuperStar, the EEE 2026 Alumni Homecoming, and the rooms in between.",
      img: "assets/homecoming.jpg",
      alt: "Emcee team on stage at the EEE 2026 Alumni Homecoming.",
      cat: "media"
    },
    creators: {
      title: "SP Creators",
      eyebrow: "08 · @singaporepoly",
      body: "Content for the polytechnic’s official page, plus the school and club channels @officialspeee and @sp_eeec — posts, posters, and the coverage on the day.",
      img: "assets/creators.jpg",
      alt: "SP Creators group photo for the Singapore Polytechnic official page.",
      cat: "media"
    },
    changi: {
      title: "Prison decals",
      eyebrow: "11 · Film · Changi",
      body: "Shot and edited a film on the murals at Changi Prison Complex, and how colour changes a visit for the families. The frames stay private.",
      cat: "media"
    },
    freelance: {
      title: "British Council & Canon marathon",
      eyebrow: "12 · Freelance",
      body: "Short films for the British Council, and host of the Canon × EEE Club photo marathon — close to a hundred people signed up.",
      cat: "media"
    }
  };

  const projectOrder = ["lantern", "phishing", "rescue", "cnet", "nebula"];
  const mediaOrder = ["yearbook", "foc", "rinc", "emcee", "creators", "changi", "freelance"];

  const commands = [
    "help", "?", "whoami", "about", "projects", "open", "stack", "skills",
    "path", "education", "media", "proof", "contact", "ls", "clear", "v1", "theme"
  ];

  function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("theme", theme);
    const light = theme === "light";
    themeButton.setAttribute("aria-pressed", light ? "true" : "false");
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", light ? "#f4f1ea" : "#0b0d10");
  }

  themeButton.setAttribute(
    "aria-pressed",
    document.documentElement.dataset.theme === "light" ? "true" : "false"
  );
  themeButton.addEventListener("click", () => {
    setTheme(document.documentElement.dataset.theme === "light" ? "dark" : "light");
  });

  function scrollBottom() {
    out.scrollTop = out.scrollHeight;
  }

  function el(tag, className, html) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (html != null) node.innerHTML = html;
    return node;
  }

  function cmdButton(name) {
    return `<button type="button" class="cmd-btn" data-run="${name}">${name}</button>`;
  }

  function appendNode(node) {
    out.appendChild(node);
    scrollBottom();
    return node;
  }

  function printLine(html, className = "ok") {
    return appendNode(el("p", `line ${className}`, html));
  }

  function printEcho(command) {
    return printLine(
      `<span class="prompt-echo">ew@sp-ce:~$</span> ${escapeHtml(command)}`,
      "cmd-echo"
    );
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function projectCard(slug) {
    const p = projects[slug];
    if (!p) return null;
    const card = el("article", "block");
    let html = `<p class="meta">${escapeHtml(p.eyebrow)}</p><h3>${escapeHtml(p.title)}</h3>`;
    if (p.lede) html += `<p class="accent">${escapeHtml(p.lede)}</p>`;
    html += `<p>${escapeHtml(p.body)}</p>`;
    if (p.meta) html += `<p class="meta">${escapeHtml(p.meta)}</p>`;
    if (p.with) html += `<p class="meta">${escapeHtml(p.with)}</p>`;
    card.innerHTML = html;
    if (p.img) {
      const img = document.createElement("img");
      img.src = p.img;
      img.alt = p.alt || "";
      img.loading = "lazy";
      card.appendChild(img);
    }
    return card;
  }

  async function typeLines(lines, delay = 18) {
    for (const line of lines) {
      const node = appendNode(el("p", "line ok"));
      if (reduceMotion) {
        node.innerHTML = line;
      } else {
        let i = 0;
        const plain = line.replace(/<[^>]+>/g, "");
        // For typed boot, use plain text then replace with HTML at end if markup present
        const hasMarkup = /</.test(line);
        if (!hasMarkup) {
          while (i < line.length) {
            node.textContent += line[i++];
            scrollBottom();
            await wait(delay);
          }
        } else {
          node.innerHTML = line;
          await wait(delay * Math.min(plain.length, 24));
        }
      }
      await wait(reduceMotion ? 0 : 90);
    }
  }

  function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function helpOutput() {
    printLine(`Available commands — click or type. Try ${cmdButton("projects")} then ${cmdButton("open lantern")}.`);
    const rows = [
      ["help", "list commands"],
      ["about", "who I am"],
      ["projects", "engineering work"],
      ["open <slug>", "project detail"],
      ["stack", "toolkit"],
      ["path", "school and path"],
      ["media", "photo / host / film lane"],
      ["proof", "highlights"],
      ["contact", "email · phone · LinkedIn"],
      ["theme", "toggle light / dark"],
      ["v1", "open poster portfolio"],
      ["clear", "clear the screen"]
    ];
    const list = el("ul", "list");
    rows.forEach(([name, desc]) => {
      const li = document.createElement("li");
      const isOpen = name.startsWith("open");
      li.innerHTML = `<span class="slug">${isOpen ? escapeHtml(name) : cmdButton(name)}</span><span class="desc">${escapeHtml(desc)}</span>`;
      list.appendChild(li);
    });
    appendNode(list);
    printLine(`<span class="dim">Aliases: whoami → about · skills → stack · education → path · ? → help · ls → sections</span>`);
  }

  function aboutOutput() {
    printLine("<span class=\"accent\">Aung Phone Khant</span> · Edward");
    printLine("Year 2 · Diploma in Computer Engineering · Singapore Polytechnic");
    printLine("Director’s Honour Roll (Year 1) · GPA <span class=\"accent\">3.99 / 4.0</span>");
    printLine("Machine learning, Python, cloud, networking, servers — plus a microphone, a camera, or a committee when the brief needs it.");
    printLine("Open to internships and builds that leave the classroom.");
    printLine(`<span class="dim">Languages</span>  Burmese · English (C2) · Mandarin (HSK 3)`);
    printLine(`<span class="dim">Now</span>       EEE Club · Student Ambassadors · SP Creators · SP Comperes`);
    const img = el("article", "block");
    img.innerHTML = `<p class="meta">Director’s Honour Roll · Computer Engineering, Year 1</p>`;
    const photo = document.createElement("img");
    photo.src = "assets/about-honour.jpg";
    photo.alt = "Aung Phone Khant on stage for the Year 1 Director’s Honour Roll, Diploma in Computer Engineering.";
    photo.loading = "lazy";
    img.appendChild(photo);
    appendNode(img);
  }

  function projectsOutput() {
    printLine("Engineering projects — use " + cmdButton("open") + " &lt;slug&gt;");
    const list = el("ul", "list");
    projectOrder.forEach((slug) => {
      const p = projects[slug];
      const li = document.createElement("li");
      li.innerHTML = `<span class="slug">${cmdButton("open " + slug)}</span><span class="desc">${escapeHtml(p.title)} — ${escapeHtml(p.meta || p.body.slice(0, 72) + "…")}</span>`;
      list.appendChild(li);
    });
    appendNode(list);
    printLine(`<span class="dim">Also see ${cmdButton("media")} for yearbook, orientation, photo, and film work.</span>`);
  }

  function mediaOutput() {
    printLine("Media & leadership — secondary lane");
    const list = el("ul", "list");
    mediaOrder.forEach((slug) => {
      const p = projects[slug];
      const li = document.createElement("li");
      li.innerHTML = `<span class="slug">${cmdButton("open " + slug)}</span><span class="desc">${escapeHtml(p.title)}</span>`;
      list.appendChild(li);
    });
    appendNode(list);
  }

  function openOutput(slug) {
    if (!slug) {
      printLine(`Usage: open &lt;slug&gt; — try ${cmdButton("open lantern")}`, "err");
      printLine(`Slugs: ${[...projectOrder, ...mediaOrder].map((s) => cmdButton("open " + s)).join(" · ")}`);
      return;
    }
    const key = slug.toLowerCase();
    const aliases = {
      lantern: "lantern",
      scs: "lantern",
      phishing: "phishing",
      url: "phishing",
      rescue: "rescue",
      vehicle: "rescue",
      autocar: "rescue",
      cnet: "cnet",
      network: "cnet",
      nebula: "nebula",
      doors: "nebula",
      yearbook: "yearbook",
      foc: "foc",
      orientation: "foc",
      rinc: "rinc",
      emcee: "emcee",
      creators: "creators",
      changi: "changi",
      freelance: "freelance",
      canon: "freelance"
    };
    const resolved = aliases[key] || (projects[key] ? key : null);
    if (!resolved) {
      printLine(`Unknown project “${escapeHtml(slug)}”. Run ${cmdButton("projects")} or ${cmdButton("media")}.`, "err");
      return;
    }
    appendNode(projectCard(resolved));
  }

  function stackOutput() {
    printLine("<span class=\"accent\">stack</span>");
    printLine(`<span class="dim">languages</span>   Python · C++ · Java · SQL · HTML / CSS`);
    printLine(`<span class="dim">ml / cloud</span>   Machine learning · KNIME · scikit-learn · Docker · Kubernetes · AWS · Cloud Run`);
    printLine(`<span class="dim">systems</span>     Linux · Cisco Packet Tracer · Arduino · ESP32`);
    printLine(`<span class="dim">media</span>       Adobe Suite · Canva · Video &amp; audio · Music production`);
  }

  function pathOutput() {
    printLine("<span class=\"accent\">path</span>");
    printLine(`<span class="dim">2025 — 2028</span>  Singapore Polytechnic — Diploma in Computer Engineering, Year 2. Director’s Honour Roll AY25/26. Class leader in Year 1.`);
    printLine(`<span class="dim">IGCSE</span>       Cambridge — six A* and one A. English as a First Language: A.`);
    printLine(`<span class="dim">campus</span>      EEE Club &amp; Student Ambassadors — main committee; socials, posters, freshman camp.`);
    printLine(`<span class="dim">floor</span>       Hospitality — Kanpai 789, Wine Connection, banquet hotels; SSIA Summit 2026 Engineering Dinner volunteer.`);
  }

  function proofOutput() {
    printLine("<span class=\"accent\">proof</span>");
    printLine("3.99     GPA out of 4.0, Year 1");
    printLine("01       Director’s Honour Roll");
    printLine("02       First runner-up, Dell InnovateDash");
    printLine("6A*      Cambridge IGCSE, plus one A");
  }

  function contactOutput() {
    printLine("<span class=\"accent\">contact</span>");
    printLine(`Email     <a href="mailto:aungphonekhant7715@gmail.com">aungphonekhant7715@gmail.com</a>`);
    printLine(`Phone     <a href="tel:+6583986360">+65 8398 6360</a>`);
    printLine(`LinkedIn  <a href="https://www.linkedin.com/in/edwardaungphonekhant/" target="_blank" rel="noopener">edwardaungphonekhant</a>`);
    printLine("Location  Singapore");
  }

  function lsOutput() {
    printLine("about  projects  stack  path  media  proof  contact  v1");
  }

  function v1Output() {
    printLine(`Poster portfolio archived at <a href="v1/">/v1/</a> — ${cmdButton("v1")} opens it.`);
    window.open("v1/", "_blank", "noopener");
  }

  function run(raw, { echo = true } = {}) {
    const command = String(raw || "").trim();
    if (!command) return;
    if (echo) printEcho(command);

    const parts = command.split(/\s+/);
    const head = parts[0].toLowerCase();
    const arg = parts.slice(1).join(" ").trim();

    switch (head) {
      case "help":
      case "?":
        helpOutput();
        break;
      case "whoami":
      case "about":
        aboutOutput();
        break;
      case "projects":
      case "project":
        projectsOutput();
        break;
      case "open":
        openOutput(arg.split(/\s+/)[0] || "");
        break;
      case "stack":
      case "skills":
        stackOutput();
        break;
      case "path":
      case "education":
        pathOutput();
        break;
      case "media":
        mediaOutput();
        break;
      case "proof":
        proofOutput();
        break;
      case "contact":
        contactOutput();
        break;
      case "ls":
        lsOutput();
        break;
      case "clear":
        out.innerHTML = "";
        break;
      case "v1":
        v1Output();
        break;
      case "theme":
        setTheme(document.documentElement.dataset.theme === "light" ? "dark" : "light");
        printLine(`theme → ${document.documentElement.dataset.theme}`);
        break;
      default:
        printLine(`Command not found: ${escapeHtml(head)}. Type ${cmdButton("help")}.`, "err");
    }
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (busy) return;
    const value = input.value.trim();
    if (!value) return;
    history.push(value);
    historyIndex = history.length;
    draft = "";
    input.value = "";
    run(value);
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!history.length) return;
      if (historyIndex === history.length) draft = input.value;
      historyIndex = Math.max(0, historyIndex - 1);
      input.value = history[historyIndex];
      input.setSelectionRange(input.value.length, input.value.length);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!history.length) return;
      historyIndex = Math.min(history.length, historyIndex + 1);
      input.value = historyIndex === history.length ? draft : history[historyIndex];
      input.setSelectionRange(input.value.length, input.value.length);
    } else if (event.key === "Tab") {
      const value = input.value.trim();
      if (!value) return;
      event.preventDefault();
      const parts = value.split(/\s+/);
      if (parts.length === 1) {
        const matches = commands.filter((c) => c.startsWith(parts[0].toLowerCase()) && c !== "?" && c !== "open");
        const openMatch = "open".startsWith(parts[0].toLowerCase()) ? ["open"] : [];
        const all = [...new Set([...matches, ...openMatch])];
        if (all.length === 1) {
          input.value = all[0] + (all[0] === "open" ? " " : "");
        } else if (all.length > 1) {
          printEcho(value + "⇥");
          printLine(all.join("   "));
        }
      } else if (parts[0].toLowerCase() === "open") {
        const prefix = (parts[1] || "").toLowerCase();
        const slugs = [...projectOrder, ...mediaOrder].filter((s) => s.startsWith(prefix));
        if (slugs.length === 1) input.value = "open " + slugs[0];
        else if (slugs.length > 1) {
          printEcho(value + "⇥");
          printLine(slugs.join("   "));
        }
      }
    }
  });

  document.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-run]");
    if (!btn) return;
    const command = btn.getAttribute("data-run");
    if (!command) return;
    history.push(command);
    historyIndex = history.length;
    run(command);
    input.focus();
  });

  out.addEventListener("click", () => input.focus());

  async function boot() {
    busy = true;
    input.disabled = true;
    await typeLines([
      "ew@sp-ce boot — portfolio v2",
      "Aung Phone Khant <span class=\"dim\">(Edward)</span>",
      "Computer Engineering · Singapore Polytechnic · Year 2",
      "GPA 3.99 · Director’s Honour Roll · Dell InnovateDash first runner-up",
      "",
      `Type ${cmdButton("help")} to begin. Engineering first — ${cmdButton("projects")} · ${cmdButton("stack")} · ${cmdButton("contact")}.`
    ]);
    input.disabled = false;
    busy = false;
    input.focus();
  }

  boot();
})();
