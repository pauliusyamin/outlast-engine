/**
 * The Outlast Project simulator: shared types and the v0 scenario data.
 *
 * Every number in this file is an illustrative starting value, not an
 * estimate. Future work will replace them with parameters calibrated
 * from documented cases (see `crises[].references` and the /engine page).
 */

export const ENGINE_VERSION = "engine-0.2.0";

/** The parts of a food business a crisis can hit. */
export const DIMENSIONS = [
  "workforce",
  "logistics",
  "energy",
  "digital",
  "inputs",
  "demand",
  "finance",
  "skills",
] as const;
export type Dim = (typeof DIMENSIONS)[number];

export const DIM_LABEL: Record<Dim, string> = {
  workforce: "Staff available",
  logistics: "Transport & routes",
  energy: "Energy & cold chain",
  digital: "Software & data",
  inputs: "Supplies & ingredients",
  demand: "Customer demand",
  finance: "Cash & credit",
  skills: "Skills & jobs",
};

/**
 * Shared things a backup can quietly depend on. When a crisis knocks one out,
 * every building block that relies on it loses part of its protection: the
 * "your backup depended on the same thing that failed" lesson.
 */
export const DEPENDENCIES = [
  "local-labour",
  "fuel",
  "roads",
  "telecom",
  "cloud",
  "banks",
  "public-budget",
  "regional-suppliers",
  "same-region",
] as const;
export type Dependency = (typeof DEPENDENCIES)[number];

export const DEPENDENCY_LABEL: Record<Dependency, string> = {
  "local-labour": "the local labour market",
  fuel: "diesel and fuel supply",
  roads: "regional roads and borders",
  telecom: "mobile and phone networks",
  cloud: "cloud software providers",
  banks: "bank credit",
  "public-budget": "public budgets",
  "regional-suppliers": "regional suppliers",
  "same-region": "partners in the same region",
};

// ---------------------------------------------------------------------------
// Companies students research
// ---------------------------------------------------------------------------

export type Problem = { id: string; title: string; detail: string; dims: Dim[] };

export type Company = {
  id: string;
  name: string;
  sector: string;
  place: string;
  employees: number;
  /** What the owner says they could pay a month for a service that solves one of their problems (EUR). */
  monthlyBudget: number;
  essential: boolean;
  summary: string;
  facts: string[];
  dependsOn: Dependency[];
  problems: Problem[];
};

