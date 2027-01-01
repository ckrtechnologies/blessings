// Centre-wide mock dataset (fictional). Every domain reads it through its own data/ layer.
// Fee slabs come from the client's handwritten rate sheet (hours per day, billed monthly — assumption to confirm).

export const centre = {
  name: 'Blessings — Center for Special Education',
  short: 'Blessings',
  tagline: 'A Ray of Hope',
  address: '251-R, Model Town, Karnal 132001 (Haryana)',
  phone: '+91 72062 02044',
  phoneDisplay: '+91 72062 02044 · +91 86070 41609',
  email: 'blessingskarnal@gmail.com',
  head: 'Ms Maninder Kaur',
  gstin: 'Not applicable (to confirm)',
  services: ['Autism Spectrum Disorder', 'ADHD', 'Learning Disability', 'Global developmental delay', 'Speech and language delay', 'Cerebral Palsy', 'Down Syndrome'],
};

export const feeSlabs = [
  { id: 's1', hours: 1, fee: 11000 }, { id: 's2', hours: 1.5, fee: 16500 },
  { id: 's3', hours: 2, fee: 22000 }, { id: 's4', hours: 2.5, fee: 27000 },
  { id: 's5', hours: 3, fee: 32000 }, { id: 's6', hours: 3.5, fee: 37000 },
  { id: 's7', hours: 4, fee: 42000 }, { id: 's8', hours: 4.5, fee: 47000 },
  { id: 's9', hours: 5, fee: 51000, flag: 'To confirm (pattern suggests ₹52,000)' },
  { id: 's10', hours: 5.5, fee: 57000 }, { id: 's11', hours: 6, fee: 62000 },
];
export const slabFor = (h) => feeSlabs.find((s) => s.hours === h);

export const therapyTypes = [
  { id: 'speech', name: 'Speech Therapy', short: 'Speech', active: true, students: 7 },
  { id: 'ot', name: 'Occupational Therapy', short: 'OT', active: true, students: 5 },
  { id: 'behaviour', name: 'Behaviour Therapy', short: 'Behaviour', active: true, students: 6 },
  { id: 'special', name: 'Special Education', short: 'Special Ed', active: true, students: 8 },
  { id: 'remedial', name: 'Remedial Classes', short: 'Remedial', active: true, students: 3 },
  { id: 'sensory', name: 'Sensory Integration', short: 'Sensory', active: false, students: 0 },
];

export const therapists = [
  { id: 'th1', name: 'Ms Ritu Sharma', phone: '+91 98120 44871', speciality: 'Speech Therapy', since: '2021', students: 6, hoursMonth: 212, status: 'Active' },
  { id: 'th2', name: 'Ms Pooja Arora', phone: '+91 94160 22356', speciality: 'Occupational Therapy', since: '2022', students: 5, hoursMonth: 184, status: 'Active' },
  { id: 'th3', name: 'Mr Gurpreet Singh', phone: '+91 99960 71203', speciality: 'Behaviour Therapy', since: '2020', students: 5, hoursMonth: 176, status: 'Active' },
  { id: 'th4', name: 'Ms Neha Kamboj', phone: '+91 98963 50418', speciality: 'Special Education', since: '2019', students: 6, hoursMonth: 220, status: 'Active' },
  { id: 'th5', name: 'Ms Simran Kaur', phone: '+91 70157 88402', speciality: 'Remedial Classes', since: '2023', students: 3, hoursMonth: 96, status: 'Active' },
  { id: 'th6', name: 'Ms Anjali Verma', phone: '+91 93155 60927', speciality: 'Speech & OT', since: '2024', students: 4, hoursMonth: 128, status: 'On leave' },
];
export const therapistById = (id) => therapists.find((t) => t.id === id);

