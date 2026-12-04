// FILE: src/components/LegalLayout.jsx

import { Link } from "react-router-dom";

const LegalLayout = ({ title, updated, intro, sections }) => (
  <div className="min-h-screen bg-[#091413] px-4 md:px-6 py-20 md:pt-32">
    <div className="max-w-3xl mx-auto flex flex-col gap-10">
      <div>
        <p className="text-[#44ACFF] font-semibold tracking-widest uppercase text-xs mb-1">Legal</p>
        <h1 className="text-3xl md:text-4xl font-bold text-[#E8EDEC]">{title}</h1>
        <p className="text-gray-600 text-sm mt-2">Last updated: {updated}</p>
        {intro && <p className="text-gray-400 leading-relaxed mt-4">{intro}</p>}
      </div>

      <div className="flex flex-col gap-8">
        {sections.map((s) => (
          <section key={s.heading} className="flex flex-col gap-3">
            <h2 className="font-bold text-lg text-[#E8EDEC]">{s.heading}</h2>
            {s.paragraphs?.map((p, i) => (
              <p key={i} className="text-gray-400 leading-relaxed text-sm md:text-base">{p}</p>
            ))}
            {s.list && (
              <ul className="flex flex-col gap-2">
                {s.list.map((item, i) => (
                  <li key={i} className="flex items-start gap-3 text-gray-400 text-sm md:text-base leading-relaxed">
                    <span className="text-[#44ACFF] mt-1 text-xs">✦</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>

      <div className="border-t border-white/10 pt-6 flex flex-wrap gap-4 text-sm">
        <Link to="/terms" className="text-[#44ACFF] hover:underline">Terms of Service</Link>
        <Link to="/privacy" className="text-[#44ACFF] hover:underline">Privacy Policy</Link>
        <Link to="/contact" className="text-[#44ACFF] hover:underline">Contact</Link>
      </div>
    </div>
  </div>
);

export default LegalLayout;