const CYCLE_STORAGE_KEY = 'focusnow_study_cycle';

let cycleData = JSON.parse(localStorage.getItem(CYCLE_STORAGE_KEY)) || {
    cycleNumber: 1,
    subjects: []
};

const cycleProgressText = document.getElementById('cycle-progress-text');
const cycleProgressFill = document.getElementById('cycle-progress-fill');
const cycleSubjectsList = document.getElementById('cycle-subjects-list');
const nextCycleBtn = document.getElementById('next-cycle-btn');

const openSubjectModalBtn = document.getElementById('open-subject-modal-btn');
const openLogStudyModalBtn = document.getElementById('open-log-study-modal-btn');

const addSubjectModal = document.getElementById('add-subject-modal');
const addSubjectForm = document.getElementById('add-subject-form');
const subjectNameInput = document.getElementById('cycle-subject-name');
const targetHoursInput = document.getElementById('cycle-target-hours');
const subjectFormError = document.getElementById('subject-form-error');

const logStudyModal = document.getElementById('log-study-modal');
const logStudyForm = document.getElementById('log-study-form');
const logStudySubjectSelect = document.getElementById('log-study-subject');
const logStudyHoursInput = document.getElementById('log-study-hours');
const logStudyError = document.getElementById('log-study-error');

function saveCycleData() {
    localStorage.setItem(CYCLE_STORAGE_KEY, JSON.stringify(cycleData));
}

function formatHours(value) {
    const rounded = Math.round(value * 10) / 10;
    return `${rounded}h`;
}

function openModal(modalElement) {
    if (!modalElement) return;
    modalElement.classList.remove('hidden');
}

function closeModal(modalElement) {
    if (!modalElement) return;
    modalElement.classList.add('hidden');
}

function populateLogStudySelect(preselectedId = null) {
    if (!logStudySubjectSelect) return;
    logStudySubjectSelect.innerHTML = '';

    cycleData.subjects.forEach(subject => {
        const option = document.createElement('option');
        option.value = String(subject.id);
        option.textContent = `${subject.name} (${formatHours(subject.studiedHours)} / ${formatHours(subject.targetHours)})`;
        logStudySubjectSelect.appendChild(option);
    });

    if (preselectedId !== null) {
        logStudySubjectSelect.value = String(preselectedId);
    }
}

function openLogStudyModal(preselectedId = null) {
    if (cycleData.subjects.length === 0) {
        openSubjectModal();
        return;
    }

    populateLogStudySelect(preselectedId);
    logStudyError.classList.add('hidden');
    logStudyForm.reset();

    if (preselectedId !== null) {
        logStudySubjectSelect.value = String(preselectedId);
    }

    openModal(logStudyModal);
    logStudyHoursInput.focus();
}

function openSubjectModal() {
    subjectFormError.classList.add('hidden');
    addSubjectForm.reset();
    openModal(addSubjectModal);
    subjectNameInput.focus();
}

if (openSubjectModalBtn) {
    openSubjectModalBtn.addEventListener('click', openSubjectModal);
}

if (openLogStudyModalBtn) {
    openLogStudyModalBtn.addEventListener('click', () => openLogStudyModal());
}

document.querySelectorAll('[data-close-modal]').forEach(btn => {
    btn.addEventListener('click', function () {
        const modalId = this.dataset.closeModal;
        closeModal(document.getElementById(modalId));
    });
});

[addSubjectModal, logStudyModal].forEach(modal => {
    if (!modal) return;
    modal.addEventListener('click', function (event) {
        if (event.target === modal) {
            closeModal(modal);
        }
    });
});

if (addSubjectForm) {
    addSubjectForm.addEventListener('submit', function (event) {
        event.preventDefault();

        const name = subjectNameInput.value.trim();
        const targetHours = parseFloat(targetHoursInput.value);

        if (!name) {
            subjectFormError.textContent = 'Please enter a subject name.';
            subjectFormError.classList.remove('hidden');
            return;
        }

        if (isNaN(targetHours) || targetHours <= 0) {
            subjectFormError.textContent = 'Target hours must be greater than 0.';
            subjectFormError.classList.remove('hidden');
            return;
        }

        const newSubject = {
            id: Date.now(),
            name: name,
            targetHours: targetHours,
            studiedHours: 0
        };

        cycleData.subjects.push(newSubject);
        saveCycleData();
        closeModal(addSubjectModal);
        renderStudyCycle();
    });
}

