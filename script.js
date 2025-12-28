/**
 * Fractal Explorer
 * Core Logic for rendering Mandelbrot and Julia sets.
 */

// --- Constants & Config ---
const CONFIG = {
    canvasId: 'fractalCanvas',
    maxIterations: 100,
    zoomFactor: 1.2, // Zoom speed
    defaultMandelbrot: { x: -0.5, y: 0, zoom: 300 }, // Initial view for Mandelbrot
    defaultJulia: { x: 0, y: 0, zoom: 300, cRe: -0.7, cIm: 0.27015 },
    defaultBurningShip: { x: -0.5, y: -0.5, zoom: 200 },
    defaultTricorn: { x: 0, y: 0, zoom: 200 },
    defaultNewton: { x: 0, y: 0, zoom: 150 },
    defaultSierpinski: { x: 0.5, y: 0.5, zoom: 400 },
    defaultPhoenix: { x: 0, y: 0, zoom: 300, cRe: 0.56667, cIm: -0.5, p: -0.5 },
    defaultLyapunov: { x: 3.0, y: 3.4, zoom: 200, sequence: "AABAB" },
    defaultBarnsleyFern: { x: 0, y: 5, zoom: 80, points: 50000 },
    colorSchemes: {
        classic: (n, max) => {
            if (n === max) return [0, 0, 0];
            const t = n / max;
            return [t * 255, t * 100, t * 255]; // Purple Haze
        },
        fire: (n, max) => {
            if (n === max) return [0, 0, 0];
            const t = n / max;
            return [t * 255, Math.pow(t, 2) * 255, Math.pow(t, 4) * 255];
        },
        ocean: (n, max) => {
            if (n === max) return [0, 0, 0];
            const t = n / max;
            return [Math.pow(t, 3) * 50, t * 200, t * 255];
        },
        psych: (n, max) => {
            if (n === max) return [0, 0, 0];
            const t = n / 20; // Periodic
            return [
                Math.sin(t) * 127 + 128,
                Math.sin(t + 2) * 127 + 128,
                Math.sin(t + 4) * 127 + 128
            ];
        },
        newton: (rootIndex) => {
            // Newton fractal: color by which root it converges to
            const colors = [
                [255, 50, 50],   // Root 1: Red
                [50, 255, 50],   // Root 2: Green
                [50, 50, 255],   // Root 3: Blue
                [0, 0, 0]        // No convergence: Black
            ];
            return colors[rootIndex] || [128, 128, 128];
        }
    }
};

// --- State ---
let state = {
    type: 'mandelbrot', // fractal type
    x: CONFIG.defaultMandelbrot.x, // Center X
    y: CONFIG.defaultMandelbrot.y, // Center Y
    zoom: CONFIG.defaultMandelbrot.zoom, // Pixels per unit
    iterations: CONFIG.maxIterations,
    baseIterations: CONFIG.maxIterations, // User-set base iterations
    scheme: 'classic',
    juliaC: { re: CONFIG.defaultJulia.cRe, im: CONFIG.defaultJulia.cIm },
    phoenixC: { re: CONFIG.defaultPhoenix.cRe, im: CONFIG.defaultPhoenix.cIm },
    phoenixP: { re: CONFIG.defaultPhoenix.p, im: 0 },
    lyapunovSequence: CONFIG.defaultLyapunov.sequence,
    barnsleyPoints: CONFIG.defaultBarnsleyFern.points,
    customFormula: 'zRe*zRe - zIm*zIm + cRe; 2*zRe*zIm + cIm', // Default custom formula (Mandelbrot)
    isDragging: false,
    lastMouse: { x: 0, y: 0 },
    width: 0,
    height: 0,
    imageData: null,
    adaptiveQuality: true // Enable adaptive quality by default
};

// --- DOM Elements ---
const canvas = document.getElementById(CONFIG.canvasId);
const ctx = canvas.getContext('2d', { alpha: false }); // Optimize for no alpha
const ui = {
    iterations: document.getElementById('iterations'),
    iterValue: document.getElementById('iterValue'),
    type: document.getElementById('fractalType'),
    scheme: document.getElementById('colorScheme'),
    cRe: document.getElementById('cRe'),
    cIm: document.getElementById('cIm'),
    cReValue: document.getElementById('cReValue'),
    cImValue: document.getElementById('cImValue'),
    juliaControls: document.getElementById('juliaControls'),
    // Phoenix controls
    pRe: document.getElementById('pRe'),
    pIm: document.getElementById('pIm'),
    pReValue: document.getElementById('pReValue'),
    pImValue: document.getElementById('pImValue'),
    phoenixControls: document.getElementById('phoenixControls'),
    // Lyapunov controls
    lyapSeq: document.getElementById('lyapSeq'),
    seqValue: document.getElementById('seqValue'),
    lyapunovControls: document.getElementById('lyapunovControls'),
    // Custom formula controls
    customFormula: document.getElementById('customFormula'),
    formulaPreset: document.getElementById('formulaPreset'),
    customControls: document.getElementById('customControls'),
    // Buttons and info
    resetBtn: document.getElementById('resetBtn'),
    downloadBtn: document.getElementById('downloadBtn'),
    zoomLevel: document.getElementById('zoomLevel'),
    centerCoord: document.getElementById('centerCoord'),
    renderTime: document.getElementById('renderTime'),
    modal: document.getElementById('aboutModal'),
    aboutBtn: document.getElementById('about-btn'),
    closeModal: document.querySelector('.close-modal'),
    // Educational features
    tutorialBtn: document.getElementById('tutorial-btn'),
    tutorialOverlay: document.getElementById('tutorialOverlay'),
    tutorialTitle: document.getElementById('tutorialTitle'),
    tutorialBody: document.getElementById('tutorialBody'),
    tutorialProgress: document.getElementById('tutorialProgress'),
    tutorialNext: document.getElementById('tutorialNext'),
    tutorialPrev: document.getElementById('tutorialPrev'),
    tutorialSkip: document.getElementById('tutorialSkip'),
    tutorialClose: document.getElementById('tutorialClose'),
    galleryBtn: document.getElementById('gallery-btn'),
    galleryModal: document.getElementById('galleryModal'),
    galleryGrid: document.getElementById('galleryGrid'),
    closeGallery: document.getElementById('closeGallery'),
    pointInfo: document.getElementById('pointInfo'),
    pointCoord: document.getElementById('pointCoord'),
    pointIter: document.getElementById('pointIter'),
    formulaValues: document.getElementById('formulaValues')
};