const kid = (o) => ({ ...o, fee: slabFor(o.hours).fee });
export const students = [
  kid({ id: 'c01', adm: 'BLS-2025-031', name: 'Aarav Malhotra', age: 6, gender: 'Boy', parent: 'Neha Malhotra', relation: 'Mother', phone: '+91 98123 45670', area: 'Sector 13, Urban Estate', concern: 'Speech delay', therapies: [{ t: 'speech', th: 'th1' }, { t: 'behaviour', th: 'th3' }], hours: 2, discount: 0, status: 'Active', since: '2025-06-02', dues: 22000, overdueDays: 0 }),
  kid({ id: 'c02', adm: 'BLS-2025-034', name: 'Myra Bansal', age: 5, gender: 'Girl', parent: 'Rohit Bansal', relation: 'Father', phone: '+91 94162 30981', area: 'Model Town', concern: 'Sensory needs', therapies: [{ t: 'ot', th: 'th2' }], hours: 1.5, discount: 0, status: 'Active', since: '2025-07-14', dues: 0, overdueDays: 0 }),
  kid({ id: 'c03', adm: 'BLS-2024-018', name: 'Kabir Chawla', age: 8, gender: 'Boy', parent: 'Simran Chawla', relation: 'Mother', phone: '+91 99915 64302', area: 'Prem Nagar', concern: 'Attention difficulty', therapies: [{ t: 'behaviour', th: 'th3' }, { t: 'special', th: 'th4' }], hours: 3, discount: 2000, status: 'Active', since: '2024-04-08', dues: 60000, overdueDays: 34 }),
  kid({ id: 'c04', adm: 'BLS-2025-040', name: 'Ishaan Goyal', age: 4, gender: 'Boy', parent: 'Priya Goyal', relation: 'Mother', phone: '+91 98960 11245', area: 'Sector 6', concern: 'Speech delay', therapies: [{ t: 'speech', th: 'th1' }], hours: 1, discount: 0, status: 'Active', since: '2025-09-01', dues: 11000, overdueDays: 0 }),
  kid({ id: 'c05', adm: 'BLS-2024-022', name: 'Anaya Sethi', age: 9, gender: 'Girl', parent: 'Vikas Sethi', relation: 'Father', phone: '+91 97292 58410', area: 'Ram Nagar', concern: 'Learning difficulty', therapies: [{ t: 'remedial', th: 'th5' }, { t: 'special', th: 'th4' }], hours: 2.5, discount: 0, status: 'Active', since: '2024-06-17', dues: 27000, overdueDays: 12 }),
  kid({ id: 'c06', adm: 'BLS-2025-045', name: 'Vihaan Gupta', age: 7, gender: 'Boy', parent: 'Ankita Gupta', relation: 'Mother', phone: '+91 81689 32075', area: 'Sector 32', concern: 'Developmental delay', therapies: [{ t: 'special', th: 'th4' }, { t: 'ot', th: 'th2' }, { t: 'speech', th: 'th6' }], hours: 4, discount: 0, status: 'Active', since: '2025-10-06', dues: 0, overdueDays: 0 }),
  kid({ id: 'c07', adm: 'BLS-2023-009', name: 'Saanvi Mehta', age: 10, gender: 'Girl', parent: 'Rajesh Mehta', relation: 'Father', phone: '+91 94667 10293', area: 'Kunjpura Road', concern: 'Learning difficulty', therapies: [{ t: 'remedial', th: 'th5' }], hours: 1, discount: 1000, status: 'Paused', since: '2023-08-21', dues: 0, overdueDays: 0 }),
  kid({ id: 'c08', adm: 'BLS-2025-049', name: 'Reyansh Kalra', age: 5, gender: 'Boy', parent: 'Mansi Kalra', relation: 'Mother', phone: '+91 98126 77031', area: 'Mughal Canal', concern: 'Speech delay', therapies: [{ t: 'speech', th: 'th1' }, { t: 'ot', th: 'th2' }], hours: 2, discount: 0, status: 'Active', since: '2025-11-03', dues: 22000, overdueDays: 0 }),
  kid({ id: 'c09', adm: 'BLS-2024-027', name: 'Tanvi Ahuja', age: 6, gender: 'Girl', parent: 'Deepak Ahuja', relation: 'Father', phone: '+91 99919 40562', area: 'Sector 9', concern: 'Attention difficulty', therapies: [{ t: 'behaviour', th: 'th3' }], hours: 1.5, discount: 0, status: 'Active', since: '2024-09-09', dues: 16500, overdueDays: 21 }),
  kid({ id: 'c10', adm: 'BLS-2025-052', name: 'Arjun Dhiman', age: 11, gender: 'Boy', parent: 'Sunita Dhiman', relation: 'Mother', phone: '+91 70159 23384', area: 'Nirmal Kutia', concern: 'Learning difficulty', therapies: [{ t: 'special', th: 'th4' }], hours: 2, discount: 0, status: 'Active', since: '2025-11-17', dues: 0, overdueDays: 0 }),
  kid({ id: 'c11', adm: 'BLS-2023-004', name: 'Kiara Sachdeva', age: 7, gender: 'Girl', parent: 'Harpreet Sachdeva', relation: 'Mother', phone: '+91 98965 08817', area: 'Sector 7', concern: 'Developmental delay', therapies: [{ t: 'special', th: 'th4' }, { t: 'speech', th: 'th6' }], hours: 3, discount: 0, status: 'Discharged', since: '2023-05-02', dues: 0, overdueDays: 0 }),
  kid({ id: 'c12', adm: 'BLS-2025-055', name: 'Rudra Batra', age: 3, gender: 'Boy', parent: 'Kavya Batra', relation: 'Mother', phone: '+91 81682 55190', area: 'Defence Colony', concern: 'Speech delay', therapies: [{ t: 'speech', th: 'th1' }, { t: 'behaviour', th: 'th3' }], hours: 1.5, discount: 0, status: 'Active', since: '2025-11-24', dues: 16500, overdueDays: 0 }),
  kid({ id: 'c13', adm: 'BLS-2025-056', name: 'Aarohi Verma', age: 5, gender: 'Girl', parent: 'Sonal Verma', relation: 'Mother', phone: '+91 98120 10013', area: 'Sector 13', concern: 'Speech delay', therapies: [{ t: 'speech', th: 'th1' }], hours: 1, discount: 0, status: 'Active', since: '2025-11-28', dues: 11000, overdueDays: 0 }),
  kid({ id: 'c14', adm: 'BLS-2025-057', name: 'Kushagra Sharma', age: 7, gender: 'Boy', parent: 'Amit Sharma', relation: 'Father', phone: '+91 98120 10014', area: 'Model Town', concern: 'Sensory needs', therapies: [{ t: 'ot', th: 'th2' }, { t: 'behaviour', th: 'th3' }], hours: 2, discount: 0, status: 'Active', since: '2025-12-01', dues: 0, overdueDays: 0 }),
  kid({ id: 'c15', adm: 'BLS-2025-058', name: 'Vanya Malhotra', age: 4, gender: 'Girl', parent: 'Ritu Malhotra', relation: 'Mother', phone: '+91 98120 10015', area: 'Sector 6', concern: 'Speech delay', therapies: [{ t: 'speech', th: 'th1' }], hours: 1.5, discount: 0, status: 'Active', since: '2025-12-03', dues: 16500, overdueDays: 0 }),
  kid({ id: 'c16', adm: 'BLS-2025-059', name: 'Reyan Khatri', age: 8, gender: 'Boy', parent: 'Pooja Khatri', relation: 'Mother', phone: '+91 98120 10016', area: 'Prem Nagar', concern: 'Attention difficulty', therapies: [{ t: 'behaviour', th: 'th3' }, { t: 'special', th: 'th4' }], hours: 3, discount: 1000, status: 'Active', since: '2025-12-05', dues: 31000, overdueDays: 5 }),
  kid({ id: 'c17', adm: 'BLS-2025-060', name: 'Mysha Jindal', age: 6, gender: 'Girl', parent: 'Anjali Jindal', relation: 'Mother', phone: '+91 98120 10017', area: 'Sector 9', concern: 'Sensory needs', therapies: [{ t: 'ot', th: 'th2' }], hours: 1.5, discount: 0, status: 'Active', since: '2025-12-06', dues: 0, overdueDays: 0 }),
  kid({ id: 'c18', adm: 'BLS-2025-061', name: 'Aarush Garg', age: 9, gender: 'Boy', parent: 'Sanjay Garg', relation: 'Father', phone: '+91 98120 10018', area: 'Ram Nagar', concern: 'Learning difficulty', therapies: [{ t: 'remedial', th: 'th5' }, { t: 'special', th: 'th4' }], hours: 2.5, discount: 0, status: 'Active', since: '2025-12-08', dues: 27000, overdueDays: 0 }),
  kid({ id: 'c19', adm: 'BLS-2025-062', name: 'Tanmay Kapoor', age: 5, gender: 'Boy', parent: 'Shweta Kapoor', relation: 'Mother', phone: '+91 98120 10019', area: 'Sector 14', concern: 'Speech delay', therapies: [{ t: 'speech', th: 'th1' }, { t: 'ot', th: 'th2' }], hours: 2, discount: 0, status: 'Active', since: '2025-12-10', dues: 22000, overdueDays: 0 }),
  kid({ id: 'c20', adm: 'BLS-2025-063', name: 'Anika Chopra', age: 6, gender: 'Girl', parent: 'Divya Chopra', relation: 'Mother', phone: '+91 98120 10020', area: 'Urban Estate', concern: 'Developmental delay', therapies: [{ t: 'special', th: 'th4' }, { t: 'speech', th: 'th6' }], hours: 3, discount: 0, status: 'Active', since: '2025-12-12', dues: 0, overdueDays: 0 }),
  kid({ id: 'c21', adm: 'BLS-2025-064', name: 'Vivaan Gill', age: 4, gender: 'Boy', parent: 'Simran Gill', relation: 'Mother', phone: '+91 98120 10021', area: 'Sector 7', concern: 'Speech delay', therapies: [{ t: 'speech', th: 'th1' }], hours: 1, discount: 0, status: 'Active', since: '2025-12-14', dues: 11000, overdueDays: 0 }),
  kid({ id: 'c22', adm: 'BLS-2025-065', name: 'Ananya Sethi', age: 7, gender: 'Girl', parent: 'Kavita Sethi', relation: 'Mother', phone: '+91 98120 10022', area: 'Sector 32', concern: 'Learning difficulty', therapies: [{ t: 'remedial', th: 'th5' }], hours: 1.5, discount: 0, status: 'Active', since: '2025-12-15', dues: 0, overdueDays: 0 }),
  kid({ id: 'c23', adm: 'BLS-2025-066', name: 'Ishaan Thakur', age: 8, gender: 'Boy', parent: 'Meenakshi Thakur', relation: 'Mother', phone: '+91 98120 10023', area: 'Mughal Canal', concern: 'Attention difficulty', therapies: [{ t: 'behaviour', th: 'th3' }, { t: 'ot', th: 'th2' }], hours: 2, discount: 0, status: 'Active', since: '2025-12-16', dues: 22000, overdueDays: 10 }),
  kid({ id: 'c24', adm: 'BLS-2025-067', name: 'Kiara Bedi', age: 5, gender: 'Girl', parent: 'Ritu Bedi', relation: 'Mother', phone: '+91 98120 10024', area: 'Kunjpura Road', concern: 'Speech delay', therapies: [{ t: 'speech', th: 'th1' }], hours: 1, discount: 0, status: 'Active', since: '2025-12-18', dues: 11000, overdueDays: 0 }),
  kid({ id: 'c25', adm: 'BLS-2025-068', name: 'Atharv Menon', age: 10, gender: 'Boy', parent: 'Deepa Menon', relation: 'Mother', phone: '+91 98120 10025', area: 'Nirmal Kutia', concern: 'Developmental delay', therapies: [{ t: 'special', th: 'th4' }, { t: 'ot', th: 'th2' }], hours: 3.5, discount: 2000, status: 'Active', since: '2025-12-19', dues: 0, overdueDays: 0 }),
  kid({ id: 'c26', adm: 'BLS-2025-069', name: 'Saanvi Oberoi', age: 6, gender: 'Girl', parent: 'Nandini Oberoi', relation: 'Mother', phone: '+91 98120 10026', area: 'Model Town', concern: 'Sensory needs', therapies: [{ t: 'ot', th: 'th2' }], hours: 1.5, discount: 0, status: 'Active', since: '2025-12-20', dues: 16500, overdueDays: 0 }),
  kid({ id: 'c27', adm: 'BLS-2025-070', name: 'Vihaan Ahluwalia', age: 7, gender: 'Boy', parent: 'Shalini Ahluwalia', relation: 'Mother', phone: '+91 98120 10027', area: 'Sector 13', concern: 'Behavioural support', therapies: [{ t: 'behaviour', th: 'th3' }, { t: 'speech', th: 'th1' }], hours: 2, discount: 0, status: 'Active', since: '2025-12-21', dues: 0, overdueDays: 0 }),
  kid({ id: 'c28', adm: 'BLS-2025-071', name: 'Ira Chauhan', age: 5, gender: 'Girl', parent: 'Pallavi Chauhan', relation: 'Mother', phone: '+91 98120 10028', area: 'Sector 6', concern: 'Speech delay', therapies: [{ t: 'speech', th: 'th6' }], hours: 1, discount: 0, status: 'Active', since: '2025-12-22', dues: 11000, overdueDays: 0 }),
  kid({ id: 'c29', adm: 'BLS-2025-072', name: 'Dhruv Kashyap', age: 9, gender: 'Boy', parent: 'Sunita Kashyap', relation: 'Mother', phone: '+91 98120 10029', area: 'Prem Nagar', concern: 'Learning difficulty', therapies: [{ t: 'remedial', th: 'th5' }, { t: 'special', th: 'th4' }], hours: 2.5, discount: 0, status: 'Active', since: '2025-12-23', dues: 27000, overdueDays: 14 }),
  kid({ id: 'c30', adm: 'BLS-2025-073', name: 'Rhea Duggal', age: 4, gender: 'Girl', parent: 'Anjali Duggal', relation: 'Mother', phone: '+91 98120 10030', area: 'Defence Colony', concern: 'Sensory needs', therapies: [{ t: 'ot', th: 'th2' }], hours: 1.5, discount: 0, status: 'Active', since: '2025-12-24', dues: 0, overdueDays: 0 }),
  kid({ id: 'c31', adm: 'BLS-2025-074', name: 'Ayaan Sodhi', age: 8, gender: 'Boy', parent: 'Harpreet Sodhi', relation: 'Father', phone: '+91 98120 10031', area: 'Sector 9', concern: 'Attention difficulty', therapies: [{ t: 'behaviour', th: 'th3' }, { t: 'special', th: 'th4' }], hours: 2, discount: 0, status: 'Active', since: '2025-12-25', dues: 22000, overdueDays: 0 }),
  kid({ id: 'c32', adm: 'BLS-2025-075', name: 'Pari Tandon', age: 6, gender: 'Girl', parent: 'Seema Tandon', relation: 'Mother', phone: '+91 98120 10032', area: 'Ram Nagar', concern: 'Speech delay', therapies: [{ t: 'speech', th: 'th1' }], hours: 1, discount: 0, status: 'Active', since: '2025-12-26', dues: 11000, overdueDays: 0 }),
  kid({ id: 'c33', adm: 'BLS-2025-076', name: 'Rudra Mahajan', age: 7, gender: 'Boy', parent: 'Rashmi Mahajan', relation: 'Mother', phone: '+91 98120 10033', area: 'Sector 14', concern: 'Developmental delay', therapies: [{ t: 'special', th: 'th4' }, { t: 'ot', th: 'th2' }, { t: 'speech', th: 'th1' }], hours: 4, discount: 0, status: 'Active', since: '2025-12-27', dues: 0, overdueDays: 0 }),
  kid({ id: 'c34', adm: 'BLS-2025-077', name: 'Naira Kohli', age: 5, gender: 'Girl', parent: 'Preeti Kohli', relation: 'Mother', phone: '+91 98120 10034', area: 'Sector 32', concern: 'Speech delay', therapies: [{ t: 'speech', th: 'th1' }], hours: 1.5, discount: 0, status: 'Active', since: '2025-12-28', dues: 16500, overdueDays: 0 }),
  kid({ id: 'c35', adm: 'BLS-2025-078', name: 'Devansh Chawla', age: 10, gender: 'Boy', parent: 'Kiran Chawla', relation: 'Mother', phone: '+91 98120 10035', area: 'Mughal Canal', concern: 'Learning difficulty', therapies: [{ t: 'remedial', th: 'th5' }], hours: 2, discount: 1000, status: 'Paused', since: '2025-12-29', dues: 0, overdueDays: 0 }),
  kid({ id: 'c36', adm: 'BLS-2025-079', name: 'Zoya Trehan', age: 4, gender: 'Girl', parent: 'Sonia Trehan', relation: 'Mother', phone: '+91 98120 10036', area: 'Sector 7', concern: 'Sensory needs', therapies: [{ t: 'ot', th: 'th2' }], hours: 1, discount: 0, status: 'Active', since: '2025-12-30', dues: 11000, overdueDays: 0 }),
  kid({ id: 'c37', adm: 'BLS-2025-080', name: 'Lakshya Puri', age: 8, gender: 'Boy', parent: 'Vandana Puri', relation: 'Mother', phone: '+91 98120 10037', area: 'Model Town', concern: 'Attention difficulty', therapies: [{ t: 'behaviour', th: 'th3' }, { t: 'special', th: 'th4' }], hours: 3, discount: 0, status: 'Active', since: '2025-12-31', dues: 32000, overdueDays: 0 }),
  kid({ id: 'c38', adm: 'BLS-2026-001', name: 'Avni Bhardwaj', age: 6, gender: 'Girl', parent: 'Rekha Bhardwaj', relation: 'Mother', phone: '+91 98120 10038', area: 'Sector 13', concern: 'Speech delay', therapies: [{ t: 'speech', th: 'th1' }, { t: 'ot', th: 'th2' }], hours: 2, discount: 0, status: 'Active', since: '2026-01-02', dues: 0, overdueDays: 0 }),
  kid({ id: 'c39', adm: 'BLS-2026-002', name: 'Parth Grover', age: 7, gender: 'Boy', parent: 'Monika Grover', relation: 'Mother', phone: '+91 98120 10039', area: 'Sector 6', concern: 'Behavioural support', therapies: [{ t: 'behaviour', th: 'th3' }], hours: 1.5, discount: 0, status: 'Active', since: '2026-01-03', dues: 16500, overdueDays: 0 }),
  kid({ id: 'c40', adm: 'BLS-2026-003', name: 'Kyra Kalra', age: 5, gender: 'Girl', parent: 'Alka Kalra', relation: 'Mother', phone: '+91 98120 10040', area: 'Prem Nagar', concern: 'Speech delay', therapies: [{ t: 'speech', th: 'th6' }], hours: 1, discount: 0, status: 'Active', since: '2026-01-05', dues: 11000, overdueDays: 0 }),
  kid({ id: 'c41', adm: 'BLS-2026-004', name: 'Samarth Rawat', age: 9, gender: 'Boy', parent: 'Geeta Rawat', relation: 'Mother', phone: '+91 98120 10041', area: 'Kunjpura Road', concern: 'Learning difficulty', therapies: [{ t: 'remedial', th: 'th5' }, { t: 'special', th: 'th4' }], hours: 2.5, discount: 0, status: 'Active', since: '2026-01-06', dues: 0, overdueDays: 0 }),
  kid({ id: 'c42', adm: 'BLS-2026-005', name: 'Inaya Bakshi', age: 4, gender: 'Girl', parent: 'Nidhi Bakshi', relation: 'Mother', phone: '+91 98120 10042', area: 'Defence Colony', concern: 'Sensory needs', therapies: [{ t: 'ot', th: 'th2' }], hours: 1.5, discount: 0, status: 'Active', since: '2026-01-08', dues: 16500, overdueDays: 0 }),
  kid({ id: 'c43', adm: 'BLS-2026-006', name: 'Aaravinder Singh', age: 6, gender: 'Boy', parent: 'Harjinder Singh', relation: 'Father', phone: '+91 98120 10043', area: 'Sector 9', concern: 'Speech delay', therapies: [{ t: 'speech', th: 'th1' }, { t: 'behaviour', th: 'th3' }], hours: 2, discount: 0, status: 'Active', since: '2026-01-10', dues: 22000, overdueDays: 0 }),
  kid({ id: 'c44', adm: 'BLS-2026-007', name: 'Mishka Arora', age: 8, gender: 'Girl', parent: 'Neetu Arora', relation: 'Mother', phone: '+91 98120 10044', area: 'Nirmal Kutia', concern: 'Developmental delay', therapies: [{ t: 'special', th: 'th4' }, { t: 'ot', th: 'th2' }], hours: 3, discount: 0, status: 'Active', since: '2026-01-12', dues: 0, overdueDays: 0 }),
  kid({ id: 'c45', adm: 'BLS-2026-008', name: 'Yugveer Sharma', age: 5, gender: 'Boy', parent: 'Manju Sharma', relation: 'Mother', phone: '+91 98120 10045', area: 'Sector 14', concern: 'Speech delay', therapies: [{ t: 'speech', th: 'th1' }], hours: 1, discount: 0, status: 'Active', since: '2026-01-14', dues: 11000, overdueDays: 0 }),
  kid({ id: 'c46', adm: 'BLS-2026-009', name: 'Siya Malhotra', age: 7, gender: 'Girl', parent: 'Priyanka Malhotra', relation: 'Mother', phone: '+91 98120 10046', area: 'Urban Estate', concern: 'Attention difficulty', therapies: [{ t: 'behaviour', th: 'th3' }, { t: 'remedial', th: 'th5' }], hours: 2, discount: 0, status: 'Active', since: '2026-01-15', dues: 22000, overdueDays: 8 }),
  kid({ id: 'c47', adm: 'BLS-2026-010', name: 'Pranav Khanna', age: 11, gender: 'Boy', parent: 'Rajeev Khanna', relation: 'Father', phone: '+91 98120 10047', area: 'Sector 32', concern: 'Learning difficulty', therapies: [{ t: 'special', th: 'th4' }, { t: 'remedial', th: 'th5' }], hours: 3, discount: 2000, status: 'Active', since: '2026-01-17', dues: 0, overdueDays: 0 }),
  kid({ id: 'c48', adm: 'BLS-2026-011', name: 'Diya Sachdeva', age: 6, gender: 'Girl', parent: 'komal Sachdeva', relation: 'Mother', phone: '+91 98120 10048', area: 'Mughal Canal', concern: 'Sensory needs', therapies: [{ t: 'ot', th: 'th2' }, { t: 'speech', th: 'th1' }], hours: 2, discount: 0, status: 'Active', since: '2026-01-18', dues: 22000, overdueDays: 0 }),
  kid({ id: 'c49', adm: 'BLS-2026-012', name: 'Shaurya Vohra', age: 4, gender: 'Boy', parent: 'Meera Vohra', relation: 'Mother', phone: '+91 98120 10049', area: 'Sector 7', concern: 'Speech delay', therapies: [{ t: 'speech', th: 'th1' }], hours: 1.5, discount: 0, status: 'Active', since: '2026-01-20', dues: 16500, overdueDays: 0 }),
  kid({ id: 'c50', adm: 'BLS-2026-013', name: 'Navya Taneja', age: 7, gender: 'Girl', parent: 'Rashi Taneja', relation: 'Mother', phone: '+91 98120 10050', area: 'Model Town', concern: 'Developmental delay', therapies: [{ t: 'special', th: 'th4' }, { t: 'ot', th: 'th2' }], hours: 2.5, discount: 0, status: 'Active', since: '2026-01-22', dues: 0, overdueDays: 0 }),
];
export const studentById = (id) => students.find((s) => s.id === id);
export const therapyName = (id) => therapyTypes.find((t) => t.id === id)?.name || id;

