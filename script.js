
const board = document.getElementById("board");
const grid = document.getElementById("grid");
const entities = document.getElementById("entities");
const effects = document.getElementById("effects");

const sunDisplay = document.getElementById("sun");
const scoreDisplay = document.getElementById("score");
const waveDisplay = document.getElementById("wave");
const statusDisplay = document.getElementById("status");

let sun = 150;
let score = 0;
let wave = 1;
let selected = "sunflower";
let shovel = false;
let running = false;
let gameOver = false;

let plants = [];
let zombies = [];
let bullets = [];
let suns = [];

let spawnTimer = 0;
let sunTimer = 0;
let lastTime = 0;
let gameTime = 0;

const prices = {
    sunflower: 50,
    shooter: 100,
    wall: 75,
    ice: 125
};

const plantEmoji = {
    sunflower: "🌻",
    shooter: "🌱",
    wall: "🥔",
    ice: "❄️"
};

const plantHealth = {
    sunflower: 100,
    shooter: 100,
    wall: 600,
    ice: 100
};

// TẠO BẢN ĐỒ 5 X 9
for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 9; c++) {
        const cell = document.createElement("div");
        cell.className = "cell";
        cell.dataset.row = r;
        cell.dataset.col = c;

        cell.addEventListener("click", () => {
            plantAt(r, c);
        });

        grid.appendChild(cell);
    }
}

// CHỌN CÂY
document.querySelectorAll(".plant-card").forEach(card => {
    card.addEventListener("click", () => {
        selected = card.dataset.type;
        shovel = false;

        document.querySelectorAll(".plant-card").forEach(c =>
            c.classList.remove("selected")
        );

        card.classList.add("selected");
    });
});

document.getElementById("shovelBtn").onclick = () => {
    shovel = !shovel;
    selected = null;

    document.querySelectorAll(".plant-card").forEach(c =>
        c.classList.remove("selected")
    );

    statusDisplay.textContent = shovel
        ? "Đã chọn xẻng – nhấn vào cây để xóa"
        : "Sẵn sàng chiến đấu";
};

// VỊ TRÍ THEO PHẦN TRĂM
function position(row, col) {
    return {
        x: (col + 0.5) / 9 * 100,
        y: (row + 0.5) / 5 * 100
    };
}

// TẠO CÂY
function plantAt(row, col) {
    if (!running || gameOver) return;

    const existing = plants.find(p =>
        p.row === row && p.col === col
    );

    if (shovel) {
        if (existing) {
            existing.el.remove();
            plants = plants.filter(p => p !== existing);
        }
        return;
    }

    if (!selected) return;

    if (existing) {
        statusDisplay.textContent = "Ô này đã có cây!";
        return;
    }

    const price = prices[selected];

    if (sun < price) {
        statusDisplay.textContent = "Không đủ mặt trời!";
        return;
    }

    sun -= price;
    updateStats();

    const pos = position(row, col);

    const el = document.createElement("div");
    el.className = "entity plant";
    el.textContent = plantEmoji[selected];
    el.style.left = pos.x + "%";
    el.style.top = pos.y + "%";

    entities.appendChild(el);

    plants.push({
        row,
        col,
        type: selected,
        hp: plantHealth[selected],
        maxHp: plantHealth[selected],
        cooldown: 0,
        el
    });

    statusDisplay.textContent = "Đã trồng cây thành công!";
}

