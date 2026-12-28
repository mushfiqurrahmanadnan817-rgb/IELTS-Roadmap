import type { ListeningAccent } from '../types/ielts';

export type IeltsModule = 'listening' | 'reading' | 'writing' | 'speaking';
export type BandTier = 'Band 5–6' | 'Band 6–7' | 'Band 7–8' | 'Band 8–9';

export interface IeltsTestBlueprint {
  id: string;
  number: number;
  module: IeltsModule;
  title: string;
  topic: string;
  bandTier: BandTier;
  targetQuestions: number;
  durationMin: number;
  accent?: ListeningAccent;
  sections?: number;
  passages?: number;
  chartType?: 'Line Graph' | 'Bar Chart' | 'Pie Chart' | 'Table' | 'Map' | 'Process Diagram' | 'Mixed Chart';
  essayType?: 'Opinion' | 'Discussion' | 'Advantages & Disadvantages' | 'Problem & Solution' | 'Two-Part Question' | 'Causes & Effects';
  hasMap?: boolean;
}

const BAND_TIERS: BandTier[] = ['Band 5–6', 'Band 6–7', 'Band 7–8', 'Band 8–9'];
const ACCENTS: ListeningAccent[] = ['en-GB', 'en-US', 'en-AU'];
const CHART_TYPES: NonNullable<IeltsTestBlueprint['chartType']>[] = [
  'Line Graph',
  'Bar Chart',
  'Pie Chart',
  'Table',
  'Map',
  'Process Diagram',
  'Mixed Chart',
];
const ESSAY_TYPES: NonNullable<IeltsTestBlueprint['essayType']>[] = [
  'Opinion',
  'Discussion',
  'Advantages & Disadvantages',
  'Problem & Solution',
  'Two-Part Question',
  'Causes & Effects',
];

