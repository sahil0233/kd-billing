"use client";

import React, { useEffect, useMemo, useState } from "react";

/* ----------------------------- Types & defaults ---------------------------- */

type Item = {
  id: number;
  description: string;
  hsn: string;
  qty: number;
  rate: number;
  per: string;
};

type Party = {
  name: string;
  address: string;
  gstin: string;
  pan: string;
  state: string;
  stateCode: string;
};

type Seller = Party & { email: string; tan: string };

type Bank = { bankName: string; accountNo: string; branchIfsc: string };

type InvoiceState = {
  seller: Seller;
  buyer: Party;
  invoiceNo: string;
  date: string;
  paymentTerms: string;
  deliveryTerms: string;
  items: Item[];
  taxRate: number;
  declaration: string;
  bank: Bank;
  signatory: string;
  footerNote: string;
};

const DEFAULT_DECLARATION = `The diamonds herein invoiced have been purchased from legitimate sources not involved in funding conflict, in compliance with United Nations Resolutions and corresponding national laws. The seller hereby guarantees that these diamonds are conflict free and confirms adherence to the WDC SoW Guidelines.

The diamonds herein invoiced are exclusively of natural origin and untreated based on personal knowledge and /or written guarantees provided by the supplier of these diamonds.

To The Best Of Our Knowledge And/or Written Assurance From Our Suppliers, We State That "Diamonds Herein Invoiced Have Not Been Obtained In Violation Of Applicable National Laws And/Or Sanctions By The U.S. Department Of Treasury's Office Of Foreign Assets Control (OFAC) And Have Not Originated From The MBADA AND MARANGE Resources Of Zimbabwe".

The seller hereby guarantees that these diamonds have not been cut from rough diamonds originating from Russia nor purchased from any company or person located in Russian federation

To the best of our knowledge and/or written assurance from our supplier, we state that "Diamonds herein invoiced have not been obtained in violation of applicable National Laws and/or sanctions by the US Department of Treasury office of Foreign Assets Control (OFAC). "Not subject to restrictions of Reg.EU 833/2014"`;

const today = () => new Date().toISOString().slice(0, 10);

const DEFAULT_STATE: InvoiceState = {
  seller: {
    name: "KAYS DIAMONDS",
    address: "11, B.NO 177/ UNIT NO 1111,\nWING G, SDB ROAD, KHAJOD,\nSURAT",
    email: "sahil.gangwani@kaysdiamonds.com",
    gstin: "24EEFPG4417A1Z5",
    state: "Gujarat",
    stateCode: "24",
    pan: "EEFPG4417A",
    tan: "",
  },
  buyer: {
    name: "",
    address: "\n\n",
    gstin: "",
    pan: "",
    state: "",
    stateCode: "",
  },
  invoiceNo: "SD/3945/2026-27",
  date: today(),
  paymentTerms: "COD",
  deliveryTerms: "",
  items: [
    {
      id: 1,
      description: "Cut & Polished Diamonds",
      hsn: "71023910",
      qty: 1.4,
      rate: 36705.71,
      per: "cts",
    },
  ],
  taxRate: 1.5,
  declaration: DEFAULT_DECLARATION,
  bank: {
    bankName: "YES BANK",
    accountNo: "137761900000635",
    branchIfsc: "YESB0001377",
  },
  signatory: "Authorised Signatory",
  footerNote: "Kindly Make Payment by NEFT/RTGS Only.",
};

const STORAGE_KEY = "diamond-invoice-v2";

/* --------------------------------- Helpers --------------------------------- */

const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

const fmt = (n: number) =>
  n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const ones = [
  "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
  "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen",
  "Eighteen", "Nineteen",
];
const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function twoDigits(n: number): string {
  if (n < 20) return ones[n];
  return tens[Math.floor(n / 10)] + (n % 10 ? " " + ones[n % 10] : "");
}

function threeDigits(n: number): string {
  const h = Math.floor(n / 100);
  const rest = n % 100;
  return (h ? ones[h] + " Hundred" + (rest ? " " : "") : "") + (rest ? twoDigits(rest) : "");
}

/** Indian numbering system (crore / lakh / thousand). */
function integerToWords(n: number): string {
  if (n === 0) return "Zero";
  const parts: string[] = [];
  const crore = Math.floor(n / 10000000);
  const lakh = Math.floor((n % 10000000) / 100000);
  const thousand = Math.floor((n % 100000) / 1000);
  const rest = n % 1000;
  if (crore) parts.push(integerToWords(crore) + " Crore");
  if (lakh) parts.push(twoDigits(lakh) + " Lakh");
  if (thousand) parts.push(twoDigits(thousand) + " Thousand");
  if (rest) parts.push(threeDigits(rest));
  return parts.join(" ");
}