// Monthly fee history for the parent preset child (Aarav): billed on the 1st, due on the 10th.
const months = ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'];
const modes = ['UPI · Razorpay', 'Cash', 'UPI · Razorpay', 'Card · Razorpay', 'UPI · Razorpay', 'Net banking · Razorpay'];
export const receiptsFor = (childId, fee) => months.map((m, i) => ({
  no: `BLS/2026-27/${String(118 + i * 37 + Number(childId.slice(1))).padStart(4, '0')}`,
  month: m, amount: fee, mode: modes[i], date: `${m}-0${3 + (i % 6)}`, txn: modes[i] === 'Cash' ? '—' : `pay_P${(9817 + i * 311) }Kx${i}Q`, by: modes[i] === 'Cash' ? 'Cash register · entered by super admin' : 'Online',
})).reverse();

export const duesFor = (child) => child.dues > 0
  ? [{ id: 'd-dec', month: '2026-12', title: 'Monthly therapy fee', hours: child.hours, amount: child.fee - child.discount, discount: child.discount, due: '2026-12-10', status: child.overdueDays ? 'Overdue' : 'Due' },
     ...(child.overdueDays > 30 ? [{ id: 'd-nov', month: '2026-11', title: 'Monthly therapy fee', hours: child.hours, amount: child.fee - child.discount, discount: child.discount, due: '2026-11-10', status: 'Overdue' }] : [])]
  : [];