export const COMPANIES: Company[] = [
  {
    id: "dairy-coop",
    name: "Lakeside Dairy Cooperative",
    sector: "Dairy processing",
    place: "Rural district, 40 km from the city",
    employees: 38,
    monthlyBudget: 1400,
    essential: true,
    summary:
      "Twelve farm families own a plant that makes milk, kefir and curd for schools and supermarkets.",
    facts: [
      "Two shift supervisors are qualified to run pasteurisation",
      "Milk must be chilled within 2 hours of collection",
      "One refrigerated truck, one diesel generator",
    ],
    dependsOn: ["fuel", "local-labour", "regional-suppliers"],
    problems: [
      {
        id: "dairy-supervisor",
        title: "Only two qualified supervisors",
        detail:
          "If both are off sick, the plant cannot legally pasteurise and farmers pour milk away.",
        dims: ["workforce"],
      },
      {
        id: "dairy-cold",
        title: "Cold chain depends on one generator",
        detail: "A power cut longer than 6 hours spoils a day of production.",
        dims: ["energy"],
      },
      {
        id: "dairy-buyers",
        title: "Two supermarkets take 70% of volume",
        detail:
          "When a chain changes supplier, the cooperative loses most of its income overnight.",
        dims: ["demand"],
      },
    ],
  },
  {
    id: "bakery",
    name: "North Street Bakeries",
    sector: "Bakery chain",
    place: "City, six shops and one central kitchen",
    employees: 54,
    monthlyBudget: 900,
    essential: true,
    summary: "A family bakery chain that also supplies bread to two hospitals and a care home.",
    facts: [
      "Flour from one mill 300 km away",
      "Ovens run on gas",
      "Orders come in by a single web platform",
    ],
    dependsOn: ["regional-suppliers", "cloud", "roads"],
    problems: [
      {
        id: "bakery-flour",
        title: "One flour supplier",
        detail: "A border or rail disruption would empty the stores in 9 days.",
        dims: ["inputs", "logistics"],
      },
      {
        id: "bakery-orders",
        title: "Orders stop when the platform is down",
        detail: "Hospitals cannot place next-day orders when the ordering site fails.",
        dims: ["digital"],
      },
      {
        id: "bakery-staff",
        title: "Night-shift bakers are hard to replace",
        detail: "Seasonal illness regularly closes one shop for a week.",
        dims: ["workforce"],
      },
    ],
  },
  {
    id: "fish",
    name: "Baltic Catch Processors",
    sector: "Fish processing & export",
    place: "Port town",
    employees: 61,
    monthlyBudget: 1800,
    essential: false,
    summary: "Fillets and smoked fish, 60% exported by truck to three EU countries.",
    facts: [
      "Line workers recruited partly from abroad",
      "Packing line being automated in 2027",
      "Export trucks cross two borders",
    ],
    dependsOn: ["roads", "local-labour", "fuel"],
    problems: [
      {
        id: "fish-border",
        title: "Exports stall at the border",
        detail: "When borders slow down, trucks wait and fresh fish loses value by the hour.",
        dims: ["logistics", "demand"],
      },
      {
        id: "fish-automation",
        title: "Automation will replace 15 packing jobs",
        detail: "The owner wants to redeploy people, not lay them off, but has no training plan.",
        dims: ["skills", "workforce"],
      },
      {
        id: "fish-energy",
        title: "Freezers use a lot of electricity",
        detail: "Energy prices doubled once before and nearly bankrupted the company.",
        dims: ["energy", "finance"],
      },
    ],
  },
  {
    id: "wholesaler",
    name: "Central Fresh Wholesale",
    sector: "Fresh produce wholesale",
    place: "City logistics park",
    employees: 120,
    monthlyBudget: 2500,
    essential: true,
    summary:
      "Buys from 200 growers and supplies 400 shops, canteens and restaurants every morning.",
    facts: [
      "Dispatch planned by one software system",
      "18 own trucks plus subcontractors",
      "Payment terms to growers: 30 days",
    ],
    dependsOn: ["cloud", "fuel", "banks"],
    problems: [
      {
        id: "wholesale-dispatch",
        title: "Dispatch software is a single point of failure",
        detail:
          "Without it, nobody knows which retailer gets what, so priority customers are missed.",
        dims: ["digital", "logistics"],
      },
      {
        id: "wholesale-credit",
        title: "Cash squeezed when customers pay late",
        detail: "Shops pay at 60 days; growers expect 30. A slowdown widens the gap.",
        dims: ["finance"],
      },
      {
        id: "wholesale-drivers",
        title: "Driver shortage",
        detail: "Subcontracted drivers leave for better-paid work abroad.",
        dims: ["workforce", "logistics"],
      },
    ],
  },
  {
    id: "farm-group",
    name: "Valley Growers Group",
    sector: "Small vegetable farms",
    place: "River valley, 25 small farms",
    employees: 70,
    monthlyBudget: 600,
    essential: true,
    summary: "Small farms that sell at weekly markets and to a few restaurants.",
    facts: [
      "No shared transport",
      "Most sales in cash at markets",
      "Fertiliser bought individually",
    ],
    dependsOn: ["regional-suppliers", "roads", "same-region"],
    problems: [
      {
        id: "farm-market",
        title: "When the market closes, sales stop",
        detail:
          "Lockdowns and bad weather close the weekly market; there is no second route to customers.",
        dims: ["demand", "logistics"],
      },
      {
        id: "farm-inputs",
        title: "Fertiliser and seed prices swing",
        detail: "Each farm buys alone at retail prices.",
        dims: ["inputs", "finance"],
      },
    ],
  },
  {
    id: "canteen",
    name: "City School Meals Service",
    sector: "Public catering",
    place: "City, 32 school kitchens",
    employees: 210,
    monthlyBudget: 3000,
    essential: true,
    summary:
      "Municipal service that cooks 14,000 school lunches a day and runs holiday food programmes.",
    facts: [
      "Budget set yearly by the city council",
      "Menus and ordering run on a cloud system",
      "Many kitchen staff close to retirement",
    ],
    dependsOn: ["public-budget", "cloud", "local-labour"],
    problems: [
      {
        id: "canteen-closure",
        title: "Schools close, children lose their main meal",
        detail: "During closures there is no way to get meals to families that rely on them.",
        dims: ["logistics", "demand"],
      },
      {
        id: "canteen-ai",
        title: "AI menu planning is coming",
        detail:
          "The council wants AI planning and ordering; kitchen managers fear losing their roles.",
        dims: ["skills", "digital"],
      },
    ],
  },
];

