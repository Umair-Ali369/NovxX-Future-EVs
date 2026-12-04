// FILE: src/Pages/Terms.jsx

import LegalLayout from "../components/LegalLayout";

const sections = [
  {
    heading: "1. Using NovxX",
    paragraphs: [
      "By creating an account or using NovxX you agree to these terms. If you don't agree, please don't use the service.",
    ],
  },
  {
    heading: "2. Your account",
    list: [
      "You're responsible for keeping your password secure and for activity on your account.",
      "Provide accurate information and don't use someone else's account.",
      "You can delete your account at any time from Account Settings.",
    ],
  },
  {
    heading: "3. Estimates, not guarantees",
    paragraphs: [
      "Range, efficiency, battery stress, and AI-generated insights are estimates based on the data you enter and simplified models. Real-world results vary with your vehicle, battery condition, road, weather, and driving. Don't rely on NovxX for safety-critical decisions, such as whether you can reach a destination or a charger.",
    ],
  },
  {
    heading: "4. Acceptable use",
    list: [
      "Don't attempt to break, overload, or gain unauthorised access to the service.",
      "Don't abuse the AI features or send automated bulk requests.",
      "Don't use NovxX for anything unlawful.",
    ],
  },
  {
    heading: "5. Charging station data",
    paragraphs: [
      "Station information shown in the app is sample data for demonstration and may not reflect real locations or availability.",
    ],
  },
  {
    heading: "6. Availability",
    paragraphs: [
      "NovxX is an early-stage product. It's provided \"as is\", may change or be unavailable at times, and may be hosted on free-tier infrastructure that can be slow to start.",
    ],
  },
  {
    heading: "7. Liability",
    paragraphs: [
      "To the extent permitted by law, NovxX and its developer are not liable for losses resulting from use of the service or reliance on its estimates.",
    ],
  },
  {
    heading: "8. Termination",
    paragraphs: [
      "We may suspend or remove accounts that violate these terms. You may stop using NovxX and delete your account at any time.",
    ],
  },
  {
    heading: "9. Changes",
    paragraphs: [
      "These terms may be updated as NovxX evolves. Continued use after a change means you accept the updated terms.",
    ],
  },
  {
    heading: "10. Contact",
    paragraphs: ["Questions about these terms? Reach us through the Contact page."],
  },
];

const Terms = () => (
  <LegalLayout
    title="Terms of Service"
    updated="1 December 2026"
    intro="Simple terms for using NovxX."
    sections={sections}
  />
);

export default Terms;