
import fs from 'fs';

const filePath = 'c:/Users/User/Downloads/law/debug_dump_a138876e-5b03-441c-8d71-8bb16bc33c9f.txt';

try {
    const text = fs.readFileSync(filePath, 'utf8');
    
    // Line 17 in the dump seemed to have the text
    const lines = text.split('\n');
    
    console.log('--- Line 17 Check ---');
    const line17 = lines[16]; // Index 16
    console.log('Original:', line17.substring(0, 100));
    
    const reversed = line17.split('').reverse().join('');
    console.log('Reversed:', reversed.substring(0, 100));
    
    // Check if reversed contains "يكون"
    if (reversed.includes('يكون')) {
        console.log('SUCCESS: Reversing makes it readable!');
    } else {
        console.log('FAILURE: Still unreadable.');
    }

} catch (err) {
    console.error(err);
}
