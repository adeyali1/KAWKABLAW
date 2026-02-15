
import fs from 'fs';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const PDFParse = require('pdf-parse');

const filePath = 'c:/Users/User/Downloads/law/قانون_العمل_رقم_8_لسنة_1996_وتعديلاته_وملحقاته.pdf';

async function testParse() {
  try {
    const dataBuffer = fs.readFileSync(filePath);
    const data = await PDFParse(dataBuffer);
    
    console.log('--- Metadata ---');
    console.log(data.info);
    console.log('--- First 1000 chars ---');
    console.log(data.text.substring(0, 1000));
    
    console.log('\n--- Search for Article 8 ---');
    const index = data.text.indexOf('المادة 8');
    if (index !== -1) {
        console.log('Found "المادة 8" at index:', index);
        console.log('Context:', data.text.substring(index - 100, index + 100));
    } else {
        console.log('"المادة 8" not found directly.');
        // Try reversed
        const reversed = 'المادة 8'.split('').reverse().join('');
        const rIndex = data.text.indexOf(reversed);
        if (rIndex !== -1) {
             console.log('Found REVERSED "المادة 8" at index:', rIndex);
             console.log('Context:', data.text.substring(rIndex - 100, rIndex + 100));
        } else {
            console.log('Searching for occurrences of "8":');
            let pos = data.text.indexOf('8');
            let count = 0;
            while (pos !== -1 && count < 5) {
                console.log(`Match ${count+1}: ...${data.text.substring(pos-20, pos+20)}...`);
                pos = data.text.indexOf('8', pos + 1);
                count++;
            }
        }
    }

  } catch (error) {
    console.error('Error parsing PDF:', error);
  }
}

testParse();
