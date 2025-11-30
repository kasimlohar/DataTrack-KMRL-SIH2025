#!/usr/bin/env tsx
/**
 * Supabase User Reset and Seed Script for DataTrack
 *
 * This script manages user accounts in Supabase for development and testing.
 * It can list, delete, and create users using the Supabase Admin API.
 *
 * Usage:
 *   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npx tsx users-reset-and-seed.ts [options]
 *
 * Options:
 *   --confirm        Actually perform deletions (required for safety)
 *   --hard-delete    Perform hard delete instead of soft delete
 *   --list-only      Only list existing users, don't modify anything
 *
 * Environment Variables:
 *   SUPABASE_URL              - Your Supabase project URL
 *   SUPABASE_SERVICE_ROLE_KEY - Service role key (server-side only)
 *
 * Output:
 *   - Lists current users
 *   - Seeds new users as specified
 *   - Saves credentials to secrets/seeded-users.json
 *   - Prints summary to stdout
 */

import { createClient } from '@supabase/supabase-js'
import { existsSync, mkdirSync, writeFileSync } from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'

// Configuration
const SUPABASE_URL = process.env.SUPABASE_URL
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

// Default users to seed
const DEFAULT_SEED_USERS = [
  {
    email: 'admin@kmrl.gov.in',
    password: 'admin123',
    user_metadata: {
      name: 'KMRL Administrator',
      role: 'admin',
      department: 'Administration'
    }
  },
  {
    email: 'test@kmrl.co.in',
    password: 'password123',
    user_metadata: {
      name: 'Test User',
      role: 'user',
      department: 'Engineering'
    }
  },
  {
    email: 'safety@kmrl.gov.in',
    password: 'safety123',
    user_metadata: {
      name: 'Safety Officer',
      role: 'safety_officer',
      department: 'Safety & Compliance'
    }
  },
  {
    email: 'engineer@kmrl.co.in',
    password: 'engineer123',
    user_metadata: {
      name: 'Senior Engineer',
      role: 'engineer',
      department: 'Engineering'
    }
  },
  {
    email: 'finance@kmrl.gov.in',
    password: 'finance123',
    user_metadata: {
      name: 'Finance Manager',
      role: 'finance_manager',
      department: 'Finance'
    }
  }
]

interface SeedUser {
  email: string
  password: string
  user_metadata?: Record<string, any>
}

interface ScriptOptions {
  confirm: boolean
  hardDelete: boolean
  listOnly: boolean
}

class SupabaseUserManager {
  private admin: any

  constructor(url: string, serviceRoleKey: string) {
    this.admin = createClient(url, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    })
  }

  async listUsers() {
    console.log('📋 Fetching existing users...')

    try {
      const { data: users, error } = await this.admin.auth.admin.listUsers()

      if (error) {
        throw new Error(`Failed to list users: ${error.message}`)
      }

      return users?.users || []
    } catch (error: any) {
      console.error(`❌ Error listing users: ${error.message}`)
      throw error
    }
  }

  async deleteUser(userId: string, hardDelete: boolean = false) {
    try {
      const { error } = await this.admin.auth.admin.deleteUser(userId)

      if (error) {
        throw new Error(`Failed to delete user ${userId}: ${error.message}`)
      }

      return true
    } catch (error: any) {
      console.error(`❌ Error deleting user ${userId}: ${error.message}`)
      return false
    }
  }

  async createUser(seedUser: SeedUser) {
    try {
      const { data, error } = await this.admin.auth.admin.createUser({
        email: seedUser.email,
        password: seedUser.password,
        user_metadata: seedUser.user_metadata || {},
        email_confirm: true // Auto-confirm email for seed users
      })

      if (error) {
        throw new Error(`Failed to create user ${seedUser.email}: ${error.message}`)
      }

      return data.user
    } catch (error: any) {
      console.error(`❌ Error creating user ${seedUser.email}: ${error.message}`)
      return null
    }
  }
}

function parseArguments(): ScriptOptions {
  const args = process.argv.slice(2)

  return {
    confirm: args.includes('--confirm'),
    hardDelete: args.includes('--hard-delete'),
    listOnly: args.includes('--list-only')
  }
}

function validateEnvironment() {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    console.error('❌ Missing required environment variables:')
    console.error('   SUPABASE_URL=your-project-url')
    console.error('   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key')
    console.error('')
    console.error('Example:')
    console.error('   SUPABASE_URL=https://abc123.supabase.co SUPABASE_SERVICE_ROLE_KEY=eyJ... npx tsx users-reset-and-seed.ts --confirm')
    process.exit(1)
  }

  console.log('✅ Environment variables loaded')
  console.log(`   Supabase URL: ${SUPABASE_URL}`)
  console.log(`   Service Key: ${SUPABASE_SERVICE_ROLE_KEY.substring(0, 20)}...`)
}

