import { InfoCard } from "../../../_engine/blocks"
import type { LessonDef } from "../../../_engine/types"
import { Anlageklassen } from "../diagrams/anlageklassen"
import { Diversifikation, EinzelVsViele } from "../diagrams/diversifikation"
import { RisikoSkala } from "../diagrams/risiko_skala"

export const risikoStreuung: LessonDef = {
	id: "grundlagen.risiko-streuung",
	title: "Risk & diversification",
	steps: [
		{
			type: "card",
			title: "Asset classes at a glance",
			body: (
				<p>
					There are different ways to invest money - from safe accounts to
					speculative investments. We'll look at four of them.
				</p>
			),
		},
		{
			type: "card",
			title: "Savings account",
			body: (
				<>
					<p>
						A bank account you can access at any time (in Germany called a{" "}
						<em>Tagesgeld</em> account). The bank pays you interest on it, which
						follows the ECB's key interest rate. There's no risk of losing
						money, but the return is often below inflation.
					</p>
					<p className="text-sm text-muted-foreground">
						e.g. at DKB, ING, Consorsbank
					</p>
				</>
			),
		},
		{
			type: "card",
			title: "Bonds",
			body: (
				<>
					<p>
						You lend money to a government or a company and receive regular
						interest payments in return. Lower risk than stocks, but also a much
						lower return.
					</p>
					<p className="text-sm text-muted-foreground">
						e.g. German government bonds (Bundesanleihe), US Treasuries
					</p>
				</>
			),
		},
		{
			type: "card",
			title: "Stocks & ETFs",
			body: (
				<>
					<p>
						A stock is a share in a company. An ETF bundles many stocks
						automatically - e.g. the MSCI World with around 1,400 companies
						worldwide (as of 2024). Historically high returns, but with price
						swings.
					</p>
					<p className="text-sm text-muted-foreground">
						e.g. iShares MSCI World, S&P 500 ETF
					</p>
				</>
			),
		},
		{
			type: "card",
			title: "Cryptocurrencies",
			body: (
				<>
					<p>
						Digital currencies like Bitcoin. Extremely high volatility, no
						intrinsic value in the traditional sense, highly speculative.
					</p>
					<p className="text-sm text-muted-foreground">
						e.g. Bitcoin, Ethereum
					</p>
				</>
			),
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Which description fits which asset class?",
				pairs: [
					{
						left: "Savings account",
						right: "Bank account with daily access",
					},
					{ left: "Bond", right: "Money lent to a government or company" },
					{ left: "Stock", right: "A share in a company" },
					{ left: "ETF", right: "Bundles many stocks into one product" },
				],
				explanation:
					"With savings accounts and bonds, you lend out money and get interest. With a stock, you own a small piece of a company, and an ETF bundles many of them.",
			},
		},
		{
			type: "card",
			title: "Performance since 2004",
			body: (
				<>
					<p>
						Tap the asset classes to show or hide them. They all start at 100.
					</p>
					<p className="text-sm text-muted-foreground">
						Sources: MSCI World (year-end values), savings account (EONIA/€STR,
						cumulative), bonds (Bloomberg Global Aggregate), Bitcoin (yearly
						average). Past performance does not guarantee future results.
					</p>
				</>
			),
			diagram: <Anlageklassen />,
		},
		{
			type: "card",
			title: "More return - but at what price?",
			body: (
				<p>
					Return and risk go hand in hand. If you want a higher return, you have
					to accept bigger price swings.
				</p>
			),
		},
		{
			type: "card",
			title: "What is volatility?",
			body: (
				<p>
					<strong>Volatility</strong> describes how much the price of a security
					swings. A stock price can rise 30% within a year - but also fall 40%.
					Anyone who held stocks during the 2008 financial crisis saw their
					portfolio value drop by half at times.
				</p>
			),
		},
		{
			type: "card",
			title: "Risk and return compared",
			body: (
				<p>
					The longer the bar, the bigger the swings. Notice how the expected
					return grows along with it.
				</p>
			),
			diagram: <RisikoSkala />,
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
					"Cryptocurrency",
				],
				explanation:
					"A savings account doesn't swing at all, government bonds only a little. An ETF spreads across many companies, while a single stock depends on just one. Crypto swings the most.",
			},
		},
		{
			type: "card",
			title: "Important: your investment horizon",
			body: (
				<InfoCard>
					If you need your money soon, you can't afford big price swings. But if
					you have a long investment horizon - e.g. 30 years until retirement -
					you can sit out price swings. Historically, stock markets have
					recovered after every crash and risen in the long run.
				</InfoCard>
			),
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"If you need a down payment for a car in 2 years, you'd better not put all of that money into stocks.",
				correct: true,
				explanation:
					"Stocks can fall sharply in the short term. With a short horizon there's no time to recover - safer investments like a savings account are a better fit.",
			},
		},
		{
			type: "card",
			title: "Diversification - spreading risk",
			body: (
				<p>
					Don't put all your eggs in one basket: spreading your money across
					many investments lowers risk considerably.
				</p>
			),
		},
		{
			type: "card",
			title: "One stock or many?",
			body: (
				<p>
					Say you invest all your money in the stock of a single company. If
					that company goes bankrupt, your entire capital is gone.
					Diversification solves this problem: instead of betting on one
					company, you spread your money across many different investments.
				</p>
			),
			diagram: <EinzelVsViele />,
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question:
					"You split €1,000 equally across 1,000 different stocks. One company goes bankrupt. Roughly how much do you lose?",
				options: ["€1,000", "€500", "About €1", "€100"],
				correct: 2,
				explanation:
					"Each stock makes up only 1/1,000 of your money - so about €1. That is exactly the advantage of diversification.",
			},
		},
		{
			type: "card",
			title: "Simulation: single stock vs. portfolio",
			body: (
				<p>
					The red line is a single stock, the green one a portfolio of 20
					stocks. Run a new simulation a few times and watch which line moves
					more calmly.
				</p>
			),
			diagram: <Diversifikation />,
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "What does diversification mainly do?",
				options: [
					"It guarantees higher profits",
					"It reduces the risk from individual losers",
					"It lowers your taxes",
					"It prevents every price drop",
				],
				correct: 1,
				explanation:
					"Diversification smooths out swings because individual losers are balanced out by other investments. It doesn't guarantee profits, and even broadly diversified markets can fall overall.",
			},
		},
	],
}
