"use client";

import React, { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";

const FAQS = [
  {
    q: "What materials do I need?",
    a: "You can upload product photos, property images, short clips, your logo, or a voice recording. You can also submit your project with a written idea and reference links.",
  },
  {
    q: "Can you create a script for me?",
    a: "Yes. Inside the order brief you can select “I don't have a script. Create one for me.” and share a short description of your offer and audience.",
  },
  {
    q: "Can I request changes?",
    a: "Yes. Each video order includes one revision round. When your video is Ready for Review, you can watch it inside your dashboard and submit feedback with an optional timestamp.",
  },
  {
    q: "How do I receive my video?",
    a: "Once our producer delivers your video, you can preview and download it directly from your client dashboard or access the shared Drive link if provided.",
  },
  {
    q: "Can I order multiple videos?",
    a: "Yes. You can place individual orders anytime or use this form to discuss a recurring monthly plan.",
  },
];

function ContactFormInner() {
  const searchParams = useSearchParams();
  const isMonthly = searchParams.get("topic") === "monthly";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [business, setBusiness] = useState("");
  const [message, setMessage] = useState(
    isMonthly
      ? "I would like to discuss a monthly video production plan for our business."
      : ""
  );
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setError(null);
    setSubmitting(true);
    try {
      const supabase = createClient();
      const { error: insertError } = await supabase
        .from("contact_inquiries")
        .insert({
          name: name.trim(),
          email: email.trim(),
          business_name: business.trim(),
          topic: isMonthly ? "monthly" : "general",
          message: message.trim(),
        });
      if (insertError) {
        setError("Could not record inquiry right now. Please try again shortly.");
        return;
      }
      setSubmitted(true);
    } catch {
      setError("Network error while sending inquiry.");
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="rounded-2xl border border-[#D6B98C]/35 bg-[#111317] p-8">
        <CheckCircle2 className="h-7 w-7 text-[#D6B98C]" />
        <h2 className="mt-4 text-xl font-semibold text-[#F7F7F5]">
          Inquiry received
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#A1A5AC]">
          Thank you, {name}. Your message has been saved for our studio team.
        </p>
        <div className="mt-6">
          <Button
            type="button"
            variant="secondary-dark"
            onClick={() => {
              setSubmitted(false);
              setName("");
              setEmail("");
              setBusiness("");
              setMessage("");
            }}
          >
            Send Another Message
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-2xl border border-white/10 bg-[#111317] p-6 sm:p-8"
    >
      {error && (
        <p className="rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
          {error}
        </p>
      )}

      <div>
        <label htmlFor="contact-name" className="block text-xs font-medium text-[#A1A5AC]">
          Name
        </label>
        <input
          id="contact-name"
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your full name"
          className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#090A0C] px-4 py-3 text-sm text-[#F7F7F5] placeholder:text-[#A1A5AC]/50 focus:border-[#D6B98C] focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="contact-email" className="block text-xs font-medium text-[#A1A5AC]">
          Business email
        </label>
        <input
          id="contact-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@company.com"
          className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#090A0C] px-4 py-3 text-sm text-[#F7F7F5] placeholder:text-[#A1A5AC]/50 focus:border-[#D6B98C] focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="contact-business" className="block text-xs font-medium text-[#A1A5AC]">
          Business name
        </label>
        <input
          id="contact-business"
          type="text"
          value={business}
          onChange={(e) => setBusiness(e.target.value)}
          placeholder="Company or brand name"
          className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#090A0C] px-4 py-3 text-sm text-[#F7F7F5] placeholder:text-[#A1A5AC]/50 focus:border-[#D6B98C] focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="contact-message" className="block text-xs font-medium text-[#A1A5AC]">
          Message
        </label>
        <textarea
          id="contact-message"
          rows={4}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tell us about your brand, campaign goals, or monthly volume."
          className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#090A0C] px-4 py-3 text-sm text-[#F7F7F5] placeholder:text-[#A1A5AC]/50 focus:border-[#D6B98C] focus:outline-none"
        />
      </div>

      <Button type="submit" variant="primary-light" size="lg" fullWidth disabled={submitting}>
        {submitting ? "Sending..." : "Send Message"}
      </Button>
    </form>
  );
}

export default function ContactPage() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="bg-[#090A0C] pt-32 pb-24 sm:pt-36">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#D6B98C]">
            Contact
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-[-0.03em] text-[#F7F7F5] sm:text-5xl">
            Let&apos;s talk about your project.
          </h1>
          <p className="mt-3 text-sm text-[#A1A5AC] sm:text-base">
            Have questions before starting your first video, or exploring recurring monthly production? Reach out below.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-[#111317]" />}>
              <ContactFormInner />
            </Suspense>
          </div>

          <div className="lg:col-span-6">
            <h2 className="text-xl font-semibold tracking-tight text-[#F7F7F5]">
              Frequently asked questions
            </h2>
            <div className="mt-6 divide-y divide-white/10 border-y border-white/10">
              {FAQS.map((item, idx) => {
                const isOpen = openIndex === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      onClick={() => setOpenIndex(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 py-4 text-left text-sm font-medium text-[#F7F7F5] hover:text-[#D6B98C] cursor-pointer"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-[#A1A5AC] transition-transform duration-200 ${
                          isOpen ? "rotate-180 text-[#D6B98C]" : ""
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="pb-4 text-sm leading-relaxed text-[#A1A5AC]">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
