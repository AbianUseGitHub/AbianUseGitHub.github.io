(() => {
  "use strict";
  const root = document.querySelector("[data-demo]");
  if (!root) return;
  const get = selector => root.querySelector(selector);
  const button = (id, text) => '<button type="button" class="d-' + id + '">' + text + '</button>';
  function panel(title, body, hint) {
    root.innerHTML = '<div class="d-head"><strong>' + title +
      '</strong><span>Browser illustration</span></div>' + body +
      '<div class="d-foot">' + hint + '</div>';
  }
  function random(seed) {
    return () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function boss() {
    panel("Screen shatter", `
      <div class="d-split">
        <img src="img/boss.jpg" alt="Boss duel screenshot">
        <canvas aria-hidden="true"></canvas>
        <span>Original</span><span>Shatter</span><i aria-hidden="true">‹ ›</i>
        <input type="range" aria-label="Original image percentage" value="42">
      </div>`, "Drag the divider or use the arrow keys to compare the effect.");
    const img = get("img"), canvas = get("canvas"), slider = get("input");
    function compare() {
      get(".d-split").style.setProperty("--split", slider.value + "%");
      slider.setAttribute("aria-valuetext", slider.value + "% original");
    }
    slider.oninput = compare;
    compare();
    function fracture() {
      const w = canvas.width = img.naturalWidth, h = canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d"), rand = random(813);
      ctx.drawImage(img, 0, 0);
      // Shared vertices keep neighbouring shards joined along jagged radial cracks.
      const count = 19;
      let inner = Array(count).fill([w * .61, h * .46]);
      for (const radius of [.065, .18, .34, .62, 1.6]) {
        const outer = inner.map((_, i) => {
          const a = (i + rand() * .52) * Math.PI * 2 / count;
          const r = w * radius * (.8 + rand() * .36);
          return [w * .61 + r * Math.cos(a), h * .46 + r * Math.sin(a)];
        });
        inner.forEach((point, i) => {
          const j = (i + 1) % count;
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(...point);
          ctx.lineTo(...outer[i]);
          ctx.lineTo(...outer[j]);
          ctx.lineTo(...inner[j]);
          ctx.closePath();
          ctx.clip();
          const shift = w * .065 / (1 + radius * 3);
          ctx.drawImage(img, (rand() - .5) * shift, (rand() - .5) * shift);
          ctx.fillStyle = rand() < .5 ? "#a3ebff19" : "#09101c30";
          ctx.fill();
          ctx.lineWidth = w / 680;
          ctx.strokeStyle = "rgba(224,248,255," + (.16 + rand() * .55) + ")";
          ctx.stroke();
          ctx.restore();
        });
        inner = outer;
      }
    }
    if (!img.complete) img.onload = fracture;
    if (img.complete && img.naturalWidth) fracture();
  }

  function cave() {
    panel("A* pathfinding", `
      <div class="d-grid" role="group" aria-label="Cave grid"></div>
      <div class="d-bar"><strong role="status"></strong>${button("clear","Clear walls")}${button("reset","Reset")}</div>`,
      "Find a route from A to B. Tap to toggle walls, or move with arrows and press Space.");
    const grid = get(".d-grid"), cols = 13, size = cols * 7, start = 39, end = 51;
    const walls = new Set();
    const cells = Array.from({length:size}, (_, i) => {
      const cell = document.createElement("button");
      cell.type = "button";
      cell.tabIndex = i === start ? 0 : -1;
      cell.onfocus = () => cells.forEach(c => c.tabIndex = c === cell ? 0 : -1);
      cell.onclick = () => {
        if (i === start || i === end) return;
        if (walls.has(i)) walls.delete(i);
        else walls.add(i);
        draw();
      };
      cell.onkeydown = e => {
        const delta = {ArrowLeft:-1, ArrowRight:1, ArrowUp:-cols, ArrowDown:cols}[e.key];
        if (!delta) return;
        e.preventDefault();
        if (neighbours(i).includes(i + delta)) cells[i + delta].focus();
      };
      grid.append(cell);
      return cell;
    });
    function neighbours(i) {
      return [i-1,i+1,i-cols,i+cols].filter(j => j >= 0 && j < size &&
        (Math.abs(i-j) === cols || Math.floor(i/cols) === Math.floor(j/cols)));
    }
    function solve() {
      const open = new Set([start]), cost = Array(size).fill(Infinity), parent = [];
      cost[start] = 0;
      const score = i => cost[i] + cols - 1 - i % cols + Math.abs(Math.floor(i/cols) - 3);
      while (open.size) {
        const current = [...open].reduce((a,b) => score(a) <= score(b) ? a : b);
        if (current === end) {
          const path = [end];
          while (path[0] !== start) path.unshift(parent[path[0]]);
          return path;
        }
        open.delete(current);
        for (const n of neighbours(current)) {
          if (walls.has(n) || cost[n] <= cost[current] + 1) continue;
          parent[n] = current;
          cost[n] = cost[current] + 1;
          open.add(n);
        }
      }
      return [];
    }
    function draw() {
      const path = solve();
      get("[role=status]").textContent = path.length ? "Shortest path · " + (path.length-1) + " steps" : "No path · remove a wall";
      cells.forEach((cell,i) => {
        const marker = i === start ? "A" : i === end ? "B" : "";
        const kind = marker ? "marker" : walls.has(i) ? "wall" : path.includes(i) ? "route" : "open";
        cell.className = "d-" + kind;
        cell.textContent = marker;
        cell.setAttribute("aria-label", `Row ${1+Math.floor(i/cols)}, column ${1+i%cols}, ${marker || kind}`);
        cell.setAttribute("aria-disabled", String(!!marker));
      });
    }
    get(".d-clear").onclick = () => { walls.clear(); draw(); };
    get(".d-reset").onclick = () => {
      walls.clear();
      [3,8,9,16,21,29,31,32,34,42,45,47,49,55,58,62,71,73,74,75,80,84].forEach(i => walls.add(i));
      draw();
    };
    get(".d-reset").onclick();
  }

  function island() {
    panel("Island generator", `
      <div class="d-map"><canvas width="320" height="160" role="img" aria-label="Procedural elevation map"></canvas>
        <strong role="status"></strong></div>
      <div class="d-bar">
        <label>Sea level <input type="range" min="15" max="65" value="39"></label>
        <label>Roughness <input type="range" min="5" max="85" value="48"></label>
        ${button("roll","Reroll ↻")}
      </div>`, "The seed sets the terrain. Raise the sea to split low ground into islands.");
    const canvas = get("canvas"), ctx = canvas.getContext("2d");
    const [sea, rough] = root.querySelectorAll("input");
    const {width:w,height:h} = canvas, field = new Float32Array(w*h);
    const pixels = ctx.createImageData(w,h);
    const palette = ["102132","16354a","20576a","398985","ead390","becf69","83b456","468650","28594a","485955","808477","bbc3ae","f1f5de"]
      .map(hex => hex.match(/../g).map(n => parseInt(n,16)));
    let seed = 1312;
    function generate() {
      const rand = random(seed);
      field.fill(0);
      const mix = (a,b,t) => a + (b-a)*t*t*(3-2*t);
      for (let step = 64; step >= 2; step /= 2) {
        const stride = Math.ceil(w/step)+1;
        const noise = Array.from({length:stride*(Math.ceil(h/step)+1)}, () => rand()*2-1);
        for (let i=0; i<field.length; i++) {
          const x = i%w/step, y = Math.floor(i/w)/step;
          const j = Math.floor(y)*stride + Math.floor(x);
          const row = k => mix(noise[k],noise[k+1],x%1);
          field[i] += mix(row(j),row(j+stride),y%1) * (step/64)**.65;
        }
      }
      get("[role=status]").textContent = "Seed / " + seed;
      render();
    }
    function render() {
      for (let i=0; i<field.length; i++) {
        const x = (i%w-w/2)/w, y = (Math.floor(i/w)-h/2)/h;
        const r = Math.hypot(x*2.15,y*2);
        const z = (1-r)*Math.max(.05, 1 + field[i]*rough.value/85) - sea.value/100;
        const band = [-.32,-.16,-.06,0,.035,.12,.22,.31,.42,.51,.6,.73].findIndex(t => z<t);
        const color = palette[band < 0 ? 12 : band];
        const light = Math.max(-28,Math.min(28,(field[i] - (field[i-w-1] ?? field[i]))*rough.value*5));
        for (let c=0;c<3;c++) pixels.data[i*4+c] = color[c] + (z>0 ? light : 0);
        pixels.data[i*4+3] = 255;
      }
      ctx.putImageData(pixels,0,0);
    }
    sea.oninput = rough.oninput = render;
    get(".d-roll").onclick = () => { seed = (seed + 7919) % 100000; generate(); };
    generate();
  }

  function kaldora() {
    panel("Monster FSM", `
      <div class="d-tree" aria-hidden="true">
        <div>Idle</div><div>Notice</div><div>Engaged</div>
        <div>Chase</div><div>Turn</div><div>Attack</div>
      </div>
      <div class="d-bar"><label>Hunter
        <select><option>Far</option><option>Close</option><option>Behind</option><option>Out of sight</option></select>
      </label>${button("next","Step →")}${button("reset","Reset")}</div>
      <div class="d-info" role="status"></div>`,
      "Change the hunter’s position, then step through the simplified decisions. Each action returns to Engaged.");
    const position = get("select"), nodes = root.querySelectorAll(".d-tree div");
    let state = "Idle";
    function update() {
      const lost = position.value === "Out of sight";
      const next = {
        Idle: lost ? "Idle" : "Notice", Notice:"Engaged",
        Engaged: {Far:"Chase", Close:"Attack", Behind:"Turn", "Out of sight":"Idle"}[position.value],
        Chase:"Engaged", Turn:"Engaged", Attack:"Engaged"
      }[state];
      const reason = {
        Idle:lost ? "Waiting for the hunter" : "Hunter spotted",
        Notice:"Finish the roar", Engaged:lost ? "Target lost" : {Far:"Close the gap", Close:"In striking range", Behind:"Face the hunter"}[position.value],
        Chase:"Reach the hunter", Turn:"Hunter now in front", Attack:"Finish the attack"
      }[state];
      nodes.forEach(node => node.classList.toggle("d-active",node.textContent === state));
      get(".d-info").textContent = state + " → " + next + " / " + reason;
      get(".d-next").disabled = state === next;
      get(".d-next").onclick = () => {
        if ((state === "Chase" && position.value === "Far") || (state === "Turn" && position.value === "Behind")) position.value = "Close";
        state = next;
        update();
      };
    }
    position.onchange = update;
    get(".d-reset").onclick = () => { position.value = "Far"; state = "Idle"; update(); };
    update();
  }
  const demos = {boss,cave,island,kaldora};
  demos[root.dataset.demo]?.();

  const launch = document.querySelector(".watch .launch[data-play]");
  if (launch) {
    const watch = launch.closest(".watch");
    const video = watch.querySelector("video");
    const slot = document.createElement("div");
    slot.className = "watch-slot";
    const stage = document.createElement("div");
    stage.className = "watch-stage";
    video.replaceWith(slot);
    stage.append(video);
    slot.append(stage);

    let frame = null, bar = null, note = null;
    function closeGame() {
      if (frame) { frame.remove(); frame = null; }
      if (bar) { bar.remove(); bar = null; }
      video.hidden = false;
      launch.textContent = "Play WebGL build ▶";
      launch.setAttribute("aria-expanded", "false");
    }
    launch.setAttribute("aria-expanded", "false");
    launch.addEventListener("click", e => {
      e.preventDefault();
      if (frame) { closeGame(); return; }
      if (location.protocol === "file:") {
        if (!note) {
          note = document.createElement("p");
          note.className = "watch-note";
          note.textContent = "WebGL builds need HTTP (live site or local server) — watch the gameplay clip here.";
          launch.insertAdjacentElement("afterend", note);
        }
        return;
      }
      video.pause();
      video.hidden = true;
      frame = document.createElement("iframe");
      frame.src = launch.dataset.play;
      frame.title = (launch.dataset.title || "Playable") + " WebGL build";
      frame.allow = "fullscreen";
      frame.allowFullscreen = true;
      frame.onload = () => frame?.focus();
      stage.append(frame);

      bar = document.createElement("div");
      bar.className = "watch-bar";
      bar.innerHTML = '<span>WebGL build</span><div><button type="button" data-fs>Fullscreen</button><button type="button" data-close>Back to video</button></div>';
      bar.querySelector("[data-fs]").onclick = () => frame.requestFullscreen?.();
      bar.querySelector("[data-close]").onclick = closeGame;
      slot.append(bar);
      launch.textContent = "Back to video";
      launch.setAttribute("aria-expanded", "true");
    });
  }
})();

