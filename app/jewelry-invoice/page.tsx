"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";

/* ----------------------------- Types & helpers ----------------------------- */

type Item = {
  id: string;
  image: string; // data URL
  code: string;
  qty: string;
  gWt: string;
  nWt: string;
  kt: string;
  metalRate: string;
  makingRate: string;
  makingAmtOverride: string; // empty = auto (making rate x net weight)
  fineOverride: string; // empty = auto (net weight x purity)
  shape: string;
  size: string;
  pcs: string;
  dWt: string;
  dRate: string;
};

type Charge = { id: string; description: string; amount: string };

type Company = {
  name: string;
  address: string;
  contact: string;
  gstin: string;
  website: string;
  logo: string;
};

type InvoiceState = {
  company: Company;
  clientName: string;
  phone: string;
  address: string;
  email: string;
  invNo: string;
  date: string;
  dueDate: string;
  items: Item[];
  charges: Charge[];
  declaration: string;
};

/** Fine-gold purity per karat. Fine = net weight x purity. Edit to suit your trade. */
const PURITY: Record<string, number> = {
  "24K": 1,
  "22K": 0.92,
  "18K": 0.76,
  "14K": 0.595,
  "10K": 0.417,
  "9K": 0.375,
};

const uid = () => Math.random().toString(36).slice(2, 10);
const num = (v: string) => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
};
const money = (n: number) =>
  n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fixed = (n: number, d = 3) => n.toFixed(d);

const blankItem = (): Item => ({
  id: uid(),
  image: "",
  code: "",
  qty: "1",
  gWt: "",
  nWt: "",
  kt: "14K",
  metalRate: "",
  makingRate: "",
  makingAmtOverride: "",
  fineOverride: "",
  shape: "ROUND",
  size: "",
  pcs: "",
  dWt: "",
  dRate: "",
});

const DEFAULT_COMPANY: Company = {
  name: "KAYS DIAMONDS",
  address: "G-1111, Surat Diamond Bourse, Surat, Gujarat, 395007",
  contact: "+91 823 7682001",
  gstin: "24EEFPG4417A1Z5",
  website: "www.kaysdiamonds.com",
  logo: "",
};

const initialState = (): InvoiceState => ({
  company: DEFAULT_COMPANY,
  clientName: "",
  phone: "",
  address: "",
  email: "",
  invNo: "26_27_0001",
  date: "",
  dueDate: "",
  items: [blankItem()],
  charges: [],
  declaration: "",
});

/** Indian-system amount in words, e.g. "Four Thousand One Hundred Seventy Seven Rupees Only" */
function amountInWords(amount: number): string {
  const ones = [
    "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
    "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen",
    "Eighteen", "Nineteen",
  ];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  const two = (n: number) => (n < 20 ? ones[n] : `${tens[Math.floor(n / 10)]}${n % 10 ? " " + ones[n % 10] : ""}`);
  const three = (n: number) =>
    `${n >= 100 ? ones[Math.floor(n / 100)] + " Hundred" + (n % 100 ? " " : "") : ""}${n % 100 ? two(n % 100) : ""}`;

  const toWords = (n: number): string => {
    if (n === 0) return "Zero";
    const parts: string[] = [];
    const crore = Math.floor(n / 10000000);
    const lakh = Math.floor((n % 10000000) / 100000);
    const thousand = Math.floor((n % 100000) / 1000);
    const rest = n % 1000;
    if (crore) parts.push(`${three(crore)} Crore`);
    if (lakh) parts.push(`${two(lakh)} Lakh`);
    if (thousand) parts.push(`${two(thousand)} Thousand`);
    if (rest) parts.push(three(rest));
    return parts.join(" ");
  };

  const total = Math.round(Math.abs(amount) * 100);
  const rupees = Math.floor(total / 100);
  const paise = total % 100;
  let out = `${toWords(rupees)} Rupees`;
  if (paise) out += ` and ${two(paise)} Paise`;
  return `${out} Only`;
}

/* ------------------------------ Small UI parts ----------------------------- */

const cellInput =
  "w-full bg-transparent px-1 py-1 text-xs outline-none focus:bg-neutral-100 focus:ring-1 focus:ring-neutral-400 print:p-0 print:ring-0";

