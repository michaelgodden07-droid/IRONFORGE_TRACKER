// State Management
let workoutHistory = JSON.parse(localStorage.getItem('ironforge_history')) || [];
let currentSessionDraft = JSON.parse(localStorage.getItem('ironforge_session_draft')) || [];

let dietDateKey = 'ironforge_diet_' + new Date().toISOString().split('T')[0];
let dailyDiet = JSON.parse(localStorage.getItem(dietDateKey)) || { calories: 0, water: 0, foods: [] };

// DOM Elements
const navBtns = document.querySelectorAll('.nav-btn');
const views = document.querySelectorAll('.view');
// Workout Elements
const activeWorkoutList = document.getElementById('active-workout-list');
const addSessionExerciseBtn = document.getElementById('add-session-exercise-btn');
const finishWorkoutBtn = document.getElementById('finish-workout-btn');
const addExerciseModal = document.getElementById('add-exercise-modal');
const addExerciseForm = document.getElementById('add-exercise-form');
const closeModalBtns = document.querySelectorAll('.close-modal, .close-modal-btn');
const historyList = document.getElementById('history-list');
const currentDateEl = document.getElementById('current-date');

// Dashboard Elements
const statWorkouts = document.getElementById('stat-workouts');
const statVolume = document.getElementById('stat-volume');
const statReps = document.getElementById('stat-reps');
const statSets = document.getElementById('stat-sets');

// Diet Elements
const dietDateEl = document.getElementById('diet-date');
const dietTotalCals = document.getElementById('diet-total-cals');
const dietTotalWater = document.getElementById('diet-total-water');
const foodForm = document.getElementById('food-form');
const foodList = document.getElementById('food-list');
const waterBar = document.getElementById('water-bar');
const waterPercent = document.getElementById('water-percent');

// Generate Unique ID
const generateId = () => Math.random().toString(36).substr(2, 9);

// Init
function init() {
    setupNavigation();
    setupModals();
    setCurrentDate();
    initDiet();
    renderDashboard();
    renderWorkoutTracking();
    renderHistory();
}

// Set Current Date
function setCurrentDate() {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    currentDateEl.textContent = new Date().toLocaleDateString('en-US', options);
}

// Navigation Logic
function setupNavigation() {
    navBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            navBtns.forEach(b => b.classList.remove('active'));
            views.forEach(v => v.classList.remove('active', 'hidden'));
            
            btn.classList.add('active');
            const targetId = btn.getAttribute('data-target');
            
            views.forEach(v => {
                if(v.id === targetId) {
                    v.classList.add('active');
                } else {
                    v.classList.add('hidden');
                }
            });

            if(targetId === 'dashboard-view') renderDashboard();
            if(targetId === 'track-view') renderWorkoutTracking();
            if(targetId === 'diet-view') renderDiet();
            if(targetId === 'history-view') renderHistory();
        });
    });
}                 

// Dashboard Logic
function renderDashboard() {
    let totalWorkouts = workoutHistory.length;
    let totalVolume = 0;
    let totalReps = 0;
    let totalSets = 0;

    workoutHistory.forEach(workout => {
        if (!workout.exercises) return;
        workout.exercises.forEach(ex => {
            if (!ex.actualSets) return;
            ex.actualSets.forEach(set => {
                totalSets++;
                totalReps += Number(set.reps) || 0;
                
                // Extract numbers from string (e.g. "100", "105.5", "100kg")
                let weight = 0;
                if (typeof set.weight === 'string') {
                    const match = set.weight.match(/[\d.]+/);
                    if (match) weight = parseFloat(match[0]);
                } else if (typeof set.weight === 'number') {
                    weight = set.weight;
                }
                
                totalVolume += ((Number(set.reps) || 0) * weight);
            });
        });
    });

    statWorkouts.textContent = totalWorkouts.toLocaleString();
    statVolume.textContent = totalVolume.toLocaleString(undefined, { maximumFractionDigits: 1 }) + ' kg';
    statReps.textContent = totalReps.toLocaleString();
    statSets.textContent = totalSets.toLocaleString();
}

// Modal Logic
function setupModals() {
    addSessionExerciseBtn.addEventListener('click', () => {
        addExerciseForm.reset();
        addExerciseModal.classList.remove('hidden');
        document.getElementById('new-ex-name').focus();
    });

    closeModalBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            addExerciseModal.classList.add('hidden');
        });
    });

    addExerciseForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('new-ex-name').value;
        
        currentSessionDraft.push({
            id: generateId(),
            name: name,
            actualSets: [] // start empty, user clicks + Add Set
        });
        
        saveDraftState();
        renderWorkoutTracking();
        addExerciseModal.classList.add('hidden');
    });
}

function saveDraftState() {
    localStorage.setItem('ironforge_session_draft', JSON.stringify(currentSessionDraft));
}