const LISTENING_TOPICS: Array<[string, string]> = [
  ['Harbour View Hotel Booking', 'Travel & Accommodation'],
  ['Oakwood Sports Club Membership', 'Leisure & Fitness'],
  ['Riverside Community Library Tour', 'Public Services'],
  ['City Cycle Hire Registration', 'Urban Transport'],
  ['Greenfield Organic Farm Market', 'Local Food & Trade'],
  ['Westgate Dental Clinic Appointment', 'Health Services'],
  ['Northside Language School Enquiry', 'Education & Courses'],
  ['Bayview Kayak & Sailing Rentals', 'Outdoor Recreation'],
  ['Central Rail Lost Property Office', 'Travel Support'],
  ['Maple Street Childcare Centre', 'Family & Community'],
  ['Silverline Home Security Quote', 'Housing & Utilities'],
  ['Highland Camping Ground Orientation', 'Tourism & Safety'],
  ['Eastport Ferry Terminal Information', 'Maritime Transport'],
  ['Sunset Theatre Season Tickets', 'Arts & Entertainment'],
  ['Cedar Park Arboretum Guided Walk', 'Nature & Conservation'],
  ['University Housing Allocation Call', 'Campus Life'],
  ['Regional Art Gallery Audio Guide', 'Culture & Museums'],
  ['Botanical Volunteer Induction', 'Environment & Work'],
  ['Metro Underground Renovation Brief', 'Civic Infrastructure'],
  ['Coastal Wildlife Rescue Briefing', 'Ecology & Volunteering'],
  ['Student Union Debate Society', 'University Seminars'],
  ['Renewable Microgrid Lab Discussion', 'Energy Engineering'],
  ['Urban Roof Gardening Survey', 'Sustainable Architecture'],
  ['Sleep & Memory Research Tutorial', 'Cognitive Psychology'],
  ['Textile Dye Chemistry Project', 'Applied Science'],
  ['Acoustic Design of Concert Halls', 'Physics & Architecture'],
  ['Marine Plastic Filtration Study', 'Environmental Science'],
  ['Ancient Pottery Dating Lecture', 'Archaeology'],
  ['Permafrost Carbon Feedback Lecture', 'Climate Science'],
  ['Behavioral Economics in Healthcare', 'Economics & Policy'],
  ['Airport Baggage Claim Assistance', 'Aviation Services'],
  ['Museum Evening Lecture Booking', 'Heritage Events'],
  ['Suburban Community Garden Plots', 'Civic Initiatives'],
  ['Veterinary Clinic Wellness Plan', 'Animal Care'],
  ['Mountain Lodge Ski Hire', 'Winter Tourism'],
  ['University Career Fair Briefing', 'Employment & Skills'],
  ['Heritage Steam Railway Excursion', 'History & Tourism'],
  ['City Recycling Depot Guidelines', 'Waste Management'],
  ['Public Swimming Pool Timetable', 'Sports Facilities'],
  ['Photography Studio Workshop Signup', 'Creative Arts'],
  ['Historic Lighthouse Restoration Talk', 'Coastal Heritage'],
  ['Regional Bird Observatory Orientation', 'Ornithology'],
  ['Downtown Food Festival Logistics', 'Event Management'],
  ['National Park Trail Safety Brief', 'Park Management'],
  ['Civic Science Fair Floor Plan', 'Exhibition Planning'],
  ['Microbiology Lab Safety Protocol', 'Life Sciences'],
  ['Child Literacy Fieldwork Review', 'Educational Research'],
  ['Solar Desalination Case Study', 'Water Engineering'],
  ['Indigenous Language Preservation', 'Linguistics'],
  ['Smart Traffic Signal Optimization', 'Civil Engineering'],
  ['Coral Bleaching Telemetry Lecture', 'Marine Biology'],
  ['Medieval Trade Route Cartography', 'Economic History'],
  ['Circadian Rhythm & Shift Work', 'Occupational Health'],
  ['Bioplastics Packaging Lifecycle', 'Materials Science'],
  ['Volcanic Ash Aviation Hazards', 'Earth Sciences'],
  ['Autonomous Farming Drones Lecture', 'Agritech'],
  ['Urban Heat Island Mitigation', 'Urban Planning'],
  ['Classical Rhetoric in Law', 'Legal Studies'],
  ['Arctic Migration of Seabirds', 'Zoology'],
  ['Microfinance & Rural Resilience', 'Development Studies'],
  ['Harbour Cruise Charter Booking', 'Hospitality'],
  ['Evening Pottery Class Enquiry', 'Adult Education'],
  ['Apartment Lease Inspection Call', 'Real Estate'],
  ['Charity Marathon Volunteer Brief', 'Community Events'],
  ['Regional Orchestra Audition Info', 'Music & Performance'],
  ['County Hospital Outpatient Guide', 'Healthcare Navigation'],
  ['Alpine Rail Pass Consultation', 'International Travel'],
  ['Town Hall Solar Rebate Seminar', 'Local Policy'],
  ['Digital Archive Access Tutorial', 'Information Science'],
  ['Fossil Fuel Transition Seminar', 'Energy Policy'],
  ['Bilingual Education Outcomes', 'Sociolinguistics'],
  ['Geothermal Heating in Iceland', 'Renewable Tech'],
  ['Deep-Sea Hydrothermal Ecosystems', 'Oceanography'],
  ['Precision Medicine Ethics Lecture', 'Bioethics'],
  ['Typography & Reading Speed Study', 'Design Research'],
  ['Vertical Forestry in Megacities', 'Green Urbanism'],
  ['Ancient Irrigation of Mesopotamia', 'Historical Engineering'],
  ['Quantum Sensors in Navigation', 'Physics'],
  ['Pollinator Decline & Crop Yields', 'Agroecology'],
  ['Sovereign Wealth Funds Lecture', 'Macroeconomics'],
];

