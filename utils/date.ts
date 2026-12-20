
/**
 * توابع کمکی برای مدیریت تاریخ هجری شمسی (جلالی)
 * و تبدیل هوشمند انواع فرمت‌های میلادی به شمسی
 */

export function getTodayJalali(): string {
  const now = new Date();
  return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    numberingSystem: 'latn'
  }).format(now).replace(/\//g, '/');
}

export function formatToPersianDigits(str: string): string {
  const id = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return str.replace(/[0-9]/g, (w) => id[+w]);
}

export function persianToEnglishDigits(str: string): string {
  if (!str) return '';
  const persianDigits = [/۰/g, /۱/g, /۲/g, /۳/g, /۴/g, /۵/g, /۶/g, /۷/g, /۸/g, /۹/g];
  const englishDigits = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
  let result = str;
  for (let i = 0; i < 10; i++) {
    result = result.replace(persianDigits[i], englishDigits[i]);
  }
  return result;
}

/**
 * تبدیل تاریخ میلادی به شمسی (الگوریتم خیام)
 */
export function gregorianToJalali(gy: number, gm: number, gd: number): string {
  const g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  let gy2 = (gm > 2) ? (gy + 1) : gy;
  let days = 355666 + (365 * gy) + Math.floor((gy2 + 3) / 4) - Math.floor((gy2 + 99) / 100) + Math.floor((gy2 + 399) / 400) + gd + g_d_m[gm - 1];
  let jy = -1595 + (33 * Math.floor(days / 12053));
  days %= 12053;
  jy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    jy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  let jm = (days < 186) ? (1 + Math.floor(days / 31)) : (7 + Math.floor((days - 186) / 30));
  let jd = 1 + ((days < 186) ? (days % 31) : ((days - 186) % 30));
  
  return `${jy}/${jm.toString().padStart(2, '0')}/${jd.toString().padStart(2, '0')}`;
}

/**
 * هوش مصنوعی برای تشخیص و اصلاح فرمت تاریخ (نسخه ارتقا یافته)
 * این تابع می‌تواند تفاوت بین M/D/Y و D/M/Y را بر اساس مقادیر تشخیص دهد.
 */
export function normalizeDate(dateStr: string): string {
  if (!dateStr) return '';
  
  // پاکسازی اولیه و تبدیل به اعداد انگلیسی
  let clean = persianToEnglishDigits(dateStr).replace(/-/g, '/').replace(/\s+/g, '').trim();
  const parts = clean.split('/').map(Number).filter(n => !isNaN(n));
  
  if (parts.length !== 3) return clean;

  let y: number = -1, m: number = -1, d: number = -1;

  // ۱. پیدا کردن سال (عددی که بزرگتر از ۳۱ یا بزرگتر از ۱۳۰۰ است)
  const yearIdx = parts.findIndex(p => p > 31 || p > 1000);
  
  if (yearIdx !== -1) {
    y = parts[yearIdx];
    const remaining = parts.filter((_, i) => i !== yearIdx);
    
    // ۲. تشخیص روز و ماه از بین دو عدد باقی‌مانده
    // اگر یکی از اعداد بزرگتر از ۱۲ باشد، قطعاً آن عدد "روز" است
    if (remaining[0] > 12) {
      d = remaining[0];
      m = remaining[1];
    } else if (remaining[1] > 12) {
      d = remaining[1];
      m = remaining[0];
    } else {
      // ۳. مورد مبهم (هر دو عدد ۱۲ یا کوچکتر هستند، مثل 08/11/2025)
      // در این حالت بر اساس جایگاه سال تصمیم می‌گیریم:
      if (yearIdx === 0) { // YYYY/MM/DD
        m = remaining[0];
        d = remaining[1];
      } else { // MM/DD/YYYY یا DD/MM/YYYY
        // طبق تجربه فایل‌های اکسل ایران، معمولاً عدد اول روز است (D/M/Y)
        d = remaining[0];
        m = remaining[1];
      }
    }
  } else {
    // اگر هیچ بخشی بزرگتر از ۳۱ نبود (فرمت‌های خاص یا دو رقمی)
    return clean;
  }

  // اگر سال شمسی است (بین ۱۳۰۰ تا ۱۵۰۰) فقط فرمت را استاندارد کن
  if (y > 1300 && y < 1600) {
    return `${y}/${m.toString().padStart(2, '0')}/${d.toString().padStart(2, '0')}`;
  }

  // اگر سال میلادی است، تبدیل به شمسی کن
  if (y >= 1900) {
     // اطمینان از صحت محدوده ماه
     if (m < 1 || m > 12) return clean; 
     return gregorianToJalali(y, m, d);
  }
  
  return clean;
}

export function isValidJalaliDate(dateStr: string): boolean {
  const regex = /^\d{4}\/\d{2}\/\d{2}$/;
  if (!regex.test(dateStr)) return false;
  
  const [y, m, d] = dateStr.split('/').map(Number);
  if (m < 1 || m > 12) return false;
  if (d < 1 || d > 31) return false;
  if (m > 6 && d > 30) return false;
  if (m === 12 && d > 30) return false; 
  return true;
}