// --- Educational Content Data ---

// Tutorial Steps
const TUTORIAL_STEPS = [
    {
        title: "Добро пожаловать в Fractal Explorer!",
        content: `
            <p>Фракталы — это бесконечно сложные математические структуры, построенные на основе комплексных чисел.</p>
            <p>В этом приложении вы можете:</p>
            <ul>
                <li>Исследовать 6 различных типов фракталов</li>
                <li>Масштабировать и перемещаться по бесконечным узорам</li>
                <li>Настраивать цвета и детализацию</li>
                <li>Сохранять свои открытия</li>
            </ul>
            <p>Давайте начнём!</p>
        `
    },
    {
        title: "Навигация",
        content: `
            <h3>Как перемещаться по фракталу:</h3>
            <ul>
                <li><strong>Колесо мыши</strong> — увеличение/уменьшение масштаба</li>
                <li><strong>Клик и перетаскивание</strong> — перемещение по плоскости</li>
                <li><strong>Клик по точке</strong> — информация о количестве итераций</li>
            </ul>
            <p>Попробуйте прямо сейчас! Увеличьте интересную область фрактала.</p>
        `
    },
    {
        title: "Типы фракталов",
        content: `
            <p>Доступно 6 типов фракталов:</p>
            <ul>
                <li><strong>Мандельброт</strong> — классический фрактал</li>
                <li><strong>Жюлиа</strong> — вариация с изменяемыми параметрами</li>
                <li><strong>Burning Ship</strong> — использует абсолютные значения</li>
                <li><strong>Tricorn</strong> — комплексное сопряжение</li>
                <li><strong>Newton</strong> — метод Ньютона для поиска корней</li>
                <li><strong>Sierpinski</strong> — геометрический фрактал</li>
            </ul>
            <p>Попробуйте переключаться между ними в выпадающем меню!</p>
        `
    },
    {
        title: "Цветовые схемы",
        content: `
            <p>Цвет каждой точки зависит от количества итераций до "побега":</p>
            <ul>
                <li><strong>Классическая</strong> — фиолетовые оттенки</li>
                <li><strong>Огонь</strong> — тёплые красно-оранжевые тона</li>
                <li><strong>Океан</strong> — холодные синие глубины</li>
                <li><strong>Психоделика</strong> — яркие периодические цвета</li>
            </ul>
            <p>Чёрный цвет означает, что точка принадлежит множеству (не "убегает").</p>
        `
    },
    {
        title: "Итерации и детализация",
        content: `
            <p>Параметр <strong>"Итерации"</strong> определяет детализацию:</p>
            <ul>
                <li><strong>Низкие значения (50-100)</strong> — быстрый рендер, меньше деталей</li>
                <li><strong>Средние (200-500)</strong> — баланс скорости и качества</li>
                <li><strong>Высокие (500-1000)</strong> — максимум деталей, медленнее</li>
            </ul>
            <p>При глубоком увеличении увеличивайте итерации для лучшей детализации!</p>
        `
    },
    {
        title: "Множество Жюлиа",
        content: `
            <p>Фрактал Жюлиа особенный — его форма зависит от параметра <strong>c</strong>:</p>
            <ul>
                <li>Используйте слайдеры для изменения Re и Im</li>
                <li>Или зажмите <strong>SHIFT</strong> и двигайте мышью по холсту!</li>
            </ul>
            <p>Каждое значение c создаёт уникальный фрактал. Экспериментируйте!</p>
        `
    },
    {
        title: "Сохранение и галерея",
        content: `
            <p>Нашли красивый вид?</p>
            <ul>
                <li><strong>Кнопка "Сохранить"</strong> — скачать изображение в PNG</li>
                <li><strong>Кнопка "Галерея"</strong> — посмотреть готовые примеры</li>
                <li><strong>Кнопка "Сбросить вид"</strong> — вернуться к начальной позиции</li>
            </ul>
            <p>Приятного исследования бесконечной красоты математики! 🌌</p>
        `
    }
];

// Gallery Presets
const GALLERY_PRESETS = [
    {
        name: "Классический Мандельброт",
        description: "Полный вид множества Мандельброта",
        type: "mandelbrot",
        x: -0.5,
        y: 0,
        zoom: 300,
        scheme: "classic",
        iterations: 100
    },
    {
        name: "Seahorse Valley",
        description: "Знаменитая долина морских коньков",
        type: "mandelbrot",
        x: -0.75,
        y: 0.1,
        zoom: 3000,
        scheme: "fire",
        iterations: 300
    },
    {
        name: "Elephant Valley",
        description: "Область с характерной формой слона",
        type: "mandelbrot",
        x: 0.3,
        y: 0.03,
        zoom: 2000,
        scheme: "ocean",
        iterations: 250
    },
    {
        name: "Спиральные рукава",
        description: "Красивые спиральные структуры",
        type: "mandelbrot",
        x: -0.7269,
        y: 0.1889,
        zoom: 8000,
        scheme: "psych",
        iterations: 400
    },
    {
        name: "Классическая Жюлиа",
        description: "Иконичное множество Жюлиа",
        type: "julia",
        x: 0,
        y: 0,
        zoom: 300,
        scheme: "classic",
        iterations: 150,
        cRe: -0.7,
        cIm: 0.27015
    },
    {
        name: "Дракон Жюлиа",
        description: "Форма, напоминающая дракона",
        type: "julia",
        x: 0,
        y: 0,
        zoom: 300,
        scheme: "fire",
        iterations: 200,
        cRe: -0.8,
        cIm: 0.156
    },
    {
        name: "Burning Ship",
        description: "Силуэт горящего корабля",
        type: "burningship",
        x: -0.5,
        y: -0.5,
        zoom: 200,
        scheme: "fire",
        iterations: 200
    },
    {
        name: "Tricorn Detail",
        description: "Детали фрактала Tricorn",
        type: "tricorn",
        x: -0.2,
        y: 0,
        zoom: 400,
        scheme: "ocean",
        iterations: 250
    },
    {
        name: "Newton Convergence",
        description: "Три корня уравнения z³ - 1 = 0",
        type: "newton",
        x: 0,
        y: 0,
        zoom: 150,
        scheme: "classic",
        iterations: 50
    },
    {
        name: "Sierpinski Triangle",
        description: "Классический геометрический фрактал",
        type: "sierpinski",
        x: 0.5,
        y: 0.5,
        zoom: 400,
        scheme: "classic",
        iterations: 100
    }
];