// Track Workout Logic
function renderWorkoutTracking() {
    activeWorkoutList.innerHTML = '';

    if (currentSessionDraft.length === 0) {
        activeWorkoutList.innerHTML = '<p style="color: var(--text-muted); font-size: 18px;">Session is empty. Click <strong>+ Add Exercise</strong> to begin logging your workout.</p>';
        return;
    }

    currentSessionDraft.forEach((tracker, index) => {
        const card = document.createElement('div');
        card.className = 'card';
        card.innerHTML = `
            <div class="card-header">
                <h3 class="card-title">${tracker.name}</h3>
                <div class="card-actions">
                    <button class="icon-btn delete" onclick="removeExerciseFromSession(${index})" title="Remove Exercise">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </div>
            </div>
            <div class="set-logger">
                <div id="sets-container-${index}">
                    <!-- Sets will be generated here -->
                </div>
                <button class="add-set-btn" onclick="addSetRow(${index})"><i class="fa-solid fa-plus"></i> Add Set</button>
            </div>
        `;

        activeWorkoutList.appendChild(card);
        renderSetsContainer(index);
    });
}

window.removeExerciseFromSession = function(index) {
    if (confirm('Remove this exercise entirely from your current session?')) {
        currentSessionDraft.splice(index, 1);
        saveDraftState();
        renderWorkoutTracking();
    }
};

function renderSetsContainer(index) {
    const container = document.getElementById(`sets-container-${index}`);
    const tracker = currentSessionDraft[index];
    
    container.innerHTML = '';
    
    tracker.actualSets.forEach((set, i) => {
        container.innerHTML += createSetHTML(index, i, set.reps, set.weight, true); // consider all rendered sets 'in progress'
    });
}

function createSetHTML(exerciseIndex, setIndex, repsVal = '', weightVal = '', isLogged = false) {
    return `
        <div class="set-row">
            <div class="set-number">Set ${setIndex + 1}</div>
            <div class="set-input-group">
                <label>Reps</label>
                <input type="number" id="reps-${exerciseIndex}-${setIndex}" class="set-input" value="${repsVal}" min="1" oninput="updateSet(${exerciseIndex}, ${setIndex})">
            </div>
            <div class="set-input-group">
                <label>Weight</label>
                <input type="text" id="weight-${exerciseIndex}-${setIndex}" class="set-input" value="${weightVal}" placeholder="e.g. 100kg" oninput="updateSet(${exerciseIndex}, ${setIndex})">
            </div>
            <div style="display: flex; gap: 5px; margin-top: 18px;">
                <button class="icon-btn delete" onclick="removeSet(${exerciseIndex}, ${setIndex})" title="Remove Set">
                    <i class="fa-solid fa-xmark" style="color:var(--accent-red)"></i>
                </button>
            </div>
        </div>
    `;
}

// Live updating the draft
window.updateSet = function(exerciseIndex, setIndex) {
    const repsInput = document.getElementById(`reps-${exerciseIndex}-${setIndex}`).value;
    const weightInput = document.getElementById(`weight-${exerciseIndex}-${setIndex}`).value;
    
    // Auto save to draft on stroke
    currentSessionDraft[exerciseIndex].actualSets[setIndex] = {
        reps: repsInput ? parseInt(repsInput) : '',
        weight: weightInput
    };
    saveDraftState();
}

window.addSetRow = function(index) {
    currentSessionDraft[index].actualSets.push({ reps: '', weight: '' });
    saveDraftState();
    renderSetsContainer(index);
    
    // focus the newly added reps input
    setTimeout(() => {
        const lastIndex = currentSessionDraft[index].actualSets.length - 1;
        const freshReps = document.getElementById(`reps-${index}-${lastIndex}`);
        if(freshReps) freshReps.focus();
    }, 50);
};

window.removeSet = function(exerciseIndex, setIndex) {
    currentSessionDraft[exerciseIndex].actualSets.splice(setIndex, 1);
    saveDraftState();
    renderSetsContainer(exerciseIndex); // re-render that specific container
};

// Finish Workout
finishWorkoutBtn.addEventListener('click', () => {
    // Clean up empty sets (where reps is not provided or 0)
    const cleanSession = currentSessionDraft.map(ex => {
        return {
            ...ex,
            actualSets: ex.actualSets.filter(s => typeof s.reps === 'number' && s.reps > 0)
        };
    }).filter(ex => ex.actualSets.length > 0);

    if (cleanSession.length === 0) {
        alert('You haven\'t logged any valid sets yet!');
        return;
    }

    if(!confirm('Finish workout and save to history?')) return;
    
    const d = new Date();
    const workoutRecord = {
        id: generateId(),
        date: d.toISOString(),
        displayDate: d.toLocaleDateString(),
        exercises: cleanSession
    };

    workoutHistory.unshift(workoutRecord); // newest first
    localStorage.setItem('ironforge_history', JSON.stringify(workoutHistory));
    
    // Reset Draft
    currentSessionDraft = []; 
    saveDraftState();
    
    // Update Views
    renderDashboard();
    renderWorkoutTracking();
    renderHistory();
    
    alert('Workout saved! 🏋️‍♂️ Awesome job.');
    
    // Switch to history view
    navBtns[3].click();
});

