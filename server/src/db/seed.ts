import bcrypt from 'bcryptjs';
import { db } from './connection.js';
import { users, accounts, contacts, opportunities, activities } from './schema.js';
import { initializeDatabase } from './connection.js';
import { eq } from 'drizzle-orm';

// ---------------------------------------------------------------------------
// Helper: generate a date string offset from today
// ---------------------------------------------------------------------------
function dateOffset(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10); // YYYY-MM-DD
}

function pastDate(daysAgo: number): string {
  return dateOffset(-daysAgo);
}

function futureDate(daysAhead: number): string {
  return dateOffset(daysAhead);
}

function datetimeOffset(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().replace('T', ' ').slice(0, 19);
}

// ---------------------------------------------------------------------------
// Main seed function
// ---------------------------------------------------------------------------
async function seed() {
  console.log('Initializing database...');
  initializeDatabase();

  // Clear existing data (order matters due to foreign keys)
  console.log('Clearing existing data...');
  db.delete(activities).run();
  db.delete(opportunities).run();
  db.delete(contacts).run();
  db.delete(accounts).run();
  db.delete(users).run();

  // =========================================================================
  // 1. ADMIN USER
  // =========================================================================
  console.log('Creating admin user...');
  const passwordHash = await bcrypt.hash('admin123', 12);
  const adminUser = db
    .insert(users)
    .values({
      email: 'admin@novacrm.com',
      passwordHash,
      firstName: 'Admin',
      lastName: 'User',
      role: 'admin',
    })
    .returning()
    .get();

  console.log(`  Admin created: ${adminUser.email} (id: ${adminUser.id})`);
  const ownerId = adminUser.id;

  // =========================================================================
  // 2. ACCOUNTS (18 companies)
  // =========================================================================
  console.log('Creating accounts...');

  const accountData = [
    {
      name: 'Quantum Dynamics',
      industry: 'Technology',
      website: 'https://quantumdynamics.io',
      phone: '(415) 555-0101',
      addressStreet: '450 Innovation Drive',
      addressCity: 'San Francisco',
      addressState: 'CA',
      addressZip: '94105',
      addressCountry: 'US',
      annualRevenue: 50_000_000,
      employeeCount: 250,
      description: 'Leading enterprise software platform provider specializing in AI-driven workflow automation and predictive analytics for mid-market companies.',
    },
    {
      name: 'Meridian Health Systems',
      industry: 'Healthcare',
      website: 'https://meridianhealthsys.com',
      phone: '(617) 555-0202',
      addressStreet: '200 Medical Center Blvd',
      addressCity: 'Boston',
      addressState: 'MA',
      addressZip: '02115',
      addressCountry: 'US',
      annualRevenue: 120_000_000,
      employeeCount: 800,
      description: 'Regional healthcare network operating 12 clinics and 3 hospitals across New England, focused on integrated patient care and digital health records.',
    },
    {
      name: 'Atlas Financial Group',
      industry: 'Finance',
      website: 'https://atlasfinancialgroup.com',
      phone: '(212) 555-0303',
      addressStreet: '1 Wall Street, Suite 4200',
      addressCity: 'New York',
      addressState: 'NY',
      addressZip: '10005',
      addressCountry: 'US',
      annualRevenue: 200_000_000,
      employeeCount: 500,
      description: 'Full-service investment management firm providing wealth advisory, institutional trading, and risk analytics for high-net-worth clients and pension funds.',
    },
    {
      name: 'Sterling Manufacturing Co',
      industry: 'Manufacturing',
      website: 'https://sterlingmfg.com',
      phone: '(313) 555-0404',
      addressStreet: '8800 Industrial Parkway',
      addressCity: 'Detroit',
      addressState: 'MI',
      addressZip: '48201',
      addressCountry: 'US',
      annualRevenue: 80_000_000,
      employeeCount: 400,
      description: 'Precision metal fabrication and CNC machining company serving automotive, aerospace, and defense sectors with ISO 9001 certified processes.',
    },
    {
      name: 'Apex Retail Solutions',
      industry: 'Retail',
      website: 'https://apexretail.com',
      phone: '(469) 555-0505',
      addressStreet: '3200 Commerce Street',
      addressCity: 'Dallas',
      addressState: 'TX',
      addressZip: '75201',
      addressCountry: 'US',
      annualRevenue: 30_000_000,
      employeeCount: 150,
      description: 'Omnichannel retail technology provider offering POS systems, inventory management, and customer engagement platforms for brick-and-mortar retailers.',
    },
    {
      name: 'Zenith Energy Partners',
      industry: 'Energy',
      website: 'https://zenithenergy.com',
      phone: '(713) 555-0606',
      addressStreet: '1500 Energy Plaza',
      addressCity: 'Houston',
      addressState: 'TX',
      addressZip: '77002',
      addressCountry: 'US',
      annualRevenue: 300_000_000,
      employeeCount: 1200,
      description: 'Diversified energy company with operations in renewable solar, wind, and natural gas. Leading the transition to sustainable energy infrastructure across the Southwest.',
    },
    {
      name: 'NovaTech Industries',
      industry: 'Technology',
      website: 'https://novatech.dev',
      phone: '(512) 555-0707',
      addressStreet: '700 Congress Avenue, Suite 300',
      addressCity: 'Austin',
      addressState: 'TX',
      addressZip: '78701',
      addressCountry: 'US',
      annualRevenue: 15_000_000,
      employeeCount: 75,
      description: 'Fast-growing SaaS startup building developer tools for cloud-native application monitoring and observability.',
    },
    {
      name: 'Pacific Coast Medical',
      industry: 'Healthcare',
      website: 'https://pacificcoastmed.com',
      phone: '(858) 555-0808',
      addressStreet: '4500 Pacific Highway',
      addressCity: 'San Diego',
      addressState: 'CA',
      addressZip: '92101',
      addressCountry: 'US',
      annualRevenue: 45_000_000,
      employeeCount: 300,
      description: 'Multi-specialty medical practice with 15 locations in Southern California, pioneering telemedicine adoption and remote patient monitoring.',
    },
    {
      name: 'Ironclad Security',
      industry: 'Technology',
      website: 'https://ironcladsec.io',
      phone: '(703) 555-0909',
      addressStreet: '1800 Tysons Blvd',
      addressCity: 'McLean',
      addressState: 'VA',
      addressZip: '22102',
      addressCountry: 'US',
      annualRevenue: 25_000_000,
      employeeCount: 100,
      description: 'Cybersecurity firm providing enterprise threat detection, incident response, and compliance auditing for government and Fortune 500 clients.',
    },
    {
      name: 'GreenLeaf Organics',
      industry: 'Retail',
      website: 'https://greenleaforganics.com',
      phone: '(503) 555-1010',
      addressStreet: '250 Pearl District Lane',
      addressCity: 'Portland',
      addressState: 'OR',
      addressZip: '97204',
      addressCountry: 'US',
      annualRevenue: 10_000_000,
      employeeCount: 60,
      description: 'Organic food retailer and distributor operating farm-to-table supply chains across the Pacific Northwest, with 8 retail locations.',
    },
    {
      name: 'Titan Construction',
      industry: 'Manufacturing',
      website: 'https://titanconstruction.com',
      phone: '(602) 555-1111',
      addressStreet: '6000 Camelback Road',
      addressCity: 'Phoenix',
      addressState: 'AZ',
      addressZip: '85016',
      addressCountry: 'US',
      annualRevenue: 90_000_000,
      employeeCount: 600,
      description: 'Heavy construction and infrastructure company specializing in commercial buildings, highway bridges, and municipal water systems across the Sun Belt.',
    },
    {
      name: 'DataStream Analytics',
      industry: 'Technology',
      website: 'https://datastreamanalytics.com',
      phone: '(206) 555-1212',
      addressStreet: '400 Westlake Avenue N',
      addressCity: 'Seattle',
      addressState: 'WA',
      addressZip: '98109',
      addressCountry: 'US',
      annualRevenue: 35_000_000,
      employeeCount: 180,
      description: 'Big data analytics platform helping enterprises turn raw data into actionable insights through real-time dashboards and machine learning models.',
    },
    {
      name: 'Harmony Wellness',
      industry: 'Healthcare',
      website: 'https://harmonywellness.com',
      phone: '(303) 555-1313',
      addressStreet: '1200 Wellness Way',
      addressCity: 'Denver',
      addressState: 'CO',
      addressZip: '80202',
      addressCountry: 'US',
      annualRevenue: 20_000_000,
      employeeCount: 120,
      description: 'Holistic wellness company combining mental health services, physical therapy, and corporate wellness programs for organizations of all sizes.',
    },
    {
      name: 'Blueprint Capital',
      industry: 'Finance',
      website: 'https://blueprintcapital.com',
      phone: '(312) 555-1414',
      addressStreet: '233 S Wacker Drive, Suite 5500',
      addressCity: 'Chicago',
      addressState: 'IL',
      addressZip: '60606',
      addressCountry: 'US',
      annualRevenue: 150_000_000,
      employeeCount: 350,
      description: 'Private equity and venture capital firm focused on growth-stage technology and healthcare companies in the Midwest corridor.',
    },
    {
      name: 'Velocity Logistics',
      industry: 'Transportation',
      website: 'https://velocitylogistics.com',
      phone: '(901) 555-1515',
      addressStreet: '5500 Logistics Drive',
      addressCity: 'Memphis',
      addressState: 'TN',
      addressZip: '38118',
      addressCountry: 'US',
      annualRevenue: 60_000_000,
      employeeCount: 400,
      description: 'National freight and supply chain management company offering LTL, FTL, and last-mile delivery with proprietary route optimization technology.',
    },
    {
      name: 'Crestview Insurance',
      industry: 'Finance',
      website: 'https://crestviewinsurance.com',
      phone: '(860) 555-1616',
      addressStreet: '100 Constitution Plaza',
      addressCity: 'Hartford',
      addressState: 'CT',
      addressZip: '06103',
      addressCountry: 'US',
      annualRevenue: 95_000_000,
      employeeCount: 450,
      description: 'Regional property and casualty insurer serving small businesses and homeowners across the Northeast, known for fast claims processing.',
    },
    {
      name: 'Solaris Biotech',
      industry: 'Healthcare',
      website: 'https://solarisbiotech.com',
      phone: '(919) 555-1717',
      addressStreet: '2400 Research Triangle Park',
      addressCity: 'Durham',
      addressState: 'NC',
      addressZip: '27709',
      addressCountry: 'US',
      annualRevenue: 40_000_000,
      employeeCount: 200,
      description: 'Clinical-stage biopharmaceutical company developing novel therapies for autoimmune disorders and rare genetic diseases.',
    },
    {
      name: 'Pinnacle Media Group',
      industry: 'Technology',
      website: 'https://pinnaclemedia.io',
      phone: '(310) 555-1818',
      addressStreet: '9000 Sunset Blvd, Suite 1200',
      addressCity: 'Los Angeles',
      addressState: 'CA',
      addressZip: '90069',
      addressCountry: 'US',
      annualRevenue: 55_000_000,
      employeeCount: 280,
      description: 'Digital media and advertising technology company offering programmatic ad platforms, content management systems, and audience analytics.',
    },
  ];

  const insertedAccounts: Array<{ id: string; name: string }> = [];
  for (const acct of accountData) {
    const inserted = db
      .insert(accounts)
      .values({ ...acct, ownerId })
      .returning()
      .get();
    insertedAccounts.push({ id: inserted.id, name: inserted.name! });
  }
  console.log(`  Created ${insertedAccounts.length} accounts`);

  // Helper to find account id by name
  function acctId(name: string): string {
    const found = insertedAccounts.find((a) => a.name === name);
    if (!found) throw new Error(`Account not found: ${name}`);
    return found.id;
  }

  // =========================================================================
  // 3. CONTACTS (55 contacts, 2-5 per account)
  // =========================================================================
  console.log('Creating contacts...');

  const contactData = [
    // Quantum Dynamics (4)
    { firstName: 'James', lastName: 'Chen', email: 'james.chen@quantumdynamics.io', phone: '(415) 555-0111', mobile: '(415) 555-0112', title: 'CEO', department: 'Executive', accountName: 'Quantum Dynamics' },
    { firstName: 'Sarah', lastName: 'Martinez', email: 'sarah.martinez@quantumdynamics.io', phone: '(415) 555-0113', mobile: '(415) 555-0114', title: 'CTO', department: 'Engineering', accountName: 'Quantum Dynamics' },
    { firstName: 'David', lastName: 'Park', email: 'david.park@quantumdynamics.io', phone: '(415) 555-0115', mobile: null, title: 'VP of Sales', department: 'Sales', accountName: 'Quantum Dynamics' },
    { firstName: 'Emily', lastName: 'Watson', email: 'emily.watson@quantumdynamics.io', phone: '(415) 555-0116', mobile: '(415) 555-0117', title: 'Director of Product', department: 'Product', accountName: 'Quantum Dynamics' },

    // Meridian Health Systems (4)
    { firstName: 'Dr. Robert', lastName: 'Thompson', email: 'robert.thompson@meridianhealthsys.com', phone: '(617) 555-0211', mobile: '(617) 555-0212', title: 'Chief Medical Officer', department: 'Medical', accountName: 'Meridian Health Systems' },
    { firstName: 'Linda', lastName: 'Nakamura', email: 'linda.nakamura@meridianhealthsys.com', phone: '(617) 555-0213', mobile: null, title: 'VP of Operations', department: 'Operations', accountName: 'Meridian Health Systems' },
    { firstName: 'Michael', lastName: 'O\'Brien', email: 'michael.obrien@meridianhealthsys.com', phone: '(617) 555-0214', mobile: '(617) 555-0215', title: 'CFO', department: 'Finance', accountName: 'Meridian Health Systems' },
    { firstName: 'Angela', lastName: 'Rivera', email: 'angela.rivera@meridianhealthsys.com', phone: '(617) 555-0216', mobile: null, title: 'Director of IT', department: 'Information Technology', accountName: 'Meridian Health Systems' },

    // Atlas Financial Group (3)
    { firstName: 'Richard', lastName: 'Goldstein', email: 'richard.goldstein@atlasfinancialgroup.com', phone: '(212) 555-0311', mobile: '(212) 555-0312', title: 'Managing Director', department: 'Executive', accountName: 'Atlas Financial Group' },
    { firstName: 'Catherine', lastName: 'Wells', email: 'catherine.wells@atlasfinancialgroup.com', phone: '(212) 555-0313', mobile: null, title: 'Head of Trading', department: 'Trading', accountName: 'Atlas Financial Group' },
    { firstName: 'Daniel', lastName: 'Kim', email: 'daniel.kim@atlasfinancialgroup.com', phone: '(212) 555-0314', mobile: '(212) 555-0315', title: 'Chief Risk Officer', department: 'Risk Management', accountName: 'Atlas Financial Group' },

    // Sterling Manufacturing Co (3)
    { firstName: 'Thomas', lastName: 'Mueller', email: 'thomas.mueller@sterlingmfg.com', phone: '(313) 555-0411', mobile: '(313) 555-0412', title: 'President', department: 'Executive', accountName: 'Sterling Manufacturing Co' },
    { firstName: 'Patricia', lastName: 'Hawkins', email: 'patricia.hawkins@sterlingmfg.com', phone: '(313) 555-0413', mobile: null, title: 'Director of Operations', department: 'Operations', accountName: 'Sterling Manufacturing Co' },
    { firstName: 'Kevin', lastName: 'Brooks', email: 'kevin.brooks@sterlingmfg.com', phone: '(313) 555-0414', mobile: '(313) 555-0415', title: 'VP of Engineering', department: 'Engineering', accountName: 'Sterling Manufacturing Co' },

    // Apex Retail Solutions (3)
    { firstName: 'Amanda', lastName: 'Foster', email: 'amanda.foster@apexretail.com', phone: '(469) 555-0511', mobile: '(469) 555-0512', title: 'CEO', department: 'Executive', accountName: 'Apex Retail Solutions' },
    { firstName: 'Brian', lastName: 'Patel', email: 'brian.patel@apexretail.com', phone: '(469) 555-0513', mobile: null, title: 'VP of Technology', department: 'Engineering', accountName: 'Apex Retail Solutions' },
    { firstName: 'Jessica', lastName: 'Torres', email: 'jessica.torres@apexretail.com', phone: '(469) 555-0514', mobile: '(469) 555-0515', title: 'Head of Sales', department: 'Sales', accountName: 'Apex Retail Solutions' },

    // Zenith Energy Partners (5)
    { firstName: 'William', lastName: 'Hargrove', email: 'william.hargrove@zenithenergy.com', phone: '(713) 555-0611', mobile: '(713) 555-0612', title: 'CEO', department: 'Executive', accountName: 'Zenith Energy Partners' },
    { firstName: 'Diana', lastName: 'Russo', email: 'diana.russo@zenithenergy.com', phone: '(713) 555-0613', mobile: null, title: 'CFO', department: 'Finance', accountName: 'Zenith Energy Partners' },
    { firstName: 'Marcus', lastName: 'Johnson', email: 'marcus.johnson@zenithenergy.com', phone: '(713) 555-0614', mobile: '(713) 555-0615', title: 'VP of Renewable Operations', department: 'Operations', accountName: 'Zenith Energy Partners' },
    { firstName: 'Sandra', lastName: 'Lee', email: 'sandra.lee@zenithenergy.com', phone: '(713) 555-0616', mobile: null, title: 'Director of Procurement', department: 'Procurement', accountName: 'Zenith Energy Partners' },
    { firstName: 'Charles', lastName: 'Erikson', email: 'charles.erikson@zenithenergy.com', phone: '(713) 555-0617', mobile: '(713) 555-0618', title: 'General Counsel', department: 'Legal', accountName: 'Zenith Energy Partners' },

    // NovaTech Industries (2)
    { firstName: 'Alex', lastName: 'Nguyen', email: 'alex.nguyen@novatech.dev', phone: '(512) 555-0711', mobile: '(512) 555-0712', title: 'Founder & CEO', department: 'Executive', accountName: 'NovaTech Industries' },
    { firstName: 'Rachel', lastName: 'Cooper', email: 'rachel.cooper@novatech.dev', phone: '(512) 555-0713', mobile: null, title: 'Head of Engineering', department: 'Engineering', accountName: 'NovaTech Industries' },

    // Pacific Coast Medical (3)
    { firstName: 'Dr. Michelle', lastName: 'Tanaka', email: 'michelle.tanaka@pacificcoastmed.com', phone: '(858) 555-0811', mobile: '(858) 555-0812', title: 'Chief of Staff', department: 'Medical', accountName: 'Pacific Coast Medical' },
    { firstName: 'Gregory', lastName: 'Alvarez', email: 'gregory.alvarez@pacificcoastmed.com', phone: '(858) 555-0813', mobile: null, title: 'Administrator', department: 'Administration', accountName: 'Pacific Coast Medical' },
    { firstName: 'Wendy', lastName: 'Chang', email: 'wendy.chang@pacificcoastmed.com', phone: '(858) 555-0814', mobile: '(858) 555-0815', title: 'IT Director', department: 'Information Technology', accountName: 'Pacific Coast Medical' },

    // Ironclad Security (3)
    { firstName: 'Nathan', lastName: 'Reeves', email: 'nathan.reeves@ironcladsec.io', phone: '(703) 555-0911', mobile: '(703) 555-0912', title: 'CEO', department: 'Executive', accountName: 'Ironclad Security' },
    { firstName: 'Sophia', lastName: 'Blackwell', email: 'sophia.blackwell@ironcladsec.io', phone: '(703) 555-0913', mobile: null, title: 'VP of Threat Intelligence', department: 'Security', accountName: 'Ironclad Security' },
    { firstName: 'Derek', lastName: 'Simmons', email: 'derek.simmons@ironcladsec.io', phone: '(703) 555-0914', mobile: '(703) 555-0915', title: 'Director of Sales', department: 'Sales', accountName: 'Ironclad Security' },

    // GreenLeaf Organics (2)
    { firstName: 'Hannah', lastName: 'Fitzgerald', email: 'hannah.fitzgerald@greenleaforganics.com', phone: '(503) 555-1011', mobile: '(503) 555-1012', title: 'Founder & CEO', department: 'Executive', accountName: 'GreenLeaf Organics' },
    { firstName: 'Ethan', lastName: 'Morales', email: 'ethan.morales@greenleaforganics.com', phone: '(503) 555-1013', mobile: null, title: 'Operations Manager', department: 'Operations', accountName: 'GreenLeaf Organics' },

    // Titan Construction (3)
    { firstName: 'Frank', lastName: 'DeLuca', email: 'frank.deluca@titanconstruction.com', phone: '(602) 555-1121', mobile: '(602) 555-1122', title: 'President', department: 'Executive', accountName: 'Titan Construction' },
    { firstName: 'Maria', lastName: 'Santiago', email: 'maria.santiago@titanconstruction.com', phone: '(602) 555-1123', mobile: null, title: 'VP of Project Management', department: 'Project Management', accountName: 'Titan Construction' },
    { firstName: 'Roger', lastName: 'Whitfield', email: 'roger.whitfield@titanconstruction.com', phone: '(602) 555-1124', mobile: '(602) 555-1125', title: 'CFO', department: 'Finance', accountName: 'Titan Construction' },

    // DataStream Analytics (3)
    { firstName: 'Priya', lastName: 'Sharma', email: 'priya.sharma@datastreamanalytics.com', phone: '(206) 555-1211', mobile: '(206) 555-1212', title: 'CEO', department: 'Executive', accountName: 'DataStream Analytics' },
    { firstName: 'Jason', lastName: 'McCarthy', email: 'jason.mccarthy@datastreamanalytics.com', phone: '(206) 555-1213', mobile: null, title: 'CTO', department: 'Engineering', accountName: 'DataStream Analytics' },
    { firstName: 'Olivia', lastName: 'Grant', email: 'olivia.grant@datastreamanalytics.com', phone: '(206) 555-1214', mobile: '(206) 555-1215', title: 'VP of Business Development', department: 'Sales', accountName: 'DataStream Analytics' },

    // Harmony Wellness (3)
    { firstName: 'Dr. Karen', lastName: 'Hoffman', email: 'karen.hoffman@harmonywellness.com', phone: '(303) 555-1311', mobile: '(303) 555-1312', title: 'Medical Director', department: 'Medical', accountName: 'Harmony Wellness' },
    { firstName: 'Tyler', lastName: 'Bennett', email: 'tyler.bennett@harmonywellness.com', phone: '(303) 555-1313', mobile: null, title: 'COO', department: 'Operations', accountName: 'Harmony Wellness' },
    { firstName: 'Megan', lastName: 'Cross', email: 'megan.cross@harmonywellness.com', phone: '(303) 555-1314', mobile: '(303) 555-1315', title: 'Director of Corporate Programs', department: 'Business Development', accountName: 'Harmony Wellness' },

    // Blueprint Capital (3)
    { firstName: 'Andrew', lastName: 'Whitmore', email: 'andrew.whitmore@blueprintcapital.com', phone: '(312) 555-1411', mobile: '(312) 555-1412', title: 'Senior Managing Partner', department: 'Executive', accountName: 'Blueprint Capital' },
    { firstName: 'Laura', lastName: 'Jennings', email: 'laura.jennings@blueprintcapital.com', phone: '(312) 555-1413', mobile: null, title: 'Partner — Healthcare', department: 'Investments', accountName: 'Blueprint Capital' },
    { firstName: 'Vincent', lastName: 'Zhao', email: 'vincent.zhao@blueprintcapital.com', phone: '(312) 555-1414', mobile: '(312) 555-1415', title: 'VP of Portfolio Operations', department: 'Portfolio Operations', accountName: 'Blueprint Capital' },

    // Velocity Logistics (3)
    { firstName: 'George', lastName: 'Callahan', email: 'george.callahan@velocitylogistics.com', phone: '(901) 555-1511', mobile: '(901) 555-1512', title: 'CEO', department: 'Executive', accountName: 'Velocity Logistics' },
    { firstName: 'Natalie', lastName: 'Perez', email: 'natalie.perez@velocitylogistics.com', phone: '(901) 555-1513', mobile: null, title: 'VP of Supply Chain', department: 'Operations', accountName: 'Velocity Logistics' },
    { firstName: 'Steve', lastName: 'Hammond', email: 'steve.hammond@velocitylogistics.com', phone: '(901) 555-1514', mobile: '(901) 555-1515', title: 'Director of Technology', department: 'Engineering', accountName: 'Velocity Logistics' },

    // Crestview Insurance (3)
    { firstName: 'Barbara', lastName: 'McKinney', email: 'barbara.mckinney@crestviewinsurance.com', phone: '(860) 555-1611', mobile: '(860) 555-1612', title: 'President & CEO', department: 'Executive', accountName: 'Crestview Insurance' },
    { firstName: 'Howard', lastName: 'Crane', email: 'howard.crane@crestviewinsurance.com', phone: '(860) 555-1613', mobile: null, title: 'Chief Actuary', department: 'Actuarial', accountName: 'Crestview Insurance' },
    { firstName: 'Julie', lastName: 'Lawson', email: 'julie.lawson@crestviewinsurance.com', phone: '(860) 555-1614', mobile: '(860) 555-1615', title: 'VP of Claims', department: 'Claims', accountName: 'Crestview Insurance' },

    // Solaris Biotech (3)
    { firstName: 'Dr. Anil', lastName: 'Kapoor', email: 'anil.kapoor@solarisbiotech.com', phone: '(919) 555-1711', mobile: '(919) 555-1712', title: 'CEO & Co-Founder', department: 'Executive', accountName: 'Solaris Biotech' },
    { firstName: 'Christine', lastName: 'Wallace', email: 'christine.wallace@solarisbiotech.com', phone: '(919) 555-1713', mobile: null, title: 'Chief Scientific Officer', department: 'Research', accountName: 'Solaris Biotech' },
    { firstName: 'Martin', lastName: 'Reyes', email: 'martin.reyes@solarisbiotech.com', phone: '(919) 555-1714', mobile: '(919) 555-1715', title: 'VP of Business Development', department: 'Business Development', accountName: 'Solaris Biotech' },

    // Pinnacle Media Group (3)
    { firstName: 'Rebecca', lastName: 'Ashford', email: 'rebecca.ashford@pinnaclemedia.io', phone: '(310) 555-1811', mobile: '(310) 555-1812', title: 'CEO', department: 'Executive', accountName: 'Pinnacle Media Group' },
    { firstName: 'Kyle', lastName: 'Dunn', email: 'kyle.dunn@pinnaclemedia.io', phone: '(310) 555-1813', mobile: null, title: 'CTO', department: 'Engineering', accountName: 'Pinnacle Media Group' },
    { firstName: 'Samantha', lastName: 'Price', email: 'samantha.price@pinnaclemedia.io', phone: '(310) 555-1814', mobile: '(310) 555-1815', title: 'VP of Ad Operations', department: 'Ad Operations', accountName: 'Pinnacle Media Group' },
  ];

  // Insert contacts and build lookup maps
  const insertedContacts: Array<{
    id: string;
    firstName: string;
    lastName: string;
    accountName: string;
  }> = [];

  for (const c of contactData) {
    const { accountName, ...contactFields } = c;
    const inserted = db
      .insert(contacts)
      .values({
        ...contactFields,
        accountId: acctId(accountName),
        ownerId,
      })
      .returning()
      .get();
    insertedContacts.push({
      id: inserted.id,
      firstName: inserted.firstName,
      lastName: inserted.lastName,
      accountName,
    });
  }
  console.log(`  Created ${insertedContacts.length} contacts`);

  // Helpers for lookups
  function contactIdByName(firstName: string, lastName: string): string {
    const found = insertedContacts.find(
      (c) => c.firstName === firstName && c.lastName === lastName,
    );
    if (!found) throw new Error(`Contact not found: ${firstName} ${lastName}`);
    return found.id;
  }

  function firstContactForAccount(accountName: string): string {
    const found = insertedContacts.find((c) => c.accountName === accountName);
    if (!found) throw new Error(`No contacts for account: ${accountName}`);
    return found.id;
  }

  // =========================================================================
  // 4. OPPORTUNITIES (30 total)
  // =========================================================================
  console.log('Creating opportunities...');

  const opportunityData = [
    // --- PROSPECTING (6) ---
    {
      name: 'Quantum Dynamics — Enterprise Platform License',
      amount: 185_000,
      stage: 'prospecting',
      probability: 10,
      closeDate: futureDate(120),
      description: 'Initial interest in our enterprise platform for automating their internal workflows. Early conversations with VP of Sales.',
      accountName: 'Quantum Dynamics',
      contactFirst: 'David',
      contactLast: 'Park',
    },
    {
      name: 'GreenLeaf Organics — POS Integration',
      amount: 42_000,
      stage: 'prospecting',
      probability: 10,
      closeDate: futureDate(150),
      description: 'GreenLeaf is exploring POS system upgrades for their 8 retail locations. Very early stage.',
      accountName: 'GreenLeaf Organics',
      contactFirst: 'Ethan',
      contactLast: 'Morales',
    },
    {
      name: 'NovaTech Industries — DevOps Tooling',
      amount: 28_000,
      stage: 'prospecting',
      probability: 15,
      closeDate: futureDate(100),
      description: 'Startup looking for CI/CD pipeline enhancements. CEO showed interest at a tech conference.',
      accountName: 'NovaTech Industries',
      contactFirst: 'Alex',
      contactLast: 'Nguyen',
    },
    {
      name: 'Harmony Wellness — Corporate Wellness Portal',
      amount: 75_000,
      stage: 'prospecting',
      probability: 10,
      closeDate: futureDate(130),
      description: 'Corporate wellness program management platform. Initial outreach to Director of Corporate Programs.',
      accountName: 'Harmony Wellness',
      contactFirst: 'Megan',
      contactLast: 'Cross',
    },
    {
      name: 'Velocity Logistics — Route Optimization Add-on',
      amount: 95_000,
      stage: 'prospecting',
      probability: 15,
      closeDate: futureDate(140),
      description: 'Potential add-on module for their existing logistics platform to enhance route optimization capabilities.',
      accountName: 'Velocity Logistics',
      contactFirst: 'Steve',
      contactLast: 'Hammond',
    },
    {
      name: 'Pinnacle Media Group — Audience Analytics Platform',
      amount: 120_000,
      stage: 'prospecting',
      probability: 10,
      closeDate: futureDate(160),
      description: 'Pinnacle is evaluating next-gen audience analytics solutions. Very early discussions with CTO.',
      accountName: 'Pinnacle Media Group',
      contactFirst: 'Kyle',
      contactLast: 'Dunn',
    },

    // --- DISCOVERY (5) ---
    {
      name: 'Meridian Health — Patient Portal Upgrade',
      amount: 320_000,
      stage: 'discovery',
      probability: 30,
      closeDate: futureDate(90),
      description: 'Meridian wants to overhaul their patient-facing portal with better telemedicine and scheduling. Discovery calls ongoing with IT Director.',
      accountName: 'Meridian Health Systems',
      contactFirst: 'Angela',
      contactLast: 'Rivera',
    },
    {
      name: 'Ironclad Security — Threat Intelligence Suite',
      amount: 210_000,
      stage: 'discovery',
      probability: 25,
      closeDate: futureDate(75),
      description: 'Expanding their threat detection capabilities. Technical evaluation with VP of Threat Intelligence.',
      accountName: 'Ironclad Security',
      contactFirst: 'Sophia',
      contactLast: 'Blackwell',
    },
    {
      name: 'Titan Construction — Project Management SaaS',
      amount: 155_000,
      stage: 'discovery',
      probability: 30,
      closeDate: futureDate(85),
      description: 'Replacing legacy project management tools. VP of Project Management driving the evaluation.',
      accountName: 'Titan Construction',
      contactFirst: 'Maria',
      contactLast: 'Santiago',
    },
    {
      name: 'Solaris Biotech — Lab Data Management',
      amount: 480_000,
      stage: 'discovery',
      probability: 25,
      closeDate: futureDate(110),
      description: 'Enterprise lab information management system to support clinical trial data. CSO leading technical requirements gathering.',
      accountName: 'Solaris Biotech',
      contactFirst: 'Christine',
      contactLast: 'Wallace',
    },
    {
      name: 'DataStream Analytics — Real-Time Dashboard Module',
      amount: 88_000,
      stage: 'discovery',
      probability: 35,
      closeDate: futureDate(60),
      description: 'Additional dashboard capabilities for their analytics platform. CTO interested in embedded BI features.',
      accountName: 'DataStream Analytics',
      contactFirst: 'Jason',
      contactLast: 'McCarthy',
    },

    // --- PROPOSAL (4) ---
    {
      name: 'Atlas Financial — Risk Analytics Suite',
      amount: 750_000,
      stage: 'proposal',
      probability: 50,
      closeDate: futureDate(45),
      description: 'Comprehensive risk analytics platform for portfolio management. Proposal sent to Chief Risk Officer. Competing against two other vendors.',
      accountName: 'Atlas Financial Group',
      contactFirst: 'Daniel',
      contactLast: 'Kim',
    },
    {
      name: 'Sterling Manufacturing — Quality Control System',
      amount: 280_000,
      stage: 'proposal',
      probability: 55,
      closeDate: futureDate(30),
      description: 'Automated quality control and defect detection system. Proposal includes IoT sensor integration. Strong champion in VP of Engineering.',
      accountName: 'Sterling Manufacturing Co',
      contactFirst: 'Kevin',
      contactLast: 'Brooks',
    },
    {
      name: 'Pacific Coast Medical — Telemedicine Platform',
      amount: 420_000,
      stage: 'proposal',
      probability: 50,
      closeDate: futureDate(50),
      description: 'Full telemedicine solution for 15 clinic locations. Proposal includes HIPAA compliance module. IT Director is primary evaluator.',
      accountName: 'Pacific Coast Medical',
      contactFirst: 'Wendy',
      contactLast: 'Chang',
    },
    {
      name: 'Crestview Insurance — Claims Processing Automation',
      amount: 550_000,
      stage: 'proposal',
      probability: 45,
      closeDate: futureDate(55),
      description: 'AI-powered claims processing to reduce turnaround time by 60%. VP of Claims championing internally.',
      accountName: 'Crestview Insurance',
      contactFirst: 'Julie',
      contactLast: 'Lawson',
    },

    // --- NEGOTIATION (4) ---
    {
      name: 'Zenith Energy — Grid Management Platform',
      amount: 1_200_000,
      stage: 'negotiation',
      probability: 75,
      closeDate: futureDate(20),
      description: 'Smart grid management platform for renewable energy assets. Final contract negotiations with General Counsel. Pricing and SLA terms being finalized.',
      accountName: 'Zenith Energy Partners',
      contactFirst: 'Charles',
      contactLast: 'Erikson',
    },
    {
      name: 'Blueprint Capital — Portfolio Analytics Dashboard',
      amount: 380_000,
      stage: 'negotiation',
      probability: 80,
      closeDate: futureDate(15),
      description: 'Custom portfolio performance analytics. Legal review of MSA in progress. VP of Portfolio Operations pushing for Q1 start.',
      accountName: 'Blueprint Capital',
      contactFirst: 'Vincent',
      contactLast: 'Zhao',
    },
    {
      name: 'Apex Retail — Omnichannel Inventory System',
      amount: 195_000,
      stage: 'negotiation',
      probability: 70,
      closeDate: futureDate(10),
      description: 'Unified inventory management across online and 150 physical retail locations. Head of Sales negotiating final discount structure.',
      accountName: 'Apex Retail Solutions',
      contactFirst: 'Jessica',
      contactLast: 'Torres',
    },
    {
      name: 'Quantum Dynamics — AI Analytics Module',
      amount: 340_000,
      stage: 'negotiation',
      probability: 75,
      closeDate: futureDate(12),
      description: 'Add-on AI analytics module for existing platform. CTO approved technical requirements. Negotiating multi-year licensing terms.',
      accountName: 'Quantum Dynamics',
      contactFirst: 'Sarah',
      contactLast: 'Martinez',
    },

    // --- CLOSED WON (5) ---
    {
      name: 'Zenith Energy — Solar Monitoring System',
      amount: 890_000,
      stage: 'closed_won',
      probability: 100,
      closeDate: pastDate(15),
      description: 'Monitoring and maintenance platform for 200MW solar installation portfolio. 3-year contract signed. Implementation kickoff scheduled.',
      accountName: 'Zenith Energy Partners',
      contactFirst: 'Marcus',
      contactLast: 'Johnson',
    },
    {
      name: 'Atlas Financial — Compliance Reporting Platform',
      amount: 420_000,
      stage: 'closed_won',
      probability: 100,
      closeDate: pastDate(30),
      description: 'Regulatory compliance and automated reporting for SEC and FINRA requirements. Won against Bloomberg competitor.',
      accountName: 'Atlas Financial Group',
      contactFirst: 'Richard',
      contactLast: 'Goldstein',
    },
    {
      name: 'DataStream Analytics — Data Pipeline Infrastructure',
      amount: 175_000,
      stage: 'closed_won',
      probability: 100,
      closeDate: pastDate(45),
      description: 'Scalable data ingestion pipeline supporting 10TB/day throughput. Deployed to production successfully.',
      accountName: 'DataStream Analytics',
      contactFirst: 'Priya',
      contactLast: 'Sharma',
    },
    {
      name: 'Meridian Health — EHR Integration',
      amount: 1_100_000,
      stage: 'closed_won',
      probability: 100,
      closeDate: pastDate(60),
      description: 'Electronic health record integration across all 12 clinics and 3 hospitals. Largest deal of Q4. Implementation 40% complete.',
      accountName: 'Meridian Health Systems',
      contactFirst: 'Dr. Robert',
      contactLast: 'Thompson',
    },
    {
      name: 'Velocity Logistics — Fleet Tracking System',
      amount: 230_000,
      stage: 'closed_won',
      probability: 100,
      closeDate: pastDate(20),
      description: 'GPS-based fleet tracking for 800+ vehicles. Includes driver behavior analytics and fuel optimization.',
      accountName: 'Velocity Logistics',
      contactFirst: 'George',
      contactLast: 'Callahan',
    },

    // --- CLOSED LOST (5) ---
    {
      name: 'Ironclad Security — Managed SOC Service',
      amount: 600_000,
      stage: 'closed_lost',
      probability: 0,
      closeDate: pastDate(25),
      description: 'Lost to CrowdStrike. Client felt their existing relationship offered better integration with current tools. Pricing was competitive but ecosystem lock-in won.',
      accountName: 'Ironclad Security',
      contactFirst: 'Nathan',
      contactLast: 'Reeves',
    },
    {
      name: 'GreenLeaf Organics — Supply Chain Platform',
      amount: 65_000,
      stage: 'closed_lost',
      probability: 0,
      closeDate: pastDate(40),
      description: 'Budget constraints. GreenLeaf decided to postpone the project to next fiscal year due to tighter margins in Q3.',
      accountName: 'GreenLeaf Organics',
      contactFirst: 'Hannah',
      contactLast: 'Fitzgerald',
    },
    {
      name: 'Titan Construction — Safety Compliance Module',
      amount: 180_000,
      stage: 'closed_lost',
      probability: 0,
      closeDate: pastDate(35),
      description: 'Lost to Procore. Titan decided to consolidate all construction management under a single vendor rather than best-of-breed approach.',
      accountName: 'Titan Construction',
      contactFirst: 'Frank',
      contactLast: 'DeLuca',
    },
    {
      name: 'Solaris Biotech — Clinical Trial Dashboard',
      amount: 350_000,
      stage: 'closed_lost',
      probability: 0,
      closeDate: pastDate(50),
      description: 'Project deprioritized after Phase 2 clinical trial results required budget reallocation to R&D. May revisit in 6 months.',
      accountName: 'Solaris Biotech',
      contactFirst: 'Dr. Anil',
      contactLast: 'Kapoor',
    },
    {
      name: 'Pinnacle Media — Content Management System',
      amount: 290_000,
      stage: 'closed_lost',
      probability: 0,
      closeDate: pastDate(55),
      description: 'Lost to internal build decision. Pinnacle CTO decided to build a custom CMS with their in-house engineering team.',
      accountName: 'Pinnacle Media Group',
      contactFirst: 'Rebecca',
      contactLast: 'Ashford',
    },
  ];

  const insertedOpps: Array<{
    id: string;
    name: string;
    accountName: string;
    stage: string;
  }> = [];

  for (const opp of opportunityData) {
    const { accountName, contactFirst, contactLast, ...oppFields } = opp;
    const inserted = db
      .insert(opportunities)
      .values({
        ...oppFields,
        accountId: acctId(accountName),
        contactId: contactIdByName(contactFirst, contactLast),
        ownerId,
      })
      .returning()
      .get();
    insertedOpps.push({
      id: inserted.id,
      name: inserted.name,
      accountName,
      stage: inserted.stage,
    });
  }
  console.log(`  Created ${insertedOpps.length} opportunities`);

  // Helpers for opp lookup
  function oppIdByName(name: string): string {
    const found = insertedOpps.find((o) => o.name === name);
    if (!found) throw new Error(`Opportunity not found: ${name}`);
    return found.id;
  }

  // =========================================================================
  // 5. ACTIVITIES (72 total)
  // =========================================================================
  console.log('Creating activities...');

  const activityData: Array<{
    type: string;
    subject: string;
    body: string;
    entityType: string;
    entityId: string;
    metadata?: string;
    createdAt: string;
  }> = [
    // -----------------------------------------------------------------------
    // NOTES (25)
    // -----------------------------------------------------------------------
    {
      type: 'note',
      subject: 'Initial contact made',
      body: 'Had a brief intro conversation with James Chen at the TechConnect conference. He expressed interest in our enterprise platform for workflow automation. Seemed very engaged — mentioned they are evaluating solutions this quarter.',
      entityType: 'account',
      entityId: acctId('Quantum Dynamics'),
      createdAt: datetimeOffset(-75),
    },
    {
      type: 'note',
      subject: 'Competitive landscape update',
      body: 'Quantum Dynamics is also looking at ServiceNow and Monday.com. Our differentiator is the AI-driven analytics module. Need to emphasize this in upcoming demo.',
      entityType: 'opportunity',
      entityId: oppIdByName('Quantum Dynamics — Enterprise Platform License'),
      createdAt: datetimeOffset(-60),
    },
    {
      type: 'note',
      subject: 'Budget discussion with CFO',
      body: 'Michael O\'Brien confirmed that Meridian has allocated $1.5M for digital transformation this year. EHR integration is top priority, followed by patient portal upgrade.',
      entityType: 'account',
      entityId: acctId('Meridian Health Systems'),
      createdAt: datetimeOffset(-80),
    },
    {
      type: 'note',
      subject: 'Sent proposal document',
      body: 'Sent the full proposal for the Risk Analytics Suite to Daniel Kim. Includes pricing for 3-year and 5-year terms, implementation timeline, and reference customer case studies.',
      entityType: 'opportunity',
      entityId: oppIdByName('Atlas Financial — Risk Analytics Suite'),
      createdAt: datetimeOffset(-20),
    },
    {
      type: 'note',
      subject: 'Technical requirements gathered',
      body: 'Kevin Brooks outlined Sterling\'s quality control needs: real-time defect detection on 3 production lines, IoT sensor integration (200+ sensors), and historical trend analysis dashboard.',
      entityType: 'contact',
      entityId: contactIdByName('Kevin', 'Brooks'),
      createdAt: datetimeOffset(-35),
    },
    {
      type: 'note',
      subject: 'Site visit completed',
      body: 'Visited Zenith Energy\'s Houston facility. Toured the operations center and met with the renewable energy team. Excellent alignment between our grid management platform and their expansion plans.',
      entityType: 'account',
      entityId: acctId('Zenith Energy Partners'),
      createdAt: datetimeOffset(-40),
    },
    {
      type: 'note',
      subject: 'Contract review feedback',
      body: 'Charles Erikson (General Counsel) sent back redlines on the MSA. Key concerns: liability cap, data residency, and SLA uptime guarantee. Legal team reviewing our response.',
      entityType: 'opportunity',
      entityId: oppIdByName('Zenith Energy — Grid Management Platform'),
      createdAt: datetimeOffset(-10),
    },
    {
      type: 'note',
      subject: 'Champion identified',
      body: 'Julie Lawson (VP of Claims) is our strongest internal champion at Crestview. She presented our ROI analysis to the board and got preliminary approval. Next step: formal procurement process.',
      entityType: 'contact',
      entityId: contactIdByName('Julie', 'Lawson'),
      createdAt: datetimeOffset(-18),
    },
    {
      type: 'note',
      subject: 'Deal signed — implementation planning',
      body: 'Signed the 3-year contract for the Solar Monitoring System. Marcus Johnson will be the primary stakeholder for implementation. Kickoff meeting scheduled for next week.',
      entityType: 'opportunity',
      entityId: oppIdByName('Zenith Energy — Solar Monitoring System'),
      createdAt: datetimeOffset(-14),
    },
    {
      type: 'note',
      subject: 'Post-mortem: lost deal',
      body: 'Reviewed why we lost the Managed SOC deal. Key factors: 1) CrowdStrike had existing integration with their SIEM, 2) Nathan wanted consolidated vendor, 3) Our SOC offering lacked 24/7 tier-1 support. Action item: build out 24/7 SOC capability for next quarter.',
      entityType: 'opportunity',
      entityId: oppIdByName('Ironclad Security — Managed SOC Service'),
      createdAt: datetimeOffset(-22),
    },
    {
      type: 'note',
      subject: 'Startup evaluation notes',
      body: 'NovaTech is a 75-person startup growing fast. CEO Alex Nguyen is technical and detail-oriented. They need developer tooling but have limited budget. Could be a great land-and-expand account.',
      entityType: 'account',
      entityId: acctId('NovaTech Industries'),
      createdAt: datetimeOffset(-50),
    },
    {
      type: 'note',
      subject: 'HIPAA compliance requirements',
      body: 'Wendy Chang outlined Pacific Coast Medical\'s strict HIPAA compliance requirements. We need to provide BAA, conduct a security assessment, and demonstrate SOC 2 Type II certification.',
      entityType: 'contact',
      entityId: contactIdByName('Wendy', 'Chang'),
      createdAt: datetimeOffset(-28),
    },
    {
      type: 'note',
      subject: 'Budget freeze notification',
      body: 'Hannah Fitzgerald informed us that GreenLeaf has implemented a budget freeze for all non-essential IT projects. The supply chain platform purchase is postponed indefinitely. Will follow up in Q2.',
      entityType: 'opportunity',
      entityId: oppIdByName('GreenLeaf Organics — Supply Chain Platform'),
      createdAt: datetimeOffset(-38),
    },
    {
      type: 'note',
      subject: 'Upsell opportunity identified',
      body: 'During the fleet tracking implementation review, George Callahan mentioned interest in a route optimization module for next quarter. Estimated $95K opportunity.',
      entityType: 'account',
      entityId: acctId('Velocity Logistics'),
      createdAt: datetimeOffset(-12),
    },
    {
      type: 'note',
      subject: 'Reference customer provided',
      body: 'Provided Atlas Financial with a reference contact at Morgan Stanley who uses our compliance platform. Daniel Kim plans to schedule a reference call this week.',
      entityType: 'opportunity',
      entityId: oppIdByName('Atlas Financial — Risk Analytics Suite'),
      createdAt: datetimeOffset(-15),
    },
    {
      type: 'note',
      subject: 'POC results positive',
      body: 'DataStream Analytics completed a 2-week proof of concept for the real-time dashboard module. Jason McCarthy reported 3x improvement in query performance vs. their current solution. Strong buy signal.',
      entityType: 'opportunity',
      entityId: oppIdByName('DataStream Analytics — Real-Time Dashboard Module'),
      createdAt: datetimeOffset(-8),
    },
    {
      type: 'note',
      subject: 'Org chart mapped',
      body: 'Mapped out the decision-making structure at Blueprint Capital. Andrew Whitmore (Senior Managing Partner) has final sign-off authority. Laura Jennings influences healthcare investments. Vincent Zhao manages day-to-day vendor relationships.',
      entityType: 'account',
      entityId: acctId('Blueprint Capital'),
      createdAt: datetimeOffset(-30),
    },
    {
      type: 'note',
      subject: 'Trade show follow-up',
      body: 'Met Rebecca Ashford at DMEXCO. Pinnacle Media is evaluating audience analytics platforms. She mentioned frustration with their current vendor\'s reporting capabilities. Good entry point.',
      entityType: 'contact',
      entityId: contactIdByName('Rebecca', 'Ashford'),
      createdAt: datetimeOffset(-55),
    },
    {
      type: 'note',
      subject: 'Implementation milestone reached',
      body: 'Meridian Health EHR integration has reached 40% completion. All 12 clinics now have staging environments. Production rollout begins next month, starting with 3 pilot clinics.',
      entityType: 'opportunity',
      entityId: oppIdByName('Meridian Health — EHR Integration'),
      createdAt: datetimeOffset(-5),
    },
    {
      type: 'note',
      subject: 'Internal build decision',
      body: 'Pinnacle Media CTO Kyle Dunn decided to build their CMS in-house. He believes their engineering team can deliver a custom solution faster. This is a common pattern with tech-forward media companies.',
      entityType: 'opportunity',
      entityId: oppIdByName('Pinnacle Media — Content Management System'),
      createdAt: datetimeOffset(-52),
    },
    {
      type: 'note',
      subject: 'Pricing negotiation update',
      body: 'Jessica Torres pushed back on our list price for the omnichannel inventory system. Offered a 12% discount for a 2-year commitment. Awaiting her response.',
      entityType: 'opportunity',
      entityId: oppIdByName('Apex Retail — Omnichannel Inventory System'),
      createdAt: datetimeOffset(-6),
    },
    {
      type: 'note',
      subject: 'Quarterly business review completed',
      body: 'Conducted QBR with DataStream Analytics. Priya Sharma very satisfied with data pipeline performance. Usage up 40% since deployment. Expansion opportunities in ML model serving.',
      entityType: 'account',
      entityId: acctId('DataStream Analytics'),
      createdAt: datetimeOffset(-3),
    },
    {
      type: 'note',
      subject: 'Procore selection confirmed',
      body: 'Frank DeLuca confirmed Titan Construction chose Procore for their safety compliance needs. Key reason: Procore integrates with their existing project management suite. Lesson learned: need to strengthen integration partnerships.',
      entityType: 'opportunity',
      entityId: oppIdByName('Titan Construction — Safety Compliance Module'),
      createdAt: datetimeOffset(-33),
    },
    {
      type: 'note',
      subject: 'Clinical trial impact on deal',
      body: 'Dr. Kapoor shared that Phase 2 trial results for their lead compound were inconclusive, requiring additional studies. Board redirected $2M from IT budget to R&D. Clinical Trial Dashboard project shelved for now.',
      entityType: 'opportunity',
      entityId: oppIdByName('Solaris Biotech — Clinical Trial Dashboard'),
      createdAt: datetimeOffset(-48),
    },
    {
      type: 'note',
      subject: 'New stakeholder introduced',
      body: 'Tyler Bennett (COO of Harmony Wellness) joined the evaluation for the corporate wellness portal. He\'s focused on scalability — they plan to onboard 50 new corporate clients this year.',
      entityType: 'contact',
      entityId: contactIdByName('Tyler', 'Bennett'),
      createdAt: datetimeOffset(-42),
    },

    // -----------------------------------------------------------------------
    // CALLS (13)
    // -----------------------------------------------------------------------
    {
      type: 'call',
      subject: 'Discovery call with CTO',
      body: 'Spent 45 minutes with Sarah Martinez discussing Quantum Dynamics\' technical architecture. They run a hybrid cloud environment (AWS + on-prem). Key requirement: seamless integration with their existing Kubernetes clusters.',
      entityType: 'contact',
      entityId: contactIdByName('Sarah', 'Martinez'),
      createdAt: datetimeOffset(-65),
    },
    {
      type: 'call',
      subject: 'Product demo — Risk Analytics Suite',
      body: 'Conducted a 90-minute product demo for Atlas Financial team (Daniel Kim, Catherine Wells, and 3 analysts). Strong engagement on real-time risk scoring feature. Catherine asked about FIX protocol integration.',
      entityType: 'opportunity',
      entityId: oppIdByName('Atlas Financial — Risk Analytics Suite'),
      createdAt: datetimeOffset(-25),
    },
    {
      type: 'call',
      subject: 'Pricing review call with CEO',
      body: 'Amanda Foster called to discuss pricing for the omnichannel inventory system. She wants volume discounts for 150+ stores. I offered tiered pricing and agreed to send a revised proposal.',
      entityType: 'contact',
      entityId: contactIdByName('Amanda', 'Foster'),
      createdAt: datetimeOffset(-9),
    },
    {
      type: 'call',
      subject: 'Technical deep-dive with engineering team',
      body: 'Two-hour technical session with Meridian Health IT team. Covered HL7 FHIR integration, data migration strategy, and failover requirements. Angela Rivera will send their API documentation.',
      entityType: 'opportunity',
      entityId: oppIdByName('Meridian Health — Patient Portal Upgrade'),
      createdAt: datetimeOffset(-16),
    },
    {
      type: 'call',
      subject: 'Contract negotiation call',
      body: 'Negotiation call with Charles Erikson on Zenith Energy grid management deal. Resolved liability cap issue (agreed on 2x annual contract value). Remaining: data residency and SLA terms.',
      entityType: 'opportunity',
      entityId: oppIdByName('Zenith Energy — Grid Management Platform'),
      createdAt: datetimeOffset(-7),
    },
    {
      type: 'call',
      subject: 'Quarterly check-in call',
      body: 'Quarterly check-in with George Callahan. Fleet tracking system performing well — 99.8% uptime. He confirmed the route optimization add-on is in their Q2 budget planning.',
      entityType: 'contact',
      entityId: contactIdByName('George', 'Callahan'),
      createdAt: datetimeOffset(-11),
    },
    {
      type: 'call',
      subject: 'POC kickoff call',
      body: 'Kicked off the proof-of-concept with DataStream Analytics CTO Jason McCarthy. Set up a test environment with their sample dataset (500GB). Success criteria: sub-second dashboard load times.',
      entityType: 'opportunity',
      entityId: oppIdByName('DataStream Analytics — Real-Time Dashboard Module'),
      createdAt: datetimeOffset(-22),
    },
    {
      type: 'call',
      subject: 'Stakeholder alignment call',
      body: 'Call with Blueprint Capital VP of Portfolio Operations Vincent Zhao and partner Laura Jennings. Aligned on implementation timeline: want to go live before end of Q1 for board reporting.',
      entityType: 'opportunity',
      entityId: oppIdByName('Blueprint Capital — Portfolio Analytics Dashboard'),
      createdAt: datetimeOffset(-13),
    },
    {
      type: 'call',
      subject: 'Post-loss feedback call',
      body: 'Candid conversation with Nathan Reeves about why we lost the SOC deal. He appreciated our proposal but CrowdStrike\'s ecosystem integration was the deciding factor. Offered to stay in touch for future opportunities.',
      entityType: 'contact',
      entityId: contactIdByName('Nathan', 'Reeves'),
      createdAt: datetimeOffset(-20),
    },
    {
      type: 'call',
      subject: 'Intro call with Solaris Biotech',
      body: 'Introductory call with Martin Reyes about Solaris Biotech\'s data management needs. Their current system can\'t handle the volume of data from Phase 3 trials. Scheduled a technical follow-up with Christine Wallace.',
      entityType: 'contact',
      entityId: contactIdByName('Martin', 'Reyes'),
      createdAt: datetimeOffset(-58),
    },
    {
      type: 'call',
      subject: 'Demo for Crestview Insurance',
      body: 'Demoed the claims processing automation to Julie Lawson and Howard Crane (Chief Actuary). Howard was impressed by the ML-based fraud detection component. Julie to present ROI analysis to board next week.',
      entityType: 'opportunity',
      entityId: oppIdByName('Crestview Insurance — Claims Processing Automation'),
      createdAt: datetimeOffset(-24),
    },
    {
      type: 'call',
      subject: 'Lab data management requirements call',
      body: 'Detailed requirements call with Christine Wallace. Key needs: 21 CFR Part 11 compliance, audit trails, and integration with their Agilent LIMS. Complex project — need to involve our life sciences team.',
      entityType: 'opportunity',
      entityId: oppIdByName('Solaris Biotech — Lab Data Management'),
      createdAt: datetimeOffset(-32),
    },
    {
      type: 'call',
      subject: 'Follow-up on corporate wellness platform',
      body: 'Follow-up call with Megan Cross about the corporate wellness portal. She shared their growth targets: 50 new corporate clients in 2026. Platform needs to support white-labeling and SSO.',
      entityType: 'contact',
      entityId: contactIdByName('Megan', 'Cross'),
      createdAt: datetimeOffset(-36),
    },

    // -----------------------------------------------------------------------
    // EMAILS (14)
    // -----------------------------------------------------------------------
    {
      type: 'email',
      subject: 'Follow-up on proposal — Atlas Financial Risk Analytics',
      body: 'Sent follow-up email to Daniel Kim regarding the Risk Analytics Suite proposal. Included updated pricing with the multi-year discount he requested and case study from a similar financial services client.',
      entityType: 'opportunity',
      entityId: oppIdByName('Atlas Financial — Risk Analytics Suite'),
      createdAt: datetimeOffset(-17),
    },
    {
      type: 'email',
      subject: 'Contract terms sent — Zenith Energy',
      body: 'Sent revised contract to Charles Erikson with updated liability terms and data residency provisions. Our legal team added a US-only data storage clause as requested.',
      entityType: 'opportunity',
      entityId: oppIdByName('Zenith Energy — Grid Management Platform'),
      createdAt: datetimeOffset(-8),
    },
    {
      type: 'email',
      subject: 'Welcome aboard — DataStream Analytics',
      body: 'Sent welcome email to Priya Sharma with onboarding documentation, implementation timeline, and assigned customer success manager contact information.',
      entityType: 'opportunity',
      entityId: oppIdByName('DataStream Analytics — Data Pipeline Infrastructure'),
      createdAt: datetimeOffset(-43),
    },
    {
      type: 'email',
      subject: 'Revised pricing proposal — Apex Retail',
      body: 'Sent Jessica Torres the revised pricing with tiered volume discounts: 15% off for 2-year commitment on the omnichannel inventory system. Included ROI calculator spreadsheet.',
      entityType: 'opportunity',
      entityId: oppIdByName('Apex Retail — Omnichannel Inventory System'),
      createdAt: datetimeOffset(-5),
    },
    {
      type: 'email',
      subject: 'Technical specifications document',
      body: 'Emailed Kevin Brooks the detailed technical specifications for the quality control system, including IoT sensor compatibility matrix, network requirements, and API documentation.',
      entityType: 'contact',
      entityId: contactIdByName('Kevin', 'Brooks'),
      createdAt: datetimeOffset(-30),
    },
    {
      type: 'email',
      subject: 'Implementation kickoff details',
      body: 'Sent Marcus Johnson the implementation kickoff agenda, team roster, and project timeline for the Solar Monitoring System. First milestone: sensor deployment at 3 pilot sites within 30 days.',
      entityType: 'opportunity',
      entityId: oppIdByName('Zenith Energy — Solar Monitoring System'),
      createdAt: datetimeOffset(-12),
    },
    {
      type: 'email',
      subject: 'Security assessment documentation',
      body: 'Sent Wendy Chang our SOC 2 Type II audit report, BAA template, and penetration test results as requested for HIPAA compliance review of the telemedicine platform.',
      entityType: 'contact',
      entityId: contactIdByName('Wendy', 'Chang'),
      createdAt: datetimeOffset(-24),
    },
    {
      type: 'email',
      subject: 'Proposal — Crestview Claims Automation',
      body: 'Sent formal proposal to Barbara McKinney and Julie Lawson for the claims processing automation system. Proposal includes executive summary, ROI projections, implementation phases, and customer references.',
      entityType: 'opportunity',
      entityId: oppIdByName('Crestview Insurance — Claims Processing Automation'),
      createdAt: datetimeOffset(-19),
    },
    {
      type: 'email',
      subject: 'Thank you for choosing NovaCRM',
      body: 'Sent thank-you email to Richard Goldstein following the signed compliance reporting platform deal. Included next steps for onboarding and implementation timeline.',
      entityType: 'opportunity',
      entityId: oppIdByName('Atlas Financial — Compliance Reporting Platform'),
      createdAt: datetimeOffset(-28),
    },
    {
      type: 'email',
      subject: 'Follow-up — Harmony Wellness evaluation',
      body: 'Sent Dr. Karen Hoffman a personalized email about our wellness platform\'s teletherapy integration capabilities and client success stories from similar healthcare organizations.',
      entityType: 'contact',
      entityId: contactIdByName('Dr. Karen', 'Hoffman'),
      createdAt: datetimeOffset(-38),
    },
    {
      type: 'email',
      subject: 'Quarterly business review summary',
      body: 'Sent Priya Sharma the QBR summary document: usage metrics (40% increase), support ticket analysis, product roadmap preview, and recommendations for optimizing their data pipeline.',
      entityType: 'account',
      entityId: acctId('DataStream Analytics'),
      createdAt: datetimeOffset(-2),
    },
    {
      type: 'email',
      subject: 'MSA review — Blueprint Capital',
      body: 'Sent Andrew Whitmore the Master Services Agreement for the Portfolio Analytics Dashboard. Included our standard terms with the custom IP provisions his legal team requested.',
      entityType: 'opportunity',
      entityId: oppIdByName('Blueprint Capital — Portfolio Analytics Dashboard'),
      createdAt: datetimeOffset(-10),
    },
    {
      type: 'email',
      subject: 'Partnership proposal — NovaTech',
      body: 'Sent Alex Nguyen a startup-friendly pricing proposal for DevOps tooling. Included 30% startup discount and flexible month-to-month billing option. Also attached case study from a similar Series B company.',
      entityType: 'opportunity',
      entityId: oppIdByName('NovaTech Industries — DevOps Tooling'),
      createdAt: datetimeOffset(-45),
    },
    {
      type: 'email',
      subject: 'Re-engagement email — Solaris Biotech',
      body: 'Sent Martin Reyes a re-engagement email about the lab data management opportunity. Shared a new case study from a pharma client who achieved 50% faster regulatory submissions with our platform.',
      entityType: 'contact',
      entityId: contactIdByName('Martin', 'Reyes'),
      createdAt: datetimeOffset(-15),
    },

    // -----------------------------------------------------------------------
    // STAGE CHANGES (15)
    // -----------------------------------------------------------------------
    // Zenith Energy — Grid Management Platform journey
    {
      type: 'stage_change',
      subject: 'Stage changed: Prospecting → Discovery',
      body: 'Moved to discovery after successful intro meeting with VP of Renewable Operations.',
      entityType: 'opportunity',
      entityId: oppIdByName('Zenith Energy — Grid Management Platform'),
      metadata: JSON.stringify({ oldStage: 'prospecting', newStage: 'discovery' }),
      createdAt: datetimeOffset(-55),
    },
    {
      type: 'stage_change',
      subject: 'Stage changed: Discovery → Proposal',
      body: 'Technical requirements confirmed. Sending formal proposal for grid management platform.',
      entityType: 'opportunity',
      entityId: oppIdByName('Zenith Energy — Grid Management Platform'),
      metadata: JSON.stringify({ oldStage: 'discovery', newStage: 'proposal' }),
      createdAt: datetimeOffset(-35),
    },
    {
      type: 'stage_change',
      subject: 'Stage changed: Proposal → Negotiation',
      body: 'Proposal accepted. Entering contract negotiation with General Counsel.',
      entityType: 'opportunity',
      entityId: oppIdByName('Zenith Energy — Grid Management Platform'),
      metadata: JSON.stringify({ oldStage: 'proposal', newStage: 'negotiation' }),
      createdAt: datetimeOffset(-15),
    },

    // Atlas Financial — Risk Analytics journey
    {
      type: 'stage_change',
      subject: 'Stage changed: Prospecting → Discovery',
      body: 'Initial demo impressed the risk management team. Moving to full discovery phase.',
      entityType: 'opportunity',
      entityId: oppIdByName('Atlas Financial — Risk Analytics Suite'),
      metadata: JSON.stringify({ oldStage: 'prospecting', newStage: 'discovery' }),
      createdAt: datetimeOffset(-45),
    },
    {
      type: 'stage_change',
      subject: 'Stage changed: Discovery → Proposal',
      body: 'Completed technical evaluation. Sending comprehensive proposal with 3-year and 5-year options.',
      entityType: 'opportunity',
      entityId: oppIdByName('Atlas Financial — Risk Analytics Suite'),
      metadata: JSON.stringify({ oldStage: 'discovery', newStage: 'proposal' }),
      createdAt: datetimeOffset(-22),
    },

    // Meridian Health — EHR Integration (closed won journey)
    {
      type: 'stage_change',
      subject: 'Stage changed: Discovery → Proposal',
      body: 'Completed requirements gathering across all 12 clinics. Sending proposal for full EHR integration.',
      entityType: 'opportunity',
      entityId: oppIdByName('Meridian Health — EHR Integration'),
      metadata: JSON.stringify({ oldStage: 'discovery', newStage: 'proposal' }),
      createdAt: datetimeOffset(-90),
    },
    {
      type: 'stage_change',
      subject: 'Stage changed: Proposal → Negotiation',
      body: 'CFO approved budget allocation. Entering final contract negotiation.',
      entityType: 'opportunity',
      entityId: oppIdByName('Meridian Health — EHR Integration'),
      metadata: JSON.stringify({ oldStage: 'proposal', newStage: 'negotiation' }),
      createdAt: datetimeOffset(-75),
    },
    {
      type: 'stage_change',
      subject: 'Stage changed: Negotiation → Closed Won',
      body: 'Contract signed! $1.1M deal for EHR integration across all facilities. Largest Q4 deal.',
      entityType: 'opportunity',
      entityId: oppIdByName('Meridian Health — EHR Integration'),
      metadata: JSON.stringify({ oldStage: 'negotiation', newStage: 'closed_won' }),
      createdAt: datetimeOffset(-60),
    },

    // Blueprint Capital — Portfolio Analytics journey
    {
      type: 'stage_change',
      subject: 'Stage changed: Discovery → Proposal',
      body: 'Requirements finalized. Proposal includes custom dashboard modules for PE portfolio tracking.',
      entityType: 'opportunity',
      entityId: oppIdByName('Blueprint Capital — Portfolio Analytics Dashboard'),
      metadata: JSON.stringify({ oldStage: 'discovery', newStage: 'proposal' }),
      createdAt: datetimeOffset(-25),
    },
    {
      type: 'stage_change',
      subject: 'Stage changed: Proposal → Negotiation',
      body: 'Proposal approved by Senior Managing Partner. MSA under legal review.',
      entityType: 'opportunity',
      entityId: oppIdByName('Blueprint Capital — Portfolio Analytics Dashboard'),
      metadata: JSON.stringify({ oldStage: 'proposal', newStage: 'negotiation' }),
      createdAt: datetimeOffset(-12),
    },

    // Ironclad Security — lost deal journey
    {
      type: 'stage_change',
      subject: 'Stage changed: Discovery → Proposal',
      body: 'Sent proposal for managed SOC service after completing technical assessment.',
      entityType: 'opportunity',
      entityId: oppIdByName('Ironclad Security — Managed SOC Service'),
      metadata: JSON.stringify({ oldStage: 'discovery', newStage: 'proposal' }),
      createdAt: datetimeOffset(-40),
    },
    {
      type: 'stage_change',
      subject: 'Stage changed: Proposal → Closed Lost',
      body: 'Lost to CrowdStrike. Decision driven by ecosystem integration requirements.',
      entityType: 'opportunity',
      entityId: oppIdByName('Ironclad Security — Managed SOC Service'),
      metadata: JSON.stringify({ oldStage: 'proposal', newStage: 'closed_lost' }),
      createdAt: datetimeOffset(-25),
    },

    // Velocity Logistics — Fleet Tracking (closed won)
    {
      type: 'stage_change',
      subject: 'Stage changed: Proposal → Negotiation',
      body: 'Fleet tracking proposal approved. Negotiating final terms with CEO.',
      entityType: 'opportunity',
      entityId: oppIdByName('Velocity Logistics — Fleet Tracking System'),
      metadata: JSON.stringify({ oldStage: 'proposal', newStage: 'negotiation' }),
      createdAt: datetimeOffset(-30),
    },
    {
      type: 'stage_change',
      subject: 'Stage changed: Negotiation → Closed Won',
      body: 'Contract signed for fleet tracking system. 800+ vehicle deployment begins next month.',
      entityType: 'opportunity',
      entityId: oppIdByName('Velocity Logistics — Fleet Tracking System'),
      metadata: JSON.stringify({ oldStage: 'negotiation', newStage: 'closed_won' }),
      createdAt: datetimeOffset(-20),
    },

    // Apex Retail — Omnichannel Inventory
    {
      type: 'stage_change',
      subject: 'Stage changed: Proposal → Negotiation',
      body: 'Proposal accepted. Negotiating pricing and volume discounts with Head of Sales.',
      entityType: 'opportunity',
      entityId: oppIdByName('Apex Retail — Omnichannel Inventory System'),
      metadata: JSON.stringify({ oldStage: 'proposal', newStage: 'negotiation' }),
      createdAt: datetimeOffset(-8),
    },
  ];

  let activityCount = 0;
  for (const activity of activityData) {
    db.insert(activities)
      .values({
        type: activity.type,
        subject: activity.subject,
        body: activity.body,
        entityType: activity.entityType,
        entityId: activity.entityId,
        userId: ownerId,
        metadata: activity.metadata ?? null,
        createdAt: activity.createdAt,
      })
      .run();
    activityCount++;
  }
  console.log(`  Created ${activityCount} activities`);

  // =========================================================================
  // SUMMARY
  // =========================================================================
  console.log('\n========================================');
  console.log('  Seed complete!');
  console.log('========================================');
  console.log(`  Users:         1`);
  console.log(`  Accounts:      ${insertedAccounts.length}`);
  console.log(`  Contacts:      ${insertedContacts.length}`);
  console.log(`  Opportunities: ${insertedOpps.length}`);
  console.log(`  Activities:    ${activityCount}`);
  console.log('========================================');

  // Print pipeline summary
  const stageCounts: Record<string, number> = {};
  for (const opp of insertedOpps) {
    stageCounts[opp.stage] = (stageCounts[opp.stage] || 0) + 1;
  }
  console.log('\n  Pipeline Distribution:');
  for (const [stage, count] of Object.entries(stageCounts)) {
    console.log(`    ${stage}: ${count}`);
  }
  console.log('');
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
