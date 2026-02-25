class GameField {
    #size;
    #gridElement;
    #cells;

    constructor(size = 10) {
        this.#size = size;
        this.#gridElement = document.getElementById('game-field');
        this.#cells = [];
        this.#createField();
    }

    #createField() {
        this.#gridElement.innerHTML = '';
        this.#cells = [];
        this.#gridElement.style.setProperty('--field-size', this.#size);

        for (let y = 0; y < this.#size; y++) {
            for (let x = 0; x < this.#size; x++) {
                const cell = document.createElement('div');
                cell.className = 'cell';
                cell.dataset.x = x;
                cell.dataset.y = y;
                this.#gridElement.appendChild(cell);
                this.#cells.push(cell);
            }
        }
    }

    getCell(x, y) {
        const normalizedX = ((x % this.#size) + this.#size) % this.#size;
        const normalizedY = ((y % this.#size) + this.#size) % this.#size;
        const index = normalizedY * this.#size + normalizedX;
        return this.#cells[index];
    }

    addClass(x, y, className) {
        const cell = this.getCell(x, y);
        if (cell) cell.classList.add(className);
    }

    removeClass(x, y, className) {
        const cell = this.getCell(x, y);
        if (cell) cell.classList.remove(className);
    }

    clearCell(x, y) {
        const cell = this.getCell(x, y);
        if (cell) {
            cell.classList.remove('snake', 'snake-head', 'apple');
        }
    }

    clearAll() {
        for (let y = 0; y < this.#size; y++) {
            for (let x = 0; x < this.#size; x++) {
                this.clearCell(x, y);
            }
        }
    }

    getSize() {
        return this.#size;
    }

    resize(newSize) {
        this.#size = newSize;
        this.#createField();
    }
}

class Snake {
    #segments;
    #direction;
    #nextDirection;
    #fieldSize;

    static DIRECTIONS = {
        UP: { dx: 0, dy: -1 },
        DOWN: { dx: 0, dy: 1 },
        LEFT: { dx: -1, dy: 0 },
        RIGHT: { dx: 1, dy: 0 }
    };

    constructor(fieldSize) {
        this.#fieldSize = fieldSize;
        this.#segments = [];
        this.#direction = Snake.DIRECTIONS.RIGHT;
        this.#nextDirection = Snake.DIRECTIONS.RIGHT;
    }

    reset() {
        const centerX = Math.floor(this.#fieldSize / 2);
        const centerY = Math.floor(this.#fieldSize / 2);
        this.#segments = [
            { x: centerX - 1, y: centerY },
            { x: centerX, y: centerY }
        ];
        this.#direction = Snake.DIRECTIONS.RIGHT;
        this.#nextDirection = Snake.DIRECTIONS.RIGHT;
    }

    getHead() {
        return this.#segments[this.#segments.length - 1];
    }

    getSegments() {
        return [...this.#segments];
    }

    setDirection(direction) {
        if (!direction) return;
        const isOpposite =
            direction.dx === -this.#direction.dx && direction.dy === -this.#direction.dy;
        if (!isOpposite) {
            this.#nextDirection = direction;
        }
    }

    move(wrapThroughWalls = true) {
        this.#direction = this.#nextDirection;
        const head = this.getHead();
        let newX = head.x + this.#direction.dx;
        let newY = head.y + this.#direction.dy;

        if (wrapThroughWalls) {
            newX = (newX + this.#fieldSize) % this.#fieldSize;
            newY = (newY + this.#fieldSize) % this.#fieldSize;
        }

        const newHead = { x: newX, y: newY };
        this.#segments.push(newHead);
        this.#segments.shift();
        return newHead;
    }

    grow(wrapThroughWalls = true) {
        this.#direction = this.#nextDirection;
        const head = this.getHead();
        let newX = head.x + this.#direction.dx;
        let newY = head.y + this.#direction.dy;

        if (wrapThroughWalls) {
            newX = (newX + this.#fieldSize) % this.#fieldSize;
            newY = (newY + this.#fieldSize) % this.#fieldSize;
        }

        const newHead = { x: newX, y: newY };
        this.#segments.push(newHead);
        return newHead;
    }

    isInBounds(x, y) {
        return x >= 0 && x < this.#fieldSize && y >= 0 && y < this.#fieldSize;
    }

    checkSelfCollision() {
        const head = this.getHead();
        return this.#segments.slice(0, -1).some(seg => seg.x === head.x && seg.y === head.y);
    }
}

class Apple {
    #position;
    #fieldSize;

    constructor(fieldSize) {
        this.#fieldSize = fieldSize;
        this.#position = null;
    }

    spawn(occupiedCells) {
        const freeCells = [];
        for (let y = 0; y < this.#fieldSize; y++) {
            for (let x = 0; x < this.#fieldSize; x++) {
                const isOccupied = occupiedCells.some(cell => cell.x === x && cell.y === y);
                if (!isOccupied) freeCells.push({ x, y });
            }
        }
        if (freeCells.length === 0) return null;
        const randomIndex = Math.floor(Math.random() * freeCells.length);
        this.#position = freeCells[randomIndex];
        return this.#position;
    }

    getPosition() {
        return this.#position ? { ...this.#position } : null;
    }

    isAt(x, y) {
        return this.#position && this.#position.x === x && this.#position.y === y;
    }
}

class Game {
    #field;
    #snake;
    #apple;
    #score;
    #isRunning;
    #gameLoopId;
    #interval;
    #scoreElement;
    #bestScoreElement;
    #bestResultContainer;
    #restartBtn;
    #fieldElement;
    #wrapWalls;
    #speedIncreases;
    #mode;
    #classicBtn;
    #advancedBtn;
    #advancedSetup;
    #fieldSizeInput;

    static STORAGE_KEY_CLASSIC = 'snakeBestScore';
    static STORAGE_KEY_ADVANCED = 'snakeBestScoreAdvanced';
    static MOVE_INTERVAL = 500;
    static MIN_FIELD_SIZE = 2;
    static MAX_FIELD_SIZE = 25;

    constructor() {
        this.#score = 0;
        this.#isRunning = false;
        this.#gameLoopId = null;
        this.#interval = Game.MOVE_INTERVAL;
        this.#mode = 'classic';

        this.#scoreElement = document.getElementById('score');
        this.#bestScoreElement = document.getElementById('best-score');
        this.#bestResultContainer = document.getElementById('best-result-container');
        this.#restartBtn = document.getElementById('restart-btn');
        this.#fieldElement = document.getElementById('game-field');
        this.#classicBtn = document.getElementById('classic-btn');
        this.#advancedBtn = document.getElementById('advanced-btn');
        this.#advancedSetup = document.getElementById('advanced-setup');
        this.#fieldSizeInput = document.getElementById('field-size');

        this.#createGameObjects(10);
        this.#init();
    }

    #createGameObjects(size) {
        this.#field = new GameField(size);
        this.#snake = new Snake(size);
        this.#apple = new Apple(size);
    }

    #init() {
        this.#snake.reset();
        this.#renderSnake();
        this.#updateScoreDisplay();
        this.#loadBestScore();
        this.#restartBtn.classList.add('hidden');
        this.#fieldElement.classList.remove('game-over');

        this.#fieldElement.addEventListener('click', () => this.#onFieldClick());
        this.#restartBtn.addEventListener('click', () => this.restart());
        document.addEventListener('keydown', (e) => this.#onKeyDown(e));

        this.#classicBtn.addEventListener('click', () => this.#switchMode('classic'));
        this.#advancedBtn.addEventListener('click', () => this.#switchMode('advanced'));
        this.#fieldSizeInput.addEventListener('change', () => {
            if (this.#mode === 'advanced' && !this.#isRunning) {
                const size = this.#getFieldSize();
                this.#fieldSizeInput.value = size;
                this.#field.resize(size);
                this.#snake = new Snake(size);
                this.#apple = new Apple(size);
                this.#snake.reset();
                this.#field.clearAll();
                this.#renderSnake();
            }
        });
    }

    #switchMode(mode) {
        if (this.#isRunning) return;

        this.#mode = mode;
        this.#classicBtn.classList.toggle('mode-btn-active', mode === 'classic');
        this.#advancedBtn.classList.toggle('mode-btn-active', mode === 'advanced');
        this.#advancedSetup.classList.toggle('hidden', mode === 'classic');

        const size = mode === 'classic' ? 10 : this.#getFieldSize();
        this.#fieldSizeInput.value = size;
        this.#field.resize(size);
        this.#snake = new Snake(size);
        this.#apple = new Apple(size);
        this.#snake.reset();
        this.#field.clearAll();
        this.#renderSnake();
        this.#loadBestScore();
    }

    #getFieldSize() {
        const value = parseInt(this.#fieldSizeInput.value, 10);
        const clamped = Math.max(Game.MIN_FIELD_SIZE, Math.min(Game.MAX_FIELD_SIZE, value));
        return isNaN(value) ? 10 : clamped;
    }

    #loadBestScore() {
        const key = this.#mode === 'classic' ? Game.STORAGE_KEY_CLASSIC : Game.STORAGE_KEY_ADVANCED;
        const saved = localStorage.getItem(key);
        if (saved !== null) {
            this.#bestScoreElement.textContent = saved;
            this.#bestResultContainer.classList.remove('hidden');
        } else {
            this.#bestResultContainer.classList.add('hidden');
        }
    }

    #onFieldClick() {
        if (!this.#isRunning) {
            this.start();
        }
    }

    #onKeyDown(e) {
        const keyMap = {
            ArrowUp: Snake.DIRECTIONS.UP,
            ArrowDown: Snake.DIRECTIONS.DOWN,
            ArrowLeft: Snake.DIRECTIONS.LEFT,
            ArrowRight: Snake.DIRECTIONS.RIGHT
        };
        if (keyMap[e.key]) {
            e.preventDefault();
            this.#snake.setDirection(keyMap[e.key]);
        }
    }

    #renderSnake() {
        const segments = this.#snake.getSegments();
        segments.forEach((seg, index) => {
            if (!this.#snake.isInBounds(seg.x, seg.y)) return;
            const isHead = index === segments.length - 1;
            this.#field.addClass(seg.x, seg.y, isHead ? 'snake-head' : 'snake');
        });
    }

    #renderApple() {
        const pos = this.#apple.getPosition();
        if (pos) {
            this.#field.addClass(pos.x, pos.y, 'apple');
        }
    }

    #updateScoreDisplay() {
        this.#scoreElement.textContent = this.#score;
    }

    #gameOver() {
        this.#isRunning = false;
        clearInterval(this.#gameLoopId);

        const key = this.#mode === 'classic' ? Game.STORAGE_KEY_CLASSIC : Game.STORAGE_KEY_ADVANCED;
        const bestScore = parseInt(localStorage.getItem(key) || '0', 10);
        if (this.#score > bestScore) {
            localStorage.setItem(key, String(this.#score));
            this.#bestScoreElement.textContent = this.#score;
            this.#bestResultContainer.classList.remove('hidden');
        }

        this.#fieldElement.classList.add('game-over');
        this.#restartBtn.classList.remove('hidden');
    }

    #getCurrentInterval() {
        if (this.#mode !== 'advanced') return Game.MOVE_INTERVAL;
        const decrease = this.#score * 25;
        return Math.max(150, Game.MOVE_INTERVAL - decrease);
    }

    #gameLoop() {
        const head = this.#snake.getHead();
        let newHead;

        if (this.#apple.isAt(head.x, head.y)) {
            this.#score++;
            this.#updateScoreDisplay();
            const oldApplePos = this.#apple.getPosition();
            if (oldApplePos) {
                this.#field.removeClass(oldApplePos.x, oldApplePos.y, 'apple');
            }
            newHead = this.#snake.grow(this.#wrapWalls);
            const newPos = this.#apple.spawn(this.#snake.getSegments());
            if (!newPos) {
                this.#gameOver();
                return;
            }
            if (this.#speedIncreases && this.#gameLoopId) {
                clearInterval(this.#gameLoopId);
                this.#gameLoopId = setInterval(() => this.#gameLoop(), this.#getCurrentInterval());
            }
        } else {
            newHead = this.#snake.move(this.#wrapWalls);
        }

        if (!this.#wrapWalls && !this.#snake.isInBounds(newHead.x, newHead.y)) {
            this.#gameOver();
            return;
        }

        if (this.#snake.checkSelfCollision()) {
            this.#field.clearAll();
            this.#renderSnake();
            this.#renderApple();
            this.#gameOver();
            return;
        }

        this.#field.clearAll();
        this.#renderSnake();
        this.#renderApple();
    }

    start() {
        if (this.#isRunning) return;

        this.#wrapWalls = this.#mode === 'classic';
        this.#speedIncreases = this.#mode === 'advanced';

        if (this.#mode === 'advanced') {
            const size = this.#getFieldSize();
            if (size < Game.MIN_FIELD_SIZE || size > Game.MAX_FIELD_SIZE) return;
            this.#field.resize(size);
            this.#snake = new Snake(size);
            this.#apple = new Apple(size);
        }

        this.#isRunning = true;
        this.#score = 0;
        this.#snake.reset();
        this.#field.clearAll();

        const initialPos = this.#apple.spawn(this.#snake.getSegments());
        if (!initialPos) return;

        this.#updateScoreDisplay();
        this.#renderSnake();
        this.#renderApple();

        this.#interval = this.#getCurrentInterval();
        this.#gameLoopId = setInterval(() => this.#gameLoop(), this.#interval);
    }

    stop() {
        this.#isRunning = false;
        clearInterval(this.#gameLoopId);
    }

    restart() {
        this.stop();
        this.#field.clearAll();
        this.#snake.reset();
        this.#renderSnake();
        this.#loadBestScore();
        this.#restartBtn.classList.add('hidden');
        this.#fieldElement.classList.remove('game-over');
        this.#score = 0;
        this.#updateScoreDisplay();
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new Game();
});