// November 2026 attendance for a child (Mon–Sat sessions).
export const attendanceFor = (childId, planHours) => {
  const seed = Number(childId.slice(1));
  const out = [];
  for (let d = 1; d <= 30; d++) {
    const date = new Date(2026, 10, d);
    if (date.getDay() === 0) continue;
    const r = (d * 7 + seed * 3) % 23;
    const status = r === 0 ? 'Absent' : r === 5 ? 'Cancelled' : 'Attended';
    const hours = status === 'Attended' ? (r === 11 ? planHours - 0.5 : planHours) : 0;
    out.push({ date: `2026-11-${String(d).padStart(2, '0')}`, status, hours, therapist: 'th1' });
  }
  return out;
};

export const enquiries = [
  { id: 'E-120', child: 'Meher Grover', age: 5, parent: 'Tarun Grover', phone: '+91 98962 31457', concern: 'Attention difficulty', source: 'Walk-in', date: '2026-12-01', status: 'Appointment booked' , by: 'Ritika (Front desk)', followUp: '2026-12-02' },
  { id: 'E-119', child: 'Kian Arora', age: 3, parent: 'Bhavna Arora', phone: '+91 70157 82219', concern: 'Speech delay', source: 'Referral (doctor)', date: '2026-11-30', status: 'Appointment booked' , by: 'Ritika (Front desk)', followUp: '2026-12-04' },
  { id: 'E-118', child: 'Advik Rana', age: 4, parent: 'Shalini Rana', phone: '+91 98134 22091', concern: 'Speech delay', source: 'YouTube', date: '2026-11-29', status: 'New' , by: 'Ritika (Front desk)', followUp: '2026-12-01' },
  { id: 'E-117', child: 'Prisha Kapoor', age: 6, parent: 'Amit Kapoor', phone: '+91 94669 81273', concern: 'Attention difficulty', source: 'Instagram', date: '2026-11-28', status: 'Appointment booked' , by: 'Ritika (Front desk)', followUp: '2026-12-03' },
  { id: 'E-116', child: 'Dev Saini', age: 8, parent: 'Rekha Saini', phone: '+91 99910 37524', concern: 'Learning difficulty', source: 'Walk-in', date: '2026-11-27', status: 'Follow-up' , by: 'Ritika (Front desk)', followUp: '2026-11-30' },
  { id: 'E-115', child: 'Navya Jindal', age: 3, parent: 'Mohit Jindal', phone: '+91 70153 66410', concern: 'Speech delay', source: 'Referral (doctor)', date: '2026-11-25', status: 'Appointment booked' , by: 'Sonia (Front desk)', followUp: '2026-11-30' },
  { id: 'E-114', child: 'Yuvraj Sandhu', age: 5, parent: 'Jaspreet Sandhu', phone: '+91 98123 90547', concern: 'Sensory needs', source: 'YouTube', date: '2026-11-24', status: 'Converted' , by: 'Ritika (Front desk)', followUp: null },
  { id: 'E-113', child: 'Aadhya Singla', age: 7, parent: 'Nitin Singla', phone: '+91 81687 14306', concern: 'Developmental delay', source: 'Phone call', date: '2026-11-22', status: 'Follow-up' , by: 'Sonia (Front desk)', followUp: '2026-12-02' },
  { id: 'E-112', child: 'Ayaan Khurana', age: 9, parent: 'Ritu Khurana', phone: '+91 94160 58823', concern: 'Learning difficulty', source: 'Instagram', date: '2026-11-20', status: 'Not interested' , by: 'Ritika (Front desk)', followUp: null },
  { id: 'E-111', child: 'Sia Bhatia', age: 5, parent: 'Karan Bhatia', phone: '+91 99962 47180', concern: 'Speech delay', source: 'Referral (parent)', date: '2026-11-18', status: 'Converted' , by: 'Sonia (Front desk)', followUp: null },
];

export const payments = [
  { no: 'BLS/2026-27/0412', date: '2026-11-30', student: 'Myra Bansal', amount: 16500, mode: 'UPI', via: 'Razorpay', by: 'Online' },
  { no: 'BLS/2026-27/0411', date: '2026-11-30', student: 'Vihaan Gupta', amount: 42000, mode: 'Net banking', via: 'Razorpay', by: 'Online' },
  { no: 'BLS/2026-27/0410', date: '2026-11-30', student: 'Arjun Dhiman', amount: 22000, mode: 'Cash', via: 'Counter', by: 'Ritika (Front desk)' },
  { no: 'BLS/2026-27/0409', date: '2026-11-28', student: 'Saanvi Mehta', amount: 10000, mode: 'Cheque', via: 'Counter', by: 'Ritika (Front desk)' },
  { no: 'BLS/2026-27/0408', date: '2026-11-27', student: 'Reyansh Kalra', amount: 22000, mode: 'UPI', via: 'Counter QR', by: 'Sonia (Front desk)' },
  { no: 'BLS/2026-27/0407', date: '2026-11-26', student: 'Aarav Malhotra', amount: 22000, mode: 'UPI', via: 'Razorpay', by: 'Online' },
  { no: 'BLS/2026-27/0406', date: '2026-11-25', student: 'Anaya Sethi', amount: 27000, mode: 'Card', via: 'Razorpay', by: 'Online' },
  { no: 'BLS/2026-27/0405', date: '2026-11-22', student: 'Ishaan Goyal', amount: 11000, mode: 'Bank transfer', via: 'Counter', by: 'Sonia (Front desk)' },
  { no: 'BLS/2026-27/0404', date: '2026-11-20', student: 'Tanvi Ahuja', amount: 16500, mode: 'Cash', via: 'Counter', by: 'Ritika (Front desk)' },
  { no: 'BLS/2026-27/0403', date: '2026-11-18', student: 'Rudra Batra', amount: 5000, mode: 'UPI', via: 'Razorpay', by: 'Online' },
];