// Tutorial state
let tutorialState = {
    currentStep: 0,
    isActive: false
};

// --- Initialization ---
function init() {
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    setupEventListeners();
    render();
}

function resizeCanvas() {
    state.width = canvas.parentElement.clientWidth;
    state.height = canvas.parentElement.clientHeight;
    canvas.width = state.width;
    canvas.height = state.height;
    state.imageData = ctx.createImageData(state.width, state.height);
    // Reset Barnsley Fern grid on resize
    barnsleyFernGrid = null;
    render();
}

// --- Math Engine ---

// Maps pixel (px, py) to Complex Plane (re, im)
function pixelToComplex(px, py) {
    const re = (px - state.width / 2) / state.zoom + state.x;
    const im = (py - state.height / 2) / state.zoom + state.y;
    return { re, im };
}

function calculateFractal() {
    const { width, height, imageData, iterations, scheme, type, juliaC } = state;
    const data = imageData.data;
    const colorFunc = CONFIG.colorSchemes[scheme];

    // Optimization: Cache commonly used values
    const w2 = width / 2;
    const h2 = height / 2;
    const zoom = state.zoom;
    const stateX = state.x;
    const stateY = state.y;

    const t0 = performance.now();

    for (let py = 0; py < height; py++) {
        const cIm_row = (py - h2) / zoom + stateY;

        for (let px = 0; px < width; px++) {
            const cRe_col = (px - w2) / zoom + stateX;

            let rgb;
            const pIndex = (py * width + px) * 4;

            // Switch between fractal types
            switch (type) {
                case 'mandelbrot':
                    rgb = colorFunc(calculateMandelbrot(cRe_col, cIm_row, iterations), iterations);
                    break;
                case 'julia':
                    rgb = colorFunc(calculateJulia(cRe_col, cIm_row, juliaC.re, juliaC.im, iterations), iterations);
                    break;
                case 'burningship':
                    rgb = colorFunc(calculateBurningShip(cRe_col, cIm_row, iterations), iterations);
                    break;
                case 'tricorn':
                    rgb = colorFunc(calculateTricorn(cRe_col, cIm_row, iterations), iterations);
                    break;
                case 'newton':
                    // Newton uses different coloring (root index instead of iteration count)
                    const rootIndex = calculateNewton(cRe_col, cIm_row, iterations);
                    rgb = CONFIG.colorSchemes.newton(rootIndex);
                    break;
                case 'sierpinski':
                    rgb = calculateSierpinski(cRe_col, cIm_row);
                    break;
                case 'phoenix':
                    rgb = colorFunc(calculatePhoenix(cRe_col, cIm_row, state.phoenixP.re, state.phoenixP.im, iterations), iterations);
                    break;
                case 'lyapunov':
                    const lyap = calculateLyapunov(cRe_col, cIm_row, state.lyapunovSequence, iterations);
                    // Color based on Lyapunov exponent
                    if (lyap > 0) {
                        const t = Math.min(lyap / 2, 1);
                        rgb = [t * 255, 0, (1 - t) * 255]; // Red to blue for chaos
                    } else {
                        const t = Math.min(Math.abs(lyap) / 2, 1);
                        rgb = [0, t * 255, 0]; // Green for order
                    }
                    break;
                case 'barnsleyfern':
                    rgb = calculateBarnsleyFern(cRe_col, cIm_row);
                    break;
                case 'custom':
                    // For custom formula: z_0 = 0, c = pixel coordinates (like Mandelbrot)
                    rgb = colorFunc(calculateCustomFormula(0, 0, cRe_col, cIm_row, iterations, state.customFormula), iterations);
                    break;
                default:
                    rgb = [0, 0, 0];
            }

            data[pIndex] = rgb[0];     // R
            data[pIndex + 1] = rgb[1]; // G
            data[pIndex + 2] = rgb[2]; // B
            data[pIndex + 3] = 255;    // Alpha
        }
    }

    ctx.putImageData(imageData, 0, 0);
    const t1 = performance.now();
    ui.renderTime.textContent = Math.round(t1 - t0) + 'ms';
}

// --- Individual Fractal Calculation Functions ---

function calculateMandelbrot(cRe, cIm, maxIter) {
    let zRe = 0, zIm = 0;
    let n = 0;

    while (n < maxIter) {
        const zRe2 = zRe * zRe;
        const zIm2 = zIm * zIm;

        if (zRe2 + zIm2 > 4) break;

        zIm = 2 * zRe * zIm + cIm;
        zRe = zRe2 - zIm2 + cRe;
        n++;
    }

    return n;
}

function calculateJulia(zRe, zIm, cRe, cIm, maxIter) {
    let n = 0;

    while (n < maxIter) {
        const zRe2 = zRe * zRe;
        const zIm2 = zIm * zIm;

        if (zRe2 + zIm2 > 4) break;

        const newZIm = 2 * zRe * zIm + cIm;
        zRe = zRe2 - zIm2 + cRe;
        zIm = newZIm;
        n++;
    }

    return n;
}

function calculateBurningShip(cRe, cIm, maxIter) {
    let zRe = 0, zIm = 0;
    let n = 0;

    while (n < maxIter) {
        // Key difference: take absolute values before squaring
        const absZRe = Math.abs(zRe);
        const absZIm = Math.abs(zIm);

        const zRe2 = absZRe * absZRe;
        const zIm2 = absZIm * absZIm;

        if (zRe2 + zIm2 > 4) break;

        zIm = 2 * absZRe * absZIm + cIm;
        zRe = zRe2 - zIm2 + cRe;
        n++;
    }

    return n;
}

function calculateTricorn(cRe, cIm, maxIter) {
    let zRe = 0, zIm = 0;
    let n = 0;

    while (n < maxIter) {
        const zRe2 = zRe * zRe;
        const zIm2 = zIm * zIm;

        if (zRe2 + zIm2 > 4) break;

        // Key difference: use conjugate (negate imaginary part)
        zIm = -2 * zRe * zIm + cIm;
        zRe = zRe2 - zIm2 + cRe;
        n++;
    }

    return n;
}

