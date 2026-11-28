const STORAGE_KEY = 'focusnow_question_logs';
let questionLogs = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
let activePeriod = 'week';
let selectedSubject = '';

//DOM elements
const periodButtons = document.querySelectorAll('#questions-period-filters .filter-pill');
const volumeContainer = document.getElementById('volume-chart-container');
const subjectsContainer = document.getElementById('subjects-chart-container');
const subjectFilterSelect = document.getElementById('subject-filter-select');
const overallDonut = document.getElementById('overall-donut');
const overallPercentage = document.getElementById('overall-percentage');
const overallSummary = document.getElementById('overall-summary');
const overallDonutProgress = document.getElementById('overall-donut-progress');

//Modal elements
const modalOverlay = document.getElementById('question-modal-overlay');
const openModalBtn = document.getElementById('open-question-modal-btn');
const closeModalBtn = document.getElementById('close-question-modal-btn');
const cancelModalBtn = document.getElementById('cancel-question-btn');
const questionForm = document.getElementById('question-log-form');
const formError = document.getElementById('q-form-error');

const subjectInputQ = document.getElementById('q-subject');
const topicInputQ = document.getElementById('q-topic');
const boardInputQ = document.getElementById('q-board');
const dateInputQ = document.getElementById('q-date');
const totalInputQ = document.getElementById('q-total');
const correctInputQ = document.getElementById('q-correct');

//modal control
function geTodayISO() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function openQuestionModal(){
    if (!modalOverlay) return;
    dateInputQ.value = geTodayISO();
    formError.classList.add('hidden');
    modalOverlay.classList.remove('hidden');
    subjectInputQ.focus();
}

function closeQuestionModal(){
    if (!modalOverlay) return;
    modalOverlay.classList.add('hidden');
    questionForm.reset();
    formError.classList.add('hidden');
}

if (openModalBtn) openModalBtn.addEventListener('click', openQuestionModal);
if (closeModalBtn) closeModalBtn.addEventListener('click', closeQuestionModal);
if (cancelModalBtn) cancelModalBtn.addEventListener('click', closeQuestionModal);

if (modalOverlay) {
    modalOverlay.addEventListener('click', function(event){
        if (event.target === modalOverlay) closeQuestionModal();
    });
}

if (questionForm) {
    questionForm.addEventListener('submit', function (event){
        event.preventDefault();

        const total = parseInt(totalInputQ.value, 10);
        const correct = parseInt(correctInputQ.value, 10);

        if (correct > total) {
            formError.textContent = 'Correct answers cannot be greater than total questions.';
            formError.classList.remove('hidden');
            return;
        }

        const subjectValue = subjectInputQ.value.trim();
        const topicValue = topicInputQ.value.trim() || 'General';

        const newLog = {
            id: Date.now(),
            subject: subjectValue,
            topic: topicValue,
            board: boardInputQ.value.trim(),
            date: dateInputQ.value,
            total: total,
            correct: correct
        };

        questionLogs.push(newLog);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(questionLogs));

        selectedSubject = subjectValue;

        closeQuestionModal();
        renderQuestionsDashboard();
    });
}

//period filter
function getFilteredLogs(){
    if (activePeriod === 'all') return questionLogs;

    const now = new Date();
    now.setHours(0, 0, 0, 0);

    const daysLimit = activePeriod === 'week' ? 7 : 30;
    const cutoffDate = new Date(now);
    cutoffDate.setDate(now.getDate() - (daysLimit - 1));

    return questionLogs.filter(log => {
        const logDate = new Date(`${log.date}T00:00:00`);
        return logDate >= cutoffDate;
    });
}

periodButtons.forEach(btn => {
    btn.addEventListener('click', function (){
        periodButtons.forEach (b => b.classList.remove('active'));
        this.classList.add('active');
        activePeriod = this.dataset.period;
        renderQuestionsDashboard();
    });
});

if (subjectFilterSelect) {
    subjectFilterSelect.addEventListener('change', function(){
        selectedSubject = this.value;
        renderSubjectsChart(getFilteredLogs());
    })
}

function renderVolumeChart(logs) {
    if (!volumeContainer) return;
    volumeContainer.innerHTML = '';

    if (logs.length === 0) {
        volumeContainer.innerHTML = '<p class = "chart-empty">No questions logged for this period yet.</p>';
        return;
    }

    const volumeByDate = {};
    logs.forEach(log => {
        volumeByDate[log.date] = (volumeByDate[log.date] || 0) + log.total;
    });

    const sortedDates = Object.keys(volumeByDate).sort().slice(-6);
    const maxVolume = Math.max(...sortedDates.map(d => volumeByDate[d]));

    sortedDates.forEach(dateStr => {
        const count = volumeByDate[dateStr];
        const heightPercent = Math.round((count / maxVolume) * 100);
        const [, month, day] = dateStr.split('-');

        const col = document.createElement('div');
        col.classList.add('volume-bar-col');
        col.innerHTML = `
            <span class="volume-value">${count}</span>
            <div class="volume-bar-track">
                <div class="volume-bar-fill" style="height: ${heightPercent}%"></div>
            </div>
            <span class="volume-label">${day}/${month}</span>
        `;
        volumeContainer.appendChild(col);
    });
}