export const staff = [
  { id: 'u1', name: 'Ms Maninder Kaur', role: 'Super admin', email: 'maninder@blessings.in', avatar: 'owner', last: 'Today, 6:12 pm', status: 'Active' },
  { id: 'u2', name: 'Ritika Chauhan', role: 'Front desk', email: 'frontdesk@blessings.in', avatar: 'frontdesk', last: 'Today, 5:40 pm', status: 'Active' },
  { id: 'u3', name: 'Sonia Arora', role: 'Front desk (evening)', email: 'sonia@blessings.in', avatar: 'accounts', last: 'Yesterday, 7:05 pm', status: 'Active' },
];

export const collections = [
  { month: 'Jun 2026', online: 268000, offline: 121000 }, { month: 'Jul 2026', online: 281000, offline: 117500 },
  { month: 'Aug 2026', online: 296500, offline: 104000 }, { month: 'Sep 2026', online: 312000, offline: 98000 },
  { month: 'Oct 2026', online: 327500, offline: 92500 }, { month: 'Nov 2026', online: 341000, offline: 88500 },
];

// Locked roadmap items (shown, not usable): from User Stories v1.3 "Not included" / Phase 2–3 lists.
export const roadmap = {
  p2: ['Fee reminders', 'Session schedule', 'Admission enquiry from app', 'Progress notes', "Today's schedule", 'Session notes', 'Plan / therapist change from a date', 'WhatsApp & email receipts', 'Receipt cancellation', 'Refunds', 'Weekly timetable', 'Audit trail', 'Therapist-wise reports', 'Assessments & IEP'],
  p3: ['Website & assessment booking', 'WhatsApp bot', 'Online consultations', 'Parent courses (LMS)', 'Digital marketing'],
};

// ---------- v1.1 additions: progress, Learn videos, appointments, front desk ----------
export const ratingScale = ['Not started', 'Emerging', 'Progressing', 'Achieved'];

// Goal library per therapy type (super admin maintains; therapists pick from it).
export const goalLibrary = {
  speech: ['Uses 2-word phrases to ask for needs', 'Names 20 everyday objects', 'Answers simple "what" questions', 'Imitates 5 consonant sounds', 'Takes turns in a short conversation'],
  behaviour: ['Sits at the table for 10 minutes', 'Follows a 2-step instruction', 'Waits for a turn without a tantrum', 'Transitions between activities with one prompt', 'Uses a calm-down strategy when upset'],
  ot: ['Holds a crayon with a tripod grasp', 'Buttons and unbuttons a shirt', 'Cuts along a straight line', 'Tolerates different food textures', 'Climbs stairs with alternate feet'],
  special: ['Matches and sorts by colour and shape', 'Recognises letters A–Z', 'Counts objects up to 20', 'Writes own name', 'Completes a 3-step routine independently'],
  remedial: ['Reads 3-letter words', 'Adds and subtracts within 20', 'Writes a 3-sentence paragraph', 'Reads a short passage with understanding', 'Copies from the board without errors'],
  sensory: ['Tolerates loud sounds for 5 minutes', 'Accepts light touch on hands'],
};

// Goals for a child: the first 3 goals of each of the child's therapies, rated Sep → Nov 2026.
export const goalsFor = (child) => child.therapies.flatMap((t, ti) => (goalLibrary[t.t] || []).slice(0, 3).map((g, gi) => {
  const base = (Number(child.id.slice(1)) + ti + gi) % 3;
  const hist = [base, Math.min(3, base + (gi % 2)), Math.min(3, base + 1 + (gi === 0 ? 1 : 0))];
  return { id: `${child.id}-${t.t}-${gi}`, therapy: t.t, therapist: t.th, goal: g, history: [{ month: '2026-09', r: hist[0] }, { month: '2026-10', r: hist[1] }, { month: '2026-11', r: hist[2] }] };
}));

export const sessionNotes = [
  { date: '2026-11-30', th: 'th1', note: 'Used "more juice" and "open door" today without prompting. Practise naming fruits at home.' },
  { date: '2026-11-28', th: 'th3', note: 'Sat at the table for 8 minutes with a visual timer. Good progress on waiting for turns.' },
  { date: '2026-11-27', th: 'th1', note: 'Imitated /p/, /b/ and /m/ clearly. Struggled with /k/ — try the mirror game at home.' },
  { date: '2026-11-25', th: 'th3', note: 'Two short tantrums at transition time; settled with the first-then board.' },
  { date: '2026-11-24', th: 'th1', note: 'Answered 4 out of 6 "what" questions with picture support.' },
  { date: '2026-11-21', th: 'th3', note: 'Followed 2-step instructions in 7 of 10 tries. Please praise immediately at home.' },
  { date: '2026-11-19', th: 'th1', note: 'Calm and focused session. Named 14 objects from the picture book.' },
];

export const progressReports = [
  { id: 'PR-1126', child: 'c01', month: '2026-11', by: 'th1', status: 'Submitted', submitted: '2026-11-29' },
  { id: 'PR-1125', child: 'c03', month: '2026-11', by: 'th3', status: 'Submitted', submitted: '2026-11-29' },
  { id: 'PR-1124', child: 'c04', month: '2026-11', by: 'th1', status: 'Draft', submitted: null },
  { id: 'PR-1123', child: 'c05', month: '2026-11', by: 'th5', status: 'Submitted', submitted: '2026-11-28' },
  { id: 'PR-1122', child: 'c06', month: '2026-11', by: 'th4', status: 'Published', submitted: '2026-11-27' },
  { id: 'PR-1121', child: 'c08', month: '2026-11', by: 'th2', status: 'Published', submitted: '2026-11-27' },
  { id: 'PR-1120', child: 'c09', month: '2026-11', by: 'th3', status: 'Submitted', submitted: '2026-11-26' },
  { id: 'PR-1119', child: 'c10', month: '2026-11', by: 'th4', status: 'Draft', submitted: null },
  { id: 'PR-1118', child: 'c02', month: '2026-11', by: 'th2', status: 'Published', submitted: '2026-11-25' },
  { id: 'PR-1117', child: 'c12', month: '2026-11', by: 'th1', status: 'Submitted', submitted: '2026-11-30' },
];

// Learn: sample entries showing how synced videos will look. Real titles, thumbnails and links come from the
// Blessings YouTube channel (@BLESSINGSMANINDER) via the backend sync — [TO BE PROVIDED] by the live feed.
export const videoTopics = ['Autism', 'ADHD', 'Speech', 'Learning', 'Parenting'];
export const videos = [
  { id: 'v01', title: 'Early signs of speech delay every parent should know', topic: 'Speech', mins: 12, date: '2026-11-28', isNew: true, pinned: true, views: '4.1K', recommendedFor: ['c01', 'c04', 'c12'] },
  { id: 'v02', title: 'Home activities to build attention in children with ADHD', topic: 'ADHD', mins: 15, date: '2026-11-24', isNew: true, views: '6.8K', recommendedFor: ['c03', 'c09'] },
  { id: 'v03', title: 'Understanding autism: a simple guide for new parents', topic: 'Autism', mins: 18, date: '2026-11-19', pinned: true, views: '12K', recommendedFor: [] },
  { id: 'v04', title: 'How to handle tantrums calmly at home', topic: 'Parenting', mins: 10, date: '2026-11-14', views: '9.3K', recommendedFor: ['c01', 'c03'] },
  { id: 'v05', title: 'Is it a learning difficulty? Signs in school-age children', topic: 'Learning', mins: 14, date: '2026-11-08', views: '5.5K', recommendedFor: ['c05', 'c10'] },
  { id: 'v06', title: 'Picture cards: helping your child ask for what they need', topic: 'Speech', mins: 9, date: '2026-11-02', views: '3.7K', recommendedFor: ['c01', 'c08'] },
  { id: 'v07', title: 'Sensory play ideas with things already in your kitchen', topic: 'Autism', mins: 11, date: '2026-10-27', views: '7.2K', recommendedFor: ['c02'] },
  { id: 'v08', title: 'Parent mental health: looking after yourself too', topic: 'Parenting', mins: 16, date: '2026-10-20', views: '8.9K', recommendedFor: [] },
  { id: 'v09', title: 'Improving handwriting and pencil grip at home', topic: 'Learning', mins: 13, date: '2026-10-12', views: '4.6K', recommendedFor: ['c06'] },
  { id: 'v10', title: 'Gut health and behaviour: what parents ask most', topic: 'Parenting', mins: 20, date: '2026-10-05', views: '11K', recommendedFor: [] },
];

