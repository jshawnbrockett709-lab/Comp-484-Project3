const testWrapper = document.querySelector(".test-wrapper");
const testArea = document.querySelector("#test-area");
const originTextEl = document.querySelector("#origin-text p");
const resetButton = document.querySelector("#reset");
const theTimer = document.querySelector(".timer");
const wpmDisplay = document.querySelector("#wpm");
const errorsDisplay = document.querySelector("#errors");
const scoresList = document.querySelector("#scores-list");

const COLORS = {
    idle: "grey",
    correct: "#1e78e6",   // blue
    typo: "#e8590c",      // orange/red
    done: "#2e9e4f"       // green
};

const STORAGE_KEY = "typingTestTopScores";

const paragraphs = [
    "The quick brown fox jumps over the lazy dog while the sun sets slowly behind the distant hills.",
    "Programming is the art of telling a computer exactly what to do, one careful step at a time.",
    "A journey of a thousand miles begins with a single step, and every great skill starts with practice.",
    "Rain tapped softly on the window as she opened her laptop and began to write the first line of her story.",
    "Good code is like a good joke: if you have to explain it, it probably is not as good as you thought.",
    "The library was quiet except for the gentle turning of pages and the faint hum of the old ceiling fans."
];

let originText = "";
let timerId = null;
let startTime = null;
let finished = false;
let errorCount = 0;
let previousLength = 0;


// Add leading zero to numbers 9 or below (purely for aesthetics):
function leadingZero(time) {
    return time <= 9 ? "0" + time : String(time);
}

// Run a standard minute/second/hundredths timer:
function formatTime(ms) {
    const totalHundredths = Math.floor(ms / 10);
    const hundredths = totalHundredths % 100;
    const seconds = Math.floor(totalHundredths / 100) % 60;
    const minutes = Math.floor(totalHundredths / 6000);
    return leadingZero(minutes) + ":" + leadingZero(seconds) + ":" + leadingZero(hundredths);
}

// WPM = (characters / 5) / (seconds / 60)
function calculateWPM(characters, ms) {
    if (ms < 1000) return 0; // avoid wild numbers in the first second
    return Math.round((characters / 5) / (ms / 1000 / 60));
}

function tick() {
    const elapsed = Date.now() - startTime;
    theTimer.textContent = formatTime(elapsed);
    wpmDisplay.textContent = calculateWPM(testArea.value.length, elapsed);
}

// Start the timer:
function startTimer() {
    startTime = Date.now();
    timerId = setInterval(tick, 10);
}

function stopTimer() {
    clearInterval(timerId);
    timerId = null;
}

// Pick a random paragraph (never the same one twice in a row):
function pickParagraph() {
    let next;
    do {
        next = paragraphs[Math.floor(Math.random() * paragraphs.length)];
    } while (next === originText && paragraphs.length > 1);
    originText = next;
    originTextEl.textContent = originText;
}

// Match the text entered with the provided text on the page:
function handleInput() {
    if (finished) return;

    const typed = testArea.value;

    if (!timerId && typed.length > 0) {
        startTimer();
    }

    // Count a mistake each time a newly typed character is wrong
    // (deleting characters never adds errors).
    if (typed.length > previousLength) {
        const index = typed.length - 1;
        if (typed[index] !== originText[index]) {
            errorCount++;
            errorsDisplay.textContent = errorCount;
        }
    }
    previousLength = typed.length;

    if (typed === originText) {
        completeTest();
    } else if (typed.length === 0) {
        testWrapper.style.borderColor = COLORS.idle;
    } else if (originText.startsWith(typed)) {
        testWrapper.style.borderColor = COLORS.correct;
    } else {
        testWrapper.style.borderColor = COLORS.typo;
    }
}

function completeTest() {
    finished = true;
    stopTimer();

    const elapsed = Date.now() - startTime;
    const wpm = calculateWPM(originText.length, elapsed);

    theTimer.textContent = formatTime(elapsed);
    wpmDisplay.textContent = wpm;
    testWrapper.style.borderColor = COLORS.done;
    testArea.disabled = true;

    saveScore({ time: elapsed, wpm: wpm, errors: errorCount });
}

// Local storage: top three scores
function loadScores() {
    try {
        const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
        return Array.isArray(stored) ? stored : [];
    } catch (e) {
        return [];
    }
}

function saveScore(score) {
    const scores = loadScores();
    scores.push(score);
    // Fastest = highest WPM (fair across paragraphs of different lengths).
    // Ties go to the lower time.
    scores.sort((a, b) => b.wpm - a.wpm || a.time - b.time);
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(scores.slice(0, 3)));
    } catch (e) {
        // Storage unavailable (e.g. private mode); the app still works.
    }
    renderScores();
}

function renderScores() {
    const scores = loadScores();
    scoresList.innerHTML = "";

    if (scores.length === 0) {
        const empty = document.createElement("li");
        empty.className = "empty";
        empty.textContent = "No scores yet. Finish a test to set one.";
        scoresList.appendChild(empty);
        return;
    }

    scores.forEach(function (score) {
        const item = document.createElement("li");
        item.textContent = score.wpm + " WPM, " + formatTime(score.time) +
            ", " + score.errors + (score.errors === 1 ? " error" : " errors");
        scoresList.appendChild(item);
    });
}

// Reset everything:
function reset() {
    stopTimer();
    startTime = null;
    finished = false;
    errorCount = 0;
    previousLength = 0;

    testArea.value = "";
    testArea.disabled = false;
    theTimer.textContent = formatTime(0);
    wpmDisplay.textContent = "0";
    errorsDisplay.textContent = "0";
    testWrapper.style.borderColor = COLORS.idle;

    pickParagraph();
    testArea.focus();
}

// Event listeners for keyboard input and the reset button:
testArea.addEventListener("input", handleInput);
testArea.addEventListener("paste", function (event) {
    event.preventDefault(); // no pasting the answer
});
resetButton.addEventListener("click", reset);

// Initial setup
pickParagraph();
renderScores();
