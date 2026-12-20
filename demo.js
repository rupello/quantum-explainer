// Interactive demos for the quantum explainer. No dependencies.
(function () {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const rad = (deg) => (deg * Math.PI) / 180;
  // Direction for an angle measured clockwise from straight up, in canvas coordinates.
  const dir = (deg) => ({ x: Math.sin(rad(deg)), y: -Math.cos(rad(deg)) });
  // Chance of "+" along the magnet axis for a spin arrow at `tilt`.
  const probPlus = (tilt, mag) => Math.cos(rad(tilt - mag) / 2) ** 2;
  const gauss = () => {
    let u = 0, v = 0;
    while (u === 0) u = Math.random();
    while (v === 0) v = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };

  /* ---------- Stern–Gerlach detector-screen demo ---------- */
  const canvas = document.getElementById("sg-canvas");
  if (canvas) {
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    const C = { x: W / 2, y: H / 2 };
    const SPREAD = 120; // distance from centre to each spot
    const tiltIn = document.getElementById("tilt");
    const magIn = document.getElementById("mag");
    const tiltOut = document.getElementById("tilt-out");
    const magOut = document.getElementById("mag-out");
    const plusEl = document.getElementById("count-plus");
    const minusEl = document.getElementById("count-minus");
    const predictEl = document.getElementById("predict");

    let landed = []; // {x, y, sign}
    let flying = []; // {sign, t0}
    let counts = { plus: 0, minus: 0 };
    let pending = 0;
    let rafId = null;
    const FLIGHT_MS = reduceMotion ? 0 : 650;

    const tilt = () => Number(tiltIn.value);
    const mag = () => Number(magIn.value);

    function arrow(x, y, deg, len, color, width) {
      const d = dir(deg);
      const x1 = x - (d.x * len) / 2, y1 = y - (d.y * len) / 2;
      const x2 = x + (d.x * len) / 2, y2 = y + (d.y * len) / 2;
      ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      const head = Math.max(6, len * 0.28), a = Math.atan2(y2 - y1, x2 - x1);
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - head * Math.cos(a - 0.45), y2 - head * Math.sin(a - 0.45));
      ctx.lineTo(x2 - head * Math.cos(a + 0.45), y2 - head * Math.sin(a + 0.45));
      ctx.closePath(); ctx.fill();
    }

    function spot(sign) {
      const d = dir(mag());
      return { x: C.x + sign * d.x * SPREAD, y: C.y + sign * d.y * SPREAD };
    }

    function draw(now) {
      const plusC = css("--plus"), minusC = css("--minus");
      ctx.clearRect(0, 0, W, H);

      // Magnet axis
      const d = dir(mag());
      ctx.save();
      ctx.setLineDash([6, 8]);
      ctx.strokeStyle = "rgba(255,255,255,0.28)"; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(C.x - d.x * (SPREAD + 45), C.y - d.y * (SPREAD + 45));
      ctx.lineTo(C.x + d.x * (SPREAD + 45), C.y + d.y * (SPREAD + 45));
      ctx.stroke();
      ctx.restore();
      ctx.font = "bold 22px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillStyle = plusC;
      ctx.fillText("+", C.x + d.x * (SPREAD + 72), C.y + d.y * (SPREAD + 72));
      ctx.fillStyle = minusC;
      ctx.fillText("−", C.x - d.x * (SPREAD + 72), C.y - d.y * (SPREAD + 72));

      // Landed atoms
      for (const p of landed) {
        ctx.fillStyle = p.sign > 0 ? plusC : minusC;
        ctx.globalAlpha = 0.75;
        ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Source with the prepared spin arrow
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.beginPath(); ctx.arc(C.x, C.y, 30, 0, Math.PI * 2); ctx.fill();
      arrow(C.x, C.y, tilt(), 40, "rgba(255,255,255,0.9)", 3);

      // Atoms in flight: their arrow has snapped to the magnet axis
      const still = [];
      for (const f of flying) {
        const t = FLIGHT_MS ? Math.min(1, (now - f.t0) / FLIGHT_MS) : 1;
        const target = f.target;
        const e = 1 - (1 - t) ** 3;
        const x = C.x + (target.x - C.x) * e, y = C.y + (target.y - C.y) * e;
        if (t >= 1) {
          landed.push({ x: target.x, y: target.y, sign: f.sign });
          if (f.sign > 0) counts.plus++; else counts.minus++;
        } else {
          arrow(x, y, f.sign > 0 ? mag() : mag() + 180, 22, f.sign > 0 ? plusC : minusC, 2.5);
          still.push(f);
        }
      }
      flying = still;

      // Legend
      ctx.font = "13px system-ui, sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "top";
      ctx.fillStyle = "rgba(255,255,255,0.6)";
      ctx.fillText("Detector screen, looking down the beam", 12, 10);

      plusEl.textContent = counts.plus;
      minusEl.textContent = counts.minus;

      if (flying.length || pending) rafId = requestAnimationFrame(draw);
      else rafId = null;
    }

    function kick() { if (!rafId) rafId = requestAnimationFrame(draw); }

    function fire(n) {
      let i = 0;
      pending += n;
      const launch = () => {
        if (i >= n) return;
        const sign = Math.random() < probPlus(tilt(), mag()) ? 1 : -1;
        const s = spot(sign);
        const target = { x: s.x + gauss() * 9, y: s.y + gauss() * 9 };
        flying.push({ sign, target, t0: performance.now() });
        i++; pending--;
        kick();
        if (i < n) {
          if (reduceMotion) launch(); else setTimeout(launch, n > 1 ? 18 : 0);
        }
      };
      launch();
    }

    function reset() {
      landed = []; flying = []; pending = 0; counts = { plus: 0, minus: 0 };
      kick();
    }

    function update() {
      tiltOut.textContent = tilt() + "°";
      magOut.textContent = mag() + "°";
      predictEl.textContent = Math.round(probPlus(tilt(), mag()) * 100) + "%";
      reset();
    }

    tiltIn.addEventListener("input", update);
    magIn.addEventListener("input", update);
    document.getElementById("fire1").addEventListener("click", () => fire(1));
    document.getElementById("fire100").addEventListener("click", () => fire(100));
    document.getElementById("reset").addEventListener("click", reset);
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", kick);
    update();
  }

  /* ---------- Three-magnet sequence demo ---------- */
  const seqBars = document.getElementById("seq-bars");
  if (seqBars) {
    const useMiddle = document.getElementById("use-middle");
    const stage2 = document.getElementById("stage2");
    const N = 1000;

    function row(label, n, cls) {
      return `<div class="bar-row"><span>${label}</span>` +
        `<div class="bar-track"><div class="bar-fill ${cls}" style="width:0%" data-w="${(n / N) * 100}"></div></div>` +
        `<span class="n">${n}</span></div>`;
    }

    function run() {
      const middle = useMiddle.checked;
      let up1 = 0, down1 = 0, right2 = 0, left2 = 0, up3 = 0, down3 = 0;
      for (let i = 0; i < N; i++) {
        // Unpolarised source: magnet 1 splits 50/50. Keep only "up".
        if (Math.random() < 0.5) up1++; else { down1++; continue; }
        let state = "up";
        if (middle) {
          // "up" is an even blend of left and right. Keep only "right".
          if (Math.random() < 0.5) { right2++; state = "right"; } else { left2++; continue; }
        }
        // Magnet 3 asks up/down again.
        const pUp = state === "up" ? 1 : 0.5;
        if (Math.random() < pUp) up3++; else down3++;
      }
      let html = row("Magnet 1: up (kept)", up1, "plus") + row("Magnet 1: down (blocked)", down1, "minus");
      if (middle) html += row("Magnet 2: right (kept)", right2, "neutral") + row("Magnet 2: left (blocked)", left2, "neutral");
      html += row("Magnet 3: up", up3, "plus") + row("Magnet 3: down", down3, "minus");
      seqBars.innerHTML = html;
      requestAnimationFrame(() => {
        seqBars.querySelectorAll(".bar-fill").forEach((el) => { el.style.width = el.dataset.w + "%"; });
      });
    }

    useMiddle.addEventListener("change", () => {
      stage2.classList.toggle("off", !useMiddle.checked);
      run();
    });
    document.getElementById("seq-run").addEventListener("click", run);
    run();
  }
})();
