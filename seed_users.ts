
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing Supabase URL or Service Key');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function seedUsers() {
  console.log('Seeding users...');

  // 1. Create Admin User
  const adminEmail = 'admin@kawkab.law';
  const adminPassword = 'password123';
  
  console.log(`Creating admin: ${adminEmail}`);
  const { data: adminAuth, error: adminError } = await supabase.auth.admin.createUser({
    email: adminEmail,
    password: adminPassword,
    email_confirm: true,
    user_metadata: { full_name: 'System Administrator' }
  });

  if (adminError) {
    console.error('Error creating admin:', adminError.message);
  } else {
    console.log('Admin created successfully.');
    // Update role to admin
    const { error: updateError } = await supabase
      .from('users')
      .update({ role: 'admin' })
      .eq('id', adminAuth.user.id);
      
    if (updateError) console.error('Error updating admin role:', updateError);
    else console.log('Admin role assigned.');
  }

  // 2. Create Regular User
  const userEmail = 'user@kawkab.law';
  const userPassword = 'password123';

  console.log(`Creating user: ${userEmail}`);
  const { data: userAuth, error: userError } = await supabase.auth.admin.createUser({
    email: userEmail,
    password: userPassword,
    email_confirm: true,
    user_metadata: { full_name: 'John Doe' }
  });

  if (userError) {
    console.error('Error creating user:', userError.message);
  } else {
    console.log('User created successfully.');
  }
}

seedUsers();