// Diet Logic
function initDiet() {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    dietDateEl.textContent = new Date().toLocaleDateString('en-US', options);
    
    // Detect date change on load
    const todayKey = 'ironforge_diet_' + new Date().toISOString().split('T')[0];
    if (dietDateKey !== todayKey) {
        dietDateKey = todayKey;
        dailyDiet = JSON.parse(localStorage.getItem(dietDateKey)) || { calories: 0, water: 0, foods: [] };
    }
    
    renderDiet();

    foodForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const nameInput = document.getElementById('food-name');
        const calsInput = document.getElementById('food-cals');

        if (nameInput.value && calsInput.value) {
            dailyDiet.foods.unshift({
                id: generateId(),
                name: nameInput.value,
                cals: parseInt(calsInput.value)
            });
            dailyDiet.calories += parseInt(calsInput.value);
            
            saveDietState();
            renderDiet();
            
            nameInput.value = '';
            calsInput.value = '';
            nameInput.focus();
        }
    });
}

function saveDietState() {
    localStorage.setItem(dietDateKey, JSON.stringify(dailyDiet));
}

function renderDiet() {
    if(!dietTotalCals) return; // guard against early call
    dietTotalCals.textContent = dailyDiet.calories.toLocaleString() + ' kcal';
    dietTotalWater.textContent = dailyDiet.water.toLocaleString() + ' ml';
    
    const goal = 3000;
    let pct = Math.min((dailyDiet.water / goal) * 100, 100);
    waterBar.style.width = pct + '%';
    waterPercent.textContent = Math.round(pct) + '%';
    
    foodList.innerHTML = '';
    if (dailyDiet.foods.length === 0) {
        foodList.innerHTML = '<p style="color: var(--text-muted); font-size: 14px; text-align: center; margin-top: 10px;">No meals logged today.</p>';
    } else {
        dailyDiet.foods.forEach(food => {
            foodList.innerHTML += `
                <div class="food-item">
                    <span class="food-item-name">${food.name}</span>
                    <div style="display: flex; gap: 15px; align-items: center;">
                        <span class="food-item-cals">${food.cals} kcal</span>
                        <button class="icon-btn delete" onclick="removeFood('${food.id}')" title="Remove Food" style="padding: 0; font-size: 14px;">
                            <i class="fa-solid fa-xmark"></i>
                        </button>
                    </div>
                </div>
            `;
        });
    }
}

window.addWater = function(amount) {
    dailyDiet.water += amount;
    saveDietState();
    renderDiet();
};

window.removeFood = function(id) {
    const idx = dailyDiet.foods.findIndex(f => f.id === id);
    if (idx > -1) {
        dailyDiet.calories -= dailyDiet.foods[idx].cals;
        dailyDiet.foods.splice(idx, 1);
        saveDietState();
        renderDiet();
    }
};

// History Logic
function renderHistory() {
    historyList.innerHTML = '';
    
    if (workoutHistory.length === 0) {
        historyList.innerHTML = '<p style="color: var(--text-muted); font-size: 18px;">No workouts recorded yet. Start sweating!</p>';
        return;
    }

    workoutHistory.forEach(workout => {
        let exercisesHtml = '';
        
        workout.exercises.forEach(ex => {
            let setsRows = '';
            ex.actualSets.forEach((set, i) => {
                setsRows += `
                    <tr>
                        <td>Set ${i + 1}</td>
                        <td>${set.reps}</td>
                        <td>${set.weight || '-'}</td>
                    </tr>
                `;
            });

            if (setsRows) {
                exercisesHtml += `
                    <div class="history-exercise">
                        <div class="history-exercise-name">${ex.name}</div>
                        <table class="history-sets-table">
                            <thead>
                                <tr>
                                    <th>Set</th>
                                    <th>Reps</th>
                                    <th>Weight</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${setsRows}
                            </tbody>
                        </table>
                    </div>
                `;
            }
        });

        const card = document.createElement('div');
        card.className = 'history-card';
        card.innerHTML = `
            <div class="history-date" style="display: flex; justify-content: space-between; align-items: center;">
                <span><i class="fa-solid fa-calendar-day"></i> ${new Date(workout.date).toLocaleDateString()}</span>
                <button class="icon-btn delete" onclick="removeWorkout('${workout.id}')" title="Delete Workout" style="padding: 0; font-size: 18px;">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </div>
            ${exercisesHtml}
        `;
        historyList.appendChild(card);
    });
}

window.removeWorkout = function(id) {
    if (confirm('Are you sure you want to permanently delete this workout? This will reduce your overall dashboard stats.')) {
        workoutHistory = workoutHistory.filter(w => w.id !== id);
        localStorage.setItem('ironforge_history', JSON.stringify(workoutHistory));
        renderHistory();
        renderDashboard();
    }
};

// Kickoff
document.addEventListener('DOMContentLoaded', init);