export const appointmentTypes = [
  { id: 'consult', name: 'Consultation with Ms Maninder Kaur', mins: 30, fee: '[TO BE PROVIDED]', days: 'Mon, Wed, Fri', slots: ['11:00 am', '11:30 am', '12:00 pm', '4:00 pm', '4:30 pm'] },
  { id: 'meet', name: "Meeting with child's therapist", mins: 20, fee: 'Free', days: 'Mon – Sat', slots: ['1:00 pm', '1:20 pm', '1:40 pm', '5:00 pm', '5:20 pm', '5:40 pm'] },
];
export const blockedDays = ['2026-12-25', '2026-12-26'];
export const appointments = [
  { id: 'AP-231', child: 'c01', type: 'consult', date: '2026-12-02', time: '11:30 am', reason: 'Discuss speech progress and home plan', status: 'Confirmed', via: 'App' },
  { id: 'AP-230', child: 'c01', type: 'meet', date: '2026-11-20', time: '5:00 pm', reason: 'Monthly review with Ms Ritu', status: 'Completed', via: 'App' },
  { id: 'AP-229', child: 'c03', type: 'meet', date: '2026-12-01', time: '1:20 pm', reason: 'Behaviour at transitions', status: 'Requested', via: 'App' },
  { id: 'AP-228', child: 'c09', type: 'consult', date: '2026-12-02', time: '4:00 pm', reason: 'Attention concerns at school', status: 'Requested', via: 'Front desk (call)' },
  { id: 'AP-227', child: 'c05', type: 'meet', date: '2026-12-03', time: '5:20 pm', reason: 'Reading progress', status: 'Confirmed', via: 'App' },
  { id: 'AP-226', child: 'c12', type: 'consult', date: '2026-12-04', time: '12:00 pm', reason: 'New admission follow-up', status: 'Rescheduled', via: 'App' },
  { id: 'AP-225', child: 'c08', type: 'meet', date: '2026-12-01', time: '5:40 pm', reason: 'OT home exercises', status: 'Confirmed', via: 'App' },
  { id: 'AP-224', child: 'c06', type: 'consult', date: '2026-11-27', time: '4:30 pm', reason: 'Quarterly review', status: 'Cancelled', via: 'Front desk (call)' },
];

// Front desk: today's board (30 Nov 2026), discount requests, cash closings, dues calls, visitors.
export const checkins = [
  { child: 'c01', in: '9:58 am', out: '12:05 pm' }, { child: 'c02', in: '10:12 am', out: '11:44 am' }, { child: 'c03', in: '9:40 am', out: null },
  { child: 'c04', in: null, out: null, absent: true }, { child: 'c05', in: '2:05 pm', out: null }, { child: 'c06', in: '9:30 am', out: '1:36 pm' },
  { child: 'c08', in: null, out: null }, { child: 'c09', in: '3:10 pm', out: null }, { child: 'c10', in: '10:02 am', out: '12:00 pm' }, { child: 'c12', in: null, out: null },
];
export const discountRequests = [
  { id: 'DR-014', child: 'Yuvraj Sandhu', plan: '2 hrs/day · ₹22,000', amount: 2000, reason: 'Sibling also enrolled at another branch', by: 'Ritika (Front desk)', date: '2026-11-30', status: 'Pending' },
  { id: 'DR-013', child: 'Kabir Chawla', plan: '3 hrs/day · ₹32,000', amount: 2000, reason: 'Long-term family, financial difficulty', by: 'Ritika (Front desk)', date: '2026-11-21', status: 'Approved' },
  { id: 'DR-012', child: 'Saanvi Mehta', plan: '1 hr/day · ₹11,000', amount: 1000, reason: 'Paused for 2 weeks in Nov', by: 'Ritika (Front desk)', date: '2026-11-12', status: 'Approved' },
  { id: 'DR-011', child: 'Arjun Dhiman', plan: '2 hrs/day · ₹22,000', amount: 3000, reason: 'Parent asked for introductory discount', by: 'Ritika (Front desk)', date: '2026-11-17', status: 'Rejected' },
];
export const cashClosings = [
  { date: '2026-11-30', by: 'Ritika Chauhan', expected: 22000, counted: 22000, modes: { Cash: 22000, 'UPI (counter)': 0, Cheque: 0 }, status: 'Open' },
  { date: '2026-11-29', by: 'Ritika Chauhan', expected: 22000, counted: 22000, status: 'Matched' },
  { date: '2026-11-28', by: 'Ritika Chauhan', expected: 10000, counted: 10000, status: 'Matched' },
  { date: '2026-11-27', by: 'Ritika Chauhan', expected: 22000, counted: 21500, status: 'Short ₹500' },
  { date: '2026-11-26', by: 'Ritika Chauhan', expected: 0, counted: 0, status: 'Matched' },
  { date: '2026-11-25', by: 'Ritika Chauhan', expected: 0, counted: 0, status: 'Matched' },
  { date: '2026-11-24', by: 'Ritika Chauhan', expected: 15000, counted: 15200, status: 'Excess ₹200' },
];
export const duesCalls = [
  { child: 'c03', when: '2026-11-28', outcome: 'Promised to pay', promise: '2026-12-03', by: 'Ritika' },
  { child: 'c05', when: '2026-11-27', outcome: 'No answer', promise: null, by: 'Ritika' },
  { child: 'c09', when: '2026-11-26', outcome: 'Promised to pay', promise: '2026-12-01', by: 'Ritika' },
];
export const visitors = [
  { name: 'Dr Anil Batra', purpose: 'Paediatrician — referral discussion', meeting: 'Ms Maninder Kaur', in: '10:30 am', out: '11:05 am' },
  { name: 'Rakesh (Airtel)', purpose: 'Internet line repair', meeting: 'Front desk', in: '11:20 am', out: '12:10 pm' },
  { name: 'Shalini Rana', purpose: 'Enquiry — speech delay', meeting: 'Front desk', in: '12:40 pm', out: '1:05 pm' },
  { name: 'Ms Pooja Singh', purpose: 'Job interview — special educator', meeting: 'Ms Maninder Kaur', in: '2:00 pm', out: '2:45 pm' },
  { name: 'Courier (Blue Dart)', purpose: 'Delivery — therapy materials', meeting: 'Front desk', in: '3:15 pm', out: '3:20 pm' },
  { name: 'Gurdeep Singh', purpose: 'Grandparent picking up Rudra Batra', meeting: 'Front desk', in: '4:50 pm', out: null },
];

// ---------- v1.2 additions: weekly timetable, staff self-attendance, leave policy & requests ----------
export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const SLOT_START = ['9:30 am', '10:00 am', '11:00 am', '12:00 pm', '2:00 pm', '3:00 pm', '4:00 pm'];
const addHours = (t, h) => {
  const [hm, ap] = t.split(' '); let [hh, mm] = hm.split(':').map(Number);
  if (ap === 'pm' && hh !== 12) hh += 12; if (ap === 'am' && hh === 12) hh = 0;
  const total = hh * 60 + mm + Math.round(h * 60); let H = Math.floor(total / 60) % 24; const M = total % 60;
  const ap2 = H >= 12 ? 'pm' : 'am'; H = H % 12 || 12; return `${H}:${String(M).padStart(2, '0')} ${ap2}`;
};
// Weekly timetable for a child: one block a day (Mon–Sat), split across the child's therapies.
export const timetableFor = (child) => {
  const seed = Number(child.id.slice(1));
  const start = SLOT_START[seed % SLOT_START.length];
  return WEEKDAYS.map((day, di) => {
    let t = start;
    const per = child.hours / child.therapies.length;
    const sessions = child.therapies.map((th, i) => {
      const s = { day, start: t, end: addHours(t, per), hours: per, therapy: th.t, therapist: th.th, room: `Room ${((seed + i + di) % 4) + 1}` };
      t = s.end; return s;
    });
    return { day, sessions };
  });
};
// Today = Monday 30 Nov 2026 (day index 0).
// A therapist's day: each block moved to the next free time so no two children overlap.
export const todaySessionsFor = (thId) => {
  const list = students.filter((s) => s.status === 'Active').flatMap((c) => timetableFor(c)[0].sessions.filter((x) => x.therapist === thId).map((x) => ({ ...x, child: c.id })))
    .sort((a, b) => (toMin(a.start) - toMin(b.start)));
  let free = 0;
  return list.map((x) => {
    const st = Math.max(toMin(x.start), free); const en = st + Math.round(x.hours * 60); free = en;
    const fmt = (m) => { let H = Math.floor(m / 60); const M = m % 60; const ap = H >= 12 ? 'pm' : 'am'; H = H % 12 || 12; return `${H}:${String(M).padStart(2, '0')} ${ap}`; };
    return { ...x, start: fmt(st), end: fmt(en) };
  });
};
export const toMin = (t) => {
  if (!t || typeof t !== 'string' || !t.includes(' ')) return 9 * 60;
  const [hm, ap] = t.split(' ');
  let [h, m] = hm.split(':').map(Number);
  if (ap === 'pm' && h !== 12) h += 12;
  if (ap === 'am' && h === 12) h = 0;
  return (h || 0) * 60 + (m || 0);
};

