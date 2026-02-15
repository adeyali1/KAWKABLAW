
import fs from 'fs';
import { createRequire } from 'module';
import path from 'path';

const require = createRequire(import.meta.url);
const PDFParse = require('pdf-parse');

async function diagnose() {
    const files = [
        'c:/Users/User/Downloads/law/قانون_العمل_رقم_8_لسنة_1996_وتعديلاته_وملحقاته.pdf',
        'c:/Users/User/Downloads/law/قانون_رقم_11_لسنة_2019_(قانون_تنظيم_العمل_المهني_لسنة_2019)_وتعديلاته.pdf'
    ];

    for (const filePath of files) {
        console.log(`\n--- Diagnosing ${path.basename(filePath)} ---`);
        if (!fs.existsSync(filePath)) {
            console.error('File not found:', filePath);
            continue;
        }

        const dataBuffer = fs.readFileSync(filePath);
        try {
            const data = await PDFParse(dataBuffer);
            const rawText = data.text;

            console.log('Total Length:', rawText.length);
            console.log('First 500 chars raw:');
            console.log(JSON.stringify(rawText.substring(0, 500))); // JSON.stringify to see control chars

            // Search for patterns related to Article 8
            // Normal: المادة 8 or المادة (8)
            // Reversed: 8 ةداملا or )8( ةداملا
            const patterns = [
                'المادة', 'ةداملا', 'المادة 8', '8 المادة', 'المادة (8)', ')8( المادة'
            ];

            console.log('\nSearch Patterns:');
            for (const pat of patterns) {
                const index = rawText.indexOf(pat);
                if (index !== -1) {
                    console.log(`Found "${pat}" at index ${index}`);
                    console.log(`Context: ${JSON.stringify(rawText.substring(index - 50, index + 50))}`);
                } else {
                    console.log(`Not found: "${pat}"`);
                }
            }

            const dumpPath = `raw_dump_${path.basename(filePath)}.txt`;
            fs.writeFileSync(dumpPath, rawText);
            console.log(`Saved raw text to ${dumpPath}`);

        } catch (err) {
            console.error('Error parsing PDF:', err);
        }
    }
}

diagnose();