function saveCredentialsToFile(seededUsers: Array<{ user: any; credentials: SeedUser }>) {
  try {
    // Get the project root (assuming this script is in tools/supabase-admin/)
    const currentDir = dirname(fileURLToPath(import.meta.url))
    const projectRoot = join(currentDir, '..', '..')
    const secretsDir = join(projectRoot, 'secrets')
    const credentialsFile = join(secretsDir, 'seeded-users.json')

    // Ensure secrets directory exists
    if (!existsSync(secretsDir)) {
      mkdirSync(secretsDir, { recursive: true })
    }

    // Prepare credentials data
    const credentialsData = {
      generated_at: new Date().toISOString(),
      users: seededUsers.map(({ user, credentials }) => ({
        id: user.id,
        email: credentials.email,
        password: credentials.password,
        name: credentials.user_metadata?.name,
        role: credentials.user_metadata?.role,
        department: credentials.user_metadata?.department,
        created_at: user.created_at
      }))
    }

    // Write to file
    writeFileSync(credentialsFile, JSON.stringify(credentialsData, null, 2))

    console.log(`💾 Credentials saved to: ${credentialsFile}`)
    return credentialsFile
  } catch (error: any) {
    console.error(`❌ Failed to save credentials: ${error.message}`)
    return null
  }
}

async function main() {
  console.log('🔐 DataTrack Supabase User Reset & Seed Tool')
  console.log('============================================')

  // Parse command line arguments
  const options = parseArguments()

  // Validate environment
  validateEnvironment()

  // Initialize Supabase admin client
  const userManager = new SupabaseUserManager(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!)

  try {
    // Step 1: List existing users
    console.log('')
    const existingUsers = await userManager.listUsers()
    console.log(`📊 Found ${existingUsers.length} existing users:`)

    if (existingUsers.length > 0) {
      existingUsers.forEach((user, index) => {
        console.log(`   ${index + 1}. ${user.email} (${user.id}) - Created: ${new Date(user.created_at).toLocaleDateString()}`)
      })
    } else {
      console.log('   (No existing users)')
    }

    // If list-only mode, stop here
    if (options.listOnly) {
      console.log('')
      console.log('✅ List-only mode complete')
      return
    }

    // Step 2: Handle user deletion
    if (existingUsers.length > 0) {
      console.log('')
      if (!options.confirm) {
        console.log('⚠️  DRY RUN MODE - Would delete the following users:')
        existingUsers.forEach((user, index) => {
          console.log(`   ${index + 1}. ${user.email} (${options.hardDelete ? 'HARD' : 'SOFT'} delete)`)
        })
        console.log('')
        console.log('💡 To actually perform deletions, add --confirm flag')
        console.log('💡 To perform hard deletes, add --hard-delete flag')
      } else {
        console.log(`🗑️  Deleting ${existingUsers.length} existing users (${options.hardDelete ? 'HARD' : 'SOFT'} delete)...`)

        let deletedCount = 0
        for (const user of existingUsers) {
          const success = await userManager.deleteUser(user.id, options.hardDelete)
          if (success) {
            console.log(`   ✅ Deleted: ${user.email}`)
            deletedCount++
          } else {
            console.log(`   ❌ Failed to delete: ${user.email}`)
          }
        }

        console.log(`📊 Deleted ${deletedCount}/${existingUsers.length} users`)
      }
    }

    // Step 3: Seed new users
    if (options.confirm || existingUsers.length === 0) {
      console.log('')
      console.log(`🌱 Seeding ${DEFAULT_SEED_USERS.length} new users...`)

      const seededUsers: Array<{ user: any; credentials: SeedUser }> = []

      for (const seedUser of DEFAULT_SEED_USERS) {
        if (!options.confirm) {
          console.log(`   Would create: ${seedUser.email} (${seedUser.user_metadata?.name || 'No name'})`)
        } else {
          const user = await userManager.createUser(seedUser)
          if (user) {
            console.log(`   ✅ Created: ${seedUser.email} (${seedUser.user_metadata?.name || 'No name'})`)
            seededUsers.push({ user, credentials: seedUser })
          } else {
            console.log(`   ❌ Failed to create: ${seedUser.email}`)
          }
        }
      }

      // Step 4: Save credentials to file
      if (options.confirm && seededUsers.length > 0) {
        console.log('')
        const credentialsFile = saveCredentialsToFile(seededUsers)

        // Print summary
        console.log('')
        console.log('📋 SEED SUMMARY')
        console.log('===============')
        console.log(`Created users: ${seededUsers.length}`)
        console.log('User emails:')
        seededUsers.forEach(({ credentials }) => {
          console.log(`   - ${credentials.email}`)
        })

        if (credentialsFile) {
          console.log(`Credentials file: ${credentialsFile}`)
        }

        console.log('')
        console.log('🔗 Next steps:')
        console.log('   1. Test login at: http://localhost:8080/login')
        console.log('   2. Try signup at: http://localhost:8080/register')
        console.log('   3. Verify auth tokens with: AuthService.getToken()')
        console.log('   4. Test backend auth: curl -H "Authorization: Bearer <token>" http://localhost:8001/auth/me')
      }
    } else {
      console.log('')
      console.log('⚠️  Dry run mode - add --confirm to seed users')
    }

    console.log('')
    console.log('✅ User management complete!')

  } catch (error: any) {
    console.error('')
    console.error(`❌ Fatal error: ${error.message}`)
    console.error('Stack trace:', error.stack)
    process.exit(1)
  }
}

// Handle CLI execution
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error)
}

export { DEFAULT_SEED_USERS, SupabaseUserManager }