export const leavePolicy = {
  year: '2026-27 (Apr – Mar)',
  types: [
    { id: 'cl', name: 'Casual leave', days: 12, notice: '1 day before', carry: 'No' },
    { id: 'sl', name: 'Sick leave', days: 8, notice: 'Same day, before 9 am', carry: 'No' },
    { id: 'el', name: 'Earned leave', days: 10, notice: '7 days before', carry: 'Up to 5 days' },
  ],
  lateAfter: '9:45 am',
  halfDay: 'Allowed for casual leave',
};
export const leaveTaken = { th1: { cl: 4, sl: 2, el: 0 }, th2: { cl: 3, sl: 1, el: 2 }, th3: { cl: 6, sl: 3, el: 0 }, th4: { cl: 2, sl: 0, el: 5 }, th5: { cl: 5, sl: 2, el: 0 }, th6: { cl: 7, sl: 4, el: 3 } };
export const leaveRequests = [
  { id: 'LV-031', th: 'th1', type: 'cl', from: '2026-12-24', to: '2026-12-26', days: 3, reason: 'Family function in Ambala', applied: '2026-11-29', status: 'Pending' },
  { id: 'LV-030', th: 'th3', type: 'sl', from: '2026-12-01', to: '2026-12-01', days: 1, reason: 'Fever', applied: '2026-11-30', status: 'Pending' },
  { id: 'LV-029', th: 'th5', type: 'el', from: '2026-12-14', to: '2026-12-18', days: 5, reason: 'Sister\'s wedding', applied: '2026-11-28', status: 'Pending' },
  { id: 'LV-028', th: 'th6', type: 'cl', from: '2026-11-30', to: '2026-12-02', days: 3, reason: 'Out of station', applied: '2026-11-25', status: 'Approved' },
  { id: 'LV-027', th: 'th1', type: 'sl', from: '2026-11-12', to: '2026-11-12', days: 1, reason: 'Medical appointment', applied: '2026-11-12', status: 'Approved' },
  { id: 'LV-026', th: 'th2', type: 'el', from: '2026-11-03', to: '2026-11-04', days: 2, reason: 'Personal work', applied: '2026-10-26', status: 'Approved' },
  { id: 'LV-025', th: 'th4', type: 'cl', from: '2026-10-20', to: '2026-10-21', days: 2, reason: 'Diwali', applied: '2026-10-10', status: 'Approved' },
  { id: 'LV-024', th: 'th3', type: 'cl', from: '2026-10-08', to: '2026-10-08', days: 1, reason: 'Travel', applied: '2026-10-07', status: 'Rejected', note: 'Two therapists already on leave that day' },
];
export const leaveTypeName = (id) => leavePolicy.types.find((t) => t.id === id)?.name || id;

// Staff self-attendance, Mon 30 Nov 2026 (today) and November summary.
export const staffToday = [
  { th: 'th1', in: '9:22 am', out: null, status: 'Present' },
  { th: 'th2', in: '9:38 am', out: null, status: 'Present' },
  { th: 'th3', in: '9:58 am', out: null, status: 'Late' },
  { th: 'th4', in: '9:15 am', out: null, status: 'Present' },
  { th: 'th5', in: null, out: null, status: 'Not checked in' },
  { th: 'th6', in: null, out: null, status: 'On leave' },
];
export const staffMonth = [
  { th: 'th1', present: 22, late: 1, absent: 0, leave: 1, hours: 171.5 },
  { th: 'th2', present: 21, late: 2, absent: 1, leave: 1, hours: 163 },
  { th: 'th3', present: 20, late: 4, absent: 1, leave: 1, hours: 158.5 },
  { th: 'th4', present: 23, late: 0, absent: 0, leave: 0, hours: 182 },
  { th: 'th5', present: 19, late: 2, absent: 2, leave: 2, hours: 141 },
  { th: 'th6', present: 18, late: 1, absent: 1, leave: 4, hours: 136.5 },
];
export const myAttendanceDays = (thId) => {
  const seed = Number(thId.slice(2));
  const out = [];
  for (let d = 30; d >= 1; d--) {
    const date = new Date(2026, 10, d); if (date.getDay() === 0) continue;
    const r = (d * 5 + seed) % 17;
    const status = d === 12 && thId === 'th1' ? 'On leave' : r === 0 ? 'Absent' : r === 3 ? 'Late' : 'Present';
    const inT = status === 'Late' ? '9:52 am' : status === 'Present' ? `9:${String(10 + ((d + seed) % 30)).padStart(2, '0')} am` : null;
    out.push({ date: `2026-11-${String(d).padStart(2, '0')}`, status, in: inT, out: inT ? (d === 30 ? null : '5:30 pm') : null, hours: inT ? (d === 30 ? null : status === 'Late' ? 7.5 : 8) : 0 });
  }
  return out;
};

// Parent notifications (fee reminders S9, appointment updates S27).
export const parentNotifications = [
  { id: 'n1', kind: 'qr', title: 'QR payment verified', body: '₹22,000 for October · receipt BLS/2026-27/0318 is ready', when: 'Today, 4:10 pm', unread: true },
  { id: 'n2', kind: 'fee', title: 'Fee due on 10 Dec', body: 'December fee of ₹22,000 is due in 10 days. Pay in the app.', when: 'Today, 9:00 am', unread: true },
  { id: 'n3', kind: 'video', title: 'New video recommended', body: 'Ms Ritu Sharma recommended "Picture cards: helping your child ask for what they need".', when: 'Yesterday', unread: false },
  { id: 'n4', kind: 'fee', title: 'Payment received', body: '₹22,000 for November · receipt BLS/2026-27/0407', when: '26 Nov', unread: false },
  { id: 'n5', kind: 'qr', title: 'QR payment rejected', body: 'September payment: UTR incomplete. Please upload the full screenshot again.', when: '10 Sep', unread: false },
  { id: 'n6', kind: 'fee', title: 'Fee due on 10 Nov', body: 'November fee of ₹22,000 is due in 5 days.', when: '05 Nov', unread: false },
];

// v1.4 — appointments are only with the owner, booked by the front desk from an enquiry.
export const ownerAvailability = { name: "Manpreet Ma'am", days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], mins: 30, slots: ['10:00 am', '10:30 am', '11:00 am', '11:30 am', '12:00 pm', '12:30 pm', '3:00 pm', '3:30 pm', '4:00 pm', '4:30 pm', '5:00 pm', '5:30 pm'], blocked: ['2026-12-25', '2026-12-26'] };
export const ownerAppointments = [
  { id: 'OA-058', enquiry: 'E-120', date: '2026-12-02', time: '11:00 am', status: 'Booked' },
  { id: 'OA-057', enquiry: 'E-117', date: '2026-12-02', time: '12:00 pm', status: 'Booked' },
  { id: 'OA-056', enquiry: 'E-115', date: '2026-12-02', time: '4:30 pm', status: 'Booked' },
  { id: 'OA-055', enquiry: 'E-119', date: '2026-12-04', time: '11:30 am', status: 'Booked' },
  { id: 'OA-054', enquiry: 'E-116', date: '2026-11-30', time: '4:00 pm', status: 'No-show' },
  { id: 'OA-053', enquiry: 'E-114', date: '2026-11-27', time: '11:00 am', status: 'Joined' },
  { id: 'OA-052', enquiry: 'E-112', date: '2026-11-25', time: '12:30 pm', status: 'Not interested' },
  { id: 'OA-051', enquiry: 'E-111', date: '2026-11-20', time: '5:00 pm', status: 'Joined' },
].map((a) => ({ ...a, e: enquiries.find((x) => x.id === a.enquiry) }));

