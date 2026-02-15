
import fs from 'fs';

const rawText = fs.readFileSync('c:/Users/User/Downloads/law/raw_dump_قانون_العمل_رقم_8_لسنة_1996_وتعديلاته_وملحقاته.pdf.txt', 'utf-8');

function cleanText(text: string) {
    // 1. Keep only Arabic, numbers, basic punctuation, and newlines
    // \u0600-\u06FF is Arabic
    // \s is whitespace
    // \d is digit
    // . : - ( ) / are punctuation
    let cleaned = text.replace(/[^\u0600-\u06FF\d\s\.:\-\(\)\/]/g, ' ');
    
    // 2. Collapse multiple spaces
    cleaned = cleaned.replace(/\s+/g, ' ');

    // 3. Fix reversed words
    const replacements: Record<string, string> = {
        'ةداملا': 'المادة',
        'نوناق': 'قانون',
        'نوناقلا': 'القانون',
        'الاردن': 'الأردن', // Usually it is correct or reversed? In dump it appeared as 'الاردن' (correct direction) but mixed with garbage.
        'عيرشتلا': 'التشريع',
        'ماظنلا': 'النظام',
        'تلايدعتلا': 'التعديلات',
        'لمعلا': 'العمل'
    };

    // Apply replacements
    for (const [key, val] of Object.entries(replacements)) {
        const regex = new RegExp(key, 'g');
        cleaned = cleaned.replace(regex, val);
    }

    // 4. Fix reversed numbers (4 digits) like 6991 -> 1996
    // This is tricky because 123 might be 321.
    // In the dump: "6991" -> "1996". "1-60-41" -> "14-06-1..."?
    // Let's look for 4-digit years specifically.
    cleaned = cleaned.replace(/\b(\d{4})\b/g, (match) => {
        // If it looks like a reversed year (e.g. starts with 9, 3, 4, 5 and ends with 1 or 2)
        // 1996 -> 6991
        // 2019 -> 9102
        // 2023 -> 3202
        // 2024 -> 4202
        if (match.match(/^(6991|9102|3202|4202|5202)$/)) {
            return match.split('').reverse().join('');
        }
        return match;
    });

    return cleaned;
}

const cleaned = cleanText(rawText);
console.log(cleaned.substring(0, 2000));
fs.writeFileSync('cleaned_dump_test.txt', cleaned);