const READING_TOPICS: Array<[string, string]> = [
  ['Vertical Hydroponic Farming', 'Agriculture & Technology'],
  ['The Evolution of Sea Navigation', 'History & Science'],
  ['Urban Soundscapes and Health', 'Public Health'],
  ['Restoring Mangrove Coastlines', 'Ecology'],
  ['The Architecture of Acoustic Spaces', 'Design & Physics'],
  ['Memory Consolidation During Sleep', 'Neuroscience'],
  ['Silk Road Paper Manufacturing', 'Cultural History'],
  ['High-Speed Rail Across Europe', 'Transport'],
  ['Thermal Energy Storage Systems', 'Clean Energy'],
  ['Bilingualism and Executive Control', 'Linguistics'],
  ['Bioluminescent Ocean Species', 'Marine Biology'],
  ['The Sociology of Coworking Spaces', 'Work & Society'],
  ['Desert Water Harvesting Techniques', 'Water Engineering'],
  ['Preserving Wooden Heritage Boats', 'Conservation'],
  ['The Economics of Repair Cafes', 'Circular Economy'],
  ['Mycorrhizal Networks in Forests', 'Botany'],
  ['Algorithmic Bias in Hiring Tools', 'AI Ethics'],
  ['Ancient Glassblowing Workshops', 'Archaeology'],
  ['The Rise of Citizen Astronomy', 'Space Science'],
  ['Tactile Maps for Visually Impaired', 'Accessibility'],
  ['Rewilding Abandoned Farmlands', 'Biodiversity'],
  ['The Psychology of Colour Choices', 'Behavioral Science'],
  ['Green Concrete & Carbon Capture', 'Construction'],
  ['Micro-mobility in Asian Megacities', 'Urban Policy'],
  ['Tidal Lagoon Power Generation', 'Renewable Energy'],
  ['History of Botanical Illustration', 'Art & Science'],
  ['Arctic Shipping Routes Opening', 'Geopolitics'],
  ['Sound Synthesis in Modern Cinema', 'Media Tech'],
  ['Soil Microbiomes and Nutrition', 'Agronomy'],
  ['The Craft of Mechanical Watchmaking', 'Horology'],
  ['Coastal Erosion and Dune Barriers', 'Geography'],
  ['Remote Work and Suburban Growth', 'Demographics'],
  ['The Origin of Alphabetic Scripts', 'Linguistics'],
  ['Peatland Carbon Sinks Worldwide', 'Climate Policy'],
  ['Adaptive Reuse of Factory Lofts', 'Architecture'],
  ['Polynesian Wayfinding Traditions', 'Anthropology'],
  ['Lab-Grown Leather Alternatives', 'Materials Science'],
  ['The Science of Fermented Foods', 'Food Chemistry'],
  ['Urban Beekeeping and Biodiversity', 'Urban Ecology'],
  ['Public Library Design Evolution', 'Civic Spaces'],
  ['Geothermal Greenhouses in Cold Climates', 'Agri-Engineering'],
  ['The Future of Solid-State Batteries', 'Energy Tech'],
  ['Sign Language Grammar Structures', 'Linguistics'],
  ['Subterranean Fungi as Biomaterials', 'Biotech'],
  ['Noise Pollution Impact on Birds', 'Ornithology'],
  ['The History of Public Sanitation', 'Urban History'],
  ['Satellite Monitoring of Deforestation', 'Remote Sensing'],
  ['Minimalism and Consumer Well-Being', 'Psychology'],
  ['Passive Cooling in Desert Cities', 'Sustainable Design'],
  ['Ancient Roman Concrete Durability', 'Materials History'],
  ['Precision Irrigation with IoT Sensors', 'Smart Farming'],
  ['The Economics of Open-Source Software', 'Technology'],
  ['Migratory Patterns of Monarch Butterflies', 'Zoology'],
  ['Cultural Heritage in Digital Twins', 'Museology'],
  ['Permeable Pavements for Flood Control', 'Civil Engineering'],
  ['Cognitive Load in Interface Design', 'Human Factors'],
  ['Kelp Forests and Blue Carbon', 'Ocean Science'],
  ['The Evolution of Printing Presses', 'Media History'],
  ['Acoustic Ecology of Coral Reefs', 'Marine Ecology'],
  ['Universal Basic Services Debates', 'Social Policy'],
  ['Airship Cargo Transport Revival', 'Aviation'],
  ['The Biology of Aging and Longevity', 'Biomedicine'],
  ['Architectural Daylight Optimization', 'Green Buildings'],
  ['Endangered Dialects and Oral History', 'Culture'],
  ['Autonomous Warehouse Robotics', 'Automation'],
  ['Ice Core Records of Past Climates', 'Paleoclimatology'],
  ['Micro-credentials in Higher Education', 'Education'],
  ['Urban Wildlife Corridors', 'Conservation'],
  ['The Physics of Violin Acoustics', 'Music Science'],
  ['Desalination Brine Recovery', 'Chemical Engineering'],
  ['Behavioral Nudges in Recycling', 'Public Policy'],
  ['History of Spice Maritime Networks', 'World History'],
  ['Hydrogen Fuel Cells for Maritime Shipping', 'Clean Transport'],
  ['Visual Perception of Optical Illusions', 'Neuroscience'],
  ['Modular Timber Skyscrapers', 'Architecture'],
  ['Biodegradable Fishing Gear Innovation', 'Marine Policy'],
  ['The Role of Play in Adult Creativity', 'Psychology'],
  ['Space Debris Removal Technologies', 'Aerospace'],
  ['Seed Vaults and Food Security', 'Agriculture'],
  ['Chronobiology and School Start Times', 'Education Health'],
];

