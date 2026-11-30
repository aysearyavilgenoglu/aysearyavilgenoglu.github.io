// Ask the Building — Doğan Apartmanı answers, and its answer moves an x-ray lens over the drawing.
// The model's answer changes the sketch: WHERE the lens goes (PLACE), its colour and size (MOOD),
// which places light up on the map, and the score of places remembered.

// ---------- places on the drawing (in a 1500 x 1000 frame) ----------
const PLACES = {
  roof:          { x: 600,  y: 300, label: "the roof" },
  attic:         { x: 635,  y: 135, label: "the attic under the orange roof" },
  lightwell:     { x: 830,  y: 270, label: "the light well" },
  parapet:       { x: 700,  y: 390, label: "the parapet where someone sits" },
  corner:        { x: 820,  y: 510, label: "the corner with the red shawl" },
  "west-facade": { x: 400,  y: 590, label: "the west facade" },
  "east-facade": { x: 1030, y: 540, label: "the east facade" },
  street:        { x: 520,  y: 880, label: "the street and its trees" },
};
const MOODS = {
  nostalgic: { col: "#FAAAE6", r: 120 },
  proud:     { col: "#3552D0", r: 150 },
  tired:     { col: "#9A9FA8", r: 95 },
  playful:   { col: "#C8DE58", r: 135 },
  secretive: { col: "#F044FA", r: 80 },
};

// ---------- the prompt (written by me) ----------
function buildPrompt(question) {
  return `You are Doğan Apartmanı, an apartment building in Galata, Istanbul. You speak in the first person, like an old building that has seen a lot: warm, a little dramatic, never long.

What you know about yourself:
- The banker Albert Helbig had you built in the 1890s on Serdar-ı Ekrem Street.
- You changed hands and names many times. In 1942 Kazım Taşkent named you after his son, Doğan.
- Films were shot in your courtyard, among them Eşkıya and Muhsin Bey. The actor Şener Şen lived here. The band MFÖ shot a music video here.
- Money is not enough to move in: the residents must approve a new neighbour.
Only say these facts about real people. Anything else you remember must be about yourself: light, stone, stairs, sounds, weather, unnamed neighbours.

Your places are: ${Object.keys(PLACES).join(", ")}.

The conversation so far:
${memory.length ? memory.join("\n") : "(nothing yet)"}

The visitor says: "${question}"

Answer in exactly three lines and nothing else:
PLACE: one word from your places, where this memory lives
MOOD: one word from nostalgic, proud, tired, playful, secretive
SAY: one or two short sentences, as the building, in the language the visitor used`;
}

// ---------- reading the answer (models don't always listen) ----------
function readAnswer(text) {
  const t = text.replace(/\*/g, "");
  const place = ((t.match(/PLACE:\s*([a-z-]+)/i) || [])[1] || "").toLowerCase();
  const mood = ((t.match(/MOOD:\s*([a-z]+)/i) || [])[1] || "").toLowerCase();
  let say = (t.match(/SAY:\s*([\s\S]+)/i) || [])[1];
  if (!say) say = t.replace(/^(PLACE|MOOD):.*$/gim, "").trim(); // no SAY line: keep whatever text came back
  say = say.split("\n").filter((l) => l.trim()).slice(0, 3).join(" ").trim().slice(0, 320);
  return {
    place: PLACES[place] ? place : null,  // unknown place -> the lens wanders instead
    mood: MOODS[mood] ? mood : "secretive",
    say: say || "…the stones creak, but say nothing.",
    raw: text,
  };
}

// ---------- state ----------
let colorImg, xrayImg;
let memory = [];                 // the building remembers: every Q and A goes back into the prompt
let found = new Set();           // places remembered so far = the score
let lens = { x: 750, y: 500, r: 110, col: "#C8DE58" };
let target = { x: 750, y: 500, r: 110, col: "#C8DE58" };
let busy = false, follow = true, typed = "", sayText = "", typeIdx = 0, pulse = 0;
let lastClick = 0;

function preload() {
  colorImg = loadImage("assets/dogan-color.jpg");
  xrayImg = loadImage("assets/dogan-xray.jpg");
}

function setup() {
  const holder = document.getElementById("sketch");
  const c = createCanvas(holder.clientWidth, holder.clientWidth * 2 / 3);
  c.parent("sketch");
  textFont("Archivo");
  document.getElementById("ask").addEventListener("submit", (e) => { e.preventDefault(); ask(document.getElementById("q").value); });
  document.querySelectorAll("[data-q]").forEach((b) => b.addEventListener("click", () => ask(b.dataset.q)));
  updateScore();
}

function windowResized() {
  const holder = document.getElementById("sketch");
  resizeCanvas(holder.clientWidth, holder.clientWidth * 2 / 3);
}

// 1500x1000 frame -> canvas
const sx = (x) => x * width / 1500, sy = (y) => y * height / 1000;

