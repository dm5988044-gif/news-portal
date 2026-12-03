import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function ensureUser(data) {
  const existing = await prisma.user.findUnique({ where: { username: data.username } });
  if (existing) return existing;
  return prisma.user.create({ data });
}

async function ensureCategory(categoryName) {
  const existing = await prisma.category.findUnique({ where: { categoryName } });
  if (existing) return existing;
  return prisma.category.create({ data: { categoryName } });
}

async function seed() {
  const isReset = process.argv.includes("--reset");

  if (isReset) {
    console.log("Resetting database tables...");
    await prisma.notification.deleteMany();
    await prisma.comment.deleteMany();
    await prisma.news.deleteMany();
    await prisma.category.deleteMany();
    await prisma.user.deleteMany();
  }

  // 1. Seed Users (Admin, Reporters, Reader)
  const adminPassword = await bcrypt.hash("admin123", 10);
  const reporterPassword = await bcrypt.hash("reporter123", 10);
  const userPassword = await bcrypt.hash("user123", 10);

  const admin = await ensureUser({
    name: "Chief Editor (Admin)",
    email: "admin@newsportal.edu",
    username: "admin",
    password: adminPassword,
    role: "admin",
  });

  const rep1 = await ensureUser({
    name: "Aarav Sharma",
    email: "reporter@newsportal.edu",
    username: "reporter",
    password: reporterPassword,
    role: "reporter",
  });

  const rep2 = await ensureUser({
    name: "Priya Nair",
    email: "priya@newsportal.edu",
    username: "priya_rep",
    password: reporterPassword,
    role: "reporter",
  });

  const reader = await ensureUser({
    name: "Rohan Verma",
    email: "user@newsportal.edu",
    username: "user",
    password: userPassword,
    role: "user",
  });

  // 2. Seed Categories (Sections)
  const categoryNames = ["Politics", "Technology", "Sports", "Business", "Science", "Education"];
  const categoryMap = {};
  for (const name of categoryNames) {
    const cat = await ensureCategory(name);
    categoryMap[name] = cat.categoryId;
  }

  // 3. Seed Demo News Articles Across ALL 6 Sections (3 Published per section + Pending/Approved/Rejected)
  const articles = [
    // --- TECHNOLOGY (3 Published + 1 Approved) ---
    {
      title: "National Digital Infrastructure Summit Unveils Next-Gen Public Cloud Framework",
      content:
        "NEW DELHI — Policymakers, software architects, and university researchers gathered today at the " +
        "National Digital Infrastructure Summit to unveil an open-standards cloud framework designed for " +
        "public universities and civic services.\n\n" +
        "Officials confirmed that the framework emphasizes modular microservices, verifiable data privacy, " +
        "and energy-efficient regional data centers. Over 120 state institutions are expected to pilot the " +
        "platform during the upcoming academic year.\n\n" +
        "Speaking at the keynote session, technology advisors highlighted that open-source tooling and " +
        "transparent auditing will significantly reduce deployment costs while improving service reliability.",
      authorId: rep1.userId,
      categoryId: categoryMap.Technology,
      image: "images/samples/technology.svg",
      date: new Date("2026-12-03T09:30:00Z"),
      status: "Published",
    },
    {
      title: "Open-Source Edge AI Toolkit Released for Campus IoT Laboratories",
      content:
        "BENGALURU — A consortium of systems engineers has released an open-source Edge AI toolkit built " +
        "to help student teams deploy low-latency vision and sensor analytics directly on microcontrollers.\n\n" +
        "The release includes quantized inference runtimes, hardware benchmarks, and pre-trained environmental " +
        "monitoring models that operate offline without cloud round-trips.\n\n" +
        "Engineering departments plan to integrate the toolkit into embedded systems courses next semester.",
      authorId: rep2.userId,
      categoryId: categoryMap.Technology,
      image: "images/samples/technology.svg",
      date: new Date("2026-12-02T14:15:00Z"),
      status: "Published",
    },
    {
      title: "Cybersecurity Readiness Drill Tests Zero-Trust Authentication Across Campuses",
      content:
        "CYBER DESK — IT security teams across eighteen technical universities completed a 48-hour resilience " +
        "exercise evaluating hardware-backed passkeys and automated anomaly detection.\n\n" +
        "Organizers reported a 42 percent faster incident triage rate compared to last year's baseline drill, " +
        "citing unified audit logs and role-scoped access tokens.",
      authorId: rep1.userId,
      categoryId: categoryMap.Technology,
      image: "images/samples/technology.svg",
      date: new Date("2026-11-29T10:00:00Z"),
      status: "Published",
    },
    {
      title: "Regional Semiconductor Packaging Facility Enters Final Inspection Phase",
      content:
        "TECH DESK — Engineers confirmed that cleanroom calibration at the new regional semiconductor " +
        "packaging plant is 95 percent complete, setting the stage for trial production early next quarter.\n\n" +
        "The facility is projected to create over 1,800 skilled technical roles and partner with local " +
        "engineering colleges for specialized instrumentation training.",
      authorId: rep1.userId,
      categoryId: categoryMap.Technology,
      image: "images/samples/technology.svg",
      date: new Date("2026-12-01T10:05:00Z"),
      status: "Approved",
    },

    // --- POLITICS (3 Published) ---
    {
      title: "Parliament Approves Clean Transit Modernization Bill for Urban Corridors",
      content:
        "CAPITAL BUREAU — Following a constructive three-day debate, lawmakers overwhelmingly approved the " +
        "Clean Transit Modernization Bill aimed at expanding electric rail and rapid bus corridors across " +
        "twenty-four metropolitan regions.\n\n" +
        "The legislation allocates multi-year grants for smart traffic signaling, zero-emission fleet " +
        "procurement, and unified digital ticketing. Municipal transport authorities must submit phased " +
        "implementation roadmaps within six months.\n\n" +
        "Urban planners welcomed the bipartisan vote, noting that reliable public transit cuts commute times " +
        "and lowers urban air pollution.",
      authorId: rep2.userId,
      categoryId: categoryMap.Politics,
      image: "images/samples/politics.svg",
      date: new Date("2026-12-02T16:45:00Z"),
      status: "Published",
    },
    {
      title: "Municipal Councils Launch Open Budget Portal for Real-Time Civic Spending",
      content:
        "CIVIC DESK — Sixteen municipal corporations introduced a standardized open budget dashboard today, " +
        "allowing residents to inspect ward-level infrastructure contracts and project milestones online.\n\n" +
        "Public policy analysts praised the initiative for improving transparency in road maintenance, " +
        "water supply upgrades, and neighborhood park renewals.",
      authorId: rep1.userId,
      categoryId: categoryMap.Politics,
      image: "images/samples/politics.svg",
      date: new Date("2026-12-01T12:20:00Z"),
      status: "Published",
    },
    {
      title: "Inter-State Water Conservation Pact Signed Ahead of Summer Planning",
      content:
        "POLICY BUREAU — Chief secretaries from four neighboring states signed a cooperative watershed " +
        "management agreement establishing shared telemetry stations and reservoir replenishment targets.\n\n" +
        "Under the pact, agricultural extension agencies and urban utilities will coordinate seasonal " +
        "conservation incentives starting in January.",
      authorId: rep2.userId,
      categoryId: categoryMap.Politics,
      image: "images/samples/politics.svg",
      date: new Date("2026-11-28T09:40:00Z"),
      status: "Published",
    },

    // --- SPORTS (3 Published) ---
    {
      title: "University Athletics Championship Concludes With Record-Breaking Track Finals",
      content:
        "SPORTS DESK — Crowds packed the central stadium last evening as the Inter-University Athletics " +
        "Championship wrapped up with three new meet records in the 400m hurdles, long jump, and 4x100m relay.\n\n" +
        "Sprinter Meera Krishnan anchored a dramatic comeback in the final leg of the women's relay, " +
        "finishing just 0.08 seconds ahead of the defending champions.\n\n" +
        "Coaches praised the athletes' discipline and pointed to expanded sports science facilities on " +
        "campus as a major factor behind this season's surge in performance.",
      authorId: rep1.userId,
      categoryId: categoryMap.Sports,
      image: "images/samples/sports.svg",
      date: new Date("2026-12-02T19:15:00Z"),
      status: "Published",
    },
    {
      title: "National Badminton Open Sees Teen Qualifier Reach Semifinals",
      content:
        "ARENA REPORT — Eighteen-year-old shuttler Kabir Deshmukh stunned the third seed in straight sets " +
        "to book his maiden semifinal spot at the National Badminton Open.\n\n" +
        "Displaying crisp net control and relentless defensive retrievals, Deshmukh closed out the match " +
        "21-17, 21-15 in front of a cheering home crowd.",
      authorId: rep2.userId,
      categoryId: categoryMap.Sports,
      image: "images/samples/sports.svg",
      date: new Date("2026-11-30T18:30:00Z"),
      status: "Published",
    },
    {
      title: "Collegiate Rowing Regatta Introduces Mixed Eight Endurance Category",
      content:
        "RIVERFRONT DESK — Twelve university rowing clubs competed on the 2,000-meter course this morning " +
        "as the annual regatta debuted its mixed eight endurance event.\n\n" +
        "Organizers said the format encourages cross-squad tactical training and drew the largest spectator " +
        "turnout in the tournament's ten-year history.",
      authorId: rep1.userId,
      categoryId: categoryMap.Sports,
      image: "images/samples/sports.svg",
      date: new Date("2026-11-27T08:15:00Z"),
      status: "Published",
    },

    // --- BUSINESS (3 Published) ---
    {
      title: "Small Enterprise Exports Post Steady Quarterly Growth Amid Tech Adoption",
      content:
        "FINANCIAL DESK — Small and medium enterprises recorded a 9.4 percent year-over-year rise in " +
        "export orders this quarter, driven by streamlined digital invoicing and precision manufacturing.\n\n" +
        "Industry associations reported that regional hubs adopting automated inventory tracking reduced " +
        "fulfillment delays by nearly a third. Financial analysts expect the momentum to continue into the " +
        "first quarter of the new year.\n\n" +
        "Economists also noted that targeted credit guarantees have helped first-time exporters enter " +
        "international supply chains.",
      authorId: rep2.userId,
      categoryId: categoryMap.Business,
      image: "images/samples/business.svg",
      date: new Date("2026-12-03T07:20:00Z"),
      status: "Published",
    },
    {
      title: "Green Logistics Startups Expand Electric Delivery Vans Across Tier-2 Hubs",
      content:
        "MARKETS BUREAU — Regional e-commerce fulfillment fleets added 450 light electric cargo vans this " +
        "month as battery-swapping depots opened along major highway corridors.\n\n" +
        "Fleet operators estimate per-kilometer operating costs fell by 28 percent compared with diesel " +
        "vans on predictable intra-city routes.",
      authorId: rep1.userId,
      categoryId: categoryMap.Business,
      image: "images/samples/business.svg",
      date: new Date("2026-12-01T11:00:00Z"),
      status: "Published",
    },
    {
      title: "Cooperative Dairy Network Launches Direct Farm-to-Retail Cold Chain App",
      content:
        "AGRIBUSINESS DESK — Over 3,200 rural producers have onboarded onto a cooperative cold-chain " +
        "scheduling app that tracks milk chilling temperatures and settles payments within 24 hours.\n\n" +
        "Retail partners reported fresher morning deliveries and lower spoilage across 90 district towns.",
      authorId: rep2.userId,
      categoryId: categoryMap.Business,
      image: "images/samples/business.svg",
      date: new Date("2026-11-26T15:10:00Z"),
      status: "Published",
    },

    // --- SCIENCE (3 Published) ---
    {
      title: "Solar Microgrid Research Lab Opens for Undergraduate Engineering Teams",
      content:
        "SCIENCE & CAMPUS — A new renewable energy research laboratory equipped with smart solar microgrid " +
        "simulators was inaugurated today at the Institute of Engineering and Applied Sciences.\n\n" +
        "The facility allows undergraduate and postgraduate teams to test battery storage algorithms, " +
        "grid-balancing controllers, and real-time telemetry dashboards under realistic load conditions.\n\n" +
        "Faculty coordinators announced that industry-sponsored mini-projects and summer fellowships will " +
        "begin accepting student proposals next month.",
      authorId: rep1.userId,
      categoryId: categoryMap.Science,
      image: "images/samples/science.svg",
      date: new Date("2026-12-02T13:00:00Z"),
      status: "Published",
    },
    {
      title: "Marine Biologists Map Coral Reef Recovery Zones Using Autonomous Submersibles",
      content:
        "OCEAN RESEARCH — Scientists completed a six-week survey of coastal reef sanctuaries using quiet, " +
        "battery-powered autonomous underwater vehicles equipped with high-resolution stereo cameras.\n\n" +
        "Preliminary 3D photogrammetry models show encouraging juvenile coral settlement in areas protected " +
        "from sediment runoff.",
      authorId: rep2.userId,
      categoryId: categoryMap.Science,
      image: "images/samples/science.svg",
      date: new Date("2026-11-30T10:30:00Z"),
      status: "Published",
    },
    {
      title: "High-Altitude Observatory Captures Sharpest Spectrum of Distant Exoplanet Atmosphere",
      content:
        "ASTROPHYSICS DESK — Researchers operating the newly upgraded optical spectrograph recorded crisp " +
        "water-vapor absorption signatures from a temperate sub-Neptune orbiting a nearby red dwarf star.\n\n" +
        "The observations will help calibrate atmospheric models ahead of next year's coordinated space " +
        "telescope campaign.",
      authorId: rep1.userId,
      categoryId: categoryMap.Science,
      image: "images/samples/science.svg",
      date: new Date("2026-11-25T16:00:00Z"),
      status: "Published",
    },

    // --- EDUCATION (3 Published + 1 Pending + 1 Rejected) ---
    {
      title: "National Scholarship Portal Introduces Unified Digital Verification for Students",
      content:
        "EDUCATION DESK — Higher education authorities launched an upgraded scholarship verification portal " +
        "today that connects university registrars directly with state disbursement boards.\n\n" +
        "Students can now track application milestones in real time and submit digitally signed transcripts " +
        "without waiting for physical attestation.\n\n" +
        "Campus counselors noted that faster turnaround times will help first-generation scholars cover " +
        "tuition and hostel expenses ahead of semester deadlines.",
      authorId: rep2.userId,
      categoryId: categoryMap.Education,
      image: "images/samples/science.svg",
      date: new Date("2026-12-03T08:00:00Z"),
      status: "Published",
    },
    {
      title: "Public Libraries Expand Weekend Coding & Robotics Workshops for Schoolers",
      content:
        "CAMPUS & COMMUNITY — Thirty-five district public libraries announced free Saturday STEM clinics " +
        "mentored by university engineering volunteers.\n\n" +
        "Middle- and high-school participants will build weather stations, learn web fundamentals, and " +
        "showcase projects at an annual regional science fair.",
      authorId: rep1.userId,
      categoryId: categoryMap.Education,
      image: "images/samples/science.svg",
      date: new Date("2026-12-01T15:40:00Z"),
      status: "Published",
    },
    {
      title: "Open Textbook Consortium Cuts Course Material Costs Across Core Degree Programs",
      content:
        "ACADEMIC BUREAU — Faculty authors across twenty public colleges published peer-reviewed open " +
        "textbooks for introductory calculus, data structures, and environmental science.\n\n" +
        "The freely downloadable editions include interactive problem sets and instructor slide decks, " +
        "saving incoming undergraduates thousands in annual textbook fees.",
      authorId: rep2.userId,
      categoryId: categoryMap.Education,
      image: "images/samples/science.svg",
      date: new Date("2026-11-28T13:15:00Z"),
      status: "Published",
    },
    {
      title: "State Universities Introduce AI Ethics and Software Engineering Capstone Track",
      content:
        "EDUCATION DESK — Higher education boards have unveiled a mandatory capstone track focused on " +
        "practical software engineering, automated testing, and responsible AI deployment.\n\n" +
        "Under the revised curriculum, final-year students will build end-to-end full-stack prototypes " +
        "backed by documented Software Requirements Specifications (SRS) and peer code reviews.",
      authorId: rep2.userId,
      categoryId: categoryMap.Education,
      image: "images/samples/science.svg",
      date: new Date("2026-12-01T11:10:00Z"),
      status: "Pending",
    },
    {
      title: "Unverified Rumor Regarding Campus Holiday Schedule",
      content:
        "Preliminary unconfirmed note regarding potential changes to the mid-semester calendar. " +
        "Awaiting official registrar circular before verification.",
      authorId: rep1.userId,
      categoryId: categoryMap.Education,
      image: "images/samples/default_news.svg",
      date: new Date("2026-11-26T08:45:00Z"),
      status: "Rejected",
    },
  ];

  const byTitle = {};
  let insertedArticles = 0;
  for (const art of articles) {
    let existing = await prisma.news.findFirst({ where: { title: art.title } });
    if (!existing) {
      existing = await prisma.news.create({ data: art });
      insertedArticles++;
    }
    byTitle[art.title] = existing;
  }

  // 4. Seed Comments (idempotent: only add if article has 0 comments)
  const sampleComments = [
    {
      title: "National Digital Infrastructure Summit Unveils Next-Gen Public Cloud Framework",
      userId: reader.userId,
      comment:
        "Open-standards cloud tooling for universities is a great step forward. Looking forward to seeing the pilot results!",
      date: new Date("2026-12-03T10:15:00Z"),
    },
    {
      title: "National Digital Infrastructure Summit Unveils Next-Gen Public Cloud Framework",
      userId: rep2.userId,
      comment:
        "Very informative coverage from the summit. The focus on energy efficiency is especially important.",
      date: new Date("2026-12-03T10:45:00Z"),
    },
    {
      title: "Parliament Approves Clean Transit Modernization Bill for Urban Corridors",
      userId: reader.userId,
      comment: "Unified digital ticketing will save commuters so much time every morning.",
      date: new Date("2026-12-02T18:10:00Z"),
    },
    {
      title: "University Athletics Championship Concludes With Record-Breaking Track Finals",
      userId: reader.userId,
      comment: "What an exciting finish in the 4x100m relay! Congrats to all university athletes.",
      date: new Date("2026-12-02T20:05:00Z"),
    },
    {
      title: "Small Enterprise Exports Post Steady Quarterly Growth Amid Tech Adoption",
      userId: reader.userId,
      comment: "Digital invoicing has genuinely sped up settlements for small manufacturers.",
      date: new Date("2026-12-03T09:10:00Z"),
    },
    {
      title: "Solar Microgrid Research Lab Opens for Undergraduate Engineering Teams",
      userId: rep2.userId,
      comment: "Hands-on microgrid telemetry labs will be huge for final-year engineering projects.",
      date: new Date("2026-12-02T15:20:00Z"),
    },
    {
      title: "National Scholarship Portal Introduces Unified Digital Verification for Students",
      userId: reader.userId,
      comment: "Digital transcript verification saves weeks of running between offices. Great update!",
      date: new Date("2026-12-03T09:45:00Z"),
    },
  ];

  for (const cm of sampleComments) {
    const targetArticle = byTitle[cm.title];
    if (!targetArticle) continue;
    const exists = await prisma.comment.findFirst({
      where: { newsId: targetArticle.newsId, userId: cm.userId, comment: cm.comment },
    });
    if (!exists) {
      await prisma.comment.create({
        data: {
          userId: cm.userId,
          newsId: targetArticle.newsId,
          comment: cm.comment,
          date: cm.date,
        },
      });
    }
  }

  // 5. Seed Notifications (null userId = Breaking/Broadcast, userId = targeted)
  const sampleNotifications = [
    {
      userId: null,
      message:
        "BREAKING NEWS: National Digital Infrastructure Summit unveils open-standards Public Cloud Framework for universities.",
      date: new Date("2026-12-03T09:35:00Z"),
      status: "Unread",
    },
    {
      userId: null,
      message:
        "IMPORTANT UPDATE: Clean Transit Modernization Bill passes parliamentary vote with bipartisan support.",
      date: new Date("2026-12-02T17:00:00Z"),
      status: "Unread",
    },
    {
      userId: null,
      message:
        "EDUCATION ALERT: National Scholarship Portal launches unified digital transcript verification for students.",
      date: new Date("2026-12-03T08:15:00Z"),
      status: "Unread",
    },
    {
      userId: rep1.userId,
      message:
        "Article Published: 'National Digital Infrastructure Summit Unveils Next-Gen Public Cloud Framework' is now live.",
      date: new Date("2026-12-03T09:32:00Z"),
      status: "Unread",
    },
    {
      userId: rep1.userId,
      message:
        "Article Approved: 'Regional Semiconductor Packaging Facility Enters Final Inspection Phase' is awaiting publication.",
      date: new Date("2026-12-01T10:12:00Z"),
      status: "Unread",
    },
    {
      userId: rep1.userId,
      message:
        "Article Rejected: 'Unverified Rumor Regarding Campus Holiday Schedule' was rejected. Reason: Requires official source verification.",
      date: new Date("2026-11-26T09:10:00Z"),
      status: "Read",
    },
    {
      userId: reader.userId,
      message:
        "Welcome to The Daily Chronicle! All 6 news sections are now updated with today's verified stories.",
      date: new Date("2026-12-03T08:30:00Z"),
      status: "Unread",
    },
  ];

  for (const nt of sampleNotifications) {
    const exists = await prisma.notification.findFirst({
      where: { userId: nt.userId, message: nt.message },
    });
    if (!exists) {
      await prisma.notification.create({ data: nt });
    }
  }

  console.log(
    `Seed complete (${admin.username} ready). Added ${insertedArticles} new demo article(s) across all 6 sections.`
  );
}

seed()
  .catch((err) => {
    console.error("Failed to seed database:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
