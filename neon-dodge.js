const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const startScreen = document.getElementById('start-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const scoreDisplay = document.getElementById('score');
const finalScoreDisplay = document.getElementById('final-score');
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');

let windowWidth, windowHeight;
let gameLoopId;
let isPlaying = false;
let score = 0;
let frameCount = 0;

// Player Setup
const player = {
    x: 0,
    y: 0,
    width: 35,
    height: 35,
    speed: 8,
    color: '#00ffff',
    glow: '#00ffff'
};

// Controls State
const keys = {
    up: false,
    down: false,
    left: false,
    right: false,
    gamepadActive: false
};

// Enemies
let enemies = [];
let particles = [];
let enemySpeedMultiplier = 1;
let spawnRate = 60; // Spawn every X frames

function resizeCanvas() {
    windowWidth = window.innerWidth;
    windowHeight = window.innerHeight;
    canvas.width = windowWidth;
    canvas.height = windowHeight;
    
    if (!isPlaying && player.x === 0) {
        player.x = windowWidth / 2 - player.width / 2;
        player.y = windowHeight - 100;
    }
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function resetGame() {
    score = 0;
    frameCount = 0;
    enemies = [];
    particles = [];
    enemySpeedMultiplier = 1;
    spawnRate = 60;
    player.x = windowWidth / 2 - player.width / 2;
    scoreDisplay.textContent = score;
}

function spawnEnemy() {
    const size = Math.random() * 25 + 20; // 20 to 45
    const x = Math.random() * (windowWidth - size);
    const speed = (Math.random() * 3 + 3) * enemySpeedMultiplier;
    
    // Add horizontal movement at higher difficulty
    const hSpeed = enemySpeedMultiplier > 1.4 ? (Math.random() - 0.5) * (enemySpeedMultiplier - 1) * 3 : 0;
    
    enemies.push({
        x: x,
        y: -size,
        width: size,
        height: size,
        speed: speed,
        hSpeed: hSpeed,
        color: '#ff0055',
        glow: '#ff0055',
        rotation: 0,
        rotationSpeed: (Math.random() - 0.5) * 0.1
    });
}

function createParticles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
        particles.push({
            x: x,
            y: y,
            vx: (Math.random() - 0.5) * 10,
            vy: (Math.random() - 0.5) * 10,
            size: Math.random() * 5 + 2,
            color: color,
            alpha: 1,
            life: Math.random() * 0.5 + 0.5
        });
    }
}

function update() {
    if (!isPlaying) return;

    // Movement
    if (keys.left) player.x -= player.speed;
    if (keys.right) player.x += player.speed;
    if (keys.up) player.y -= player.speed;
    if (keys.down) player.y += player.speed;

    // Boundaries
    if (player.x < 0) player.x = 0;
    if (player.x + player.width > windowWidth) player.x = windowWidth - player.width;
    if (player.y < 0) player.y = 0;
    if (player.y + player.height > windowHeight) player.y = windowHeight - player.height;

    // Score & Difficulty increase
    frameCount++;
    if (frameCount % 60 === 0) {
        score += 10;
        scoreDisplay.textContent = score;
        
        // Increase difficulty more aggressively every 50 points (5 seconds)
        if (score % 50 === 0) {
            enemySpeedMultiplier += 0.25;
            if (spawnRate > 12) spawnRate -= 5;
            
            // Visual feedback loop for difficulty up
            canvas.style.filter = 'brightness(1.5)';
            setTimeout(() => {
                canvas.style.filter = 'brightness(1)';
            }, 100);
        }
    }

    // Spawn enemies
    if (frameCount % spawnRate === 0) {
        spawnEnemy();
    }

    // Update enemies
    for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        e.y += e.speed;
        
        if (e.hSpeed) {
            e.x += e.hSpeed;
            if (e.x < 0 || e.x + e.width > windowWidth) {
                e.hSpeed *= -1; // Bounce off edges
            }
        }
        
        e.rotation += e.rotationSpeed;

        // Collision Check (AABB with some leniency)
        const margin = 5;
        if (player.x + margin < e.x + e.width - margin &&
            player.x + player.width - margin > e.x + margin &&
            player.y + margin < e.y + e.height - margin &&
            player.y + player.height - margin > e.y + margin) {
            gameOver();
        }

        // Remove off-screen enemies
        if (e.y > windowHeight + 50) {
            enemies.splice(i, 1);
            score += 5; // bonus for dodging
            scoreDisplay.textContent = score;
        }
    }
    
    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= 0.02 / p.life;
        if (p.alpha <= 0) {
            particles.splice(i, 1);
        }
    }
}