const WRITING_TOPICS: Array<[string, string]> = [
  ['Renewable Energy Grid Transition', 'Energy & Environment'],
  ['University Tuition and Accessibility', 'Education'],
  ['Remote Work Productivity Shifts', 'Work & Economy'],
  ['Urban Public Transit Investment', 'Transport'],
  ['Household Waste & Recycling Rates', 'Environment'],
  ['Healthcare Expenditure by Age Group', 'Health'],
  ['Tourism Arrivals & Local Economies', 'Tourism'],
  ['E-Commerce vs Retail Footfall', 'Business'],
  ['Youth Digital Media Consumption', 'Technology'],
  ['Town Centre Pedestrianization Plan', 'Urban Planning'],
  ['Paper Recycling Process Overview', 'Environment'],
  ['International Student Mobility', 'Education'],
  ['Water Consumption in Agriculture', 'Resources'],
  ['Museum Visitor Demographics', 'Culture'],
  ['Housing Affordability Trends', 'Society'],
  ['Automation in Manufacturing Output', 'Technology'],
  ['Carbon Emissions from Aviation', 'Climate'],
  ['Language Learning Preferences', 'Education'],
  ['Public Library Lending Statistics', 'Culture'],
  ['Electric Vehicle Adoption Curve', 'Transport'],
  ['Coffee Production & Export Flow', 'Trade'],
  ['Coastal Resort Redevelopment Map', 'Urban Planning'],
  ['Internet Access Across Regions', 'Technology'],
  ['Elderly Care Facility Spending', 'Health'],
  ['Fast Food vs Home-Cooked Meals', 'Lifestyle'],
  ['Sports Participation by Gender', 'Health & Sport'],
  ['Plastic Bottle Recycling Loop', 'Environment'],
  ['Air Quality Index Comparisons', 'Climate'],
  ['Graduate Employment Destinations', 'Work'],
  ['Global Meat & Plant Protein Shift', 'Food'],
  ['Urban Park Expansion Map (2005–2025)', 'Urban Planning'],
  ['Smartphone Ownership by Cohort', 'Technology'],
  ['Solar Panel Manufacturing Steps', 'Energy'],
  ['Household Energy Source Shares', 'Energy'],
  ['Childcare Hours & Career Choice', 'Family & Work'],
  ['Train vs Domestic Flight Usage', 'Transport'],
  ['Pharmaceutical Research Funding', 'Science'],
  ['Municipal Spending Priorities', 'Government'],
  ['Rainwater Harvesting System', 'Water'],
  ['Harbour Freight Tonnage Trends', 'Trade'],
  ['Social Media News Trust Survey', 'Media'],
  ['Agricultural Yield per Hectare', 'Agriculture'],
  ['University Campus Redevelopment', 'Education'],
  ['Film Streaming vs Cinema Attendance', 'Culture'],
  ['Cycling Infrastructure Growth', 'Transport'],
  ['Glass Container Production Cycle', 'Industry'],
  ['Global Literacy Rate Progress', 'Education'],
  ['Hospital Wait Times Comparison', 'Health'],
  ['Consumer Credit & Savings Ratios', 'Economics'],
  ['Forest Coverage Change (1990–2025)', 'Environment'],
  ['Vocational Training Enrolment', 'Work & Skills'],
  ['Food Delivery Platform Revenue', 'Business'],
  ['Water Purification Plant Diagram', 'Engineering'],
  ['City Library Floor Plan Redesign', 'Architecture'],
  ['Renewable Employment by Sector', 'Energy'],
  ['Commute Modes in Five Capitals', 'Transport'],
  ['Organic Food Retail Sales', 'Food & Health'],
  ['Secondary School Science Scores', 'Education'],
  ['Airport Expansion Master Plan', 'Aviation'],
  ['Wind Turbine Energy Generation', 'Energy'],
  ['Working Hours Across OECD Nations', 'Work'],
  ['Public Opinion on Artificial Intelligence', 'Technology'],
  ['Coastal Flood Defences Map', 'Geography'],
  ['Brick Manufacturing Process', 'Industry'],
  ['Music Listening Formats Evolution', 'Media'],
  ['Charity Donations by Cause', 'Society'],
  ['Urban Population Projection', 'Demographics'],
  ['Waste-to-Energy Plant Flow', 'Environment'],
  ['Museum Wing Expansion Plan', 'Culture'],
  ['E-Book vs Printed Book Sales', 'Publishing'],
  ['Diabetes Prevalence Trends', 'Health'],
  ['Tourism Spending Categories', 'Tourism'],
  ['Silk Thread Production Diagram', 'Culture & Trade'],
  ['University Library Usage by Hour', 'Education'],
  ['Micro-apartment Living Survey', 'Housing'],
  ['Freight Rail vs Road Tonnage', 'Logistics'],
  ['Global Fish Catch vs Aquaculture', 'Ecology'],
  ['National Park Visitor Centres Map', 'Tourism'],
  ['Desalination Process Overview', 'Water Tech'],
  ['Pension Contribution Rates', 'Economics'],
];

