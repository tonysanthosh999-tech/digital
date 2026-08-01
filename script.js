/**
 * ═══════════════════════════════════════════════════════════════════
 *  VitalEdge — Weight Loss & Fitness Dashboard
 *  script.js | Core Engine
 *
 *  Modules:
 *    1. Particle Background
 *    2. Theme Manager
 *    3. Toast Notification System
 *    4. Form Step Controller
 *    5. Input Validation
 *    6. BMR / TDEE Calculator
 *    7. Macro Calculator
 *    8. Meal Plan Generator
 *    9. Workout Plan Generator
 *   10. Sleep & Hydration Advisor
 *   11. Dashboard Renderer
 *   12. Donut Chart Animator
 *   13. Loading Sequence Orchestrator
 *   14. Navigation & Utility
 * ═══════════════════════════════════════════════════════════════════
 */

'use strict';

/* ─────────────────────────────────────────────────────────────────
   1. PARTICLE BACKGROUND
   Generates floating particles for the cyberpunk aesthetic
───────────────────────────────────────────────────────────────── */
(function initParticles() {
  const canvas = document.getElementById('particleCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  let W, H, particles = [];
  const COUNT = 60;

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }

  function randomBetween(a, b) { return a + Math.random() * (b - a); }

  function createParticle() {
    const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
    return {
      x: randomBetween(0, W),
      y: randomBetween(0, H),
      r: randomBetween(0.5, 2.5),
      vx: randomBetween(-0.25, 0.25),
      vy: randomBetween(-0.4, -0.1),
      // Alternates between teal, violet, and pink hues
      color: isDark
        ? ['rgba(0,245,212,', 'rgba(124,58,237,', 'rgba(247,37,133,'][Math.floor(Math.random() * 3)]
        : ['rgba(0,180,180,',  'rgba(80,30,180,',  'rgba(200,30,100,'][Math.floor(Math.random() * 3)],
      alpha: randomBetween(0.2, 0.8),
      pulse: randomBetween(0, Math.PI * 2),
      pulseSpeed: randomBetween(0.01, 0.04),
    };
  }

  function initParticles() {
    particles = Array.from({ length: COUNT }, createParticle);
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    particles.forEach(p => {
      p.pulse += p.pulseSpeed;
      const a = p.alpha * (0.5 + 0.5 * Math.sin(p.pulse));
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.color + a + ')';
      ctx.fill();

      // Update position
      p.x += p.vx; p.y += p.vy;

      // Wrap around edges
      if (p.x < -5) p.x = W + 5;
      if (p.x > W + 5) p.x = -5;
      if (p.y < -5) { p.y = H + 5; p.x = randomBetween(0, W); }
    });
    requestAnimationFrame(draw);
  }

  window.addEventListener('resize', () => { resize(); initParticles(); });
  resize();
  initParticles();
  draw();
})();


/* ─────────────────────────────────────────────────────────────────
   2. THEME MANAGER
   Persists dark/light preference in localStorage
───────────────────────────────────────────────────────────────── */
const ThemeManager = (() => {
  const html   = document.documentElement;
  const btn    = document.getElementById('themeToggle');
  const iconMoon = btn?.querySelector('.icon-moon');
  const iconSun  = btn?.querySelector('.icon-sun');

  let current = localStorage.getItem('ve-theme') || 'dark';

  function apply(theme) {
    html.setAttribute('data-theme', theme);
    localStorage.setItem('ve-theme', theme);
    if (iconMoon && iconSun) {
      iconMoon.style.display = theme === 'dark' ? 'block' : 'none';
      iconSun.style.display  = theme === 'light' ? 'block' : 'none';
    }
  }

  function toggle() {
    current = (current === 'dark') ? 'light' : 'dark';
    apply(current);
  }

  btn?.addEventListener('click', toggle);
  apply(current);
  return { toggle, get: () => current };
})();


