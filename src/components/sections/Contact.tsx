"use client";

import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { Button } from "@/components/ui/Button";
import { motion } from "framer-motion";
import { Mail, Phone, MapPin, Send, CheckCircle2 } from "lucide-react";
import { submitContactForm } from "@/app/actions/contact";
import { useState } from "react";
import { Toast } from "@/components/ui/Toast";
import SentinelPrivacyWidget from "@/components/SentinelPrivacyWidget";

interface SentinelReceipt {
  success: boolean;
  principal_id?: string;
  consent_receipt?: {
    proof_hash?: string;
  };
  message?: string;
}

export function Contact({ heading }: { heading?: string } = {}) {
  const [toast, setToast] = useState<{ isVisible: boolean; message: string; type: "success" | "error" }>({
    isVisible: false,
    message: "",
    type: "success",
  });

  const [selectedLanguage, setSelectedLanguage] = useState('English');
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [preferences, setPreferences] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [sealedReceipt, setSealedReceipt] = useState<SentinelReceipt | null>(null);

  const SENTINEL_URL = process.env.NEXT_PUBLIC_SENTINEL_URL || 'https://dev-tridasa.frappe.cloud';

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ isVisible: true, message, type });
  };

  const hideToast = () => {
    setToast((prev) => ({ ...prev, isVisible: false }));
  };

  const handleSubmit = async (formData: FormData) => {
    // Convert FormData to plain object for easier handling
    const formDataObj = {
      name: formData.get("name") as string,
      email: formData.get("email") as string,
      phone: formData.get("phone") as string,
      service: formData.get("service") as string,
      message: formData.get("message") as string
    };

    // Basic validation
    if (!formDataObj.name || !formDataObj.email || !formDataObj.message) {
      showToast("Name, email, and message are required.", "error");
      return;
    }

    setSubmitting(true);

    try {
      // 1. Best-effort: seal DPDP consent with Sentinel. This must never block the
      //    enquiry from being saved — if Sentinel is down the enquiry still submits.
      let sealed: SentinelReceipt | null = null;
      try {
        const res = await fetch('/api/sentinel/capture_event', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify({
            principal: {
              name: formDataObj.name,
              email: formDataObj.email,
              phone: formDataObj.phone
            },
            processing: {
              purpose: 'ENQUIRY_HANDLING',
              lawful_basis: 'Certain Legitimate Use - Specified Purpose Voluntary'
            },
            preferences: preferences,
            notice: {
              language: selectedLanguage
            },
            source: {
              system: 'TruSync-Website',
              form: 'contact-us-pilot',
              service_requested: formDataObj.service
            }
          })
        });

        const data = await res.json();
        const result = data.message || data;
        if (result.success) {
          sealed = result as SentinelReceipt;
          setSealedReceipt(sealed);
        } else {
          console.warn('Sentinel consent not sealed:', result.message || result);
        }
      } catch (sentinelErr) {
        console.warn('Sentinel consent capture unavailable; enquiry will still be saved:', sentinelErr);
      }

      // 2. Always save the enquiry to the backend (Payload CMS and Supabase),
      //    with the consent details recorded alongside it.
      formData.set('consent_language', selectedLanguage);
      formData.set('consent_marketing', String(marketingConsent));
      if (sealed?.consent_receipt?.proof_hash) {
        formData.set('consent_proof_hash', sealed.consent_receipt.proof_hash);
      }
      const crmResult = await submitContactForm(formData);
      if (crmResult.error) {
        showToast(crmResult.error, "error");
        return;
      }

      (document.getElementById("contact-form") as HTMLFormElement)?.reset();
      showToast(
        sealed
          ? 'Enquiry submitted and cryptographically sealed under DPDP Act!'
          : 'Enquiry submitted successfully!',
        "success"
      );
    } catch (err: any) {
      console.error('Submission error:', err);
      showToast('Error submitting enquiry: ' + err.message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Section id="contact" className="bg-gradient-to-br from-slate-50 to-white">
      <Container>
        <div className="text-center mb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <span className="inline-block px-4 py-2 mb-4 text-sm font-semibold text-primary bg-primary/10 rounded-full">
              Contact Us
            </span>
            <h2 className="text-4xl md:text-5xl font-bold text-slate-900 mb-6">{heading || "Get In Touch"}</h2>
            <p className="text-lg md:text-xl text-slate-600 max-w-3xl mx-auto">
              Ready to transform your business? Let's discuss how we can help you.
            </p>
          </motion.div>
        </div>

        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 bg-white rounded-3xl shadow-2xl overflow-hidden">
            {/* Left Panel - Contact Info */}
            <div className="lg:col-span-2 bg-gradient-to-br from-primary to-blue-600 p-10 text-white relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -mr-32 -mt-32" />
              <div className="absolute bottom-0 left-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -ml-32 -mb-32" />

              <div className="relative z-10">
                <h3 className="text-3xl font-bold mb-4">Let's Connect</h3>
                <p className="text-white/90 mb-10 text-lg">
                  Fill out the form and our team will get back to you within 24 hours.
                </p>

                <div className="space-y-6">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                      <Phone className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="font-semibold mb-1">Phone</div>
                      <a href="tel:+918****3438" className="text-white/90 hover:text-white">+91 81434 83438</a>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                      <Mail className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="font-semibold mb-1">Email</div>
                      <a href="mailto:surendhranath@trusync.in" className="text-white/90 hover:text-white break-all">surendhranath@trusync.in</a>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                      <MapPin className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="font-semibold mb-1">Address</div>
                      <p className="text-white/90 text-sm">H.No. 30-265/25/56A/S-2, Sai Plaza, Neredmet, Hyderabad, Telangana 500056, India</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Panel - Contact Form */}
            <div className="lg:col-span-3 p-10">
              <form action={handleSubmit} id="contact-form" className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label htmlFor="name" className="text-sm font-semibold text-slate-700">Name *</label>
                    <input
                      id="name"
                      name="name"
                      type="text"
                      required
                      className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                      placeholder="John Doe"
                    />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="email" className="text-sm font-semibold text-slate-700">Email *</label>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      required
                      suppressHydrationWarning
                      className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                      placeholder="john@example.com"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label htmlFor="phone" className="text-sm font-semibold text-slate-700">Phone</label>
                    <input
                      id="phone"
                      name="phone"
                      type="tel"
                      className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                      placeholder="+1 (555) 000-0000"
                    />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="service" className="text-sm font-semibold text-slate-700">Service Interest</label>
                    <select
                      id="service"
                      name="service"
                      className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary bg-white transition-all"
                    >
                      <option value="">Select a service</option>
                      <option value="AI Automation">AI Automation</option>
                      <option value="AI Consulting">AI Consulting</option>
                      <option value="AI Development">AI Development</option>
                      <option value="Accounting Module">Accounting Module</option>
                      <option value="Asset Management Module">Asset Management Module</option>
                      <option value="Blockchain Development">Blockchain Development</option>
                      <option value="Both ERP & AI">Both ERP & AI</option>
                      <option value="Business Process Automation">Business Process Automation</option>
                      <option value="CRM Module">CRM Module</option>
                      <option value="Cloud Migration">Cloud Migration</option>
                      <option value="Consulting">Consulting</option>
                      <option value="Cybersecurity Services">Cybersecurity Services</option>
                      <option value="DPDP Assessment">DPDP Assessment</option>
                      <option value="DPDP Compliance">DPDP Compliance</option>
                      <option value="Data Analytics">Data Analytics</option>
                      <option value="Data Migration Services">Data Migration Services</option>
                      <option value="Development">Development</option>
                      <option value="ERP Customization">ERP Customization</option>
                      <option value="ERP Implementation">ERP Implementation</option>
                      <option value="ERPNext Implementation">ERPNext Implementation</option>
                      <option value="Frappe Development">Frappe Development</option>
                      <option value="Frappe Framework">Frappe Framework</option>
                      <option value="HR Payroll Module">HR Payroll Module</option>
                      <option value="Helpdesk Module">Helpdesk Module</option>
                      <option value="IoT Solutions">IoT Solutions</option>
                      <option value="Mobile App Development">Mobile App Development</option>
                      <option value="Open Source Integrations">Open Source Integrations</option>
                      <option value="Order Management Module">Order Management Module</option>
                      <option value="Sentinel-DPDP">Sentinel-DPDP</option>
                      <option value="Training & Support">Training & Support</option>
                      <option value="Website Development">Website Development</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <label htmlFor="message" className="text-sm font-semibold text-slate-700">Message *</label>
                  <textarea
                    id="message"
                    name="message"
                    required
                    rows={5}
                    className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all resize-none"
                    placeholder="Tell us about your project..."
                  />
                </div>

                {/* Embedded DPDP Privacy & Multilingual Notice Widget */}
                <SentinelPrivacyWidget 
                  formId="contact-us-pilot"
                  onLanguageChange={setSelectedLanguage}
                  onMarketingChange={setMarketingConsent}
                  onPreferencesChange={setPreferences}
                />

                <Button type="submit" size="lg" className="w-full sm:w-auto h-12 px-8 rounded-xl shadow-lg shadow-primary/20 hover:shadow-primary/30 hover:scale-105 transition-all">
                  {submitting ? 'Submitting & Cryptographically Sealing...' : 'Send Enquiry'}
                  <Send className="ml-2 h-5 w-5" />
                </Button>

                {/* Confirmation of Non-Repudiation Receipt */}
                {sealedReceipt && (
                  <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg text-sm">
                    <strong className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-green-600" aria-hidden /> Compliance Proof Sealed:</strong>
                    <div className="mt-2">Principal ID: <code>{sealedReceipt.principal_id || 'N/A'}</code></div>
                    {sealedReceipt.consent_receipt && (
                      <div className="mt-1">Proof Hash: <code>{sealedReceipt.consent_receipt.proof_hash?.substring(0, 24) || 'N/A'}...</code></div>
                    )}
                  </div>
                )}
              </form>
            </div>
          </div>
        </div>
      </Container>
      <Toast
        message={toast.message}
        type={toast.type}
        isVisible={toast.isVisible}
        onClose={hideToast}
      />
    </Section>
  );
}