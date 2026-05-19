let rawSource = '';

const state = {
  questions: [],
  currentIndex: 0,
  score: 0,
  locked: false,
  revealTimer: null,
};

const elements = {
  totalQuestions: document.getElementById('totalQuestions'),
  scoreLive: document.getElementById('scoreLive'),
  progressLive: document.getElementById('progressLive'),
  questionIndex: document.getElementById('questionIndex'),
  progressPill: document.getElementById('progressPill'),
  progressFill: document.getElementById('progressFill'),
  questionText: document.getElementById('questionText'),
  optionsGrid: document.getElementById('optionsGrid'),
  quizView: document.getElementById('quizView'),
  resultView: document.getElementById('resultView'),
  resultScore: document.getElementById('resultScore'),
  resultNote: document.getElementById('resultNote'),
  restartBtn: document.getElementById('restartBtn'),
};

function shuffle(array) {
  for (let index = array.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [array[index], array[swapIndex]] = [array[swapIndex], array[index]];
  }
  return array;
}

function normalizeText(value) {
  return value
    .replace(/^<+/, '')
    .replace(/\\beta/g, 'β')
    .replace(/\\\(/g, '(')
    .replace(/\\\)/g, ')')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseQuizSource(source) {
  const questions = [];
  let currentQuestion = null;

  source
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .forEach((line) => {
      if (line.startsWith('<question>')) {
        if (currentQuestion) {
          questions.push(currentQuestion);
        }

        currentQuestion = {
          question: normalizeText(line.slice('<question>'.length)),
          variants: [],
        };
        return;
      }

      if (line.startsWith('<variant>') && currentQuestion) {
        currentQuestion.variants.push(normalizeText(line.slice('<variant>'.length)));
      }
    });

  if (currentQuestion) {
    questions.push(currentQuestion);
  }

  return questions
    .filter((item) => item.question && item.variants.length > 0)
    .map((item) => ({
      question: item.question,
      correctAnswer: item.variants[0],
      variants: [...item.variants],
    }));
}

function updateCounters() {
  const total = state.questions.length;
  const completed = state.currentIndex;
  const progress = total === 0 ? 0 : Math.round((completed / total) * 100);

  elements.totalQuestions.textContent = total;
  elements.scoreLive.textContent = state.score;
  elements.progressLive.textContent = `${progress}%`;
  elements.progressPill.textContent = `${Math.min(completed + 1, total)} / ${total}`;
  elements.progressFill.style.width = `${progress}%`;
  elements.questionIndex.textContent = `Вопрос ${Math.min(completed + 1, total)}`;
}

function clearRevealTimer() {
  if (state.revealTimer) {
    window.clearTimeout(state.revealTimer);
    state.revealTimer = null;
  }
}

function renderQuestion() {
  clearRevealTimer();
  state.locked = false;

  const currentQuestion = state.questions[state.currentIndex];
  const options = shuffle([...currentQuestion.variants]);

  elements.quizView.classList.remove('hidden');
  elements.resultView.classList.add('hidden');
  elements.questionText.textContent = currentQuestion.question;
  elements.optionsGrid.innerHTML = '';

  options.forEach((optionText) => {
    const button = document.createElement('button');
    button.className = 'option-btn fade-in';
    button.type = 'button';
    button.textContent = optionText;
    button.addEventListener('click', () => handleAnswer(button, optionText, currentQuestion.correctAnswer));
    elements.optionsGrid.appendChild(button);
  });

  updateCounters();
}

function handleAnswer(button, optionText, correctAnswer) {
  if (state.locked) {
    return;
  }

  state.locked = true;
  const buttons = [...elements.optionsGrid.querySelectorAll('.option-btn')];
  const isCorrect = optionText === correctAnswer;

  if (isCorrect) {
    state.score += 1;
    button.classList.add('is-correct');
  } else {
    button.classList.add('is-wrong');
    const correctButton = buttons.find((candidate) => candidate.textContent === correctAnswer);
    if (correctButton) {
      correctButton.classList.add('is-correct');
    }
  }

  buttons.forEach((candidate) => {
    candidate.disabled = true;
  });

  updateCounters();

  state.revealTimer = window.setTimeout(() => {
    state.currentIndex += 1;

    if (state.currentIndex >= state.questions.length) {
      showResult();
      return;
    }

    renderQuestion();
  }, 1400);
}

function showResult() {
  clearRevealTimer();
  elements.quizView.classList.add('hidden');
  elements.resultView.classList.remove('hidden');

  const total = state.questions.length;
  const percent = total === 0 ? 0 : Math.round((state.score / total) * 100);

  elements.resultScore.textContent = `${state.score} из ${total}`;
  elements.resultNote.textContent = `Точность ответов: ${percent}%. Нажмите кнопку ниже, чтобы пройти тест еще раз.`;
}

function resetQuiz() {
  clearRevealTimer();
  state.questions = shuffle(parseQuizSource(rawSource));
  state.currentIndex = 0;
  state.score = 0;
  state.locked = false;

  if (!state.questions.length) {
    elements.questionText.textContent = 'Не удалось загрузить вопросы.';
    elements.optionsGrid.innerHTML = '';
    return;
  }

  renderQuestion();
}

async function bootstrap() {
  try {
    const response = await fetch('test.txt', { cache: 'no-store' });
    if (!response.ok) {
      throw new Error(`Не удалось загрузить test.txt: ${response.status}`);
    }

    rawSource = await response.text();
    resetQuiz();
  } catch (error) {
    elements.questionText.textContent = 'Нужен локальный статический сервер, чтобы прочитать test.txt.';
    elements.optionsGrid.innerHTML = '';
    elements.resultNote.textContent = 'Откройте страницу через локальный сервер и обновите ее.';
    console.error(error);
  }
}

elements.restartBtn.addEventListener('click', () => {
  resetQuiz();
});

bootstrap();