// ---------------------------------------------------------------------------
// Building blocks a team can put into its service or company
// ---------------------------------------------------------------------------

export type Lever = {
  id: string;
  name: string;
  detail: string;
  setupCost: number;
  monthlyCost: number;
  protects: Partial<Record<Dim, number>>;
  /** Extra exposure the block creates (e.g. a cloud platform makes you depend on software). */
  adds?: Partial<Record<Dim, number>>;
  dependsOn: Dependency[];
  /** 0..1, how much the block is worth to customers in an ordinary week. */
  everydayValue: number;
  /** -1..1, effect on how well workers are protected. */
  worker: number;
};

export const LEVERS: Lever[] = [
  {
    id: "relief-pool",
    name: "Shared relief staff pool",
    detail:
      "Cross-trained, certified people who cover holidays and sick leave across member firms.",
    setupCost: 9000,
    monthlyCost: 2600,
    protects: { workforce: 0.45 },
    dependsOn: ["local-labour", "same-region"],
    everydayValue: 0.35,
    worker: 0.25,
  },
  {
    id: "sick-pay",
    name: "Mutual sick-pay fund",
    detail: "Members pay in monthly so sick workers can stay home without losing income.",
    setupCost: 2000,
    monthlyCost: 900,
    protects: { workforce: 0.15 },
    dependsOn: ["banks"],
    everydayValue: 0.1,
    worker: 0.35,
  },
  {
    id: "cross-training",
    name: "Cross-training programme",
    detail: "Staff learn a second role and practise it monthly.",
    setupCost: 4000,
    monthlyCost: 600,
    protects: { workforce: 0.2, skills: 0.15 },
    dependsOn: [],
    everydayValue: 0.15,
    worker: 0.15,
  },
  {
    id: "second-route",
    name: "Second route to market",
    detail:
      "A shared delivery and pick-up service that runs alongside shops and markets every week.",
    setupCost: 14000,
    monthlyCost: 2200,
    protects: { logistics: 0.4, demand: 0.2 },
    dependsOn: ["fuel", "roads"],
    everydayValue: 0.4,
    worker: 0,
  },
  {
    id: "local-suppliers",
    name: "Second suppliers nearby",
    detail: "Contracts with closer suppliers that already deliver a share of inputs every month.",
    setupCost: 3000,
    monthlyCost: 1200,
    protects: { inputs: 0.4, logistics: 0.1 },
    dependsOn: ["regional-suppliers"],
    everydayValue: 0.15,
    worker: 0,
  },
  {
    id: "solar-cold",
    name: "Solar-backed shared cold store",
    detail:
      "Cold storage members rent every week, with batteries and solar that run without the grid.",
    setupCost: 30000,
    monthlyCost: 1100,
    protects: { energy: 0.5, inputs: 0.1 },
    dependsOn: [],
    everydayValue: 0.3,
    worker: 0,
  },
  {
    id: "diesel-backup",
    name: "Diesel generator backup",
    detail: "Cheaper standby power for cold rooms. Needs fuel deliveries.",
    setupCost: 8000,
    monthlyCost: 300,
    protects: { energy: 0.45 },
    dependsOn: ["fuel"],
    everydayValue: 0,
    worker: 0,
  },
  {
    id: "offline-orders",
    name: "Offline order fallback",
    detail: "Phone and paper ordering drilled monthly, with printed priority lists.",
    setupCost: 1500,
    monthlyCost: 300,
    protects: { digital: 0.45 },
    dependsOn: ["telecom"],
    everydayValue: 0.05,
    worker: 0.05,
  },
  {
    id: "platform",
    name: "Digital ordering platform",
    detail:
      "Members and buyers order online; reaches new customers but adds a software dependency.",
    setupCost: 12000,
    monthlyCost: 900,
    protects: { demand: 0.25 },
    adds: { digital: 0.3 },
    dependsOn: ["cloud"],
    everydayValue: 0.45,
    worker: 0,
  },
  {
    id: "credit-line",
    name: "Standby credit line",
    detail: "A pre-agreed credit line with a cooperative bank.",
    setupCost: 1000,
    monthlyCost: 250,
    protects: { finance: 0.35 },
    dependsOn: ["banks"],
    everydayValue: 0,
    worker: 0,
  },
  {
    id: "cash-reserve",
    name: "Three-month cash reserve",
    detail: "Money set aside from margins. Safe, but it earns nothing.",
    setupCost: 0,
    monthlyCost: 800,
    protects: { finance: 0.4 },
    dependsOn: [],
    everydayValue: 0,
    worker: 0.05,
  },
  {
    id: "diverse-buyers",
    name: "Mix of buyers",
    detail:
      "Sell to schools, hospitals, shops and export, so no buyer is more than a quarter of sales.",
    setupCost: 5000,
    monthlyCost: 700,
    protects: { demand: 0.35, finance: 0.1 },
    dependsOn: [],
    everydayValue: 0.2,
    worker: 0,
  },
  {
    id: "ai-planning",
    name: "AI planning and scheduling",
    detail:
      "Forecasting, routing and rostering with AI tools. Cuts costs; workers need a say in how it is used.",
    setupCost: 6000,
    monthlyCost: 700,
    protects: { skills: 0.25, logistics: 0.1 },
    adds: { digital: 0.15 },
    dependsOn: ["cloud"],
    everydayValue: 0.35,
    worker: -0.1,
  },
  {
    id: "reskilling",
    name: "Reskilling academy with a university",
    detail: "Workers train for maintenance, quality and supervision of automated lines.",
    setupCost: 7000,
    monthlyCost: 1000,
    protects: { skills: 0.4, workforce: 0.05 },
    dependsOn: [],
    everydayValue: 0.15,
    worker: 0.3,
  },
  {
    id: "mutual-aid",
    name: "Mutual-aid agreement",
    detail: "Neighbouring firms promise each other staff, trucks and storage in an emergency.",
    setupCost: 500,
    monthlyCost: 100,
    protects: { workforce: 0.15, logistics: 0.15, inputs: 0.15 },
    dependsOn: ["same-region"],
    everydayValue: 0.05,
    worker: 0.05,
  },
  {
    id: "public-standby",
    name: "Public standby contract",
    detail:
      "The city pays a monthly fee to reserve your capacity for schools and care homes in a crisis.",
    setupCost: 2000,
    monthlyCost: 0,
    protects: { finance: 0.25, demand: 0.2 },
    dependsOn: ["public-budget"],
    everydayValue: 0.1,
    worker: 0,
  },
  {
    id: "worker-voice",
    name: "Workers help set the crisis rules",
    detail:
      "A worker–owner committee agrees in advance who works, who stays home and how pay is protected.",
    setupCost: 500,
    monthlyCost: 200,
    protects: { workforce: 0.1 },
    dependsOn: [],
    everydayValue: 0.05,
    worker: 0.25,
  },
];

