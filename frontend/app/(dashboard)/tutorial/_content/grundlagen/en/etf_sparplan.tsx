import { DataTable, InfoCard } from "../../../_engine/blocks"
import type { LessonDef } from "../../../_engine/types"
import { Sparplan } from "../diagrams/sparplan"
import { TerVergleich } from "../diagrams/ter"

export const etfSparplan: LessonDef = {
	id: "grundlagen.etf-sparplan",
	title: "ETFs & savings plans",
	steps: [
		{
			type: "card",
			title: "A closer look at ETFs",
			body: (
				<p>
					ETFs combine broad diversification with very low costs - and that
					makes an enormous difference over decades.
				</p>
			),
		},
		{
			type: "card",
			title: "What is the TER?",
			body: (
				<p>
					The <strong>TER (Total Expense Ratio)</strong> is the yearly fee a
					fund charges for managing your money. It is deducted automatically
					from the fund's assets - you don't see it as a separate payment, but
					it reduces your return every year.
				</p>
			),
		},
		{
			type: "card",
			title: "Why costs matter so much",
			body: (
				<p>
					Why is a high TER such a problem? Because it is charged every year,
					and thanks to compound interest it has a <strong>huge impact</strong>{" "}
					over long periods.
				</p>
			),
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "What is a fund's TER?",
				options: [
					"The tax on price gains",
					"The fund's yearly management fee",
					"The minimum investment amount",
					"The current market price",
				],
				correct: 1,
				explanation:
					"TER stands for Total Expense Ratio: the ongoing yearly costs as a percentage of the fund's assets. It is deducted automatically.",
			},
		},
		{
			type: "card",
			title: "ETF vs. active fund",
			body: (
				<p>
					Same return before costs, but different fees: an ETF with a 0.2% TER
					against an actively managed fund with a 1.5% TER. These are typical
					orders of magnitude; the numbers vary from product to product.
				</p>
			),
			diagram: <TerVergleich />,
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"A cost difference of 1.3 percentage points per year is so small that you'll hardly notice it after 30 years.",
				correct: false,
				explanation:
					"Thanks to compound interest, the cost difference takes effect every year. In the example, after 30 years the difference is more than €22,000 on a starting amount of €10,000.",
			},
		},
		{
			type: "card",
			title: "Accumulating or distributing",
			body: (
				<DataTable
					headers={["Term", "Meaning"]}
					rows={[
						[
							"Accumulating",
							"Earnings are reinvested automatically → compound interest without any effort",
						],
						[
							"Distributing",
							"Earnings are paid out regularly - you have to reinvest them yourself",
						],
					]}
				/>
			),
		},
		{
			type: "card",
			title: "Two well-known indices",
			body: (
				<>
					<DataTable
						headers={["Term", "Meaning"]}
						rows={[
							[
								"MSCI World",
								"Index of about 1,400 companies from 23 developed countries",
							],
							[
								"S&P 500",
								"Index of the 500 largest publicly traded US companies",
							],
						]}
					/>
					<p className="text-sm text-muted-foreground">
						As of 2024; the composition keeps changing.
					</p>
				</>
			),
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Match each term to its correct meaning.",
				pairs: [
					{ left: "Accumulating", right: "Earnings are reinvested" },
					{ left: "Distributing", right: "Earnings are paid out" },
					{
						left: "MSCI World",
						right: "About 1,400 companies from developed countries",
					},
					{ left: "S&P 500", right: "500 large US companies" },
				],
				explanation:
					"Accumulating ETFs let compound interest run automatically, distributing ones pay out. MSCI World and S&P 500 are indices that ETFs track.",
			},
		},
		{
			type: "card",
			title: "The savings plan - investing regularly",
			body: (
				<p>
					Building wealth doesn't start with a big lump sum, but with a part of
					your monthly income. Hardly anyone has several thousand euros
					available right at the start.
				</p>
			),
		},
		{
			type: "card",
			title: "What is a savings plan?",
			body: (
				<p>
					A <strong>savings plan</strong> automatically invests a fixed amount
					into an ETF every month - e.g. €50 or €150 from your income. The most
					important thing: you don't have to start big.
				</p>
			),
		},
		{
			type: "card",
			title: "Calculate your savings plan",
			body: (
				<p>
					Set the monthly amount, return and term. The gray bars show what you
					pay in yourself, the green ones what compound interest adds. The
					return is an assumption, not a guarantee.
				</p>
			),
			diagram: <Sparplan />,
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"You pay €100 into a savings plan every month for 30 years. How much did you pay in yourself (in thousands of euros)?",
				min: 0,
				max: 60,
				step: 1,
				correct: 36,
				tolerance: 2,
				unit: "€k",
				explanation:
					"€100 x 12 months x 30 years = €36,000. At a 7% return, that would have grown to about €122,700 - the rest is interest.",
			},
		},
		{
			type: "card",
			title: "Discipline through automation",
			body: (
				<InfoCard accent>
					The amount is debited every month before you get the chance to spend
					it. That way wealth builds up without you having to decide anything
					each month.
				</InfoCard>
			),
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "What is the biggest advantage of a savings plan?",
				options: [
					"It guarantees a fixed return",
					"You invest regularly and automatically, even with small amounts",
					"It is tax-free",
					"You don't need an investment horizon",
				],
				correct: 1,
				explanation:
					"A savings plan makes investing fit into everyday life: even small amounts, invested regularly, can grow a lot over the years. It doesn't guarantee a return.",
			},
		},
	],
}
