import { DataTable, InfoCard } from "../../../_engine/blocks"
import type { LessonDef } from "../../../_engine/types"
import { FaktorZeit } from "../diagrams/faktor_zeit"
import { Zinseszins } from "../diagrams/zinseszins"

export const renditeZinseszins: LessonDef = {
	id: "grundlagen.rendite-zinseszins",
	title: "Returns & compound interest",
	steps: [
		{
			type: "card",
			title: "Return - what your invested money earns",
			body: (
				<>
					<p>
						When you let someone use your money - a bank, a company or the state
						- you get paid for it. This payment is called a{" "}
						<strong>return</strong> and is given as a yearly percentage.
					</p>
					<p>But not every return is worth the same.</p>
				</>
			),
		},
		{
			type: "card",
			title: "Typical returns compared",
			body: (
				<>
					<DataTable
						headers={["Type of investment", "Typical return", "Verdict"]}
						rows={[
							[
								"Savings account",
								"1-2%",
								<span key="tg" className="text-xs font-medium text-amber-500">
									often below inflation
								</span>,
							],
							[
								"Government bonds",
								"2-3%",
								<span key="sa" className="text-xs font-medium text-amber-500">
									just above inflation
								</span>,
							],
							[
								"Stocks / ETFs (MSCI World)",
								"7-9% (historically)",
								<span
									key="etf"
									className="text-xs font-medium text-emerald-500"
								>
									well above inflation
								</span>,
							],
						]}
					/>
					<p className="text-sm text-muted-foreground">
						Rules of thumb, not guarantees: the stock return is the long-run
						average (MSCI World, over many years), and individual years can
						differ a lot.
					</p>
				</>
			),
		},
		{
			type: "exercise",
			exercise: {
				kind: "order",
				question:
					"Sort the investments by their typical return - from low to high.",
				items: [
					"Savings account",
					"Government bonds",
					"Stock ETF (MSCI World)",
				],
				explanation:
					"A savings account usually pays 1-2%, government bonds 2-3%, and a broad stock ETF has historically returned 7-9% per year. But a higher return comes with bigger price swings.",
			},
		},
		{
			type: "card",
			title: "Real return - what really counts",
			body: (
				<p>
					The key question is: is your return{" "}
					<strong>above the inflation rate</strong>? Only then does your wealth
					grow in real terms - in actual purchasing power.
				</p>
			),
		},
		{
			type: "card",
			title: "Example: savings account",
			body: (
				<>
					<InfoCard>
						<strong>Example:</strong> With 2% inflation and 1.5% interest on
						your savings account, you lose 0.5% of purchasing power per year
						overall. Your balance does go up - but you can afford less with it
						than before.
					</InfoCard>
					<InfoCard accent>
						If you want your money to grow in the long run, you need to choose
						an investment whose return beats inflation consistently.
					</InfoCard>
				</>
			),
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question:
					"An account pays 3% interest, and inflation is 4%. What happens to your purchasing power?",
				options: [
					"It rises by 1% per year",
					"It stays the same",
					"It falls by about 1% per year",
					"It falls by 7% per year",
				],
				correct: 2,
				explanation:
					"Real return = return minus inflation: 3% - 4% = -1%. Your balance grows, but your purchasing power falls.",
			},
		},
		{
			type: "card",
			title: "The compound interest effect",
			body: (
				<p>
					Imagine you invest €1,000 at a 7% return. After one year you have
					€1,070. In the second year you don't get another €70 - you get 7% on{" "}
					<strong>€1,070</strong>, which is €74.90.
				</p>
			),
		},
		{
			type: "card",
			title: "Interest on interest",
			body: (
				<p>
					In the third year you get 7% again, on the grown amount, and so on. So
					you earn <strong>interest on your interest</strong>. Over decades,
					this leads to exponential growth.
				</p>
			),
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"You invest €1,000 at 7% interest. How much do you have after 2 years with compound interest?",
				min: 1000,
				max: 1300,
				step: 5,
				correct: 1145,
				tolerance: 10,
				unit: "€",
				explanation:
					"Year 1: €1,000 x 1.07 = €1,070. Year 2: €1,070 x 1.07 = €1,144.90. Without compound interest it would be only €1,140.",
			},
		},
		{
			type: "card",
			title: "Try out compound interest",
			body: (
				<p>
					The green line shows growth with compound interest, the dashed line
					without. Change the starting amount, return and time period and watch
					how far apart the curves drift.
				</p>
			),
			diagram: <Zinseszins />,
		},
		{
			type: "card",
			title: "The earlier, the better",
			body: (
				<InfoCard accent>
					The earlier you start, the longer compound interest has to work - and
					the bigger the gap between the two curves becomes.
				</InfoCard>
			),
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"With compound interest, you earn the same amount of interest in euros every year.",
				correct: false,
				explanation:
					"That would be simple interest. With compound interest, the interest earns interest too, so the amount of interest grows every year.",
			},
		},
		{
			type: "card",
			title: "The time factor",
			body: (
				<p>
					Compound interest needs one thing above all: <strong>time</strong>.
					The earlier you start, the longer your money can grow. Starting ten
					years earlier can more than double the end result - with the same
					monthly amount.
				</p>
			),
		},
		{
			type: "card",
			title: "Starting early vs. late",
			body: (
				<p>
					Compare two people who save the same amount each month but start at
					different times. Return: 7% per year (an assumption, not a guarantee),
					retirement at 65.
				</p>
			),
			diagram: <FaktorZeit />,
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"From age 25 you save €100 every month at a 7% return until you're 65. Roughly how much wealth do you end up with (in thousands of euros)?",
				min: 50,
				max: 500,
				step: 10,
				correct: 264,
				tolerance: 30,
				unit: "€k",
				explanation:
					"You only pay in €100 x 12 x 40 = €48,000, but at the end it's around €264,000. Most of it comes from interest on interest.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "order",
				question:
					"Three people save the same amount per month but start at 25, 35 and 45. Sort them by wealth at 65 - highest first.",
				items: ["Start at 25", "Start at 35", "Start at 45"],
				explanation:
					"The longer your money works, the stronger compound interest gets. Starting at 25 gives you 40 years, starting at 45 only 20.",
			},
		},
	],
}
