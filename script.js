const game = document.getElementById("game");
const target = document.getElementById("target");
// const cursor = document.getElementById("cursor");
const crosshair = document.getElementById("crosshair");
// const restartBtn = document.getElementById("restartBtn");
const hud = document.getElementById("hud");

hud.addEventListener("mouseenter", () => {
    crosshair.style.display = "none";
});

hud.addEventListener("mouseleave", () => {
    crosshair.style.display = "block";
});

let x = window.innerWidth / 2;
let y = window.innerHeight / 2;

let hits = 0;
let miss = 0;
// let reactionTotal = 0;
// let reactionCount = 0;

// let spawnTime = Date.now();

document.addEventListener("keydown", (e) => {

    if (e.key.toLowerCase() === "r") {
        restartGame();
    }

});

function restartGame() {

    hits = 0;
    miss = 0;

    updateHUD();
    spawnTarget();

}

const TARGET_SIZE = 40;

function spawnTarget() {

    target.style.left =
        Math.random() * (window.innerWidth - TARGET_SIZE) + "px";

    target.style.top =
        Math.random() * (window.innerHeight - TARGET_SIZE) + "px";

}

spawnTarget();

game.addEventListener("mousedown", () => {

    const rect = target.getBoundingClientRect();

    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const radius = rect.width / 2;

    const dx = x - centerX;
    const dy = y - centerY;

    const hit = (dx * dx + dy * dy) <= (radius * radius);

    if (hit) {

        hits++;

        target.style.transform = "scale(.8)";

        setTimeout(() => {
            target.style.transform = "scale(1)";
            spawnTarget();
        }, 60);

    } else {

        miss++;

    }

    updateHUD();

});

function updateHUD() {

    document.getElementById("hits").textContent = hits;
    document.getElementById("miss").textContent = miss;

    const total = hits + miss;

    const acc = total === 0 ? 100 : (hits / total * 100);

    document.getElementById("accuracy").textContent = acc.toFixed(1);

}

document.addEventListener("mousemove", (e) => {

    x = e.clientX;
    y = e.clientY;

    crosshair.style.left = x + "px";
    crosshair.style.top = y + "px";

});



updateHUD();