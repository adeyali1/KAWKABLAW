
import fs from 'fs';
import path from 'path';

const filePath = path.join(process.cwd(), 'reprocessed_text_a138876e-5b03-441c-8d71-8bb16bc33c9f.txt');
const content = fs.readFileSync(filePath, 'utf-8');

console.log("File length:", content.length);

// Search for "Article 8" patterns
const patterns = [
  /المادة\s*8\b/,
  /المادة\s*-\s*8\b/,
  /8\s*المادة/,
  /8\s*-\s*المادة/
];

patterns.forEach(p => {
  const match = content.match(p);
  if (match) {
    console.log(`Found match for ${p}:`, match[0]);
    const start = Math.max(0, match.index! - 50);
    const end = Math.min(content.length, match.index! + 500);
    console.log("Context:", content.substring(start, end));
  } else {
    console.log(`No match for ${p}`);
  }
});

// Search for keywords from Article 8 (Employer records)
const keywords = "سجلا خاصا"; // special register
const kwMatch = content.indexOf(keywords);
if (kwMatch !== -1) {
  console.log(`Found keyword "${keywords}" at index ${kwMatch}`);
  const start = Math.max(0, kwMatch - 100);
  const end = Math.min(content.length, kwMatch + 500);
  console.log("Context:", content.substring(start, end));
} else {
    console.log(`Keyword "${keywords}" not found`);
}
