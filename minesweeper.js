const SIZE = 9;          // Ігрове поле 9x9
const MINES_COUNT = 10;  // Кількість мін

const boardElement = document.getElementById("board");
const minesLeftElement = document.getElementById("minesLeft");
const timerBox = document.getElementById("timerBox");
const statusMsg = document.getElementById("statusMsg");
const restartBtn = document.getElementById("restartBtn");

let grid = [];
let gameOver = false;
let isFirstClick = true; // Прапорець першого ходу
let flagsPlaced = 0;
let seconds = 0;
let timerInterval = null;

// 1. Створення чистого поля без мін до першого кліку
function initGame() {
    clearInterval(timerInterval);
    timerInterval = null;
    seconds = 0;
    timerBox.textContent = "⏱ 000";

    boardElement.innerHTML = "";
    grid = [];
    gameOver = false;
    isFirstClick = true;
    flagsPlaced = 0;

    minesLeftElement.textContent = "💣 " + MINES_COUNT;
    restartBtn.textContent = "😎";
    statusMsg.innerHTML = "<strong>[READY]</strong> Перший клік відкриє ділянку";

    for (let r = 0; r < SIZE; r++) {
        const row = [];
        for (let c = 0; c < SIZE; c++) {
            const cellBtn = document.createElement("button");
            cellBtn.type = "button";
            cellBtn.className = "cell";

            cellBtn.addEventListener("click", function () {
                handleLeftClick(r, c);
            });

            cellBtn.addEventListener("contextmenu", function (e) {
                e.preventDefault();
                toggleFlag(r, c);
            });

            boardElement.appendChild(cellBtn);

            row.push({
                isMine: false,
                isRevealed: false,
                isFlagged: false,
                neighborMines: 0,
                element: cellBtn
            });
        }
        grid.push(row);
    }
}

// 2. Генерація мін ПІСЛЯ першого кліку (зона 3x3 навколо кліку гарантовано порожня)
function placeMinesSafely(safeRow, safeCol) {
    let placed = 0;
    while (placed < MINES_COUNT) {
        const r = Math.floor(Math.random() * SIZE);
        const c = Math.floor(Math.random() * SIZE);

        const isSafeZone = Math.abs(r - safeRow) <= 1 && Math.abs(c - safeCol) <= 1;

        if (!isSafeZone && !grid[r][c].isMine) {
            grid[r][c].isMine = true;
            placed++;
        }
    }

    for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
            if (!grid[r][c].isMine) {
                grid[r][c].neighborMines = countAdjacentMines(r, c);
            }
        }
    }
}

function countAdjacentMines(row, col) {
    let count = 0;
    for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
            const nr = row + dr;
            const nc = col + dc;
            if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && grid[nr][nc].isMine) {
                count++;
            }
        }
    }
    return count;
}

// 3. Обробка лівого кліку (відкриття клітинки або швидке відкриття навколо цифри)
function handleLeftClick(row, col) {
    if (gameOver) return;
    const cell = grid[row][col];
    if (cell.isFlagged) return;

    // Якщо клітинка ВЖЕ відкрита і на ній є цифра — пробуємо відкрити сусідів навколо неї
    if (cell.isRevealed) {
        if (cell.neighborMines > 0) {
            openNeighborsIfFlagged(row, col);
        }
        return;
    }

    if (isFirstClick) {
        isFirstClick = false;
        placeMinesSafely(row, col);
        statusMsg.innerHTML = "<strong>[SCAN]</strong> Поле розміновано на старті";

        timerInterval = setInterval(function () {
            seconds++;
            timerBox.textContent = "⏱ " + String(seconds).padStart(3, "0");
        }, 1000);
    }

    revealCell(row, col);
}

// Швидке відкриття сусідніх клітинок, якщо навколо цифри вже стоїть потрібна кількість прапорців
function openNeighborsIfFlagged(row, col) {
    const cell = grid[row][col];
    let surroundingFlags = 0;

    // Рахуємо прапорці навколо цієї цифри
    for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
            const nr = row + dr;
            const nc = col + dc;
            if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && grid[nr][nc].isFlagged) {
                surroundingFlags++;
            }
        }
    }

    // Якщо кількість прапорців збігається з цифрою — відкриваємо всі решту закритих сусідів
    if (surroundingFlags === cell.neighborMines) {
        for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
                const nr = row + dr;
                const nc = col + dc;
                if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE) {
                    const neighbor = grid[nr][nc];
                    if (!neighbor.isRevealed && !neighbor.isFlagged) {
                        revealCell(nr, nc);
                    }
                }
            }
        }
    }
}

// 4. Рекурсивне відкриття клітинок
function revealCell(row, col) {
    const cell = grid[row][col];
    if (cell.isRevealed || cell.isFlagged) return;

    cell.isRevealed = true;
    cell.element.classList.add("revealed");

    if (cell.isMine) {
        cell.element.textContent = "💣";
        cell.element.classList.add("mine");
        endGame(false);
        return;
    }

    if (cell.neighborMines > 0) {
        cell.element.textContent = cell.neighborMines;
        cell.element.classList.add("n" + cell.neighborMines);
    } else {
        for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
                const nr = row + dr;
                const nc = col + dc;
                if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE) {
                    revealCell(nr, nc);
                }
            }
        }
    }

    checkWin();
}

// 5. Прапорець на правий клік
function toggleFlag(row, col) {
    if (gameOver || isFirstClick) return;
    const cell = grid[row][col];
    if (cell.isRevealed) return;

    cell.isFlagged = !cell.isFlagged;
    if (cell.isFlagged) {
        cell.element.textContent = "🚩";
        cell.element.classList.add("flagged");
        flagsPlaced++;
    } else {
        cell.element.textContent = "";
        cell.element.classList.remove("flagged");
        flagsPlaced--;
    }
    minesLeftElement.textContent = "💣 " + (MINES_COUNT - flagsPlaced);
}

// 6. Перевірка перемоги
function checkWin() {
    let revealedSafe = 0;
    for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
            if (!grid[r][c].isMine && grid[r][c].isRevealed) {
                revealedSafe++;
            }
        }
    }
    if (revealedSafe === SIZE * SIZE - MINES_COUNT) {
        endGame(true);
    }
}

// 7. Кінець гри
function endGame(isWin) {
    gameOver = true;
    clearInterval(timerInterval);

    for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
            if (grid[r][c].isMine) {
                grid[r][c].element.textContent = "💣";
                grid[r][c].element.classList.add("revealed");
            }
        }
    }

    restartBtn.textContent = isWin ? "🏆" : "😵";
    statusMsg.innerHTML = isWin
        ? "<strong>[WIN]</strong> Усі міни знешкоджено за " + seconds + " с!"
        : "<strong>[BOOM]</strong> Вибух! Натисніть 😵 для рестарту";
}

restartBtn.addEventListener("click", initGame);
initGame();