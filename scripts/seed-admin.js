/**
 * Creates a platform admin user (role_id = 2).
 * Usage: node scripts/seed-admin.js
 * Env: ADMIN_EMAIL, ADMIN_PASSWORD (optional overrides)
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const { users } = require('../src/model/init-models');
const { connectDb } = require('../src/config/db');
const { hashPassword } = require('../src/utils/password');
const { ROLE, USER_STATUS } = require('../src/common/constant');

async function main() {
  await connectDb();

  const email = (process.env.ADMIN_EMAIL || 'admin@eventplatform.local').toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD || 'Admin@12345';

  const existing = await users.findOne({ where: { email } });
  if (existing) {
    if (existing.role_id !== ROLE.ADMIN) {
      await existing.update({ role_id: ROLE.ADMIN, status: USER_STATUS.ACTIVE });
      console.log(`Updated existing user to admin: ${email}`);
    } else {
      console.log(`Admin already exists: ${email}`);
    }
    process.exit(0);
  }

  const password_hash = await hashPassword(password);
  await users.create({
    email,
    password_hash,
    role_id: ROLE.ADMIN,
    status: USER_STATUS.ACTIVE,
    first_name: 'Platform',
    last_name: 'Admin',
  });

  console.log('Admin user created.');
  console.log(`  Email: ${email}`);
  console.log(`  Password: ${password}`);
  console.log('Login via POST /api/v1/auth/login (same as org users).');
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});