function drawGrid() {
    ctx.strokeStyle = 'rgba(0, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    
    const gridSize = 60;
    const offset = (frameCount * (2 * enemySpeedMultiplier)) % gridSize; // Scrolling effect faster with difficulty

    ctx.beginPath();
    for (let y = offset; y < windowHeight; y += gridSize) {
        ctx.moveTo(0, y);
        ctx.lineTo(windowWidth, y);
    }
    for (let x = 0; x < windowWidth; x += gridSize) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, windowHeight);
    }
    ctx.stroke();
}

function drawRectWithGlow(obj, isPlayer = false) {
    ctx.save();
    
    if (!isPlayer) {
        ctx.translate(obj.x + obj.width / 2, obj.y + obj.height / 2);
        ctx.rotate(obj.rotation);
        ctx.translate(-(obj.x + obj.width / 2), -(obj.y + obj.height / 2));
    }
    
    ctx.shadowBlur = isPlayer ? 20 : 15;
    ctx.shadowColor = obj.glow;
    ctx.fillStyle = obj.color;
    
    if (isPlayer) {
        // Player drawn with a slightly different style
        ctx.beginPath();
        ctx.roundRect(obj.x, obj.y, obj.width, obj.height, 8);
        ctx.fill();
        
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.roundRect(obj.x + 6, obj.y + 6, obj.width - 12, obj.height - 12, 4);
        ctx.fill();
    } else {
        // Enemy drawn
        ctx.beginPath();
        ctx.roundRect(obj.x, obj.y, obj.width, obj.height, 4);
        ctx.fill();
        
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.strokeRect(obj.x + 4, obj.y + 4, obj.width - 8, obj.height - 8);
    }
    
    ctx.restore();
}

function drawParticles() {
    particles.forEach(p => {
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
    });
    ctx.globalAlpha = 1;
}

