"use client";

import React, { useEffect, useMemo, useState } from "react";

/* ----------------------------- Types & defaults ---------------------------- */

type Item = {
  id: number;
  category: string;
  hsn: string;
  kt: string;
  pcs: number;
  gross: number;
  net: number;
  metal: number;
  cdiaWt: number;
  diaWt: number;
  diaAmt: number;
  csWt: number;
  csAmt: number;
  labour: number;
  extra: number;
};

type Party = { name: string; address: string; gstin: string; pan: string };

type Seller = Party & {
  bankName: string;
  bankBranch: string;
  bankAcc: string;
  bankIfsc: string;
};

type InvoiceState = {
  seller: Seller;
  buyer: Party;
  invoiceNo: string;
  date: string;
  paymentTerms: string;
  ewayNote: string;
  items: Item[];
  disc: number;
  taxRate: number;
  declaration: string;
};

const today = () => new Date().toISOString().slice(0, 10);

const DEFAULT_STATE: InvoiceState = {
  seller: {
    name: "KAYS DIAMONDS",
    address:
      "11, B.NO 177/ UNIT NO 1111,\nWING G, SDB ROAD, KHAJOD,\nSURAT",
    gstin: "24EEFPG4417A1Z5",
    pan: "EEFPG4417A",
    bankName: "YES BANK",
    bankBranch: "YES BANK, Surat Diamond Bourse Branch",
    bankAcc: "137761900000635",
    bankIfsc: "YESB0001377",
  },
  buyer: { name: "", address: "\n\n", gstin: "", pan: "" },
  invoiceNo: "TAX/26-27/0038",
  date: "2026-10-01",
  paymentTerms: "",
  ewayNote:
    "No E-way bill is required to be generated as the goods covered under this Invoice are exempted as per the Annexure to Rule 138 (14) of the CGST Rule 2017",
  items: [
    {
      id: 1,
      category: "Diamond Studded Gold Jewellery",
      hsn: "71131930",
      kt: "G9K",
      pcs: 1,
      gross: 6.95,
      net: 6.634,
      metal: 37850,
      cdiaWt: 0,
      diaWt: 1.58,
      diaAmt: 63200,
      csWt: 0,
      csAmt: 0,
      labour: 5639,
      extra: 0,
    },
  ],
  disc: 0,
  taxRate: 3,
  declaration: `* The seller hereby guarantees that the diamonds are conflict free, in line with United Nations Resolutions, based on personal knowledge and/or written guarantees from the supplier of the diamonds.
* Interest will be charged @ 18% if the bill is not paid on the due date.
* Goods once sold will not be taken back.
* Subject to Surat jurisdiction only.`,
};

const STORAGE_KEY = "jewelry-invoice-v1";
const LOGO_KEY = "jewelry-invoice-logo";

const blankItem = (id: number): Item => ({
  id,
  category: "Diamond Studded Gold Jewellery",
  hsn: "71131930",
  kt: "",
  pcs: 0,
  gross: 0,
  net: 0,
  metal: 0,
  cdiaWt: 0,
  diaWt: 0,
  diaAmt: 0,
  csWt: 0,
  csAmt: 0,
  labour: 0,
  extra: 0,
});

/* --------------------------------- Helpers --------------------------------- */

const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const fmt = (n: number) =>
  n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtAmt = (n: number) => n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
const fmtW = (n: number, d: number) => n.toFixed(d);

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
/** "One Lakh Nine Thousand Eight Hundred and Ninety only" */
function billInWords(n: number): string {
  const whole = Math.round(n);
  if (whole < 100) return integerToWords(whole) + " only";
  const tail = whole % 100;
  return integerToWords(whole - tail) + (tail ? " and " + twoDigits(tail) : "") + " only";
}