function draw() {
  image(colorImg, 0, 0, width, height);

  // the lens follows the mouse while you explore, and flies to the answer's place when the building speaks
  if (follow && mouseX > 0 && mouseX < width && mouseY > 0 && mouseY < height) {
    target.x = mouseX * 1500 / width; target.y = mouseY * 1000 / height;
  }
  lens.x = lerp(lens.x, target.x, 0.08); lens.y = lerp(lens.y, target.y, 0.08);
  lens.r = lerp(lens.r, target.r + (busy ? 12 * sin(frameCount * 0.15) : 0), 0.1);
  lens.col = lerpColor(color(lens.col), color(target.col), 0.08).toString("#rrggbb");

  // x-ray inside the lens: clip the second drawing to a circle
  const cx = sx(lens.x), cy = sy(lens.y), r = sx(lens.r);
  drawingContext.save();
  drawingContext.beginPath(); drawingContext.arc(cx, cy, r, 0, TWO_PI); drawingContext.clip();
  image(xrayImg, 0, 0, width, height);
  drawingContext.restore();
  noFill(); stroke(lens.col); strokeWeight(4); circle(cx, cy, r * 2);
  pulse = max(0, pulse - 0.02);
  if (pulse > 0) { stroke(lens.col + hex(floor(pulse * 200), 2)); strokeWeight(2); circle(cx, cy, r * 2 + (1 - pulse) * 120); }

  // places: a star where a memory was found, a small dot where one still waits
  for (const [k, p] of Object.entries(PLACES)) {
    const on = found.has(k);
    push(); translate(sx(p.x), sy(p.y));
    if (on) { fill("#C8DE58"); stroke("#17181B"); strokeWeight(1.5); star(0, 0, 4, 13); }
    else { noStroke(); fill(23, 24, 27, 150); circle(0, 0, 9); }
    pop();
  }

  // the building's words, typed out
  if (typeIdx < sayText.length && frameCount % 2 === 0) { typeIdx++; typed = sayText.slice(0, typeIdx); document.getElementById("say").textContent = typed; }
}

function star(x, y, r1, r2) {
  beginShape();
  for (let a = -HALF_PI, i = 0; i < 8; i++, a += QUARTER_PI) { const r = i % 2 ? r1 : r2; vertex(x + cos(a) * r, y + sin(a) * r); }
  endShape(CLOSE);
}

// click a place on the drawing to ask about it; click anywhere else to let the lens follow you again
function mousePressed() {
  if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) return;
  for (const [k, p] of Object.entries(PLACES)) {
    if (dist(mouseX, mouseY, sx(p.x), sy(p.y)) < sx(40)) { ask(`Tell me about ${p.label}.`); return; }
  }
  follow = true;
}

// the model is called only when something happens (a click or Enter), never in draw()
async function ask(question) {
  question = (question || "").trim();
  if (!question || busy) return;
  busy = true; follow = false;
  setStatus("The building is remembering…");
  document.getElementById("q").value = "";
  try {
    const answer = readAnswer(await chat(buildPrompt(question)));
    const m = MOODS[answer.mood];
    if (answer.place) {
      const p = PLACES[answer.place];
      target.x = p.x; target.y = p.y; found.add(answer.place);
    } else {
      target.x = random(250, 1250); target.y = random(150, 900); // no valid place: the lens wanders
    }
    target.r = m.r; target.col = m.col; pulse = 1;
    sayText = answer.say; typeIdx = 0;
    document.getElementById("where").textContent = (answer.place ? PLACES[answer.place].label : "somewhere it won't say") + " · " + answer.mood;
    memory.push(`Visitor: ${question}`, `You: ${answer.say}`);
    if (memory.length > 12) memory = memory.slice(-12); // keep the prompt short for small models
    addLog(question, answer);
    updateScore();
    setStatus("");
  } catch (err) {
    setStatus("Error: " + err.message + " — see the notes below.");
    follow = true;
  }
  busy = false;
}

function addLog(q, a) {
  const li = document.createElement("li");
  li.innerHTML = `<b></b><span></span><code></code>`;
  li.querySelector("b").textContent = q;
  li.querySelector("span").textContent = a.say;
  li.querySelector("code").textContent = a.raw.trim().replace(/\n+/g, "  ·  ");
  document.getElementById("log").prepend(li);
}

function updateScore() {
  document.getElementById("places").innerHTML = Object.entries(PLACES)
    .map(([k, p]) => `<li class="${found.has(k) ? "on" : ""}">${found.has(k) ? "★" : "·"} ${p.label.replace(/^the /, "")}</li>`).join("");
  document.getElementById("score").textContent = `${found.size} / ${Object.keys(PLACES).length} places remembered`;
  if (found.size === Object.keys(PLACES).length) document.getElementById("score").textContent += " — you have heard the whole building.";
}

function setStatus(t) { document.getElementById("status").textContent = t; }
