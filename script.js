class FitnessTracker {
    constructor() {
        this.storageKey = 'fitnessTrackerData';
        this.today = this.getTodayDate();
        this.data = this.loadData();
        this.init();
    }

    getTodayDate() {
        return new Date().toISOString().split('T')[0];
    }

    loadData() {
        const stored = localStorage.getItem(this.storageKey);
        const defaultData = {
            date: this.today,
            steps: 0,
            water: 0,
            calories: 0,
            caloriesGoal: 2000,
            currentStreak: 0,
            bestStreak: 0,
            lastGoalCompletedDate: null
        };

        if (!stored) {
            return defaultData;
        }

        const parsed = JSON.parse(stored);
        if (parsed.date !== this.today) {
            this.checkStreakUpdate(parsed);
            return {
                ...defaultData,
                date: this.today,
                currentStreak: parsed.currentStreak,
                bestStreak: parsed.bestStreak,
                lastGoalCompletedDate: parsed.lastGoalCompletedDate
            };
        }

        return parsed;
    }

    checkStreakUpdate(oldData) {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = yesterday.toISOString().split('T')[0];

        const goalsMet = oldData.steps >= 10000 && oldData.water >= 2000 && oldData.calories >= oldData.caloriesGoal;

        if (goalsMet && oldData.lastGoalCompletedDate === yesterdayStr) {
            oldData.currentStreak++;
            if (oldData.currentStreak > oldData.bestStreak) {
                oldData.bestStreak = oldData.currentStreak;
            }
            oldData.lastGoalCompletedDate = this.today;
        } else if (!goalsMet) {
            oldData.currentStreak = 0;
        } else {
            oldData.currentStreak = 1;
            oldData.lastGoalCompletedDate = this.today;
        }
    }

    saveData() {
        localStorage.setItem(this.storageKey, JSON.stringify(this.data));
    }

    updateSteps(value) {
        this.data.steps = Math.max(0, value);
        this.saveData();
        this.render();
    }

    updateWater(ml) {
        this.data.water = Math.max(0, Math.min(2000, this.data.water + ml));
        this.saveData();
        this.render();
    }

    setWater(ml) {
        this.data.water = Math.max(0, Math.min(2000, ml));
        this.saveData();
        this.render();
    }

    addCalories(cal) {
        this.data.calories += cal;
        this.saveData();
        this.render();
    }

    setCaloriesGoal(goal) {
        this.data.caloriesGoal = Math.max(100, goal);
        this.saveData();
        this.render();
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

    checkAllGoalsMet() {
        return this.data.steps >= 10000 && this.data.water >= 2000 && this.data.calories >= this.data.caloriesGoal;
    }

    render() {
        this.renderDate();
        this.renderSteps();
        this.renderWater();
        this.renderCalories();
        this.renderStreaks();
        this.renderGoalStatus();
    }

    renderDate() {
        const dateEl = document.getElementById('currentDate');
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        const date = new Date(this.today).toLocaleDateString('en-US', options);
        dateEl.textContent = date;
    }

    renderSteps() {
        const stepsValue = document.getElementById('stepsValue');
        const stepsPercent = document.getElementById('stepsPercent');
        const stepsInput = document.getElementById('stepsInput');
        const progressCircle = document.getElementById('stepsProgressCircle');

        this.animateNumber(stepsValue, this.data.steps, 300);
        stepsPercent.textContent = this.getStepsProgress().toFixed(0) + '%';
        stepsInput.value = this.data.steps;

        const circumference = 282.7;
        const offset = circumference - (this.getStepsProgress() / 100) * circumference;
        progressCircle.style.strokeDashoffset = offset;
    }

    renderWater() {
        const glassesContainer = document.getElementById('glassesContainer');
        const waterMl = document.getElementById('waterMl');

        glassesContainer.innerHTML = '';
        const glassCount = 8;
        const glassVolume = 250;

        for (let i = 0; i < glassCount; i++) {
            const glass = document.createElement('button');
            glass.className = 'glass';
            glass.type = 'button';
            glass.setAttribute('aria-label', 'Water glass ' + (i + 1));
            
            const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            svg.setAttribute('viewBox', '0 0 24 24');
            svg.setAttribute('width', '16');
            svg.setAttribute('height', '16');
            svg.setAttribute('aria-hidden', 'true');
            
            const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            path.setAttribute('d', 'M12 2.69l5.66 5.66a8 8 0 1 1-11.32 0z');
            path.setAttribute('fill', 'currentColor');
            
            svg.appendChild(path);
            glass.appendChild(svg);

            if (this.data.water >= (i + 1) * glassVolume) {
                glass.classList.add('filled');
            }

            glass.addEventListener('click', (e) => {
                e.preventDefault();
                const newWater = (i + 1) * glassVolume;
                this.setWater(newWater);
            });

            glassesContainer.appendChild(glass);
        }

        this.animateNumber(waterMl, this.data.water, 300);
    }

    renderCalories() {
        const caloriesBar = document.getElementById('caloriesBar');
        const caloriesConsumed = document.getElementById('caloriesConsumed');
        const caloriesGoal = document.getElementById('caloriesGoal');

        const progress = this.getCaloriesProgress();
        caloriesBar.style.width = progress + '%';

        this.animateNumber(caloriesConsumed, this.data.calories, 300);
        caloriesGoal.textContent = this.data.caloriesGoal;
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
            streakMessage.textContent = 'Nice momentum! ' + this.data.currentStreak + ' days strong.';
        } else if (this.data.currentStreak < 10) {
            streakMessage.textContent = 'Impressive! ' + this.data.currentStreak + ' days of consistency.';
        } else {
            streakMessage.textContent = 'Outstanding! ' + this.data.currentStreak + ' day legendary streak!';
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
        }
    }

    animateNumber(element, target, duration = 500) {
        const current = parseInt(element.textContent) || 0;
        const increment = (target - current) / (duration / 16);
        let value = current;

        const interval = setInterval(() => {
            value += increment;
            if ((increment > 0 && value >= target) || (increment < 0 && value <= target)) {
                element.textContent = target;
                clearInterval(interval);
            } else {
                element.textContent = Math.round(value);
            }
        }, 16);
    }

    init() {
        document.getElementById('stepsDecrease').addEventListener('click', () => this.updateSteps(this.data.steps - 100));
        document.getElementById('stepsIncrease').addEventListener('click', () => this.updateSteps(this.data.steps + 100));
        document.getElementById('stepsInput').addEventListener('change', (e) => this.updateSteps(parseInt(e.target.value) || 0));

        document.getElementById('waterQuick250').addEventListener('click', () => this.updateWater(250));
        document.getElementById('waterQuick500').addEventListener('click', () => this.updateWater(500));
        document.getElementById('waterReset').addEventListener('click', () => this.setWater(0));

        document.getElementById('addCalories').addEventListener('click', () => {
            const input = document.getElementById('caloriesInput');
            const value = parseInt(input.value) || 0;
            if (value > 0) {
                this.addCalories(value);
                input.value = '';
            }
        });

        document.getElementById('caloriesInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                document.getElementById('addCalories').click();
            }
        });

        document.getElementById('goalInput').addEventListener('change', (e) => {
            const value = parseInt(e.target.value) || 2000;
            this.setCaloriesGoal(value);
        });

        document.getElementById('resetBtn').addEventListener('click', () => this.resetDaily());

        this.render();
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new FitnessTracker();
});