function calculateNewton(zRe, zIm, maxIter) {
    // Newton's method for z^3 - 1 = 0
    // The three roots are: 1, -0.5+0.866i, -0.5-0.866i
    const roots = [
        { re: 1, im: 0 },
        { re: -0.5, im: 0.866025403784 },
        { re: -0.5, im: -0.866025403784 }
    ];

    const tolerance = 0.001;

    for (let n = 0; n < maxIter; n++) {
        // z^3
        const z2Re = zRe * zRe - zIm * zIm;
        const z2Im = 2 * zRe * zIm;
        const z3Re = z2Re * zRe - z2Im * zIm;
        const z3Im = z2Re * zIm + z2Im * zRe;

        // z^3 - 1
        const fRe = z3Re - 1;
        const fIm = z3Im;

        // 3*z^2 (derivative)
        const dRe = 3 * z2Re;
        const dIm = 3 * z2Im;

        // Division: f / f' = (fRe + i*fIm) / (dRe + i*dIm)
        const denominator = dRe * dRe + dIm * dIm;
        if (denominator < 1e-10) return 3; // Avoid division by zero

        const divRe = (fRe * dRe + fIm * dIm) / denominator;
        const divIm = (fIm * dRe - fRe * dIm) / denominator;

        // z_new = z - f/f'
        zRe -= divRe;
        zIm -= divIm;

        // Check convergence to each root
        for (let i = 0; i < roots.length; i++) {
            const distRe = zRe - roots[i].re;
            const distIm = zIm - roots[i].im;
            const dist = Math.sqrt(distRe * distRe + distIm * distIm);

            if (dist < tolerance) {
                return i; // Return root index
            }
        }
    }

    return 3; // No convergence (black)
}

function calculateSierpinski(x, y) {
    // Sierpinski triangle using chaos game / IFS approach
    // Map to triangle coordinates
    const scale = 2;
    x = (x - 0.5) * scale + 0.5;
    y = (y - 0.5) * scale + 0.5;

    // Check if point is in Sierpinski set using bitwise pattern
    let inSet = true;
    let px = Math.floor(x * 512) & 511;
    let py = Math.floor(y * 512) & 511;

    // Sierpinski pattern: point is in set if (x & y) == 0 in binary
    if ((px & py) !== 0) {
        inSet = false;
    }

    return inSet ? [255, 255, 255] : [0, 0, 0];
}

function calculatePhoenix(cRe, cIm, pRe, pIm, maxIter) {
    // Phoenix fractal: z_{n+1} = z_n^2 + c + p*z_{n-1}
    let zRe = 0, zIm = 0;
    let zPrevRe = 0, zPrevIm = 0;
    let n = 0;

    while (n < maxIter) {
        const zRe2 = zRe * zRe;
        const zIm2 = zIm * zIm;

        if (zRe2 + zIm2 > 4) break;

        // Calculate z^2
        const zSquaredRe = zRe2 - zIm2;
        const zSquaredIm = 2 * zRe * zIm;

        // Calculate p * z_{n-1}
        const pzRe = pRe * zPrevRe - pIm * zPrevIm;
        const pzIm = pRe * zPrevIm + pIm * zPrevRe;

        // Store current z as previous for next iteration
        zPrevRe = zRe;
        zPrevIm = zIm;

        // z_{n+1} = z_n^2 + c + p*z_{n-1}
        zRe = zSquaredRe + cRe + pzRe;
        zIm = zSquaredIm + cIm + pzIm;
        n++;
    }

    return n;
}

function calculateLyapunov(x, y, sequence, maxIter) {
    // Lyapunov fractal based on logistic map
    // x and y are already in the coordinate space, clamp to valid range [2, 4]
    const a = Math.max(2, Math.min(4, x));
    const b = Math.max(2, Math.min(4, y));

    let lyapunov = 0;
    let xn = 0.5; // Starting value

    // Iterate through sequence
    for (let i = 0; i < maxIter; i++) {
        const param = sequence[i % sequence.length] === 'A' ? a : b;

        // Logistic map: x_{n+1} = r * x_n * (1 - x_n)
        xn = param * xn * (1 - xn);

        // Accumulate Lyapunov exponent
        if (xn > 0 && xn < 1) {
            lyapunov += Math.log(Math.abs(param * (1 - 2 * xn)));
        }
    }

    // Normalize
    lyapunov /= maxIter;

    // Map to color value (positive = chaos, negative = order)
    return lyapunov;
}

// Pre-computed Barnsley Fern using spatial grid
let barnsleyFernGrid = null;

function generateBarnsleyFernGrid() {
    // Use a high-resolution grid to store the fern
    const gridSize = 2048;
    const grid = new Float32Array(gridSize * gridSize); // Store intensity
    
    // Fern bounds
    const minX = -3, maxX = 3;
    const minY = -0.5, maxY = 10.5;
    
    // Use seeded random for deterministic results
    let seed = 12345;
    const seededRandom = () => {
        seed = (seed * 1103515245 + 12345) & 0x7fffffff;
        return seed / 0x7fffffff;
    };
    
    let x = 0, y = 0;
    const numPoints = 500000;
    
    // IFS transformations for Barnsley Fern
    for (let i = 0; i < numPoints; i++) {
        const r = seededRandom();
        let newX, newY;
        
        if (r < 0.01) {
            // Stem
            newX = 0;
            newY = 0.16 * y;
        } else if (r < 0.86) {
            // Successively smaller leaflets
            newX = 0.85 * x + 0.04 * y;
            newY = -0.04 * x + 0.85 * y + 1.6;
        } else if (r < 0.93) {
            // Largest left-hand leaflet
            newX = 0.2 * x - 0.26 * y;
            newY = 0.23 * x + 0.22 * y + 1.6;
        } else {
            // Largest right-hand leaflet
            newX = -0.15 * x + 0.28 * y;
            newY = 0.26 * x + 0.24 * y + 0.44;
        }
        
        x = newX;
        y = newY;
        
        // Skip first few points for convergence
        if (i > 20) {
            // Map to grid coordinates
            const gx = Math.floor(((x - minX) / (maxX - minX)) * gridSize);
            const gy = Math.floor(((maxY - y) / (maxY - minY)) * gridSize);
            
            if (gx >= 0 && gx < gridSize && gy >= 0 && gy < gridSize) {
                const idx = gy * gridSize + gx;
                // Store normalized y for color intensity
                grid[idx] = Math.max(grid[idx], 0.4 + 0.6 * (y / 10));
            }
        }
    }
    
    return { grid, gridSize, minX, maxX, minY, maxY };
}