if (logStudyForm) {
    logStudyForm.addEventListener('submit', function (event) {
        event.preventDefault();

        const subjectId = Number(logStudySubjectSelect.value);
        const hoursAdded = parseFloat(logStudyHoursInput.value);

        if (isNaN(hoursAdded) || hoursAdded <= 0) {
            logStudyError.textContent = 'Please enter a valid number of hours.';
            logStudyError.classList.remove('hidden');
            return;
        }

        const subject = cycleData.subjects.find(item => item.id === subjectId);
        if (!subject) return;

        subject.studiedHours = Math.round((subject.studiedHours + hoursAdded) * 10) / 10;

        saveCycleData();
        closeModal(logStudyModal);
        renderStudyCycle();
    })
}

if (nextCycleBtn) {
    nextCycleBtn.addEventListener('click', function () {
        cycleData.cycleNumber += 1;
        cycleData.subjects.forEach(subject => {
            subject.studiedHours = 0;
        });

        saveCycleData();
        renderStudyCycle();
    });
}

function deleteSubject (subjectId) {
    cycleData.subjects = cycleData.subjects.filter(subject => subject.id !== subjectId);
    saveCycleData();
    renderStudyCycle();
}

function renderStudyCycle() {
    if (!cycleSubjectsList || !cycleProgressText || !cycleProgressFill) return;

    const totalTarget = cycleData.subjects.reduce((acc, s) => acc + s.targetHours, 0);
    const totalCompleted = cycleData.subjects.reduce(
        (acc, s) => acc + Math.min(s.studiedHours, s.targetHours),
        0
    );
    
    const progressPercent = totalTarget > 0 ? Math.round((totalCompleted / totalTarget) * 100) : 0;

    cycleProgressText.textContent = `Cycle #${cycleData.cycleNumber} — ${formatHours(totalCompleted)} of ${formatHours(totalTarget)} completed`;
    cycleProgressFill.style.width = `${progressPercent}%`;

    const isCycleComplete = totalTarget > 0 && progressPercent >= 100;
    cycleProgressFill.classList.toggle('completed', isCycleComplete);
    if (nextCycleBtn) {
        nextCycleBtn.classList.toggle('hidden', !isCycleComplete);
    }

    cycleSubjectsList.innerHTML = '';

    if (cycleData.subjects.length === 0) {
        cycleSubjectsList.innerHTML = '<p class="cycle-empty">No subjects in your cycle yet. Click "+ Add Subject" to get started.</p>';
        return;
    }

    cycleData.subjects.forEach(subject => {
        const isDone = subject.studiedHours >= subject.targetHours;
        const isInProgress = subject.studiedHours > 0 && !isDone;
        
        const row = document.createElement('div');
        row.classList.add('cycle-subject-row');

        const left = document.createElement('div');
        left.classList.add('subject-left');

        const statusCircle = document.createElement('span');
        statusCircle.classList.add('subject-status-circle');
        if (isDone) {
            statusCircle.classList.add('done');
            statusCircle.textContent = '✓';
        } else if (isInProgress) {
            statusCircle.classList.add('in-progress');
        }

        const nameSpan = document.createElement('span');
        nameSpan.classList.add('subject-name');
        nameSpan.textContent = subject.name;

        left.appendChild(statusCircle);
        left.appendChild(nameSpan);

        const right = document.createElement('div');
        right.classList.add('subject-right');

        const hoursBadge = document.createElement('span');
        hoursBadge.classList.add('subject-hours-badge');
        hoursBadge.textContent = `${formatHours(subject.studiedHours)} / ${formatHours(subject.targetHours)}`;

        const quickLogBtn = document.createElement('button');
        quickLogBtn.type = 'button';
        quickLogBtn.classList.add('quick-log-btn');
        quickLogBtn.title = `Log study for ${subject.name}`;
        quickLogBtn.textContent = '+';
        quickLogBtn.addEventListener('click', () => openLogStudyModal(subject.id));

        const deleteBtn = document.createElement('button');
        deleteBtn.type = 'button';
        deleteBtn.classList.add('delete-subject-btn');
        deleteBtn.title = `Remove ${subject.name}`;
        deleteBtn.textContent = '×';
        deleteBtn.addEventListener('click', () => deleteSubject(subject.id));

        right.appendChild(hoursBadge);
        right.appendChild(quickLogBtn);
        right.appendChild(deleteBtn);

        row.appendChild(left);
        row.appendChild(right);
        cycleSubjectsList.appendChild(row);
    });
}

renderStudyCycle();