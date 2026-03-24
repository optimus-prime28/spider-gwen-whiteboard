const canvas = document.getElementById('whiteboard');
const ctx = canvas.getContext('2d', { willReadFrequently: true });

// UI Elements
const colorPicker = document.getElementById('colorPicker');
const brushSize = document.getElementById('brushSize');
const brushSizeLabel = document.getElementById('brushSizeLabel');
const clearBtn = document.getElementById('clearBtn');
const undoBtn = document.getElementById('undoBtn');
const redoBtn = document.getElementById('redoBtn');
const saveBtn = document.getElementById('saveBtn');
const messyMode = document.getElementById('messyMode');

// State
let isDrawing = false;
let color = colorPicker.value;
let size = parseInt(brushSize.value, 10);
let isMessy = messyMode.checked;
let currentPos = { x: 0, y: 0 };

// History for Undo/Redo
const MAX_HISTORY = 20;
let undoStack = [];
let redoStack = [];

// Initialize Canvas
function initCanvas() {
    let tempCanvas = document.createElement('canvas');
    let tempCtx = tempCanvas.getContext('2d');
    tempCanvas.width = canvas.width;
    tempCanvas.height = canvas.height;
    if (canvas.width > 0 && canvas.height > 0) {
        tempCtx.drawImage(canvas, 0, 0);
    }

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (tempCanvas.width > 0 && tempCanvas.height > 0) {
        ctx.drawImage(tempCanvas, 0, 0);
    }
}

window.addEventListener('resize', initCanvas);
initCanvas();

// Helper to get coordinates
function getCoordinates(e) {
    if (e.touches && e.touches.length > 0) {
        return {
            x: e.touches[0].clientX,
            y: e.touches[0].clientY
        };
    }
    return {
        x: e.clientX,
        y: e.clientY
    };
}

// Drawing Functions
function startDrawing(e) {
    isDrawing = true;
    const pos = getCoordinates(e);
    currentPos = pos;
    
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    draw(e);
}

function draw(e) {
    if (!isDrawing) return;
    
    e.preventDefault();
    
    let pos = getCoordinates(e);
    
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    
    if (isMessy) {
        const jitterX = (Math.random() - 0.5) * size * 1.5;
        const jitterY = (Math.random() - 0.5) * size * 1.5;
        const jitterSize = size * (0.5 + Math.random());
        
        ctx.lineWidth = jitterSize;
        ctx.lineTo(pos.x + jitterX, pos.y + jitterY);
        ctx.stroke();
        
        ctx.beginPath();
        ctx.moveTo(pos.x + jitterX, pos.y + jitterY);
    } else {
        ctx.lineTo(pos.x, pos.y);
        ctx.stroke();
    }
    
    currentPos = pos;
}

function stopDrawing() {
    if (isDrawing) {
        ctx.closePath();
        isDrawing = false;
        saveState();
    }
}

canvas.addEventListener('mousedown', startDrawing);
canvas.addEventListener('mousemove', draw);
canvas.addEventListener('mouseup', stopDrawing);
canvas.addEventListener('mouseout', stopDrawing);

canvas.addEventListener('touchstart', startDrawing, { passive: false });
canvas.addEventListener('touchmove', draw, { passive: false });
canvas.addEventListener('touchend', stopDrawing);
canvas.addEventListener('touchcancel', stopDrawing);

// UI Listeners
colorPicker.addEventListener('input', (e) => {
    color = e.target.value;
});

brushSize.addEventListener('input', (e) => {
    size = parseInt(e.target.value, 10);
    brushSizeLabel.textContent = `${size}px`;
});

messyMode.addEventListener('change', (e) => {
    isMessy = e.target.checked;
});

clearBtn.addEventListener('click', () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    saveState();
});

saveBtn.addEventListener('click', () => {
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = canvas.width;
    tempCanvas.height = canvas.height;
    const tCtx = tempCanvas.getContext('2d');
    
    tCtx.fillStyle = '#0B0E14';
    tCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
    tCtx.drawImage(canvas, 0, 0);
    
    const link = document.createElement('a');
    link.download = `whiteboard-${new Date().getTime()}.png`;
    link.href = tempCanvas.toDataURL('image/png');
    link.click();
});

// History Management
function saveState() {
    if (undoStack.length >= MAX_HISTORY) {
        undoStack.shift();
    }
    undoStack.push(canvas.toDataURL());
    redoStack = []; 
    updateHistoryButtons();
    persistDrawing();
}

function undo() {
    if (undoStack.length > 1) { 
        redoStack.push(undoStack.pop());
        restoreState(undoStack[undoStack.length - 1]);
    } else if (undoStack.length === 1) {
        redoStack.push(undoStack.pop());
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        updateHistoryButtons();
        persistDrawing();
    }
}

function redo() {
    if (redoStack.length > 0) {
        const state = redoStack.pop();
        undoStack.push(state);
        restoreState(state);
    }
}

function restoreState(dataUrl) {
    const img = new Image();
    img.onload = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        updateHistoryButtons();
        persistDrawing();
    };
    img.src = dataUrl;
}

function updateHistoryButtons() {
    undoBtn.disabled = undoStack.length === 0;
    redoBtn.disabled = redoStack.length === 0;
}

undoBtn.addEventListener('click', undo);
redoBtn.addEventListener('click', redo);

document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey) {
        if (e.key === 'z') {
            e.preventDefault();
            undo();
        } else if (e.key === 'y') {
            e.preventDefault();
            redo();
        }
    }
});

// Persistence
function persistDrawing() {
    try {
        if (undoStack.length > 0) {
            localStorage.setItem('whiteboard_save', undoStack[undoStack.length - 1]);
        } else {
            localStorage.removeItem('whiteboard_save'); // Canvas is clear
        }
    } catch (e) {
        console.warn('Could not save to localStorage', e);
    }
}

function loadPersistedDrawing() {
    const saved = localStorage.getItem('whiteboard_save');
    if (saved) {
        undoStack.push(saved);
        restoreState(saved);
    }
}

loadPersistedDrawing();