/* ─────────────────────────────────────────────────────────────────
   3. TOAST NOTIFICATION SYSTEM
   showToast(message, type = 'error'|'success'|'warning')
───────────────────────────────────────────────────────────────── */
function showToast(message, type = 'error') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span class="toast-icon"></span><span>${message}</span>`;
  container.appendChild(toast);

  // Auto-dismiss after 4s
  setTimeout(() => {
    toast.classList.add('hide');
    setTimeout(() => toast.remove(), 200);
  }, 4000);
}


/* ─────────────────────────────────────────────────────────────────
   4. FORM STEP CONTROLLER
   Manages step visibility, progress indicator, and nav
───────────────────────────────────────────────────────────────── */
const StepController = (() => {
  let current = 1;
  const TOTAL  = 4;

  const steps      = () => Array.from(document.querySelectorAll('.form-step'));
  const dotItems   = () => Array.from(document.querySelectorAll('.step-item'));
  const connectors = () => Array.from(document.querySelectorAll('.step-connector'));
  const progressBar = document.getElementById('stepProgress');

  function goTo(n) {
    // Hide all, show target
    steps().forEach(s => s.classList.remove('active'));
    document.getElementById('step' + n)?.classList.add('active');

    // Update dots
    dotItems().forEach((dot, i) => {
      dot.classList.remove('active', 'completed');
      if (i + 1 < n) dot.classList.add('completed');
      if (i + 1 === n) dot.classList.add('active');
    });

    // Update connectors
    connectors().forEach((c, i) => {
      c.classList.toggle('done', i < n - 1);
    });

    // Update aria on progressbar
    progressBar?.setAttribute('aria-valuenow', n);
    current = n;
  }

  function next() { if (current < TOTAL) goTo(current + 1); }
  function back() { if (current > 1) goTo(current - 1); }
  function get()  { return current; }

  /* ── BUG FIX: Nav button wiring is deferred to wireNavButtons() so that
     Validator (defined later in the file) is guaranteed to exist by the
     time any click handler fires. Calling wireNavButtons() at module-init
     time inside this IIFE caused a ReferenceError because StepController's
     IIFE executes before the Validator IIFE. ── */
  function wireNavButtons() {
    document.getElementById('step1Next')?.addEventListener('click', () => {
      if (Validator.validateStep1()) next();
    });
    document.getElementById('step2Next')?.addEventListener('click', () => {
      if (Validator.validateStep2()) next();
    });
    document.getElementById('step3Next')?.addEventListener('click', () => {
      if (Validator.validateStep3()) next();
    });
    document.getElementById('step2Back')?.addEventListener('click', back);
    document.getElementById('step3Back')?.addEventListener('click', back);
    document.getElementById('step4Back')?.addEventListener('click', back);
  }

  return { goTo, next, back, get, wireNavButtons };
})();


/* ─────────────────────────────────────────────────────────────────
   5. INPUT VALIDATION
───────────────────────────────────────────────────────────────── */
const Validator = (() => {

  function markInvalid(el) { el?.classList.add('invalid'); }
  function clearInvalid(el) { el?.classList.remove('invalid'); }


  /** Validates Personal Metrics (Step 1) */
  function validateStep1() {
    // BUG FIX: removed unused 'ok' variable — all paths use early return
    const age  = document.getElementById('age');
    const gender = document.querySelector('input[name="gender"]:checked');
    const weightUnit = document.getElementById('weightUnitKg')?.classList.contains('active') ? 'kg' : 'lbs';
    const currentWt = document.getElementById('currentWeight');
    const goalWt    = document.getElementById('goalWeight');
    const heightUnit = document.getElementById('heightUnitCm')?.classList.contains('active') ? 'cm' : 'ft';

    // Age
    clearInvalid(age);
    if (!age.value || +age.value < 13 || +age.value > 100) {
      markInvalid(age);
      showToast('Please enter a valid age between 13 and 100.', 'error');
      return false;
    }

    // Gender
    if (!gender) {
      showToast('Please select your gender.', 'error');
      return false;
    }

    // Height
    if (heightUnit === 'cm') {
      const hcm = document.getElementById('heightCm');
      clearInvalid(hcm);
      if (!hcm.value || +hcm.value < 100 || +hcm.value > 250) {
        markInvalid(hcm);
        showToast('Please enter a valid height between 100–250 cm.', 'error');
        return false;
      }
    } else {
      const hft = document.getElementById('heightFt');
      const hin = document.getElementById('heightIn');
      clearInvalid(hft); clearInvalid(hin);
      if (!hft.value || +hft.value < 3 || +hft.value > 8) {
        markInvalid(hft);
        showToast('Please enter valid feet (3–8).', 'error');
        return false;
      }
      if (hin.value !== '' && (+hin.value < 0 || +hin.value > 11)) {
        markInvalid(hin);
        showToast('Please enter valid inches (0–11).', 'error');
        return false;
      }
    }

    // Current Weight
    clearInvalid(currentWt);
    if (!currentWt.value || +currentWt.value < 30) {
      markInvalid(currentWt);
      showToast('Please enter a valid current weight (≥ 30).', 'error');
      return false;
    }

    // Goal Weight
    clearInvalid(goalWt);
    if (!goalWt.value || +goalWt.value < 30) {
      markInvalid(goalWt);
      showToast('Please enter a valid goal weight (≥ 30).', 'error');
      return false;
    }

    // Goal must be LESS than current (weight loss app)
    if (+goalWt.value >= +currentWt.value) {
      markInvalid(goalWt);
      showToast('Goal weight must be less than current weight for a loss plan.', 'error');
      return false;
    }

    // Reasonable difference (not more than 150 kg in any unit)
    const diff = +currentWt.value - +goalWt.value;
    if (diff > 150) {
      markInvalid(goalWt);
      showToast('That\'s a very large goal difference. Please check your values.', 'warning');
      return false;
    }

    return true;
  }

  function validateStep2() {
    const act = document.querySelector('input[name="activity"]:checked');
    if (!act) {
      showToast('Please select your activity level.', 'error');
      return false;
    }
    return true;
  }

  function validateStep3() {
    const diet = document.querySelector('input[name="diet"]:checked');
    if (!diet) {
      showToast('Please select a diet preference.', 'error');
      return false;
    }
    return true;
  }

  function validateStep4() {
    const pace = document.querySelector('input[name="pace"]:checked');
    if (!pace) {
      showToast('Please choose your weight loss pacing.', 'error');
      return false;
    }
    return true;
  }

  // Live clear-on-change
  ['age', 'heightCm', 'heightFt', 'heightIn', 'currentWeight', 'goalWeight'].forEach(id => {
    document.getElementById(id)?.addEventListener('input', function () { clearInvalid(this); });
  });

  return { validateStep1, validateStep2, validateStep3, validateStep4 };
})();


/* ─────────────────────────────────────────────────────────────────
   6. UNIT TOGGLES (Height & Weight)
───────────────────────────────────────────────────────────────── */
(function initUnitToggles() {
  // Height
  const cmBtn = document.getElementById('heightUnitCm');
  const ftBtn = document.getElementById('heightUnitFt');
  const cmWrapper = document.getElementById('heightCmWrapper');
  const ftWrapper = document.getElementById('heightFtWrapper');

  cmBtn?.addEventListener('click', () => {
    cmBtn.classList.add('active'); cmBtn.setAttribute('aria-pressed','true');
    ftBtn.classList.remove('active'); ftBtn.setAttribute('aria-pressed','false');
    cmWrapper?.classList.remove('hidden');
    ftWrapper?.classList.add('hidden');
  });
  ftBtn?.addEventListener('click', () => {
    ftBtn.classList.add('active'); ftBtn.setAttribute('aria-pressed','true');
    cmBtn.classList.remove('active'); cmBtn.setAttribute('aria-pressed','false');
    ftWrapper?.classList.remove('hidden');
    cmWrapper?.classList.add('hidden');
  });

  // Weight unit
  const kgBtn   = document.getElementById('weightUnitKg');
  const lbsBtn  = document.getElementById('weightUnitLbs');
  const cwUnit  = document.getElementById('currentWeightUnit');
  const gwUnit  = document.getElementById('goalWeightUnit');

  function setWeightUnit(unit) {
    if (cwUnit) cwUnit.textContent = unit;
    if (gwUnit) gwUnit.textContent = unit;
    kgBtn?.setAttribute('aria-pressed', unit === 'kg' ? 'true' : 'false');
    lbsBtn?.setAttribute('aria-pressed', unit === 'lbs' ? 'true' : 'false');
  }

  kgBtn?.addEventListener('click', () => {
    kgBtn.classList.add('active'); lbsBtn.classList.remove('active');
    setWeightUnit('kg');
  });
  lbsBtn?.addEventListener('click', () => {
    lbsBtn.classList.add('active'); kgBtn.classList.remove('active');
    setWeightUnit('lbs');
  });
})();


/* ─────────────────────────────────────────────────────────────────
   7. BMR / TDEE CALCULATOR
   Uses the Mifflin-St Jeor equation — industry-standard since 1990.

   BMR Formulas:
     Male:   BMR = (10 × weightKg) + (6.25 × heightCm) − (5 × age) + 5
     Female: BMR = (10 × weightKg) + (6.25 × heightCm) − (5 × age) − 161

   TDEE = BMR × Activity Multiplier

   Mifflin-St Jeor is preferred over the older Harris-Benedict because
   it was derived from a more modern population and proven more accurate
   (±10%) for most adults.
───────────────────────────────────────────────────────────────── */
const Calculator = (() => {

  /** Activity multipliers for TDEE calculation */
  const ACTIVITY_MULTIPLIERS = {
    sedentary: 1.2,
    light:     1.375,
    moderate:  1.55,
    very:      1.725,
  };

  /** Weekly weight loss in kg per pace option */
  const PACE_KG_PER_WEEK = {
    gradual:    0.25,
    moderate:   0.50,
    aggressive: 0.75,
  };

  /**
   * @param {number} weightKg  - Body weight in kilograms
   * @param {number} heightCm  - Height in centimetres
   * @param {number} age       - Age in years
   * @param {string} gender    - 'male' | 'female'
   * @returns {number} BMR in kcal/day
   */
  function calcBMR(weightKg, heightCm, age, gender) {
    const base = (10 * weightKg) + (6.25 * heightCm) - (5 * age);
    return gender === 'male' ? base + 5 : base - 161;
  }

  /**
   * @param {number} bmr
   * @param {string} activity - one of the ACTIVITY_MULTIPLIERS keys
   * @returns {number} TDEE in kcal/day
   */
  function calcTDEE(bmr, activity) {
    return bmr * (ACTIVITY_MULTIPLIERS[activity] || 1.2);
  }

  /**
   * Daily calorie deficit required for the chosen pace.
   * 1 kg of body fat ≈ 7700 kcal.
   * paceKg/week × 7700 / 7 days = daily deficit
   *
   * @param {string} pace
   * @returns {number} daily calorie deficit in kcal
   */
  function deficitForPace(pace) {
    const kgPerWeek = PACE_KG_PER_WEEK[pace] || 0.5;
    return Math.round((kgPerWeek * 7700) / 7);
  }

  /**
   * Target daily calories = TDEE − deficit
   * We enforce a minimum of 1200 kcal/day for safety.
   */
  function calcTargetCalories(tdee, deficit) {
    return Math.max(1200, Math.round(tdee - deficit));
  }

  /**
   * Weeks to goal = (current − goal) kg ÷ kgPerWeek
   */
  function calcWeeks(currentKg, goalKg, pace) {
    const diff = currentKg - goalKg;
    return Math.ceil(diff / (PACE_KG_PER_WEEK[pace] || 0.5));
  }

  /** Convert lbs to kg */
  function lbsToKg(lbs) { return lbs * 0.453592; }

  /** Convert ft+in to cm */
  function ftToCm(ft, inches = 0) { return (ft * 30.48) + (inches * 2.54); }

  return { calcBMR, calcTDEE, deficitForPace, calcTargetCalories, calcWeeks, lbsToKg, ftToCm };
})();


/* ─────────────────────────────────────────────────────────────────
   8. MACRO CALCULATOR
   Protein: 2.2 g/kg of GOAL body weight (muscle-preservation priority)
   Fats:    diet-dependent minimum (0.8–1 g/kg body weight)
   Carbs:   remainder of calories after protein + fat

   Macro caloric densities:
     Protein: 4 kcal/g  |  Carbohydrates: 4 kcal/g  |  Fats: 9 kcal/g
───────────────────────────────────────────────────────────────── */
const MacroCalculator = (() => {

  /** Macro ratios by diet type (protein%, carb%, fat%) */
  const DIET_RATIOS = {
    standard:    { protein: 0.30, carb: 0.40, fat: 0.30 },
    vegetarian:  { protein: 0.25, carb: 0.45, fat: 0.30 },
    vegan:       { protein: 0.22, carb: 0.50, fat: 0.28 },
    keto:        { protein: 0.30, carb: 0.05, fat: 0.65 },
    highprotein: { protein: 0.40, carb: 0.35, fat: 0.25 },
    glutenfree:  { protein: 0.30, carb: 0.40, fat: 0.30 },
  };

  /**
   * @param {number} targetCal - Target daily calories
   * @param {string} diet      - Diet type key
   * @returns {{ proteinG, carbG, fatG, proteinPct, carbPct, fatPct }}
   */
  function calc(targetCal, diet) {
    const r = DIET_RATIOS[diet] || DIET_RATIOS.standard;

    const proteinCal = targetCal * r.protein;
    const carbCal    = targetCal * r.carb;
    const fatCal     = targetCal * r.fat;

    return {
      proteinG:   Math.round(proteinCal / 4),
      carbG:      Math.round(carbCal    / 4),
      fatG:       Math.round(fatCal     / 9),
      proteinPct: Math.round(r.protein * 100),
      carbPct:    Math.round(r.carb    * 100),
      fatPct:     Math.round(r.fat     * 100),
    };
  }

  return { calc, DIET_RATIOS };
})();


/* ─────────────────────────────────────────────────────────────────
   9. MEAL PLAN DATA
   7-day structured meal plans keyed by diet type.
   Each day has: breakfast, lunch, dinner, snack
   with approximate calorie contributions noted.
───────────────────────────────────────────────────────────────── */
const MealPlans = (() => {

  const days = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
  const dayAbbr = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];

  const plans = {
    standard: [
      { breakfast:'Scrambled eggs + whole-grain toast + fruit', lunch:'Grilled chicken salad with olive oil dressing', dinner:'Baked salmon + steamed broccoli + brown rice', snack:'Greek yogurt + mixed nuts' },
      { breakfast:'Oats with banana and almond butter', lunch:'Turkey wrap with avocado & spinach', dinner:'Lean beef stir-fry with vegetables + quinoa', snack:'Apple slices + peanut butter' },
      { breakfast:'Greek yogurt parfait with granola & berries', lunch:'Tuna salad on whole-grain bread', dinner:'Grilled chicken breast + sweet potato + asparagus', snack:'Cottage cheese + cucumber' },
      { breakfast:'Veggie omelette + whole-grain toast', lunch:'Lentil soup + mixed greens salad', dinner:'Shrimp + zucchini noodles + marinara', snack:'Boiled egg + celery sticks' },
      { breakfast:'Smoothie: spinach, banana, protein powder, almond milk', lunch:'Grilled salmon salad + balsamic glaze', dinner:'Turkey meatballs + whole-wheat pasta + tomato sauce', snack:'Rice cakes + hummus' },
      { breakfast:'Avocado toast + poached eggs', lunch:'Chicken burrito bowl with black beans & salsa', dinner:'Baked cod + roasted veggies + couscous', snack:'Dark chocolate + walnuts' },
      { breakfast:'Protein pancakes with blueberries', lunch:'Quinoa bowl with chickpeas + feta + olives', dinner:'Grilled steak (3 oz) + mashed cauliflower + green beans', snack:'Edamame + sea salt' },
    ],
    vegetarian: [
      { breakfast:'Avocado toast + 2 poached eggs', lunch:'Chickpea & spinach curry + basmati rice', dinner:'Paneer tikka + roasted peppers + naan', snack:'Greek yogurt + honey + berries' },
      { breakfast:'Vegetable omelette + fruit salad', lunch:'Caprese salad + minestrone soup', dinner:'Tofu stir-fry + brown rice', snack:'Almond butter + rice cakes' },
      { breakfast:'Oat porridge + banana + chia seeds', lunch:'Falafel wrap + tzatziki', dinner:'Eggplant parmesan + side salad', snack:'Cottage cheese + pineapple' },
      { breakfast:'Yogurt parfait + granola + mango', lunch:'Bean & veggie burrito', dinner:'Lentil dahl + basmati rice + cucumber raita', snack:'Mixed nuts + dried fruit' },
      { breakfast:'Spinach & mushroom omelette', lunch:'Caprese sandwich + tomato soup', dinner:'Pasta primavera + parmesan cheese', snack:'Hummus + carrot sticks' },
      { breakfast:'Whole-grain waffles + fresh fruit + maple syrup', lunch:'Quiche Lorraine + garden salad', dinner:'Shakshuka + crusty whole-grain bread', snack:'Dark chocolate + strawberries' },
      { breakfast:'Smoothie bowl: acai, banana, granola', lunch:'Buddha bowl with roasted chickpeas', dinner:'Cheese & vegetable stuffed peppers', snack:'String cheese + apple' },
    ],
    vegan: [
      { breakfast:'Chia pudding + mango + coconut flakes', lunch:'Lentil & kale salad with tahini dressing', dinner:'Tofu Buddha bowl + quinoa + roasted veggies', snack:'Almond butter + banana' },
      { breakfast:'Oats + flax seeds + berries + plant milk', lunch:'Black bean tacos + pico de gallo + guac', dinner:'Chickpea curry + brown rice + naan (vegan)', snack:'Handful of cashews + apple' },
      { breakfast:'Green smoothie: spinach, mango, chia, plant milk', lunch:'Hummus veggie wrap + side fruit', dinner:'Stuffed bell peppers with lentils & tomatoes', snack:'Roasted chickpeas' },
      { breakfast:'Avocado + tomato toast on sourdough', lunch:'Minestrone soup + whole-grain roll', dinner:'Tempeh stir-fry + edamame + noodles', snack:'Medjool dates + walnut halves' },
      { breakfast:'Granola with plant yogurt + kiwi', lunch:'Vegan sushi bowl + miso soup', dinner:'Pasta arrabbiata + nutritional yeast', snack:'Rice crackers + guacamole' },
      { breakfast:'Tofu scramble + sautéed mushrooms + toast', lunch:'Poke bowl with seasoned tofu', dinner:'Red lentil soup + pita bread + olives', snack:'Mixed berry smoothie' },
      { breakfast:'Banana oat pancakes + maple syrup', lunch:'Roasted veggie & quinoa salad', dinner:'Vegan shepherd\'s pie with sweet potato topping', snack:'Plantain chips + salsa' },
    ],
    keto: [
      { breakfast:'3 eggs scrambled in butter + bacon strips + avocado', lunch:'Grilled chicken Caesar salad (no croutons)', dinner:'Ribeye steak + buttered asparagus + side salad', snack:'Brie cheese + celery sticks' },
      { breakfast:'Keto pancakes (almond flour) + cream cheese', lunch:'Tuna salad in lettuce cups', dinner:'Salmon + garlic butter + sautéed spinach', snack:'Pork rinds + guacamole' },
      { breakfast:'Smoked salmon + cream cheese + cucumber', lunch:'BLT salad with bacon, cherry tomatoes, avocado', dinner:'Ground beef taco bowl (no rice, no beans)', snack:'Hard-boiled eggs + mayo' },
      { breakfast:'Full-fat Greek yogurt + walnuts + MCT oil', lunch:'Zucchini noodles with pesto + grilled chicken', dinner:'Pork chops + roasted cauliflower', snack:'Macadamia nuts' },
      { breakfast:'Bulletproof coffee + 3-egg omelette with cheese', lunch:'Chicken wings (dry rub) + celery + ranch', dinner:'Lamb chops + roasted broccoli + feta', snack:'String cheese + olives' },
      { breakfast:'Coconut flour waffles + butter + berries (small)', lunch:'Salmon avocado bowl', dinner:'Beef short ribs + garlic mashed cauliflower', snack:'Pecans + dark chocolate (85%+)' },
      { breakfast:'Egg muffins with veggies + sausage', lunch:'Antipasto plate: salami, cheese, olives, pepperoncini', dinner:'Shrimp scampi + zucchini noodles', snack:'Fat bomb: coconut oil + cocoa + almond butter' },
    ],
    highprotein: [
      { breakfast:'5-egg white omelette + 1 whole egg + chicken', lunch:'6 oz grilled chicken breast + brown rice + broccoli', dinner:'6 oz salmon + lentils + roasted Brussels sprouts', snack:'Protein shake + banana' },
      { breakfast:'Cottage cheese bowl + granola + berries', lunch:'Turkey burger (lettuce bun) + sweet potato', dinner:'Lean beef stir-fry + quinoa + edamame', snack:'Greek yogurt + whey protein stirred in' },
      { breakfast:'Protein pancakes with cottage cheese + blueberries', lunch:'Tuna salad (Greek yogurt base) on whole-grain', dinner:'Grilled shrimp + cauliflower rice + spinach', snack:'Hard-boiled eggs + cottage cheese' },
      { breakfast:'Overnight oats + protein powder + chia', lunch:'Chicken rice bowl with black beans & salsa', dinner:'Turkey meatloaf + mashed sweet potato', snack:'Protein shake + almond butter' },
      { breakfast:'Smoked salmon + eggs + avocado', lunch:'Bison burger + side salad', dinner:'Pork tenderloin + roasted asparagus + rice', snack:'Edamame + string cheese' },
      { breakfast:'Egg white French toast + Canadian bacon', lunch:'Chicken stir-fry + egg noodles', dinner:'White fish + tomato sauce + steamed veggies', snack:'Protein muffin + Greek yogurt' },
      { breakfast:'Full breakfast: eggs + lean sausage + oats + fruit', lunch:'High-protein pasta + turkey Bolognese', dinner:'Grilled chicken + whole-grain pasta + pesto', snack:'Casein protein shake + almond milk' },
    ],
    glutenfree: [
      { breakfast:'GF oats + berries + almond milk + chia seeds', lunch:'Rice noodle salad with grilled chicken', dinner:'Baked salmon + quinoa + roasted vegetables', snack:'Apple + almond butter' },
      { breakfast:'Eggs + hash browns + sautéed veggies', lunch:'Chicken & rice soup (homemade)', dinner:'GF pasta + beef Bolognese', snack:'Rice cakes + hummus' },
      { breakfast:'Smoothie: banana, spinach, protein, almond milk', lunch:'Corn tortilla tacos + grilled fish', dinner:'Stuffed portobello mushrooms + side salad', snack:'Popcorn (plain) + mixed nuts' },
      { breakfast:'GF granola + coconut yogurt + kiwi', lunch:'Quinoa bowl with chickpeas + feta', dinner:'Lamb kebabs + Greek salad + tzatziki', snack:'GF crackers + cheese' },
      { breakfast:'Banana pancakes (2 eggs + 1 banana)', lunch:'Tuna lettuce wraps + avocado', dinner:'Grilled chicken + risotto + asparagus', snack:'Dates + walnuts' },
      { breakfast:'Chia pudding + mango + coconut flakes', lunch:'Buddha bowl with rice + roasted veggies', dinner:'GF pizza (cauliflower crust) + salad', snack:'Fruit salad + GF oat cookie' },
      { breakfast:'Sweet potato hash + eggs + spinach', lunch:'Rice paper rolls + peanut dipping sauce', dinner:'Grilled steak + baked potato + green beans', snack:'Sorbet + berries' },
    ],
  };

  const mealIcons = {
    breakfast: { icon: '🌅', label: 'Breakfast' },
    lunch:     { icon: '☀️', label: 'Lunch' },
    dinner:    { icon: '🌙', label: 'Dinner' },
    snack:     { icon: '🍎', label: 'Snack' },
  };

  return { plans, days, dayAbbr, mealIcons };
})();


/* ─────────────────────────────────────────────────────────────────
   10. WORKOUT PLAN GENERATOR
   Generates a balanced 7-day split based on activity level.
───────────────────────────────────────────────────────────────── */
const WorkoutPlanner = (() => {

  const splits = {
    sedentary: [
      { type:'cardio',   icon:'🚶', label:'Walk',        detail:'30 min brisk walk' },
      { type:'strength', icon:'💪', label:'Upper Body',  detail:'Light dumbbell circuit 3×10' },
      { type:'cardio',   icon:'🚴', label:'Cycling',     detail:'30 min low-intensity bike' },
      { type:'recovery', icon:'🧘', label:'Yoga',        detail:'20 min beginner yoga' },
      { type:'strength', icon:'🏋️', label:'Lower Body',  detail:'Squats, lunges 3×12' },
      { type:'cardio',   icon:'🏊', label:'Swim/Aqua',   detail:'20 min easy laps' },
      { type:'rest',     icon:'😴', label:'Full Rest',   detail:'Sleep + light stretching' },
    ],
    light: [
      { type:'cardio',   icon:'🏃', label:'Jog',         detail:'30 min light jog' },
      { type:'strength', icon:'💪', label:'Push Day',    detail:'Chest, shoulders, triceps' },
      { type:'cardio',   icon:'🚴', label:'Cycling',     detail:'40 min moderate bike' },
      { type:'strength', icon:'🏋️', label:'Pull Day',    detail:'Back & biceps 4×10' },
      { type:'recovery', icon:'🧘', label:'Stretch',     detail:'Full-body mobility 30 min' },
      { type:'strength', icon:'🦵', label:'Leg Day',     detail:'Squats, DL, lunges 4×10' },
      { type:'rest',     icon:'😴', label:'Full Rest',   detail:'Active recovery walk' },
    ],
    moderate: [
      { type:'strength', icon:'🏋️', label:'Chest/Tri',  detail:'Bench, dips, push-ups 4×12' },
      { type:'cardio',   icon:'🏃', label:'HIIT Run',    detail:'25 min HIIT intervals' },
      { type:'strength', icon:'💪', label:'Back/Bi',     detail:'Rows, pull-ups, curls 4×10' },
      { type:'cardio',   icon:'🚴', label:'Cycling',     detail:'45 min moderate bike' },
      { type:'strength', icon:'🦵', label:'Leg/Glute',   detail:'Squats, RDL, hip thrust 4×12' },
      { type:'recovery', icon:'🧘', label:'Active Rest', detail:'Yoga + foam rolling 40 min' },
      { type:'cardio',   icon:'🏊', label:'Swim',        detail:'30 min continuous laps' },
    ],
    very: [
      { type:'strength', icon:'🏋️', label:'Heavy Push', detail:'Bench, OHP, skull-crushers 5×5' },
      { type:'cardio',   icon:'🏃', label:'Tempo Run',   detail:'5K at 80% max HR' },
      { type:'strength', icon:'💪', label:'Heavy Pull',  detail:'Deadlift, weighted pull-ups 5×5' },
      { type:'strength', icon:'🦵', label:'Leg Power',   detail:'Back squat, leg press 5×5' },
      { type:'cardio',   icon:'🚴', label:'HIIT Bike',   detail:'30 min Tabata intervals' },
      { type:'strength', icon:'🔥', label:'Full Body',   detail:'Olympic lifts + conditioning' },
      { type:'recovery', icon:'🧘', label:'Deep Recovery',detail:'Ice bath + yoga + massage' },
    ],
  };

  return { splits };
})();


/* ─────────────────────────────────────────────────────────────────
   11. SLEEP & LIFESTYLE TIPS
───────────────────────────────────────────────────────────────── */
const SleepAdvisor = (() => {

  const tips = [
    { icon:'🌙', title:'7–9 Hours of Sleep', desc:'Optimal sleep duration reduces cortisol (fat-storing hormone) and boosts leptin (satiety hormone). Poor sleep disrupts hunger cues.' },
    { icon:'📵', title:'Screen-Free Bedtime', desc:'Avoid blue light from screens 1 hour before bed. Use Night Mode after sunset. Melatonin production improves by up to 55%.' },
    { icon:'🌡️', title:'Cool Room (16–19°C)', desc:'Cooler temperatures activate brown adipose tissue which burns calories. Set AC to 65–67°F for optimal metabolic sleep.' },
    { icon:'⏰', title:'Consistent Sleep Schedule', desc:'Regulate your circadian rhythm by waking at the same time daily — even weekends. This maximises deep (REM) recovery phases.' },
    { icon:'🧘', title:'Pre-Sleep Routine', desc:'10-minute stretching or meditation before bed reduces cortisol significantly. Try box breathing: inhale 4s, hold 4s, exhale 4s.' },
    { icon:'☕', title:'Caffeine Cutoff at 2 PM', desc:'Caffeine\'s half-life is ~6 hours. An afternoon coffee can still be disrupting sleep at midnight. Switch to herbal tea post-lunch.' },
    { icon:'🥃', title:'Hydrate Strategically', desc:'Drink most of your water before 7 PM to minimize nighttime bathroom disruptions. Keep a glass of water on your nightstand.' },
  ];

  return { tips };
})();


/* ─────────────────────────────────────────────────────────────────
   12. HYDRATION CALCULATOR
   General recommendation: 35 ml per kg of body weight per day
   Adjusted for activity level
───────────────────────────────────────────────────────────────── */
function calcHydration(weightKg, activity) {
  const base = weightKg * 35; // ml
  const bonus = { sedentary: 0, light: 300, moderate: 500, very: 800 };
  const totalMl = base + (bonus[activity] || 0);
  const liters = (totalMl / 1000).toFixed(1);
  const cups   = Math.round(totalMl / 237); // 1 US cup ≈ 237 ml
  return { liters, cups };
}


/* ─────────────────────────────────────────────────────────────────
   13. DONUT CHART ANIMATOR
   Draws three SVG circle segments for protein, carbs, fats.
   Uses stroke-dasharray / stroke-dashoffset technique.

   Circumference of r=75 circle = 2π × 75 ≈ 471.24
───────────────────────────────────────────────────────────────── */
function animateDonut(proteinPct, carbPct, fatPct) {
  const CIRC = 2 * Math.PI * 75; // ≈ 471.24

  const proteinDash = (proteinPct / 100) * CIRC;
  const carbDash    = (carbPct    / 100) * CIRC;
  const fatDash     = (fatPct     / 100) * CIRC;

  const donutProtein = document.getElementById('donutProtein');
  const donutCarb    = document.getElementById('donutCarb');
  const donutFat     = document.getElementById('donutFat');

  if (!donutProtein) return;

  /* Each segment starts where the previous one ended.
     Protein starts at top (0°), carb follows, fat follows.

     BUG FIX: stroke-dashoffset must be a positive number when used with
     CSS rotate(-90deg). Passing a negative string "-NaN" or a negative
     number caused SVG to ignore the attribute in strict parsers.
     We now negate the offset correctly as a numeric value. */
  const proteinOffset = 0;
  const carbOffset    = proteinDash;
  const fatOffset     = proteinDash + carbDash;

  function setSegment(el, dash, offset) {
    // stroke-dasharray: [visible dash] [gap to fill rest of circle]
    el.setAttribute('stroke-dasharray',  `${dash} ${CIRC - dash}`);
    // stroke-dashoffset: negative value rotates the start of the dash forward
    el.setAttribute('stroke-dashoffset', String(-offset));
  }

  // Use setTimeout so the CSS transition animates from 0 → final value
  setTimeout(() => {
    setSegment(donutProtein, proteinDash, proteinOffset);
    setSegment(donutCarb,    carbDash,    carbOffset);
    setSegment(donutFat,     fatDash,     fatOffset);
  }, 50);
}


/* ─────────────────────────────────────────────────────────────────
   14. LOADING SEQUENCE
   Shows animated steps before rendering dashboard
───────────────────────────────────────────────────────────────── */
function runLoadingSequence(callback) {
  const overlay     = document.getElementById('loadingOverlay');
  const stepText    = document.getElementById('loadingStepText');
  const barFill     = document.getElementById('loadingBarFill');

  const steps = [
    { text: '🧬 Calculating BMR with Mifflin-St Jeor...', pct: 15 },
    { text: '⚡ Computing TDEE with activity multiplier...', pct: 30 },
    { text: '🎯 Setting calorie deficit targets...', pct: 45 },
    { text: '🥩 Calibrating macronutrient split...', pct: 60 },
    { text: '🍽️ Generating 7-day meal outline...', pct: 75 },
    { text: '🏋️ Building your workout split...', pct: 88 },
    { text: '💧 Finalizing hydration & recovery plan...', pct: 96 },
    { text: '✅ Your blueprint is ready!', pct: 100 },
  ];

  overlay.classList.remove('hidden');

  let i = 0;
  function nextStep() {
    if (i >= steps.length) {
      setTimeout(() => {
        overlay.classList.add('hidden');
        callback();
      }, 400);
      return;
    }
    const s = steps[i++];
    if (stepText) stepText.textContent = s.text;
    if (barFill)  barFill.style.width  = s.pct + '%';
    setTimeout(nextStep, 340 + Math.random() * 120);
  }

  nextStep();
}


/* ─────────────────────────────────────────────────────────────────
   15. DASHBOARD RENDERER
   Collects form data, runs calculations, populates dashboard
───────────────────────────────────────────────────────────────── */
const Dashboard = (() => {

  /** Collect + normalize all form inputs */
  function gatherData() {
    const heightUnit = document.getElementById('heightUnitCm')?.classList.contains('active') ? 'cm' : 'ft';
    const weightUnit = document.getElementById('weightUnitKg')?.classList.contains('active')  ? 'kg' : 'lbs';

    let heightCm, currentKg, goalKg;

    // Height → cm
    if (heightUnit === 'cm') {
      heightCm = +document.getElementById('heightCm').value;
    } else {
      const ft = +document.getElementById('heightFt').value;
      const inches = +document.getElementById('heightIn').value || 0;
      heightCm = Calculator.ftToCm(ft, inches);
    }

    // Weight → kg
    const currentRaw = +document.getElementById('currentWeight').value;
    const goalRaw    = +document.getElementById('goalWeight').value;
    if (weightUnit === 'lbs') {
      currentKg = Calculator.lbsToKg(currentRaw);
      goalKg    = Calculator.lbsToKg(goalRaw);
    } else {
      currentKg = currentRaw;
      goalKg    = goalRaw;
    }

    return {
      age:      +document.getElementById('age').value,
      gender:   document.querySelector('input[name="gender"]:checked').value,
      heightCm,
      currentKg,
      goalKg,
      currentRaw,
      goalRaw,
      weightUnit,
      activity: document.querySelector('input[name="activity"]:checked').value,
      diet:     document.querySelector('input[name="diet"]:checked').value,
      pace:     document.querySelector('input[name="pace"]:checked').value,
    };
  }

  /** Utility: format number with commas */
  function fmt(n) { return Math.round(n).toLocaleString(); }

  /** Date helper: add weeks to today */
  function addWeeks(date, weeks) {
    const d = new Date(date);
    d.setDate(d.getDate() + weeks * 7);
    return d.toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' });
  }

  /** Render a day's meals into #mealPlanContent */
  function renderMealDay(dayIndex, diet) {
    const plan = MealPlans.plans[diet] || MealPlans.plans.standard;
    const day  = plan[dayIndex];
    const content = document.getElementById('mealPlanContent');
    if (!content || !day) return;

    content.innerHTML = ['breakfast','lunch','dinner','snack'].map(slot => {
      const { icon, label } = MealPlans.mealIcons[slot];
      return `
        <div class="meal-slot">
          <div class="meal-slot-header">
            <span class="meal-slot-icon">${icon}</span>
            <span class="meal-slot-type">${label}</span>
          </div>
          <div class="meal-slot-name">${day[slot]}</div>
        </div>`;
    }).join('');
  }

  /** Render the full workout grid */
  function renderWorkout(activity) {
    const grid = document.getElementById('workoutGrid');
    if (!grid) return;
    const split = WorkoutPlanner.splits[activity] || WorkoutPlanner.splits.sedentary;
    const abbrs = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];

    grid.innerHTML = split.map((w, i) => `
      <div class="workout-day ${w.type}">
        <div class="workout-day-abbr">${abbrs[i]}</div>
        <div class="workout-day-icon">${w.icon}</div>
        <div class="workout-day-type">${w.label}</div>
        <div class="workout-day-detail">${w.detail}</div>
      </div>`).join('');
  }

  /** Render sleep tips */
  function renderSleepTips() {
    const container = document.getElementById('sleepTips');
    if (!container) return;
    container.innerHTML = SleepAdvisor.tips.map(t => `
      <div class="sleep-tip" role="listitem">
        <span class="sleep-tip-icon">${t.icon}</span>
        <div class="sleep-tip-content">
          <div class="sleep-tip-title">${t.title}</div>
          <div class="sleep-tip-desc">${t.desc}</div>
        </div>
      </div>`).join('');
  }

  /** Animate number counter effect */
  function animateNumber(el, target, duration = 800, decimals = 0) {
    if (!el) return;
    const start = 0;
    const startTime = performance.now();
    function update(currentTime) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      const value = start + (target - start) * ease;
      el.textContent = decimals > 0 ? value.toFixed(decimals) : fmt(value);
      if (progress < 1) requestAnimationFrame(update);
    }
    requestAnimationFrame(update);
  }

  /** Main render function */
  function render() {
    const d = gatherData();

    /* ── Calculations ── */
    const bmr    = Math.round(Calculator.calcBMR(d.currentKg, d.heightCm, d.age, d.gender));
    const tdee   = Math.round(Calculator.calcTDEE(bmr, d.activity));
    const deficit = Calculator.deficitForPace(d.pace);
    const target  = Calculator.calcTargetCalories(tdee, deficit);
    const weeks   = Calculator.calcWeeks(d.currentKg, d.goalKg, d.pace);
    const macros  = MacroCalculator.calc(target, d.diet);
    const hydration = calcHydration(d.currentKg, d.activity);
    const lossKg  = d.currentKg - d.goalKg;
    const goalDate = addWeeks(new Date(), weeks);

    /* ── Fill stat cards ── */
    const bmrEl    = document.getElementById('bmrValue');
    const tdeeEl   = document.getElementById('tdeeValue');
    const targetEl = document.getElementById('targetCalValue');
    const wksEl    = document.getElementById('timelineValue');

    animateNumber(bmrEl, bmr, 900);
    animateNumber(tdeeEl, tdee, 1000);
    animateNumber(targetEl, target, 1100);
    setTimeout(() => { if (wksEl) wksEl.textContent = weeks; }, 600);

    /* ── Macro bars ── */
    setTimeout(() => {
      const setBar = (barId, pctId, gramsId, grams, pct) => {
        const bar   = document.getElementById(barId);
        const pctEl = document.getElementById(pctId);
        const gEl   = document.getElementById(gramsId);
        if (bar)   bar.style.width = pct + '%';
        if (pctEl) pctEl.textContent = pct + '%';
        if (gEl)   gEl.textContent   = grams + 'g';
      };
      setBar('proteinBar', 'proteinPct', 'proteinGrams', macros.proteinG, macros.proteinPct);
      setBar('carbsBar',   'carbsPct',   'carbsGrams',   macros.carbG,    macros.carbPct);
      setBar('fatsBar',    'fatsPct',    'fatsGrams',    macros.fatG,     macros.fatPct);

      // Legend
      const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
      setText('legendProtein', macros.proteinG + 'g');
      setText('legendCarbs',   macros.carbG    + 'g');
      setText('legendFats',    macros.fatG     + 'g');

      // Donut center
      const cEl = document.getElementById('donutCenterCal');
      if (cEl) cEl.textContent = fmt(target);

      // Animate donut
      animateDonut(macros.proteinPct, macros.carbPct, macros.fatPct);
    }, 400);

    /* ── Weight journey ── */
    const unitLabel = d.weightUnit === 'kg' ? 'kg' : 'lbs';
    const setT = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    setT('journeyStart', d.currentRaw + ' ' + unitLabel);
    setT('journeyGoal',  d.goalRaw    + ' ' + unitLabel);
    // BUG FIX: display weight loss in the user's chosen unit, not always kg
    const lossDisplay = d.weightUnit === 'lbs'
      ? (d.currentRaw - d.goalRaw).toFixed(1) + ' lbs'
      : lossKg.toFixed(1) + ' kg';
    setT('totalLoss',    lossDisplay);
    setT('dailyDeficit', deficit + ' kcal');
    setT('reachGoalDate', goalDate);

    /* ── Subtitle ── */
    const sub = document.getElementById('dashSubtitle');
    if (sub) sub.textContent = `${d.diet.charAt(0).toUpperCase() + d.diet.slice(1)} diet · ${d.pace} pace · ${d.activity.replace('_', ' ')} activity`;

    /* ── Hydration ── */
    setT('hydrationAmount', hydration.liters + ' L / day');
    const cupsContainer = document.getElementById('waterCups');
    if (cupsContainer) {
      cupsContainer.innerHTML = Array.from({ length: Math.min(hydration.cups, 12) }, (_, i) =>
        `<span class="water-cup filled" style="animation-delay:${i * 0.08}s">🥤</span>`
      ).join('');
    }

    /* ── Diet badge ── */
    const dietBadgeNames = {
      standard:'Standard', vegetarian:'Vegetarian', vegan:'Vegan',
      keto:'Keto', highprotein:'High-Protein', glutenfree:'Gluten-Free'
    };
    setT('mealPlanDietBadge', dietBadgeNames[d.diet] || 'Standard');

    /* ── Meal plan ── */
    renderMealDay(0, d.diet);
    setupDayTabs(d.diet);

    /* ── Workout & Sleep ── */
    renderWorkout(d.activity);
    renderSleepTips();

    /* ── Macro bar aria updates ── */
    document.querySelectorAll('.bar-track').forEach(track => {
      const fill = track.querySelector('.bar-fill');
      if (fill) track.setAttribute('aria-valuenow', parseInt(fill.style.width));
    });
  }

  /** Wire day tab buttons — with duplicate-listener guard.
   *
   * BUG FIX: Every call to render() re-invoked setupDayTabs(), which
   * called addEventListener() on each tab again. After one Recalculate,
   * clicking a tab fired the handler twice (once for each diet stored in
   * the two closures). We prevent this by cloning the tab node to strip
   * all existing listeners before adding the new one. */
  function setupDayTabs(diet) {
    const tabBar = document.querySelector('.days-tab-bar');
    if (!tabBar) return;

    // Clone each tab to remove any previously-bound listeners
    const oldTabs = Array.from(tabBar.querySelectorAll('.day-tab'));
    oldTabs.forEach(tab => {
      const fresh = tab.cloneNode(true);
      tab.replaceWith(fresh);
    });

    // Now wire the fresh tabs
    const tabs = Array.from(tabBar.querySelectorAll('.day-tab'));
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        tabs.forEach(t => { t.classList.remove('active'); t.setAttribute('aria-selected', 'false'); });
        tab.classList.add('active');
        tab.setAttribute('aria-selected', 'true');
        renderMealDay(+tab.dataset.day, diet);
      });
    });
  }

  return { render };
})();


/* ─────────────────────────────────────────────────────────────────
   16. NAVIGATION: ASSESSMENT ↔ DASHBOARD
───────────────────────────────────────────────────────────────── */
function showSection(id) {
  document.querySelectorAll('.section-panel').forEach(s => s.classList.add('hidden'));
  document.getElementById(id)?.classList.remove('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function activateNav(id) {
  document.querySelectorAll('.nav-pill').forEach(p => p.classList.remove('active'));
  document.getElementById(id)?.classList.add('active');
}

// Recalculate button → go back to assessment
document.getElementById('recalculateBtn')?.addEventListener('click', () => {
  showSection('assessmentSection');
  activateNav('navAssessment');
  StepController.goTo(1);
  document.getElementById('navDashboard').disabled = true;
  document.getElementById('printBtn').style.display = 'none';
});

// Nav pills
document.getElementById('navAssessment')?.addEventListener('click', () => {
  showSection('assessmentSection');
  activateNav('navAssessment');
});
document.getElementById('navDashboard')?.addEventListener('click', () => {
  showSection('dashboardSection');
  activateNav('navDashboard');
});

// Print
document.getElementById('printBtn')?.addEventListener('click', () => {
  window.print();
});


/* ─────────────────────────────────────────────────────────────────
   17. FORM SUBMISSION — THE MAIN EVENT
───────────────────────────────────────────────────────────────── */
document.getElementById('assessmentForm')?.addEventListener('submit', function (e) {
  e.preventDefault();

  // Final validation for step 4
  if (!Validator.validateStep4()) return;

  // Run loading animation, then render dashboard
  runLoadingSequence(() => {
    Dashboard.render();

    // Switch to dashboard
    showSection('dashboardSection');
    activateNav('navDashboard');

    // Enable dashboard nav + print
    const navDash = document.getElementById('navDashboard');
    if (navDash) navDash.disabled = false;
    const printBtn = document.getElementById('printBtn');
    if (printBtn) printBtn.style.display = 'flex';

    // Success toast
    showToast('Your personalized plan is ready! 🎉', 'success');
  });
});


/* ─────────────────────────────────────────────────────────────────
   18. KEYBOARD ACCESSIBILITY
   Allow Enter key to advance form steps
───────────────────────────────────────────────────────────────── */
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && document.activeElement?.tagName === 'INPUT') {
    const currentStep = StepController.get();
    if (currentStep < 4) {
      e.preventDefault();
      const nextBtns = ['step1Next','step2Next','step3Next'];
      document.getElementById(nextBtns[currentStep - 1])?.click();
    }
  }
});


/* ─────────────────────────────────────────────────────────────────
   19. INIT — Apply stored theme on load
───────────────────────────────────────────────────────────────── */
(function onDOMReady() {
  // Ensure assessment section is visible first
  document.getElementById('dashboardSection')?.classList.add('hidden');
  document.getElementById('assessmentSection')?.classList.remove('hidden');

  /* BUG FIX: Wire StepController nav buttons HERE, after Validator has
     been defined. Doing this inside StepController's own IIFE caused a
     ReferenceError because StepController executed first in source order. */
  StepController.wireNavButtons();

  console.log('%cVitalEdge Dashboard v1.0 — Digital Fest 2026 🚀', 'color:#00f5d4; font-size:14px; font-weight:bold;');
})();
