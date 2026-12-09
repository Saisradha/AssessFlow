import { prisma } from '@/lib/db'
import { hashPassword } from '@/lib/auth'
import { ensureDemoAssessmentAndQuestions } from './seed-demo'

interface CandidateData {
  rollNumber: string
  name: string
  email: string
  branch: string
  section: string
  graduationYear: number
}

const BRANCHES = [
  'Computer Science',
  'Information Technology',
  'Computer Engineering',
  'Electronics Engineering',
  'Mechanical Engineering',
  'Electrical Engineering',
  'Civil Engineering',
  'Electronics & Telecommunication',
  'Electronics & Communication',
  'Mechanical',
]

const SECTIONS = ['A', 'B', 'C', 'D', 'E']
const COLLEGES = [
  'Indian Institute of Technology',
  'National Institute of Technology',
  'University of Mumbai',
  'Vishwakarma Institute of Technology',
  'Symbiosis Institute of Technology',
  'Veermata Jijabai Technological Institute',
  'College of Engineering Pune',
  'Savitribai Phule Pune University',
  'University of Pune',
  'Pune Institute of Computer Technology',
]

const GRADUATION_YEARS = [2024, 2025, 2026, 2027]

const INDIAN_FIRST_NAMES = [
  'Aarav', 'Aryan', 'Rohit', 'Vikram', 'Aditya', 'Arjun', 'Karan', 'Rahul', 'Sanjay', 'Ankit',
  'Priya', 'Anjali', 'Neha', 'Pooja', 'Swati', 'Kavya', 'Riya', 'Sneha', 'Deepika', 'Meera',
  'Amit', 'Suresh', 'Rajesh', 'Mohan', 'Vinod', 'Nitin', 'Gaurav', 'Pranav', 'Siddharth', 'Abhishek',
  'Sunita', 'Rekha', 'Shalini', 'Divya', 'Manisha', 'Anita', 'Sonia', 'Geeta', 'Rita', 'Seema'
]

const INDIAN_LAST_NAMES = [
  'Sharma', 'Verma', 'Gupta', 'Singh', 'Kumar', 'Patel', 'Joshi', 'Mehta', 'Desai', 'Reddy',
  'Nair', 'Menon', 'Iyer', 'Rao', 'Pillai', 'Das', 'Chatterjee', 'Mukherjee', 'Banerjee', 'Ghosh',
  'Shah', 'Modi', 'Malhotra', 'Kapoor', 'Chopra', 'Bhatia', 'Arora', 'Sethi', 'Khanna', 'Bansal'
]

function generateCandidate(index: number): CandidateData {
  const rollNumber = `TEST${String(index + 1).padStart(3, '0')}`
  const firstName = INDIAN_FIRST_NAMES[Math.floor(Math.random() * INDIAN_FIRST_NAMES.length)]
  const lastName = INDIAN_LAST_NAMES[Math.floor(Math.random() * INDIAN_LAST_NAMES.length)]
  const name = `${firstName} ${lastName}`
  const college = COLLEGES[Math.floor(Math.random() * COLLEGES.length)]
  const branch = BRANCHES[Math.floor(Math.random() * BRANCHES.length)]
  const section = SECTIONS[Math.floor(Math.random() * SECTIONS.length)]
  const year = GRADUATION_YEARS[Math.floor(Math.random() * GRADUATION_YEARS.length)]

  return {
    rollNumber,
    name,
    email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${index + 1}@student.example.com`,
    branch,
    section,
    graduationYear: year,
  }
}

async function main() {
  console.log('Starting seed process...')

  // Create default organization if not exists
  let organization = await prisma.organization.findFirst()
  if (!organization) {
    organization = await prisma.organization.create({
      data: {
        name: 'AssessFlow Demo Organization',
      },
    })
    console.log('Created organization:', organization.name)
  }

  // Create default admin account
  const adminPassword = await hashPassword('admin123')

  const existingAdmin = await prisma.admin.findFirst({
    where: { organizationId: organization!.id },
  })

  if (!existingAdmin) {
    await prisma.admin.create({
      data: {
        organizationId: organization!.id,
        email: 'admin@example.com',
        name: 'Demo Administrator',
        passwordHash: adminPassword,
        role: 'EXAM_ADMIN',
      },
    })
    console.log('Created admin account: admin@example.com / admin123')
  }

  // Create 250 candidates
  const candidates: CandidateData[] = []
  for (let i = 0; i < 250; i++) {
    candidates.push(generateCandidate(i))
  }

  console.log(`Generated ${candidates.length} candidate records`)

  // Create candidates in database
  let successCount = 0
  for (const candidate of candidates) {
    try {
      const tempPassword = `${candidate.rollNumber.toLowerCase()}123`
      const passwordHash = await hashPassword(tempPassword)

      await prisma.student.create({
        data: {
          organizationId: organization!.id,
          rollNumber: candidate.rollNumber,
          name: candidate.name,
          email: candidate.email,
          branch: candidate.branch,
          section: candidate.section,
          graduationYear: candidate.graduationYear,
          profile: {
            create: {
              passwordHash,
              isActive: true,
            },
          },
        },
      })
      successCount++
    } catch (error) {
      console.error(`Error creating candidate ${candidate.rollNumber}:`, error)
    }
  }

  console.log(`Successfully created ${successCount} candidates`)

  // Print sample credentials
  console.log('\n=== Sample Student Credentials ===')
  for (let i = 0; i < 5 && i < candidates.length; i++) {
    const c = candidates[i]
    console.log(`Roll: ${c.rollNumber}, Name: ${c.name}, Password: ${c.rollNumber.toLowerCase()}123`)
  }

  // Seed demo questions and live assessment if none exist
  const adminRecord = await prisma.admin.findFirst({
    where: { organizationId: organization!.id },
  })
  if (adminRecord) {
    const demoResult = await ensureDemoAssessmentAndQuestions(organization!.id, adminRecord.id)
    console.log('Demo assessment seed:', demoResult)
  }

  console.log('\nSeed process completed!')
}

main()
  .catch((error) => {
    console.error('Seed error:', error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })