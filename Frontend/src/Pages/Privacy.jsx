// FILE: src/Pages/Privacy.jsx

import LegalLayout from "../components/LegalLayout";

const sections = [
  {
    heading: "1. What we collect",
    list: [
      "Account details: your name, email address, and password. Passwords are stored hashed (bcrypt), never in plain text.",
      "Vehicle profile: vehicle type, vehicle name, and preferred driving style and condition, if you choose to set them.",
      "Calculation data: the inputs you enter into the calculator (battery level, range, temperature, driving style, terrain, AC use, passengers, load, vehicle type) and the results.",
      "Messages you send through the Contact form: your name, email, topic, and message.",
    ],
  },
  {
    heading: "2. What we don't collect",
    paragraphs: [
      "NovxX does not use advertising trackers or analytics cookies, does not sell your data, and does not track your precise location.",
    ],
  },
  {
    heading: "3. How we use it",
    list: [
      "To run your account and show your dashboard and history.",
      "To generate AI insights and weekly summaries from your calculation data.",
      "To send password reset emails when you ask for one.",
      "To reply to messages you send us and to fix bugs.",
    ],
  },
  {
    heading: "4. Services that process your data",
    paragraphs: ["NovxX relies on third-party providers to work:"],
    list: [
      "MongoDB Atlas — database storage.",
      "Render — backend hosting.",
      "Vercel — frontend hosting.",
      "Groq — AI processing. Calculation data (such as battery usage, range, driving conditions, vehicle type) is sent to generate insights. Your name and email are not sent.",
      "Resend — delivery of password reset emails (your email address).",
    ],
  },
  {
    heading: "5. Data stored in your browser",
    paragraphs: [
      "To keep you signed in, NovxX stores a login token and basic profile details in your browser's local storage. The latest AI weekly summary is also cached there for up to 24 hours. Logging out clears the login data.",
    ],
  },
  {
    heading: "6. Retention and deletion",
    paragraphs: [
      "We keep your data while your account exists. You can permanently delete your account and all your calculation history at any time from Account Settings. Messages sent through the Contact form may be kept as long as needed to respond and improve the product.",
    ],
  },
  {
    heading: "7. Your choices",
    paragraphs: [
      "You can update your profile, change your password, or delete your account in the app. For anything else about your data, use the Contact page.",
    ],
  },
  {
    heading: "8. Children",
    paragraphs: ["NovxX is not directed at children under 13, and we don't knowingly collect their data."],
  },
  {
    heading: "9. Changes",
    paragraphs: [
      "We may update this policy as NovxX grows. The date at the top shows when it last changed.",
    ],
  },
  {
    heading: "10. Contact",
    paragraphs: ["Questions about this policy? Reach us through the Contact page."],
  },
];

const Privacy = () => (
  <LegalLayout
    title="Privacy Policy"
    updated="4 December 2026"
    intro="NovxX is an EV intelligence platform built by an independent developer. This page explains what data the app collects and how it is used."
    sections={sections}
  />
);

export default Privacy;