// TẠO ZOMBIE
function spawnZombie() {
    const row = Math.floor(Math.random() * 5);

    const types = [
        { emoji: "🧟", hp: 180, speed: 0.65 },
        { emoji: "🧟‍♂️", hp: 260, speed: 0.48 }
    ];

    const type = Math.random() < 0.75 ? types[0] : types[1];

    const el = document.createElement("div");
    el.className = "entity zombie";
    el.style.left = "100%";
    el.style.top = ((row + 0.5) / 5 * 100) + "%";

    const bar = document.createElement("div");
    bar.className = "bar";

    const inner = document.createElement("div");
    inner.className = "bar-inner";

    bar.appendChild(inner);
    el.appendChild(document.createTextNode(type.emoji));
    el.appendChild(bar);

    entities.appendChild(el);

    zombies.push({
        row,
        x: 100,
        hp: type.hp + wave * 15,
        maxHp: type.hp + wave * 15,
        speed: type.speed + wave * 0.015,
        el,
        bar: inner,
        attackTimer: 0
    });
}

// BẮN ĐẠN
function shoot(plant) {
    const pos = position(plant.row, plant.col);

    const el = document.createElement("div");
    el.className = "bullet";
    el.textContent = plant.type === "ice" ? "❄️" : "🟢";
    el.style.left = pos.x + "%";
    el.style.top = pos.y + "%";

    entities.appendChild(el);

    bullets.push({
        row: plant.row,
        x: pos.x,
        damage: plant.type === "ice" ? 35 : 40,
        ice: plant.type === "ice",
        el
    });
}

// SINH MẶT TRỜI
function createSun(x, y) {
    const el = document.createElement("div");
    el.className = "sun";
    el.textContent = "☀️";
    el.style.left = x + "%";
    el.style.top = y + "%";

    effects.appendChild(el);

    const item = { x, y, el };

    el.onclick = () => {
        if (!suns.includes(item)) return;

        sun += 25;
        suns = suns.filter(s => s !== item);
        el.remove();
        updateStats();
    };

    suns.push(item);

    setTimeout(() => {
        if (suns.includes(item)) {
            suns = suns.filter(s => s !== item);
            el.remove();
        }
    }, 10000);
}

// CẬP NHẬT GIAO DIỆN
function updateStats() {
    sunDisplay.textContent = sun;
    scoreDisplay.textContent = score;
    waveDisplay.textContent = wave;
}

// KIỂM TRA ZOMBIE CHẾT
function damageZombie(zombie, damage, ice) {
    zombie.hp -= damage;

    if (ice) zombie.speed = 0.2;

    zombie.bar.style.width =
        Math.max(0, zombie.hp / zombie.maxHp * 100) + "%";

    if (zombie.hp <= 0) {
        zombie.el.remove();
        zombies = zombies.filter(z => z !== zombie);
        score += 10;
        updateStats();
    }
}

// VÒNG LẶP GAME
function update(delta) {
    if (!running || gameOver) return;

    gameTime += delta;
    spawnTimer += delta;
    sunTimer += delta;

    // SINH ZOMBIE
    if (spawnTimer > Math.max(1.5, 5 - wave * 0.2)) {
        spawnZombie();
        spawnTimer = 0;
    }

    // SINH MẶT TRỜI
    if (sunTimer > 6) {
        createSun(15 + Math.random() * 70, 10 + Math.random() * 75);
        sunTimer = 0;
    }

    // TĂNG WAVE
    wave = Math.floor(gameTime / 35) + 1;
    updateStats();

    // CÂY HOẠT ĐỘNG
    plants.forEach(plant => {
        plant.cooldown -= delta;

        if (plant.type === "sunflower" && plant.cooldown <= 0) {
            const pos = position(plant.row, plant.col);
            createSun(pos.x, pos.y - 7);
            plant.cooldown = 8;
        }

        if (
            (plant.type === "shooter" || plant.type === "ice") &&
            plant.cooldown <= 0
        ) {
            const enemy = zombies.some(z =>
                z.row === plant.row &&
                z.x > position(plant.row, plant.col).x
            );

            if (enemy) {
                shoot(plant);
                plant.cooldown = plant.type === "ice" ? 1.5 : 1.2;
            }
        }
    });

    // ĐẠN DI CHUYỂN
    bullets.forEach(bullet => {
        bullet.x += delta * 35;
        bullet.el.style.left = bullet.x + "%";

        const target = zombies.find(z =>
            z.row === bullet.row &&
            z.x >= bullet.x - 1 &&
            z.x <= bullet.x + 8
        );

        if (target) {
            damageZombie(target, bullet.damage, bullet.ice);
            bullet.el.remove();
            bullets = bullets.filter(b => b !== bullet);
        } else if (bullet.x > 105) {
            bullet.el.remove();
            bullets = bullets.filter(b => b !== bullet);
        }
    });

    // ZOMBIE DI CHUYỂN VÀ TẤN CÔNG
    zombies.forEach(zombie => {
        const blockingPlant = plants.find(p =>
            p.row === zombie.row &&
            Math.abs(zombie.x - position(p.row, p.col).x) < 6
        );

        if (blockingPlant) {
            zombie.attackTimer += delta;

            if (zombie.attackTimer > 0.8) {
                blockingPlant.hp -= 25;
                zombie.attackTimer = 0;

                if (blockingPlant.hp <= 0) {
                    blockingPlant.el.remove();
                    plants = plants.filter(p => p !== blockingPlant);
                }
            }
        } else {
            zombie.x -= zombie.speed * delta;
        }

        zombie.el.style.left = zombie.x + "%";

        if (zombie.x < 5) {
            endGame(false);
        }
    });

    // CẬP NHẬT TRẠNG THÁI
    statusDisplay.textContent =
        "Zombie: " + zombies.length + " | Wave: " + wave;
}

