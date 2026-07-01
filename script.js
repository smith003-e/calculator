/* =========================================================
   Estimation Calculator — script.js
   Vanilla JS, Session Storage only, no backend
   ========================================================= */

(function () {
  'use strict';

  /* ---------------------------------------------------------
     Constants
  --------------------------------------------------------- */
  const STORAGE_KEY = 'estimationPricing';

  const DEFAULT_PRICES = {
    openable: 300,
    slider: 400,
    track2: 150,
    track3: 250,
    option1: 400,
    option2: 500,
    option3: 600,
    option4: 700
  };

  const UNIT_LABELS = { ft: 'sq. ft', in: 'sq. in', m: 'sq. m' };

  /* ---------------------------------------------------------
     DOM references
  --------------------------------------------------------- */
  const calculatorScreen = document.getElementById('calculatorScreen');
  const settingsScreen = document.getElementById('settingsScreen');
  const openSettingsBtn = document.getElementById('openSettingsBtn');
  const backBtn = document.getElementById('backBtn');

  const widthInput = document.getElementById('widthInput');
  const heightInput = document.getElementById('heightInput');
  const unitSelect = document.getElementById('unitSelect');
  const areaOutput = document.getElementById('areaOutput');
  const areaLabel = document.getElementById('areaLabel');
  const widthError = document.getElementById('widthError');
  const heightError = document.getElementById('heightError');

  const windowTypeSelect = document.getElementById('windowTypeSelect');
  const trackSelect = document.getElementById('trackSelect');
  const glassTypeSelect = document.getElementById('glassTypeSelect');

  const windowCostValue = document.getElementById('windowCostValue');
  const trackCostValue = document.getElementById('trackCostValue');
  const glassCostValue = document.getElementById('glassCostValue');
  const windowRateValue = document.getElementById('windowRateValue');
  const trackRateValue = document.getElementById('trackRateValue');
  const glassRateValue = document.getElementById('glassRateValue');

  const totalCostValue = document.getElementById('totalCostValue');
  const calculateBtn = document.getElementById('calculateBtn');
  const clearBtn = document.getElementById('clearBtn');
  const toast = document.getElementById('toast');

  const editBtn = document.getElementById('editBtn');
  const saveBtn = document.getElementById('saveBtn');
  const settingsToast = document.getElementById('settingsToast');

  const priceInputs = {
    openable: document.getElementById('priceOpenable'),
    slider: document.getElementById('priceSlider'),
    track2: document.getElementById('priceTrack2'),
    track3: document.getElementById('priceTrack3'),
    option1: document.getElementById('priceGlass1'),
    option2: document.getElementById('priceGlass2'),
    option3: document.getElementById('priceGlass3'),
    option4: document.getElementById('priceGlass4')
  };

  /* ---------------------------------------------------------
     Session Storage helpers
     Spec requires storage to reset on every page load/refresh,
     so we deliberately clear it at startup before seeding
     fresh default values.
  --------------------------------------------------------- */
  function resetStorageToDefaults() {
    sessionStorage.removeItem(STORAGE_KEY);
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_PRICES));
  }

  function getPrices() {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : { ...DEFAULT_PRICES };
    } catch (e) {
      return { ...DEFAULT_PRICES };
    }
  }

  function savePrices(prices) {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(prices));
  }

  /* ---------------------------------------------------------
     Formatting helpers
  --------------------------------------------------------- */
  function formatNumber(num) {
    const rounded = Math.round(num * 100) / 100;
    return rounded.toLocaleString('en-IN', { maximumFractionDigits: 2 });
  }

  function parseNumericInput(value) {
    const n = parseFloat(value);
    return isNaN(n) ? NaN : n;
  }

  function showToast(el, message, type) {
    el.textContent = message;
    el.className = 'toast show' + (type ? ' ' + type : '');
    clearTimeout(el._timer);
    el._timer = setTimeout(() => {
      el.className = 'toast';
    }, 2200);
  }

  /* ---------------------------------------------------------
     Settings screen logic
  --------------------------------------------------------- */
  function populateSettingsInputs() {
    const prices = getPrices();
    Object.keys(priceInputs).forEach((key) => {
      priceInputs[key].value = prices[key];
    });
  }

  function setPriceInputsDisabled(disabled) {
    Object.values(priceInputs).forEach((input) => {
      input.disabled = disabled;
    });
  }

  function openSettings() {
    populateSettingsInputs();
    setPriceInputsDisabled(true);
    calculatorScreen.classList.add('hidden');
    settingsScreen.classList.remove('hidden');
  }

  function closeSettings() {
    settingsScreen.classList.add('hidden');
    calculatorScreen.classList.remove('hidden');
    refreshRateCaptions();
    updateCalculateEnabled();
  }

  function handleEdit() {
    setPriceInputsDisabled(false);
    priceInputs.openable.focus();
  }

  function handleSave() {
    const newPrices = {};
    let valid = true;

    Object.keys(priceInputs).forEach((key) => {
      const val = parseNumericInput(priceInputs[key].value);
      if (isNaN(val) || val < 0) {
        valid = false;
        priceInputs[key].classList.add('invalid');
      } else {
        priceInputs[key].classList.remove('invalid');
        newPrices[key] = val;
      }
    });

    if (!valid) {
      showToast(settingsToast, 'Please enter valid, non-negative prices', 'error');
      return;
    }

    savePrices(newPrices);
    setPriceInputsDisabled(true);
    showToast(settingsToast, 'Prices saved successfully', 'success');
  }

  /* ---------------------------------------------------------
     Calculator screen logic
  --------------------------------------------------------- */
  function calculateArea() {
    const width = parseNumericInput(widthInput.value);
    const height = parseNumericInput(heightInput.value);
    if (!isNaN(width) && !isNaN(height) && width > 0 && height > 0) {
      const area = width * height;
      areaOutput.value = formatNumber(area);
      return area;
    }
    areaOutput.value = '0';
    return 0;
  }

  function refreshRateCaptions() {
    const prices = getPrices();
    windowRateValue.textContent = formatNumber(prices[windowTypeSelect.value]);
    trackRateValue.textContent = formatNumber(prices['track' + trackSelect.value]);
    glassRateValue.textContent = formatNumber(prices[glassTypeSelect.value]);
  }

  function updateAreaLabel() {
    const unit = unitSelect.value;
    areaLabel.textContent = 'Total Area in ' + (UNIT_LABELS[unit] || 'sq. ft');
  }

  function validateField(input, errorEl, fieldName) {
    const raw = input.value.trim();
    const val = parseNumericInput(raw);

    if (raw === '') {
      errorEl.textContent = '';
      input.classList.remove('invalid');
      return false;
    }
    if (isNaN(val)) {
      errorEl.textContent = fieldName + ' must be a number';
      input.classList.add('invalid');
      return false;
    }
    if (val <= 0) {
      errorEl.textContent = fieldName + ' must be greater than 0';
      input.classList.add('invalid');
      return false;
    }
    errorEl.textContent = '';
    input.classList.remove('invalid');
    return true;
  }

  function inputsAreValid() {
    const widthOk = widthInput.value.trim() !== '' && validateField(widthInput, widthError, 'Width');
    const heightOk = heightInput.value.trim() !== '' && validateField(heightInput, heightError, 'Height');
    return widthOk && heightOk;
  }

  function updateCalculateEnabled() {
    const widthVal = parseNumericInput(widthInput.value);
    const heightVal = parseNumericInput(heightInput.value);
    const ready = !isNaN(widthVal) && widthVal > 0 && !isNaN(heightVal) && heightVal > 0;
    calculateBtn.disabled = !ready;
  }

  function handleDimensionInput() {
    calculateArea();
    updateCalculateEnabled();
  }

  function handleCalculate() {
    validateField(widthInput, widthError, 'Width');
    validateField(heightInput, heightError, 'Height');

    if (!inputsAreValid()) {
      showToast(toast, 'Please fix the highlighted fields', 'error');
      return;
    }

    const area = calculateArea();
    const prices = getPrices();

    const windowRate = prices[windowTypeSelect.value] || 0;
    const trackRate = prices['track' + trackSelect.value] || 0;
    const glassRate = prices[glassTypeSelect.value] || 0;

    const windowCost = area * windowRate;
    const trackCost = area * trackRate;
    const glassCost = area * glassRate;
    const total = windowCost + trackCost + glassCost;

    windowCostValue.textContent = formatNumber(windowCost);
    trackCostValue.textContent = formatNumber(trackCost);
    glassCostValue.textContent = formatNumber(glassCost);
    totalCostValue.textContent = formatNumber(total);

    refreshRateCaptions();
    showToast(toast, 'Estimate calculated', 'success');
  }

  function handleClear() {
    widthInput.value = '';
    heightInput.value = '';
    unitSelect.value = 'ft';
    areaOutput.value = '0';
    updateAreaLabel();

    windowTypeSelect.value = 'openable';
    trackSelect.value = '2';
    glassTypeSelect.value = 'option1';

    windowCostValue.textContent = '0';
    trackCostValue.textContent = '0';
    glassCostValue.textContent = '0';
    totalCostValue.textContent = '0';

    widthError.textContent = '';
    heightError.textContent = '';
    widthInput.classList.remove('invalid');
    heightInput.classList.remove('invalid');

    refreshRateCaptions();
    updateCalculateEnabled();
  }

  /* ---------------------------------------------------------
     Event listeners
  --------------------------------------------------------- */
  openSettingsBtn.addEventListener('click', openSettings);
  backBtn.addEventListener('click', closeSettings);
  editBtn.addEventListener('click', handleEdit);
  saveBtn.addEventListener('click', handleSave);

  widthInput.addEventListener('input', () => {
    validateField(widthInput, widthError, 'Width');
    handleDimensionInput();
  });
  heightInput.addEventListener('input', () => {
    validateField(heightInput, heightError, 'Height');
    handleDimensionInput();
  });
  unitSelect.addEventListener('change', updateAreaLabel);

  windowTypeSelect.addEventListener('change', refreshRateCaptions);
  trackSelect.addEventListener('change', refreshRateCaptions);
  glassTypeSelect.addEventListener('change', refreshRateCaptions);

  calculateBtn.addEventListener('click', handleCalculate);
  clearBtn.addEventListener('click', handleClear);

  /* ---------------------------------------------------------
     Init — runs fresh on every load/refresh
  --------------------------------------------------------- */
  function init() {
    resetStorageToDefaults();
    updateAreaLabel();
    refreshRateCaptions();
    updateCalculateEnabled();
  }

  init();
})();