function amountInWords(amount: number): string {
  const rupees = Math.floor(amount);
  const paise = Math.round((amount - rupees) * 100);
  let out = "INR " + integerToWords(rupees);
  if (paise) out += " and " + twoDigits(paise) + " paise";
  return out + " Only";
}

const formatDate = (iso: string) => {
  if (!iso) return "";
  const d = new Date(iso + "T00:00:00");
  if (isNaN(d.getTime())) return iso;
  const m = d.toLocaleString("en-GB", { month: "short" });
  return `${String(d.getDate()).padStart(2, "0")}-${m}-${String(d.getFullYear()).slice(2)}`;
};

/* --------------------------- GST certificate parser ------------------------- */

const GST_STATE_CODES: Record<string, string> = {
  "01": "Jammu and Kashmir", "02": "Himachal Pradesh", "03": "Punjab", "04": "Chandigarh",
  "05": "Uttarakhand", "06": "Haryana", "07": "Delhi", "08": "Rajasthan", "09": "Uttar Pradesh",
  "10": "Bihar", "11": "Sikkim", "12": "Arunachal Pradesh", "13": "Nagaland", "14": "Manipur",
  "15": "Mizoram", "16": "Tripura", "17": "Meghalaya", "18": "Assam", "19": "West Bengal",
  "20": "Jharkhand", "21": "Odisha", "22": "Chhattisgarh", "23": "Madhya Pradesh", "24": "Gujarat",
  "26": "Dadra and Nagar Haveli and Daman and Diu", "27": "Maharashtra", "29": "Karnataka",
  "30": "Goa", "31": "Lakshadweep", "32": "Kerala", "33": "Tamil Nadu", "34": "Puducherry",
  "35": "Andaman and Nicobar Islands", "36": "Telangana", "37": "Andhra Pradesh", "38": "Ladakh",
  "97": "Other Territory",
};

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");

const ADDRESS_LABELS = [
  "Floor No.",
  "Building No./Flat No.",
  "Name Of Premises/Building",
  "Road/Street",
  "Nearby Landmark",
  "Locality/Sub Locality",
  "City/Town/Village",
  "District",
  "State",
  "PIN Code",
];

/** Pulls buyer fields out of the text of a GST REG-06 registration certificate. */
function parseGstText(raw: string): Partial<Party> {
  const t = raw.replace(/\s+/g, " ");

  const gstin = t.match(/\b\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]\b/)?.[0];
  if (!gstin) {
    throw new Error(
      "Could not find a GSTIN in this file. Please upload the GST registration certificate (a text PDF, not a scan)."
    );
  }

  const legal = t.match(/Legal Name\s*(.*?)\s*(?:2\.\s*)?Trade Name/)?.[1]?.trim() ?? "";
  const trade = t.match(/Trade Name, if any\s*(.*?)\s*(?:3\.\s*)?Additional trade names/)?.[1]?.trim() ?? "";
  const name = trade || legal;

  // Restrict to the "Address of Principal Place of Business" section
  const start = t.search(/Address of Principal Place of\s*Business/);
  const end = t.search(/(?:\d+\.\s*)?Date of Liability/); // include the "6." serial number in the cut
  const section = start >= 0 ? t.slice(start, end > start ? end : undefined) : t;

  const addr: Record<string, string> = {};
  ADDRESS_LABELS.forEach((label, i) => {
    const later = ADDRESS_LABELS.slice(i + 1).map((l) => escapeRe(l) + "\\s*:");
    const stop = later.length ? `(?=${later.join("|")}|$)` : "$";
    const m = section.match(new RegExp(escapeRe(label) + "\\s*:\\s*(.*?)\\s*" + stop));
    // drop any trailing serial number (e.g. "363641 6.") that leaked from the next row
    addr[label] = (m?.[1] ?? "").replace(/\s+\d{1,2}\.\s*$/, "").trim();
  });

  const join = (parts: string[]) => parts.filter(Boolean).join(", ");
  const line1 = join([addr["Building No./Flat No."], addr["Name Of Premises/Building"], addr["Floor No."]]);
  const line2 = join([
    addr["Road/Street"],
    addr["Locality/Sub Locality"],
    addr["Nearby Landmark"] ? `Near ${addr["Nearby Landmark"]}` : "",
  ]);
  const city = addr["City/Town/Village"];
  const district = addr["District"] && addr["District"] !== city ? addr["District"] : "";
  const line3 = join([city, district]) + (addr["PIN Code"] ? ` - ${addr["PIN Code"]}` : "");

  const stateCode = gstin.slice(0, 2);

  return {
    name,
    address: [line1, line2, line3].filter(Boolean).join("\n"),
    gstin,
    pan: gstin.slice(2, 12),
    stateCode,
    state: GST_STATE_CODES[stateCode] ?? addr["State"] ?? "",
  };
}

