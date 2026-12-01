"use client";

import React, { useMemo, useState } from "react";

type QuotationItem = {
  id: string;
  design: string;
  item: string;
  qty: number;
  grossWeight: number | "";
  netWeight: number | "";
  metal: string;
  purity: string;
  metalRate: number | "";
  makingRate: number | "";
  stoneShape: string;
  stoneSize: string;
  stonePcs: number | "";
  stoneWeight: number | "";
  stoneRate: number | "";
  stoneAmount: number | "";
};

type ExtraCharge = { id: string; description: string; amount: number | "" };

const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);

const number = (value: number | "") => (value === "" ? 0 : Number(value));
const makeId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const emptyItem = (): QuotationItem => ({
  id: makeId(),
  design: "",
  item: "",
  qty: 1,
  grossWeight: "",
  netWeight: "",
  metal: "Silver",
  purity: "S925",
  metalRate: "",
  makingRate: 700,
  stoneShape: "",
  stoneSize: "",
  stonePcs: "",
  stoneWeight: "",
  stoneRate: "",
  stoneAmount: "",
});

function itemTotal(item: QuotationItem) {
  const metal = number(item.netWeight) * number(item.metalRate);
  const making = number(item.netWeight) * number(item.makingRate);
  const stones = number(item.stoneAmount) || number(item.stoneWeight) * number(item.stoneRate);
  return (metal + making + stones) * Math.max(1, Number(item.qty) || 1);
}

function amountInWords(amount: number) {
  if (!amount) return "Zero Rupees Only";
  const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  const underThousand = (n: number): string => {
    let out = "";
    if (n >= 100) out += `${ones[Math.floor(n / 100)]} Hundred `;
    n %= 100;
    if (n >= 20) out += `${tens[Math.floor(n / 10)]} `;
    else if (n > 0) out += `${ones[n]} `;
    return out.trim();
  };
  const parts: string[] = [];
  const units: [number, string][] = [[10000000, "Crore"], [100000, "Lakh"], [1000, "Thousand"], [1, ""]];
  let remaining = Math.floor(amount);
  for (const [value, label] of units) {
    if (remaining >= value) {
      const chunk = Math.floor(remaining / value);
      parts.push(`${underThousand(chunk)}${label ? ` ${label}` : ""}`.trim());
      remaining %= value;
    }
  }
  return `${parts.join(" ")} Rupees Only`;
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder = "",
}: {
  label: string;
  value: string | number;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-gray-500">{label}</span>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded border border-gray-300 bg-white px-2 py-1.5 text-xs text-gray-900 outline-none transition focus:border-gray-700 focus:ring-1 focus:ring-gray-300"
      />
    </label>
  );
}