export const PRIORITY_RULES = [
  {
    id: "essential-first",
    name: "Essential buyers first",
    detail: "Hospitals, schools and care homes are served before anyone else.",
  },
  {
    id: "members-first",
    name: "Paying members first",
    detail: "Firms that pay every month get capacity before others.",
  },
  {
    id: "proportional",
    name: "Share it out evenly",
    detail: "Every client gets the same share of what is available.",
  },
  {
    id: "first-come",
    name: "First come, first served",
    detail: "Whoever calls first gets the capacity.",
  },
] as const;
export type PriorityRule = (typeof PRIORITY_RULES)[number]["id"];

export const VENTURE_MODELS = [
  {
    id: "service",
    name: "A service sold to companies",
    detail: "You sell a subscription or service to existing food businesses.",
  },
  {
    id: "company",
    name: "A new company",
    detail: "You start a company that produces, moves or stores food itself.",
  },
  {
    id: "partnership",
    name: "A public–private partnership",
    detail: "A public body co-funds standby capacity. Public buyers count toward your total clients.",
  },
] as const;
export type VentureModel = (typeof VENTURE_MODELS)[number]["id"];

// ---------------------------------------------------------------------------
// The four crises
// ---------------------------------------------------------------------------

export type Effect = {
  cash?: number;
  priceFactor?: number;
  lateFactor?: number;
  surchargePerClient?: number;
  monthlyCost?: number;
  continuity?: number;
  worker?: number;
  access?: number;
  trust?: number;
};

