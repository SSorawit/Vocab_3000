// 1. นำลิงก์ Web App URL ที่ได้จากขั้นตอนที่แล้วมาใส่ที่นี่
const API_URL = "https://script.google.com/macros/s/AKfycbwJH6-Z0QbJi81AGdFSV9o_UNfl2Lc2aTMnMFdQ1XlinHhI308NkvsXARSinWYmUOxeQQ/exec";

// 2. ตั้งค่าสถานะเริ่มต้นของแอป
let vocabularyList = []; // เริ่มต้นเป็น Array ว่าง เพื่อรอโหลดข้อมูลจาก Google Sheet
let currentIndex = 0;
let correctCount = 0;

// 3. ฟังก์ชันดึงข้อมูลจาก Google Sheet (หัวใจหลักของ Phase นี้)
function fetchVocabulary() {
    // แสดงข้อความระหว่างรอโหลดข้อมูลบนหน้าจอชั่วคราว
    document.getElementById("vocab-word").innerText = "กำลังโหลดคำศัพท์...";
    
    // ใช้ Fetch API เพื่อไปดึงข้อมูลจาก Google Apps Script
    fetch(API_URL)
        .then(response => {
            if (!response.ok) {
                throw new Error("เน็ตเวิร์กมีปัญหา ไม่สามารถดึงข้อมูลได้");
            }
            return response.json(); // แปลงข้อมูลที่ได้กลับมาเป็น JSON (Array)
        })
        .then(data => {
            vocabularyList = data; // บันทึกข้อมูลคำศัพท์ทั้งหมดลงในตัวแปร
            
            // เพิ่มความสนุก: สุ่มคำศัพท์ทีก่อนเริ่มเรียน (ถ้าต้องการลำดับเดิมให้ลบบรรทัดนี้ออก)
            vocabularyList.sort(() => Math.random() - 0.5);

            // เมื่อโหลดข้อมูลเสร็จแล้ว ให้เริ่มแสดงผลการ์ดคำแรกทันที
            displayCard();
        })
        .catch(error => {
            console.error("Error:", error);
            document.getElementById("vocab-word").innerText = "โหลดข้อมูลล้มเหลว ❌";
        });
}

// 4. ฟังก์ชันแสดงข้อมูลคำศัพท์บนการ์ด (เวอร์ชันปรับปรุงตามโครงสร้าง Sheet ของคุณ)
function displayCard() {
    if (vocabularyList.length === 0) return;

    const flashcard = document.getElementById("flashcard");
    const vocabWord = document.getElementById("vocab-word");
    const vocabPos = document.getElementById("vocab-pos");
    const vocabMeaning = document.getElementById("vocab-meaning");
    
    // เอาตัวแปร vocabExample ออกเพราะในโครงสร้างไม่มีแล้ว
    
    flashcard.classList.remove("flip");

    const currentData = vocabularyList[currentIndex];

    // โค้ด Apps Script จะแปลงหัวคอลัมน์เป็นตัวพิมพ์เล็กและตัดช่องว่างออกอัตโนมัติ
    // "Vocab" จะกลายเป็น currentData.vocab
    // "Part of Speech" จะกลายเป็น currentData["part of speech"] (ต้องใช้ก้ามปูเพราะมีช่องว่าง)
    // "Meaning" จะกลายเป็น currentData.meaning

    vocabWord.innerText = currentData.vocab || "ไม่มีคำศัพท์";
    vocabPos.innerText = currentData["part of speech"] || "N/A";
    vocabMeaning.innerText = currentData.meaning || "ไม่มีคำแปล";

    updateProgress();
}

// 5. ฟังก์ชันอัปเดตแถบความคืบหน้า
function updateProgress() {
    const progressText = document.getElementById("progress-text");
    const progressLine = document.getElementById("progress-line");

    const total = vocabularyList.length;
    const currentWordNumber = currentIndex + 1;

    progressText.innerText = `คำที่ ${currentWordNumber} จาก ${total}`;

    const progressPercent = (currentWordNumber / total) * 100;
    progressLine.style.width = `${progressPercent}%`;
}

// 6. ฟังก์ชันควบคุมการกดปุ่ม "จำได้" หรือ "ยังจำไม่ได้"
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

// 7. ฟังก์ชันแสดงหน้าสรุปคะแนนตอนจบ
function showSummary() {
    const total = vocabularyList.length;
    const container = document.querySelector(".app-container");
    
    container.innerHTML = `
        <div style="text-align: center; margin: auto; padding: 20px; width: 100%;">
            <h2 style="font-size: 2rem; color: #1e3d59; margin-bottom: 20px;">เก่งมาก ท่องครบแล้ว! 🎉</h2>
            <p style="font-size: 1.2rem; margin-bottom: 10px;">คุณจำคำศัพท์ได้ทั้งหมด</p>
            <h1 style="font-size: 4rem; color: #4caf50; margin-bottom: 20px;">${correctCount} / ${total}</h1>
            <button onclick="location.reload()" class="btn btn-correct" style="width: 100%;">เริ่มใหม่อีกครั้ง</button>
        </div>
    `;
}

// 🚀 สั่งเริ่มต้นระบบด้วยการไปดึงข้อมูลจาก API ของ Google Sheet
fetchVocabulary();