function calculateBarnsleyFern(x, y) {
    // Lazy initialization of fern grid
    if (!barnsleyFernGrid) {
        barnsleyFernGrid = generateBarnsleyFernGrid();
    }
    
    const { grid, gridSize, minX, maxX, minY, maxY } = barnsleyFernGrid;
    
    // Quick bounds check
    if (x < minX || x > maxX || y < minY || y > maxY) {
        return [0, 0, 0];
    }
    
    // Map to grid coordinates
    const gx = Math.floor(((x - minX) / (maxX - minX)) * gridSize);
    const gy = Math.floor(((maxY - y) / (maxY - minY)) * gridSize);
    
    if (gx >= 0 && gx < gridSize && gy >= 0 && gy < gridSize) {
        const idx = gy * gridSize + gx;
        const intensity = grid[idx];
        
        if (intensity > 0) {
            return [
                Math.floor(30 * intensity),
                Math.floor(180 * intensity),
                Math.floor(30 * intensity)
            ];
        }
    }
    
    return [0, 0, 0]; // Black for background
}

// --- Custom Formula Parser ---

function calculateCustomFormula(zRe0, zIm0, cRe, cIm, maxIter, formula) {
    let zRe = zRe0;
    let zIm = zIm0;
    let n = 0;

    // Default formula if empty or invalid
    if (!formula || formula.trim() === '') {
        formula = 'zRe*zRe - zIm*zIm + cRe';
    }

    while (n < maxIter) {
        const zRe2 = zRe * zRe;
        const zIm2 = zIm * zIm;

        if (zRe2 + zIm2 > 4) break;

        try {
            // Store old values for use in formula
            const oldZRe = zRe;
            const oldZIm = zIm;

            // Create a safe evaluation context
            // Available variables: zRe, zIm, cRe, cIm, n
            // Available functions: sin, cos, abs, sqrt, pow, exp, log
            const evalContext = {
                zRe: oldZRe,
                zIm: oldZIm,
                cRe: cRe,
                cIm: cIm,
                n: n,
                sin: Math.sin,
                cos: Math.cos,
                tan: Math.tan,
                abs: Math.abs,
                sqrt: Math.sqrt,
                pow: Math.pow,
                exp: Math.exp,
                log: Math.log,
                PI: Math.PI,
                E: Math.E
            };

            // Check if formula contains both real and imaginary parts separated by semicolon
            // Format: "realPart; imagPart" or just "realPart"
            let newZRe, newZIm;
            
            if (formula.includes(';')) {
                // Split formula into real and imaginary parts
                const parts = formula.split(';');
                const realFormula = parts[0].trim();
                const imagFormula = parts[1].trim();
                
                // Evaluate real part
                const funcRe = new Function(...Object.keys(evalContext), `"use strict"; return (${realFormula});`);
                newZRe = funcRe(...Object.values(evalContext));
                
                // Evaluate imaginary part
                const funcIm = new Function(...Object.keys(evalContext), `"use strict"; return (${imagFormula});`);
                newZIm = funcIm(...Object.values(evalContext));
            } else {
                // Single formula - assume it computes real part, use standard imaginary part
                const funcRe = new Function(...Object.keys(evalContext), `"use strict"; return (${formula});`);
                newZRe = funcRe(...Object.values(evalContext));
                
                // Standard imaginary part: 2*zRe*zIm + cIm
                newZIm = 2 * oldZRe * oldZIm + cIm;
            }

            // Check for NaN or Infinity
            if (!isFinite(newZRe) || !isFinite(newZIm)) {
                break;
            }

            zRe = newZRe;
            zIm = newZIm;

        } catch (e) {
            console.error('Custom formula error:', e);
            break;
        }

        n++;
    }

    return n;
}

// --- Interaction & Rendering Wrappers ---

function render() {
    // Avoid blocking UI too much in a real app -> usually web workers
    // keeping it simple here for demonstration, it's fast enough on small canvas
    requestAnimationFrame(calculateFractal);
    updateUIInfo();
}

function updateUIInfo() {
    ui.zoomLevel.textContent = (state.zoom / 100).toFixed(2);
    ui.centerCoord.textContent = `${state.x.toFixed(5)} ${state.y >= 0 ? '+' : '-'} ${Math.abs(state.y).toFixed(5)}i`;
}

// --- Adaptive Quality System ---

/**
 * Calculate optimal iterations based on zoom level
 * As zoom increases, we need more iterations to see detail
 */
function calculateAdaptiveIterations() {
    if (!state.adaptiveQuality) {
        return state.baseIterations;
    }

    // Get default zoom for current fractal type
    let defaultZoom;
    switch (state.type) {
        case 'mandelbrot':
            defaultZoom = CONFIG.defaultMandelbrot.zoom;
            break;
        case 'julia':
            defaultZoom = CONFIG.defaultJulia.zoom;
            break;
        case 'burningship':
            defaultZoom = CONFIG.defaultBurningShip.zoom;
            break;
        case 'tricorn':
            defaultZoom = CONFIG.defaultTricorn.zoom;
            break;
        case 'newton':
            defaultZoom = CONFIG.defaultNewton.zoom;
            break;
        case 'sierpinski':
            defaultZoom = CONFIG.defaultSierpinski.zoom;
            break;
        case 'phoenix':
            defaultZoom = CONFIG.defaultPhoenix.zoom;
            break;
        case 'lyapunov':
            defaultZoom = CONFIG.defaultLyapunov.zoom;
            break;
        case 'barnsleyfern':
            defaultZoom = CONFIG.defaultBarnsleyFern.zoom;
            break;
        case 'custom':
            defaultZoom = 300;
            break;
        default:
            defaultZoom = 300;
    }

    // Calculate zoom factor (how much we've zoomed in from default)
    const zoomFactor = state.zoom / defaultZoom;

    // Logarithmic scaling: iterations increase with log of zoom
    // This provides good detail without excessive computation
    const scaleFactor = 1 + Math.log10(Math.max(1, zoomFactor)) * 0.5;

    // Calculate adaptive iterations
    const adaptiveIter = Math.floor(state.baseIterations * scaleFactor);

    // Cap at reasonable maximum (2000) to prevent performance issues
    return Math.min(adaptiveIter, 2000);
}