export type DecisionOption = { id: string; label: string; detail: string; effect: Effect };

export type Reference = { place: string; period: string; text: string };

export type Crisis = {
  id: "pandemic" | "war" | "slowdown" | "ai";
  name: string;
  tagline: string;
  brief: string;
  months: number;
  shocks: Partial<Record<Dim, number>>;
  /** Share of each dependency's capacity lost in this crisis. */
  failed: Partial<Record<Dependency, number>>;
  /** How much more of your capacity clients need at once (1 = ordinary). */
  surge: number;
  /** Multiplier on what clients can pay. */
  revenue: number;
  /** Multiplier on your running costs. */
  costs: number;
  decision: { prompt: string; options: DecisionOption[] };
  references: Reference[];
  calibrate: string[];
};

export const CRISES: Crisis[] = [
  {
    id: "pandemic",
    name: "Pandemic",
    tagline: "A third of the workforce is sick or isolating at the same time.",
    brief:
      "A respiratory virus spreads fast. Many workers are off sick or caring for family, schools close and the weekly markets shut. Every firm in the region needs relief staff in the same week.",
    months: 3,
    shocks: { workforce: 0.6, demand: 0.25, logistics: 0.2, inputs: 0.1 },
    failed: { "local-labour": 0.45, "same-region": 0.35 },
    surge: 1.8,
    revenue: 0.9,
    costs: 1.05,
    decision: {
      prompt:
        "Three of your client firms report half their supervisors sick on the same morning. What do you do?",
      options: [
        {
          id: "pay-home",
          label: "Pay sick staff to stay home and send relief staff to essential buyers first",
          detail: "Costs cash now; protects workers and the people who rely on those buyers.",
          effect: { cash: -8000, worker: 0.2, access: 0.1, continuity: -0.03 },
        },
        {
          id: "keep-working",
          label: "Keep everyone working with masks and daily tests",
          detail: "Keeps output up for now, but staff carry the risk and trust suffers.",
          effect: { cash: -2000, worker: -0.25, continuity: 0.05, trust: -0.05 },
        },
        {
          id: "split-shifts",
          label: "Split teams into fixed shifts that never meet",
          detail: "Less output per shift, but one case does not take out the whole site.",
          effect: { monthlyCost: 1500, worker: 0.1, continuity: 0.04 },
        },
      ],
    },
    references: [
      {
        place: "USA and Germany",
        period: "2020",
        text: "COVID-19 outbreaks forced temporary closures of several large meat-processing plants.",
      },
      {
        place: "Argentina",
        period: "2020",
        text: "A long national lockdown began in March 2020; food production and sales were treated as essential activities.",
      },
      {
        place: "Lithuania",
        period: "2020",
        text: "A national quarantine began on 16 March 2020, closing markets, schools and most services.",
      },
    ],
    calibrate: [
      "Absence rates by sector and week",
      "Share of processing sites that paused and for how long",
      "Which relief arrangements actually covered shifts",
    ],
  },
  {
    id: "war",
    name: "War in the region",
    tagline: "Borders slow, fuel and energy prices jump, and some staff are called up.",
    brief:
      "A war breaks out in a neighbouring country. Borders close or slow to a crawl, diesel, gas and fertiliser prices spike, export routes are cut, and some workers are mobilised or leave.",
    months: 3,
    shocks: { logistics: 0.55, energy: 0.5, inputs: 0.45, workforce: 0.25, finance: 0.2 },
    failed: {
      fuel: 0.5,
      roads: 0.5,
      "regional-suppliers": 0.4,
      "local-labour": 0.2,
      "same-region": 0.25,
    },
    surge: 1.3,
    revenue: 0.95,
    costs: 1.2,
    decision: {
      prompt:
        "The border closes and diesel prices jump by more than half. Two of your drivers are mobilised. What do you do?",
      options: [
        {
          id: "go-local",
          label: "Switch to closer suppliers at a higher price",
          detail: "Shorter routes and steadier supply, but thinner margins.",
          effect: { monthlyCost: 2000, continuity: 0.05, access: 0.05 },
        },
        {
          id: "surcharge",
          label: "Add a temporary crisis surcharge for clients",
          detail: "Charge €600 per average client for the quarter. Some clients will resent it.",
          effect: { surchargePerClient: 600, trust: -0.1 },
        },
        {
          id: "pool-trucks",
          label: "Pool deliveries with competitors to share fuel and drivers",
          detail: "Cheaper per delivery and builds goodwill, but you lose some control.",
          effect: { monthlyCost: 800, continuity: 0.04, trust: 0.05 },
        },
      ],
    },
    references: [
      {
        place: "Ukraine",
        period: "2022",
        text: "Russia's full-scale invasion blocked Black Sea grain exports until the Black Sea Grain Initiative of July 2022.",
      },
      {
        place: "European Union",
        period: "2022",
        text: "Energy and fertiliser prices spiked; food inflation in the Baltic states was among the highest in the EU.",
      },
      {
        place: "Ukraine",
        period: "2022–",
        text: "Mobilisation and displacement reduced the workers available to food businesses, which reorganised routes and suppliers.",
      },
    ],
    calibrate: [
      "Fuel, gas and fertiliser price paths",
      "Border waiting times and rerouting costs",
      "Staff lost to mobilisation or displacement by sector",
    ],
  },
  {
    id: "slowdown",
    name: "Economic slowdown",
    tagline: "Customers buy less, pay later, and banks stop lending.",
    brief:
      "A recession hits. Households trade down, restaurants close, customers pay invoices months late, banks tighten credit and public budgets are cut.",
    months: 3,
    shocks: { finance: 0.6, demand: 0.45, workforce: 0.05 },
    failed: { banks: 0.6, "public-budget": 0.45 },
    surge: 0.9,
    revenue: 0.72,
    costs: 1,
    decision: {
      prompt: "Clients now pay 60 days late and the bank halves your credit line. What do you do?",
      options: [
        {
          id: "discount",
          label: "Give a discount to clients who pay on time",
          detail: "Cut fees by 10% and halve the share of late payments. More clients stay.",
          effect: { priceFactor: 0.9, lateFactor: 0.5, trust: 0.1 },
        },
        {
          id: "layoffs",
          label: "Lay off two staff to cut costs",
          detail: "Saves cash quickly; your team and capacity shrink.",
          effect: { cash: 9000, worker: -0.25, continuity: -0.04 },
        },
        {
          id: "food-bank",
          label: "Partner with food banks and the city to serve families in need",
          detail: "Small new income and a lot of goodwill; slow to set up.",
          effect: { cash: 4000, access: 0.12, trust: 0.03 },
        },
      ],
    },
    references: [
      {
        place: "Argentina",
        period: "2001–02",
        text: "A bank deposit freeze (the corralito) and devaluation cut firms off from credit and cash.",
      },
      {
        place: "Greece",
        period: "2010–18",
        text: "The economy shrank by about a quarter over the debt crisis.",
      },
      { place: "Lithuania", period: "2009", text: "GDP fell by about 15% in a single year." },
    ],
    calibrate: [
      "Changes in food spending and trading down",
      "Payment delays and credit conditions for small firms",
      "Public catering and food-aid budgets",
    ],
  },
  {
    id: "ai",
    name: "AI workforce disruption",
    tagline: "Automation changes jobs fast, and new competitors undercut prices.",
    brief:
      "AI planning, robotic packing and gig platforms spread quickly. Clients automate jobs, a platform offers AI-scheduled staff below your price, and many workers' skills no longer match the work.",
    months: 3,
    shocks: { skills: 0.6, demand: 0.3, digital: 0.25, workforce: 0.2 },
    failed: { cloud: 0.15 },
    surge: 1,
    revenue: 0.85,
    costs: 1,
    decision: {
      prompt:
        "A platform offers AI-scheduled gig staff at 40% below your price, and two clients automate their packing lines. What do you do?",
      options: [
        {
          id: "retrain",
          label: "Retrain staff to run and maintain the automated lines",
          detail: "Expensive now; keeps your people and makes you the partner clients need.",
          effect: { cash: -10000, worker: 0.25, trust: 0.1 },
        },
        {
          id: "match-price",
          label: "Match the price with your own AI scheduling",
          detail: "Keeps clients on price; workers lose hours and say.",
          effect: { priceFactor: 0.6, monthlyCost: -1000, worker: -0.2, trust: 0.03 },
        },
        {
          id: "trusted-local",
          label: "Specialise in what platforms do badly: trusted local crisis cover",
          detail: "Fewer clients, but they value you more when things go wrong.",
          effect: { access: 0.05, trust: 0.06, continuity: 0.02 },
        },
      ],
    },
    references: [
      {
        place: "Global",
        period: "2023",
        text: "The ILO's study of generative AI and jobs found clerical work most exposed and predicted more change to tasks than loss of whole jobs.",
      },
      {
        place: "Food and logistics",
        period: "2010s–",
        text: "Warehouse and packing automation changed which skills food firms hire for.",
      },
      {
        place: "Scenario",
        period: "Forward-looking",
        text: "There is no full historical precedent. This crisis is a scenario to be calibrated from automation and labour data as it emerges.",
      },
    ],
    calibrate: [
      "Task exposure to AI by food-sector occupation",
      "Speed of automation adoption among small firms",
      "Outcomes of reskilling programmes",
    ],
  },
];