export default function QuotationPage() {
  const [company, setCompany] = useState({
    name: "KAYS DIAMONDS",
    address: "G-1111, Surat Diamond Bourse, Surat, Gujarat, 395007",
    contact: "+91 823 7682001",
    gstin: "24EEFGP4417A1Z5",
    website: "www.kaysdiamonds.com",
  });
  const [client, setClient] = useState({ name: "Ziya Gold & Diamond", phone: "", address: "", email: "" });
  const [quotationNo, setQuotationNo] = useState("26_27_QT001090");
  const [date, setDate] = useState("2026-10-28");
  const [dueDate, setDueDate] = useState("");
  const [items, setItems] = useState<QuotationItem[]>([
    { ...emptyItem(), id: makeId(), item: "Diamond Ring", netWeight: 4.1, purity: "S925", makingRate: 700, stoneShape: "ROUND", stonePcs: 2, stoneWeight: 0.05, stoneRate: 9000, stoneAmount: 450 },
    { ...emptyItem(), id: makeId(), item: "Silver Ring", netWeight: 10, purity: "S925", makingRate: 700 },
    { ...emptyItem(), id: makeId(), item: "Charm", netWeight: 7, purity: "S925", makingRate: 700, stoneShape: "CLSTONE", stonePcs: 6, stoneAmount: 600 },
    { ...emptyItem(), id: makeId(), item: "Pendant", netWeight: 3.5, purity: "14KT", makingRate: 1000 },
  ]);
  const [charges, setCharges] = useState<ExtraCharge[]>([{ id: makeId(), description: "", amount: "" }]);
  const [terms, setTerms] = useState([
    "Gross weight, net weight, diamond weight, gemstone weight may vary depending on the actual finished product.",
    "Quoted prices are estimates based on the specified diamonds, stones, gold weight and product design; the final product and invoice value may vary accordingly.",
    "Shipping charges, customs duties and other applicable import charges are not included in the quotation.",
    "E. & O.E.",
  ]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<QuotationItem | null>(null);

  const subtotal = useMemo(() => items.reduce((sum, item) => sum + itemTotal(item), 0), [items]);
  const chargeTotal = useMemo(() => charges.reduce((sum, charge) => sum + number(charge.amount), 0), [charges]);
  const total = subtotal + chargeTotal;

  const updateItem = (id: string, patch: Partial<QuotationItem>) =>
    setItems((current) => current.map((item) => (item.id === id ? { ...item, ...patch } : item)));

  const startEdit = (item: QuotationItem) => {
    setEditingId(item.id);
    setDraft({ ...item });
  };

  const saveEdit = () => {
    if (!draft) return;
    setItems((current) => current.map((item) => (item.id === draft.id ? draft : item)));
    setEditingId(null);
    setDraft(null);
  };

  const addItem = () => {
    const item = emptyItem();
    setItems((current) => [...current, item]);
    setEditingId(item.id);
    setDraft(item);
  };

  const removeItem = (id: string) => {
    setItems((current) => current.filter((item) => item.id !== id));
    if (editingId === id) {
      setEditingId(null);
      setDraft(null);
    }
  };

  const setDraftField = (key: keyof QuotationItem, value: string) => {
    if (!draft) return;
    const numericFields: (keyof QuotationItem)[] = ["qty", "grossWeight", "netWeight", "metalRate", "makingRate", "stonePcs", "stoneWeight", "stoneRate", "stoneAmount"];
    setDraft({ ...draft, [key]: numericFields.includes(key) ? (value === "" ? "" : Number(value)) : value });
  };

  const updateCharge = (id: string, patch: Partial<ExtraCharge>) =>
    setCharges((current) => current.map((charge) => (charge.id === id ? { ...charge, ...patch } : charge)));

  return (
    <main className="min-h-screen bg-gray-100 px-3 py-6 text-gray-950 sm:px-6">
      <div className="mx-auto mb-4 flex max-w-[1400px] flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Quotation builder</h1>
          <p className="text-xs text-gray-500">Create, edit and print a Kays Diamonds quotation.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={addItem} className="rounded bg-gray-900 px-4 py-2 text-xs font-semibold text-white hover:bg-gray-700">+ Add item</button>
          <button onClick={() => window.print()} className="rounded border border-gray-400 bg-white px-4 py-2 text-xs font-semibold hover:bg-gray-50">Print / Save PDF</button>
        </div>
      </div>

      <section className="quotation-sheet mx-auto max-w-[1400px] overflow-hidden border border-black bg-white shadow-sm">
        <header className="grid min-h-[124px] grid-cols-[220px_1fr] border-b border-black max-sm:grid-cols-[100px_1fr]">
          <div className="flex items-center justify-center border-r border-black p-4">
          <img src="/kd-logo.png" alt="Kays Diamonds logo" className="h-[118px] w-[118px] object-contain" />
          </div>
          <div className="p-3">
            <input value={company.name} onChange={(e) => setCompany({ ...company, name: e.target.value })} className="mb-1 w-full text-2xl font-extrabold leading-tight outline-none" />
            <input value={company.address} onChange={(e) => setCompany({ ...company, address: e.target.value })} className="block w-full text-sm outline-none" />
            <div className="flex flex-wrap gap-x-1 text-sm"><span>Contact:</span><input value={company.contact} onChange={(e) => setCompany({ ...company, contact: e.target.value })} className="min-w-0 flex-1 outline-none" /></div>
            <div className="flex flex-wrap gap-x-1 text-sm"><span>GSTIN:</span><input value={company.gstin} onChange={(e) => setCompany({ ...company, gstin: e.target.value })} className="min-w-0 flex-1 outline-none" /></div>
            <div className="flex flex-wrap gap-x-1 text-sm"><span>website:</span><input value={company.website} onChange={(e) => setCompany({ ...company, website: e.target.value })} className="min-w-0 flex-1 text-blue-700 underline outline-none" /></div>
          </div>
        </header>

        <div className="border-b border-black bg-gray-200 py-1 text-center text-base font-bold">Quotation Order</div>
        <div className="grid grid-cols-2 border-b border-black max-sm:grid-cols-1">
          <div className="border-r border-black max-sm:border-r-0">
            <div className="border-b border-black text-center text-sm font-bold">Client Details</div>
            <div className="space-y-1 p-2 text-sm">
              {(["name", "phone", "address", "email"] as const).map((key) => (
                <div key={key} className="flex items-center gap-1">
                  <b className="w-[95px] shrink-0">{({ name: "Client Name:", phone: "Phone:", address: "Address:", email: "Email id:" })[key]}</b>
                  <input value={client[key]} onChange={(e) => setClient({ ...client, [key]: e.target.value })} className="min-w-0 flex-1 font-semibold outline-none" />
                </div>
              ))}
            </div>
          </div>
          <div>
            <div className="border-b border-black text-center text-sm font-bold">Quotation Details</div>
            <div className="space-y-1 p-2 text-sm">
              <div className="flex items-center gap-1"><b className="w-[105px]">Quotation No.:</b><input value={quotationNo} onChange={(e) => setQuotationNo(e.target.value)} className="min-w-0 flex-1 font-semibold outline-none" /></div>
              <div className="flex items-center gap-1"><b className="w-[105px]">Date:</b><input type="date" data-empty={!date ? "true" : undefined} className="date-field min-w-0 flex-1 font-semibold outline-none" value={date} onChange={(e) => setDate(e.target.value)} /></div>
              <div className="flex items-center gap-1"><b className="w-[105px]">Due Date:</b><input type="date" data-empty={!dueDate ? "true" : undefined} className="date-field min-w-0 flex-1 font-semibold outline-none" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></div>
            </div>
          </div>
        </div>

        <div className="bg-gray-200 py-1 text-center text-sm font-bold">PARTICULARS</div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1120px] border-collapse text-[10px]">
            <thead>
              <tr className="bg-gray-800 text-white">
                <th rowSpan={2} className="border border-gray-600 px-2 py-2">#</th>
                <th rowSpan={2} className="border border-gray-600 px-2">Design</th>
                <th rowSpan={2} className="border border-gray-600 px-2">Item</th>
                <th rowSpan={2} className="border border-gray-600 px-2">Qty</th>
                <th colSpan={6} className="border border-gray-600 px-2 py-1">Metal</th>
                <th colSpan={2} className="border border-gray-600 px-2">Making</th>
                <th colSpan={6} className="border border-gray-600 px-2">Diamond / Stone</th>
                <th rowSpan={2} className="border border-gray-600 px-2">Amt (₹)</th>
                <th rowSpan={2} className="border border-gray-600 px-2 print:hidden">Actions</th>
              </tr>
              <tr className="bg-gray-100 font-bold text-gray-800">
                {["G. Wt (g)", "N. Wt (g)", "KT", "Fine", "Rate/g (₹)", "Amt (₹)", "Rate", "Amt (₹)", "Shape", "Size", "Pcs", "Wt (ct)", "Rate", "Amt (₹)"].map((label) => <th key={label} className="border border-gray-500 px-1 py-1">{label}</th>)}
              </tr>
            </thead>
            <tbody>
              {items.map((item, index) => {
                const isEditing = editingId === item.id && draft?.id === item.id;
                const shown = isEditing ? draft : item;
                const input = (key: keyof QuotationItem, type = "text", width = "w-16") => (
                  <input
                    type={type}
                    value={(shown?.[key] ?? "") as string | number}
                    onChange={(e) => isEditing ? setDraftField(key, e.target.value) : updateItem(item.id, { [key]: type === "number" ? (e.target.value === "" ? "" : Number(e.target.value)) : e.target.value } as Partial<QuotationItem>)
                    }
                    className={`${width} max-w-full bg-transparent text-center outline-none focus:bg-gray-100`}
                  />
                );
                return (
                  <tr key={item.id} className="h-[58px] border-b border-gray-500 text-center">
                    <td className="border-x border-gray-400 px-2">{index + 1}</td>
                    <td className="border-x border-gray-400 px-1">
                      {isEditing ? (
                        <label className="flex cursor-pointer items-center justify-center gap-1">
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              const reader = new FileReader();
                              reader.onload = () => setDraftField("design", String(reader.result || ""));
                              reader.readAsDataURL(file);
                            }}
                          />
                          <span className="rounded border border-gray-400 px-2 py-1 text-[9px] font-semibold hover:bg-gray-100">
                            Upload image
                          </span>
                        </label>
                      ) : shown?.design ? (
                        <img src={shown.design} alt="Design" className="mx-auto h-12 w-12 object-contain" />
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                    <td className="border-x border-gray-400 px-1">{isEditing ? input("item", "text", "w-24") : <span>{shown?.item || "—"}</span>}</td>
                    <td className="border-x border-gray-400">{input("qty", "number", "w-8")}</td>
                    <td className="border-x border-gray-400">{input("grossWeight", "number", "w-12")}</td>
                    <td className="border-x border-gray-400">{input("netWeight", "number", "w-12")}</td>
                    <td className="border-x border-gray-400">{isEditing ? input("purity", "text", "w-12") : shown?.purity}</td>
                    <td className="border-x border-gray-400">—</td>
                    <td className="border-x border-gray-400">{input("metalRate", "number", "w-12")}</td>
                    <td className="border-x border-gray-400">{input("makingRate", "number", "w-12")}</td>
                    <td className="border-x border-gray-400 text-blue-800">{money(number(shown?.netWeight ?? "") * number(shown?.makingRate ?? ""))}</td>
                    <td className="border-x border-gray-400">{input("stoneShape", "text", "w-14")}</td>
                    <td className="border-x border-gray-400">{input("stoneSize", "text", "w-10")}</td>
                    <td className="border-x border-gray-400">{input("stonePcs", "number", "w-8")}</td>
                    <td className="border-x border-gray-400">{input("stoneWeight", "number", "w-10")}</td>
                    <td className="border-x border-gray-400">{input("stoneRate", "number", "w-12")}</td>
                    <td className="border-x border-gray-400 text-blue-800">{input("stoneAmount", "number", "w-12")}</td>
                    <td className="border-x border-gray-400 bg-amber-50 px-2 font-bold text-green-950">{money(itemTotal(shown ?? item))}</td>
                    <td className="border-x border-gray-400 px-1 print:hidden">
                      {isEditing ? <div className="flex gap-1"><button onClick={saveEdit} className="rounded bg-gray-900 px-2 py-1 text-white">Save</button><button onClick={() => { setEditingId(null); setDraft(null); }} className="rounded border px-2 py-1">Cancel</button></div> : <div className="flex gap-1"><button onClick={() => startEdit(item)} className="rounded border px-2 py-1 hover:bg-gray-100">Edit</button><button onClick={() => removeItem(item.id)} className="rounded border border-red-300 px-2 py-1 text-red-700 hover:bg-red-50">Del</button></div>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-amber-50 text-center font-bold">
                <td colSpan={7} className="border border-gray-500 px-2 py-2 text-right">Totals</td>
                <td className="border border-gray-500">{items.reduce((s, i) => s + number(i.netWeight), 0).toFixed(3)}</td>
                <td colSpan={9} className="border border-gray-500 px-2 text-right">Sub Total</td>
                <td className="border border-gray-500 px-2 text-right">{money(subtotal)}</td>
                <td className="border border-gray-500 print:hidden" />
              </tr>
            </tfoot>
          </table>
        </div>
        <div className="px-3 py-2 print:hidden">
          <button onClick={addItem} className="rounded border border-gray-500 px-3 py-1.5 text-xs font-semibold hover:bg-gray-100">+ Add another item</button>
          <p className="mt-1 text-[10px] text-gray-500">Tip: edit a row to upload a design image and update its specifications. Row totals update automatically.</p>
        </div>

        <div className="mt-3 bg-gray-200 py-1 text-center text-sm font-bold">OTHER CHARGES</div>
        <div className="grid grid-cols-[1fr_290px] border-b border-black max-sm:grid-cols-1">
          <div className="min-h-20 border-r border-black p-2 max-sm:border-r-0">
            <div className="mb-2 text-[10px] font-semibold text-gray-500 print:hidden">Add shipping, certification or other charges</div>
            <div className="space-y-1 print:hidden">
              {charges.map((charge) => (
                <div key={charge.id} className="flex gap-2">
                  <input value={charge.description} onChange={(e) => updateCharge(charge.id, { description: e.target.value })} placeholder="Charge description" className="flex-1 rounded border border-gray-300 px-2 py-1 text-xs" />
                  <input type="number" value={charge.amount} onChange={(e) => updateCharge(charge.id, { amount: e.target.value === "" ? "" : Number(e.target.value) })} placeholder="Amount ₹" className="w-28 rounded border border-gray-300 px-2 py-1 text-xs" />
                  <button onClick={() => setCharges((current) => current.filter((c) => c.id !== charge.id))} className="px-2 text-xs text-red-700">Remove</button>
                </div>
              ))}
              <button onClick={() => setCharges((current) => [...current, { id: makeId(), description: "", amount: "" }])} className="text-xs font-semibold underline">+ Add charge</button>
            </div>
            <div className="hidden print:block">{charges.filter((c) => c.description || c.amount).map((c) => <div key={c.id} className="flex justify-between text-xs"><span>{c.description}</span><span>{money(number(c.amount))}</span></div>)}</div>
          </div>
          <div className="text-xs">
            <div className="flex justify-between border-b border-gray-500 px-2 py-2"><span>Sub Total</span><span>{money(chargeTotal)}</span></div>
            <div className="flex justify-between bg-gray-800 px-2 py-2 text-sm font-bold text-white"><span>Final Total</span><span>{money(total)}</span></div>
          </div>
        </div>

        <div className="grid grid-cols-[1fr_2fr] border-b border-black bg-gray-200 px-2 py-1 text-sm font-bold max-sm:grid-cols-1">
          <span>Amount in Words:</span><span className="capitalize">{amountInWords(total)}</span>
        </div>
        <section className="border-b border-black bg-gray-200 p-2">
          <h2 className="mb-1 text-sm font-bold">Terms &amp; Condition:</h2>
          <ol className="list-inside list-decimal space-y-0.5 text-[10px]">
            {terms.map((term, index) => (
              <li key={index}>
                <input value={term} onChange={(e) => setTerms((current) => current.map((t, i) => i === index ? e.target.value : t))} className="w-[95%] bg-transparent outline-none" />
              </li>
            ))}
          </ol>
        </section>
        <footer className="grid min-h-[120px] grid-cols-2">
          <div className="flex items-end justify-center border-r border-black p-4 pb-5 text-sm font-bold">Client Signature</div>
          <div className="flex items-end justify-center p-4 pb-5 text-sm font-bold">Authorized Signatory</div>
        </footer>
      </section>

      <p className="mx-auto mt-3 max-w-[1400px] text-center text-[11px] text-gray-500 print:hidden">This version keeps changes in the current browser session. Connect a database to save and retrieve quotations permanently.</p>

      <style jsx global>{`
        @page { size: A4 landscape; margin: 8mm; }
        @media print {
          html, body { background: white !important; }
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .quotation-sheet { max-width: none !important; border: 1px solid #000 !important; box-shadow: none !important; }
          input { color: #000 !important; }
          button, .print\\:hidden { display: none !important; }
          .print\\:block { display: block !important; }
          table { page-break-inside: auto; }
          tr { page-break-inside: avoid; page-break-after: auto; }
        }
      `}</style>
    </main>
  );
}
