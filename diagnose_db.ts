
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

async function diagnose() {
    console.log("Checking DB Schema Status...");
    
    const checks = [
        { table: 'messages', column: 'feedback_category' },
        { table: 'messages', column: 'feedback_comment' },
        { table: 'prompt_templates', column: 'version' },
        { table: 'prompt_templates', column: 'behavior_mode' },
        { table: 'prompt_templates', column: 'parent_template_id' }
    ];

    let missing = 0;

    for (const check of checks) {
        const { error } = await supabase.from(check.table).select(check.column).limit(1);
        if (error) {
            console.log(`❌ Missing: ${check.table}.${check.column}`);
            missing++;
        } else {
            console.log(`✅ Exists:  ${check.table}.${check.column}`);
        }
    }

    if (missing > 0) {
        console.log("\n⚠️  MIGRATION REQUIRED");
        console.log("I cannot run this automatically because I don't have the database password (DATABASE_URL) in .env.");
        console.log("Please run the SQL script in your Supabase Dashboard > SQL Editor.");
    } else {
        console.log("\n✅ ALL MIGRATIONS APPLIED!");
    }
}

diagnose();