function draw() {
    // Trail effect instead of clearRect
    ctx.fillStyle = 'rgba(5, 5, 16, 0.4)';
    ctx.fillRect(0, 0, windowWidth, windowHeight);

    drawGrid();

    // Draw enemies
    enemies.forEach(e => drawRectWithGlow(e));
    
    drawParticles();

    // Draw player
    if (isPlaying) {
        drawRectWithGlow(player, true);
        
        // Thruster effect
        if (keys.left || keys.right || keys.up || keys.down || isDragging || keys.gamepadActive) {
            ctx.fillStyle = 'rgba(0, 255, 255, 0.5)';
            ctx.beginPath();
            ctx.arc(player.x + player.width/2, player.y + player.height + 5, Math.random() * 5 + 5, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}

function gameLoop() {
    if (!isPlaying) {
        draw(); // draw once more for game over effect
        return;
    }
    
    update();
    draw();
    
    gameLoopId = requestAnimationFrame(gameLoop);
}

function startGame() {
    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    resetGame();
    isPlaying = true;
    gameLoop();
}

function gameOver() {
    isPlaying = false;
    cancelAnimationFrame(gameLoopId);
    finalScoreDisplay.textContent = score;
    gameOverScreen.classList.remove('hidden');
    
    // Create explosion
    createParticles(player.x + player.width/2, player.y + player.height/2, '#ff0000', 50);
    createParticles(player.x + player.width/2, player.y + player.height/2, '#ff00ff', 30);
    
    // Draw explosion effect frame
    draw();
}

// Event Listeners
window.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    if (key === 'arrowup' || key === 'w' || key === 'z') keys.up = true;
    if (key === 'arrowdown' || key === 's') keys.down = true;
    if (key === 'arrowleft' || key === 'a' || key === 'q') keys.left = true;
    if (key === 'arrowright' || key === 'd') keys.right = true;
});

window.addEventListener('keyup', (e) => {
    const key = e.key.toLowerCase();
    if (key === 'arrowup' || key === 'w' || key === 'z') keys.up = false;
    if (key === 'arrowdown' || key === 's') keys.down = false;
    if (key === 'arrowleft' || key === 'a' || key === 'q') keys.left = false;
    if (key === 'arrowright' || key === 'd') keys.right = false;
});

// Mouse/Touch controls
let isDragging = false;

canvas.addEventListener('mousedown', (e) => {
    if (!isPlaying) return;
    isDragging = true;
    updatePlayerPos(e.clientX, e.clientY);
});

canvas.addEventListener('mousemove', (e) => {
    if (isDragging) {
        updatePlayerPos(e.clientX, e.clientY);
    }
});

window.addEventListener('mouseup', () => {
    isDragging = false;
});

canvas.addEventListener('touchstart', (e) => {
    if (!isPlaying) return;
    // Don't prevent default on the start/restart buttons
    if (e.target !== canvas) return;
    e.preventDefault();
    isDragging = true;
    updatePlayerPos(e.touches[0].clientX, e.touches[0].clientY);
}, { passive: false });

canvas.addEventListener('touchmove', (e) => {
    if (!isPlaying || !isDragging) return;
    e.preventDefault();
    updatePlayerPos(e.touches[0].clientX, e.touches[0].clientY);
}, { passive: false });

window.addEventListener('touchend', () => {
    isDragging = false;
});

function updatePlayerPos(clientX, clientY) {
    if (!isPlaying) return;
    let newX = clientX - player.width / 2;
    let newY = clientY - player.height / 2;
    if (newX < 0) newX = 0;
    if (newX + player.width > windowWidth) newX = windowWidth - player.width;
    if (newY < 0) newY = 0;
    if (newY + player.height > windowHeight) newY = windowHeight - player.height;
    player.x = newX;
    player.y = newY;
}

startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);

// --- GAMEPAD SUPPORT ---
let gpStartPressed = false;

function pollGamepad() {
    const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
    let gp = null;
    for (let i = 0; i < gamepads.length; i++) {
        if (gamepads[i]) {
            gp = gamepads[i];
            break; // Use the first connected gamepad
        }
    }
    
    if (gp) {
        let startIsPressed = (gp.buttons[0] && gp.buttons[0].pressed) || (gp.buttons[9] && gp.buttons[9].pressed);
        
        if (!isPlaying) {
            if (startIsPressed && !gpStartPressed) {
                if (!gameOverScreen.classList.contains('hidden') || !startScreen.classList.contains('hidden')) {
                    startGame();
                }
            }
        }
        gpStartPressed = startIsPressed;
        
        if (isPlaying) {
            const deadzone = 0.2;
            const axisX = gp.axes[0] || 0;
            const axisY = gp.axes[1] || 0;
            
            let dpadUp = gp.buttons[12] && gp.buttons[12].pressed;
            let dpadDown = gp.buttons[13] && gp.buttons[13].pressed;
            let dpadLeft = gp.buttons[14] && gp.buttons[14].pressed;
            let dpadRight = gp.buttons[15] && gp.buttons[15].pressed;

            keys.gamepadActive = false;
            
            if (axisX < -deadzone || dpadLeft) {
                player.x -= player.speed;
                keys.gamepadActive = true;
            }
            else if (axisX > deadzone || dpadRight) {
                player.x += player.speed;
                keys.gamepadActive = true;
            }
            
            if (axisY < -deadzone || dpadUp) {
                player.y -= player.speed;
                keys.gamepadActive = true;
            }
            else if (axisY > deadzone || dpadDown) {
                player.y += player.speed;
                keys.gamepadActive = true;
            }
        }
    }
    
    requestAnimationFrame(pollGamepad);
}
// Start polling for gamepad inputs
pollGamepad();

// Draw initial state (background and grid)
draw();
