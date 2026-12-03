import type { LessonDef } from "../../../_engine/types"
import { Prinzipien } from "../diagrams/prinzipien"

export const checkpoint: LessonDef = {
	id: "grundlagen.checkpoint",
	title: "Basics checkpoint",
	steps: [
		{
			type: "card",
			title: "The five core principles",
			body: (
				<p>
					To wrap up, here are the most important rules from this unit. Then
					you'll test what you remember.
				</p>
			),
			diagram: <Prinzipien from={0} to={5} />,
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "What does the pension gap describe?",
				options: [
					"The difference between stock and bond returns",
					"The difference between your last salary and the statutory pension",
					"The loss caused by inflation",
					"The yearly costs of an ETF",
				],
				correct: 1,
				explanation:
					"The pension gap is what's missing in retirement between your last salary and the statutory pension - often 30-40%.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "What does compound interest mean?",
				options: [
					"You pay interest to the bank",
					"Interest is only calculated on the starting amount",
					"You earn interest on interest you've already earned",
					"The interest rate rises every year",
				],
				correct: 2,
				explanation:
					"With compound interest, interest you've already received earns interest too. That makes your wealth grow faster and faster.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "What is an ETF's TER?",
				options: [
					"The tax on price gains",
					"The fund's yearly management fee",
					"The minimum investment amount",
					"The current market price",
				],
				correct: 1,
				explanation:
					"The TER (Total Expense Ratio) is the yearly cost, as a percentage, that is deducted automatically from the fund's assets.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "What does diversification mean?",
				options: [
					"Investing in a single company",
					"Spreading your money across many different investments",
					"Buying and selling stocks in the short term",
					"Investing only in safe government bonds",
				],
				correct: 1,
				explanation:
					"Diversification means spreading your risk: if your money is spread across many investments, you don't depend on the fate of a single company.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "What is an accumulating ETF?",
				options: [
					"An ETF that only invests in emerging markets",
					"An ETF that pays out its profits regularly",
					"An ETF that reinvests its earnings automatically",
					"An ETF with especially high costs",
				],
				correct: 2,
				explanation:
					"Accumulating ETFs put earnings back to work automatically. That way you use the compound interest effect without any effort.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"An account paying 1% interest while inflation is 2% makes your purchasing power shrink in real terms.",
				correct: true,
				explanation:
					"Real return = interest minus inflation = -1%. Your balance grows, but you can buy less with it.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"You invest €1,000 at 7% interest. How much do you have after 2 years (with compound interest)?",
				min: 1000,
				max: 1300,
				step: 5,
				correct: 1145,
				tolerance: 10,
				unit: "€",
				explanation:
					"€1,000 x 1.07 x 1.07 = €1,144.90. In the second year you earn interest on the first year's interest too.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "order",
				question: "Sort by price-swing risk - from lowest to highest.",
				items: [
					"Savings account",
					"Government bonds",
					"Stock ETF",
					"Single stock",
				],
				explanation:
					"The higher the expected return, the bigger the swings. An ETF spreads across many companies and is therefore less risky than a single stock.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Match each principle to the right statement.",
				pairs: [
					{
						left: "Start early",
						right: "Compound interest has more time to work",
					},
					{
						left: "Invest regularly",
						right: "Savings plan with a fixed monthly amount",
					},
					{
						left: "Diversify broadly",
						right: "Spread risk across many companies",
					},
					{
						left: "Keep costs low",
						right: "A low TER saves a lot in the long run",
					},
				],
				explanation:
					"These four principles go together: time, regularity, diversification and low costs are the basis for long-term wealth building. The fifth is patience.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"If you invest for the long term, you should sell right away at every market crash.",
				correct: false,
				explanation:
					"Price swings are part of the deal. Historically, stock markets have recovered after crashes. If you sell in a panic, you lock in your losses.",
			},
		},
	],
}
