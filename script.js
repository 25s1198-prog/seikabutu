const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// --- 設定エリア ---
const SEA_LEVEL = 100;        
const MAX_FISH_COUNT = 8;     
// ----------------

// ゲームの状態管理
const gameState = {
  score: 0,           
  frameCount: 0,
  message: "",        
  messageTimer: 0,
  catchBonus: 0.0,    // 失敗時の救済ボーナス
  kingPenalty: 0.0,   // King捕獲時のペナルティ
  nextKingScore: 2500 // 次にKingが出るスコア
};

// 釣り針の設定
const hook = {
  x: canvas.width / 2,
  y: 50,
  width: 20,
  height: 30,
  speed: 5,
  dropSpeed: 4,
  returnSpeed: 6,
  state: 'idle',
  color: '#f1c40f',
  caughtFish: null    
};

// 魚を管理する配列
let fishes = [];

// キー入力の状態
const keys = {
  ArrowLeft: false,
  ArrowRight: false
};

// キーボードイベント
document.addEventListener("keydown", (e) => {
  if (e.code === "ArrowLeft") keys.ArrowLeft = true;
  if (e.code === "ArrowRight") keys.ArrowRight = true;

  if (e.code === "Space") {
    if (hook.state === 'idle') {
      hook.state = 'dropping'; 
    } else if (hook.state === 'dropping') {
      hook.state = 'stopped'; 
    } else if (hook.state === 'stopped') {
      hook.state = 'returning'; 
    }
  }
});

document.addEventListener("keyup", (e) => {
  if (e.code === "ArrowLeft") keys.ArrowLeft = false;
  if (e.code === "ArrowRight") keys.ArrowRight = false;
});

// --- King(王冠魚)を生み出す関数 ---
function spawnKing() {
  const startSide = Math.random() < 0.5 ? 'left' : 'right';
  
  // 巨大なので画面内に収まるようY座標を調整
  const deepY = SEA_LEVEL + 120 + Math.random() * (canvas.height - SEA_LEVEL - 240);

  // Normalの速度計算式
  const normalSpeedBase = (1.0 + Math.random() * 1.5) * 1.6;
  
  // Kingのスペック設定
  const fishType = 'king';
  const fishColor = '#800080'; // Purple
  const pointValue = 800;
  
  // サイズ: Normal(40x20)の 6倍
  const w = 240; 
  const h = 120; 
  
  const speed = normalSpeedBase * 0.8; // Normalの0.8倍

  const startX = (startSide === 'left') ? -w - 10 : canvas.width + w + 10;

  fishes.push({
    x: startX, 
    y: deepY,
    width: w,
    height: h,
    dx: startSide === 'left' ? speed : -speed, 
    color: fishColor, 
    direction: startSide,
    points: pointValue, 
    type: fishType      
  });

  // 出現メッセージ
  gameState.message = "KING APPEARED!";
  gameState.messageTimer = 120;
}

// --- 通常の魚を生み出す関数 ---
function spawnFish() {
  const startSide = Math.random() < 0.5 ? 'left' : 'right';
  const deepY = SEA_LEVEL + 60 + Math.random() * (canvas.height - SEA_LEVEL - 120);
  
  const rand = Math.random();
  const masterAllowed = gameState.frameCount > 600; 

  let fishType, fishColor, speed, pointValue, w, h;

  if (masterAllowed && rand < 0.05) {
    // === Master (ヌシ) ===
    fishType = 'master';
    fishColor = '#FFD700'; 
    pointValue = 600;      
    w = 120; h = 60;       
    speed = (1.0 + Math.random() * 1.5) * 2.0;

  } else if (rand < 0.25) {
    // === Special (赤) ===
    fishType = 'special';
    fishColor = '#FF0000'; 
    pointValue = 300;      
    w = 40; h = 20;
    speed = (2.0 + Math.random() * 1.5) * 1.5; 

  } else if (rand < 0.45) {
    // === Big (青) ===
    fishType = 'big';
    fishColor = '#00008B'; 
    pointValue = 200;      
    w = 120; h = 60;       
    speed = 0.8 + Math.random() * 1.0; 

  } else {
    // === Normal (普通) ===
    fishType = 'normal';
    const randomHue = 70 + Math.random() * 260; 
    fishColor = `hsl(${randomHue}, 70%, 60%)`;
    pointValue = 100;      
    w = 40; h = 20;
    speed = (1.0 + Math.random() * 1.5) * 1.6;
  }

  const startX = (startSide === 'left') ? -w - 10 : canvas.width + w + 10;

  fishes.push({
    x: startX, 
    y: deepY,
    width: w,
    height: h,
    dx: startSide === 'left' ? speed : -speed, 
    color: fishColor, 
    direction: startSide,
    points: pointValue, 
    type: fishType      
  });
}
// ------------------------------------------------

