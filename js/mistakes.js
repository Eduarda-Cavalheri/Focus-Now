const MISTAKES_STORAGE_KEY = 'focusnow_mistakes';
let mistakes = JSON.parse(localStorage.getItem(MISTAKES_STORAGE_KEY)) || [];

let activeMistakeView = 'review'; // 'review' ou 'all'
let selectedMistakeSubject = 'all';
let activeStatusFilter = 'all';   // 'all', 'review' ou 'mastered'
let mistakeSearchQuery = '';

let currentCardIndex = 0;
let isAnswerVisible = false;

//dom elements
const viewTabButtons = document.querySelectorAll('#mistakes-view-tabs .view-tab-btn');
const subjectFilterEl = document.getElementById('mistake-subject-filter');

const statLoggedEl = document.getElementById('stat-logged');
const statReviewEl = document.getElementById('stat-review');
const statMasteredEl = document.getElementById('stat-mastered');

const reviewViewEl = document.getElementById('mistakes-review-view');
const allViewEl = document.getElementById('mistakes-all-view');

const decksListEl = document.getElementById('mistake-decks-list');
const flashcardStageEl = document.getElementById('flashcard-stage');
const flashcardCounterEl = document.getElementById('flashcard-counter');

const searchInputEl = document.getElementById('mistake-search-input');
const statusFilterButtons = document.querySelectorAll('#mistake-status-filters .filter-pill');
const allMistakesListEl = document.getElementById('all-mistakes-list');

// Elementos do Modal
const mistakeModalOverlay = document.getElementById('mistake-modal-overlay');
const openMistakeModalBtn = document.getElementById('open-mistake-modal-btn');
const closeMistakeModalBtn = document.getElementById('close-mistake-modal-btn');
const cancelMistakeBtn = document.getElementById('cancel-mistake-btn');
const mistakeForm = document.getElementById('mistake-form');

const mSubjectInput = document.getElementById('m-subject');
const mTopicInput = document.getElementById('m-topic');
const mSubtopicInput = document.getElementById('m-subtopic');
const mQuestionInput = document.getElementById('m-question');
const mWrongInput = document.getElementById('m-wrong');
const mCorrectInput = document.getElementById('m-correct');
const mTipInput = document.getElementById('m-tip');
const mCommentInput = document.getElementById('m-comment');

//funções auxiliares
function saveMistakes() {
    localStorage.setItem(MISTAKES_STORAGE_KEY, JSON.stringify(mistakes));
}

function openMistakeModal() {
    if (!mistakeModalOverlay)  return;
    mistakeForm.reset();
    mistakeModalOverlay.classList.remove('hidden');
    mSubjectInput.focus();
}

function closeMistakeModal() {
    if (!mistakeModalOverlay) return;
    mistakeModalOverlay.classList.add('hidden');
}

//eventos do modal e formulário
if (openMistakeModalBtn) openMistakeModalBtn.addEventListener('click', openMistakeModal);
if (closeMistakeModalBtn) closeMistakeModalBtn.addEventListener('click', closeMistakeModal);
if (cancelMistakeBtn) cancelMistakeBtn.addEventListener('click', closeMistakeModal);

if (mistakeModalOverlay) {
    mistakeModalOverlay.addEventListener('click', function (event) {
        if (event.target === mistakeModalOverlay) closeMistakeModal();
    });
}

if (mistakeForm) {
    mistakeForm.addEventListener('submit', function (event) {
        event.preventDefault();

        const newMistake = {
            id: Date.now(),
            subject: mSubjectInput.value.trim(),
            topic: mTopicInput.value.trim(),
            subtopic: mSubtopicInput.value.trim(),
            question: mQuestionInput.value.trim(),
            wrong: mWrongInput.value.trim(),
            correct: mCorrectInput.value.trim(),
            tip: mTipInput.value.trim(),
            comment: mCommentInput.value.trim(),
            status: 'review'
        };

        mistakes.unshift(newMistake);
        saveMistakes();
        closeMistakeModal();

        isAnswerVisible = false;
        currentCardIndex = 0;
        renderMistakeJournal();
});
}

viewTabButtons.forEach(btn => {
    btn.addEventListener('click', function () {
        activeMistakeView = this.dataset.view;

        viewTabButtons.forEach(b => b.classList.remove('active'));
        this.classList.add('active');

        reviewViewEl.classList.toggle('hidden', activeMistakeView !== 'review');
        allViewEl.classList.toggle('hidden', activeMistakeView !== 'all');

        renderMistakeJournal();
    });
});

if (subjectFilterEl) {
    subjectFilterEl.addEventListener('change', function () {
        selectedMistakeSubject = this.value;
        currentCardIndex = 0;
        isAnswerVisible = false;
        renderMistakeJournal();
    });
}

if (searchInputEl) {
    searchInputEl.addEventListener('input', function () {
        mistakeSearchQuery = this.value.trim().toLowerCase();
        renderAllMistakesList();
    });
}

statusFilterButtons.forEach(btn => {
    btn.addEventListener('click', function () {
        activeStatusFilter = this.dataset.status;
        statusFilterButtons.forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        renderAllMistakesList();
    });
});

