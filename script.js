// 1. TARUH API KEY LU DI SINI
const MY_API_KEY = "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"; 

const OPENROUTER_MODELS = [
  "google/gemini-2.0-flash-exp:free", 
  "meta-llama/llama-3.3-70b-instruct",
  "deepseek/deepseek-r1:free",
  "openai/gpt-4o-mini"
];

const TOTAL_QUESTIONS = 5; 
const SCORE_PER_QUESTION = 100 / TOTAL_QUESTIONS;

let currentLevel = '';
let currentQuestions = [];
let currentQuestionIndex = 0;
let score = 0;
let canAnswer = true;
let loadingInterval; 

const levelSelectionScreen = document.getElementById('level-selection');
const quizScreen = document.getElementById('quiz-screen');
const resultScreen = document.getElementById('result-screen');
const loadingScreen = document.getElementById('loading-screen'); 

const questionText = document.getElementById('question-text');
const optionsContainer = document.getElementById('options-container');
const feedbackText = document.getElementById('feedback-text');
const levelBadge = document.getElementById('level-badge');
const scoreText = document.getElementById('score-text');

async function startGame(level) {
  if (!MY_API_KEY || MY_API_KEY === "TARUH_API_KEY_LU_DISINI") {
    alert("Bro, lu belum masukin API Key di file script.js!");
    return;
  }

  currentLevel = level;
  score = 0;
  
  levelSelectionScreen.classList.remove('active');
  resultScreen.classList.remove('active');
  loadingScreen.style.display = 'block'; 

  // --- EFEK TEKS LOADING DINAMIS ---
  const loadingMessage = document.getElementById('loading-message');
  const loadingTexts = [
    "Membongkar arsip sejarah dunia...",
    "Menghitung rumus fisika kuantum...",
    "Menganalisis teori matematika...",
    "Menggali fakta sains terbaru...",
    "Sedikit lagi, menyusun soal..."
  ];
  
  let textIndex = 0;
  loadingMessage.textContent = loadingTexts[0];
  
  // Ubah teks setiap 1.5 detik
  loadingInterval = setInterval(() => {
    textIndex = (textIndex + 1) % loadingTexts.length;
    loadingMessage.textContent = loadingTexts[textIndex];
  }, 1500);
  // ---------------------------------

  try {
    currentQuestions = await generateQuestionsFromAI(level, MY_API_KEY);
    currentQuestionIndex = 0;

    clearInterval(loadingInterval);
    loadingScreen.style.display = 'none';
    quizScreen.classList.add('active');
    
    levelBadge.textContent = level.toUpperCase();
    scoreText.textContent = `Skor: ${score}`;
    
    showQuestion();
  } catch (error) {
    clearInterval(loadingInterval);
    alert(`Gagal membuat soal: ${error.message}`);
    loadingScreen.style.display = 'none';
    levelSelectionScreen.classList.add('active');
  }
}

async function generateQuestionsFromAI(level, apiKey) {
  const prompt = `Buatkan ${TOTAL_QUESTIONS} soal kuis pilihan ganda yang merupakan campuran dari mata pelajaran Matematika, Fisika, Sejarah, dan Sains untuk tingkat kesulitan: ${level.toUpperCase()}. 
  Syarat mutlak:
  1. Balas HANYA dengan array JSON murni. Jangan tambahkan teks apapun sebelum atau sesudah JSON.
  2. Format setiap soal: {"question": "pertanyaan", "options": ["jawaban1", "jawaban2", "jawaban3", "jawaban4"], "answer": 0} (dimana answer adalah index 0-3 dari jawaban yang benar).
  3. Gunakan teks biasa yang mudah dibaca. Jangan gunakan format rumus yang rumit.`;

  for (let model of OPENROUTER_MODELS) {
    console.log(`Mencoba model: ${model}...`);
    try {
      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: model,
          messages: [{ role: "user", content: prompt }]
        })
      });

      if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);

      const data = await response.json();
      let rawText = data.choices[0].message.content.trim();

      rawText = rawText.replace(/^```json/i, '').replace(/```$/i, '').trim();
      const parsedData = JSON.parse(rawText);
      
      if (Array.isArray(parsedData) && parsedData.length > 0 && parsedData[0].question) {
        console.log(`Berhasil menggunakan model: ${model}`);
        return parsedData;
      } else {
        throw new Error("Format data dari AI tidak sesuai.");
      }
    } catch (e) {
      console.warn(`Model ${model} gagal:`, e.message);
    }
  }

  throw new Error("Semua model AI gagal merespon. Coba lagi nanti.");
}

function showQuestion() {
  canAnswer = true;
  feedbackText.textContent = '';
  optionsContainer.innerHTML = '';

  const q = currentQuestions[currentQuestionIndex];
  questionText.textContent = `${currentQuestionIndex + 1}. ${q.question}`;

  q.options.forEach((option, index) => {
    const btn = document.createElement('button');
    btn.classList.add('option-btn');
    btn.textContent = option;
    btn.onclick = () => selectOption(index);
    optionsContainer.appendChild(btn);
  });
}

function selectOption(index) {
  if (!canAnswer) return;
  canAnswer = false;

  const q = currentQuestions[currentQuestionIndex];
  const buttons = optionsContainer.children;

  if (index === q.answer) {
    buttons[index].classList.add('correct');
    feedbackText.style.color = '#10b981';
    feedbackText.textContent = '✨ Benar!';
    score += SCORE_PER_QUESTION; 
    scoreText.textContent = `Skor: ${score}`;
  } else {
    buttons[index].classList.add('wrong');
    buttons[q.answer].classList.add('correct');
    feedbackText.style.color = '#ef4444'; 
    feedbackText.textContent = '❌ Salah!';
  }

  setTimeout(() => {
    currentQuestionIndex++;
    if (currentQuestionIndex < currentQuestions.length) {
      showQuestion();
    } else {
      showResult();
    }
  }, 1500); 
}

function showResult() {
  quizScreen.classList.remove('active');
  resultScreen.classList.add('active');

  document.getElementById('final-score').textContent = score;
  const resultMessage = document.getElementById('result-message');

  if (score >= 80) {
    resultMessage.textContent = "🏆 Otak lu encer banget! Fisika dan Sejarah dilahap semua!";
  } else if (score >= 50) {
    resultMessage.textContent = "👍 Bagus! Pengetahuan lu tentang sains lumayan tinggi!";
  } else {
    resultMessage.textContent = "💡 Jangan menyerah, pelajari lagi rumus dan sejarahnya, lalu coba lagi!";
  }
}

function showLevelSelection() {
  resultScreen.classList.remove('active');
  levelSelectionScreen.classList.add('active');
}