const SPEAKING_TOPICS: Array<[string, string]> = [
  ['Hometown Architecture & Changes', 'Home & Place'],
  ['Daily Routines & Productivity', 'Lifestyle'],
  ['Memorable Childhood Teacher', 'Education'],
  ['Local Festivals & Traditions', 'Culture'],
  ['Public Transport Experiences', 'Transport'],
  ['Reading Habits & Favourite Books', 'Leisure'],
  ['Useful Mobile Technology', 'Technology'],
  ['Outdoor Parks & Green Spaces', 'Environment'],
  ['Cooking & Traditional Meals', 'Food'],
  ['Teamwork & Group Projects', 'Work & Study'],
  ['Historical Building You Visited', 'Heritage'],
  ['Learning a Practical Skill', 'Personal Growth'],
  ['Weekend Relaxation Activities', 'Lifestyle'],
  ['Helping a Neighbour or Friend', 'Community'],
  ['Weather & Seasonal Preferences', 'Nature'],
  ['Music Concerts & Live Events', 'Arts'],
  ['Shopping Habits & Markets', 'Consumerism'],
  ['A Long Journey by Train', 'Travel'],
  ['Photography & Visual Memories', 'Hobbies'],
  ['Time Management Under Pressure', 'Productivity'],
  ['An Inspiring Science Discovery', 'Science'],
  ['Protecting Local Wildlife', 'Environment'],
  ['Sports & Physical Wellness', 'Health'],
  ['Choosing a Future Career Path', 'Work'],
  ['Online Learning vs Classrooms', 'Education'],
  ['Favourite Quiet Place to Think', 'Home & Place'],
  ['A Piece of Useful Advice', 'Relationships'],
  ['Crowded City Events', 'Urban Life'],
  ['Recycling & Zero-Waste Efforts', 'Sustainability'],
  ['A Gift You Made or Chose', 'Relationships'],
  ['Using Maps & Navigation Apps', 'Technology'],
  ['Fashion, Uniforms & Expression', 'Culture'],
  ['Volunteering for a Good Cause', 'Community'],
  ['An Advertisement You Remember', 'Media'],
  ['Morning vs Night Study Habits', 'Routine'],
  ['Small Businesses in Your Area', 'Economy'],
  ['Visiting a Museum or Gallery', 'Arts'],
  ['A Difficult Decision You Made', 'Growth'],
  ['Foreign Languages & Travel', 'Languages'],
  ['Sleep Quality & Digital Screens', 'Health'],
  ['A Film That Taught You Something', 'Media'],
  ['Architectural Style You Admire', 'Design'],
  ['Saving Money for a Goal', 'Finance'],
  ['A Place Near Water', 'Nature'],
  ['Noise, Silence & Concentration', 'Psychology'],
  ['Traditional Crafts & Artisans', 'Heritage'],
  ['An Event Where You Met Someone New', 'Social Life'],
  ['Future Smart Cities Vision', 'Technology'],
  ['Gardening & Indoor Plants', 'Nature'],
  ['Public Libraries & Study Spaces', 'Education'],
  ['A Sport You Would Like to Try', 'Sport'],
  ['Social Media & Real Friendships', 'Society'],
  ['Solving a Technical Problem', 'Problem Solving'],
  ['National Celebrations & Identity', 'Culture'],
  ['Cycling & Active Commuting', 'Transport'],
  ['An Unexpected Day Off', 'Leisure'],
  ['News Sources & Critical Thinking', 'Media'],
  ['A Rule You Think Is Important', 'Law & Society'],
  ['Wildlife Parks & Conservation', 'Ecology'],
  ['Working From Home Benefits', 'Work'],
  ['A Skill Taught by a Relative', 'Family'],
  ['Modern Art vs Classic Painting', 'Arts'],
  ['Space Exploration Curiosity', 'Science'],
  ['Eating Out vs Home Cooking', 'Food'],
  ['A Book You Would Recommend', 'Reading'],
  ['Repairing Instead of Replacing', 'Sustainability'],
  ['Public Speaking Confidence', 'Communication'],
  ['An Old Object Your Family Keeps', 'Heritage'],
  ['Balancing Study & Leisure', 'Lifestyle'],
  ['Climate Change Youth Action', 'Environment'],
  ['A Memorable Family Celebration', 'Family'],
  ['Robots & Everyday Assistants', 'Technology'],
  ['Tourism Impact on Small Towns', 'Travel'],
  ['Staying Calm in Traffic Delays', 'Urban Life'],
  ['Designing Your Ideal Study Room', 'Design'],
  ['Mentoring Younger Students', 'Education'],
  ['Cultural Exchange Experiences', 'Global Society'],
  ['A Risk That Paid Off', 'Growth'],
  ['Healthy Ageing & Community', 'Health'],
  ['Preserving Local Songs & Stories', 'Culture'],
];