function updateSubjectDropdown(logs) {
    if (!subjectFilterSelect) return;

    const uniqueSubjects = [...new Set(logs.map(log => log.subject))].sort();
    subjectFilterSelect.innerHTML = '';

    if (uniqueSubjects.length === 0) {
        const emptyOption = document.createElement('option');
        emptyOption.value = '';
        emptyOption.textContent = 'No subjects yet';
        subjectFilterSelect.appendChild(emptyOption);
        selectedSubject = '';
        return;
    }

    if (!uniqueSubjects.includes(selectedSubject)) {
        selectedSubject = uniqueSubjects[0];
    }

    uniqueSubjects.forEach(subject => {
        const option = document.createElement('option');
        option.value = subject;
        option.textContent = subject;
        subjectFilterSelect.appendChild(option);
    });

    subjectFilterSelect.value = selectedSubject;
}

function getPerformanceClass(accuracy) {
    if (accuracy >= 80) return 'perf-high';
    if (accuracy >= 60) return 'perf-medium';
    return 'perf-low';
}

function renderSubjectsChart(logs) {
    if (!subjectsContainer) return;
    subjectsContainer.innerHTML = '';

    if (!selectedSubject || logs.length === 0) {
        subjectsContainer.innerHTML = '<p class="chart-empty">Log questions to inspect sub-topics by subject.</p>';
        return;
    }

    const subjectLogs = logs.filter(log => log.subject === selectedSubject);
    const statsByTopic = {};

    subjectLogs.forEach(log => {
        const topicKey = log.topic || 'General';
        if (!statsByTopic[topicKey]) {
            statsByTopic[topicKey] = {total: 0, correct: 0};
        }
        statsByTopic[topicKey].total += log.total;
        statsByTopic[topicKey].correct += log.correct;
    });

    const sortedTopics = Object.entries(statsByTopic).sort((a, b) => b[1].total - a[1].total);
    const maxTopicQuestions = Math.max(...sortedTopics.map(([, data]) => data.total));

    sortedTopics.forEach(([topic, data]) => {
        const widthPercent = Math.round((data.total / maxTopicQuestions) * 100);
        const accuracy = Math.round((data.correct / data.total) * 100);

        const row = document.createElement('div');
        row.classList.add('subject-row');

        const top = document.createElement('div');
        top.classList.add('subject-row-top');

        const nameSpan = document.createElement('span');
        nameSpan.textContent = topic;

        const statsSpan = document.createElement('span');
        statsSpan.classList.add('subject-stats');
        statsSpan.textContent = `${data.total}q • ${accuracy}%`;

        top.appendChild(nameSpan);
        top.appendChild(statsSpan);

        const track = document.createElement('div');
        track.classList.add('subject-bar-track');

        const fill = document.createElement('div');
        fill.classList.add('subject-bar-fill', getPerformanceClass(accuracy));
        fill.style.width = `${accuracy}%`;

        track.appendChild(fill);
        row.appendChild(top);
        row.appendChild(track);
        subjectsContainer.appendChild(row);
    });
}

function renderOverallChart(logs) {
    if (!overallDonut || !overallPercentage || !overallSummary) return;

    const totalQuestions = logs.reduce((acc, log) => acc + log.total, 0);
    const totalCorrect = logs.reduce((acc, log) => acc + log.correct, 0);
    const totalWrong = totalQuestions - totalCorrect;
    const accuracy = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;

    if (overallDonutProgress) {
    const circumference = 2 * Math.PI * 50; // 2 * pi * raio (50) = ~314.16
    const offset = circumference - (accuracy / 100) * circumference;
    overallDonutProgress.style.strokeDashoffset = offset;
    overallDonutProgress.style.opacity = accuracy > 0 ? 1 : 0;

    overallDonutProgress.classList.remove('perf-high', 'perf-medium', 'perf-low');
    if (totalQuestions > 0) {
            overallDonutProgress.classList.add(getPerformanceClass(accuracy));
        }
    }
    overallPercentage.textContent = `${accuracy}%`;
    overallSummary.innerHTML = `
        <span>Correct: <strong class="stat-correct">${totalCorrect}</strong></span>
        <span>Wrong: <strong class="stat-wrong">${totalWrong}</strong></span>
        <span>Total: <strong>${totalQuestions}</strong></span>
    `;
}

function renderQuestionsDashboard() {
    const filtered = getFilteredLogs();
    renderVolumeChart(filtered);
    updateSubjectDropdown(filtered);
    renderSubjectsChart(filtered);
    renderOverallChart(filtered);
}

renderQuestionsDashboard();



