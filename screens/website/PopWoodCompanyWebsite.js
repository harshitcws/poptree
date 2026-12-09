import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  Image,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import Ionicons from "./WebsiteIcon";
import CompanyNavbar from "./CompanyNavbar";

const logo = require("../../assets/images/PopTree_logo.png");
const websiteDescription = "PopTree is a digital marketplace for buying and selling poplar trees.";

const brand = {
  page: "#f7faf7",
  surface: "#ffffff",
  ink: "#0f172a",
  muted: "#64748b",
  line: "#dbe8df",
  green950: "#052e16",
  green900: "#064e3b",
  green800: "#14532d",
  green700: "#166534",
  green100: "#dcfce7",
  green50: "#f0fdf4",
};

const navItems = [
  "Home",
  "About",
  "Platform",
  "How It Works",
  "Marketplace",
  "Roles",
  "Technology",
  "Ecosystem",
  "App",
  "Contact",
];

const features = [
  ["leaf-outline", "Timber / tree marketplace", "Create, browse, and manage tree listings with practical timber-trade details."],
  ["hammer-outline", "Bidding system", "Contractors submit bids while farmers review activity and move accepted bids toward confirmed deals."],
  ["trending-up-outline", "Today's Market Rate", "Market-rate context is visible across the product so participants can make informed decisions."],
  ["flower-outline", "Nursery marketplace", "Nurseries can add listings, receive bookings, confirm orders, and manage inventory flows."],
  ["people-outline", "Role-based access", "Farmer, Contractor, and Nursery experiences stay focused by role."],
  ["notifications-outline", "Profiles and notifications", "Profile management and notifications keep marketplace activity easier to follow."],
  ["shield-checkmark-outline", "Firebase authentication", "Authentication supports protected screens and role-based session handling."],
  ["cloud-outline", "Firestore and Storage", "The backend can support listings, media, profiles, rates, and real-time marketplace records."],
];

const roles = [
  ["leaf-outline", "Farmers", "List poplar trees, receive bids, compare activity, and track accepted opportunities.", ["Tree listings", "Bid review", "Market rates"]],
  ["construct-outline", "Contractors", "Browse timber supply, place bids, and manage deals from bid to confirmed order.", ["Browse listings", "Submit bids", "Orders"]],
  ["flower-outline", "Nurseries", "Publish nursery inventory, receive bookings, and manage plant order activity.", ["Plant listings", "Bookings", "Orders"]],
];

const workflows = [
  ["Farmer", ["Register/Login", "Create Tree Listing", "Receive Bids", "Accept Bid", "Confirm Deal", "Track Order"]],
  ["Contractor", ["Register/Login", "Browse Listings", "Submit Bid", "Bid Accepted", "Confirmed Order", "Manage Deal"]],
  ["Nursery", ["Register/Login", "Add Listings", "Receive Bookings", "Confirm Booking", "Manage Orders", "Track Earnings"]],
];

const appScreens = ["Dashboard", "Marketplace", "Tree Listings", "Bids", "Orders", "Nursery", "Profile", "Market Rates"];

const marketplaceItems = [
  "Tree listings",
  "Poplar varieties",
  "Nursery listings",
  "Market rates",
  "Bidding",
  "Booking",
  "Orders",
  "Confirmed deals",
  "Search/filter functionality",
];