/**
 * Update iterations based on current zoom level
 */
function updateAdaptiveIterations() {
    if (state.adaptiveQuality) {
        state.iterations = calculateAdaptiveIterations();
        ui.iterValue.textContent = state.iterations;
    }
}

// --- Educational Features ---

// Tutorial Functions
function showTutorial() {
    tutorialState.currentStep = 0;
    tutorialState.isActive = true;
    updateTutorialStep();
    ui.tutorialOverlay.classList.remove('hidden');
}

function closeTutorial() {
    tutorialState.isActive = false;
    ui.tutorialOverlay.classList.add('hidden');
}

function updateTutorialStep() {
    const step = TUTORIAL_STEPS[tutorialState.currentStep];
    ui.tutorialTitle.textContent = step.title;
    ui.tutorialBody.innerHTML = step.content;
    ui.tutorialProgress.textContent = `${tutorialState.currentStep + 1} / ${TUTORIAL_STEPS.length}`;

    // Update button states
    ui.tutorialPrev.disabled = tutorialState.currentStep === 0;
    ui.tutorialNext.textContent = tutorialState.currentStep === TUTORIAL_STEPS.length - 1 ? 'Завершить' : 'Далее →';
}

function nextTutorialStep() {
    if (tutorialState.currentStep < TUTORIAL_STEPS.length - 1) {
        tutorialState.currentStep++;
        updateTutorialStep();
    } else {
        closeTutorial();
    }
}

function prevTutorialStep() {
    if (tutorialState.currentStep > 0) {
        tutorialState.currentStep--;
        updateTutorialStep();
    }
}

// Gallery Functions
function showGallery() {
    // Generate gallery items
    ui.galleryGrid.innerHTML = '';
    GALLERY_PRESETS.forEach((preset, index) => {
        const item = document.createElement('div');
        item.className = 'gallery-item';
        item.innerHTML = `
            <h3>${preset.name}</h3>
            <p>${preset.description}</p>
            <div class="gallery-meta">
                <div>Тип: ${preset.type}</div>
                <div>Итерации: ${preset.iterations}</div>
            </div>
        `;
        item.addEventListener('click', () => loadPreset(preset));
        ui.galleryGrid.appendChild(item);
    });

    ui.galleryModal.classList.remove('hidden');
}

function closeGallery() {
    ui.galleryModal.classList.add('hidden');
}

function loadPreset(preset) {
    // Load preset settings
    state.type = preset.type;
    state.x = preset.x;
    state.y = preset.y;
    state.zoom = preset.zoom;
    state.baseIterations = preset.iterations; // Set base iterations from preset
    state.iterations = preset.iterations;
    state.scheme = preset.scheme;

    // Update UI controls
    ui.type.value = preset.type;
    ui.scheme.value = preset.scheme;
    ui.iterations.value = preset.iterations;
    ui.iterValue.textContent = preset.iterations;

    // Handle Julia set parameters
    if (preset.type === 'julia' && preset.cRe !== undefined && preset.cIm !== undefined) {
        state.juliaC.re = preset.cRe;
        state.juliaC.im = preset.cIm;
        ui.cRe.value = preset.cRe;
        ui.cIm.value = preset.cIm;
        ui.cReValue.textContent = preset.cRe;
        ui.cImValue.textContent = preset.cIm;
        ui.juliaControls.style.display = 'block';
    } else {
        ui.juliaControls.style.display = 'none';
    }

    // Recalculate adaptive iterations for preset's zoom level
    updateAdaptiveIterations();

    closeGallery();
    render();
}

// Point Information Display
function showPointInfo(e) {
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    // Convert to complex coordinates
    const c = pixelToComplex(px, py);

    // Calculate iteration count at this point
    let iterations = 0;
    switch (state.type) {
        case 'mandelbrot':
            iterations = calculateMandelbrot(c.re, c.im, state.iterations);
            break;
        case 'julia':
            iterations = calculateJulia(c.re, c.im, state.juliaC.re, state.juliaC.im, state.iterations);
            break;
        case 'burningship':
            iterations = calculateBurningShip(c.re, c.im, state.iterations);
            break;
        case 'tricorn':
            iterations = calculateTricorn(c.re, c.im, state.iterations);
            break;
        case 'newton':
            iterations = calculateNewton(c.re, c.im, state.iterations);
            break;
        default:
            iterations = 0;
    }

    // Update tooltip content
    ui.pointCoord.textContent = `${c.re.toFixed(6)} ${c.im >= 0 ? '+' : '-'} ${Math.abs(c.im).toFixed(6)}i`;
    ui.pointIter.textContent = iterations === state.iterations ? `${iterations} (в множестве)` : iterations;

    // Position tooltip near cursor
    ui.pointInfo.style.left = (e.clientX + 15) + 'px';
    ui.pointInfo.style.top = (e.clientY + 15) + 'px';
    ui.pointInfo.classList.remove('hidden');

    // Hide after 3 seconds
    setTimeout(() => {
        ui.pointInfo.classList.add('hidden');
    }, 3000);
}

