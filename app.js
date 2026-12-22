const rooms = [
    "Вітальня",
    "Кухня",
    "Коридор",
    "Гараж",
    "Спальня",
    "Кабінет",
    "Ванна",
    "Гардероб",
  ],
  modes = ["Дім", "Ніч", "Кіно", "Я вийшов"];
let state = {
    lights: [1, 1, 1, 0, 0, 0, 0, 0],
    locked: true,
    armed: true,
    temp: 22,
    mode: 0,
  },
  level = 0;
try {
  Object.assign(state, JSON.parse(localStorage.home4 || "{}"));
} catch {}
function time() {
  let t = new Date().toLocaleTimeString("uk-UA", {
    timeZone: "Europe/Kyiv",
    hour: "2-digit",
    minute: "2-digit",
  });
  clock.textContent = t;
  let h = Number(t.slice(0, 2));
  document.querySelector("h1").textContent =
    (h < 5
      ? "Доброї ночі"
      : h < 12
        ? "Доброго ранку"
        : h < 18
          ? "Добрий день"
          : "Добрий вечір") + ", Віталію";
}
time();
setInterval(time, 15000);
function toggle(name, value, action) {
  return (
    "<label>" +
    name +
    '<input type="checkbox" ' +
    (value ? "checked" : "") +
    ' onchange="' +
    action +
    '"></label>'
  );
}
function light(i) {
  return toggle(rooms[i], state.lights[i], "flip(" + i + ")");
}
function flip(i) {
  state.lights[i] = +!state.lights[i];
  state.mode = -1;
  render();
}
function scene(i) {
  state.mode = i;
  state.lights = [
    [1, 1, 1, 0, 0, 0, 0, 0],
    [0, 0, 1, 0, 0, 0, 0, 0],
    [1, 0, 0, 0, 0, 0, 0, 0],
    Array(8).fill(0),
  ][i];
  state.armed = i !== 2;
  state.locked = true;
  state.temp = [22, 20, 22, 18][i];
  render();
}
function floorView(i) {
  level = i;
  render();
}
function chart(c) {
  return (
    '<svg viewBox="0 0 260 50" preserveAspectRatio="none"><path d="M0 44 Q32 42 47 26 T95 24 T139 21 T185 17 T225 18 L260 5" fill="none" stroke="' +
    c +
    '" stroke-width="3"/></svg>'
  );
}
function power() {
  return (
    (1.09 + state.lights.filter(Boolean).length * 0.05)
      .toFixed(2)
      .replace(".", ",") + " кВт"
  );
}
function render() {
  try {
    localStorage.home4 = JSON.stringify(state);
  } catch {}
  leftPane.innerHTML = `<article onclick="panel('Клімат')"><b style="color:#126acb">♨ Клімат ›</b><h2>22,5 °C</h2>Вологість 48% ${chart("#238aff")}<small>Цільова · ${state.temp} °C</small></article>
<article><b><button onclick="panel('Кімнати')" style="padding:4px 0">☀ Освітлення ›</button></b><h2>${state.lights.filter(Boolean).length} із 8</h2>${light(0) + light(4)}</article>`;
  rightPane.innerHTML = `<article onclick="panel('Енергія')"><b class="green">ϟ Енергія ›</b><h2>86%</h2>Споживання <strong>${power()}</strong>${chart("#12b865")}</article><article onclick="panel('Безпека')"><b>◈ Безпека ›</b><p class="green">${state.armed ? "● Під охороною" : "Охорону вимкнено"}</p><small>${state.locked ? "Двері зачинено" : "Двері відчинено"}</small><div class="camera" onclick="event.stopPropagation();panel('Камери')"></div></article>`;
  view.innerHTML =
    level === 0
      ? `<div id="house" style="filter:brightness(${state.lights.some(Boolean) ? 1 : 0.52})"><button aria-label="Вітальня" style="left:42%;top:55%;${state.lights[0] ? "" : "background:#1238"}" onclick="flip(0)"></button><button aria-label="Камера" style="left:65.4%;top:39%" onclick="panel('Камери')"></button><button aria-label="Замок" style="left:82.5%;top:62%" onclick="panel('Безпека')"></button></div>`
      : '<div id="plan">' +
        rooms
          .map((r, i) =>
            Math.floor(i / 4) + 1 === level
              ? `<button class="${state.lights[i] ? "lit" : ""}" onclick="flip(${i})">${r}<br>${state.lights[i] ? "☀ Увімкнено" : "Вимкнено"}</button>`
              : "",
          )
          .join("") +
        "</div>";
  floors.innerHTML = ["Весь дім", "1 поверх", "2 поверх"]
    .map(
      (r, i) =>
        `<button class="${level === i ? "active" : ""}" onclick="floorView(${i})">${r}</button>`,
    )
    .join("");
  scenes.innerHTML =
    modes
      .map(
        (r, i) =>
          `<button class="${state.mode === i ? "active" : ""}" onclick="scene(${i})">${r}</button>`,
      )
      .join("") +
    '<button class="orb" aria-label="Команди" onclick="panel(\'Команди\')"></button>';
}
function panel(name) {
  panelTitle.textContent = name;
  content.innerHTML = {
    Кімнати: rooms.map((_, i) => light(i)).join(""),
    Клімат: `<p>Цільова температура <strong id="targetTemp">${state.temp}</strong> °C</p><input type="range" min="16" max="30" value="${state.temp}" oninput="targetTemp.textContent=state.temp=+this.value;state.mode=-1;render()">`,
    Безпека:
      toggle(
        "Охорона",
        state.armed,
        "state.armed=this.checked;state.mode=-1;render()",
      ) +
      toggle(
        "Замок зачинено",
        state.locked,
        "state.locked=this.checked;state.mode=-1;render()",
      ),
    Камери: '<div class="camera"></div><p>Подвір’я · демонстраційний кадр</p>',
    Енергія: `<h2>${power()}</h2>${chart("#14b566")}<p>Батарея · 86% із 16 кВт·год<br>Орієнтовна автономність · ${((16 * 0.86 * 0.9) / (1.09 + 0.05 * state.lights.filter(Boolean).length)).toFixed(1)} год</p><small>Модель із ККД 90% та постійним навантаженням. Кожна зона додає 50 Вт.</small>`,
    Команди:
      '<p>Введіть назву сценарію або кімнати, щоб перемкнути світло.</p><form onsubmit="command(event)"><input id="cmd" placeholder="Наприклад, Кіно" required><p id="msg"></p><button class="blue">Виконати</button></form>',
  }[name];
  modal.showModal();
}
function command(e) {
  e.preventDefault();
  let s = cmd.value.trim().toLowerCase(),
    i = [...modes, ...rooms].findIndex((x) => x.toLowerCase() === s);
  if (i < 0) {
    msg.textContent = "Спробуйте «Ніч» або «Кухня»";
    return;
  }
  i < 4 ? scene(i) : flip(i - 4);
  modal.close();
}
render();