function Section({ eyebrow, title, copy, children }) {
  return (
    <View style={styles.section}>
      {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
      {title ? <Text style={styles.sectionTitle}>{title}</Text> : null}
      {copy ? <Text style={styles.sectionCopy}>{copy}</Text> : null}
      {children}
    </View>
  );
}

function FeatureCard({ item }) {
  return (
    <View style={styles.card}>
      <View style={styles.iconBox}>
        <Ionicons name={item[0]} size={23} color={brand.green800} />
      </View>
      <Text style={styles.cardTitle}>{item[1]}</Text>
      <Text style={styles.cardBody}>{item[2]}</Text>
    </View>
  );
}

function RoleCard({ role }) {
  return (
    <View style={styles.roleCard}>
      <View style={styles.roleHeader}>
        <View style={styles.roleIcon}>
          <Ionicons name={role[0]} size={23} color="#fff" />
        </View>
        <Text style={styles.roleTitle}>{role[1]}</Text>
      </View>
      <Text style={styles.cardBody}>{role[2]}</Text>
      <View style={styles.chipRow}>
        {role[3].map((point) => (
          <Text key={point} style={styles.chip}>{point}</Text>
        ))}
      </View>
    </View>
  );
}

function WorkflowCard({ workflow }) {
  return (
    <View style={styles.workflowCard}>
      <Text style={styles.workflowTitle}>{workflow[0]}</Text>
      {workflow[1].map((step, index) => (
        <View key={step} style={styles.stepRow}>
          <View style={styles.stepBadge}>
            <Text style={styles.stepBadgeText}>{index + 1}</Text>
          </View>
          <Text style={styles.stepText}>{step}</Text>
        </View>
      ))}
    </View>
  );
}

function Hero({ setPage }) {
  return (
    <View style={styles.hero}>
      <View style={styles.heroCopy}>
        <Image
          source={logo}
          style={styles.heroLogo}
          resizeMode="contain"
        />
        <Text style={styles.heroKicker}>AgriTech and TimberTech marketplace</Text>
        <Text style={styles.heroTitle}>PopTree</Text>
        <Text style={styles.heroSubtitle}>
          A digital operating platform for farmers, contractors, and nurseries
          in the poplar timber ecosystem.
        </Text>
        <View style={styles.buttonRow}>
          <TouchableOpacity style={styles.primaryButton} onPress={() => setPage("Contact")}>
            <Text style={styles.primaryButtonText}>Get Started</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryButton} onPress={() => setPage("Platform")}>
            <Text style={styles.secondaryButtonText}>Explore Platform</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.textButton} onPress={() => setPage("App")}>
            <Text style={styles.textButtonText}>Download App</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.heroVisual}>
        <View style={styles.phoneFrame}>
          <View style={styles.phoneSpeaker} />
          <View style={styles.marketRateCard}>
            <Text style={styles.rateLabel}>Today's Market Rate</Text>
            <Text style={styles.rateValue}>[Market Rate]</Text>
            <Text style={styles.rateMeta}>Poplar Market</Text>
          </View>
          <View style={styles.miniGrid}>
            {["Listings", "Bids", "Orders", "Nursery"].map((item) => (
              <View key={item} style={styles.miniTile}>
                <Text style={styles.miniTileText}>{item}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}

function StatsBand() {
  return (
    <View style={styles.statsBand}>
      {[
        ["[Company Statistics]", "Marketplace activity"],
        ["[Company Statistics]", "Timber and nursery supply"],
        ["[Company Statistics]", "Role-based adoption"],
      ].map(([value, label]) => (
        <View key={label} style={styles.statItem}>
          <Text style={styles.statValue}>{value}</Text>
          <Text style={styles.statLabel}>{label}</Text>
        </View>
      ))}
    </View>
  );
}

function HomePage({ setPage }) {
  return (
    <>
      <Hero setPage={setPage} />
      <StatsBand />
      <Section
        eyebrow="Platform"
        title="Built around the real timber workflow"
        copy="PopTree connects marketplace discovery, listings, bids, nursery supply, orders, profiles, notifications, and role-based access in one connected product experience."
      >
        <View style={styles.grid}>{features.slice(0, 6).map((item) => <FeatureCard key={item[1]} item={item} />)}</View>
      </Section>
      <MarketplaceSection />
      <RolesSection />
      <AppShowcase />
      <TechnologySection compact />
      <CTASection setPage={setPage} />
    </>
  );
}

function AboutPage() {
  const items = [
    ["Vision", "Make timber and nursery trade more transparent, structured, and accessible for every role in the ecosystem."],
    ["Mission", "Give farmers, contractors, and nurseries practical tools for daily marketplace operations."],
    ["Problem", "Traditional timber workflows can be fragmented across calls, manual notes, unstructured pricing, and disconnected participants."],
    ["Solution", "A role-based mobile and web platform that organizes listings, bids, orders, market rates, profiles, and booking flows."],
  ];

  return (
    <>
      <Section
        eyebrow="About PopTree"
        title="A new company digitizing the poplar timber ecosystem"
        copy="PopTree is being built as a focused startup/company for agriculture and timber supply chains. The product brings listing, discovery, bidding, booking, and role-specific management into a clearer digital workflow."
      >
        <View style={styles.grid}>{items.map(([title, body]) => <View key={title} style={styles.card}><Text style={styles.cardTitle}>{title}</Text><Text style={styles.cardBody}>{body}</Text></View>)}</View>
      </Section>
      <Section eyebrow="Journey" title="Startup journey" copy="Use these placeholders until verified company milestones are available.">
        <View style={styles.timeline}>
          {[
            ["Idea", "Identify core marketplace gaps across farmers, contractors, and nurseries."],
            ["MVP", "Build role-based Expo mobile flows for login, listings, bids, orders, and profiles."],
            ["Pilot", "[Pilot details]"],
            ["Future", "Expand marketplace depth, intelligence, and operational integrations."],
          ].map(([title, body]) => (
            <View key={title} style={styles.timelineItem}>
              <View style={styles.timelineDot} />
              <View style={styles.timelineCopy}><Text style={styles.cardTitle}>{title}</Text><Text style={styles.cardBody}>{body}</Text></View>
            </View>
          ))}
        </View>
      </Section>
    </>
  );
}

function PlatformPage() {
  return (
    <Section
      eyebrow="Platform / Features"
      title="One operating layer for marketplace participants"
      copy="The platform presents the core PopTree product: authentication, role selection, market rates, tree listings, bidding, nursery bookings, orders, profiles, notifications, Firebase, and role-based security."
    >
      <View style={styles.grid}>{features.map((item) => <FeatureCard key={item[1]} item={item} />)}</View>
    </Section>
  );
}

function HowPage() {
  return (
    <Section
      eyebrow="How It Works"
      title="Separate workflows for every participant"
      copy="Each role has a focused journey rather than a generic dashboard. The product keeps the flow simple while preserving the details that matter for timber and nursery trade."
    >
      <View style={styles.grid}>{workflows.map((workflow) => <WorkflowCard key={workflow[0]} workflow={workflow} />)}</View>
    </Section>
  );
}

function MarketplaceSection() {
  return (
    <Section
      eyebrow="Marketplace"
      title="Listings, rates, bids, bookings, and confirmed deals"
      copy="The marketplace brings tree supply, nursery inventory, market-rate context, order status, and search/filter controls into one professional buying and selling experience."
    >
      <View style={styles.marketCard}>
        <View style={styles.marketHeader}>
          <Text style={styles.marketTitle}>Poplar Marketplace</Text>
          <View style={styles.searchPill}><Ionicons name="search-outline" size={18} color={brand.green800} /><Text style={styles.searchText}>Search/filter</Text></View>
        </View>
        <View style={styles.marketGrid}>
          {marketplaceItems.map((item) => (
            <View key={item} style={styles.marketItem}>
              <Ionicons name="checkmark-circle-outline" size={19} color={brand.green700} />
              <Text style={styles.marketItemText}>{item}</Text>
            </View>
          ))}
        </View>
      </View>
    </Section>
  );
}

function RolesSection() {
  return (
    <Section
      eyebrow="User Roles"
      title="Purpose-built for every participant"
      copy="The same role model used inside the app is carried into the website story, keeping the brand and product experience consistent."
    >
      <View style={styles.grid}>{roles.map((role) => <RoleCard key={role[1]} role={role} />)}</View>
    </Section>
  );
}

function TechnologySection({ compact }) {
  const tech = [
    "React Native / Expo mobile application",
    "React.js website experience",
    "Firebase Authentication",
    "Firebase Firestore",
    "Firebase Storage",
    "WordPress REST API/backend where applicable",
    "AWS infrastructure where applicable",
    "Role-based security",
    "Real-time data synchronization",
  ];

  return (
    <Section
      eyebrow="Technology"
      title="Modern, scalable product foundation"
      copy={compact ? null : "PopTree is presented as a software platform with mobile, web, backend, storage, and role-based security layers."}
    >
      <View style={styles.techGrid}>{tech.map((item) => <View key={item} style={styles.techItem}><Ionicons name="layers-outline" size={18} color={brand.green800} /><Text style={styles.techText}>{item}</Text></View>)}</View>
    </Section>
  );
}

function EcosystemPage() {
  return (
    <Section
      eyebrow="Business / Ecosystem"
      title="Connecting the timber supply chain"
      copy="PopTree connects farmers, contractors, and nurseries in one shared digital marketplace. The aim is to reduce fragmented coordination and help participants move from discovery to transaction with clearer information."
    >
      <View style={styles.ecosystem}>{["Farmers", "Contractors", "Nurseries"].map((item) => <View key={item} style={styles.ecosystemNode}><Text style={styles.ecosystemText}>{item}</Text></View>)}</View>
      <View style={styles.ecosystemCenter}><Text style={styles.ecosystemCenterText}>PopTree digital marketplace</Text></View>
    </Section>
  );
}

function AppShowcase() {
  return (
    <Section
      eyebrow="App Showcase"
      title="The mobile app, presented with the same identity"
      copy="Dashboard, marketplace, listings, bids, orders, nursery, profile, and market-rate views are reflected through premium device-style cards."
    >
      <View style={styles.showcase}>
        <View style={styles.phoneFrame}>
          <View style={styles.phoneSpeaker} />
          <View style={styles.marketRateCard}><Text style={styles.rateLabel}>PopTree</Text><Text style={styles.rateValue}>Dashboard</Text><Text style={styles.rateMeta}>Market, listings, bids, and orders</Text></View>
          {appScreens.slice(0, 4).map((screen) => <View key={screen} style={styles.screenRow}><View style={styles.screenDot} /><Text style={styles.screenText}>{screen}</Text></View>)}
        </View>
        <View style={styles.showcaseList}>{appScreens.map((screen) => <View key={screen} style={styles.showcaseItem}><Ionicons name="phone-portrait-outline" size={19} color={brand.green800} /><Text style={styles.showcaseText}>{screen}</Text></View>)}</View>
      </View>
    </Section>
  );
}

function CTASection({ setPage }) {
  return (
    <View style={styles.ctaSection}>
      <Text style={styles.ctaTitle}>Build the digital timber marketplace with PopTree</Text>
      <Text style={styles.ctaCopy}>Talk to the team about pilots, marketplace operations, nursery workflows, and role-based product adoption.</Text>
      <TouchableOpacity style={styles.ctaButton} onPress={() => setPage("Contact")}><Text style={styles.ctaButtonText}>Start a Business Enquiry</Text></TouchableOpacity>
    </View>
  );
}

function ContactPage() {
  return (
    <Section eyebrow="Contact" title="Start a business enquiry" copy="Use verified contact details when available. Until then, placeholders are intentionally visible.">
      <View style={styles.contactGrid}>
        <View style={styles.contactForm}>
          {["Full name", "Company / Role", "Email", "Phone", "Message"].map((field) => <View key={field} style={styles.inputMock}><Text style={styles.inputText}>{field}</Text></View>)}
          <TouchableOpacity style={styles.primaryButton} onPress={() => Linking.openURL("mailto:[Company Email]")}><Text style={styles.primaryButtonText}>Send Enquiry</Text></TouchableOpacity>
        </View>
        <View style={styles.contactCard}>
          {[["mail-outline", "[Company Email]"], ["call-outline", "[Phone Number]"], ["location-outline", "[Office Address]"], ["share-social-outline", "[Social Media Links]"]].map(([icon, text]) => <View key={text} style={styles.contactRow}><Ionicons name={icon} size={20} color={brand.green800} /><Text style={styles.contactText}>{text}</Text></View>)}
        </View>
      </View>
    </Section>
  );
}

function Footer({ setPage }) {
  return (
    <View style={styles.footer}>
      <View style={styles.footerBrand}>
        <Image source={logo} style={styles.footerLogo} resizeMode="contain" />
        <Text style={styles.footerCopy}>PopTree is a new AgriTech / TimberTech startup experience for digital timber and nursery marketplace workflows.</Text>
      </View>
      <View style={styles.footerLinks}>{navItems.slice(0, 6).map((item) => <TouchableOpacity key={item} onPress={() => setPage(item)}><Text style={styles.footerLink}>{item}</Text></TouchableOpacity>)}
        <a href="/delete-account" style={{ color: "#14532d", fontWeight: 700 }}>Delete account</a>
        {process.env.EXPO_PUBLIC_DEMO_MODE === "read-only" ? <a href="/demo" style={{ color: "#14532d", fontWeight: 700 }}>Demo login</a> : null}
      </View>
    </View>
  );
}

export default function PopWoodCompanyWebsite() {
  const [page, setPage] = useState("Home");
  useEffect(() => {
    if (typeof document === "undefined") return;

    const title = page === "Home" ? "PopTree | Buy & Sell Poplar Trees" : `PopTree | ${page}`;
    const setMeta = (attribute, key, content) => {
      let element = document.head.querySelector(`meta[${attribute}="${key}"]`);
      if (!element) {
        element = document.createElement("meta");
        element.setAttribute(attribute, key);
        document.head.appendChild(element);
      }
      element.setAttribute("content", content);
    };

    document.title = title;
    setMeta("name", "description", websiteDescription);
    setMeta("property", "og:title", title);
    setMeta("property", "og:description", websiteDescription);
    setMeta("property", "og:site_name", "PopTree");
    setMeta("property", "og:type", "website");
    setMeta("name", "twitter:card", "summary_large_image");
    setMeta("name", "twitter:title", title);
    setMeta("name", "twitter:description", websiteDescription);
  }, [page]);
  const scrollRef = useRef(null);
  const navigate = useCallback((nextPage) => {
    setPage(nextPage);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, []);

  const content = useMemo(() => {
    if (page === "About") return <AboutPage />;
    if (page === "Platform") return <PlatformPage />;
    if (page === "How It Works") return <HowPage />;
    if (page === "Marketplace") return <MarketplaceSection />;
    if (page === "Roles") return <RolesSection />;
    if (page === "Technology") return <TechnologySection />;
    if (page === "Ecosystem") return <EcosystemPage />;
    if (page === "App") return <AppShowcase />;
    if (page === "Contact") return <ContactPage />;
    return <HomePage setPage={navigate} />;
  }, [page, navigate]);

  return (
    <View style={styles.page}>
      <CompanyNavbar page={page} onNavigate={navigate} />
      <ScrollView ref={scrollRef} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>{content}<Footer setPage={navigate} /></View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: brand.page },
  content: { width: "100%", maxWidth: 1180, alignSelf: "center", paddingHorizontal: 20, paddingBottom: 32 },
  hero: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 28, paddingTop: 56, paddingBottom: 34 },
  heroCopy: { flex: 1, minWidth: 310 },
  heroLogo: { width: 360, height: 337, maxWidth: "88vw", marginBottom: 20, alignSelf: "flex-start", objectFit: "contain", imageRendering: "auto" },
  heroKicker: { color: brand.green700, fontSize: 14, fontWeight: "800", textTransform: "uppercase" },
  heroTitle: { color: brand.ink, fontSize: 64, lineHeight: 70, fontWeight: "900", marginTop: 12 },
  heroSubtitle: { color: brand.muted, fontSize: 20, lineHeight: 31, marginTop: 18, maxWidth: 660 },
  buttonRow: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 28 },
  primaryButton: { backgroundColor: brand.green800, borderRadius: 999, paddingHorizontal: 22, paddingVertical: 14, alignSelf: "flex-start" },
  primaryButtonText: { color: "#fff", fontWeight: "800", fontSize: 15 },
  secondaryButton: { backgroundColor: "#fff", borderColor: brand.line, borderWidth: 1, borderRadius: 999, paddingHorizontal: 22, paddingVertical: 14 },
  secondaryButtonText: { color: brand.green800, fontWeight: "800", fontSize: 15 },
  textButton: { paddingHorizontal: 10, paddingVertical: 14 },
  textButtonText: { color: brand.green700, fontWeight: "800", fontSize: 15 },
  heroVisual: { flex: 1, minWidth: 300, alignItems: "center" },
  phoneFrame: { width: "100%", maxWidth: 390, borderRadius: 32, backgroundColor: "#fff", borderColor: brand.line, borderWidth: 1, padding: 18, shadowColor: "#052e16", shadowOpacity: 0.14, shadowRadius: 30, shadowOffset: { width: 0, height: 18 } },
  phoneSpeaker: { width: 70, height: 6, borderRadius: 999, backgroundColor: "#cbd5e1", alignSelf: "center", marginBottom: 18 },
  marketRateCard: { backgroundColor: brand.green800, borderRadius: 24, padding: 22 },
  rateLabel: { color: brand.green100, fontWeight: "700" },
  rateValue: { color: "#fff", fontSize: 30, fontWeight: "900", marginTop: 10 },
  rateMeta: { color: "#bbf7d0", marginTop: 8, fontWeight: "700" },
  miniGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 16 },
  miniTile: { width: "47%", backgroundColor: brand.green50, borderRadius: 16, padding: 16 },
  miniTileText: { color: brand.green950, fontWeight: "800" },
  statsBand: { backgroundColor: brand.green950, borderRadius: 28, padding: 24, flexDirection: "row", flexWrap: "wrap", gap: 16, marginBottom: 46 },
  statItem: { flex: 1, minWidth: 230 },
  statValue: { color: "#fff", fontSize: 24, fontWeight: "900" },
  statLabel: { color: "#bbf7d0", fontSize: 14, marginTop: 8, fontWeight: "700" },
  section: { paddingVertical: 42 },
  eyebrow: { color: brand.green700, fontSize: 13, fontWeight: "900", textTransform: "uppercase", marginBottom: 10 },
  sectionTitle: { color: brand.ink, fontSize: 38, lineHeight: 46, fontWeight: "900", maxWidth: 820 },
  sectionCopy: { color: brand.muted, fontSize: 17, lineHeight: 27, marginTop: 12, marginBottom: 24, maxWidth: 860 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 16 },
  card: { flex: 1, minWidth: 260, backgroundColor: brand.surface, borderRadius: 22, padding: 22, borderColor: brand.line, borderWidth: 1 },
  iconBox: { width: 48, height: 48, borderRadius: 17, backgroundColor: brand.green50, alignItems: "center", justifyContent: "center", marginBottom: 16 },
  cardTitle: { color: brand.ink, fontSize: 20, fontWeight: "900" },
  cardBody: { color: brand.muted, fontSize: 15, lineHeight: 23, marginTop: 10 },
  roleCard: { flex: 1, minWidth: 250, backgroundColor: brand.surface, borderRadius: 24, padding: 22, borderColor: brand.line, borderWidth: 1 },
  roleHeader: { flexDirection: "row", alignItems: "center", marginBottom: 14 },
  roleIcon: { width: 46, height: 46, borderRadius: 18, backgroundColor: brand.green800, alignItems: "center", justifyContent: "center", marginRight: 12 },
  roleTitle: { color: brand.ink, fontSize: 22, fontWeight: "900" },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 16 },
  chip: { color: brand.green800, backgroundColor: brand.green100, borderRadius: 999, paddingHorizontal: 11, paddingVertical: 7, fontSize: 12, fontWeight: "800" },
  workflowCard: { flex: 1, minWidth: 260, backgroundColor: brand.surface, borderRadius: 22, padding: 22, borderColor: brand.line, borderWidth: 1 },
  workflowTitle: { color: brand.green950, fontSize: 22, fontWeight: "900", marginBottom: 16 },
  stepRow: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
  stepBadge: { width: 28, height: 28, borderRadius: 14, backgroundColor: brand.green100, alignItems: "center", justifyContent: "center", marginRight: 10 },
  stepBadgeText: { color: brand.green800, fontWeight: "900", fontSize: 12 },
  stepText: { color: brand.ink, fontSize: 15, fontWeight: "700" },
  marketCard: { backgroundColor: brand.surface, borderRadius: 26, borderColor: brand.line, borderWidth: 1, padding: 24 },
  marketHeader: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 18 },
  marketTitle: { color: brand.ink, fontSize: 24, fontWeight: "900" },
  searchPill: { flexDirection: "row", alignItems: "center", borderColor: brand.line, borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 10 },
  searchText: { color: brand.green800, fontWeight: "800", marginLeft: 8 },
  marketGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  marketItem: { minWidth: 190, flexDirection: "row", alignItems: "center", backgroundColor: brand.green50, borderRadius: 16, padding: 14 },
  marketItemText: { color: brand.green950, fontWeight: "800", marginLeft: 8 },
  timeline: { backgroundColor: brand.surface, borderRadius: 24, padding: 24, borderColor: brand.line, borderWidth: 1 },
  timelineItem: { flexDirection: "row", marginBottom: 22 },
  timelineDot: { width: 16, height: 16, borderRadius: 8, backgroundColor: brand.green700, marginTop: 6, marginRight: 16 },
  timelineCopy: { flex: 1 },
  techGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  techItem: { minWidth: 260, flexDirection: "row", alignItems: "center", backgroundColor: brand.surface, borderColor: brand.line, borderWidth: 1, borderRadius: 16, padding: 15 },
  techText: { color: brand.ink, fontWeight: "800", marginLeft: 10 },
  ecosystem: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 14, marginTop: 14 },
  ecosystemNode: { backgroundColor: brand.surface, borderColor: brand.line, borderWidth: 1, borderRadius: 999, paddingHorizontal: 22, paddingVertical: 16 },
  ecosystemText: { color: brand.green950, fontWeight: "900", fontSize: 16 },
  ecosystemCenter: { alignSelf: "center", marginTop: 18, backgroundColor: brand.green800, borderRadius: 24, paddingHorizontal: 28, paddingVertical: 20 },
  ecosystemCenterText: { color: "#fff", fontWeight: "900", fontSize: 18 },
  showcase: { flexDirection: "row", flexWrap: "wrap", gap: 24, alignItems: "center" },
  screenRow: { flexDirection: "row", alignItems: "center", borderBottomColor: "#eef2f7", borderBottomWidth: 1, paddingVertical: 13 },
  screenDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: brand.green700, marginRight: 10 },
  screenText: { color: brand.ink, fontWeight: "800" },
  showcaseList: { flex: 1, minWidth: 260, flexDirection: "row", flexWrap: "wrap", gap: 12 },
  showcaseItem: { minWidth: 180, flexDirection: "row", alignItems: "center", backgroundColor: brand.surface, borderColor: brand.line, borderWidth: 1, borderRadius: 16, padding: 15 },
  showcaseText: { color: brand.ink, fontWeight: "800", marginLeft: 9 },
  ctaSection: { backgroundColor: brand.green950, borderRadius: 30, padding: 34, marginVertical: 40 },
  ctaTitle: { color: "#fff", fontSize: 32, fontWeight: "900" },
  ctaCopy: { color: "#bbf7d0", fontSize: 17, lineHeight: 26, marginTop: 10, maxWidth: 780 },
  ctaButton: { backgroundColor: "#fff", borderRadius: 999, alignSelf: "flex-start", marginTop: 22, paddingHorizontal: 20, paddingVertical: 14 },
  ctaButtonText: { color: brand.green950, fontWeight: "900" },
  contactGrid: { flexDirection: "row", flexWrap: "wrap", gap: 18 },
  contactForm: { flex: 1, minWidth: 290, backgroundColor: brand.surface, borderColor: brand.line, borderWidth: 1, borderRadius: 24, padding: 22 },
  inputMock: { borderColor: brand.line, borderWidth: 1, borderRadius: 14, paddingHorizontal: 15, paddingVertical: 14, marginBottom: 12, backgroundColor: "#fbfdfb" },
  inputText: { color: brand.muted, fontWeight: "700" },
  contactCard: { flex: 1, minWidth: 260, backgroundColor: brand.green50, borderRadius: 24, padding: 22, borderColor: brand.line, borderWidth: 1 },
  contactRow: { flexDirection: "row", alignItems: "center", marginBottom: 16 },
  contactText: { color: brand.green950, fontWeight: "800", marginLeft: 10 },
  footer: { borderTopColor: brand.line, borderTopWidth: 1, paddingVertical: 28, flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 18 },
  footerBrand: { flex: 1, minWidth: 260 },
  footerLogo: { width: 260, height: 243, maxWidth: "76vw", objectFit: "contain", imageRendering: "auto" },
  footerCopy: { color: brand.muted, lineHeight: 22, marginTop: 10, maxWidth: 520 },
  footerLinks: { minWidth: 220, flexDirection: "row", flexWrap: "wrap", gap: 12, justifyContent: "flex-end" },
  footerLink: { color: brand.green800, fontWeight: "800" },
});
