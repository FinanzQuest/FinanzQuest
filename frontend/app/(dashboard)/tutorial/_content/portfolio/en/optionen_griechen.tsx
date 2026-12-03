import { InfoCard } from "../../../_engine/blocks"
import type { LessonDef } from "../../../_engine/types"
import { DeltaCurve, OptionPayoff } from "../diagrams_b"
import { Tex, tex } from "../math"

export const optionenGriechen: LessonDef = {
	id: "portfolio.optionen-griechen",
	title: "Options & the Greeks",
	steps: [
		{
			type: "card",
			title: "What is an option?",
			body: (
				<>
					<p>
						An option is a contract that gives you a right but no obligation. A{" "}
						<strong>call</strong> gives you the right to buy a stock at a fixed
						price (the strike price). A <strong>put</strong> gives you the right
						to sell it at the strike price. You pay a premium up front for this.
					</p>
					<div className="mt-3">
						<InfoCard accent>
							Options are very risky and are not traded in FinanzQuest. This
							lesson only explains the math behind them, as you would encounter
							it at university.
						</InfoCard>
					</div>
				</>
			),
		},
		{
			type: "card",
			title: "Payoff diagram",
			body: (
				<>
					<p>
						At expiry, with stock price <Tex>{tex`S`}</Tex> and strike price{" "}
						<Tex>{tex`K`}</Tex>, the buyer's payoff, before subtracting the
						premium, is:
					</p>
					<Tex
						block
					>{tex`\text{Call} = \max(S-K,\,0), \qquad \text{Put} = \max(K-S,\,0)`}</Tex>
					<p>
						The buyer can lose at most the premium. The call gains when prices
						rise, the put when prices fall. Switch between the two and drag the
						price.
					</p>
				</>
			),
			diagram: <OptionPayoff />,
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"You buy a call with a strike price of 100 for a premium of 5. At expiry the stock is at 112. What is your profit per share?",
				min: -10,
				max: 20,
				step: 1,
				correct: 7,
				tolerance: 0.5,
				explanation: "Payoff 112 - 100 = 12, minus premium 5 = 7.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question:
					"What is the most you can lose when you buy a call (go long)?",
				options: [
					"Unlimited",
					"The premium paid",
					"The strike price",
					"The stock price",
				],
				correct: 1,
				explanation:
					"The right can expire, and then the premium is gone. As a buyer you can't lose more than that. Someone who sells options, however, can lose a great deal.",
			},
		},
		{
			type: "card",
			title: "The Greeks",
			body: (
				<>
					<p>
						The Greeks show how sensitively the option price reacts to various
						influences:
					</p>
					<ul className="mt-2 list-disc space-y-1 pl-5">
						<li>
							<strong>Delta</strong> <Tex>{tex`\Delta`}</Tex>: change in the
							option price when the stock rises by 1. For a call, between 0 and
							1.
						</li>
						<li>
							<strong>Gamma</strong> <Tex>{tex`\Gamma`}</Tex>: how fast delta
							changes (curvature), largest near the strike price.
						</li>
						<li>
							<strong>Theta</strong> <Tex>{tex`\Theta`}</Tex>: loss of time
							value per day. Options get cheaper as time passes.
						</li>
						<li>
							<strong>Vega</strong> <Tex>{tex`\mathcal{V}`}</Tex>: reaction to
							expected volatility. More uncertainty makes options more
							expensive.
						</li>
					</ul>
				</>
			),
		},
		{
			type: "card",
			title: "Delta on the chart",
			body: "The solid curve is the option value today, the dashed one the value at expiry. The gap between them is the time value. Delta is the slope: deep in the money it approaches 1, far out of the money 0. A delta of 0.6 means: if the stock rises by €2, the option rises by about €1.20.",
			diagram: <DeltaCurve />,
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Match each Greek with what it measures.",
				pairs: [
					{ left: "Delta", right: "Reaction to the stock price" },
					{ left: "Gamma", right: "Rate of change of delta" },
					{ left: "Theta", right: "Loss of value over time" },
					{ left: "Vega", right: "Reaction to volatility" },
				],
				explanation:
					"Delta is the first derivative of the price with respect to the stock price, gamma the second. Theta is about time, vega about volatility.",
			},
		},
		{
			type: "card",
			title: "Black-Scholes and what comes next",
			body: (
				<>
					<p>
						How do you price options? In 1973, Black, Scholes and Merton found a
						closed-form formula for the call price. It depends on five inputs:
						stock price, strike price, time to expiry, interest rate and
						volatility.
					</p>
					<Tex block>{tex`C = S\,N(d_1) - K e^{-rT} N(d_2)`}</Tex>
					<p>
						Here <Tex>{tex`N`}</Tex> is the normal distribution function, and{" "}
						<Tex>{tex`N(d_1)`}</Tex> is exactly the delta of the call. The
						derivation needs stochastic calculus and goes beyond this course.
						The key idea: the price depends on how much the stock is expected to
						swing, not on which direction it moves.
					</p>
				</>
			),
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"All else being equal, an option loses value as time passes (theta).",
				correct: true,
				explanation:
					"With every day, the chance of a large price move before expiry shrinks, and the time value melts away.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "order",
				question:
					"Strike price 100, premium 5. Sort the call profits per share by the price at expiry, from smallest to largest profit.",
				items: ["Price 90", "Price 103", "Price 110", "Price 125"],
				explanation:
					"Below 100 the call expires and the premium is lost. Up to 105 the payoff only partly covers the premium (break-even), after that it is profit.",
			},
		},
	],
}