function updateMistakeSubjectDropdown() {
    if (!subjectFilterEl) return;

    const uniqueSubjects = [...new Set(mistakes.map(m => m.subject))].sort();
    subjectFilterEl.innerHTML = '<option value="all">All Subjects</option>';

    uniqueSubjects.forEach(subject => {
        const option = document.createElement('option');
        option.value = subject;
        option.textContent = subject;
        subjectFilterEl.appendChild(option);
    });

    if (selectedMistakeSubject !== 'all' && !uniqueSubjects.includes(selectedMistakeSubject)) {
        selectedMistakeSubject = 'all';
    }
    subjectFilterEl.value = selectedMistakeSubject;
}

function renderMistakeStats() {
    const total = mistakes.length;
    const toReview = mistakes.filter(m => m.status === 'review').length;
    const mastered = mistakes.filter(m => m.status === 'mastered').length;
    
    if (statLoggedEl) statLoggedEl.textContent = total;
    if (statReviewEl) statReviewEl.textContent = toReview;
    if (statMasteredEl) statMasteredEl.textContent = mastered;
}


function renderDecksList() {
    if (!decksListEl) return;
    decksListEl.innerHTML = '';

    if (mistakes.length === 0) {
        decksListEl.innerHTML = '<p class="mistake-empty">No decks yet. Click "+ New Mistake" to create your first flashcard.</p>';
        return;
    }

    const dueBySubject = {};
    mistakes.forEach(m => {
        if (!dueBySubject[m.subject]) dueBySubject[m.subject] = 0;
        if (m.status === 'review') dueBySubject[m.subject] ++;
    });

    Object.entries(dueBySubject)
        .sort((a, b) => b[1] - a[1])
        .forEach(([subject, dueCount]) => {
            const row = document.createElement('button');
            row.type = 'button';
            row.classList.add('deck-row');
            if (selectedMistakeSubject === subject) row.classList.add('active');

            const nameSpan = document.createElement('span');
            nameSpan.classList.add('deck-name');
            nameSpan.textContent = subject;

            const badge = document.createElement('span');
            badge.classList.add('deck-due-badge');
            if (dueCount === 0) badge.classList.add('done');
            badge.textContent = `${dueCount} due`;

            row.appendChild(nameSpan);
            row.appendChild(badge);

            row.addEventListener('click', function () {
                selectedMistakeSubject = selectedMistakeSubject === subject ? 'all' : subject;
                currentCardIndex = 0;
                isAnswerVisible = false;
                renderMistakeJournal();
            });

            decksListEl.appendChild(row);
        });
}

function renderFlashcard() {
    if (!flashcardStageEl || !flashcardCounterEl) return;
    flashcardStageEl.innerHTML = '';

    const dueCards = mistakes.filter(m => {
        const matchesSubject = selectedMistakeSubject === 'all' || m.subject === selectedMistakeSubject;
        return m.status === 'review' && matchesSubject;
    });

    if (dueCards.length === 0) {
        flashcardCounterEl.textContent = '0 cards due';
        flashcardStageEl.innerHTML = '<p class="mistake-empty">All caught up! No cards due for review. You can add new mistakes or change the subject filter.</p>';
        return;
    }

    if (currentCardIndex >= dueCards.length) currentCardIndex = 0;
    const card = dueCards[currentCardIndex];        

    flashcardCounterEl.textContent = `Card ${currentCardIndex + 1} of ${dueCards.length}`;

    const box = document.createElement('div');
    box.classList.add('flashcard-box');

    const tag = document.createElement('span');
    tag.classList.add('flashcard-tag');
    tag.textContent = card.subtopic
        ?`${card.subject} • ${card.topic} • ${card.subtopic}`
        : `${card.subject} • ${card.topic}`;

    const qBlock = document.createElement('div');
    const qLabel = document.createElement('span');
    qLabel.classList.add('flashcard-label');
    qLabel.textContent = 'What was the question asking?';

    const qText = document.createElement('p');
    qText.classList.add('flashcard-question');
    qText.textContent = card.question;

    qBlock.appendChild(qLabel);
    qBlock.appendChild(qText);
    box.appendChild(tag);
    box.appendChild(qBlock);

    if (isAnswerVisible) {
        const answerPanel = document.createElement('div');
        answerPanel.classList.add('flashcard-answer-panel');

        const wrongBlock = createAnswerBlock('What I got wrong', card.wrong, 'wrong');
        const correctBlock = createAnswerBlock('Correct answer', card.correct, 'correct');
        answerPanel.appendChild(wrongBlock);
        answerPanel.appendChild(correctBlock);

        if (card.tip) {
            answerPanel.appendChild(createAnswerBlock('Tip to remember', card.tip, 'tip'));
        }
        if (card.comment) {
            answerPanel.appendChild(createAnswerBlock('Comment', card.comment));
        }

        box.appendChild(answerPanel);
    }

    const actions = document.createElement('div');
    actions.classList.add('flashcard-actions');

    if (!isAnswerVisible) {
        const revealBtn = document.createElement('button');
        revealBtn.type = 'button';
        revealBtn.classList.add('primary-action-btn');
        revealBtn.style.width = '100%';
        revealBtn.textContent = 'Show Answer & Tip';
        revealBtn.addEventListener('click', function () {
            isAnswerVisible = true;
            renderFlashcard();
        });
        actions.appendChild(revealBtn);
    } else {
        const btnGroup = document.createElement('div');
        btnGroup.classList.add('flashcard-btn-group');

        const againBtn = document.createElement('button');
        againBtn.type = 'button';
        againBtn.classList.add('secondary-btn');
        againBtn.textContent = 'Review Again';
        againBtn.addEventListener('click', function () {
            currentCardIndex = (currentCardIndex + 1) % dueCards.length;
            isAnswerVisible = false;
            renderFlashcard();
        });

        const masteredBtn = document.createElement('button');
            masteredBtn.type = 'button';
            masteredBtn.classList.add('success-action-btn');
            masteredBtn.textContent = 'Mark as Mastered';
            masteredBtn.addEventListener('click', function () {
                card.status = 'mastered';
                saveMistakes();
                isAnswerVisible = false;
                renderMistakeJournal();
            });

            btnGroup.appendChild(againBtn);
            btnGroup.appendChild(masteredBtn);
            actions.appendChild(btnGroup);
    }

    flashcardStageEl.appendChild(box);
    flashcardStageEl.appendChild(actions);
}

