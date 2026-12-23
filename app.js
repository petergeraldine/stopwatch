/* ---------------------------------------------------------
   Adaptive DDMMYY Date & Trick Decimal Helpers
   - Target > 299997: 6 digits in [100000..999999] (no leading 0)
   - Target in [30000, 299997]: 5 digits in [10000..99999] (no leading 0)
   - Target < 30000: unpadded values in [1..9999] (no leading 0)
--------------------------------------------------------- */
const getTodayDDMMYYTarget = () => {
  const active =
    typeof window !== 'undefined' && typeof window.getStopwatchDate === 'function'
      ? window.getStopwatchDate()
      : null;

  let dd;
  let mm;
  let yy;

  if (active && active.isoDate && /^\d{4}-\d{2}-\d{2}$/.test(active.isoDate)) {
    const [yyyy, month, day] = active.isoDate.split('-');
    dd = day;
    mm = month;
    yy = yyyy.slice(-2);
  } else {
    const now = new Date();
    dd = String(now.getDate()).padStart(2, '0');
    mm = String(now.getMonth() + 1).padStart(2, '0');
    yy = String(now.getFullYear()).slice(-2);
  }

  return parseInt(`${dd}${mm}${yy}`, 10);
};

const generateTrickDecimalStrings = (target) => {
  if (target < 30000) {
    const minVal = 1;
    const maxVal = 9999;
    const lowMid = Math.max(minVal, target - 2 * maxVal);
    const highMid = Math.min(maxVal, target - 2 * minVal);

    const mid = Math.floor(Math.random() * (highMid - lowMid + 1)) + lowMid;
    const pairSum = target - mid;

    const lowPair = Math.max(minVal, pairSum - maxVal);
    const highPair = Math.min(maxVal, pairSum - minVal);

    const r0 = Math.floor(Math.random() * (highPair - lowPair + 1)) + lowPair;
    const r1 = pairSum - r0;

    const r3 = Math.floor(Math.random() * (highPair - lowPair + 1)) + lowPair;
    const r4 = pairSum - r3;

    return [r0, r1, mid, r3, r4].map((val) => String(val));
  }

  const useSixDigits = target > 299997;
  const digits = useSixDigits ? 6 : 5;
  const minVal = useSixDigits ? 100000 : 10000;
  const maxVal = Math.pow(10, digits) - 1;

  const lowMid = Math.max(minVal, target - 2 * maxVal);
  const highMid = Math.min(maxVal, target - 2 * minVal);

  const mid = Math.floor(Math.random() * (highMid - lowMid + 1)) + lowMid;
  const pairSum = target - mid;

  const lowPair = Math.max(minVal, pairSum - maxVal);
  const highPair = Math.min(maxVal, pairSum - minVal);

  const r0 = Math.floor(Math.random() * (highPair - lowPair + 1)) + lowPair;
  const r1 = pairSum - r0;

  const r3 = Math.floor(Math.random() * (highPair - lowPair + 1)) + lowPair;
  const r4 = pairSum - r3;

  return [r0, r1, mid, r3, r4].map((val) =>
    String(val).padStart(digits, '0')
  );
};

const createTrickPlanForRound = () => {
  const target = getTodayDDMMYYTarget();
  return generateTrickDecimalStrings(target);
};

/* ---------------------------------------------------------
   App State & DOM References
--------------------------------------------------------- */
let running = false;
let displayTime = 0;
let results = [null, null, null, null, null];
let roundComplete = false;
let deletedSlots = [];
let trickDecimals = createTrickPlanForRound();

let startTimeMs = 0;
let timerInterval = null;

const timerDisplayEl = document.getElementById('timerDisplay');
const restartBtnEl = document.getElementById('restartBtn');
const goStopBtnEl = document.getElementById('goStopBtn');
const resultsListEl = document.getElementById('resultsList');

const formatDisplayTime = (ms) => {
  const totalSecs = ms / 1000;
  return totalSecs.toFixed(5);
};

const canDeleteSlot = (slotIndex, currentResult) => {
  if (!currentResult || !roundComplete || running) return false;
  if (slotIndex === 2) return false;
  if (deletedSlots.length >= 2 || deletedSlots.includes(slotIndex)) return false;

  if (deletedSlots.length === 0) {
    return slotIndex === 0 || slotIndex === 1 || slotIndex === 3 || slotIndex === 4;
  }

  const firstDeleted = deletedSlots[0];
  if (firstDeleted === 0 || firstDeleted === 1) {
    const pairPartner = firstDeleted === 0 ? 1 : 0;
    return slotIndex === pairPartner;
  }

  if (firstDeleted === 3 || firstDeleted === 4) {
    const pairPartner = firstDeleted === 3 ? 4 : 3;
    return slotIndex === pairPartner;
  }

  return false;
};

const handleDeleteSlot = (index) => {
  if (!canDeleteSlot(index, results[index])) return;

  results[index] = null;
  if (!deletedSlots.includes(index)) {
    deletedSlots.push(index);
  }
  renderUI();
};