function Field({
  value,
  onChange,
  className = "",
  placeholder,
  type = "text",
  align = "left",
}: {
  value: string;
  onChange: (v: string) => void;
  className?: string;
  placeholder?: string;
  type?: string;
  align?: "left" | "right" | "center";
}) {
  return (
    <input
      type={type}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      data-empty={type === "date" && !value ? "true" : undefined}
      className={`${cellInput} ${type === "date" ? "date-field" : ""} ${
        align === "right" ? "text-right" : align === "center" ? "text-center" : ""
      } ${className}`}
    />
  );
}

function NumField(props: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return <Field {...props} type="number" align="right" />;
}

function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

function DesignCell({ image, onChange }: { image: string; onChange: (v: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="flex items-center justify-center">
      <input
        ref={ref}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (f) onChange(await readFile(f));
          e.target.value = "";
        }}
      />
      {image ? (
        <div className="relative group">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} alt="design" className="h-14 w-14 object-contain" />
          <button
            type="button"
            onClick={() => onChange("")}
            className="no-print absolute -right-1 -top-1 hidden h-4 w-4 rounded-full bg-black text-[10px] leading-4 text-white group-hover:block"
            title="Remove image"
          >
            ×
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => ref.current?.click()}
          className="no-print h-14 w-14 border border-dashed border-neutral-400 text-[10px] text-neutral-500 hover:bg-neutral-100"
        >
          + Image
        </button>
      )}
    </div>
  );
}

/* --------------------------------- Page ----------------------------------- */