// メインループ（計算）
function update() {
  gameState.frameCount++;

  // スコアによるKing出現判定
  if (gameState.score >= gameState.nextKingScore) {
    spawnKing();
    gameState.nextKingScore += 2500; // 次の目標を設定
  }

  if (gameState.messageTimer > 0) {
    gameState.messageTimer--;
    if (gameState.messageTimer === 0) {
      gameState.message = ""; 
    }
  }

  // 1. 釣り針の動き
  if (hook.state === 'idle') {
    if (keys.ArrowLeft && hook.x > 0) hook.x -= hook.speed;
    if (keys.ArrowRight && hook.x < canvas.width - hook.width) hook.x += hook.speed;
  }
  
  if (hook.state === 'dropping') {
    hook.y += hook.dropSpeed;
    if (hook.y + hook.height >= canvas.height) hook.state = 'returning';
  }
  
  // 停止中の魚ヒット判定
  if (hook.state === 'stopped') {
    for (let i = 0; i < fishes.length; i++) {
      const fish = fishes[i];

      // 当たり判定 (中心基準 + 90%サイズ)
      const hitScale = 0.9; 
      const hitW = fish.width * hitScale;
      const hitH = fish.height * hitScale;
      
      const hitX = fish.x - hitW / 2;
      const hitY = fish.y - hitH / 2;

      // 矩形の当たり判定 (AABB)
      if (
        hook.x < hitX + hitW &&
        hook.x + hook.width > hitX &&
        hook.y < hitY + hitH &&
        hook.y + hook.height > hitY
      ) {
        
        // --- 確率計算 ---
        let chance = 1.0; 

        if (fish.type === 'king') {
          // King: 基本0.7 - ペナルティ(0.0 or 0.1)
          chance = 0.7 - gameState.kingPenalty;
        } else if (fish.type === 'master') {
          chance = 0.4;
        } else if (fish.type === 'big') {
          chance = 0.7;
        }

        // 対象魚種なら「救済ボーナス」を加算
        if (['special', 'big', 'master', 'king'].includes(fish.type)) {
            chance += gameState.catchBonus;
        }

        // 成功判定
        let isCaught = false;
        if (Math.random() < chance) {
            isCaught = true;
        }

        // --- 結果処理 ---
        if (isCaught) {
          hook.caughtFish = fish;
          fishes.splice(i, 1);
          hook.state = 'returning';

          // ボーナスリセット
          if (['special', 'big', 'master', 'king'].includes(fish.type)) {
              gameState.catchBonus = 0.0;
          }

          // King捕獲時のペナルティ設定
          if (fish.type === 'king') {
              gameState.kingPenalty = 0.1; // 重複せず0.1に固定
          }

        } else {
          gameState.message = "ESCAPE!";
          gameState.messageTimer = 60;
          fishes.splice(i, 1);
          hook.state = 'returning';

          // 失敗時の救済ボーナス付与
          if (['special', 'big', 'master', 'king'].includes(fish.type)) {
              gameState.catchBonus = 0.1;
          }
        }
        
        break; 
      }
    }
  }

  if (hook.state === 'returning') {
    hook.y -= hook.returnSpeed;
    
    if (hook.caughtFish) {
      // 魚の中心位置調整
      hook.caughtFish.x = hook.x + hook.width/2 - hook.caughtFish.width/2; 
      hook.caughtFish.y = hook.y + hook.height - 10;
    }

    if (hook.y <= 50) {
      hook.y = 50;
      hook.state = 'idle';
      
      if (hook.caughtFish) {
        gameState.score += hook.caughtFish.points; 
        gameState.message = `GET! +${hook.caughtFish.points}`;
        gameState.messageTimer = 60; 
        hook.caughtFish = null;      
      }
    }
  }

  // 2. 魚の管理
  if (fishes.length < 3) {
    spawnFish();
  } else if (fishes.length < MAX_FISH_COUNT) {
    if (Math.random() < 0.03) {
      spawnFish();
    }
  }

  for (let i = 0; i < fishes.length; i++) {
    fishes[i].x += fishes[i].dx;
  }

  fishes = fishes.filter(fish => fish.x > -400 && fish.x < canvas.width + 400);
}