// GAME LOOP
function loop(timestamp) {
    const delta = lastTime
        ? Math.min((timestamp - lastTime) / 1000, 0.05)
        : 0;

    lastTime = timestamp;
    update(delta);

    requestAnimationFrame(loop);
}

requestAnimationFrame(loop);

// BẮT ĐẦU GAME
function startGame() {
    if (running) return;

    running = true;
    gameOver = false;

    document.getElementById("overlay").classList.add("hidden");
    statusDisplay.textContent = "Cuộc chiến bắt đầu!";

    lastTime = 0;
}

document.getElementById("startBtn").onclick = startGame;
document.getElementById("overlayBtn").onclick = () => {
    if (gameOver) {
        restartGame();
    } else {
        startGame();
    }
};

// TẠM DỪNG
document.getElementById("pauseBtn").onclick = () => {
    if (gameOver) return;

    running = !running;

    document.getElementById("pauseBtn").textContent =
        running ? "⏸ TẠM DỪNG" : "▶ TIẾP TỤC";

    statusDisplay.textContent =
        running ? "Đang chiến đấu!" : "Trò chơi đã tạm dừng";
};

// KẾT THÚC GAME
function endGame(win) {
    if (gameOver) return;

    running = false;
    gameOver = true;

    document.getElementById("overlay").classList.remove("hidden");

    document.getElementById("overlayTitle").textContent =
        win ? "🏆 CHIẾN THẮNG!" : "💀 GAME OVER!";

    document.getElementById("overlayText").textContent =
        "Điểm số của bạn: " + score;

    document.getElementById("overlayBtn").textContent = "CHƠI LẠI";
    statusDisplay.textContent = "Trò chơi kết thúc!";
}

// CHƠI LẠI
function restartGame() {
    plants.forEach(p => p.el.remove());
    zombies.forEach(z => z.el.remove());
    bullets.forEach(b => b.el.remove());
    suns.forEach(s => s.el.remove());

    plants = [];
    zombies = [];
    bullets = [];
    suns = [];

    sun = 150;
    score = 0;
    wave = 1;

    spawnTimer = 0;
    sunTimer = 0;
    gameTime = 0;

    running = false;
    gameOver = false;
    lastTime = 0;

    updateStats();

    document.getElementById("pauseBtn").textContent = "⏸ TẠM DỪNG";
    document.getElementById("overlay").classList.add("hidden");

    startGame();
}