export default function JewelryInvoicePage() {
  const [s, setS] = useState<InvoiceState>(initialState);
  const [hydrated, setHydrated] = useState(false);
  const logoRef = useRef<HTMLInputElement>(null);

  // Load draft from localStorage (client only)
  useEffect(() => {
    try {
      const raw = localStorage.getItem("jewelry-invoice-draft");
      if (raw) {
        setS(JSON.parse(raw));
      } else {
        setS((p) => ({ ...p, date: new Date().toISOString().slice(0, 10) }));
      }
    } catch {
      /* ignore */
    }
    setHydrated(true);
  }, []);

  // Auto-save draft
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem("jewelry-invoice-draft", JSON.stringify(s));
    } catch {
      /* storage full (big images) – ignore */
    }
  }, [s, hydrated]);

  const patch = (p: Partial<InvoiceState>) => setS((prev) => ({ ...prev, ...p }));
  const patchCompany = (p: Partial<Company>) =>
    setS((prev) => ({ ...prev, company: { ...prev.company, ...p } }));
  const patchItem = (id: string, p: Partial<Item>) =>
    setS((prev) => ({
      ...prev,
      items: prev.items.map((i) => (i.id === id ? { ...i, ...p } : i)),
    }));
  const patchCharge = (id: string, p: Partial<Charge>) =>
    setS((prev) => ({
      ...prev,
      charges: prev.charges.map((c) => (c.id === id ? { ...c, ...p } : c)),
    }));

  /* ---- calculations ---- */
  const rows = useMemo(
    () =>
      s.items.map((i) => {
        const purity = PURITY[i.kt] ?? 0;
        const fineAuto = num(i.nWt) * purity;
        const fine = i.fineOverride !== "" && i.fineOverride != null ? num(i.fineOverride) : fineAuto;
        const metalAmt = fine * num(i.metalRate);
        const makingAuto = num(i.makingRate) * num(i.nWt);
        const makingAmt = i.makingAmtOverride !== "" ? num(i.makingAmtOverride) : makingAuto;
        const dAmt = num(i.dWt) * num(i.dRate);
        return { fine, fineAuto, metalAmt, makingAuto, makingAmt, dAmt, total: metalAmt + makingAmt + dAmt };
      }),
    [s.items]
  );

  const totals = useMemo(() => {
    const fine = rows.reduce((a, r) => a + r.fine, 0);
    const dWt = s.items.reduce((a, i) => a + num(i.dWt), 0);
    const sub = rows.reduce((a, r) => a + r.total, 0);
    const charges = s.charges.reduce((a, c) => a + num(c.amount), 0);
    return { fine, dWt, sub, charges, final: sub + charges };
  }, [rows, s.items, s.charges]);

  const reset = () => {
    if (!confirm("Clear this invoice and start a new one?")) return;
    const next = initialState();
    next.company = s.company;
    next.date = new Date().toISOString().slice(0, 10);
    setS(next);
  };

  /* ---- styling tokens ---- */
  const th = "border border-neutral-400 bg-neutral-800 px-1 py-1.5 text-center text-[11px] font-semibold text-white";
  const th2 = "border border-neutral-400 bg-neutral-200 px-1 py-1 text-center text-[10px] font-semibold text-neutral-800";
  const td = "border-x border-neutral-300 align-top";

  return (
    <div className="min-h-screen bg-neutral-100 py-6 print:bg-white print:py-0">
      <style>{`
        @media print {
          @page { size: A4 landscape; margin: 8mm; }
          .no-print { display: none !important; }
          input::-webkit-outer-spin-button, input::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
          input[type=number] { -moz-appearance: textfield; }
          input[type=date]::-webkit-calendar-picker-indicator { display: none !important; -webkit-appearance: none; }
          * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
        input[type=number]::-webkit-outer-spin-button,
        input[type=number]::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
        input[type=number] { -moz-appearance: textfield; }
        input[type=date]::-webkit-calendar-picker-indicator { cursor: pointer; }
      `}</style>

      {/* Toolbar */}
      <div className="no-print mx-auto mb-4 flex max-w-[1400px] items-center justify-between px-4">
        <h1 className="text-lg font-semibold text-neutral-900">Jewelry Invoice</h1>
        <div className="flex gap-2">
          <button
            onClick={() => patch({ items: [...s.items, blankItem()] })}
            className="rounded border border-neutral-800 bg-white px-3 py-1.5 text-sm font-medium text-neutral-900 hover:bg-neutral-100"
          >
            + Add Item
          </button>
          <button
            onClick={reset}
            className="rounded border border-neutral-400 bg-white px-3 py-1.5 text-sm text-neutral-700 hover:bg-neutral-100"
          >
            New Invoice
          </button>
          <button
            onClick={() => window.print()}
            className="rounded bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-black"
          >
            Print / Save PDF
          </button>
        </div>
      </div>

      {/* Invoice sheet */}
      <div className="mx-auto max-w-[1400px] overflow-x-auto px-4 print:max-w-none print:overflow-visible print:px-0">
        <div className="min-w-[1180px] border-2 border-black bg-white text-black">
          {/* ---------- Header ---------- */}
          <div className="grid grid-cols-[370px_1fr] border-b border-black">
            <div className="flex items-center justify-center border-r border-black p-3">
              <input
                ref={logoRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) patchCompany({ logo: await readFile(f) });
                  e.target.value = "";
                }}
              />
              {s.company.logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={s.company.logo}
                  alt="logo"
                  onClick={() => logoRef.current?.click()}
                  className="max-h-28 max-w-[250px] cursor-pointer object-contain"
                  title="Click to change logo"
                />
              ) : (
                <button
                  onClick={() => logoRef.current?.click()}
                  className="flex h-28 w-48 flex-col items-center justify-center gap-1 text-neutral-800 hover:bg-neutral-100"
                  title="Click to upload logo"
                >
                  <svg viewBox="0 0 100 90" className="h-16 w-20" fill="currentColor">
                    <polygon points="20,0 80,0 100,30 50,90 0,30" />
                  </svg>
                  <span className="no-print text-[10px] text-neutral-500">Upload logo</span>
                </button>
              )}
            </div>
            <div className="p-1">
              <Field
                value={s.company.name}
                onChange={(v) => patchCompany({ name: v })}
                className="!text-3xl font-extrabold tracking-wide"
              />
              <Field value={s.company.address} onChange={(v) => patchCompany({ address: v })} className="!text-[15px]" />
              <div className="flex items-center">
                <span className="pl-1 text-[15px]">Contact:</span>
                <Field value={s.company.contact} onChange={(v) => patchCompany({ contact: v })} className="!text-[15px]" />
              </div>
              <div className="flex items-center">
                <span className="pl-1 text-[15px]">GSTIN:</span>
                <Field value={s.company.gstin} onChange={(v) => patchCompany({ gstin: v })} className="!text-[15px]" />
              </div>
              <div className="flex items-center">
                <span className="pl-1 text-[15px]">website:</span>
                <Field value={s.company.website} onChange={(v) => patchCompany({ website: v })} className="!text-[15px] underline" />
              </div>
            </div>
          </div>

          {/* ---------- INVOICE bar ---------- */}
          <div className="border-b border-black bg-neutral-300 py-0.5 text-center text-[17px] font-bold">INVOICE</div>

          {/* ---------- Client / Invoice details ---------- */}
          <div className="grid grid-cols-2 border-b border-black">
            <div className="border-r border-black">
              <div className="border-b border-black py-0.5 text-center text-sm font-bold">Client Details</div>
              {(
                [
                  ["Client Name:", "clientName"],
                  ["Phone:", "phone"],
                  ["Address:", "address"],
                  ["Email id:", "email"],
                ] as const
              ).map(([label, key]) => (
                <div key={key} className="flex items-center px-1">
                  <span className="w-28 shrink-0 text-sm font-bold">{label}</span>
                  <Field value={s[key]} onChange={(v) => patch({ [key]: v } as Partial<InvoiceState>)} className="!text-sm font-bold" />
                </div>
              ))}
            </div>
            <div>
              <div className="border-b border-black py-0.5 text-center text-sm font-bold">Invoice Details</div>
              <div className="flex items-center px-1">
                <span className="w-24 shrink-0 text-sm font-bold">Inv No.:</span>
                <Field value={s.invNo} onChange={(v) => patch({ invNo: v })} className="!text-sm font-bold" />
              </div>
              <div className="flex items-center px-1">
                <span className="w-24 shrink-0 text-sm font-bold">Date:</span>
                <Field type="date" value={s.date} onChange={(v) => patch({ date: v })} className="!text-sm font-bold" />
              </div>
              <div className="flex items-center px-1">
                <span className="w-24 shrink-0 text-sm font-bold">Due Date:</span>
                <Field type="date" value={s.dueDate} onChange={(v) => patch({ dueDate: v })} className="!text-sm font-bold" />
              </div>
              <div className="h-[26px]" />
            </div>
          </div>

          {/* ---------- PARTICULARS ---------- */}
          <div className="border-b border-black bg-neutral-300 py-0.5 text-center text-sm font-bold">PARTICULARS</div>

          <table className="w-full table-fixed border-collapse text-xs">
            <colgroup>
              <col style={{ width: 28 }} />
              <col style={{ width: 84 }} />
              <col style={{ width: 150 }} />
              <col style={{ width: 40 }} />
              {/* metal */}
              <col style={{ width: 62 }} />
              <col style={{ width: 62 }} />
              <col style={{ width: 62 }} />
              <col style={{ width: 62 }} />
              <col style={{ width: 62 }} />
              <col style={{ width: 74 }} />
              {/* making */}
              <col style={{ width: 66 }} />
              <col style={{ width: 78 }} />
              {/* diamond */}
              <col style={{ width: 72 }} />
              <col style={{ width: 56 }} />
              <col style={{ width: 46 }} />
              <col style={{ width: 62 }} />
              <col style={{ width: 62 }} />
              <col style={{ width: 74 }} />
              {/* total */}
              <col style={{ width: 92 }} />
              <col className="no-print" style={{ width: 28 }} />
            </colgroup>
            <thead>
              <tr>
                <th rowSpan={2} className={th}>#</th>
                <th rowSpan={2} className={th}>Design</th>
                <th rowSpan={2} className={th}>Item</th>
                <th rowSpan={2} className={th}>Qty</th>
                <th colSpan={6} className={th}>Metal</th>
                <th colSpan={2} className={th}>Making</th>
                <th colSpan={6} className={th}>Diamond / Stone</th>
                <th rowSpan={2} className={th}>Amt (₹)</th>
                <th rowSpan={2} className="no-print border border-neutral-400 bg-neutral-800" />
              </tr>
              <tr>
                {["G. Wt (g)", "N. Wt (g)", "KT", "Fine", "Rate/g (₹)", "Amt"].map((h) => (
                  <th key={h} className={th2}>{h}</th>
                ))}
                {["Rate", "Amt (₹)"].map((h) => (
                  <th key={h} className={th2}>{h}</th>
                ))}
                {["Shape", "Size", "Pcs", "Wt (ct)", "Rate", "Amt"].map((h) => (
                  <th key={h} className={th2}>{h}</th>
                ))}
              </tr>
            </thead>

            <tbody>
              {s.items.map((it, idx) => {
                const r = rows[idx];
                return (
                  <tr key={it.id} className="h-[78px]">
                    <td className={`${td} pt-1 text-center`}>{idx + 1}</td>
                    <td className={`${td} p-1`}>
                      <DesignCell image={it.image} onChange={(v) => patchItem(it.id, { image: v })} />
                    </td>
                    <td className={`${td} font-semibold`}>
                      <Field value={it.code} placeholder="Item code" onChange={(v) => patchItem(it.id, { code: v })} className="font-semibold" />
                    </td>
                    <td className={td}><NumField value={it.qty} onChange={(v) => patchItem(it.id, { qty: v })} /></td>

                    <td className={td}><NumField value={it.gWt} onChange={(v) => patchItem(it.id, { gWt: v })} /></td>
                    <td className={td}><NumField value={it.nWt} onChange={(v) => patchItem(it.id, { nWt: v })} /></td>
                    <td className={td}>
                      <select
                        value={it.kt}
                        onChange={(e) => patchItem(it.id, { kt: e.target.value })}
                        className="w-full bg-transparent px-1 py-1 text-right text-xs outline-none focus:bg-neutral-100 print:appearance-none print:p-0"
                      >
                        {Object.keys(PURITY).map((k) => (
                          <option key={k}>{k}</option>
                        ))}
                      </select>
                    </td>
                    <td className={td}>
                      <NumField
                        value={
                          it.fineOverride !== "" && it.fineOverride != null
                            ? it.fineOverride
                            : r.fineAuto
                            ? fixed(r.fineAuto)
                            : ""
                        }
                        onChange={(v) => patchItem(it.id, { fineOverride: v })}
                      />
                    </td>
                    <td className={td}><NumField value={it.metalRate} onChange={(v) => patchItem(it.id, { metalRate: v })} /></td>
                    <td className={`${td} px-1 py-1 text-right`}>{r.metalAmt ? money(r.metalAmt) : ""}</td>

                    <td className={td}><NumField value={it.makingRate} onChange={(v) => patchItem(it.id, { makingRate: v })} /></td>
                    <td className={td}>
                      <NumField
                        value={it.makingAmtOverride !== "" ? it.makingAmtOverride : r.makingAuto ? String(+r.makingAuto.toFixed(2)) : ""}
                        onChange={(v) => patchItem(it.id, { makingAmtOverride: v })}
                      />
                    </td>

                    <td className={td}><Field value={it.shape} onChange={(v) => patchItem(it.id, { shape: v.toUpperCase() })} /></td>
                    <td className={td}><Field value={it.size} placeholder="-" align="center" onChange={(v) => patchItem(it.id, { size: v })} /></td>
                    <td className={td}><NumField value={it.pcs} onChange={(v) => patchItem(it.id, { pcs: v })} /></td>
                    <td className={td}><NumField value={it.dWt} onChange={(v) => patchItem(it.id, { dWt: v })} /></td>
                    <td className={td}><NumField value={it.dRate} onChange={(v) => patchItem(it.id, { dRate: v })} /></td>
                    <td className={`${td} px-1 py-1 text-right`}>{r.dAmt ? money(r.dAmt) : ""}</td>

                    <td className={`${td} bg-neutral-50 px-1 py-1 text-right font-bold`}>{r.total ? `₹${money(r.total)}` : ""}</td>
                    <td className="no-print border-l border-neutral-300 text-center align-top">
                      <button
                        title="Remove item"
                        onClick={() =>
                          patch({ items: s.items.length > 1 ? s.items.filter((x) => x.id !== it.id) : [blankItem()] })
                        }
                        className="px-1 pt-1 text-neutral-400 hover:text-black"
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                );
              })}
              {/* filler so the sheet keeps its look with few items */}
              {s.items.length < 3 && (
                <tr style={{ height: (3 - s.items.length) * 70 }}>
                  {Array.from({ length: 19 }).map((_, i) => (
                    <td key={i} className={td} />
                  ))}
                  <td className="no-print" />
                </tr>
              )}
            </tbody>

            <tfoot>
              <tr className="border-y border-neutral-400 bg-neutral-200 text-xs font-bold">
                <td colSpan={7} className="px-1 py-1" />
                <td className="px-1 py-1 text-right">{totals.fine ? fixed(totals.fine) : ""}</td>
                <td colSpan={7} />
                <td className="px-1 py-1 text-right">{totals.dWt ? fixed(totals.dWt) : ""}</td>
                <td colSpan={2} className="px-1 py-1 text-right">Sub Total</td>
                <td className="px-1 py-1 text-right">₹{money(totals.sub)}</td>
                <td className="no-print" />
              </tr>
            </tfoot>
          </table>

          <div className="h-6" />

          {/* ---------- OTHER CHARGES ---------- */}
          <div className="border-y border-black bg-neutral-300 py-0.5 text-center text-sm font-bold">OTHER CHARGES</div>
          <div className="grid grid-cols-[1fr_330px_110px] text-xs">
            <div className="bg-neutral-800" />
            <div className="border-x border-neutral-400 bg-neutral-800 py-1 text-center font-semibold text-white">Description</div>
            <div className="bg-neutral-800 py-1 text-center font-semibold text-white">Amt (₹)</div>

            {s.charges.map((c) => (
              <React.Fragment key={c.id}>
                <div className="no-print flex items-center justify-end pr-2">
                  <button
                    onClick={() => patch({ charges: s.charges.filter((x) => x.id !== c.id) })}
                    className="text-neutral-400 hover:text-black"
                    title="Remove charge"
                  >
                    ✕
                  </button>
                </div>
                <div className="hidden print:block" />
                <div className="border-x border-b border-neutral-300">
                  <Field value={c.description} placeholder="e.g. Hallmarking, Packing" onChange={(v) => patchCharge(c.id, { description: v })} />
                </div>
                <div className="border-b border-neutral-300">
                  <NumField value={c.amount} onChange={(v) => patchCharge(c.id, { amount: v })} />
                </div>
              </React.Fragment>
            ))}

            <div className="no-print p-1">
              <button
                onClick={() => patch({ charges: [...s.charges, { id: uid(), description: "", amount: "" }] })}
                className="rounded border border-neutral-400 px-2 py-0.5 text-[11px] text-neutral-700 hover:bg-neutral-100"
              >
                + Add charge
              </button>
            </div>
            <div className="no-print" />
            <div className="no-print" />

            <div className="col-start-2 border-x border-t border-neutral-300 bg-neutral-100 px-2 py-1 text-right font-bold text-neutral-700">Sub Total</div>
            <div className="border-t border-neutral-300 bg-neutral-100 px-2 py-1 text-right">₹{money(totals.charges)}</div>

            <div className="col-start-2 bg-neutral-800 px-2 py-1.5 text-right text-sm font-bold text-white">Final Total</div>
            <div className="bg-neutral-800 px-2 py-1.5 text-right text-sm font-bold text-white">₹ {money(totals.final)}</div>
          </div>

          {/* ---------- Amount in words ---------- */}
          <div className="flex border-y border-black bg-neutral-300 px-1 py-1 text-[15px] font-bold">
            <span className="w-[370px] shrink-0">Amount in Words - :</span>
            <span>{amountInWords(totals.final)}</span>
          </div>

          {/* ---------- Declaration ---------- */}
          <div className="border-b border-black bg-neutral-300 px-1 py-0.5 text-sm font-bold">Declaration:</div>
          <textarea
            value={s.declaration}
            onChange={(e) => patch({ declaration: e.target.value })}
            placeholder="Enter declaration / terms…"
            rows={2}
            className="block w-full resize-none border-b border-neutral-300 bg-transparent px-2 py-1 text-xs outline-none focus:bg-neutral-100 print:border-0"
          />

          {/* ---------- Signatures ---------- */}
          <div className="grid h-36 grid-cols-2 border-t border-black">
            <div className="flex items-end justify-center border-r border-black pb-3 text-sm font-bold">Client Signature</div>
            <div className="flex items-end justify-center pb-3 text-sm font-bold">Authorized Signatory</div>
          </div>
        </div>
      </div>

      <p className="no-print mx-auto mt-3 max-w-[1400px] px-4 text-xs text-neutral-500">
        Draft auto-saves in this browser. Fine = Net Wt × karat purity unless you type a value over it. Making Amt = Making Rate × Net Wt unless you type
        a value over it. Clear an overridden field to go back to auto. Diamond Amt = Wt (ct) × Rate.
      </p>
    </div>
  );
}