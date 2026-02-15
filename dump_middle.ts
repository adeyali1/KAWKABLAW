
import fs from 'fs';
import path from 'path';

const filePath = path.join(process.cwd(), 'reprocessed_text_a138876e-5b03-441c-8d71-8bb16bc33c9f.txt');
const content = fs.readFileSync(filePath, 'utf-8');

console.log("File length:", content.length);
const start = 50000;
const end = 52000;
console.log(`Content from ${start} to ${end}:`);
console.log(content.substring(start, end));

// Also check for reversed "Article 8" in the middle
const p = /ةداملا\s*-\s*8/; // Reversed Article - 8
const match = content.match(p);
if (match) {
    console.log("Found reversed match:", match[0]);
} else {
    console.log("No reversed Article 8 found");
}
