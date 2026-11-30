// src/utils/genres.js
// รายการแนว และตัวช่วยเรื่องแนว/ปีฉาย ที่ใช้ร่วมกันระหว่าง FormPage และ MainPage

export const GENRES = [
  'แอคชัน', 'ผจญภัย', 'คอมเมดี้', 'ดราม่า', 'แฟนตาซี',
  'โรแมนติก', 'ไซไฟ', 'สืบสวน', 'สยองขวัญ', 'ชีวิตประจำวัน',
  'โรงเรียน', 'กีฬา', 'ท่องเที่ยว', 'ประวัติศาสตร์', 'ดนตรี'
]

export const BEFORE_2000 = 'ก่อนปี 2000' // กลุ่มของเรื่องที่ฉายก่อนปี 2000 (ใช้ในตัวกรอง)
export const MIN_YEAR = 1900              // ปีต่ำสุดที่กรอกในฟอร์มได้

// แนวเก็บใน MockAPI เป็นข้อความคั่นด้วยจุลภาค เช่น "แอคชัน,ดราม่า" -> ['แอคชัน', 'ดราม่า']
export function parseGenres(value) {
  if (Array.isArray(value)) return value
  return String(value || '').split(',').map(g => g.trim()).filter(Boolean)
}

// แปลงค่าปี (ค.ศ.) เป็นตัวเลข ถ้าไม่มีหรือไม่ถูกต้องคืน null
export function toYear(value) {
  const n = Number(value)
  return Number.isInteger(n) && n > 0 ? n : null
}

// จัดกลุ่มปีสำหรับตัวกรอง: 2000 ขึ้นไป = ตัวเลขปีนั้น, ต่ำกว่า 2000 = 'ก่อนปี 2000', ไม่มีปี = null
export function yearGroup(value) {
  const y = toYear(value)
  if (y === null) return null
  return y < 2000 ? BEFORE_2000 : y
}