async function parseGstCertificate(file: File): Promise<Partial<Party>> {
  if (file.type && file.type !== "application/pdf") {
    throw new Error("Please upload the GST certificate as a PDF.");
  }
  // Loaded only in the browser, when the button is used
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url
  ).toString();

  const data = new Uint8Array(await file.arrayBuffer());
  const doc = await pdfjs.getDocument({ data }).promise;

  let text = "";
  for (let i = 1; i <= Math.min(doc.numPages, 3); i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    text += " " + content.items.map((it) => (it as { str?: string }).str ?? "").join(" ");
  }
  return parseGstText(text);
}

/* ------------------------------ Small UI parts ----------------------------- */

const baseField =
  "w-full bg-transparent outline-none rounded-none px-0.5 hover:bg-gray-100 focus:bg-gray-100 print:hover:bg-transparent print:focus:bg-transparent placeholder:text-gray-400 print:placeholder:text-transparent";

function TextInput({
  value,
  onChange,
  className = "",
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  className?: string;
  placeholder?: string;
}) {
  return (
    <input
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      className={`${baseField} ${className}`}
    />
  );
}

function NumberInput({
  value,
  onChange,
  className = "",
  step = "any",
}: {
  value: number;
  onChange: (v: number) => void;
  className?: string;
  step?: string;
}) {
  const [text, setText] = useState(String(value));
  useEffect(() => {
    if (parseFloat(text) !== value) setText(value === 0 ? "" : String(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return (
    <input
      type="number"
      step={step}
      min={0}
      value={text}
      onChange={(e) => {
        setText(e.target.value);
        const n = parseFloat(e.target.value);
        onChange(isNaN(n) ? 0 : n);
      }}
      className={`${baseField} text-right [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${className}`}
    />
  );
}

function AreaInput({
  value,
  onChange,
  className = "",
  rows,
}: {
  value: string;
  onChange: (v: string) => void;
  className?: string;
  rows?: number;
}) {
  const r = rows ?? Math.max(1, value.split("\n").length);
  return (
    <textarea
      value={value}
      rows={r}
      onChange={(e) => onChange(e.target.value)}
      className={`${baseField} resize-none block ${className}`}
    />
  );
}

/* ---------------------------------- Page ----------------------------------- */

export default function DiamondInvoicePage() {
  const [inv, setInv] = useState<InvoiceState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [gstMsg, setGstMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // load draft
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        // Restore only per-invoice data. Company-level fields always come from
        // DEFAULT_STATE so edits made in code are never overwritten by an old draft.
        setInv({
          ...DEFAULT_STATE,
          ...JSON.parse(raw),
          seller: DEFAULT_STATE.seller,
          bank: DEFAULT_STATE.bank,
          signatory: DEFAULT_STATE.signatory,
          footerNote: DEFAULT_STATE.footerNote,
          declaration: DEFAULT_STATE.declaration,
          taxRate: DEFAULT_STATE.taxRate,
        });
      }
    } catch {
      /* ignore */
    }
    setHydrated(true);
  }, []);

  // autosave draft
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(inv));
    } catch {
      /* ignore */
    }
  }, [inv, hydrated]);

  const set = <K extends keyof InvoiceState>(key: K, value: InvoiceState[K]) =>
    setInv((p) => ({ ...p, [key]: value }));

  const setSeller = (patch: Partial<Seller>) => setInv((p) => ({ ...p, seller: { ...p.seller, ...patch } }));
  const setBuyer = (patch: Partial<Party>) => setInv((p) => ({ ...p, buyer: { ...p.buyer, ...patch } }));
  const setBank = (patch: Partial<Bank>) => setInv((p) => ({ ...p, bank: { ...p.bank, ...patch } }));

  const updateItem = (id: number, patch: Partial<Item>) =>
    setInv((p) => ({ ...p, items: p.items.map((it) => (it.id === id ? { ...it, ...patch } : it)) }));

  const addItem = () =>
    setInv((p) => ({
      ...p,
      items: [
        ...p.items,
        {
          id: Math.max(0, ...p.items.map((i) => i.id)) + 1,
          description: "Cut & Polished Diamonds",
          hsn: "71023910",
          qty: 0,
          rate: 0,
          per: "cts",
        },
      ],
    }));

  const removeItem = (id: number) =>
    setInv((p) => ({ ...p, items: p.items.length > 1 ? p.items.filter((i) => i.id !== id) : p.items }));

  const reset = () => {
    if (confirm("Clear this invoice and start a new one?")) {
      setInv({ ...DEFAULT_STATE, date: today(), invoiceNo: "", items: [{ ...DEFAULT_STATE.items[0], qty: 0, rate: 0 }] });
    }
  };

  const resetToSample = () => {
    if (confirm("Restore the sample invoice?")) setInv({ ...DEFAULT_STATE, date: "2026-10-26" });
  };

  const handleGstUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow re-uploading the same file
    if (!file) return;
    setGstMsg({ ok: true, text: "Reading certificate..." });
    try {
      const parsed = await parseGstCertificate(file);
      setInv((p) => ({ ...p, buyer: { ...p.buyer, ...parsed } }));
      setGstMsg({ ok: true, text: `Buyer filled: ${parsed.name || parsed.gstin}` });
    } catch (err) {
      setGstMsg({
        ok: false,
        text: err instanceof Error ? err.message : "Could not read the certificate.",
      });
    }
  };

  const saveNow = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(inv));
      setSavedMsg("Saved");
    } catch {
      setSavedMsg("Could not save");
    }
    setTimeout(() => setSavedMsg(""), 1500);
  };

  /* --------------------------------- Maths --------------------------------- */

  const calc = useMemo(() => {
    const lines = inv.items.map((it) => ({ ...it, amount: r2(it.qty * it.rate) }));
    const taxable = r2(lines.reduce((s, l) => s + l.amount, 0));
    const totalQty = r2(lines.reduce((s, l) => s + l.qty, 0));

    // Buyer is blank by default: until a buyer state code is typed, treat as inter-state (IGST)
    const interState = inv.seller.stateCode.trim() !== inv.buyer.stateCode.trim();
    const igst = interState ? r2((taxable * inv.taxRate) / 100) : 0;
    const cgst = !interState ? r2((taxable * (inv.taxRate / 2)) / 100) : 0;
    const sgst = cgst;
    const totalTax = r2(igst + cgst + sgst);

    const subTotal = r2(taxable + totalTax);
    const total = Math.round(subTotal);
    const roundOff = r2(total - subTotal);

    // HSN summary
    const byHsn = new Map<string, number>();
    lines.forEach((l) => byHsn.set(l.hsn, r2((byHsn.get(l.hsn) ?? 0) + l.amount)));
    const hsnRows = Array.from(byHsn.entries()).map(([hsn, value]) => {
      const t = r2((value * inv.taxRate) / 100);
      return {
        hsn,
        value,
        igst: interState ? t : 0,
        cgst: !interState ? r2((value * (inv.taxRate / 2)) / 100) : 0,
        sgst: !interState ? r2((value * (inv.taxRate / 2)) / 100) : 0,
        tax: interState ? t : r2(2 * r2((value * (inv.taxRate / 2)) / 100)),
      };
    });

    return { lines, taxable, totalQty, interState, igst, cgst, sgst, totalTax, subTotal, total, roundOff, hsnRows };
  }, [inv]);

  const stateLine = (p: Party) => `${p.state} , Code : ${p.stateCode}`;

  /* --------------------------------- Render -------------------------------- */

  return (
    <div className="min-h-screen bg-gray-200 py-6 print:bg-white print:py-0">
      {/* Toolbar */}
      <div className="mx-auto mb-4 flex max-w-[900px] flex-wrap items-center justify-between gap-2 px-2 print:hidden">
        <div>
          <h1 className="text-lg font-semibold text-black">Diamond Invoice</h1>
          <p className="text-xs text-gray-600">
            Click any field to edit. Totals, tax and round-off update automatically.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {savedMsg && <span className="text-xs text-gray-600">{savedMsg}</span>}
          {gstMsg && (
            <span className={`max-w-xs text-xs ${gstMsg.ok ? "text-gray-600" : "font-medium text-black underline"}`}>
              {gstMsg.text}
            </span>
          )}
          <label className="cursor-pointer rounded border border-black bg-white px-3 py-1.5 text-sm text-black hover:bg-gray-100">
            Upload GST certificate
            <input type="file" accept="application/pdf,.pdf" onChange={handleGstUpload} className="hidden" />
          </label>
          <button onClick={addItem} className="rounded border border-black bg-white px-3 py-1.5 text-sm text-black hover:bg-gray-100">
            + Add item
          </button>
          <button onClick={saveNow} className="rounded border border-gray-400 bg-white px-3 py-1.5 text-sm text-black hover:bg-gray-100">
            Save draft
          </button>
          <button onClick={reset} className="rounded border border-gray-400 bg-white px-3 py-1.5 text-sm text-black hover:bg-gray-100">
            New
          </button>
          <button onClick={resetToSample} className="rounded border border-gray-400 bg-white px-3 py-1.5 text-sm text-black hover:bg-gray-100">
            Sample
          </button>
          <button onClick={() => window.print()} className="rounded bg-black px-4 py-1.5 text-sm font-medium text-white hover:bg-gray-800">
            Print / PDF
          </button>
        </div>
      </div>

      {/* Settings strip (not printed) */}
      <div className="mx-auto mb-3 flex max-w-[900px] flex-wrap items-center gap-x-6 gap-y-2 rounded border border-gray-300 bg-white px-3 py-2 text-xs text-gray-700 print:hidden">
        <label className="flex items-center gap-2">
          Tax rate (%)
          <input
            type="number"
            step="0.01"
            min={0}
            value={inv.taxRate}
            onChange={(e) => set("taxRate", parseFloat(e.target.value) || 0)}
            className="w-16 rounded border border-gray-300 px-1 py-0.5 text-right text-black"
          />
        </label>
        <label className="flex items-center gap-2">
          Invoice date
          <input
            type="date"
            data-empty={!inv.date ? "true" : undefined}
            value={inv.date}
            onChange={(e) => set("date", e.target.value)}
            className="date-field rounded border border-gray-300 px-1 py-0.5 text-black"
          />
        </label>
        <span>
          Tax applied:{" "}
          <b className="text-black">
            {calc.interState ? "IGST (inter-state)" : "CGST + SGST (intra-state)"}
          </b>{" "}
          <span className="text-gray-500">- decided by seller/buyer state codes</span>
        </span>
      </div>

      {/* Invoice sheet */}
      <div className="mx-auto max-w-[900px] bg-white px-2 pb-4 text-[12px] leading-snug text-black shadow print:max-w-none print:px-0 print:shadow-none">
        <h2 className="py-1 text-center text-[14px] font-bold">INVOICE</h2>

        <div className="border border-black">
          {/* ------------------------------ Header ------------------------------ */}
          <div className="grid grid-cols-[1.05fr_1fr] border-b border-black">
            {/* Left: seller + buyer */}
            <div className="border-r border-black">
              <div className="border-b border-black p-1.5">
                <TextInput value={inv.seller.name} onChange={(v) => setSeller({ name: v })} className="text-[13px] font-bold" />
                <AreaInput value={inv.seller.address} onChange={(v) => setSeller({ address: v })} />
                <div className="flex">
                  <span className="shrink-0">E-Mail :&nbsp;</span>
                  <TextInput value={inv.seller.email} onChange={(v) => setSeller({ email: v })} />
                </div>
                <div className="flex">
                  <span className="shrink-0">GSTIN/UIN:&nbsp;</span>
                  <TextInput value={inv.seller.gstin} onChange={(v) => setSeller({ gstin: v.toUpperCase() })} />
                </div>
                <div className="flex items-center">
                  <span className="shrink-0">State Name :&nbsp;</span>
                  <TextInput value={inv.seller.state} onChange={(v) => setSeller({ state: v })} className="!w-28" />
                  <span className="shrink-0">, Code :&nbsp;</span>
                  <TextInput value={inv.seller.stateCode} onChange={(v) => setSeller({ stateCode: v })} className="!w-10" />
                </div>
                <div className="flex">
                  <span className="shrink-0">Company&apos;s PAN No :&nbsp;</span>
                  <TextInput value={inv.seller.pan} onChange={(v) => setSeller({ pan: v.toUpperCase() })} className="font-bold" />
                </div>
                <div className="flex">
                  <span className="shrink-0">TAN No&nbsp;&nbsp;&nbsp;:&nbsp;</span>
                  <TextInput value={inv.seller.tan} onChange={(v) => setSeller({ tan: v })} />
                </div>
              </div>

              <div className="p-1.5">
                <div className="text-[11px] text-gray-700">Buyer (Bill to)</div>
                <TextInput value={inv.buyer.name} onChange={(v) => setBuyer({ name: v })} className="font-bold" />
                <AreaInput value={inv.buyer.address} onChange={(v) => setBuyer({ address: v })} />
                <div className="flex">
                  <span className="w-20 shrink-0">GSTIN/UIN</span>
                  <span className="shrink-0">:&nbsp;</span>
                  <TextInput value={inv.buyer.gstin} onChange={(v) => setBuyer({ gstin: v.toUpperCase() })} />
                </div>
                <div className="flex">
                  <span className="w-20 shrink-0">PAN/IT No</span>
                  <span className="shrink-0">:&nbsp;</span>
                  <TextInput value={inv.buyer.pan} onChange={(v) => setBuyer({ pan: v.toUpperCase() })} />
                </div>
                <div className="flex items-center">
                  <span className="w-20 shrink-0">State Name</span>
                  <span className="shrink-0">:&nbsp;</span>
                  <TextInput value={inv.buyer.state} onChange={(v) => setBuyer({ state: v })} className="!w-24" />
                  <span className="shrink-0">, Code :&nbsp;</span>
                  <TextInput value={inv.buyer.stateCode} onChange={(v) => setBuyer({ stateCode: v })} className="!w-10" />
                </div>
              </div>
            </div>

            {/* Right: invoice meta */}
            <div className="grid grid-rows-[auto_1fr]">
              <div className="grid grid-cols-[1fr_0.8fr]">
                <div className="border-r border-black p-1.5">
                  <div className="text-[11px] text-gray-700">Invoice No.</div>
                  <TextInput value={inv.invoiceNo} onChange={(v) => set("invoiceNo", v)} className="font-bold" placeholder="e.g. SD/0001/2026-27" />
                </div>
                <div>
                  <div className="border-b border-black p-1.5">
                    <div className="text-[11px] text-gray-700">Dated</div>
                    <div className="px-0.5 font-bold">{formatDate(inv.date)}</div>
                  </div>
                  <div className="p-1.5">
                    <div className="text-[11px] text-gray-700">Mode/Terms of Payment</div>
                    <TextInput value={inv.paymentTerms} onChange={(v) => set("paymentTerms", v)} className="font-bold" />
                  </div>
                </div>
              </div>
              <div className="border-t border-black p-1.5">
                <div className="text-[11px] text-gray-700">Terms of Delivery</div>
                <AreaInput value={inv.deliveryTerms} onChange={(v) => set("deliveryTerms", v)} rows={4} />
              </div>
            </div>
          </div>

          {/* ------------------------------ Items ------------------------------- */}
          <div className="grid grid-cols-[1fr_88px_88px_96px_44px_118px] border-b border-black text-center">
            <div className="p-1.5">Description of Goods</div>
            <div className="border-l border-black p-1.5">HSN/SAC</div>
            <div className="border-l border-black p-1.5">Quantity</div>
            <div className="border-l border-black p-1.5">Rate</div>
            <div className="border-l border-black p-1.5">per</div>
            <div className="border-l border-black p-1.5">Amount</div>
          </div>

          <div className="relative min-h-[360px] border-b border-black">
            {/* vertical rules (full height of the body) */}
            <div className="pointer-events-none absolute inset-0 grid grid-cols-[1fr_88px_88px_96px_44px_118px]">
              <div />
              <div className="border-l border-black" />
              <div className="border-l border-black" />
              <div className="border-l border-black" />
              <div className="border-l border-black" />
              <div className="border-l border-black" />
            </div>

            {/* content laid on top of rules */}
            <div className="relative grid grid-cols-[1fr_88px_88px_96px_44px_118px] content-start">
              {/* item rows */}
              {inv.items.map((it, idx) => {
                const amount = calc.lines[idx].amount;
                return (
                  <React.Fragment key={it.id}>
                    <div className="group relative px-1.5 pt-1.5">
                      <TextInput value={it.description} onChange={(v) => updateItem(it.id, { description: v })} className="font-bold" />
                      {inv.items.length > 1 && (
                        <button
                          onClick={() => removeItem(it.id)}
                          title="Remove item"
                          className="absolute -left-0 top-1 hidden rounded bg-black px-1 text-[10px] leading-4 text-white group-hover:block print:!hidden"
                        >
                          x
                        </button>
                      )}
                    </div>
                    <div className="pointer-events-auto px-1 pt-1.5">
                      <TextInput value={it.hsn} onChange={(v) => updateItem(it.id, { hsn: v })} />
                    </div>
                    <div className="pointer-events-auto flex items-start px-1 pt-1.5 font-bold">
                      <NumberInput value={it.qty} onChange={(v) => updateItem(it.id, { qty: v })} step="0.01" className="font-bold" />
                      <span className="pl-1">{it.per}</span>
                    </div>
                    <div className="pointer-events-auto px-1 pt-1.5">
                      <NumberInput value={it.rate} onChange={(v) => updateItem(it.id, { rate: v })} step="0.01" />
                    </div>
                    <div className="pointer-events-auto px-1 pt-1.5">
                      <TextInput value={it.per} onChange={(v) => updateItem(it.id, { per: v })} className="text-center" />
                    </div>
                    <div className="px-1.5 pt-1.5 text-right font-bold">{fmt(amount)}</div>
                  </React.Fragment>
                );
              })}

              {/* spacer */}
              <div className="col-span-6 h-10" />

              {/* tax lines */}
              {calc.interState ? (
                <TaxLine label={`IGST @ ${inv.taxRate}%`} rate={inv.taxRate} amount={calc.igst} />
              ) : (
                <>
                  <TaxLine label={`CGST @ ${inv.taxRate / 2}%`} rate={inv.taxRate / 2} amount={calc.cgst} />
                  <TaxLine label={`SGST @ ${inv.taxRate / 2}%`} rate={inv.taxRate / 2} amount={calc.sgst} />
                </>
              )}

              {/* Sub total / round off */}
              <div className="col-span-3 px-1.5 text-right font-bold">Sub Total</div>
              <div />
              <div />
              <div className="border-t border-black px-1.5 text-right font-bold">{fmt(calc.subTotal)}</div>

              <div className="col-span-3 px-1.5 text-right font-bold italic">Round Off</div>
              <div />
              <div />
              <div className="px-1.5 text-right font-bold">
                {calc.roundOff < 0 ? "(-)" : ""}
                {fmt(Math.abs(calc.roundOff))}
              </div>
            </div>
          </div>

          {/* Total row */}
          <div className="grid grid-cols-[1fr_88px_88px_96px_44px_118px] border-b border-black">
            <div className="p-1 pr-2 text-right">Total</div>
            <div className="border-l border-black" />
            <div className="border-l border-black p-1 text-center font-bold">{calc.totalQty.toFixed(2)} cts</div>
            <div className="border-l border-black" />
            <div className="border-l border-black" />
            <div className="border-l border-black p-1 text-right text-[14px] font-bold">₹ {fmt(calc.total)}</div>
          </div>

          {/* Amount in words */}
          <div className="border-b border-black p-1.5">
            <div className="flex justify-between text-[11px]">
              <span>Amount Chargeable (in words)</span>
              <span className="italic">E. &amp; O.E</span>
            </div>
            <div className="mt-0.5 text-[13px] font-bold">{amountInWords(calc.total)}</div>
          </div>

          {/* HSN tax summary */}
          <div className="border-b border-black">
            <div
              className={`grid text-center ${
                calc.interState ? "grid-cols-[1fr_110px_150px_110px]" : "grid-cols-[1fr_100px_130px_130px_100px]"
              }`}
            >
              <div className="row-span-2 flex items-center justify-center p-1">HSN/SAC</div>
              <div className="border-l border-black p-0.5">Taxable</div>
              {calc.interState ? (
                <div className="border-l border-black p-0.5">IGST</div>
              ) : (
                <>
                  <div className="border-l border-black p-0.5">CGST</div>
                  <div className="border-l border-black p-0.5">SGST</div>
                </>
              )}
              <div className="border-l border-black p-0.5">Total</div>

              <div className="border-l border-t border-black p-0.5">Value</div>
              {calc.interState ? (
                <div className="grid grid-cols-2 border-l border-t border-black">
                  <div className="p-0.5">Rate</div>
                  <div className="border-l border-black p-0.5">Amount</div>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 border-l border-t border-black">
                    <div className="p-0.5">Rate</div>
                    <div className="border-l border-black p-0.5">Amount</div>
                  </div>
                  <div className="grid grid-cols-2 border-l border-t border-black">
                    <div className="p-0.5">Rate</div>
                    <div className="border-l border-black p-0.5">Amount</div>
                  </div>
                </>
              )}
              <div className="border-l border-t border-black p-0.5">Tax Amount</div>
            </div>

            {calc.hsnRows.map((row) => (
              <div
                key={row.hsn}
                className={`grid border-t border-black ${
                  calc.interState ? "grid-cols-[1fr_110px_150px_110px]" : "grid-cols-[1fr_100px_130px_130px_100px]"
                }`}
              >
                <div className="px-1">{row.hsn}</div>
                <div className="border-l border-black px-1 text-right">{fmt(row.value)}</div>
                {calc.interState ? (
                  <div className="grid grid-cols-2 border-l border-black">
                    <div className="px-1 text-right">{inv.taxRate.toFixed(2)}%</div>
                    <div className="px-1 text-right">{fmt(row.igst)}</div>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 border-l border-black">
                      <div className="px-1 text-right">{(inv.taxRate / 2).toFixed(2)}%</div>
                      <div className="px-1 text-right">{fmt(row.cgst)}</div>
                    </div>
                    <div className="grid grid-cols-2 border-l border-black">
                      <div className="px-1 text-right">{(inv.taxRate / 2).toFixed(2)}%</div>
                      <div className="px-1 text-right">{fmt(row.sgst)}</div>
                    </div>
                  </>
                )}
                <div className="border-l border-black px-1 text-right">{fmt(row.tax)}</div>
              </div>
            ))}

            <div
              className={`grid border-t border-black font-bold ${
                calc.interState ? "grid-cols-[1fr_110px_150px_110px]" : "grid-cols-[1fr_100px_130px_130px_100px]"
              }`}
            >
              <div className="px-1 text-right">Total</div>
              <div className="border-l border-black px-1 text-right">{fmt(calc.taxable)}</div>
              {calc.interState ? (
                <div className="grid grid-cols-2 border-l border-black">
                  <div />
                  <div className="px-1 text-right">{fmt(calc.igst)}</div>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 border-l border-black">
                    <div />
                    <div className="px-1 text-right">{fmt(calc.cgst)}</div>
                  </div>
                  <div className="grid grid-cols-2 border-l border-black">
                    <div />
                    <div className="px-1 text-right">{fmt(calc.sgst)}</div>
                  </div>
                </>
              )}
              <div className="border-l border-black px-1 text-right">{fmt(calc.totalTax)}</div>
            </div>
          </div>

          <div className="border-b border-black p-1.5">
            Tax Amount (in words) : <b className="text-[13px]">{amountInWords(calc.totalTax).replace(/ Only$/, "")} Only</b>
          </div>

          {/* Declaration */}
          <div className="border-b border-black p-1.5">
            <div className="mb-1 inline-block border-b border-black text-[12px]">Customer Declaration</div>
            <textarea
              value={inv.declaration}
              onChange={(e) => set("declaration", e.target.value)}
              rows={Math.max(8, inv.declaration.split("\n").length + 4)}
              className={`${baseField} block resize-none px-2 text-[8.5px] leading-[1.35] text-gray-800`}
            />
          </div>

          {/* Footer */}
          <div className="grid grid-cols-[1fr_1.25fr_1.3fr]">
            <div className="border-r border-black p-1.5">Customer&apos;s Seal and Signature</div>
            <div className="border-r border-black p-1.5">
              <div className="text-[12px]">Company&apos;s Bank Details</div>
              <div className="flex">
                <span className="w-24 shrink-0">Bank Name</span>
                <span>:&nbsp;</span>
                <TextInput value={inv.bank.bankName} onChange={(v) => setBank({ bankName: v })} className="font-bold" />
              </div>
              <div className="flex">
                <span className="w-24 shrink-0">A/c No.</span>
                <span>:&nbsp;</span>
                <TextInput value={inv.bank.accountNo} onChange={(v) => setBank({ accountNo: v })} className="font-bold" />
              </div>
              <div className="flex">
                <span className="w-24 shrink-0">Branch &amp; IFS Code</span>
                <span>:&nbsp;</span>
                <TextInput value={inv.bank.branchIfsc} onChange={(v) => setBank({ branchIfsc: v })} className="font-bold" />
              </div>
            </div>
            <div className="flex min-h-[110px] flex-col justify-between p-1.5">
              <div className="text-right text-[13px] font-bold">FOR {inv.seller.name}</div>
              <div className="text-right font-bold">
                <TextInput value={inv.signatory} onChange={(v) => set("signatory", v)} className="text-right font-bold" />
              </div>
            </div>
          </div>
        </div>

        <div className="pt-2 text-center text-[11px]">
          <TextInput value={inv.footerNote} onChange={(v) => set("footerNote", v)} className="text-center" />
        </div>
      </div>

      <style jsx global>{`
        @media print {
          @page {
            size: A4;
            margin: 8mm;
          }
          body {
            background: #fff !important;
          }
          * {
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
        }
      `}</style>
    </div>
  );
}

/* ------------------------------ Tax line row ------------------------------- */

function TaxLine({ label, rate, amount }: { label: string; rate: number; amount: number }) {
  return (
    <>
      <div className="px-1.5 text-right font-bold italic">{label}</div>
      <div />
      <div />
      <div />
      <div className="px-1 text-right italic">{rate.toFixed(2)} %</div>
      <div className="px-1.5 text-right font-bold">{fmt(amount)}</div>
    </>
  );
}