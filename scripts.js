// 1. ตั้งค่าการเชื่อมต่อกับ Supabase (นำค่ามาจากหน้าเว็บ Supabase ของคุณ)
const SUPABASE_URL = "https://clswsfkkwoskydanclua.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNsc3dzZmtrd29za3lkYW5jbHVhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODIyNzAzODIsImV4cCI6MjA5Nzg0NjM4Mn0.EyoiUmhEr1_zCZPnCMnN7ypoefQWAPeXQeB2qOGHvzo";

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ตัวแปรควบคุม State ของแอป
let vocabularyList = []; // จะเก็บข้อมูลที่ "รวมร่างแล้ว" พร้อมใช้งาน
let currentIndex = 0;
let correctCount = 0;

// 2. ฟังก์ชันดึงข้อมูลและแปลงร่างข้อมูล (Fetch & Transform)
async function fetchVocabulary() {
  document.getElementById("vocab-word").innerText = "กำลังโหลดจาก Database...";

  try {
    // ดึงข้อมูลทั้งหมดจากตาราง vocabulary
    let { data, error } = await supabaseClient.from("vocabulary").select("*");

    if (error) throw error;

    console.log("จำนวนข้อมูลดิบจาก Supabase:", data.length);

    // === 🌟 เริ่มกระบวนการ รวมร่างคำซ้ำ (Data Grouping) 🌟 ===
    const grouped = {};

    data.forEach((item) => {
      // ตัดช่องว่างและแปลงเป็นพิมพ์เล็กพิมพ์ใหญ่ให้ตรงกันเพื่อความแม่นยำในการเช็กคำซ้ำ
      const wordKey = item.vocab.trim();

      if (!grouped[wordKey]) {
        // ถ้ายังไม่เคยเจอคำนี้มาก่อน ให้สร้างโครงสร้างหลักรอไว้
        grouped[wordKey] = {
          vocab: wordKey,
          level: item.level,
          details: [], // อาร์เรย์สำหรับเก็บ POS และความหมายย่อยๆ
        };
      }

      // ใส่ POS และ Meaning ของแถวนี้เพิ่มเข้าไปในคำนั้นๆ
      grouped[wordKey].details.push({
        pos: item.pos,
        meaning: item.meaning,
      });
    });

    // แปลงจาก Object กลุ่มกลับมาเป็น Array เพื่อเอาไปสุ่มและรันลูปบนแอป
    vocabularyList = Object.values(grouped);
    // === 🌟 จบบันทึกการรวมร่างข้อมูล 🌟 ===

    // สุ่มลำดับคำศัพท์เพื่อให้ท้าทายตอนท่อง
    vocabularyList.sort(() => Math.random() - 0.5);

    // แสดงคำศัพท์คำแรกบนหน้าจอ
    displayCard();
  } catch (error) {
    console.error("เกิดข้อผิดพลาด:", error.message);
    document.getElementById("vocab-word").innerText = "โหลดข้อมูลล้มเหลว ❌";
  }
}

// 3. ฟังก์ชันแสดงข้อมูลบนหน้าจอ (DOM Manipulation)
function displayCard() {
  if (vocabularyList.length === 0) return;

  const flashcard = document.getElementById("flashcard");
  const vocabWord = document.getElementById("vocab-word");
  const vocabPos = document.getElementById("vocab-pos");
  const vocabMeaning = document.getElementById("vocab-meaning");

  // เอา class 'flip' ออกเพื่อให้การ์ดกลับมาอยู่หน้าแรกเสมอเวลาเปลี่ยนคำใหม่
  flashcard.classList.remove("flip");

  // ดึงข้อมูลคำปัจจุบันตามตัวชี้ currentIndex
  const currentData = vocabularyList[currentIndex];

  // แสดงคำศัพท์หลัก
  vocabWord.innerText = currentData.vocab;

  let posText = "";
  let meaningText = "";

  currentData.details.forEach((detail, index) => {
    // 🌟 ใส่ || "N/A" เพื่อที่ว่าถ้าข้อมูลใน DB เป็น null หน้าจอจะยังรันได้ไม่พัง
    const currentPos = detail.pos ? detail.pos.trim() : "N/A";
    const currentMeaning = detail.meaning
      ? detail.meaning.trim()
      : "ไม่พบความหมาย";

    posText += (index > 0 ? " / " : "") + currentPos;
    meaningText += `<div style="margin-bottom: 10px;"><strong>(${currentPos})</strong> ${currentMeaning}</div>`;
  });

  vocabPos.innerText = posText;
  vocabMeaning.innerHTML = meaningText;
  updateProgress();
}

// 4. ฟังก์ชันอัปเดตแถบความคืบหน้า (Progress Bar)
function updateProgress() {
  const progressText = document.getElementById("progress-text");
  const progressLine = document.getElementById("progress-line");

  const total = vocabularyList.length;
  const currentWordNumber = currentIndex + 1;

  progressText.innerText = `คำที่ ${currentWordNumber} จาก ${total}`;

  const progressPercent = (currentWordNumber / total) * 100;
  progressLine.style.width = `${progressPercent}%`;
}

// 5. ฟังก์ชันทำงานเมื่อกดปุ่ม "จำได้" หรือ "ยังจำไม่ได้"
function nextWord(isCorrect) {
  if (vocabularyList.length === 0) return;

  if (isCorrect) {
    correctCount++;
  }

  currentIndex++;

  if (currentIndex < vocabularyList.length) {
    displayCard();
  } else {
    showSummary();
  }
}

// 6. ฟังก์ชันแสดงหน้าสรุปตอนจบ
function showSummary() {
  const total = vocabularyList.length;
  const container = document.querySelector(".app-container");

  container.innerHTML = `
        <div style="text-align: center; margin: auto; padding: 20px; width: 100%;">
            <h2 style="font-size: 2rem; color: #1e3d59; margin-bottom: 20px;">จบการฝึกซ้อม! 🎉</h2>
            <p style="font-size: 1.2rem; margin-bottom: 10px;">คุณจำคำศัพท์ได้ทั้งหมด</p>
            <h1 style="font-size: 4rem; color: #4caf50; margin-bottom: 20px;">${correctCount} / ${total}</h1>
            <button onclick="location.reload()" class="btn btn-correct" style="width: 100%;">เริ่มใหม่อีกครั้ง</button>
        </div>
    `;
}

// 🚀 รันฟังก์ชันดึงข้อมูลทันทีที่เปิดแอป
fetchVocabulary();