export const CRISIS_BY_ID = Object.fromEntries(CRISES.map((c) => [c.id, c])) as Record<
  Crisis["id"],
  Crisis
>;

// ---------------------------------------------------------------------------
// Team, design and results
// ---------------------------------------------------------------------------

export type Design = {
  name: string;
  model: VentureModel;
  companyIds: string[];
  problemIds: string[];
  customer: string;
  proposition: string;
  /** EUR per client per month. */
  price: number;
  /** Clients the team aims to sign. */
  targetClients: number;
  /** How many clients the venture can serve at full need at the same time. */
  capacity: number;
  levers: string[];
  priority: PriorityRule;
};

export type StageResult = {
  stage: "baseline" | Crisis["id"];
  designVersion: number;
  decisionId?: string;
  clientsStart: number;
  clientsEnd: number;
  revenue: number;
  costs: number;
  /** Collections include the previous quarter’s outstanding balance. */
  collections: number;
  receivables: number;
  decisionCash: number;
  loanPrincipal: number;
  borrowingCost: number;
  cashStart: number;
  cashEnd: number;
  debt: number;
  fillRate: number | null;
  /** Generic no-venture benchmark under the same shocks. */
  currentPracticeFillRate: number;
  workerProtection: number;
  foodAccess: number | null;
  unfilledOrders: number;
  exposures: Record<Dim, number>;
  commonMode: { leverId: string; dependency: Dependency; loss: number }[];
  notes: string[];
};

export type Revision = {
  version: number;
  after: StageResult["stage"];
  reflection: string;
  changes: string[];
  at: string;
};

export type Team = {
  id: string;
  name: string;
  members: string;
  seed: string;
  createdAt: string;
  designs: Design[];
  results: StageResult[];
  revisions: Revision[];
  pitch: string;
  ask: string;
  submittedAt?: string;
};

export const START_CAPITAL = 60000;
export const BASE_MONTHLY_COST = 2000;
export const CAPACITY_UNIT_COST = 120;
export const STAGES = ["baseline", ...CRISES.map((c) => c.id)] as const;
export type Stage = (typeof STAGES)[number];

export const LEVER_BY_ID: Partial<Record<string, Lever>> = Object.fromEntries(
  LEVERS.map((l) => [l.id, l]),
);
export const COMPANY_BY_ID: Partial<Record<string, Company>> = Object.fromEntries(
  COMPANIES.map((c) => [c.id, c]),
);

export function currentDesign(team: Team): Design {
  const design = team.designs[team.designs.length - 1];
  if (!design) throw new Error(`Team ${team.id} has no design`);
  return design;
}

export const lastResult = (team: Team): StageResult | undefined =>
  team.results[team.results.length - 1];
