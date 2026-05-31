class FitnessTracker {
    constructor() {
        this.storageKey = 'fitnessTrackerData';
        this.themeKey = 'fitnessTrackerTheme';
        this.today = this.getTodayDate();
        this.data = this.loadData();
        this.initTheme();
        this.init();
    }

    getTodayDate(date = new Date()) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    getDefaultData() {
        return {
            date: this.today,
            steps: 0,
            water: 0,
            calories: 0,
            caloriesGoal: 2000,
            currentStreak: 0,
            bestStreak: 0,
            lastGoalCompletedDate: null
        };
    }

    getSafeNumber(value, fallback = 0) {
        const number = Number(value);
        return Number.isFinite(number) ? number : fallback;
    }

    sanitizeData(data) {
        const defaults = this.getDefaultData();
        const sanitized = {
            ...defaults,
            ...data,
            steps: Math.max(0, Math.round(this.getSafeNumber(data.steps))),
            water: Math.max(0, Math.min(2000, Math.round(this.getSafeNumber(data.water)))),
            calories: Math.max(0, Math.round(this.getSafeNumber(data.calories))),
            caloriesGoal: Math.max(100, Math.round(this.getSafeNumber(data.caloriesGoal, defaults.caloriesGoal))),
            currentStreak: Math.max(0, Math.round(this.getSafeNumber(data.currentStreak))),
            bestStreak: Math.max(0, Math.round(this.getSafeNumber(data.bestStreak))),
            lastGoalCompletedDate: data.lastGoalCompletedDate || null
        };

        sanitized.bestStreak = Math.max(sanitized.bestStreak, sanitized.currentStreak);
        return sanitized;
    }

    loadData() {
        const stored = localStorage.getItem(this.storageKey);
        const defaultData = this.getDefaultData();

        if (!stored) {
            return defaultData;
        }

        try {
            const parsed = this.sanitizeData(JSON.parse(stored));

            if (parsed.date !== this.today) {
                const rolledData = this.rollDataToToday(parsed);
                localStorage.setItem(this.storageKey, JSON.stringify(rolledData));
                return rolledData;
            }

            return parsed;
        } catch (error) {
            localStorage.setItem(this.storageKey, JSON.stringify(defaultData));
            return defaultData;
        }
    }

    rollDataToToday(oldData) {
        const defaultData = this.getDefaultData();
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = this.getTodayDate(yesterday);
        const goalsMet = this.wereGoalsMet(oldData);
        let currentStreak = oldData.currentStreak;
        let bestStreak = oldData.bestStreak;
        let lastGoalCompletedDate = oldData.lastGoalCompletedDate;

        if (goalsMet && oldData.date === yesterdayStr) {
            currentStreak = oldData.lastGoalCompletedDate === oldData.date ? oldData.currentStreak : oldData.currentStreak + 1;
            lastGoalCompletedDate = oldData.date;
        } else if (oldData.lastGoalCompletedDate !== yesterdayStr) {
            currentStreak = 0;
        }

        bestStreak = Math.max(bestStreak, currentStreak);

        return {
            ...defaultData,
            caloriesGoal: oldData.caloriesGoal,
            currentStreak,
            bestStreak,
            lastGoalCompletedDate
        };
    }

    saveData() {
        localStorage.setItem(this.storageKey, JSON.stringify(this.data));
    }

    saveAndRender() {
        this.updateGoalCompletion();
        this.saveData();
        this.render();
    }

    updateSteps(value) {
        this.data.steps = Math.max(0, Math.round(this.getSafeNumber(value)));
        this.saveAndRender();
    }

    updateWater(ml) {
        const nextWater = this.data.water + this.getSafeNumber(ml);
        this.setWater(nextWater);
    }

    setWater(ml) {
        this.data.water = Math.max(0, Math.min(2000, Math.round(this.getSafeNumber(ml))));
        this.saveAndRender();
    }

    addCalories(cal) {
        this.data.calories = Math.max(0, this.data.calories + Math.round(this.getSafeNumber(cal)));
        this.saveAndRender();
    }

    setCaloriesGoal(goal) {
        this.data.caloriesGoal = Math.max(100, Math.round(this.getSafeNumber(goal, 2000)));
        this.saveAndRender();
    }

    resetDaily() {
        if (confirm('Reset today\'s data? This cannot be undone.')) {
            this.data.steps = 0;
            this.data.water = 0;
            this.data.calories = 0;
            this.data.currentStreak = 0;
            this.data.lastGoalCompletedDate = null;
            this.saveData();
            this.render();
        }
    }

    getStepsProgress() {
        return Math.min(100, (this.data.steps / 10000) * 100);
    }

    getWaterProgress() {
        return Math.min(100, (this.data.water / 2000) * 100);
    }

    getCaloriesProgress() {
        return Math.min(100, (this.data.calories / this.data.caloriesGoal) * 100);
    }

    wereGoalsMet(data) {
        return data.steps >= 10000 && data.water >= 2000 && data.calories >= data.caloriesGoal;
    }

    checkAllGoalsMet() {
        return this.wereGoalsMet(this.data);
    }

    updateGoalCompletion() {
        if (!this.checkAllGoalsMet() || this.data.lastGoalCompletedDate === this.today) {
            return;
        }

        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = this.getTodayDate(yesterday);

        this.data.currentStreak = this.data.lastGoalCompletedDate === yesterdayStr ? this.data.currentStreak + 1 : 1;
        this.data.bestStreak = Math.max(this.data.bestStreak, this.data.currentStreak);
        this.data.lastGoalCompletedDate = this.today;
    }

    render() {
        this.renderDate();
        this.renderSteps();
        this.renderWater();
        this.renderCalories();
        this.renderStreaks();
        this.renderGoalStatus();
        this.renderSummary();
    }

    renderDate() {
        const dateEl = document.getElementById('currentDate');
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        dateEl.textContent = new Date(`${this.today}T00:00:00`).toLocaleDateString('en-US', options);
    }

    renderSteps() {
        const stepsValue = document.getElementById('stepsValue');
        const stepsPercent = document.getElementById('stepsPercent');
        const stepsInput = document.getElementById('stepsInput');
        const progressCircle = document.getElementById('stepsProgressCircle');
        const progress = this.getStepsProgress();

        this.animateNumber(stepsValue, this.data.steps, 300);
        stepsPercent.textContent = `${progress.toFixed(0)}%`;
        stepsInput.value = this.data.steps;

        const circumference = 282.7;
        progressCircle.style.strokeDashoffset = circumference - (progress / 100) * circumference;
    }

    renderWater() {
        const glassesContainer = document.getElementById('glassesContainer');
        const waterMl = document.getElementById('waterMl');

        const waterProgressFill = document.getElementById('waterProgressFill');
        const glassCount = 8;
        const glassVolume = 250;

        glassesContainer.innerHTML = '';

        for (let i = 0; i < glassCount; i++) {
            const glass = document.createElement('button');
            const glassAmount = (i + 1) * glassVolume;
            glass.className = 'glass';
            glass.type = 'button';
            glass.setAttribute('aria-label', `Set water intake to ${glassAmount} ml`);
            glass.setAttribute('aria-pressed', String(this.data.water >= glassAmount));
            glass.innerHTML = `
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                    <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.32 0z" fill="currentColor"></path>
                </svg>
            `;

            if (this.data.water >= glassAmount) {
                glass.classList.add('filled');
            }

            glass.addEventListener('click', () => this.setWater(glassAmount));
            glassesContainer.appendChild(glass);
        }

        waterProgressFill.style.width = `${this.getWaterProgress()}%`;
        this.animateNumber(waterMl, this.data.water, 300);
    }

    renderCalories() {
        const caloriesBar = document.getElementById('caloriesBar');
        const caloriesConsumed = document.getElementById('caloriesConsumed');
        const caloriesGoal = document.getElementById('caloriesGoal');
        const goalInput = document.getElementById('goalInput');

        caloriesBar.style.width = `${this.getCaloriesProgress()}%`;
        this.animateNumber(caloriesConsumed, this.data.calories, 300);
        caloriesGoal.textContent = this.data.caloriesGoal;
        goalInput.value = this.data.caloriesGoal;
    }

    renderStreaks() {
        const currentStreakEl = document.getElementById('currentStreak');
        const bestStreakEl = document.getElementById('bestStreak');
        const streakMessage = document.getElementById('streakMessage');

        this.animateNumber(currentStreakEl, this.data.currentStreak, 300);
        this.animateNumber(bestStreakEl, this.data.bestStreak, 300);

        if (this.data.currentStreak === 0) {
            streakMessage.textContent = 'Start your journey today!';
        } else if (this.data.currentStreak === 1) {
            streakMessage.textContent = 'Great start! Keep going!';
        } else if (this.data.currentStreak < 5) {
            streakMessage.textContent = `Nice momentum! ${this.data.currentStreak} days strong.`;
        } else if (this.data.currentStreak < 10) {
            streakMessage.textContent = `Impressive! ${this.data.currentStreak} days of consistency.`;
        } else {
            streakMessage.textContent = `Outstanding! ${this.data.currentStreak} day legendary streak!`;
        }
    }

    renderGoalStatus() {
        const goalStatus = document.getElementById('goalStatus');
        const statusMessage = goalStatus.querySelector('.status-message');

        if (this.checkAllGoalsMet()) {
            goalStatus.classList.add('active');
            statusMessage.textContent = 'All daily goals achieved! Great work!';
        } else {
            goalStatus.classList.remove('active');
            statusMessage.textContent = '';
        }
    }

    renderSummary() {
        document.getElementById('summarySteps').textContent = this.data.steps.toLocaleString();
        document.getElementById('summaryWater').textContent = `${this.data.water}ml`;
        document.getElementById('summaryCalories').textContent = this.data.calories.toLocaleString();
    }

    animateNumber(element, target, duration = 500) {
        const current = parseInt(element.textContent, 10) || 0;
        const safeTarget = Math.round(this.getSafeNumber(target));

        if (current === safeTarget || duration <= 0) {
            element.textContent = safeTarget;
            return;
        }

        const increment = (safeTarget - current) / (duration / 16);
        let value = current;

        const interval = setInterval(() => {
            value += increment;
            if ((increment > 0 && value >= safeTarget) || (increment < 0 && value <= safeTarget)) {
                element.textContent = safeTarget;
                clearInterval(interval);
            } else {
                element.textContent = Math.round(value);
            }
        }, 16);
    }

    initTheme() {
        const savedTheme = localStorage.getItem(this.themeKey);
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        const theme = savedTheme || (prefersDark ? 'dark' : 'light');
        this.applyTheme(theme);
    }

    applyTheme(theme) {
        const isDark = theme === 'dark';
        const themeToggle = document.getElementById('themeToggle');
        document.body.classList.toggle('dark-theme', isDark);

        if (themeToggle) {
            themeToggle.setAttribute('aria-pressed', String(isDark));
            themeToggle.setAttribute('aria-label', `Switch to ${isDark ? 'light' : 'dark'} theme`);
            themeToggle.querySelector('.theme-label').textContent = isDark ? 'Light' : 'Dark';
        }
    }

    toggleTheme() {
        const nextTheme = document.body.classList.contains('dark-theme') ? 'light' : 'dark';
        localStorage.setItem(this.themeKey, nextTheme);
        this.applyTheme(nextTheme);
    }

    init() {
        document.getElementById('stepsDecrease').addEventListener('click', () => this.updateSteps(this.data.steps - 100));
        document.getElementById('stepsIncrease').addEventListener('click', () => this.updateSteps(this.data.steps + 100));
        document.getElementById('stepsInput').addEventListener('change', (e) => this.updateSteps(e.target.value));

        document.getElementById('waterQuick250').addEventListener('click', () => this.updateWater(250));
        document.getElementById('waterQuick500').addEventListener('click', () => this.updateWater(500));
        document.getElementById('waterReset').addEventListener('click', () => this.setWater(0));

        document.getElementById('addCalories').addEventListener('click', () => {
            const input = document.getElementById('caloriesInput');
            const value = this.getSafeNumber(input.value);
            if (value > 0) {
                this.addCalories(value);
                input.value = '';
            }
        });

        document.getElementById('caloriesInput').addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                document.getElementById('addCalories').click();
            }
        });


        document.getElementById('goalInput').addEventListener('change', (e) => this.setCaloriesGoal(e.target.value));
        document.getElementById('resetBtn').addEventListener('click', () => this.resetDaily());
        document.getElementById('themeToggle').addEventListener('click', () => this.toggleTheme());

        this.render();
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new FitnessTracker();
});