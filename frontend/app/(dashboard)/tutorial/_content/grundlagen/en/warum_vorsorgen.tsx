import { InfoCard } from "../../../_engine/blocks"
import type { LessonDef } from "../../../_engine/types"
import { Kaufkraft } from "../diagrams/kaufkraft"
import { Rentensystem } from "../diagrams/rentensystem"

export const warumVorsorgen: LessonDef = {
	id: "grundlagen.warum-vorsorgen",
	title: "Why save for retirement?",
	steps: [
		{
			type: "card",
			title: "Why private retirement savings?",
			body: (
				<>
					<p>
						For most people, the statutory pension alone won't be enough to keep
						up the lifestyle they're used to in retirement.
					</p>
					<p>You'll see why in the next few cards.</p>
				</>
			),
		},
		{
			type: "card",
			title: "A pension system in transition",
			body: (
				<p>
					When you retire, you get money from the state every month - the
					statutory pension. It is paid for by the people who are still working
					at that time. That works well as long as there are enough workers to
					support all the retirees.
				</p>
			),
		},
		{
			type: "card",
			title: "The balance is shifting",
			body: (
				<>
					<p>
						The problem: birth rates have fallen and people are living longer.
						Fewer and fewer workers have to support more and more retirees.
					</p>
					<p className="text-sm text-muted-foreground">
						Rough figures from the German Pension Insurance (Deutsche
						Rentenversicherung): in the early 1960s there were about 6
						contributors per retiree, today there are about 2.
					</p>
				</>
			),
			diagram: <Rentensystem />,
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "Who mainly pays for today's statutory pensions?",
				options: [
					"The people who are working today",
					"The money each retiree saved up themselves earlier",
					"The banks",
					"The stock market",
				],
				correct: 0,
				explanation:
					"The statutory pension is a pay-as-you-go system: what is paid in today goes to today's retirees. That's why the ratio of workers to retirees matters so much.",
			},
		},
		{
			type: "card",
			title: "The pension gap",
			body: (
				<>
					<p>
						The pension gap is the difference between your last salary and the
						statutory pension you can expect. Today it is often{" "}
						<strong>30-40%</strong>.
					</p>
					<InfoCard>
						<strong>Example:</strong> If your last net salary was €3,000, you
						might get only €1,800-2,100 in retirement - even though living costs
						barely go down.
					</InfoCard>
				</>
			),
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"Your last net salary is €3,000 and the pension gap is 35%. Roughly how many euros do you get as a pension?",
				min: 1000,
				max: 3000,
				step: 50,
				correct: 1950,
				tolerance: 100,
				unit: "€",
				explanation:
					"35% of €3,000 is €1,050. That leaves about €1,950 - so €1,050 is missing every month.",
			},
		},
		{
			type: "card",
			title: "Saving for retirement closes the gap",
			body: (
				<InfoCard accent>
					If you start saving privately early, you can close this gap with your
					own assets. The next lessons show how that works.
				</InfoCard>
			),
		},
		{
			type: "card",
			title: "Inflation and purchasing power",
			body: (
				<>
					<p>
						Inflation means prices rise - and your money is worth a little less
						every year.
					</p>
					<p>
						An everyday example: a cinema ticket cost about €5 twenty years ago
						and often costs €15 today. The amount in your account stays the same
						- but you can buy less with it than before. This effect is called{" "}
						<strong>loss of purchasing power</strong>.
					</p>
				</>
			),
		},
		{
			type: "card",
			title: "What €100 will be worth in the future",
			body: (
				<>
					<p>
						Try it out: change the inflation rate and the time period and see
						how much purchasing power of €100 is left.
					</p>
					<p className="text-sm text-muted-foreground">
						The ECB's inflation target is 2%. In Germany, inflation was around
						2.2% in 2024 (German Federal Statistical Office).
					</p>
				</>
			),
			diagram: <Kaufkraft />,
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"You leave €100 in your account for ten years at 2% inflation. How much purchasing power do they still have (in €)?",
				min: 50,
				max: 100,
				step: 1,
				correct: 82,
				tolerance: 3,
				unit: "€",
				explanation:
					"Every year the €100 loses about 2% of its purchasing power. After 10 years about €82 is left - the account balance is the same, but you can buy less.",
			},
		},
		{
			type: "card",
			title: "Doing nothing isn't neutral",
			body: (
				<InfoCard accent>
					Leaving money in an account with a low interest rate is not a neutral
					choice - in real terms it means a slow loss of value, year after year.
					The solution: invest your money so that it grows faster than prices
					rise.
				</InfoCard>
			),
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"If you keep €1,000 under your mattress for 20 years, you can buy just as much with it afterwards as you can today.",
				correct: false,
				explanation:
					"The number stays €1,000, but prices go up. The same amount buys you less later - that's the loss of purchasing power caused by inflation.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Match each term to the right explanation.",
				pairs: [
					{
						left: "Pension gap",
						right: "Difference between last salary and pension",
					},
					{ left: "Inflation", right: "Prices rise across the board" },
					{
						left: "Loss of purchasing power",
						right: "The same money buys you less",
					},
				],
				explanation:
					"The pension gap describes the income that's missing in retirement. Inflation makes prices rise - and that causes a loss of purchasing power for money that doesn't grow along with them.",
			},
		},
	],
}