export const IELTS_TEST_CATALOG: IeltsTestBlueprint[] = [
  ...LISTENING_TOPICS.map(([title, topic], i) => ({
    id: `lis-${String(i + 1).padStart(3, '0')}`,
    number: i + 1,
    module: 'listening' as const,
    title: `Listening Test ${i + 1}: ${title}`,
    topic,
    bandTier: BAND_TIERS[Math.floor(i / 20)],
    targetQuestions: 32,
    durationMin: 30,
    accent: ACCENTS[i % ACCENTS.length],
    sections: 4,
    hasMap: i % 4 === 1,
  })),
  ...READING_TOPICS.map(([title, topic], i) => ({
    id: `rea-${String(i + 1).padStart(3, '0')}`,
    number: i + 1,
    module: 'reading' as const,
    title: `Reading Test ${i + 1}: ${title}`,
    topic,
    bandTier: BAND_TIERS[Math.floor(i / 20)],
    targetQuestions: 40,
    durationMin: 60,
    passages: 3,
  })),
  ...WRITING_TOPICS.map(([title, topic], i) => ({
    id: `wri-${String(i + 1).padStart(3, '0')}`,
    number: i + 1,
    module: 'writing' as const,
    title: `Writing Test ${i + 1}: ${title}`,
    topic,
    bandTier: BAND_TIERS[Math.floor(i / 20)],
    targetQuestions: 2,
    durationMin: 60,
    chartType: CHART_TYPES[i % CHART_TYPES.length],
    essayType: ESSAY_TYPES[i % ESSAY_TYPES.length],
  })),
  ...SPEAKING_TOPICS.map(([title, topic], i) => ({
    id: `spk-${String(i + 1).padStart(3, '0')}`,
    number: i + 1,
    module: 'speaking' as const,
    title: `Speaking Test ${i + 1}: ${title}`,
    topic,
    bandTier: BAND_TIERS[Math.floor(i / 20)],
    targetQuestions: 3,
    durationMin: 14,
  })),
];

