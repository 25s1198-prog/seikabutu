const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const medalsEl = document.getElementById("medals");
const startBtn = document.getElementById("startBtn");
const resetBtn = document.getElementById("resetBtn");

let score = 0;
let medals = 0;
let running = false;

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 背景
  ctx.fillStyle = "#0f2a44";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // 仮の文字表示
  ctx.fillStyle = "#e6f0ff";
  ctx.font = "20px sans-serif";
  ctx.fillText("準備中: 釣りゲーム", 20, 40);

  if (running) {
    requestAnimationFrame(draw);
  }
}

function updateUI() {
  scoreEl.textContent = `Score: ${score}`;
  medalsEl.textContent = `Medals: ${medals}`;
}

startBtn.addEventListener("click", () => {
  if (!running) {
    running = true;
    draw();
  }
});

resetBtn.addEventListener("click", () => {
  running = false;
  score = 0;
  medals = 0;
  updateUI();
  draw();
});

updateUI();
draw();