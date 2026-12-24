"use strict";
const byId = id => document.getElementById(id);
const form = byId("response");
const limit = 600000;
let start, interval, timer, total, count;
const format = s => [Math.floor(s / 60), s % 60].map(x => String(x).padStart(2,"0")).join(":");
const elapsed = () => Math.ceil(performance.now() - start);
function closeInterval(t) {
  if (interval !== null && t > interval) {
    total += t - interval;
    count++;
  }
  interval = null;
}
function finish(t) {
  clearInterval(timer);
  const accepted = t <= limit;
  const end = Math.min(t, limit);
  closeInterval(end);
  start = undefined;
  form.querySelector("fieldset").disabled = true;
  byId("workspace").hidden = true;
  byId("result").textContent = accepted ? "Practice response locked" : "Time expired";
  byId("summary").textContent = "Elapsed " + end + " ms · Active " + total + " ms · Intervals " + count;
  byId("finished").hidden = false;
  byId("finished").focus();
}
function tick() {
  if (start === undefined) return;
  const t = elapsed();
  if (t > limit) return finish(t);
  byId("left").textContent = format(Math.ceil((limit-t)/1000));
  byId("active").textContent = format(Math.floor((total + (interval === null ? 0 : t-interval))/1000));
}
byId("begin").onclick = () => {
  start = performance.now();
  interval = null;
  total = count = 0;
  byId("intro").hidden = true;
  byId("workspace").hidden = false;
  byId("toggle").focus();
  tick();
  timer = setInterval(tick, 200);
};
byId("toggle").onclick = () => {
  if (start === undefined) return;
  const t = elapsed();
  if (t > limit) return finish(t);
  if (interval === null) interval = t;
  else closeInterval(t);
  byId("toggle").textContent = interval === null ? "Start interval" : "End interval";
  byId("toggle").setAttribute("aria-pressed", String(interval !== null));
};
form.onsubmit = e => {
  e.preventDefault();
  if (start === undefined) return;
  for (const field of form.querySelectorAll("[required]")) {
    if (!field.value.trim()) { field.focus(); return; }
  }
  finish(elapsed());
};
byId("reset").onclick = () => {
  form.reset();
  byId("recall").selectedIndex = 0;
  location.reload();
};
window.addEventListener("pagehide", () => {
  form.reset();
  byId("recall").selectedIndex = 0;
});
window.addEventListener("pageshow", event => { if (event.persisted) location.reload(); });