const startTimer = () => {
  if (roundComplete) return;

  if (timerInterval) {
    clearInterval(timerInterval);
  }

  startTimeMs = Date.now();
  displayTime = 0;
  running = true;
  renderUI();

  timerInterval = setInterval(() => {
    const _liveMs = Date.now() - startTimeMs;
  }, 25);
};

const stopTimer = () => {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }

  running = false;

  const actualElapsedSecs = Math.max(0, (Date.now() - startTimeMs) / 1000);
  const wholeSeconds = Math.max(0, Math.floor(actualElapsedSecs));

  const nextSlot = results.findIndex((slot) => slot === null);
  const slotIndex = nextSlot !== -1 ? nextSlot : 0;
  const decimalPart = trickDecimals[slotIndex] || '00000';
  const formatted = `${wholeSeconds}.${decimalPart}`;

  displayTime = parseFloat(formatted) * 1000;

  if (nextSlot !== -1) {
    results[nextSlot] = formatted;
    if (results.every((slot) => slot !== null)) {
      roundComplete = true;
    }
  }

  renderUI();
};

const handleRestart = () => {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }

  running = false;
  displayTime = 0;
  results = [null, null, null, null, null];
  roundComplete = false;
  deletedSlots = [];
  trickDecimals = createTrickPlanForRound();

  renderUI();
};

/* ---------------------------------------------------------
   Rendering & Swipe Row Interaction
--------------------------------------------------------- */
const createSwipeableResultRow = (slotIndex, result, deletable) => {
  const swipeContainer = document.createElement('div');
  swipeContainer.className = 'swipe-container';

  const resultRow = document.createElement('div');
  resultRow.className = 'result-row';

  const indexText = document.createElement('span');
  indexText.className = 'result-index-text';
  indexText.textContent = `${slotIndex + 1}:`;

  const valueText = document.createElement('span');
  valueText.className = 'result-value-text';
  valueText.textContent = result ? result : '';

  resultRow.appendChild(indexText);
  resultRow.appendChild(valueText);
  swipeContainer.appendChild(resultRow);

  if (result && deletable) {
    let startX = 0;
    let startY = 0;
    let currentDx = 0;
    let isHorizontalSwipe = false;
    let isPointerDown = false;

    const onPointerDown = (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      isPointerDown = true;
      isHorizontalSwipe = false;
      currentDx = 0;
      startX = e.clientX;
      startY = e.clientY;
      resultRow.classList.add('dragging');
      if (resultRow.setPointerCapture) {
        try {
          resultRow.setPointerCapture(e.pointerId);
        } catch (_) {}
      }
    };

    const onPointerMove = (e) => {
      if (!isPointerDown) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;

      if (!isHorizontalSwipe && Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 8) {
        isHorizontalSwipe = true;
      }

      if (isHorizontalSwipe) {
        currentDx = dx;
        resultRow.style.transform = `translateX(${currentDx}px)`;
      }
    };

    const onPointerUp = () => {
      if (!isPointerDown) return;
      isPointerDown = false;
      resultRow.classList.remove('dragging');

      if (isHorizontalSwipe && Math.abs(currentDx) > 60) {
        resultRow.style.transform = `translateX(${currentDx > 0 ? 400 : -400}px)`;
        setTimeout(() => {
          handleDeleteSlot(slotIndex);
        }, 150);
      } else {
        resultRow.style.transform = 'translateX(0px)';
      }

      isHorizontalSwipe = false;
      currentDx = 0;
    };

    resultRow.addEventListener('pointerdown', onPointerDown);
    resultRow.addEventListener('pointermove', onPointerMove);
    resultRow.addEventListener('pointerup', onPointerUp);
    resultRow.addEventListener('pointercancel', onPointerUp);
  }

  return swipeContainer;
};

const renderUI = () => {
  const goDisabled = roundComplete && !running;

  timerDisplayEl.textContent = formatDisplayTime(displayTime);

  goStopBtnEl.textContent = running ? 'Stop' : 'Go';
  goStopBtnEl.disabled = goDisabled;
  goStopBtnEl.classList.toggle('stop-button', running);
  goStopBtnEl.classList.toggle('disabled-go-button', goDisabled);

  resultsListEl.innerHTML = '';
  results.forEach((res, index) => {
    const row = createSwipeableResultRow(index, res, canDeleteSlot(index, res));
    resultsListEl.appendChild(row);
  });
};

restartBtnEl.addEventListener('click', handleRestart);
goStopBtnEl.addEventListener('click', () => {
  if (running) {
    stopTimer();
  } else {
    startTimer();
  }
});

window.addEventListener('stopwatch:datechange', () => {
  if (!running && results.every((slot) => slot === null)) {
    trickDecimals = createTrickPlanForRound();
  }
});

renderUI();

/* ---------------------------------------------------------
   Service Worker Registration for Offline PWA Support
--------------------------------------------------------- */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js');
  });
}