// Real-time Formula Display
function updateFormulaDisplay(e) {
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    // Check if mouse is over canvas
    if (px < 0 || px > rect.width || py < 0 || py > rect.height) return;

    const c = pixelToComplex(px, py);

    let formulaText = '';
    switch (state.type) {
        case 'mandelbrot':
            formulaText = `c = ${c.re.toFixed(4)} ${c.im >= 0 ? '+' : '-'} ${Math.abs(c.im).toFixed(4)}i<br>z₀ = 0`;
            break;
        case 'julia':
            formulaText = `z₀ = ${c.re.toFixed(4)} ${c.im >= 0 ? '+' : '-'} ${Math.abs(c.im).toFixed(4)}i<br>c = ${state.juliaC.re.toFixed(4)} ${state.juliaC.im >= 0 ? '+' : '-'} ${Math.abs(state.juliaC.im).toFixed(4)}i`;
            break;
        case 'burningship':
            formulaText = `c = ${c.re.toFixed(4)} ${c.im >= 0 ? '+' : '-'} ${Math.abs(c.im).toFixed(4)}i<br>Используются |Re| и |Im|`;
            break;
        case 'tricorn':
            formulaText = `c = ${c.re.toFixed(4)} ${c.im >= 0 ? '+' : '-'} ${Math.abs(c.im).toFixed(4)}i<br>Используется z̄ (сопряжение)`;
            break;
        case 'newton':
            formulaText = `z₀ = ${c.re.toFixed(4)} ${c.im >= 0 ? '+' : '-'} ${Math.abs(c.im).toFixed(4)}i<br>Решение: z³ - 1 = 0`;
            break;
        case 'sierpinski':
            formulaText = `x = ${c.re.toFixed(4)}, y = ${c.im.toFixed(4)}<br>Геометрический фрактал`;
            break;
        case 'phoenix':
            formulaText = `c = ${c.re.toFixed(4)} ${c.im >= 0 ? '+' : '-'} ${Math.abs(c.im).toFixed(4)}i<br>p = ${state.phoenixP.re.toFixed(2)} ${state.phoenixP.im >= 0 ? '+' : '-'} ${Math.abs(state.phoenixP.im).toFixed(2)}i`;
            break;
        case 'lyapunov':
            formulaText = `a = ${c.re.toFixed(4)}, b = ${c.im.toFixed(4)}<br>Последовательность: ${state.lyapunovSequence}`;
            break;
        case 'barnsleyfern':
            formulaText = `x = ${c.re.toFixed(4)}, y = ${c.im.toFixed(4)}<br>IFS фрактал`;
            break;
        case 'custom':
            formulaText = `c = ${c.re.toFixed(4)} ${c.im >= 0 ? '+' : '-'} ${Math.abs(c.im).toFixed(4)}i<br>Формула: ${state.customFormula}`;
            break;
    }

    ui.formulaValues.innerHTML = `<small>${formulaText}</small>`;
}

// --- Event Listeners ---

function setupEventListeners() {
    // Canvas Navigation
    canvas.addEventListener('wheel', handleZoom);
    canvas.addEventListener('mousedown', (e) => {
        state.isDragging = true;
        state.lastMouse = { x: e.clientX, y: e.clientY };
    });
    window.addEventListener('mousemove', handleMouseMove); // Window to catch drags outside
    window.addEventListener('mouseup', () => state.isDragging = false);

    // UI Controls
    ui.iterations.addEventListener('input', (e) => {
        const newValue = parseInt(e.target.value);
        state.baseIterations = newValue; // Update base iterations
        state.iterations = newValue; // Also update current iterations
        ui.iterValue.textContent = state.iterations;
        // Recalculate adaptive iterations if enabled
        updateAdaptiveIterations();
        render();
    });

    ui.scheme.addEventListener('change', (e) => {
        state.scheme = e.target.value;
        render();
    });

    ui.type.addEventListener('change', (e) => {
        state.type = e.target.value;

        // Hide all specific controls first
        ui.juliaControls.style.display = 'none';
        ui.phoenixControls.style.display = 'none';
        ui.lyapunovControls.style.display = 'none';
        ui.customControls.style.display = 'none';

        // Show relevant controls based on type
        if (state.type === 'julia') {
            ui.juliaControls.style.display = 'block';
        } else if (state.type === 'phoenix') {
            ui.phoenixControls.style.display = 'block';
        } else if (state.type === 'lyapunov') {
            ui.lyapunovControls.style.display = 'block';
        } else if (state.type === 'custom') {
            ui.customControls.style.display = 'block';
        }

        // Reset Barnsley Fern grid when changing fractal type
        barnsleyFernGrid = null;

        resetView();
    });

    // Julia Set Specifics
    const updateJulia = () => {
        state.juliaC.re = parseFloat(ui.cRe.value);
        state.juliaC.im = parseFloat(ui.cIm.value);
        ui.cReValue.textContent = state.juliaC.re;
        ui.cImValue.textContent = state.juliaC.im;
        if (state.type === 'julia') render();
    };

    ui.cRe.addEventListener('input', updateJulia);
    ui.cIm.addEventListener('input', updateJulia);

    // Phoenix Set Specifics
    const updatePhoenix = () => {
        state.phoenixP.re = parseFloat(ui.pRe.value);
        state.phoenixP.im = parseFloat(ui.pIm.value);
        ui.pReValue.textContent = state.phoenixP.re.toFixed(2);
        ui.pImValue.textContent = state.phoenixP.im.toFixed(2);
        if (state.type === 'phoenix') render();
    };

    if (ui.pRe) ui.pRe.addEventListener('input', updatePhoenix);
    if (ui.pIm) ui.pIm.addEventListener('input', updatePhoenix);

    // Lyapunov Specifics
    const updateLyapunov = () => {
        let seq = ui.lyapSeq.value.toUpperCase().replace(/[^AB]/g, '');
        if (seq.length === 0) seq = 'AB';
        state.lyapunovSequence = seq;
        ui.lyapSeq.value = seq;
        ui.seqValue.textContent = seq;
        if (state.type === 'lyapunov') render();
    };

    if (ui.lyapSeq) ui.lyapSeq.addEventListener('input', updateLyapunov);

    // Custom Formula Specifics
    const updateCustomFormula = () => {
        state.customFormula = ui.customFormula.value;
        if (state.type === 'custom') render();
    };

    if (ui.customFormula) ui.customFormula.addEventListener('input', updateCustomFormula);
    
    // Formula Preset Selector
    if (ui.formulaPreset) {
        ui.formulaPreset.addEventListener('change', (e) => {
            if (e.target.value) {
                ui.customFormula.value = e.target.value;
                state.customFormula = e.target.value;
                if (state.type === 'custom') render();
            }
        });
    }


    // Buttons
    ui.resetBtn.addEventListener('click', resetView);

    ui.downloadBtn.addEventListener('click', () => {
        const link = document.createElement('a');
        link.download = `fractal_${state.type}_${Date.now()}.png`;
        link.href = canvas.toDataURL();
        link.click();
    });

    // Modal
    ui.aboutBtn.onclick = () => ui.modal.classList.remove('hidden');
    ui.closeModal.onclick = () => ui.modal.classList.add('hidden');
    window.onclick = (e) => {
        if (e.target === ui.modal) ui.modal.classList.add('hidden');
        if (e.target === ui.galleryModal) closeGallery();
    }

    // Educational Features Event Listeners

    // Tutorial
    ui.tutorialBtn.addEventListener('click', showTutorial);
    ui.tutorialClose.addEventListener('click', closeTutorial);
    ui.tutorialSkip.addEventListener('click', closeTutorial);
    ui.tutorialNext.addEventListener('click', nextTutorialStep);
    ui.tutorialPrev.addEventListener('click', prevTutorialStep);

    // Gallery
    ui.galleryBtn.addEventListener('click', showGallery);
    ui.closeGallery.addEventListener('click', closeGallery);

    // Point Information - click to show info
    canvas.addEventListener('click', (e) => {
        // Only show point info if not dragging
        if (!state.isDragging) {
            showPointInfo(e);
        }
    });

    // Formula Display - hover to update
    canvas.addEventListener('mousemove', (e) => {
        if (!state.isDragging) {
            updateFormulaDisplay(e);
        }
    });
}

