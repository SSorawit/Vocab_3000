// 1. ตั้งค่าการเชื่อมต่อกับ Supabase
const SUPABASE_URL = "https://clswsfkkwoskydanclua.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNsc3dzZmtrd29za3lkYW5jbHVhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODIyNzAzODIsImV4cCI6MjA5Nzg0NjM4Mn0.EyoiUmhEr1_zCZPnCMnN7ypoefQWAPeXQeB2qOGHvzo";

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ตัวแปรควบคุม State ของแอป
let vocabularyList = []; 
let currentIndex = 0;
let correctCount = 0;
let currentMode = "flashcard"; // 🌟 สเตทสำหรับสลับโหมดการเล่น (เริ่มต้นที่แฟลชคาร์ด)

// 🌟 ฟังก์ชันจัดการเลือกโหมดการเล่นที่หน้า Lobby
function selectMode(modeName) {
  // ลบคลาส active ออกจากปุ่มอื่นทั้งหมดก่อน
  document.querySelectorAll('.mode-card').forEach(card => card.classList.remove('active'));
  
  // ตรวจเช็กปุ่มที่คลิกว่าไม่ได้ปิดใช้งานอยู่ ถึงจะสั่งเปลี่ยนสเตทระบบได้
  const targetCard = document.getElementById(`mode-${modeName}`);
  if (targetCard && !targetCard.classList.contains('disabled')) {
    targetCard.classList.add('active');
    currentMode = modeName;
  }
}

// ฟังก์ชันเริ่มรันระบบเมื่อคลิกปุ่ม Start
function startGame() {
  const selectedLevel = document.getElementById("level-select").value;
  const selectedLimit = document.getElementById("limit-select").value;

  // วิ่งไปทำลอจิกสืบค้นข้อมูลตามเป้าหมาย
  fetchVocabulary(selectedLevel, selectedLimit);
}

// 2. ฟังก์ชันดึงข้อมูลแบบ On-Demand พร้อมจำกัดปริมาณ
async function fetchVocabulary(targetLevel, targetLimit) {
  document.getElementById("vocab-word").innerText = "กำลังคำนวณคลังศัพท์...";
  
  currentIndex = 0;
  correctCount = 0;

  try {
    let query = supabaseClient.from("vocabulary").select("*");

    if (targetLevel !== "ALL") {
      query = query.eq("level", targetLevel);
    }
    
    let { data, error } = await query;
    if (error) throw error;

    if (!data || data.length === 0) {
      document.getElementById("vocab-word").innerText = "ไม่พบข้อมูลในระดับนี้ ❌";
      return;
    }

    console.log("จำนวนข้อมูลดิบจาก Supabase:", data.length);

    // === กระบวนการรวมร่างคำซ้ำ ===
    const grouped = {};
    data.forEach((item) => {
      const wordKey = item.vocab.trim();

      if (!grouped[wordKey]) {
        grouped[wordKey] = {
          vocab: wordKey,
          level: item.level,
          details: [], 
        };
      }

      grouped[wordKey].details.push({
        pos: item.pos || "N/A",
        meaning: item.meaning,
      });
    });

    let fullGroupedList = Object.values(grouped);

    // สับไพ่สุ่มลำดับคำศัพท์จริง
    fullGroupedList.sort(() => Math.random() - 0.5);

    // จำกัดปริมาณคำศัพท์ที่จะนำมาใช้เล่นตามที่เลือก
    if (targetLimit !== "ALL") {
      const limitNumber = parseInt(targetLimit);
      vocabularyList = fullGroupedList.slice(0, limitNumber);
    } else {
      vocabularyList = fullGroupedList;
    }

    console.log(`[Game Router] โหมด: ${currentMode} | คลังศัพท์ในรอบนี้: ${vocabularyList.length} คำ`);

    // ===============================================================
    // 🌟 โครงสร้างควบคุมสลับสเตทมินิเกมแต่ละโหมด (Game Mode Router) 🌟
    // ===============================================================
    switch(currentMode) {
      case "flashcard":
        // สลับหน้าจอ: ซ่อน Lobby เปิดหน้า Game Flashcard
        document.getElementById("lobby-screen").classList.add("hidden");
        document.getElementById("game-screen").classList.remove("hidden");
        displayCard();
        break;

      case "typing":
        // 🛠️ แผนในอนาคต: ซ่อน Lobby และ สั่งเปิดสክริปต์มินิเกมพิมพ์เติมคำตรงนี้
        // document.getElementById("lobby-screen").classList.add("hidden");
        // document.getElementById("typing-screen").classList.remove("hidden");
        // startTypingGame(); 
        break;

      case "quiz":
        // 🛠️ แผนในอนาคต: ซ่อน Lobby และ สั่งเปิดสคริปต์มินิเกมสี่ตัวเลือกตรงนี้
        // document.getElementById("lobby-screen").classList.add("hidden");
        // document.getElementById("quiz-screen").classList.remove("hidden");
        // startQuizGame();
        break;

      default:
        console.error("ไม่พบโหมดที่ระบบต้องการเปิดใช้งาน");
    }

  } catch (error) {
    console.error("เกิดข้อผิดพลาด:", error.message);
    document.getElementById("vocab-word").innerText = "โหลดข้อมูลล้มเหลว ❌";
  }
}

