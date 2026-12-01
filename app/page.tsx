import Link from "next/link";

const tools = [
	{
		title: "Tax Invoice",
		description: "Create GST tax invoices for jewellery sales.",
		href: "/tax-invoice",
		icon: "invoice",
	},
	{
		title: "Diamond Invoice",
		description: "Prepare detailed diamond sales invoices.",
		href: "/diamond-invoice",
		icon: "diamond",
	},
	{
		title: "Jewellery Invoice",
		description: "Build itemized jewellery and product invoices.",
		href: "/jewelry-invoice",
		icon: "ring",
	},
	{
		title: "Diamond Voucher",
		description: "Generate vouchers for diamond transactions.",
		href: "/diamond-voucher",
		icon: "voucher",
	},
	{
		title: "Quotation",
		description: "Create a silver jewellery quotation.",
		href: "/quotation",
		icon: "quotation",
	},
	{
		title: "Quotation 2",
		description: "Use the alternate quotation format.",
		href: "/quotation2",
		icon: "quotation",
	},
];

function ToolIcon({ type }: { type: string }) {
	if (type === "diamond") {
		return (
			<svg
				viewBox="0 0 24 24"
				aria-hidden="true"
				className="h-7 w-7 fill-none stroke-current"
			>
				<path
					d="M12 2.8 20.5 8l-8.5 13L3.5 8 12 2.8Z"
					strokeWidth="1.35"
					strokeLinecap="round"
					strokeLinejoin="round"
				/>
				<path
					d="m3.5 8 17 0M7.2 8l4.8 13L16.8 8M7.2 8l4.8-5.2L16.8 8"
					strokeWidth="1.35"
					strokeLinecap="round"
					strokeLinejoin="round"
				/>
			</svg>
		);
	}

	if (type === "ring") {
		return (
			<svg
				viewBox="0 0 24 24"
				aria-hidden="true"
				className="h-7 w-7 fill-none stroke-current"
			>
				<circle cx="12" cy="12.5" r="6.5" strokeWidth="1.35" />
				<path
					d="m12 2 2.2 3.2L12 6l-2.2-1L12 2Z"
					strokeWidth="1.35"
					strokeLinecap="round"
					strokeLinejoin="round"
				/>
				<circle cx="12" cy="12.5" r="2.5" strokeWidth="1.35" />
			</svg>
		);
	}

	if (type === "voucher") {
		return (
			<svg
				viewBox="0 0 24 24"
				aria-hidden="true"
				className="h-7 w-7 fill-none stroke-current"
			>
				<path
					d="M3.5 7.5h17v9h-17z"
					strokeWidth="1.35"
					strokeLinecap="round"
					strokeLinejoin="round"
				/>
				<path
					d="M7 10.5h4M7 13.5h7M17 10.5h.01M17 13.5h.01"
					strokeWidth="1.35"
					strokeLinecap="round"
				/>
			</svg>
		);
	}

	return (
		<svg
			viewBox="0 0 24 24"
			aria-hidden="true"
			className="h-7 w-7 fill-none stroke-current"
		>
			<path
				d="M6 3.5h12v17H6z"
				strokeWidth="1.35"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
			<path
				d="M9 8h6M9 12h6M9 16h4"
				strokeWidth="1.35"
				strokeLinecap="round"
			/>
			{type === "invoice" && (
				<path
					d="m15.5 18.5 2 2 4-4"
					strokeWidth="1.35"
					strokeLinecap="round"
					strokeLinejoin="round"
				/>
			)}
		</svg>
	);
}