function handleZoom(e) {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    // Get complex coordinates before zoom
    const mouseBefore = pixelToComplex(mouseX, mouseY);

    // Apply zoom
    if (e.deltaY < 0) {
        state.zoom *= CONFIG.zoomFactor;
    } else {
        state.zoom /= CONFIG.zoomFactor;
    }

    // Adjust state.x and state.y so that mouseBefore remains under mouseX, mouseY
    // New formula: 
    // real = (px - w/2)/newZoom + newX 
    // => newX = real - (px - w/2)/newZoom
    const w2 = state.width / 2;
    const h2 = state.height / 2;

    state.x = mouseBefore.re - (mouseX - w2) / state.zoom;
    state.y = mouseBefore.im - (mouseY - h2) / state.zoom;

    // Update iterations based on new zoom level
    updateAdaptiveIterations();

    render();
}

function handleMouseMove(e) {
    if (state.isDragging) {
        const dx = e.clientX - state.lastMouse.x;
        const dy = e.clientY - state.lastMouse.y;

        state.lastMouse = { x: e.clientX, y: e.clientY };

        state.x -= dx / state.zoom;
        state.y -= dy / state.zoom;

        render();
    } else if (e.shiftKey && state.type === 'julia') {
        // Shift + Move to explore Julia sets dynamically
        const rect = canvas.getBoundingClientRect();
        // Check if mouse is actually over canvas
        if (e.clientX >= rect.left && e.clientX <= rect.right &&
            e.clientY >= rect.top && e.clientY <= rect.bottom) {

            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;

            // Map 0..width to -2..2 approx for easy exploration
            state.juliaC.re = (mouseX / state.width) * 4 - 2;
            state.juliaC.im = (mouseY / state.height) * 4 - 2;

            // Update inputs to match
            ui.cRe.value = state.juliaC.re;
            ui.cIm.value = state.juliaC.im;
            ui.cReValue.textContent = state.juliaC.re.toFixed(3);
            ui.cImValue.textContent = state.juliaC.im.toFixed(3);

            render();
        }
    }
}

function resetView() {
    // Reset Barnsley Fern grid
    barnsleyFernGrid = null;

    switch (state.type) {
        case 'mandelbrot':
            state.x = CONFIG.defaultMandelbrot.x;
            state.y = CONFIG.defaultMandelbrot.y;
            state.zoom = CONFIG.defaultMandelbrot.zoom;
            break;
        case 'julia':
            state.x = CONFIG.defaultJulia.x;
            state.y = CONFIG.defaultJulia.y;
            state.zoom = CONFIG.defaultJulia.zoom;
            state.juliaC.re = CONFIG.defaultJulia.cRe;
            state.juliaC.im = CONFIG.defaultJulia.cIm;
            ui.cRe.value = state.juliaC.re;
            ui.cIm.value = state.juliaC.im;
            ui.cReValue.textContent = state.juliaC.re;
            ui.cImValue.textContent = state.juliaC.im;
            break;
        case 'burningship':
            state.x = CONFIG.defaultBurningShip.x;
            state.y = CONFIG.defaultBurningShip.y;
            state.zoom = CONFIG.defaultBurningShip.zoom;
            break;
        case 'tricorn':
            state.x = CONFIG.defaultTricorn.x;
            state.y = CONFIG.defaultTricorn.y;
            state.zoom = CONFIG.defaultTricorn.zoom;
            break;
        case 'newton':
            state.x = CONFIG.defaultNewton.x;
            state.y = CONFIG.defaultNewton.y;
            state.zoom = CONFIG.defaultNewton.zoom;
            break;
        case 'sierpinski':
            state.x = CONFIG.defaultSierpinski.x;
            state.y = CONFIG.defaultSierpinski.y;
            state.zoom = CONFIG.defaultSierpinski.zoom;
            break;
        case 'phoenix':
            state.x = CONFIG.defaultPhoenix.x;
            state.y = CONFIG.defaultPhoenix.y;
            state.zoom = CONFIG.defaultPhoenix.zoom;
            state.phoenixP.re = CONFIG.defaultPhoenix.p;
            state.phoenixP.im = 0;
            if (ui.pRe) ui.pRe.value = state.phoenixP.re;
            if (ui.pIm) ui.pIm.value = state.phoenixP.im;
            if (ui.pReValue) ui.pReValue.textContent = state.phoenixP.re.toFixed(2);
            if (ui.pImValue) ui.pImValue.textContent = state.phoenixP.im.toFixed(2);
            break;
        case 'lyapunov':
            state.x = CONFIG.defaultLyapunov.x;
            state.y = CONFIG.defaultLyapunov.y;
            state.zoom = CONFIG.defaultLyapunov.zoom;
            state.lyapunovSequence = CONFIG.defaultLyapunov.sequence;
            if (ui.lyapSeq) ui.lyapSeq.value = state.lyapunovSequence;
            if (ui.seqValue) ui.seqValue.textContent = state.lyapunovSequence;
            break;
        case 'barnsleyfern':
            state.x = CONFIG.defaultBarnsleyFern.x;
            state.y = CONFIG.defaultBarnsleyFern.y;
            state.zoom = CONFIG.defaultBarnsleyFern.zoom;
            break;
        case 'custom':
            state.x = 0;
            state.y = 0;
            state.zoom = 300;
            break;
    }

    state.iterations = CONFIG.maxIterations;
    state.baseIterations = CONFIG.maxIterations;
    ui.iterations.value = CONFIG.maxIterations;
    ui.iterValue.textContent = CONFIG.maxIterations;

    // Recalculate adaptive iterations for new zoom level
    updateAdaptiveIterations();

    render();
}

// Start app
init();