// v1.4 — UPI QR payments uploaded by parents, verified by the super admin.
export const upi = { id: 'blessingskarnal@hdfcbank', name: 'Blessings Center for Special Education', bank: 'HDFC Bank, Karnal' };
export const qrPayments = [
  { id: 'QR-0046', child: 'c03', month: '2026-12', amount: 30000, utr: '433518790142', paidOn: '2026-12-01', uploaded: '01 Dec, 10:42 am', app: 'PhonePe', status: 'Pending' },
  { id: 'QR-0045', child: 'c12', month: '2026-12', amount: 16500, utr: '433507216634', paidOn: '2026-12-01', uploaded: '01 Dec, 9:15 am', app: 'Google Pay', status: 'Pending' },
  { id: 'QR-0044', child: 'c09', month: '2026-11', amount: 16500, utr: '433420981573', paidOn: '2026-11-30', uploaded: '30 Nov, 7:48 pm', app: 'Paytm', status: 'Pending' },
  { id: 'QR-0043', child: 'c04', month: '2026-12', amount: 11000, utr: '433398123406', paidOn: '2026-11-30', uploaded: '30 Nov, 1:05 pm', app: 'Google Pay', status: 'Pending' },
  { id: 'QR-0042', child: 'c01', month: '2026-10', amount: 22000, utr: '432876210945', paidOn: '2026-10-08', uploaded: '08 Oct, 6:20 pm', app: 'PhonePe', status: 'Verified', receipt: 'BLS/2026-27/0318' },
  { id: 'QR-0041', child: 'c01', month: '2026-09', amount: 22000, utr: '432191', paidOn: '2026-09-09', uploaded: '09 Sep, 8:02 pm', app: 'BHIM', status: 'Rejected', reason: 'UTR number is incomplete and the screenshot is cut off. Please upload the full screenshot.' },
  { id: 'QR-0040', child: 'c05', month: '2026-11', amount: 32000, utr: '433102774519', paidOn: '2026-11-27', uploaded: '27 Nov, 11:30 am', app: 'PhonePe', status: 'Verified', receipt: 'BLS/2026-27/0411' },
];

// v1.4 — cash taken at the front desk goes into the physical register; only the super admin enters it.
export const cashRegister = [
  { ref: 'Reg. pg 42 · #1', child: 'c08', amount: 22000, month: '2026-12', date: '2026-12-01', by: 'Ritika (Front desk)', status: 'To enter' },
  { ref: 'Reg. pg 42 · #2', child: 'c05', amount: 15000, month: '2026-12', date: '2026-12-01', by: 'Ritika (Front desk)', status: 'To enter', note: 'Part payment' },
  { ref: 'Reg. pg 41 · #6', child: 'c03', amount: 30000, month: '2026-11', date: '2026-11-30', by: 'Sonia (Front desk)', status: 'To enter' },
  { ref: 'Reg. pg 41 · #5', child: 'c10', amount: 32000, month: '2026-11', date: '2026-11-30', by: 'Sonia (Front desk)', status: 'Entered', receipt: 'BLS/2026-27/0415' },
  { ref: 'Reg. pg 41 · #4', child: 'c06', amount: 42000, month: '2026-11', date: '2026-11-28', by: 'Ritika (Front desk)', status: 'Entered', receipt: 'BLS/2026-27/0412' },
];

// v1.4 — all panel users, managed by the super admin.
export const panelUsers = [
  { id: 'u1', name: 'Ms Maninder Kaur', role: 'Admin', access: 'Full access (owner)', phone: '+91 98•• ••• 101', last: 'Now', status: 'Active' },
  { id: 'u2', name: 'Mr Harjeet Singh', role: 'Admin', access: 'Fees & reports', phone: '+91 98123 77402', last: 'Today, 10:20 am', status: 'Active' },
  { id: 'u3', name: 'Ritika Chauhan', role: 'Front desk', access: 'Enquiries · appointments · sessions · fees view-only', phone: '+91 94160 33218', last: 'Today, 9:02 am', status: 'Active' },
  { id: 'u4', name: 'Sonia Rawat', role: 'Front desk', access: 'Enquiries · appointments · sessions · fees view-only', phone: '+91 70152 88941', last: 'Yesterday, 6:40 pm', status: 'Active' },
  ...therapists.map((t, i) => ({ id: `t${i}`, name: t.name, role: 'Therapist', access: `${t.speciality} · ${t.students} students`, phone: t.phone, last: i % 2 ? 'Today, 9:41 am' : 'Today, 9:28 am', status: t.status })),
];

// v1.5 — the centre's "General Questionnaire for Parents" (paper form) as the digital intake.
export const INTAKE_CONDITIONS = ['Hyperactive', 'Autism', 'Down Syndrome', 'Food Allergy', 'Sensory Issues', 'ADHD', 'Cerebral Palsy', 'Food Intolerance', 'Fits', 'Speech Delay', 'Polio', 'Gut Health Problem', 'Seizures', 'Sleep Issues', 'Oral Sensory Issues', 'Constipation / Diarrhoea'];
export const ALERT_CONDITIONS = ['Fits', 'Seizures', 'Food Allergy'];
const YES = {
  'Speech delay': ['Speech Delay', 'Oral Sensory Issues'], 'Attention difficulty': ['Hyperactive', 'ADHD', 'Sleep Issues'], 'Learning difficulty': ['Hyperactive'],
  'Developmental delay': ['Speech Delay', 'Fits', 'Constipation / Diarrhoea'], 'Sensory needs': ['Sensory Issues', 'Autism', 'Food Intolerance', 'Gut Health Problem'],
};
const MEDS = { 'Developmental delay': 'Syrup Valparin 200 mg, twice a day (for fits)', 'Attention difficulty': 'None', 'Sensory needs': 'Probiotic sachet, once a day' };
export const intakeFor = (o) => {
  const n = Number(String(o.id).replace(/\D/g, '')) || 1;
  const yes = [...(YES[o.concern] || ['Speech Delay']), ...(n % 4 === 0 ? ['Food Allergy'] : [])];
  const [first, last] = o.parent.split(' ');
  const rel = o.relation || (['Tarun', 'Amit', 'Mohit', 'Nitin', 'Karan'].includes(first) ? 'Father' : 'Mother');
  const mom = rel === 'Father' ? `${['Ritu', 'Pooja', 'Kiran', 'Meenu'][n % 4]} ${last}` : o.parent;
  const dad = rel === 'Father' ? o.parent : `${['Rahul', 'Amit', 'Sandeep', 'Vikram'][n % 4]} ${last}`;
  return {
    weight: `${12 + o.age * 2.2 | 0} kg`, height: `${85 + o.age * 6} cm`, diagnosis: o.diagnosis || o.concern, place: o.area ? `${o.area}, Karnal` : 'Karnal',
    yes, alerts: yes.filter((c) => ALERT_CONDITIONS.includes(c)), allergy: yes.includes('Food Allergy') ? 'Peanuts and egg' : '', medicines: MEDS[o.concern] || 'None',
    father: { name: dad, age: 30 + (n % 9), occupation: ['Business', 'Government service', 'Teacher', 'Farmer', 'Bank officer'][n % 5], phone: rel === 'Father' ? o.phone : `+91 98${(n * 7919) % 1000}0 ${(n * 3571) % 90000 + 10000}`, aadhaar: `•••• •••• ${(n * 4813) % 9000 + 1000}` },
    mother: { name: mom, age: 28 + (n % 7), occupation: ['Homemaker', 'Teacher', 'Nurse', 'Business'][n % 4], phone: rel === 'Father' ? `+91 94${(n * 6113) % 1000}0 ${(n * 2711) % 90000 + 10000}` : o.phone, aadhaar: `•••• •••• ${(n * 7321) % 9000 + 1000}` },
    childAadhaar: `•••• •••• ${(n * 9173) % 9000 + 1000}`,
    report: n % 3 ? `Diagnosis_report_${first}.pdf` : '',
    declaration: { by: o.parent, date: o.date || o.since, time: ['10:42 am', '6:15 pm', '11:05 am', '4:30 pm'][n % 4], via: n % 2 ? 'Link (parent)' : 'Paper, typed by front desk' },
  };
};
export const intakeStatus = { 'E-120': 'Filled · link', 'E-119': 'Link sent', 'E-118': 'Not started', 'E-117': 'Filled · paper', 'E-116': 'Not started', 'E-115': 'Filled · link', 'E-114': 'Filled · paper', 'E-113': 'Link sent', 'E-112': 'Not started', 'E-111': 'Filled · paper' };