export default function HomePage() {
	return (
		<main className="min-h-screen bg-[#f4f6f3] text-[#1d2523]">
			<nav
				className="mx-auto flex h-[82px] max-w-[1180px] items-center justify-between border-b border-[#dde2dc] px-5 sm:px-7"
				aria-label="Main navigation"
			>
				<Link
					className="flex items-center gap-3"
					href="/"
					aria-label="Kays Diamonds home"
				>
					<span className="grid h-11 w-11 place-items-center rounded-full border border-[#bd9a60] font-serif text-[13px] tracking-wider text-[#9a7437]">
						KD
					</span>
					<span>
						<strong className="block font-serif text-[15px] tracking-[2px]">
							KAYS DIAMONDS
						</strong>
						<small className="mt-1 block text-[11px] tracking-wide text-[#7b817e]">
							Billing Workspace
						</small>
					</span>
				</Link>
				<span className="hidden items-center gap-2 text-xs text-[#747c78] sm:flex">
					<i className="h-2 w-2 rounded-full bg-[#738d78] ring-4 ring-[#e6ece7]" />
					Business documents
				</span>
			</nav>

			<section className="mx-auto flex min-h-[260px] max-w-[1180px] items-center justify-between px-5 py-10 sm:px-7 sm:py-14">
				<div className="max-w-[690px]">
					<p className="mb-3 text-[11px] font-extrabold tracking-[2.4px] text-[#a17b40]">
						DOCUMENT WORKSPACE
					</p>
					<h1 className="font-serif text-[44px] font-medium leading-[.98] tracking-[-2px] sm:text-[64px] lg:text-[74px]">
						Billing, made{" "}
						<em className="font-medium text-[#a37c3d]">simple.</em>
					</h1>
					<p className="mt-5 max-w-[560px] text-[15px] leading-[1.7] text-[#69706d] sm:text-[17px]">
						Create accurate invoices and quotations in a format designed for your
						jewellery business.
					</p>
				</div>
				<div className="relative hidden h-[150px] w-[150px] shrink-0 place-content-center rounded-full border border-[#ccd3c9] text-center text-[#a37c3d] md:grid lg:mr-5">
					<span
						className="absolute inset-2 rounded-full border border-[#e1d8c8]"
						aria-hidden="true"
					/>
					<span className="relative font-serif text-[29px] tracking-[2px]">
						KD
					</span>
					<small className="relative mt-1 text-[9px] uppercase tracking-[1.5px] text-[#929791]">
						Est. 2026
					</small>
				</div>
			</section>

			<section
				className="mx-auto max-w-[1180px] px-5 pb-10 pt-6 sm:px-7 sm:pb-[52px]"
				aria-labelledby="tools-heading"
			>
				<div className="mb-5 flex items-end justify-between">
					<div>
						<p className="mb-2 text-[11px] font-extrabold tracking-[2.4px] text-[#a17b40]">
							QUICK START
						</p>
						<h2
							id="tools-heading"
							className="font-serif text-[29px] font-medium"
						>
							Choose a document
						</h2>
					</div>
					<span className="hidden text-xs text-[#87908b] sm:block">
						{tools.length} formats available
					</span>
				</div>

				<div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
					{tools.map((tool) => (
						<Link
							className="group grid min-h-[128px] grid-cols-[52px_1fr_auto] items-start gap-4 rounded-xl border border-[#dde2dc] bg-white/80 p-[22px] transition duration-200 hover:-translate-y-[3px] hover:border-[#c9bda7] hover:shadow-[0_12px_28px_rgba(45,55,49,.08)] sm:min-h-[150px]"
							href={tool.href}
							key={tool.href}
						>
							<span className="grid h-[52px] w-[52px] place-items-center rounded-[10px] bg-[#a17b40]/10 text-[#9a7437]">
								<ToolIcon type={tool.icon} />
							</span>
							<span className="pt-[3px]">
								<strong className="block font-serif text-[18px] font-semibold">
									{tool.title}
								</strong>
								<small className="mt-2 block text-[12.5px] leading-[1.55] text-[#7a817d]">
									{tool.description}
								</small>
							</span>
							<span className="grid h-7 w-7 place-items-center rounded-full border border-[#dde2dc] text-sm text-[#87908b] transition duration-200 group-hover:border-[#a17b40] group-hover:bg-[#a17b40] group-hover:text-white">
								↗
							</span>
						</Link>
					))}
				</div>
			</section>

			<footer className="mx-auto flex h-[72px] max-w-[1180px] items-center justify-between border-t border-[#dde2dc] px-5 text-[11px] text-[#969d99] sm:px-7">
				<span className="font-bold tracking-[1px] text-[#777f7b]">
					KAYS DIAMONDS
				</span>
				<span className="hidden sm:inline">
					Secure local document workspace
				</span>
			</footer>
		</main>
	);
}