const formatDate = (iso: string) => {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return y && m && d ? `${d}-${m}-${y}` : iso;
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
function parseGstText(raw: string): Party {
  const t = raw.replace(/\s+/g, " ");

  const gstin = t.match(/\b\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]\b/)?.[0];
  if (!gstin) {
    throw new Error(
      "Could not find a GSTIN in this file. Please upload the GST registration certificate (a text PDF, not a scan)."
    );
  }

  const legal = t.match(/Legal Name\s*(.*?)\s*(?:2\.\s*)?Trade Name/)?.[1]?.trim() ?? "";
  const trade = t.match(/Trade Name, if any\s*(.*?)\s*(?:3\.\s*)?Additional trade names/)?.[1]?.trim() ?? "";

  const start = t.search(/Address of Principal Place of\s*Business/);
  const end = t.search(/(?:\d+\.\s*)?Date of Liability/);
  const section = start >= 0 ? t.slice(start, end > start ? end : undefined) : t;

  const addr: Record<string, string> = {};
  ADDRESS_LABELS.forEach((label, i) => {
    const later = ADDRESS_LABELS.slice(i + 1).map((l) => escapeRe(l) + "\\s*:");
    const stop = later.length ? `(?=${later.join("|")}|$)` : "$";
    const m = section.match(new RegExp(escapeRe(label) + "\\s*:\\s*(.*?)\\s*" + stop));
    // drop any trailing serial number that leaked from the next row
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
  const state = (GST_STATE_CODES[gstin.slice(0, 2)] ?? addr["State"] ?? "").toUpperCase();
  const line3 = join([city, district, state]) + (addr["PIN Code"] ? ` - ${addr["PIN Code"]}` : "");

  return {
    name: trade || legal,
    address: [line1, line2, line3].filter(Boolean).join("\n"),
    gstin,
    pan: gstin.slice(2, 12),
  };
}

async function parseGstCertificate(file: File): Promise<Party> {
  if (file.type && file.type !== "application/pdf") {
    throw new Error("Please upload the GST certificate as a PDF.");
  }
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

/* ------------------------------- Items table ------------------------------- */

const COLS =
  "grid-cols-[24px_1fr_56px_38px_32px_50px_50px_62px_46px_46px_62px_46px_50px_54px_48px_70px]";

const HEADERS = [
  "Sr No", "Category", "HSN No", "Metal KT", "No. Pcs", "Gross Wt Gms", "Net Wt Gms",
  "Metal Amnt", "CDIA Wt Cts", "DIA Wt Cts", "DIA Amnt", "CS Wt Cts", "CS Amnt",
  "Labour Amnt", "Extra Amnt", "Taxable Amnt",
];

function ItemRow({
  item,
  index,
  taxable,
  canRemove,
  onChange,
  onRemove,
}: {
  item: Item;
  index: number;
  taxable: number;
  canRemove: boolean;
  onChange: (patch: Partial<Item>) => void;
  onRemove: () => void;
}) {
  const num = (key: keyof Item, step = "0.01") => (
    <div className="px-0.5 pt-1">
      <NumberInput
        value={item[key] as number}
        step={step}
        onChange={(v) => onChange({ [key]: v } as Partial<Item>)}
        className="text-[10.5px]"
      />
    </div>
  );
  return (
    <>
      <div className="pt-1 text-center">{index + 1}</div>
      <div className="group relative px-0.5 pt-1">
        <AreaInput value={item.category} rows={2} onChange={(v) => onChange({ category: v })} className="text-[10.5px] leading-tight" />
        {canRemove && (
          <button
            onClick={onRemove}
            title="Remove item"
            className="absolute -left-1 top-0 hidden rounded bg-black px-1 text-[10px] leading-4 text-white group-hover:block print:!hidden"
          >
            x
          </button>
        )}
      </div>
      <div className="px-0.5 pt-1">
        <TextInput value={item.hsn} onChange={(v) => onChange({ hsn: v })} className="text-[10.5px]" />
      </div>
      <div className="px-0.5 pt-1">
        <TextInput value={item.kt} onChange={(v) => onChange({ kt: v })} className="text-center text-[10.5px]" />
      </div>
      {num("pcs", "1")}
      {num("gross", "0.001")}
      {num("net", "0.001")}
      {num("metal")}
      {num("cdiaWt", "0.0001")}
      {num("diaWt", "0.0001")}
      {num("diaAmt")}
      {num("csWt", "0.0001")}
      {num("csAmt")}
      {num("labour")}
      {num("extra")}
      <div className="px-1 pt-1 text-right">{fmtAmt(taxable)}</div>
    </>
  );
}

/* ---------------------------------- Page ----------------------------------- */

export default function JewelryInvoicePage() {
  const [inv, setInv] = useState<InvoiceState>(DEFAULT_STATE);
  const [logo, setLogo] = useState("");
  const [hydrated, setHydrated] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [gstMsg, setGstMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // load draft
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        // Company-level fields always come from DEFAULT_STATE (edit them in code).
        setInv({
          ...DEFAULT_STATE,
          ...JSON.parse(raw),
          seller: DEFAULT_STATE.seller,
          declaration: DEFAULT_STATE.declaration,
          taxRate: DEFAULT_STATE.taxRate,
        });
      }
      setLogo(localStorage.getItem(LOGO_KEY) ?? "");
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
  const setBuyer = (patch: Partial<Party>) => setInv((p) => ({ ...p, buyer: { ...p.buyer, ...patch } }));

  const updateItem = (id: number, patch: Partial<Item>) =>
    setInv((p) => ({ ...p, items: p.items.map((it) => (it.id === id ? { ...it, ...patch } : it)) }));
  const addItem = () =>
    setInv((p) => ({ ...p, items: [...p.items, blankItem(Math.max(0, ...p.items.map((i) => i.id)) + 1)] }));
  const removeItem = (id: number) =>
    setInv((p) => ({ ...p, items: p.items.length > 1 ? p.items.filter((i) => i.id !== id) : p.items }));

  const reset = () => {
    if (confirm("Clear this invoice and start a new one?")) {
      setInv({ ...DEFAULT_STATE, date: today(), invoiceNo: "", disc: 0, items: [blankItem(1)] });
    }
  };
  const resetToSample = () => {
    if (confirm("Restore the sample invoice?")) setInv({ ...DEFAULT_STATE });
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

  const handleGstUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setGstMsg({ ok: true, text: "Reading certificate..." });
    try {
      const parsed = await parseGstCertificate(file);
      setBuyer(parsed);
      setGstMsg({ ok: true, text: `Buyer filled: ${parsed.name || parsed.gstin}` });
    } catch (err) {
      setGstMsg({ ok: false, text: err instanceof Error ? err.message : "Could not read the certificate." });
    }
  };

  const handleLogo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result);
      setLogo(url);
      try {
        localStorage.setItem(LOGO_KEY, url);
      } catch {
        /* ignore */
      }
    };
    reader.readAsDataURL(file);
  };
  const removeLogo = () => {
    setLogo("");
    try {
      localStorage.removeItem(LOGO_KEY);
    } catch {
      /* ignore */
    }
  };

  /* --------------------------------- Maths --------------------------------- */

  const calc = useMemo(() => {
    const lines = inv.items.map((it) => ({
      ...it,
      taxable: r2(it.metal + it.diaAmt + it.csAmt + it.labour + it.extra),
    }));
    const sum = (k: keyof Item | "taxable") => lines.reduce((s, l) => s + (l[k as keyof typeof l] as number), 0);
    const totals = {
      pcs: sum("pcs"),
      gross: sum("gross"),
      net: sum("net"),
      metal: sum("metal"),
      cdiaWt: sum("cdiaWt"),
      diaWt: sum("diaWt"),
      diaAmt: sum("diaAmt"),
      csWt: sum("csWt"),
      csAmt: sum("csAmt"),
      labour: sum("labour"),
      extra: sum("extra"),
      taxable: r2(sum("taxable")),
    };

    const disc = Math.max(0, inv.disc);
    const scale = totals.taxable > 0 ? Math.max(0, totals.taxable - disc) / totals.taxable : 1;

    // State comes from the first two digits of each GSTIN. A blank buyer is treated as inter-state (IGST).
    const sellerCode = inv.seller.gstin.trim().slice(0, 2);
    const buyerCode = inv.buyer.gstin.trim().slice(0, 2);
    const interState = sellerCode !== buyerCode;

    const byHsn = new Map<string, number>();
    lines.forEach((l) => byHsn.set(l.hsn, (byHsn.get(l.hsn) ?? 0) + l.taxable));
    const hsnRows = Array.from(byHsn.entries()).map(([hsn, v]) => {
      const value = r2(v * scale);
      const igst = interState ? r2((value * inv.taxRate) / 100) : 0;
      const half = !interState ? r2((value * (inv.taxRate / 2)) / 100) : 0;
      return { hsn, value, igst, cgst: half, sgst: half, tax: r2(igst + half + half) };
    });

    const netTaxable = r2(hsnRows.reduce((s, r) => s + r.value, 0));
    const totalTax = r2(hsnRows.reduce((s, r) => s + r.tax, 0));
    const subTotal = r2(netTaxable + totalTax);
    const bill = Math.round(subTotal);
    const rounding = r2(bill - subTotal);

    return { lines, totals, disc, interState, hsnRows, netTaxable, totalTax, bill, rounding };
  }, [inv]);

  /* --------------------------------- Render -------------------------------- */

  const hsnCols = "grid-cols-[1.1fr_1.1fr_0.6fr_0.95fr_0.6fr_0.95fr_0.6fr_0.95fr_0.95fr]";

  return (
    <div className="min-h-screen bg-gray-200 py-6 print:bg-white print:py-0">
      {/* Toolbar */}
      <div className="mx-auto mb-4 flex max-w-[900px] flex-wrap items-center justify-between gap-2 px-2 print:hidden">
        <div>
          <h1 className="text-lg font-semibold text-black">Jewellery Tax Invoice</h1>
          <p className="text-xs text-gray-600">
            Click any field to edit. Taxable amount, tax, round-off and bill amount update automatically.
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
          <b className="text-black">{calc.interState ? "IGST (inter-state)" : "CGST + SGST (intra-state)"}</b>{" "}
          <span className="text-gray-500">- from the first 2 digits of each GSTIN</span>
        </span>
      </div>

      {/* Invoice sheet */}
      <div className="invoice-sheet mx-auto max-w-[900px] bg-white px-2 pb-4 text-[11px] leading-snug text-black shadow print:max-w-none print:px-0 print:shadow-none">
        {/* Title bar */}
        <div className="border border-black bg-gray-100 py-0.5 text-center text-[12px] font-bold tracking-wide">
          TAX INVOICE
        </div>

        {/* Company header */}
        <div className="flex items-start justify-between gap-4 px-2 pb-1 pt-3">
          <div className="min-w-0 flex-1">
            <div className="text-[22px] font-bold leading-tight">{inv.seller.name}</div>
            <div className="mt-1 whitespace-pre-line text-[13px] leading-snug">{inv.seller.address}</div>
            <div className="mt-3 text-[14px] font-bold">GST No : {inv.seller.gstin}</div>
          </div>
          <div className="relative flex h-20 w-44 shrink-0 items-center justify-center">
            {logo ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={logo} alt="Company logo" className="max-h-20 max-w-full object-contain" />
                <button
                  onClick={removeLogo}
                  title="Remove logo"
                  className="absolute right-0 top-0 rounded bg-black px-1 text-[10px] leading-4 text-white print:hidden"
                >
                  x
                </button>
              </>
            ) : (
              <label className="flex h-full w-full cursor-pointer items-center justify-center rounded border border-dashed border-gray-400 text-[11px] text-gray-500 hover:bg-gray-100 print:hidden">
                + Add logo
                <input type="file" accept="image/*" onChange={handleLogo} className="hidden" />
              </label>
            )}
          </div>
        </div>

        <div className="border border-black">
          {/* Buyer + invoice meta */}
          <div className="grid grid-cols-[1.15fr_1fr] border-b border-black">
            {/* Buyer */}
            <div className="border-r border-black">
              <div className="border-b border-transparent px-1.5 pt-0.5 text-[13px]">BUYER :</div>
              <div className="px-1.5 pb-1.5">
                <TextInput
                  value={inv.buyer.name}
                  onChange={(v) => setBuyer({ name: v })}
                  className="text-[15px] font-bold"
                  placeholder="Buyer name"
                />
                <AreaInput
                  value={inv.buyer.address}
                  onChange={(v) => setBuyer({ address: v })}
                  rows={Math.max(3, inv.buyer.address.split("\n").length)}
                  className="text-[11px]"
                />
                <div className="flex">
                  <span className="shrink-0">GST :&nbsp;</span>
                  <TextInput value={inv.buyer.gstin} onChange={(v) => setBuyer({ gstin: v.toUpperCase() })} />
                </div>
                <div className="flex">
                  <span className="shrink-0">PAN :&nbsp;</span>
                  <TextInput value={inv.buyer.pan} onChange={(v) => setBuyer({ pan: v.toUpperCase() })} />
                </div>
              </div>
            </div>

            {/* Meta */}
            <div>
              <div className="grid grid-cols-[1.25fr_1fr] border-b border-black text-center">
                <div className="border-r border-black">
                  <div className="text-[13px]">Invoice No</div>
                </div>
                <div className="text-[13px]">Invoice Date</div>
              </div>
              <div className="grid grid-cols-[1.25fr_1fr] border-b border-black text-center">
                <div className="border-r border-black">
                  <TextInput
                    value={inv.invoiceNo}
                    onChange={(v) => set("invoiceNo", v)}
                    className="text-center text-[15px]"
                    placeholder="Invoice no."
                  />
                </div>
                <div className="px-1 text-[15px]">{formatDate(inv.date)}</div>
              </div>
              <div className="space-y-0.5 px-1.5 py-1 text-[13px]">
                <div className="flex">
                  <span className="w-28 shrink-0">Company PAN</span>
                  <span>:&nbsp;</span>
                  <span>{inv.seller.pan}</span>
                </div>
                <div className="flex">
                  <span className="w-28 shrink-0">Payment Terms</span>
                  <span>:&nbsp;</span>
                  <TextInput value={inv.paymentTerms} onChange={(v) => set("paymentTerms", v)} />
                </div>
                <div className="pt-0.5 text-center font-bold">
                  <span className="border-b border-dotted border-black">Bank Details</span>
                </div>
                <div className="flex">
                  <span className="w-28 shrink-0">Bank Name</span>
                  <span>:&nbsp;{inv.seller.bankName}</span>
                </div>
                <div className="flex">
                  <span className="w-28 shrink-0">Bank Branch</span>
                  <span>:&nbsp;{inv.seller.bankBranch}</span>
                </div>
                <div className="flex">
                  <span className="w-28 shrink-0">Bank A/C No</span>
                  <span>:&nbsp;{inv.seller.bankAcc}</span>
                </div>
                <div className="flex">
                  <span className="w-28 shrink-0">Bank IFSC No</span>
                  <span>:&nbsp;{inv.seller.bankIfsc}</span>
                </div>
              </div>
            </div>
          </div>

          {/* E-way bill */}
          <div className="grid grid-cols-[110px_1fr] border-b border-black">
            <div className="flex items-center justify-center border-r border-black p-1 text-[12px]">E-Way Bill No :</div>
            <AreaInput value={inv.ewayNote} onChange={(v) => set("ewayNote", v)} rows={2} className="p-1 text-[8.5px] leading-tight" />
          </div>

          {/* Items header */}
          <div className={`grid ${COLS} border-b border-black bg-gray-100 text-center text-[9px] font-bold uppercase leading-tight`}>
            {HEADERS.map((h, i) => (
              <div key={h} className={`flex items-center justify-center px-0.5 py-1 ${i ? "border-l border-black" : ""}`}>
                {h}
              </div>
            ))}
          </div>

          {/* Items body */}
          <div className="relative min-h-[380px] border-b border-black">
            <div className={`pointer-events-none absolute inset-0 grid ${COLS}`}>
              {HEADERS.map((h, i) => (
                <div key={h} className={i ? "border-l border-black" : ""} />
              ))}
            </div>
            <div className={`relative grid ${COLS} content-start`}>
              {calc.lines.map((l, idx) => (
                <ItemRow
                  key={l.id}
                  item={inv.items[idx]}
                  index={idx}
                  taxable={l.taxable}
                  canRemove={inv.items.length > 1}
                  onChange={(patch) => updateItem(l.id, patch)}
                  onRemove={() => removeItem(l.id)}
                />
              ))}
            </div>
          </div>

          {/* Grand total */}
          <div className={`grid ${COLS} border-b border-black text-[10.5px] font-bold`}>
            <div className="col-span-4 px-2 py-0.5 text-right text-[11.5px]">Grand Total :</div>
            <div className="border-l border-black px-0.5 py-0.5 text-right">{calc.totals.pcs}</div>
            <div className="border-l border-black px-0.5 py-0.5 text-right">{fmtW(calc.totals.gross, 3)}</div>
            <div className="border-l border-black px-0.5 py-0.5 text-right">{fmtW(calc.totals.net, 3)}</div>
            <div className="border-l border-black px-0.5 py-0.5 text-right">{fmtAmt(calc.totals.metal)}</div>
            <div className="border-l border-black px-0.5 py-0.5 text-right">{fmtW(calc.totals.cdiaWt, 4)}</div>
            <div className="border-l border-black px-0.5 py-0.5 text-right">{fmtW(calc.totals.diaWt, 4)}</div>
            <div className="border-l border-black px-0.5 py-0.5 text-right">{fmtAmt(calc.totals.diaAmt)}</div>
            <div className="border-l border-black px-0.5 py-0.5 text-right">{fmtW(calc.totals.csWt, 4)}</div>
            <div className="border-l border-black px-0.5 py-0.5 text-right">{fmtAmt(calc.totals.csAmt)}</div>
            <div className="border-l border-black px-0.5 py-0.5 text-right">{fmtAmt(calc.totals.labour)}</div>
            <div className="border-l border-black px-0.5 py-0.5 text-right">{fmtAmt(calc.totals.extra)}</div>
            <div className="border-l border-black px-1 py-0.5 text-right">{fmtAmt(calc.totals.taxable)}</div>
          </div>

          {/* Tax summary */}
          <div className="grid grid-cols-[1fr_210px] border-b border-black">
            <div className="border-r border-black">
              <div className={`grid ${hsnCols} h-6 items-center border-b border-black text-center font-bold`}>
                <div className="px-1">Disc (Rs.)</div>
                <div className="border-l border-black px-1 font-normal">
                  <NumberInput value={inv.disc} onChange={(v) => set("disc", v)} step="0.01" className="text-[11px]" />
                </div>
                <div className="col-span-2 border-l border-black">CGST</div>
                <div className="col-span-2 border-l border-black">SGST</div>
                <div className="col-span-2 border-l border-black">IGST</div>
                <div className="border-l border-black">Tax</div>
              </div>
              <div className={`grid ${hsnCols} h-6 items-center text-center font-bold ${calc.hsnRows.length ? "border-b border-black" : ""}`}>
                <div>HSN/SAC</div>
                <div className="border-l border-black">Taxable Value</div>
                <div className="border-l border-black">Rate</div>
                <div className="border-l border-black">Value</div>
                <div className="border-l border-black">Rate</div>
                <div className="border-l border-black">Value</div>
                <div className="border-l border-black">Rate</div>
                <div className="border-l border-black">Value</div>
                <div className="border-l border-black">Value</div>
              </div>
              {calc.hsnRows.map((row, i) => (
                <div
                  key={row.hsn}
                  className={`grid ${hsnCols} h-6 items-center ${i < calc.hsnRows.length - 1 ? "border-b border-black" : ""}`}
                >
                  <div className="px-1 text-center">{row.hsn}</div>
                  <div className="border-l border-black px-1 text-right">{fmt(row.value)}</div>
                  <div className="border-l border-black px-1 text-right">{!calc.interState ? `${(inv.taxRate / 2).toFixed(2)}%` : ""}</div>
                  <div className="border-l border-black px-1 text-right">{!calc.interState ? fmt(row.cgst) : ""}</div>
                  <div className="border-l border-black px-1 text-right">{!calc.interState ? `${(inv.taxRate / 2).toFixed(2)}%` : ""}</div>
                  <div className="border-l border-black px-1 text-right">{!calc.interState ? fmt(row.sgst) : ""}</div>
                  <div className="border-l border-black px-1 text-right">{calc.interState ? `${inv.taxRate.toFixed(2)}%` : ""}</div>
                  <div className="border-l border-black px-1 text-right">{calc.interState ? fmt(row.igst) : ""}</div>
                  <div className="border-l border-black px-1 text-right">{fmt(row.tax)}</div>
                </div>
              ))}
            </div>

            <div className="text-[11.5px]">
              <div className="flex h-6 items-center justify-between border-b border-black px-2 font-bold">
                <span>Total Tax :</span>
                <span className="font-normal">{fmt(calc.totalTax)}</span>
              </div>
              <div className="flex h-6 items-center justify-between border-b border-black px-2 font-bold">
                <span>Rounding :</span>
                <span className="font-normal">{fmt(calc.rounding)}</span>
              </div>
              <div className="flex h-6 items-center justify-between bg-gray-100 px-2 font-bold">
                <span>Bill Amount :</span>
                <span>{fmtAmt(calc.bill)}</span>
              </div>
            </div>
          </div>

          {/* Amount in words */}
          <div className="border-b border-black px-1.5 py-1 text-[12px]">
            <b>Bill Amount in Word :</b> {billInWords(calc.bill)}
          </div>

          {/* Declaration + signatures */}
          <div className="grid grid-cols-[1.6fr_1fr_1fr]">
            <div className="border-r border-black p-1.5">
              <div className="font-bold">DECLARATION :</div>
              <AreaInput
                value={inv.declaration}
                onChange={(v) => set("declaration", v)}
                rows={Math.max(6, inv.declaration.split("\n").length + 2)}
                className="text-[10.5px] leading-snug"
              />
            </div>
            <div className="flex min-h-[130px] flex-col justify-between border-r border-black p-1.5 text-center font-bold">
              <div>{inv.buyer.name}</div>
              <div>Receiving Signatory</div>
            </div>
            <div className="flex min-h-[130px] flex-col justify-between p-1.5 text-center font-bold">
              <div>FOR, {inv.seller.name}</div>
              <div>Authorised Signatory</div>
            </div>
          </div>
        </div>
      </div>

      <style jsx global>{`
        @media print {
          @page {
            size: A4;
            margin: 6mm;
          }
          body {
            background: #fff !important;
          }
          .invoice-sheet {
            zoom: 0.85;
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