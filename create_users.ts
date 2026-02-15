
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

async function createUsers() {
  console.log('Creating users...');

  const users = [
    { email: 'hijazi@kawkab.ai', password: 'password123', role: 'admin', name: 'Hijazi Admin' },
    { email: 'user@kawkab.ai', password: 'password123', role: 'user', name: 'Kawkab User' }
  ];

  for (const u of users) {
    console.log(`Creating ${u.email}...`);
    // 1. Create Auth User
    const { data: auth, error: authError } = await supabase.auth.admin.createUser({
      email: u.email,
      password: u.password,
      email_confirm: true,
      user_metadata: { full_name: u.name }
    });

    if (authError) {
      console.error(`Error creating auth for ${u.email}:`, authError.message);
      // If user exists, try to update role
      if (authError.message.includes('already registered')) {
         // Fetch user id? Not easy without logging in. 
         // Skip for now or assume manual fix if needed.
         console.log('User already exists, skipping creation.');
         continue;
      }
    }

    if (auth?.user) {
      console.log(`Auth created for ${u.email}. Updating public profile...`);
      // 2. Update Public Profile Role
      // The trigger might have created the user with default 'user' role.
      const { error: updateError } = await supabase
        .from('users')
        .update({ role: u.role })
        .eq('id', auth.user.id);

      if (updateError) {
        console.error(`Error updating role for ${u.email}:`, updateError.message);
      } else {
        console.log(`Role ${u.role} assigned to ${u.email}.`);
      }
    }
  }
}

createUsers();
