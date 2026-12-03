import type { LessonDef } from "../../../_engine/types"
import { Crash2022, DurationBars, RatePriceCurve } from "../diagrams"

export const zinsenUndKurse: LessonDef = {
	id: "anleihen.zinsen-und-kurse",
	title: "Interest rates & prices",
	steps: [
		{
			type: "card",
			title: "The seesaw",
			body: "When market interest rates rise, the prices of existing bonds fall, and vice versa. The reason: new bonds then pay a higher coupon. Your old, low-interest bond is worth less until its yield matches the market again.",
		},
		{
			type: "card",
			title: "Try it out",
			body: "This bond has a 10-year maturity and a 3% coupon. Drag the market rate up and down. At 3% it costs exactly 100. Notice that the line is curved, not straight: rate cuts help a bit more than rate hikes hurt.",
			diagram: <RatePriceCurve />,
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question:
					"Market interest rates rise from 3% to 5%. What happens to your 3% bond?",
				options: [
					"Its price rises",
					"Its price falls",
					"Its price stays the same",
					"The coupon rises too",
				],
				correct: 1,
				explanation:
					"The coupon is fixed. New bonds offer 5%, so your old one has to get cheaper for its yield to match again.",
			},
		},
		{
			type: "card",
			title: "The maturity lever",
			body: "Duration roughly measures how strongly a price reacts to a 1 percentage point change in interest rates. Rule of thumb: a duration of 8 means about an 8% price loss when rates rise by 1 percentage point. The longer the maturity, the bigger the lever, because you are locked into the old coupon for longer.",
			diagram: <DurationBars />,
		},
		{
			type: "exercise",
			exercise: {
				kind: "slider",
				question:
					"A bond has a duration of about 7. Interest rates rise by 1 percentage point. Roughly how does its price change?",
				min: -15,
				max: 5,
				step: 1,
				correct: -7,
				tolerance: 1,
				unit: "%",
				explanation:
					"Price change ≈ -duration × rate change, so -7 × 1 = about -7%.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"When interest rates rise, a 30-year bond usually loses more in price than a 2-year bond.",
				correct: true,
				explanation:
					"The long bond has the higher duration and therefore reacts much more strongly.",
			},
		},
		{
			type: "card",
			title: "The year 2022",
			body: "After years of low interest rates, the ECB (European Central Bank) raised its key interest rates sharply in 2022. The yield on ten-year German federal bonds (Bundesanleihen) jumped from about -0.2% to about 2.5%. Bonds lost around 17% or more, about as much as stocks. Safe does not mean free of price swings.",
			diagram: <Crash2022 />,
		},
		{
			type: "exercise",
			exercise: {
				kind: "order",
				question:
					"Sort these bonds by interest rate risk, from lowest to highest.",
				items: [
					"Near-cash bond, 6 months",
					"Bond, 2 years",
					"Bond, 10 years",
					"Bond, 30 years",
				],
				explanation:
					"The longer the remaining maturity (and the lower the coupon), the higher the duration and the interest rate risk.",
			},
		},
	],
}