export const MODULE_TARGETS = {
  listening: { sets: 80, questionsPerSet: 30, totalQuestions: 2400 },
  reading: { sets: 80, questionsPerSet: 40, totalQuestions: 3200 },
  writing: { sets: 80, questionsPerSet: 2, totalQuestions: 160 },
  speaking: { sets: 80, questionsPerSet: 3, totalQuestions: 240 },
} as const;

export function listeningRawToBand(rawOutOf40: number): number {
  const s = Math.max(0, Math.min(40, Math.round(rawOutOf40)));
  if (s >= 39) return 9.0;
  if (s >= 37) return 8.5;
  if (s >= 35) return 8.0;
  if (s >= 32) return 7.5;
  if (s >= 30) return 7.0;
  if (s >= 26) return 6.5;
  if (s >= 23) return 6.0;
  if (s >= 18) return 5.5;
  if (s >= 16) return 5.0;
  if (s >= 13) return 4.5;
  if (s >= 10) return 4.0;
  if (s >= 6) return 3.5;
  if (s >= 4) return 3.0;
  return 2.5;
}

export function readingAcademicRawToBand(rawOutOf40: number): number {
  const s = Math.max(0, Math.min(40, Math.round(rawOutOf40)));
  if (s >= 39) return 9.0;
  if (s >= 37) return 8.5;
  if (s >= 35) return 8.0;
  if (s >= 33) return 7.5;
  if (s >= 30) return 7.0;
  if (s >= 27) return 6.5;
  if (s >= 23) return 6.0;
  if (s >= 19) return 5.5;
  if (s >= 15) return 5.0;
  if (s >= 13) return 4.5;
  if (s >= 10) return 4.0;
  if (s >= 8) return 3.5;
  if (s >= 6) return 3.0;
  return 2.5;
}

export function readingGeneralRawToBand(rawOutOf40: number): number {
  const s = Math.max(0, Math.min(40, Math.round(rawOutOf40)));
  if (s >= 40) return 9.0;
  if (s >= 39) return 8.5;
  if (s >= 37) return 8.0;
  if (s >= 36) return 7.5;
  if (s >= 34) return 7.0;
  if (s >= 32) return 6.5;
  if (s >= 30) return 6.0;
  if (s >= 27) return 5.5;
  if (s >= 23) return 5.0;
  if (s >= 19) return 4.5;
  if (s >= 15) return 4.0;
  if (s >= 12) return 3.5;
  if (s >= 9) return 3.0;
  return 2.5;
}
