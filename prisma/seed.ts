import { PrismaClient, Role, Program } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

const PASSWORD_HASH = bcrypt.hashSync('123', 10)

const DEPARTMENTS: Record<string, string> = {
  aib: 'Artificial Intelligence',
  chb: 'Chemical Engineering',
  ceb: 'Civil Engineering',
  csb: 'Computer Science',
  epb: 'Engineering Physics',
  eeb: 'Electrical Engineering',
  mcb: 'Maths & Computing',
  meb: 'Mechanical Engineering',
  mmb: 'Metallurgical Engineering',
}

async function main() {
  console.log('🌱 Starting seed...')

  // Clear existing data
  await prisma.workflowStep.deleteMany()
  await prisma.attachment.deleteMany()
  await prisma.request.deleteMany()
  await prisma.hODMapping.deleteMany()
  await prisma.course.deleteMany()
  await prisma.student.deleteMany()
  await prisma.user.deleteMany()

  console.log('✅ Cleared existing data')

  // ─────────────────────────────────────────────────────────────────
  // DEAN
  // ─────────────────────────────────────────────────────────────────
  const dean = await prisma.user.create({
    data: {
      name: 'Prof. Arun Mehta',
      email: 'dean.academics@iitrpr.ac.in',
      password: PASSWORD_HASH,
      role: Role.DEAN,
      department: 'Administration',
    },
  })

  // ─────────────────────────────────────────────────────────────────
  // DR ACADEMICS
  // ─────────────────────────────────────────────────────────────────
  const drAcademics = await prisma.user.create({
    data: {
      name: 'Dr. Priya Nair',
      email: 'admin.academics@iitrpr.ac.in',
      password: PASSWORD_HASH,
      role: Role.DR_ACADEMICS,
      department: 'Administration',
    },
  })

  // ─────────────────────────────────────────────────────────────────
  // SUPERINTENDENTS
  // ─────────────────────────────────────────────────────────────────
  const supt1 = await prisma.user.create({
    data: {
      name: 'Mr. Ramesh Verma',
      email: 'superintendent1@iitrpr.ac.in',
      password: PASSWORD_HASH,
      role: Role.SUPERINTENDENT,
      department: 'Administration',
    },
  })
  const supt2 = await prisma.user.create({
    data: {
      name: 'Ms. Kavya Reddy',
      email: 'superintendent2@iitrpr.ac.in',
      password: PASSWORD_HASH,
      role: Role.SUPERINTENDENT,
      department: 'Administration',
    },
  })

  // ─────────────────────────────────────────────────────────────────
  // JUNIOR ASSISTANTS
  // ─────────────────────────────────────────────────────────────────
  const ja1 = await prisma.user.create({
    data: {
      name: 'Mr. Suresh Patel',
      email: 'jr.assistant1@iitrpr.ac.in',
      password: PASSWORD_HASH,
      role: Role.JUNIOR_ASSISTANT,
      department: 'Administration',
    },
  })
  const ja2 = await prisma.user.create({
    data: {
      name: 'Ms. Meena Joshi',
      email: 'jr.assistant2@iitrpr.ac.in',
      password: PASSWORD_HASH,
      role: Role.JUNIOR_ASSISTANT,
      department: 'Administration',
    },
  })

  console.log('✅ Created admin staff (Dean, DR, Supts, JAs)')

  // ─────────────────────────────────────────────────────────────────
  // HODs for each department
  // ─────────────────────────────────────────────────────────────────
  const hodData = [
    { name: 'Prof. Rajesh Kumar', email: 'hod.cse@iitrpr.ac.in', dept: 'Computer Science' },
    { name: 'Prof. Anita Sharma', email: 'hod.ee@iitrpr.ac.in', dept: 'Electrical Engineering' },
    { name: 'Prof. Vivek Gupta', email: 'hod.me@iitrpr.ac.in', dept: 'Mechanical Engineering' },
    { name: 'Prof. Sunita Singh', email: 'hod.ce@iitrpr.ac.in', dept: 'Civil Engineering' },
    { name: 'Prof. Anil Bhatt', email: 'hod.ch@iitrpr.ac.in', dept: 'Chemical Engineering' },
    { name: 'Prof. Neha Mishra', email: 'hod.ai@iitrpr.ac.in', dept: 'Artificial Intelligence' },
    { name: 'Prof. Ravi Tiwari', email: 'hod.mc@iitrpr.ac.in', dept: 'Maths & Computing' },
    { name: 'Prof. Deepak Jain', email: 'hod.ep@iitrpr.ac.in', dept: 'Engineering Physics' },
    { name: 'Prof. Pooja Yadav', email: 'hod.mm@iitrpr.ac.in', dept: 'Metallurgical Engineering' },
  ]

  const hods: Record<string, any> = {}
  for (const h of hodData) {
    const hod = await prisma.user.create({
      data: {
        name: h.name,
        email: h.email,
        password: PASSWORD_HASH,
        role: Role.HOD,
        department: h.dept,
      },
    })
    hods[h.dept] = hod

    // HOD mapping for all years
    for (const year of [2021, 2022, 2023, 2024]) {
      await prisma.hODMapping.create({
        data: {
          department: h.dept,
          year,
          hodId: hod.id,
        },
      })
    }
  }

  console.log('✅ Created HODs and HOD mappings')

  // ─────────────────────────────────────────────────────────────────
  // Faculty Advisors
  // ─────────────────────────────────────────────────────────────────
  const advisorData = [
    { name: 'Dr. Manish Sharma', email: 'manish.sharma@iitrpr.ac.in', dept: 'Computer Science' },
    { name: 'Dr. Preethi Nair', email: 'preethi.nair@iitrpr.ac.in', dept: 'Computer Science' },
    { name: 'Dr. Sanjay Mehta', email: 'sanjay.mehta@iitrpr.ac.in', dept: 'Electrical Engineering' },
    { name: 'Dr. Lalitha Rao', email: 'lalitha.rao@iitrpr.ac.in', dept: 'Mechanical Engineering' },
    { name: 'Dr. Kamal Singh', email: 'kamal.singh@iitrpr.ac.in', dept: 'Civil Engineering' },
    { name: 'Dr. Nandita Roy', email: 'nandita.roy@iitrpr.ac.in', dept: 'Artificial Intelligence' },
    { name: 'Dr. Suresh Garg', email: 'suresh.garg@iitrpr.ac.in', dept: 'Maths & Computing' },
    { name: 'Dr. Rekha Das', email: 'rekha.das@iitrpr.ac.in', dept: 'Metallurgical Engineering' },
  ]

  const advisors: any[] = []
  for (const a of advisorData) {
    const advisor = await prisma.user.create({
      data: {
        name: a.name,
        email: a.email,
        password: PASSWORD_HASH,
        role: Role.FACULTY_ADVISOR,
        department: a.dept,
      },
    })
    advisors.push(advisor)
  }

  console.log('✅ Created faculty advisors')

  // ─────────────────────────────────────────────────────────────────
  // Instructors
  // ─────────────────────────────────────────────────────────────────
  const instructorData = [
    { name: 'Dr. Amit Kumar', email: 'amit.kumar@iitrpr.ac.in', dept: 'Computer Science' },
    { name: 'Dr. Priya Patel', email: 'priya.patel@iitrpr.ac.in', dept: 'Computer Science' },
    { name: 'Dr. Rohit Verma', email: 'rohit.verma@iitrpr.ac.in', dept: 'Electrical Engineering' },
    { name: 'Dr. Sneha Gupta', email: 'sneha.gupta@iitrpr.ac.in', dept: 'Mechanical Engineering' },
    { name: 'Dr. Arjun Nair', email: 'arjun.nair@iitrpr.ac.in', dept: 'Civil Engineering' },
    { name: 'Dr. Meghna Srivastava', email: 'meghna.sri@iitrpr.ac.in', dept: 'Artificial Intelligence' },
    { name: 'Dr. Vikram Joshi', email: 'vikram.joshi@iitrpr.ac.in', dept: 'Maths & Computing' },
    { name: 'Dr. Pooja Iyer', email: 'pooja.iyer@iitrpr.ac.in', dept: 'Engineering Physics' },
    { name: 'Dr. Rajan Khanna', email: 'rajan.khanna@iitrpr.ac.in', dept: 'Chemical Engineering' },
    { name: 'Dr. Divya Bansal', email: 'divya.bansal@iitrpr.ac.in', dept: 'Metallurgical Engineering' },
  ]

  const instructors: any[] = []
  for (const i of instructorData) {
    const inst = await prisma.user.create({
      data: {
        name: i.name,
        email: i.email,
        password: PASSWORD_HASH,
        role: Role.INSTRUCTOR,
        department: i.dept,
      },
    })
    instructors.push(inst)
  }

  console.log('✅ Created instructors')

  // ─────────────────────────────────────────────────────────────────
  // Courses
  // ─────────────────────────────────────────────────────────────────
  const courseData = [
    { code: 'CS101', name: 'Introduction to Programming', dept: 'Computer Science', instrIdx: 0 },
    { code: 'CS201', name: 'Data Structures & Algorithms', dept: 'Computer Science', instrIdx: 1 },
    { code: 'CS301', name: 'Operating Systems', dept: 'Computer Science', instrIdx: 0 },
    { code: 'CS401', name: 'Machine Learning', dept: 'Computer Science', instrIdx: 1 },
    { code: 'EE101', name: 'Basic Electrical Engineering', dept: 'Electrical Engineering', instrIdx: 2 },
    { code: 'EE201', name: 'Signals & Systems', dept: 'Electrical Engineering', instrIdx: 2 },
    { code: 'ME101', name: 'Engineering Mechanics', dept: 'Mechanical Engineering', instrIdx: 3 },
    { code: 'ME201', name: 'Thermodynamics', dept: 'Mechanical Engineering', instrIdx: 3 },
    { code: 'AI101', name: 'Foundations of AI', dept: 'Artificial Intelligence', instrIdx: 5 },
    { code: 'AI201', name: 'Deep Learning', dept: 'Artificial Intelligence', instrIdx: 5 },
    { code: 'MA101', name: 'Calculus & Linear Algebra', dept: 'Maths & Computing', instrIdx: 6 },
    { code: 'PH101', name: 'Engineering Physics', dept: 'Engineering Physics', instrIdx: 7 },
  ]

  const courseMap: Record<string, any> = {}
  for (const c of courseData) {
    const course = await prisma.course.create({
      data: {
        courseCode: c.code,
        courseName: c.name,
        department: c.dept,
        instructorId: instructors[c.instrIdx]?.id,
      },
    })
    courseMap[c.code] = course
  }

  console.log('✅ Created courses')

  // ─────────────────────────────────────────────────────────────────
  // Students — 40+ across all departments and years
  // ─────────────────────────────────────────────────────────────────
  const studentData = [
    // Computer Science - 2023 batch
    { name: 'Aryan Singh', email: '2023csb1129+101@iitrpr.ac.in', entryNo: '2023csb1129', dept: 'Computer Science', year: 2023, advisorIdx: 0 },
    { name: 'Priya Sharma', email: '2023csb1102+102@iitrpr.ac.in', entryNo: '2023csb1102', dept: 'Computer Science', year: 2023, advisorIdx: 0 },
    { name: 'Rahul Gupta', email: '2023csb1145+103@iitrpr.ac.in', entryNo: '2023csb1145', dept: 'Computer Science', year: 2023, advisorIdx: 1 },
    // Computer Science - 2022 batch
    { name: 'Sneha Patel', email: '2022csb1001+104@iitrpr.ac.in', entryNo: '2022csb1001', dept: 'Computer Science', year: 2022, advisorIdx: 1 },
    { name: 'Vikram Kumar', email: '2022csb1022+105@iitrpr.ac.in', entryNo: '2022csb1022', dept: 'Computer Science', year: 2022, advisorIdx: 0 },
    // Computer Science - 2021 batch
    { name: 'Anitha Rao', email: '2021csb0987+106@iitrpr.ac.in', entryNo: '2021csb0987', dept: 'Computer Science', year: 2021, advisorIdx: 1 },
    // AI - 2022 batch
    { name: 'Rohan Mehta', email: '2022aib1034+201@iitrpr.ac.in', entryNo: '2022aib1034', dept: 'Artificial Intelligence', year: 2022, advisorIdx: 5 },
    { name: 'Kavya Nair', email: '2022aib1067+202@iitrpr.ac.in', entryNo: '2022aib1067', dept: 'Artificial Intelligence', year: 2022, advisorIdx: 5 },
    // AI - 2023 batch
    { name: 'Siddharth Jain', email: '2023aib1201+203@iitrpr.ac.in', entryNo: '2023aib1201', dept: 'Artificial Intelligence', year: 2023, advisorIdx: 5 },
    // EE - 2021 batch
    { name: 'Pooja Mishra', email: '2021eeb0987+301@iitrpr.ac.in', entryNo: '2021eeb0987', dept: 'Electrical Engineering', year: 2021, advisorIdx: 2 },
    { name: 'Ajay Verma', email: '2021eeb0934+302@iitrpr.ac.in', entryNo: '2021eeb0934', dept: 'Electrical Engineering', year: 2021, advisorIdx: 2 },
    // EE - 2022 batch
    { name: 'Nidhi Kumar', email: '2022eeb1023+303@iitrpr.ac.in', entryNo: '2022eeb1023', dept: 'Electrical Engineering', year: 2022, advisorIdx: 2 },
    // ME - 2023 batch
    { name: 'Arjun Reddy', email: '2023meb1101+401@iitrpr.ac.in', entryNo: '2023meb1101', dept: 'Mechanical Engineering', year: 2023, advisorIdx: 3 },
    { name: 'Sunita Rao', email: '2023meb1134+402@iitrpr.ac.in', entryNo: '2023meb1134', dept: 'Mechanical Engineering', year: 2023, advisorIdx: 3 },
    // ME - 2022 batch
    { name: 'Deepak Singh', email: '2022meb0912+403@iitrpr.ac.in', entryNo: '2022meb0912', dept: 'Mechanical Engineering', year: 2022, advisorIdx: 3 },
    // CE - 2023 batch
    { name: 'Meera Iyer', email: '2023ceb1089+501@iitrpr.ac.in', entryNo: '2023ceb1089', dept: 'Civil Engineering', year: 2023, advisorIdx: 4 },
    { name: 'Kiran Sharma', email: '2023ceb1112+502@iitrpr.ac.in', entryNo: '2023ceb1112', dept: 'Civil Engineering', year: 2023, advisorIdx: 4 },
    // CE - 2021 batch
    { name: 'Lakshmi Prasad', email: '2021ceb0867+503@iitrpr.ac.in', entryNo: '2021ceb0867', dept: 'Civil Engineering', year: 2021, advisorIdx: 4 },
    // Chemical - 2022 batch
    { name: 'Aditya Bhatt', email: '2022chb1045+601@iitrpr.ac.in', entryNo: '2022chb1045', dept: 'Chemical Engineering', year: 2022, advisorIdx: 0 },
    { name: 'Riya Joshi', email: '2022chb1078+602@iitrpr.ac.in', entryNo: '2022chb1078', dept: 'Chemical Engineering', year: 2022, advisorIdx: 0 },
    // Maths - 2023 batch
    { name: 'Gaurav Tiwari', email: '2023mcb1234+701@iitrpr.ac.in', entryNo: '2023mcb1234', dept: 'Maths & Computing', year: 2023, advisorIdx: 6 },
    { name: 'Pallavi Das', email: '2023mcb1267+702@iitrpr.ac.in', entryNo: '2023mcb1267', dept: 'Maths & Computing', year: 2023, advisorIdx: 6 },
    // Maths - 2022 batch
    { name: 'Rahul Srivastava', email: '2022mcb1089+703@iitrpr.ac.in', entryNo: '2022mcb1089', dept: 'Maths & Computing', year: 2022, advisorIdx: 6 },
    // EP - 2023 batch
    { name: 'Swati Khanna', email: '2023epb1056+801@iitrpr.ac.in', entryNo: '2023epb1056', dept: 'Engineering Physics', year: 2023, advisorIdx: 7 },
    { name: 'Nikhil Bansal', email: '2023epb1089+802@iitrpr.ac.in', entryNo: '2023epb1089', dept: 'Engineering Physics', year: 2023, advisorIdx: 7 },
    // MM - 2022 batch
    { name: 'Tania Gupta', email: '2022mmb1023+901@iitrpr.ac.in', entryNo: '2022mmb1023', dept: 'Metallurgical Engineering', year: 2022, advisorIdx: 7 },
    { name: 'Sandeep Yadav', email: '2022mmb1056+902@iitrpr.ac.in', entryNo: '2022mmb1056', dept: 'Metallurgical Engineering', year: 2022, advisorIdx: 7 },
    // MM - 2021 batch
    { name: 'Prateek Mishra', email: '2021mmb0923+903@iitrpr.ac.in', entryNo: '2021mmb0923', dept: 'Metallurgical Engineering', year: 2021, advisorIdx: 7 },
    // More CS students with +XYZ pattern
    { name: 'Harsha Vardhan', email: '2023csb1156+111@iitrpr.ac.in', entryNo: '2023csb1156', dept: 'Computer Science', year: 2023, advisorIdx: 0 },
    { name: 'Nisha Kulkarni', email: '2022csb1033+112@iitrpr.ac.in', entryNo: '2022csb1033', dept: 'Computer Science', year: 2022, advisorIdx: 1 },
    // More AI students
    { name: 'Varun Saxena', email: '2023aib1222+211@iitrpr.ac.in', entryNo: '2023aib1222', dept: 'Artificial Intelligence', year: 2023, advisorIdx: 5 },
    { name: 'Divya Chopra', email: '2022aib1078+212@iitrpr.ac.in', entryNo: '2022aib1078', dept: 'Artificial Intelligence', year: 2022, advisorIdx: 5 },
    // More EE students  
    { name: 'Rohit Pandit', email: '2023eeb1034+311@iitrpr.ac.in', entryNo: '2023eeb1034', dept: 'Electrical Engineering', year: 2023, advisorIdx: 2 },
    { name: 'Simran Batra', email: '2022eeb1067+312@iitrpr.ac.in', entryNo: '2022eeb1067', dept: 'Electrical Engineering', year: 2022, advisorIdx: 2 },
    // More ME students
    { name: 'Tarun Malhotra', email: '2021meb0845+411@iitrpr.ac.in', entryNo: '2021meb0845', dept: 'Mechanical Engineering', year: 2021, advisorIdx: 3 },
    // More CE students
    { name: 'Uma Shankar', email: '2022ceb1034+511@iitrpr.ac.in', entryNo: '2022ceb1034', dept: 'Civil Engineering', year: 2022, advisorIdx: 4 },
    // More CH students
    { name: 'Vijay Shetty', email: '2023chb1145+611@iitrpr.ac.in', entryNo: '2023chb1145', dept: 'Chemical Engineering', year: 2023, advisorIdx: 0 },
    // More MC students
    { name: 'Waqar Modi', email: '2021mcb0956+711@iitrpr.ac.in', entryNo: '2021mcb0956', dept: 'Maths & Computing', year: 2021, advisorIdx: 6 },
    // More EP students
    { name: 'Yasmin Khan', email: '2022epb1023+811@iitrpr.ac.in', entryNo: '2022epb1023', dept: 'Engineering Physics', year: 2022, advisorIdx: 7 },
    // More MM students
    { name: 'Zara Hussain', email: '2023mmb1078+911@iitrpr.ac.in', entryNo: '2023mmb1078', dept: 'Metallurgical Engineering', year: 2023, advisorIdx: 7 },
  ]

  const studentUsers: any[] = []
  for (const s of studentData) {
    const batchYear = s.year
    const currentYear = new Date().getFullYear()
    const yearOfStudy = Math.min(Math.max(1, currentYear - batchYear + 1), 4)
    const advisorForDept = advisors.find(a => a.department === s.dept) || advisors[s.advisorIdx]

    const user = await prisma.user.create({
      data: {
        name: s.name,
        email: s.email,
        password: PASSWORD_HASH,
        role: Role.STUDENT,
        department: s.dept,
        student: {
          create: {
            entryNo: s.entryNo,
            program: Program.BTECH,
            year: yearOfStudy,
            batch: batchYear,
            advisorId: advisorForDept?.id || null,
          },
        },
      },
      include: { student: true },
    })
    studentUsers.push(user)
  }

  console.log(`✅ Created ${studentUsers.length} students`)
  console.log('\n🎉 Seed completed successfully!\n')
  console.log('═══════════════════════════════════════════')
  console.log('📋 TEST ACCOUNTS (password: 123)')
  console.log('═══════════════════════════════════════════')
  console.log('\n👨‍🎓 SAMPLE STUDENTS:')
  console.log('  2023csb1129+101@iitrpr.ac.in  → CS Student 2023')
  console.log('  2022aib1034+201@iitrpr.ac.in  → AI Student 2022')
  console.log('  2021eeb0987+301@iitrpr.ac.in  → EE Student 2021')
  console.log('  2023meb1101+401@iitrpr.ac.in  → ME Student 2023')
  console.log('\n👨‍🏫 INSTRUCTORS:')
  console.log('  amit.kumar@iitrpr.ac.in       → CS Instructor')
  console.log('  meghna.sri@iitrpr.ac.in       → AI Instructor')
  console.log('\n🧑‍💼 ADVISORS:')
  console.log('  manish.sharma@iitrpr.ac.in    → CS Advisor')
  console.log('  nandita.roy@iitrpr.ac.in      → AI Advisor')
  console.log('\n📊 HODs:')
  console.log('  hod.cse@iitrpr.ac.in          → CS HOD')
  console.log('  hod.ee@iitrpr.ac.in           → EE HOD')
  console.log('\n🏛️ ACADEMIC SECTION:')
  console.log('  jr.assistant1@iitrpr.ac.in    → Junior Assistant')
  console.log('  superintendent1@iitrpr.ac.in  → Superintendent')
  console.log('  admin.academics@iitrpr.ac.in  → DR Academics')
  console.log('  dean.academics@iitrpr.ac.in   → Dean')
  console.log('═══════════════════════════════════════════\n')
}

main()
  .catch(e => {
    console.error('❌ Seed failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