// 3. ฟังก์ชันแสดงข้อมูลบนหน้าจอ
function displayCard() {
  if (vocabularyList.length === 0) return;

  const flashcard = document.getElementById("flashcard");
  const vocabWord = document.getElementById("vocab-word");
  const vocabPos = document.getElementById("vocab-pos");
  const vocabMeaning = document.getElementById("vocab-meaning");

  flashcard.classList.remove("flip");

  const currentData = vocabularyList[currentIndex];
  vocabWord.innerText = currentData.vocab;

  let posText = "";
  let meaningText = "";

  currentData.details.forEach((detail, index) => {
    const currentPos = detail.pos ? detail.pos.trim() : "N/A";
    const currentMeaning = detail.meaning ? detail.meaning.trim() : "ไม่พบความหมาย";

    posText += (index > 0 ? " / " : "") + currentPos;
    meaningText += `<div style="margin-bottom: 10px;"><strong>(${currentPos})</strong> ${currentMeaning}</div>`;
  });

  vocabPos.innerText = posText;
  vocabMeaning.innerHTML = meaningText;
  updateProgress();
}

// 4. ฟังก์ชันอัปเดตแถบความคืบหน้า
function updateProgress() {
  const progressText = document.getElementById("progress-text");
  const progressLine = document.getElementById("progress-line");

  const total = vocabularyList.length;
  const currentWordNumber = currentIndex + 1;

  progressText.innerText = `คำที่ ${currentWordNumber} จาก ${total}`;

  const progressPercent = (currentWordNumber / total) * 100;
  progressLine.style.width = `${progressPercent}%`;
}

// 5. ฟังก์ชันปุ่มถัดไป
function nextWord(isCorrect) {
  if (vocabularyList.length === 0) return;

  if (isCorrect) correctCount++;
  currentIndex++;

  if (currentIndex < vocabularyList.length) {
    displayCard();
  } else {
    showSummary();
  }
}

// 6. ฟังก์ชันหน้าสรุปคะแนน
function showSummary() {
  const total = vocabularyList.length;
  const container = document.getElementById("game-screen");

  container.innerHTML = `
    <div style="text-align: center; margin: auto; padding: 40px 20px; width: 100%;">
        <h2 style="font-size: 2rem; color: #1e3d59; margin-bottom: 20px;">จบการฝึกซ้อม! 🎉</h2>
        <p style="font-size: 1.2rem; margin-bottom: 10px;">คุณจำคำศัพท์รอบนี้ได้ทั้งหมด</p>
        <h1 style="font-size: 4rem; color: #4caf50; margin-bottom: 25px;">${correctCount} / ${total}</h1>
        <button onclick="location.reload()" class="btn btn-start" style="width: 100%;">กลับสู่หน้าหลัก (Lobby)</button>
    </div>
  `;
}

// ฟังก์ชันกดย้อนกลับไปหน้า Lobby ระหว่างเล่น
function backToLobby() {
  if(confirm("คุณต้องการจะเลิกฝึกซ้อมรอบนี้และกลับหน้าหลักใช่ไหม?")) {
    location.reload();
  }
}