function createAnswerBlock(labelText, valueText, extraClass = '') {
    const block = document.createElement('div');
    block.classList.add('answer-block');
    if (extraClass) block.classList.add(extraClass);

    const label = document.createElement('span');
    label.classList.add('flashcard-label');
    label.textContent = labelText;

    const p = document.createElement('p');
    p.textContent = valueText;

    block.appendChild(label);
    block.appendChild(p);
    return block;
}

function renderAllMistakesList() {
    if (!allMistakesListEl) return;
    allMistakesListEl.innerHTML = '';

    const filtered = mistakes.filter(m => {
        const matchesSubject = selectedMistakeSubject === 'all' || m.subject === selectedMistakeSubject;
        const matchesStatus = activeStatusFilter === 'all' || m.status === activeStatusFilter;
        const matchesSearch = !mistakeSearchQuery || `${m.subject} ${m.topic} ${m.subtopic} ${m.question} ${m.tip}`.toLowerCase().includes(mistakeSearchQuery);

        return matchesSubject && matchesStatus && matchesSearch;
    });

    if (filtered.length === 0) {
        allMistakesListEl.innerHTML = '<p class="mistake-empty">No mistakes found with the current filters.</p>';
        return;
    }

    filtered.forEach(item => {
        const card = document.createElement('div');
        card.classList.add('mistake-list-item');

        const top = document.createElement('div');
        top.classList.add('mistake-item-top');

        const tag = document.createElement('span');
        tag.classList.add('flashcard-tag');
        tag.textContent = item.subtopic
            ? `${item.subject} • ${item.topic} • ${item.subtopic}`
            : `${item.subject} • ${item.topic}`;

        const actions = document.createElement('div');
        actions.classList.add('mistake-item-actions');

        const statusBadge = document.createElement('span');
        statusBadge.classList.add('status-badge-pill', item.status);
        statusBadge.textContent = item.status === 'mastered' ? 'Mastered' : 'To Review';

        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.classList.add('mini-action-btn');
        toggleBtn.textContent = item.status === 'mastered' ? 'Send to Review' : 'Mark Mastered';
        toggleBtn.addEventListener('click', function () {
            item.status = item.status === 'mastered' ? 'review' : 'mastered';
            saveMistakes();
            renderMistakeJournal();
        });

        const deleteBtn = document.createElement('button');
        deleteBtn.type = 'button';
        deleteBtn.classList.add('mini-delete-btn');
        deleteBtn.title = 'Delete mistake';
        deleteBtn.textContent = '×';
        deleteBtn.addEventListener('click', function () {
            mistakes = mistakes.filter(m => m.id !== item.id);
            saveMistakes();
            renderMistakeJournal();
        });

        actions.appendChild(statusBadge);
        actions.appendChild(toggleBtn);
        actions.appendChild(deleteBtn);

        top.appendChild(tag);
        top.appendChild(actions);

        const questionP = document.createElement('p');
        questionP.classList.add('mistake-item-question');
        questionP.textContent = item.question;

        const details = document.createElement('div');
        details.classList.add('mistake-item-details');

        const wrongSpan = document.createElement('span');
        wrongSpan.textContent = `Wrong: ${item.wrong}`;

        const correctSpan = document.createElement('span');
        correctSpan.textContent = `Correct: ${item.correct}`;

        details.appendChild(wrongSpan);
        details.appendChild(correctSpan);

        card.appendChild(top);
        card.appendChild(questionP);
        card.appendChild(details);
        allMistakesListEl.appendChild(card);
    });
}

function renderMistakeJournal() {
    updateMistakeSubjectDropdown();
    renderMistakeStats();
    renderDecksList();
    renderFlashcard();
    renderAllMistakesList();
}

renderMistakeJournal();