// 描画処理
function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 背景
  ctx.fillStyle = "#87CEEB";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // 奥の波
  ctx.fillStyle = "#1E90FF";
  ctx.beginPath();
  ctx.moveTo(0, canvas.height);
  for (let x = 0; x <= canvas.width; x += 10) {
    const y = SEA_LEVEL + Math.sin(x * 0.01 + gameState.frameCount * 0.05) * 10;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(canvas.width, canvas.height);
  ctx.lineTo(0, canvas.height);
  ctx.fill();

  // 手前の波
  ctx.fillStyle = "rgba(30, 144, 255, 0.5)";
  ctx.beginPath();
  ctx.moveTo(0, canvas.height);
  for (let x = 0; x <= canvas.width; x += 10) {
    const y = SEA_LEVEL + 5 + Math.sin(x * 0.015 + gameState.frameCount * 0.03) * 12;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(canvas.width, canvas.height);
  ctx.lineTo(0, canvas.height);
  ctx.fill();

  // 魚の描画
  fishes.forEach(fish => {
    drawFish(fish);
  });

  if (hook.caughtFish) {
    drawFish(hook.caughtFish);
  }

  // 釣り糸
  ctx.beginPath();
  ctx.moveTo(hook.x + hook.width / 2, 0);
  ctx.lineTo(hook.x + hook.width / 2, hook.y);
  ctx.strokeStyle = "white";
  ctx.lineWidth = 2;
  ctx.stroke();

  // 釣り針
  if (hook.state === 'stopped') {
    ctx.fillStyle = "red";
  } else {
    ctx.fillStyle = hook.color;
  }
  ctx.fillRect(hook.x, hook.y, hook.width, hook.height);

  // GET / ESCAPE メッセージ
  if (gameState.message) {
    if (gameState.message === "ESCAPE!") {
        ctx.fillStyle = "red";
    } else if (gameState.message === "KING APPEARED!") {
        ctx.fillStyle = "purple"; 
    } else {
        ctx.fillStyle = "yellow";
    }
    
    ctx.strokeStyle = "black";
    ctx.lineWidth = 2;
    ctx.font = "bold 40px Arial";
    ctx.textAlign = "center";
    ctx.strokeText(gameState.message, canvas.width / 2, canvas.height / 2);
    ctx.fillText(gameState.message, canvas.width / 2, canvas.height / 2);
  }

  // スコア表示 (左上)
  ctx.fillStyle = "black";
  ctx.font = "bold 24px Arial";
  ctx.textAlign = "left";
  ctx.fillText(`Score: ${gameState.score}`, 10, 30);
  ctx.font = "16px Arial";
  ctx.fillText(`Next King: ${gameState.nextKingScore}`, 10, 50);

  // ★追加: 操作説明の表示 (右上)
  ctx.fillStyle = "white";      // 白文字
  ctx.strokeStyle = "black";    // 黒縁
  ctx.lineWidth = 1;
  ctx.font = "bold 16px Arial";
  ctx.textAlign = "right";      // 右揃え

  const guideX = canvas.width - 20;
  const guideY1 = 30;
  const guideY2 = 55;

  // 移動の説明
  ctx.strokeText("移動: ← →", guideX, guideY1);
  ctx.fillText("移動: ← →", guideX, guideY1);

  // 釣り針操作の説明
  ctx.strokeText("釣り針: スペース", guideX, guideY2);
  ctx.fillText("釣り針: スペース", guideX, guideY2);
  // ---------------------------

  requestAnimationFrame(loop);
}

// 魚描画関数
function drawFish(fish) {
  ctx.fillStyle = fish.color;
  ctx.beginPath();
  ctx.ellipse(fish.x, fish.y, fish.width / 2, fish.height / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  
  // --- 王冠の描画 (Kingのみ) ---
  if (fish.type === 'king') {
    ctx.fillStyle = "#FFD700"; // Gold Crown
    const crownBaseY = fish.y - fish.height / 2;
    const cw = 60; 
    const ch = 45; 
    
    ctx.beginPath();
    ctx.moveTo(fish.x - cw/2, crownBaseY);
    ctx.lineTo(fish.x - cw/2, crownBaseY - ch);
    ctx.lineTo(fish.x - cw/6, crownBaseY - ch/2);
    ctx.lineTo(fish.x, crownBaseY - ch * 1.2);
    ctx.lineTo(fish.x + cw/6, crownBaseY - ch/2);
    ctx.lineTo(fish.x + cw/2, crownBaseY - ch);
    ctx.lineTo(fish.x + cw/2, crownBaseY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "black";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  // ---------------------------

  ctx.fillStyle = "white";
  let eyeOffset = fish.width * 0.25; 
  if (fish.dx < 0) eyeOffset = -eyeOffset; 
  
  const eyeX = fish.x + eyeOffset;
  const eyeSize = fish.width * 0.1; 

  ctx.beginPath();
  ctx.arc(eyeX, fish.y - 5, eyeSize, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "black";
  ctx.beginPath();
  ctx.arc(eyeX, fish.y - 5, eyeSize/2, 0, Math.PI * 2);
  ctx.fill();
}

function loop() {
  update();
  draw();
}

loop();