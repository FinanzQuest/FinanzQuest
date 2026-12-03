import type { LessonDef } from "../../../_engine/types"

export const angebotNachfrage: LessonDef = {
	id: "rohstoffe.angebot-nachfrage",
	title: "Supply, demand & prices",
	steps: [
		{
			type: "card",
			title: "Price from supply and demand",
			body: "Commodity prices come from supply and demand. If there is less than is needed, the price rises. If there is more than is needed, it falls. Because production can't be adjusted overnight, prices often swing widely.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question:
					"What tends to happen when supply falls and demand stays the same?",
				options: [
					"The price rises",
					"The price falls",
					"The price stays the same",
					"Trading stops",
				],
				correct: 0,
				explanation:
					"When supply is scarcer, the price rises, otherwise not every buyer can get some.",
			},
		},
		{
			type: "card",
			title: "Oil and OPEC",
			body: "OPEC is an alliance of major oil-producing countries. By coordinating how much they produce, they try to influence the price. Other influences include the economy, new extraction technologies and political conflicts in producing regions.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"Producing countries can influence the oil price by agreeing on output levels together.",
				correct: true,
				explanation:
					"Whoever controls a large share of supply can help shape prices by cutting or expanding output, but cannot set them alone.",
			},
		},
		{
			type: "card",
			title: "Weather and harvests",
			body: "For agricultural commodities, weather and harvests play the main role. Droughts, floods or pests shrink the harvest, and prices often rise. A record harvest, on the other hand, pushes them down. This is hard to predict.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Which influence is strong for which commodity?",
				pairs: [
					{ left: "Wheat", right: "Harvest and weather" },
					{ left: "Crude oil", right: "Output levels and the economy" },
					{ left: "Copper", right: "Industrial demand, e.g. in construction" },
				],
				explanation:
					"Each commodity group has its own main drivers, so prices don't move in lockstep.",
			},
		},
		{
			type: "card",
			title: "Cycles",
			body: "Commodity markets often move in cycles. High prices make new production worthwhile. When it comes online, supply rises and prices fall. Low prices slow investment, which can create scarcity again later. The timing of the turn is hard to predict.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "order",
				question: "Put a typical commodity cycle in a sensible order.",
				items: [
					"Price rises due to scarcity",
					"New production becomes worthwhile",
					"Supply grows",
					"Price falls",
				],
				explanation:
					"High prices lead to more production, and more supply pushes the price back down.",
			},
		},
		{
			type: "card",
			title: "It stays uncertain",
			body: "Politics, weather and the economy are hard to predict. Even professionals are often wrong about commodity prices. Understand the drivers, but don't rely on forecasts.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "Why are commodity prices hard to predict reliably?",
				options: [
					"Because there is only one buyer",
					"Because many unpredictable factors like weather and politics act together",
					"Because they never fluctuate",
					"Because they are set by the government",
				],
				correct: 1,
				explanation: "Many influences come together that are hard to foresee.",
			},
		},
	],
}
